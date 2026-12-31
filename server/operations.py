"""Single-worker local app management. No control endpoints on the public listener."""
import hashlib
import hmac
import ipaddress
import json
import logging
import os
import re
import secrets
import socketserver
import sqlite3
import threading
import time
from contextlib import closing, contextmanager
from pathlib import Path

from . import backups

DAY = 86400
LOG = logging.getLogger("uvicorn.error")


def day():
    return (int(time.time()) + 8 * 3600) // DAY


def verifier(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 650000)


@contextmanager
def local_control(path, ops):
    class Handler(socketserver.StreamRequestHandler):
        timeout = 3

        def handle(self):
            try:
                line = self.rfile.readline(8193)
                if len(line) > 8192 or not line.endswith(b"\n"):
                    return
                result = ops.command(json.loads(line))
            except (ValueError, TypeError, KeyError, AttributeError):
                result = {"error": "请检查输入内容"}
            except Exception:
                result = {"error": "应用暂时无法处理，请重试"}
            self.wfile.write(json.dumps(result).encode() + b"\n")

    target = Path(path)
    if not target.is_absolute() or target.parent.stat().st_mode & 0o022:
        raise ValueError("Control socket requires a dedicated, non-writable parent directory")
    if target.is_socket():
        target.unlink()
    with socketserver.UnixStreamServer(path, Handler) as service:
        target.chmod(0o660)
        threading.Thread(target=service.serve_forever, args=(0.1,), daemon=True).start()
        try:
            yield
        finally:
            service.shutdown()
            target.unlink(missing_ok=True)


class Operations:
    def __init__(self, directory, read_data, origin):
        self.directory = directory
        self.read_data = read_data
        self.origin = origin
        self.network = ipaddress.ip_network(os.environ["MENU_VPN_CIDR"]) if os.getenv("MENU_VPN_CIDR") else None
        self.store = backups.configured_store()
        self.auth_lock = threading.Lock()
        self.job_lock = threading.Lock()
        self.retry = 0
        with self.db() as c:
            c.executescript("""
                CREATE TABLE IF NOT EXISTS settings (
                    id INTEGER PRIMARY KEY CHECK(id=1), name TEXT, description TEXT,
                    mode TEXT, enabled INTEGER, days INTEGER, images INTEGER,
                    scheduled INTEGER, salt BLOB, verifier BLOB, failed INTEGER);
                INSERT OR IGNORE INTO settings VALUES
                    (1,'熊猫大酒楼','家人朋友来做客，一起点菜','online',1,15,0,0,NULL,NULL,0);
                CREATE TABLE IF NOT EXISTS history (
                    filename TEXT PRIMARY KEY, created INTEGER, bytes INTEGER, images INTEGER, manual INTEGER);
                CREATE TABLE IF NOT EXISTS visits (
                    day INTEGER, visitor TEXT, views INTEGER, PRIMARY KEY(day,visitor));
            """)
            row = c.execute("SELECT mode,salt FROM settings").fetchone()
            self.mode = row["mode"]
            self.managed = bool(row["salt"])

    @contextmanager
    def db(self):
        with closing(sqlite3.connect(self.directory / "operations.db")) as c, c:
            c.row_factory = sqlite3.Row
            yield c

    def request_snapshot(self):
        # The separate publisher only needs a wake-up signal, never guest data.
        if os.getenv("MENU_PUBLIC_SNAPSHOT") == "1":
            try:
                (self.directory / "snapshot.request").touch()
            except OSError:
                LOG.error("Could not signal public menu update")

    def snapshot_status(self):
        if os.getenv("MENU_PUBLIC_SNAPSHOT") != "1":
            return None
        try:
            info = json.loads(Path("/var/lib/menu-site/status.json").read_text())
            return dict(written=int(info.get("written", 0)), failed=bool(info.get("failed")),
                        checked=int(info["checked"]), available=bool(info.get("available")))
        except (OSError, ValueError, TypeError, KeyError):
            return dict(written=0, failed=False, checked=0, available=False)

    def allowed(self, host):
        if self.mode == "online":
            return True
        if self.mode == "maintenance" and self.network:
            try:
                return ipaddress.ip_address(host) in self.network
            except ValueError:
                pass
        return False

    def verify(self, value, initial, demo):
        with self.db() as c:
            salt, expected = c.execute("SELECT salt,verifier FROM settings").fetchone()
        if salt:
            return hmac.compare_digest(verifier(value, salt), expected)
        return demo or bool(initial and hmac.compare_digest(value.encode(), initial.encode()))

    def visit(self, cookie):
        today = day()
        visitor = cookie if re.fullmatch("[0-9a-f]{32}", cookie) else secrets.token_hex(16)
        with self.db() as c:
            c.execute("DELETE FROM visits WHERE day<=?", (today - 30,))
            c.execute("""INSERT INTO visits VALUES (?,?,1)
                ON CONFLICT(day,visitor) DO UPDATE SET views=views+1""",
                (today, hashlib.sha256(visitor.encode()).hexdigest()))
        return visitor

    def summary(self):
        today = day()
        with self.db() as c:
            row = c.execute("SELECT * FROM settings").fetchone()
            history = [dict(x) for x in c.execute("SELECT * FROM history ORDER BY created DESC,rowid DESC LIMIT 30")]
            daily = dict(c.execute("SELECT day,sum(views) FROM visits GROUP BY day"))
            visitors = [c.execute("SELECT COUNT(DISTINCT visitor) FROM visits WHERE day BETWEEN ? AND ?",
                                 (today - n + 1, today)).fetchone()[0] for n in (1, 7, 30)]
        with closing(sqlite3.connect(self.directory / "menu.db")) as c:
            orders = c.execute("SELECT COUNT(*) FROM orders WHERE updated>=?", (today * DAY - 28800,)).fetchone()[0]
        return dict(name=row["name"], description=row["description"], origin=self.origin,
                    mode=row["mode"], vpn=bool(self.network), managed=self.managed,
                    views=[daily.get(i, 0) for i in range(today-29, today+1)],
                    visitors=visitors, orders=orders, snapshot=self.snapshot_status(),
                    backup=dict(ready=bool(self.store), enabled=bool(row["enabled"]), days=row["days"],
                                images=bool(row["images"]), history=history, failed=row["failed"],
                                running=self.job_lock.locked(),
                                due=row["scheduled"] + row["days"] * DAY if row["scheduled"] else 0))

    def run_backup(self, manual=False, images=None):
        if not self.store or not self.job_lock.acquire(False):
            return False
        if manual:
            threading.Thread(target=self._backup, args=(True, images), daemon=True).start()
            return True
        return self._backup(False, None)

    def _backup(self, manual, images):
        try:
            with self.db() as c:
                row = c.execute("SELECT * FROM settings").fetchone()
            if not manual:
                if not row["enabled"] or time.time() < max(self.retry, row["scheduled"] + row["days"] * DAY):
                    return False
                images = bool(row["images"])
            try:
                filename, size = self.store.save(self.directory, self.read_data, images)
                stamp = int(time.time())
                with self.db() as c:
                    c.execute("INSERT INTO history VALUES (?,?,?,?,?)", (filename, stamp, size, images, manual))
                    c.execute("UPDATE settings SET failed=0")
                    if not manual:
                        c.execute("UPDATE settings SET scheduled=?", (stamp,))
                self.retry = 0
            except Exception as exc:
                LOG.error("Backup failed (%s)", type(exc).__name__)
                self.retry = time.time() + 3600
                with self.db() as c:
                    c.execute("UPDATE settings SET failed=?", (int(time.time()),))
            return True
        finally:
            self.job_lock.release()

    def scheduler(self, stop):
        while not stop.is_set():
            try:
                self.run_backup()
            except sqlite3.Error:
                LOG.error("Backup schedule unavailable")
            stop.wait(60)

    def command(self, body):
        action = body["action"]
        if action == "mode":
            mode = body["mode"]
            if mode not in ("online", "offline", "maintenance") or (mode == "maintenance" and not self.network):
                raise ValueError()
            with self.db() as c:
                c.execute("UPDATE settings SET mode=?", (mode,))
            self.mode = mode
            self.request_snapshot()
        elif action == "profile":
            name, description = body["name"].strip(), body["description"].strip()
            if not 1 <= len(name) <= 36 or len(description) > 120:
                raise ValueError()
            with self.db() as c:
                c.execute("UPDATE settings SET name=?,description=?", (name, description))
        elif action in ("password", "logout"):
            if action == "password":
                password = body["password"]
                if not isinstance(password, str) or not 12 <= len(password) <= 128 or not password.strip():
                    raise ValueError()
                salt = secrets.token_bytes(16)
                hashed = verifier(password, salt)
            with self.auth_lock:
                with closing(sqlite3.connect(self.directory / "menu.db")) as c, c:
                    c.execute("DELETE FROM sessions")
                if action == "password":
                    with self.db() as c:
                        c.execute("UPDATE settings SET salt=?, verifier=?", (salt, hashed))
                    self.managed = True
        elif action == "sync" and os.getenv("MENU_PUBLIC_SNAPSHOT") == "1":
            self.request_snapshot()
        elif action == "schedule":
            enabled, days, images = body["enabled"], body["days"], body["images"]
            if type(days) != int or not 1 <= days <= 365 or type(enabled) != bool or type(images) != bool:
                raise ValueError()
            with self.db() as c:
                c.execute("UPDATE settings SET enabled=?,days=?,images=?", (enabled, days, images))
        elif action == "backup":
            images = body["images"]
            if not self.store or type(images) != bool:
                raise ValueError()
            # Reserve the sole job before acknowledging the click.
            if not self.run_backup(True, images):
                return {"error": "正在备份，请稍后再试"}
        elif action == "download":
            with self.db() as c:
                record = c.execute("SELECT filename FROM history WHERE filename=?", (body["filename"],)).fetchone()
            if not self.store or not record:
                raise ValueError()
            return dict(url=self.store.download(record[0]))
        elif action != "summary":
            raise ValueError()
        return self.summary()
