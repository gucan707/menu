import io
import json
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

import quotes
import server
import storage

HEADERS = {"origin": "http://testserver", "x-menu": "1"}


class QuoteTests(unittest.TestCase):
    def setUp(self):
        server.limits.clear()
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for p in (
            patch.object(server, "DATA", self.root),
            patch.object(server, "DEMO", True),
            patch.object(server, "MAIL", False),
            patch.object(storage, "client", None),
        ):
            p.start()
            self.addCleanup(p.stop)
        self.c = TestClient(server.app, headers=HEADERS)
        self.c.__enter__()
        self.addCleanup(self.c.__exit__, None, None, None)

    def login(self):
        self.c.post("/api/login", json={"password": ""}).raise_for_status()

    def test_seed_migration_and_guest_visibility(self):
        public = self.c.get("/api/menu").json()
        self.assertEqual(len(public["quotes"]), len(quotes.DEFAULT_QUOTES))
        for q in public["quotes"]:
            self.assertFalse(q.endswith("。"))
            for ch in '“”「」"\'':
                self.assertNotIn(ch, q)

        # Simulate upgrading from v2 database without quotes table
        with server.db(True) as c:
            c.execute("DROP TABLE quotes")
            c.execute("PRAGMA user_version=2")
        server.init()
        server.init()
        public_after = self.c.get("/api/menu").json()
        self.assertEqual(len(public_after["quotes"]), len(quotes.DEFAULT_QUOTES))

    def test_admin_quote_crud_and_export(self):
        self.assertEqual(
            self.c.post("/api/admin/quotes/0", json={"text": "测试语录"}).status_code, 401
        )
        self.login()
        created = self.c.post(
            "/api/admin/quotes/0", json={"text": "今晚谁洗碗石头剪刀布决定", "active": True}
        ).json()
        self.assertIn("今晚谁洗碗石头剪刀布决定", self.c.get("/api/menu").json()["quotes"])
        self.assertEqual(
            self.c.post(
                "/api/admin/quotes/0", json={"text": " 今晚谁洗碗石头剪刀布决定 "}
            ).status_code,
            409,
        )

        # Edit and disable
        self.c.post(
            f"/api/admin/quotes/{created['id']}",
            json={"text": "今晚主厨免洗碗", "active": False},
        ).raise_for_status()
        self.assertNotIn("今晚主厨免洗碗", self.c.get("/api/menu").json()["quotes"])

        # Export JSON & ZIP both include quotes
        exported = self.c.get("/api/admin/export").json()
        self.assertTrue(any(q["text"] == "今晚主厨免洗碗" and not q["active"] for q in exported["quotes"]))
        z = self.c.get("/api/admin/export.zip")
        z.raise_for_status()
        with zipfile.ZipFile(io.BytesIO(z.content)) as arc:
            snap = json.loads(arc.read("menu.json"))
            self.assertEqual(len(snap["quotes"]), len(exported["quotes"]))

        # Delete
        self.c.delete(f"/api/admin/quotes/{created['id']}").raise_for_status()
        self.assertEqual(
            self.c.delete(f"/api/admin/quotes/{created['id']}").status_code, 404
        )
