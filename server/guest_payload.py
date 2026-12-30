"""One representation for the initial page and subsequent menu checks."""

import hashlib
import json
import re

from fastapi import Response


CDN = "https://static.xiong35.cn/apps/menu/"
PHOTO = re.compile(r"https://tos\.xiong35\.cn/apps/menu/dishes/([0-9a-f]{32}\.webp)")


def preload_cover(html, data):
    # Only the verified guest build uses resized previews. All three layouts
    # share this file when the first dish also leads the first category.
    if f'src="{CDN}assets/' not in html:
        return html
    dishes, categories = data.get("dishes"), data.get("categories")
    if not dishes or not categories:
        return html
    first = dishes[0]
    if not first.get("featured") or first.get("category") != categories[0]["id"]:
        return html
    photo = PHOTO.fullmatch(first.get("url") or "")
    if not photo:
        return html
    href = f"{CDN}images/480/{photo[1]}"
    hint = f'<link rel="preload" as="image" fetchpriority="high" href="{href}">'
    return html.replace("</head>", hint + "</head>", 1)


def encode(data):
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    # Inert JSON script blocks also terminate at a literal </script>.
    safe = payload.replace("&", r"\u0026").replace("<", r"\u003c").replace(">", r"\u003e")
    return safe, hashlib.sha256(safe.encode()).hexdigest()


def embed(html, data):
    html = preload_cover(html, data)
    payload, version = encode(data)
    seed = f'<script type="application/json" data-version="{version}" id="menu-data">{payload}</script>'
    return html.replace("</body>", seed + "</body>", 1)


def respond(data, if_none_match):
    payload, version = encode(data)
    # Revalidate the current guest view only, never cache a menu or invitation.
    tag = f'W/"{version}"'
    headers = {"ETag": tag, "Cache-Control": "no-store"}
    if if_none_match == tag:
        return Response(status_code=304, headers=headers)
    return Response(payload, media_type="application/json", headers=headers)
