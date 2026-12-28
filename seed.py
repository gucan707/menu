"""Fictional sample recipes. No guests or orders are seeded."""

from datetime import datetime, timedelta
import json

CATEGORIES = ["荤菜", "素菜", "凉菜", "汤羹", "主食", "甜品"]
RECIPES = [
    ("糖醋排骨", 1, "酸甜入味，慢火收汁", "排骨 500 克,冰糖 30 克,香醋 20 毫升,生姜 10 克", True),
    ("番茄炒蛋", 2, "汤汁浓郁，拌饭刚刚好", "番茄 2 个,鸡蛋 3 个,小葱 1 根", False),
    ("可乐鸡翅", 1, "软嫩多汁，甜咸适口", "鸡翅 8 个,可乐 330 毫升,生姜 10 克", True),
    ("麻婆豆腐", 1, "麻辣鲜香，嫩滑下饭", "嫩豆腐 400 克,牛肉末 80 克,郫县豆瓣酱 20 克", False),
    ("凉拌黄瓜", 3, "蒜香爽脆，清口开胃", "黄瓜 2 根,蒜 3 瓣,香醋 10 毫升", False),
    ("香菇鸡汤", 4, "慢炖出一锅鲜甜", "鸡腿 2 个,香菇 5 朵,生姜 10 克,枸杞", True),
    ("青椒肉丝", 1, "脆嫩青椒配滑炒肉丝", "青椒 3 个,里脊肉 200 克", False),
    ("黄金蛋炒饭", 5, "粒粒分明，满满锅气", "米饭 2 碗,鸡蛋 2 个,小葱 1 根", False),
    ("辣子鸡", 1, "外酥里嫩，干香微麻", "鸡腿 3 个,干辣椒 50 克,花椒", False),
    ("蒜蓉小青菜", 2, "大火快炒，清爽脆嫩", "小青菜 400 克,蒜 3 瓣", False),
    ("冬瓜排骨汤", 4, "清甜暖胃，原汁原味", "冬瓜 500 克,排骨 400 克,生姜 10 克", False),
    (
        "杨枝甘露",
        6,
        "芒果、西柚和椰奶的夏天",
        "芒果 2 个,西柚 1 个,椰奶 300 毫升,西米 50 克",
        False,
    ),
]


def seed(db):
    db.executemany("INSERT INTO categories(name) VALUES (?)", [(x,) for x in CATEGORIES])
    for i, (name, category, intro, items, featured) in enumerate(RECIPES, 1):
        ingredients = []
        for item in items.split(","):
            a, *rest = item.split()
            ingredients.append(
                dict(name=a, amount=float(rest[0]) if rest else None, unit=rest[1] if rest else "")
            )
        options = []
        if i in (4, 5, 7, 9):
            options.append(
                dict(name="辣度", kind="one", values=["微辣", "中辣", "特辣"], required=True)
            )
        if i != 12:
            options.append(
                dict(
                    name="忌口",
                    kind="many",
                    values=["不要葱", "不要香菜", "少油", "少盐"],
                    required=False,
                )
            )
        options.append(dict(name="备注", kind="text", values=[], required=False))
        dish = dict(
            name=name,
            category=category,
            intro=intro,
            featured=featured,
            active=True,
            ingredients=ingredients,
            options=options,
            memo="",
            image="",
            art=i,
        )
        db.execute("INSERT INTO dishes(data) VALUES (?)", (json.dumps(dish, ensure_ascii=False),))
    date = datetime.now() + timedelta(days=(5 - datetime.now().weekday()) % 7 or 7)
    db.execute(
        "INSERT INTO meals(token,title,starts,guests) VALUES (?,?,?,?)",
        ("demo", "周末家宴", date.strftime("%Y-%m-%dT18:00"), 6),
    )
