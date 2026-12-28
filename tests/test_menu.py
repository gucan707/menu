import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

import server
import storage

HEADERS = {"origin": "http://testserver", "x-menu": "1"}


class MenuTest(unittest.TestCase):
    def setUp(self):
        server.limits.clear()
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        for p in (
            patch.object(server, "DATA", Path(tmp.name)),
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
        self.assertEqual(self.c.post("/api/login", json={"password": ""}).status_code, 200)

    def test_login_rate_limit(self):
        for _ in range(8):
            self.login()
        self.assertEqual(self.c.post("/api/login", json={"password": ""}).status_code, 429)

    def data(self):
        return self.c.get("/api/admin/data").json()

    def order(self, proof="1", items=None, token="demo", **extra):
        payload = dict(proof=proof * 64, items=items or [{"id": 1}], **extra)
        return self.c.post("/api/orders/" + token, json=payload)

    def test_no_accounts_no_public_notes_and_retries_are_safe(self):
        self.assertEqual(self.c.get("/api/admin/data").status_code, 401)
        self.assertEqual(self.c.get("/api/admin/export").status_code, 401)
        self.assertEqual(
            self.c.post(
                "/api/login", json={"password": ""}, headers={"origin": "https://other.example"}
            ).status_code,
            403,
        )
        self.assertNotIn("memo", self.c.get("/api/menu").json()["dishes"][0])
        self.assertEqual(self.order(note="secret note").status_code, 200)
        self.assertTrue(self.order().json()["duplicate"])
        self.order("2", name="guest nickname")
        public = self.c.get("/api/menu")
        self.assertEqual(public.json()["counts"][0]["count"], 2)
        self.assertNotIn("secret note", public.text)
        self.assertNotIn("guest nickname", public.text)
        self.login()
        orders = self.data()["meals"][0]["orders"]
        self.assertEqual(len(orders), 2)
        self.assertEqual(orders[1]["name"], "")
        self.assertEqual(orders[1]["note"], "secret note")
        self.assertNotIn("proof", orders[0])
        export = self.c.get("/api/admin/export").json()
        self.assertNotIn("token", export["meals"][0])
        self.assertNotIn("url", export["dishes"][0])
        self.c.post("/api/admin/logout", json={})
        self.assertEqual(self.c.get("/api/admin/data").status_code, 401)

    def test_options(self):
        self.assertEqual(self.order(items=[{"id": 4}]).status_code, 400)
        for invalid in [["微辣", "中辣"], ["无效"]]:
            self.assertEqual(
                self.order(items=[{"id": 4, "answers": {"辣度": invalid}}]).status_code, 400
            )
        self.assertEqual(
            self.order(
                items=[
                    {
                        "id": 4,
                        "answers": {
                            "辣度": ["微辣"],
                            "忌口": ["少盐", "不要葱"],
                            "备注": ["试吃"],
                        },
                    }
                ]
            ).status_code,
            200,
        )
        self.login()
        self.assertIn("备注：试吃", self.data()["meals"][0]["orders"][0]["items"][0]["choices"])

    def test_plan_counts_servings_not_votes(self):
        self.login()
        for proof in "12":
            self.order(proof, items=[{"id": 1}, {"id": 11}])
        plan = [{"id": 1, "servings": 2}, {"id": 11, "servings": 1}]
        result = self.c.post("/api/admin/plan/1", json=plan).json()
        amounts = {x["name"]: x["amount"] for x in result["shopping"]}
        self.assertEqual(amounts["排骨"], 1400)
        self.assertEqual(amounts["生姜"], 30)
        self.c.post("/api/admin/shopping/1/0", json={})
        self.assertTrue(self.data()["meals"][0]["shopping"][0]["done"])
        self.assertEqual(self.order("3").status_code, 409)
        self.c.delete("/api/admin/dishes/1")
        m = self.data()["meals"][0]
        self.assertEqual(m["orders"][0]["items"][0]["name"], "糖醋排骨")
        self.assertEqual(m["plan"][0]["name"], "糖醋排骨")

    def test_private_invite_and_category(self):
        self.login()
        r = self.c.post(
            "/api/admin/meals/0", json=dict(title="午餐", starts="2030-01-01T12:00", guests=5)
        )
        self.assertEqual(r.status_code, 200)
        m = next(m for m in self.data()["meals"] if m["title"] == "午餐")
        self.assertEqual(self.order(token="invalid").status_code, 404)
        self.assertEqual(self.order(token=m["token"]).status_code, 200)
        self.assertEqual(self.c.get("/api/menu").json()["total"], 0)
        self.assertEqual(self.c.get("/api/menu?token=" + m["token"]).json()["total"], 1)
        self.assertEqual(self.c.delete("/api/admin/categories/1").status_code, 400)
        self.c.post("/api/admin/categories/0", json={"name": "新品"})
        cat = self.data()["categories"][-1]["id"]
        self.c.post("/api/admin/dishes/0", json=dict(name="新菜", category=cat, active=False))
        self.assertNotIn("新菜", self.c.get("/api/menu").text)
        self.assertEqual(self.data()["dishes"][-1]["name"], "新菜")

    def test_notification_retried_after_commit(self):
        self.login()
        with patch.object(server, "MAIL", True):
            self.assertEqual(self.order().status_code, 200)
        with patch.object(server, "deliver", side_effect=OSError):
            server.mail_tick()
        self.assertEqual(self.data()["meals"][0]["orders"][0]["status"], "queued")
        with server.db(True) as c:
            c.execute("UPDATE notifications SET due=0")
        with patch.object(server, "deliver") as deliver:
            server.mail_tick()
            server.mail_tick()
            deliver.assert_called_once()
        self.assertEqual(self.data()["meals"][0]["orders"][0]["status"], "sent")

    def test_live_mode_requires_admin_password_and_invite(self):
        with tempfile.TemporaryDirectory() as path, patch.object(
            server, "DATA", Path(path)
        ), patch.object(server, "DEMO", False), patch.object(
            server, "PASSWORD", "only-for-a-test"
        ), patch.object(
            server, "ORIGIN", "https://menu.example"
        ):
            server.init()
            self.assertIsNone(self.c.get("/api/menu").json()["meal"])
            self.assertEqual(self.c.get("/api/menu?token=demo").status_code, 404)
            self.assertEqual(
                self.c.post(
                    "/api/login", json={"password": ""}, headers={"origin": "https://menu.example"}
                ).status_code,
                401,
            )

    def test_upload_ticket_and_private_object_path(self):
        self.assertEqual(self.c.post("/api/admin/ticket", json={}).status_code, 401)
        self.login()
        ticket = self.c.post("/api/admin/ticket", json={}).json()
        self.assertNotIn("url", ticket)
        r = self.c.post("/api/admin/images/" + ticket["name"], content=b"not an image")
        self.assertEqual(r.status_code, 400)
        import tos
        import base64
        import json

        client = tos.TosClientV2("test", "test", "tos-cn-shanghai.volces.com", "cn-shanghai")
        with patch.object(storage, "client", client), patch.object(
            storage, "BUCKET", "sample-bucket"
        ):
            ticket = storage.ticket()
            conditions = json.loads(base64.b64decode(ticket["fields"]["policy"]))["conditions"]
            self.assertIn({"key": "apps/menu/incoming/" + ticket["name"]}, conditions)
            self.assertIn(["content-length-range", 1, storage.LIMIT], conditions)
