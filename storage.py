"""Use a separate TOS prefix. Browser uploads are staged, then copied to a fresh key."""

import json
import os
import re
import secrets
from pathlib import Path

from fastapi import HTTPException

LIMIT = 5 * 1024 * 1024
PREFIX = "apps/menu/"
BUCKET = os.getenv("TOS_BUCKET", "")
ENDPOINT = os.getenv("TOS_ENDPOINT", "")


def credentials(*, backup=False):
    """Load a complete pair from systemd, or use the existing environment setup."""
    directory = os.getenv("CREDENTIALS_DIRECTORY")
    name = "menu-tos-backups" if backup else "menu-tos-images"
    prefix = "TOS_BACKUP_" if backup else "TOS_"
    if directory and (Path(directory) / name).exists():
        data = json.loads((Path(directory) / name).read_bytes())
        access, secret = data["access_key"], data["secret_key"]
        token = data.get("session_token")
    else:
        access, secret = os.getenv(prefix + "ACCESS_KEY"), os.getenv(prefix + "SECRET_KEY")
        token = os.getenv(prefix + "SESSION_TOKEN")
    if not all(isinstance(value, str) and value.strip() for value in (access, secret)):
        raise ValueError(f"Missing credentials for {name}")
    return access, secret, token or None


def connect():
    if not BUCKET:
        return None, None
    import tos

    access, secret, token = credentials()
    return tos.TosClientV2(
        access, secret,
        ENDPOINT,
        os.environ["TOS_REGION"],
        security_token=token,
        connection_time=4,
        socket_timeout=10,
    ), token


client, TOKEN = connect()


def path(name):
    if not re.fullmatch("[a-f0-9]{32}[.]webp", name):
        raise HTTPException(400, "无效的图片名")
    return PREFIX + "dishes/" + name


def url(name):
    if not name:
        return ""
    key = path(name)
    if not client:
        return "/pictures/" + name
    base = os.getenv("TOS_PUBLIC_BASE_URL", "https://" + BUCKET + "." + ENDPOINT).rstrip("/")
    if not re.fullmatch(r"https://[a-zA-Z0-9.-]+", base):
        raise ValueError("Expected an HTTPS origin for public images")
    return base + "/" + key


def ticket():
    name = secrets.token_hex(16) + ".webp"
    if not client:
        return dict(name=name)
    from tos.models2 import ContentLengthRange, PostSignatureCondition

    key = PREFIX + "incoming/" + name
    sig = client.pre_signed_post_signature(
        conditions=[PostSignatureCondition("Content-Type", "image/webp")],
        bucket=BUCKET,
        key=key,
        expires=300,
        content_length_range=ContentLengthRange(1, LIMIT),
    )
    fields = {
        "key": key,
        "Content-Type": "image/webp",
        "policy": sig.policy,
        "x-tos-algorithm": sig.algorithm,
        "x-tos-date": sig.date,
        "x-tos-credential": sig.credential,
        "x-tos-signature": sig.signature,
    }
    if TOKEN:
        fields["x-tos-security-token"] = TOKEN
    return dict(name=name, url="https://" + BUCKET + "." + ENDPOINT + "/", fields=fields)


def finish(name: str, directory: Path, data: bytes):
    path(name)
    if client:
        key = PREFIX + "incoming/" + name
        info = client.head_object(BUCKET, key)
        if not 0 < info.content_length <= LIMIT or info.content_type != "image/webp":
            raise HTTPException(400, "请上传 5 MB 内的 WebP")
        name = secrets.token_hex(16) + ".webp"
        client.copy_object(BUCKET, path(name), BUCKET, key, copy_source_if_match=info.etag)
    else:
        if len(data) > LIMIT or data[:4] != b"RIFF" or data[8:12] != b"WEBP":
            raise HTTPException(400, "请上传 5 MB 内的 WebP")
        name = secrets.token_hex(16) + ".webp"
        (directory / name).write_bytes(data)
    return dict(image=name, url=url(name))
