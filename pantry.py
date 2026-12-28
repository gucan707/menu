"""Ingredient IDs belong to current recipes, not historical order and plan snapshots."""

import json
import unicodedata
from collections import defaultdict

from fastapi import HTTPException


def normalize(name):
    return unicodedata.normalize("NFKC", name).strip().casefold()


def list_items(c, dishes):
    uses = defaultdict(list)
    for dish in dishes:
        for ident in {x.get("id") for x in dish["ingredients"]}:
            uses[ident].append(dish["name"])
    return [
        dict(row, dishes=uses[row["id"]])
        for row in c.execute("SELECT id,name,unit FROM ingredients ORDER BY id")
    ]


def save(c, ident, name, unit):
    key = normalize(name)
    if not key:
        raise HTTPException(400, "请填写食材名")
    conflict = c.execute(
        "SELECT id FROM ingredients WHERE normalized=? AND id!=?", (key, ident)
    ).fetchone()
    if conflict:
        raise HTTPException(409, "食材已存在，可以直接选择")
    if not ident:
        ident = c.execute(
            "INSERT INTO ingredients(name,normalized,unit) VALUES(?,?,?)", (name, key, unit)
        ).lastrowid
    else:
        changed = c.execute(
            "UPDATE ingredients SET name=?, normalized=?, unit=? WHERE id=?",
            (name, key, unit, ident),
        )
        if not changed.rowcount:
            raise HTTPException(404, "食材不存在")
        for row in c.execute("SELECT * FROM dishes").fetchall():
            dish = json.loads(row["data"])
            affected = [x for x in dish["ingredients"] if x.get("id") == ident]
            if affected:
                for x in affected:
                    # A default unit change must never turn 500 g into 500 kg.
                    x["name"] = name
                c.execute("UPDATE dishes SET data=? WHERE id=?", (json.dumps(dish), row["id"]))
    return dict(id=ident, name=name, unit=unit)


def resolve(c, item):
    if item.get("id"):
        row = c.execute("SELECT * FROM ingredients WHERE id=?", (item["id"],)).fetchone()
        if not row:
            raise HTTPException(409, "食材已经删除，请刷新后重新选择")
    else:
        row = c.execute(
            "SELECT * FROM ingredients WHERE normalized=?", (normalize(item["name"]),)
        ).fetchone()
        if not row:
            row = save(c, 0, item["name"], item.get("unit", ""))
    return row["id"], row["name"]


def migrate(c):
    for row in c.execute("SELECT * FROM dishes ORDER BY id").fetchall():
        data = json.loads(row["data"])
        for item in data["ingredients"]:
            item["id"], item["name"] = resolve(c, item)
        c.execute("UPDATE dishes SET data=? WHERE id=?", (json.dumps(data), row["id"]))


def remove(c, ident):
    for row in c.execute("SELECT data FROM dishes"):
        dish = json.loads(row["data"])
        if any(i.get("id") == ident for i in dish["ingredients"]):
            raise HTTPException(409, f"「{dish['name']}」仍在使用，请先从菜品中移除")
    if not c.execute("DELETE FROM ingredients WHERE id=?", (ident,)).rowcount:
        raise HTTPException(404, "食材不存在")
