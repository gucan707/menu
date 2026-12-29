import json
import os
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import Mock, patch

import tos

from server import backups, storage


class TosTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name)

    def test_shared_bucket_checks_access_before_upload(self):
        env = dict(TOS_BACKUP_BUCKET="shared", TOS_ACCESS_KEY="images", TOS_SECRET_KEY="test",
                   TOS_BACKUP_ACCESS_KEY="archives", TOS_BACKUP_SECRET_KEY="test",
                   TOS_REGION="cn-shanghai", TOS_ENDPOINT="tos-cn-shanghai.volces.com")
        with patch.dict(os.environ, env, clear=True), patch.object(storage, "BUCKET", "shared"):
            store = backups.configured_store()
        self.assertIsNot(store.client, store.anonymous)
        with closing(sqlite3.connect(self.path / "menu.db")) as db:
            db.execute("CREATE TABLE sessions(id INTEGER)")
        read_data = Mock(return_value={"dishes": []})
        store.client = Mock()
        store.anonymous = Mock()
        with patch.object(backups, "write_archive") as archive:
            with self.assertRaises(PermissionError):
                store.save(self.path, read_data, False)
            store.anonymous.get_object.side_effect = TimeoutError()
            with self.assertRaises(TimeoutError):
                store.save(self.path, read_data, False)
            archive.assert_not_called()
        for call in store.client.put_object.call_args_list:
            self.assertEqual(call.kwargs["content"], b"")
            self.assertTrue(call.kwargs["forbid_overwrite"])
        store.client.reset_mock()
        response = Mock(status=403, headers={}, request_id="test")
        store.anonymous.get_object.side_effect = tos.exceptions.TosServerError(
            response, "Denied", "AccessDenied", "", "")
        filename, size = store.save(self.path, read_data, False)
        target = ("shared", "backups/menu/" + filename)
        self.assertEqual(store.anonymous.get_object.call_args.args, target)
        probe, upload = store.client.put_object.call_args_list
        self.assertEqual(probe.args, target)
        self.assertEqual(upload.args, target)
        self.assertEqual(len(upload.kwargs["content"]), size)
        self.assertGreater(size, 0)
        self.assertEqual(upload.kwargs["acl"], tos.ACLType.ACL_Private)

    def test_systemd_credentials_are_separate_and_preferred(self):
        env = dict(CREDENTIALS_DIRECTORY=str(self.path), TOS_BACKUP_BUCKET="shared",
                   TOS_REGION="cn-shanghai", TOS_ENDPOINT="tos-cn-shanghai.volces.com",
                   TOS_SESSION_TOKEN="unused", TOS_BACKUP_ACCESS_KEY="unused",
                   TOS_BACKUP_SECRET_KEY="unused")
        with patch.dict(os.environ, env, clear=True), patch.object(storage, "BUCKET", "shared"):
            images = self.path / "menu-tos-images"
            archives = self.path / "menu-tos-backups"
            images.write_text(json.dumps(dict(access_key="images", secret_key="example")))
            archives.write_text(json.dumps(dict(access_key="archives", secret_key="example")))
            self.assertEqual(storage.credentials(), ("images", "example", None))
            self.assertEqual(storage.credentials(backup=True), ("archives", "example", None))
            self.assertIsNotNone(backups.configured_store().anonymous)
            archives.write_bytes(images.read_bytes())
            with self.assertRaisesRegex(ValueError, "separate"):
                backups.configured_store()
            archives.write_text("{}")
            with self.assertRaises(KeyError):
                backups.configured_store()
