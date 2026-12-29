"""Private recovery archives. No temporary files or local backup directory."""
import hashlib
import json
import os
import re
import secrets
import sqlite3
from contextlib import closing, suppress
from datetime import datetime, timezone
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED

from . import bundle, storage

PREFIX = "backups/menu/"
PART = 8 * 1024 * 1024


def configured_store():
    bucket = os.getenv("TOS_BACKUP_BUCKET")
    if not bucket:
        return None
    import tos

    shared = bucket.lower() == storage.BUCKET.lower()
    access, secret, token = storage.credentials(backup=True)
    if shared and access == storage.credentials()[0]:
        raise ValueError("Shared buckets require separate image and backup credentials")

    endpoint = os.environ.get("TOS_BACKUP_ENDPOINT") or os.environ["TOS_ENDPOINT"]
    if not re.fullmatch(r"[a-zA-Z0-9.-]+", endpoint):
        raise ValueError("Set a TOS backup endpoint hostname without protocol or path")
    options = dict(endpoint="https://" + endpoint,
                   region=os.environ.get("TOS_BACKUP_REGION") or os.environ["TOS_REGION"],
                   connection_time=4, socket_timeout=30)
    client = tos.TosClientV2(access, secret, security_token=token, **options)
    return Store(client, bucket, anonymous=tos.TosClientV2(**options) if shared else None)


class Upload:
    """Non-seekable ZIP destination. Commit only after the central directory is written."""
    def __init__(self, client, bucket, filename):
        from tos import ACLType

        self.client = client
        self.target = bucket, PREFIX + filename
        self.options = dict(
            acl=ACLType.ACL_Private, server_side_encryption="AES256",
            content_type="application/zip", content_disposition=f'attachment; filename="{filename}"',
            cache_control="private, no-store",
        )
        self.pending = bytearray()
        self.parts = []
        self.upload_id = None
        self.size = 0

    def write(self, data):
        self.pending.extend(data)
        self.size += len(data)
        while len(self.pending) >= PART:
            self.send_part()
        return len(data)

    def tell(self):
        return self.size

    def flush(self):
        pass

    def send_part(self):
        from tos.models2 import UploadedPart

        if not self.upload_id:
            self.upload_id = self.client.create_multipart_upload(*self.target, **self.options).upload_id
        number = len(self.parts) + 1
        content = bytes(self.pending[:PART])
        del self.pending[:PART]
        part = self.client.upload_part(*self.target, self.upload_id, number, content=content)
        self.parts.append(UploadedPart(number, part.etag))

    def commit(self):
        if not self.upload_id:
            self.client.put_object(*self.target, content=bytes(self.pending), **self.options)
            return
        if self.pending:
            self.send_part()
        self.client.complete_multipart_upload(*self.target, self.upload_id, parts=self.parts)


def write_archive(stream, directory, read_data, images):
    with closing(sqlite3.connect(directory / "menu.db")) as source, closing(
        sqlite3.connect(":memory:")
    ) as copy:
        source.backup(copy)
        copy.execute("PRAGMA temp_store=MEMORY")
        copy.execute("DELETE FROM sessions")
        copy.commit()
        version = copy.execute("PRAGMA user_version").fetchone()[0]
        copy.row_factory = sqlite3.Row
        data = read_data(copy)
        copy.row_factory = None
        with ZipFile(stream, "w", ZIP_DEFLATED) as archive:
            # Logical snapshot preserves invitations and order proofs, never session data.
            with archive.open("menu.sql", "w") as sql:
                for statement in copy.iterdump():
                    sql.write((statement + "\n").encode())
                sql.write(f"PRAGMA user_version={version};\n".encode())
            archive.writestr("menu.json", json.dumps(data, ensure_ascii=False))
            manifest = dict(version=1, created=datetime.now(timezone.utc).isoformat(),
                            includeImages=images, pictures=[])
            for name in sorted({dish["image"] for dish in data["dishes"] if dish["image"]}):
                info = dict(name=name, url=storage.url(name))
                if storage.client:
                    info.update(bucket=storage.BUCKET, key=storage.path(name))
                if images:
                    raw = bundle.image_bytes(directory, name)
                    archive.writestr("pictures/" + name, raw, compress_type=ZIP_STORED)
                    info.update(sha256=hashlib.sha256(raw).hexdigest(), bytes=len(raw))
                manifest["pictures"].append(info)
            archive.writestr("manifest.json", json.dumps(manifest, ensure_ascii=False))


class Store:
    def __init__(self, client, bucket, anonymous=None):
        self.client, self.bucket = client, bucket
        self.anonymous = anonymous

    def check_private(self, stream):
        from tos.exceptions import TosServerError

        # A bucket policy can grant public reads even with a private object ACL.
        # Test the exact key before any archive data (including parts) leaves the server.
        self.client.put_object(*stream.target, content=b"", forbid_overwrite=True, **stream.options)
        try:
            self.anonymous.get_object(*stream.target)
        except TosServerError as exc:
            if exc.status_code == 403 and exc.code == "AccessDenied":
                return
            raise
        raise PermissionError("Anonymous access to the backup is allowed")

    def save(self, directory, read_data, images):
        filename = datetime.now(timezone.utc).strftime("menu-%Y%m%d-%H%M%S-") + secrets.token_hex(12) + ".zip"
        stream = Upload(self.client, self.bucket, filename)
        if self.anonymous is not None:
            self.check_private(stream)
        try:
            write_archive(stream, directory, read_data, images)
            stream.commit()
        except Exception:
            if stream.upload_id:
                with suppress(Exception):
                    self.client.abort_multipart_upload(*stream.target, stream.upload_id)
            raise
        return filename, stream.size

    def download(self, filename):
        from tos import HttpMethodType

        if not re.fullmatch(r"menu-\d{8}-\d{6}-[a-f0-9]{24}\.zip", filename):
            raise ValueError("Invalid backup")
        return self.client.pre_signed_url(
            HttpMethodType.Http_Method_Get, bucket=self.bucket, key=PREFIX + filename, expires=300
        ).signed_url
