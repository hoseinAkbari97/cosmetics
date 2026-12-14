"""Glow Beauty API — shop, blog, contact, auth, admin, React frontend."""

import hashlib
import hmac
import os
import re
import secrets
import time
from datetime import datetime, timezone
from typing import Optional

from fastapi import Body, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from starlette.staticfiles import StaticFiles

import storage
from data import BLOG_POSTS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DIST_DIR = os.path.join(BASE_DIR, "frontend", "dist")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin123")
UPLOAD_DIR = os.path.join(storage.DATA_DIR, "uploads")
MAX_UPLOAD_BYTES = 60 * 1024 * 1024
FONT_EN_IDS = {"default", "inter", "poppins", "nunito", "lora", "playfair"}
FONT_FA_IDS = {"default", "vazirmatn", "noto-naskh", "noto-kufi", "markazi", "lalezar", "gulzar"}
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}
VIDEO_EXT = {".mp4", ".webm", ".mov", ".m4v", ".ogv"}
SESSION_TTL = 12 * 3600
USER_SESSION_TTL = 7 * 24 * 3600
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_RE = re.compile(r"^09\d{9}$")

app = FastAPI(title="Glow Beauty API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SESSIONS: dict = {}
USER_SESSIONS: dict = {}


# ---------------------------------------------------------------- helpers


def comments_allowed(product: dict) -> bool:
    """Return True only if comments are on for site, group, and product."""
    if product.get("comments_enabled") is False:
        return False
    if storage.get_settings().get("comments_enabled") is False:
        return False
    for c in storage.get_categories():
        if c["id"] == product.get("category"):
            return c.get("comments_enabled", True) is not False
    return True


def _public_comment(cm: dict) -> dict:
    return {
        "id": cm["id"],
        "product_id": cm["product_id"],
        "author": cm.get("author") or "",
        "body": cm.get("body") or "",
        "rating": cm.get("rating"),
        "enabled": cm.get("enabled", True),
        "created_at": cm.get("created_at") or "",
    }


def resolve_lang(request: Request) -> str:
    lang = request.query_params.get("lang")
    if lang in ("en", "fa"):
        return lang
    accept = request.headers.get("accept-language", "")
    for token in accept.split(","):
        tag = token.strip().split(";")[0].strip().lower()
        if tag.startswith("fa"):
            return "fa"
        if tag.startswith("en"):
            return "en"
    return "en"


def category_name(category_id: str, lang: str) -> str:
    for c in storage.get_categories():
        if c["id"] == category_id:
            return c[lang]
    return category_id


def localize_product(p: dict, lang: str) -> dict:
    return {
        "id": p["id"],
        "category": p["category"],
        "category_name": category_name(p["category"], lang),
        "name": p["name"][lang],
        "desc": p["desc"][lang],
        "price": p["price"],
        "old_price": p["old_price"],
        "rating": p["rating"],
        "emoji": p.get("emoji") or "",
        "badge": p["badge"],
        "media": p.get("media", []),
        "comments_enabled": comments_allowed(p),
        "comment_count": sum(
            1
            for cm in storage.get_comments()
            if cm.get("product_id") == p["id"] and cm.get("enabled", True)
        ),
    }


def require_admin(request: Request) -> str:
    token = request.cookies.get("admin_session")
    expiry = SESSIONS.get(token) if token else None
    if not expiry or expiry < time.time():
        if token:
            SESSIONS.pop(token, None)
        raise HTTPException(status_code=401, detail="Not authenticated")
    return token


def _to_float(value, field: str) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        raise HTTPException(status_code=400, detail=f"Invalid {field}")


def _pick(pair: dict, lang: str) -> str:
    value = pair.get(lang) if isinstance(pair, dict) else None
    return value or (pair.get("en", "") if isinstance(pair, dict) else "")


def clean_feature(item: dict, fallback: dict) -> dict:
    image = item.get("image")
    clean_image = None
    if isinstance(image, dict) and image.get("url"):
        clean_image = {"type": "image", "url": str(image["url"])[:1000]}
    title = item.get("title") if isinstance(item.get("title"), dict) else {}
    desc = item.get("desc") if isinstance(item.get("desc"), dict) else {}
    return {
        "emoji": str(item.get("emoji") or fallback["emoji"])[:8],
        "image": clean_image,
        "title": {
            "en": str(title.get("en") or fallback["title"]["en"])[:120],
            "fa": str(title.get("fa") or fallback["title"]["fa"])[:120],
        },
        "desc": {
            "en": str(desc.get("en") or fallback["desc"]["en"])[:400],
            "fa": str(desc.get("fa") or fallback["desc"]["fa"])[:400],
        },
    }


def clean_settings(payload: dict) -> dict:
    current = storage.get_settings()
    old_features = current.get("features") or []
    hero = payload.get("hero_media")
    if isinstance(hero, dict):
        hero = [hero]
    if not isinstance(hero, list):
        hero = []
    def _clean_link_early(item):
        lt = item.get("link_type")
        if lt not in ("product", "category", "custom", "page"):
            return {"link_type": "none", "link_value": ""}
        return {"link_type": lt, "link_value": str(item.get("link_value") or "")[:500]}

    hero_media = []
    for item in hero[:10]:
        if isinstance(item, dict) and item.get("url"):
            hero_media.append({"type": "image", "url": str(item["url"])[:1000], **_clean_link_early(item)})
    try:
        hero_interval = int(payload.get("hero_interval", current.get("hero_interval", 5)))
    except (TypeError, ValueError):
        hero_interval = 5
    hero_interval = max(2, min(60, hero_interval))

    def clean_link(item):
        lt = item.get("link_type")
        if lt not in ("product", "category", "custom", "page"):
            return {"link_type": "none", "link_value": ""}
        return {"link_type": lt, "link_value": str(item.get("link_value") or "")[:500]}

    def clean_banner_media(raw):
        if isinstance(raw, dict):
            raw = [raw]
        if not isinstance(raw, list):
            return []
        out = []
        for item in raw[:10]:
            if isinstance(item, dict) and item.get("url"):
                out.append({"type": "image", "url": str(item["url"])[:1000], **clean_link(item)})
        return out

    banner_media = clean_banner_media(payload.get("banner_media"))
    try:
        banner_interval = int(payload.get("banner_interval", current.get("banner_interval", 5)))
    except (TypeError, ValueError):
        banner_interval = 5
    banner_interval = max(2, min(60, banner_interval))
    try:
        banner_height = int(payload.get("banner_height", current.get("banner_height", 280)))
    except (TypeError, ValueError):
        banner_height = 280
    banner_height = max(120, min(900, banner_height))
    banner_width_raw = payload.get("banner_width", current.get("banner_width", 100))
    if banner_width_raw in (None, ""):
        banner_width = 100
    else:
        try:
            banner_width = int(banner_width_raw)
        except (TypeError, ValueError):
            banner_width = 100
    banner_width = max(40, min(100, banner_width))
    raw_features = payload.get("features") if isinstance(payload.get("features"), list) else []
    features = []
    for i in range(3):
        item = raw_features[i] if i < len(raw_features) and isinstance(raw_features[i], dict) else {}
        features.append(clean_feature(item, old_features[i]))
    font_en = payload.get("font_en")
    if font_en not in FONT_EN_IDS:
        font_en = current.get("font_en", "default")
    font_fa = payload.get("font_fa")
    if font_fa not in FONT_FA_IDS:
        font_fa = current.get("font_fa", "default")
    bold = bool(payload.get("bold", current.get("bold", False)))
    italic = bool(payload.get("italic", current.get("italic", False)))
    comments_enabled = payload.get("comments_enabled")
    if not isinstance(comments_enabled, bool):
        comments_enabled = bool(current.get("comments_enabled", True))
    # Hero text is nullable: an empty string means "clear it" and stays empty.
    # Only an absent key keeps the current stored value.
    def hero_text(key, limit):
        value = payload.get(key)
        if value is None:
            value = current.get(key, "")
        return str(value)[:limit]

    hero_title_en = hero_text("hero_title_en", 200)
    hero_title_fa = hero_text("hero_title_fa", 200)
    hero_sub_en = hero_text("hero_sub_en", 400)
    hero_sub_fa = hero_text("hero_sub_fa", 400)
    banner_title_en = hero_text("banner_title_en", 200)
    banner_title_fa = hero_text("banner_title_fa", 200)
    banner_sub_en = hero_text("banner_sub_en", 400)
    banner_sub_fa = hero_text("banner_sub_fa", 400)
    try:
        font_scale = int(payload.get("font_scale", current.get("font_scale", 100)))
    except (TypeError, ValueError):
        font_scale = 100
    font_scale = max(80, min(140, font_scale))
    return {
        "hero_media": hero_media,
        "hero_interval": hero_interval,
        "features": features,
        "font_en": font_en,
        "font_fa": font_fa,
        "font_scale": font_scale,
        "bold": bold,
        "italic": italic,
        "hero_title_en": hero_title_en,
        "hero_title_fa": hero_title_fa,
        "hero_sub_en": hero_sub_en,
        "hero_sub_fa": hero_sub_fa,
        "comments_enabled": comments_enabled,
        "banner_media": banner_media,
        "banner_interval": banner_interval,
        "banner_height": banner_height,
        "banner_width": banner_width,
        "banner_title_en": banner_title_en,
        "banner_title_fa": banner_title_fa,
        "banner_sub_en": banner_sub_en,
        "banner_sub_fa": banner_sub_fa,
    }


def validate_media(raw) -> list:
    media = []
    if isinstance(raw, list):
        for item in raw[:12]:
            if not isinstance(item, dict):
                continue
            url = str(item.get("url", "")).strip()
            if not url:
                continue
            typ = item.get("type") if item.get("type") in ("image", "video") else "image"
            media.append({"type": typ, "url": url[:1000]})
    return media


def validate_product(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise HTTPException(status_code=400, detail="Invalid payload")
    name = payload.get("name") or {}
    desc = payload.get("desc") or {}
    en_name = str(name.get("en", "")).strip()
    fa_name = str(name.get("fa", "")).strip()
    if not en_name or not fa_name:
        raise HTTPException(status_code=400, detail="English and Persian names are required")
    cat = str(payload.get("category", "")).strip()
    if cat not in {c["id"] for c in storage.get_categories()}:
        raise HTTPException(status_code=400, detail="Unknown category")
    price = _to_float(payload.get("price"), "price")
    if price <= 0:
        raise HTTPException(status_code=400, detail="Price must be greater than zero")
    old_price = None
    if payload.get("old_price") not in (None, ""):
        old_price = _to_float(payload.get("old_price"), "old price")
        if old_price <= 0:
            old_price = None
    emoji = str(payload.get("emoji") or "").strip()[:8]
    rating = max(0.0, min(5.0, _to_float(payload.get("rating") or 0, "rating")))
    badge = str(payload.get("badge") or "").strip() or None
    comments_enabled = payload.get("comments_enabled")
    if not isinstance(comments_enabled, bool):
        comments_enabled = True
    return {
        "category": cat,
        "name": {"en": en_name, "fa": fa_name},
        "desc": {
            "en": str(desc.get("en", "")).strip(),
            "fa": str(desc.get("fa", "")).strip(),
        },
        "price": round(price),
        "old_price": round(old_price) if old_price else None,
        "rating": round(rating, 1),
        "emoji": emoji,
        "badge": badge,
        "media": validate_media(payload.get("media")),
        "comments_enabled": comments_enabled,
    }


def validate_category(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise HTTPException(status_code=400, detail="Invalid payload")
    en = str(payload.get("en", "")).strip()
    fa = str(payload.get("fa", "")).strip()
    if not en or not fa:
        raise HTTPException(status_code=400, detail="English and Persian names are required")
    emoji = str(payload.get("emoji") or "").strip()[:8]
    comments_enabled = payload.get("comments_enabled")
    if not isinstance(comments_enabled, bool):
        comments_enabled = True
    return {
        "en": en,
        "fa": fa,
        "emoji": emoji,
        "media": validate_media(payload.get("media")),
        "comments_enabled": comments_enabled,
    }


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug or "category"


def normalize_phone(raw) -> str:
    digits = re.sub(r"\D", "", str(raw or ""))
    if digits.startswith("0098"):
        digits = "0" + digits[4:]
    elif digits.startswith("98") and len(digits) == 12:
        digits = "0" + digits[2:]
    elif digits.startswith("9") and len(digits) == 10:
        digits = "0" + digits
    return digits


def _display_name(user: dict) -> str:
    parts = [user.get("first_name", "").strip(), user.get("last_name", "").strip()]
    full = " ".join(p for p in parts if p)
    return full or user.get("username", "").strip() or user.get("phone", "")


def _public_user(user: dict) -> dict:
    return {
        "id": user["id"],
        "name": _display_name(user),
        "phone": user.get("phone", ""),
        "email": user.get("email", ""),
        "username": user.get("username", ""),
        "first_name": user.get("first_name", ""),
        "last_name": user.get("last_name", ""),
    }


def _password_meets_standards(password: str) -> bool:
    """Check password against conventional security standards."""
    if len(password) < 8:
        return False
    if not re.search(r"[A-Z]", password):
        return False
    if not re.search(r"[a-z]", password):
        return False
    if not re.search(r"[0-9]", password):
        return False
    if not re.search(r"[!@#$%^&*(),?:{}|<>]", password):
        return False
    return True

def _hash_password(password: str, salt_hex: str) -> str:
    return hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), 200_000
    ).hex()


def _set_user_session(user: dict) -> JSONResponse:
    token = secrets.token_urlsafe(32)
    USER_SESSIONS[token] = (user["id"], time.time() + USER_SESSION_TTL)
    resp = JSONResponse({"ok": True, "user": _public_user(user)})
    resp.set_cookie(
        "user_session", token, httponly=True, samesite="lax", max_age=USER_SESSION_TTL
    )
    return resp


def _current_user(request: Request):
    token = request.cookies.get("user_session")
    entry = USER_SESSIONS.get(token) if token else None
    if not entry or entry[1] < time.time():
        return None
    for u in storage.get_users():
        if u["id"] == entry[0]:
            return u
    return None


# ---------------------------------------------------------------- public API


@app.get("/api/lang")
def get_lang_info() -> dict:
    return {"languages": ["en", "fa"]}


@app.get("/api/categories")
def get_categories(request: Request) -> list:
    lang = resolve_lang(request)
    return [
        {
            "id": c["id"],
            "name": c[lang],
            "emoji": c.get("emoji") or "",
            "media": c.get("media", []),
        }
        for c in storage.get_categories()
    ]


@app.get("/api/products")
def get_products(
    request: Request,
    category: Optional[str] = None,
    search: Optional[str] = None,
) -> list:
    lang = resolve_lang(request)
    items = [localize_product(p, lang) for p in storage.get_products()]
    if category:
        items = [p for p in items if p["category"] == category]
    if search:
        s = search.strip().lower()
        items = [
            p
            for p in items
            if s in p["name"].lower()
            or s in p["desc"].lower()
            or s in p["category_name"].lower()
        ]
    return items


@app.get("/api/products/{product_id}")
def get_product(product_id: int, request: Request) -> dict:
    lang = resolve_lang(request)
    for p in storage.get_products():
        if p["id"] == product_id:
            return localize_product(p, lang)
    raise HTTPException(status_code=404, detail="Product not found")


# ---------------------------------------------------------------- blog


@app.get("/api/blog")
def get_blog(request: Request) -> list:
    lang = resolve_lang(request)
    return [
        {
            "slug": post["slug"],
            "title": post["title"][lang],
            "excerpt": post["excerpt"][lang],
            "date": post["date"],
            "emoji": post["emoji"],
        }
        for post in BLOG_POSTS
    ]


@app.get("/api/blog/{slug}")
def get_blog_post(slug: str, request: Request) -> dict:
    lang = resolve_lang(request)
    for post in BLOG_POSTS:
        if post["slug"] == slug:
            return {
                "slug": slug,
                "title": post["title"][lang],
                "excerpt": post["excerpt"][lang],
                "body": post["body"][lang],
                "date": post["date"],
                "emoji": post["emoji"],
            }
    raise HTTPException(status_code=404, detail="Post not found")


# ---------------------------------------------------------------- contact


@app.post("/api/contact")
def contact(payload: dict = Body(...)):
    name = str(payload.get("name", "")).strip()
    email = str(payload.get("email", "")).strip().lower()
    message = str(payload.get("message", "")).strip()
    if len(name) < 2:
        raise HTTPException(status_code=400, detail="Please enter your name")
    if not EMAIL_RE.match(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email")
    if len(message) < 5:
        raise HTTPException(status_code=400, detail="Please write a longer message")
    msg = storage.add_message(
        {
            "name": name,
            "email": email,
            "message": message[:2000],
            "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        }
    )
    return {"ok": True, "id": msg["id"]}


# ---------------------------------------------------------------- auth


@app.post("/api/auth/register")
def auth_register(payload: dict = Body(...)):
    phone = normalize_phone(payload.get("phone", ""))
    password = str(payload.get("password", ""))
    email = str(payload.get("email", "") or "").strip().lower()
    first_name = str(payload.get("first_name", "") or "").strip()[:60]
    last_name = str(payload.get("last_name", "") or "").strip()[:60]
    username = str(payload.get("username", "") or "").strip()[:40]
    if not PHONE_RE.match(phone):
        raise HTTPException(status_code=400, detail="Please enter a valid mobile number")
    if not _password_meets_standards(password):
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 8 characters with uppercase, lowercase, number and special character",
        )
    if email and not EMAIL_RE.match(email):
        raise HTTPException(status_code=400, detail="Invalid email")
    if storage.find_user_by_phone(phone):
        raise HTTPException(status_code=400, detail="This mobile number is already registered")
    salt = secrets.token_hex(16)
    user = {
        "phone": phone,
        "email": email,
        "first_name": first_name,
        "last_name": last_name,
        "username": username,
        "salt": salt,
        "password_hash": _hash_password(password, salt),
    }
    user = storage.add_user(user)
    return _set_user_session(user)


@app.post("/api/auth/login")
def auth_login(payload: dict = Body(...)):
    phone = normalize_phone(payload.get("phone", payload.get("email", "")))
    password = str(payload.get("password", ""))
    user = storage.find_user_by_phone(phone)
    if not user or not hmac.compare_digest(
        _hash_password(password, user["salt"]), user["password_hash"]
    ):
        raise HTTPException(status_code=401, detail="Wrong mobile number or password")
    return _set_user_session(user)


@app.get("/api/auth/me")
def auth_me(request: Request):
    user = _current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not signed in")
    return {"ok": True, "user": _public_user(user)}


@app.post("/api/auth/logout")
def auth_logout(request: Request):
    token = request.cookies.get("user_session")
    if token:
        USER_SESSIONS.pop(token, None)
    resp = JSONResponse({"ok": True})
    resp.delete_cookie("user_session")
    return resp


# ---------------------------------------------------------------- admin auth


@app.get("/api/home")
def get_home(request: Request):
    lang = resolve_lang(request)
    settings = storage.get_settings()
    features = [
        {
            "emoji": f.get("emoji", ""),
            "image": f.get("image"),
            "title": _pick(f.get("title"), lang),
            "desc": _pick(f.get("desc"), lang),
        }
        for f in settings.get("features", [])
    ]
    return {
        "hero_media": settings.get("hero_media") or [],
        "hero_interval": settings.get("hero_interval", 5),
        "features": features,
        "font_en": settings.get("font_en", "default"),
        "font_fa": settings.get("font_fa", "default"),
        "font_scale": settings.get("font_scale", 100),
        "bold": bool(settings.get("bold", False)),
        "italic": bool(settings.get("italic", False)),
        "hero_title_en": settings.get("hero_title_en", ""),
        "hero_title_fa": settings.get("hero_title_fa", ""),
        "hero_sub_en": settings.get("hero_sub_en", ""),
        "hero_sub_fa": settings.get("hero_sub_fa", ""),
        "comments_enabled": bool(settings.get("comments_enabled", True)),
        "banner_media": settings.get("banner_media") or [],
        "banner_interval": settings.get("banner_interval", 5),
        "banner_height": settings.get("banner_height", 280),
        "banner_width": settings.get("banner_width", 100),
        "banner_title_en": settings.get("banner_title_en", ""),
        "banner_title_fa": settings.get("banner_title_fa", ""),
        "banner_sub_en": settings.get("banner_sub_en", ""),
        "banner_sub_fa": settings.get("banner_sub_fa", ""),
    }


@app.post("/api/admin/login")
def admin_login(payload: dict = Body(...)):
    if str(payload.get("password", "")) != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Wrong password")
    token = secrets.token_urlsafe(32)
    SESSIONS[token] = time.time() + SESSION_TTL
    response = JSONResponse({"ok": True})
    response.set_cookie(
        "admin_session", token, httponly=True, samesite="lax", max_age=SESSION_TTL
    )
    return response


@app.post("/api/admin/logout")
def admin_logout(request: Request):
    token = request.cookies.get("admin_session")
    if token:
        SESSIONS.pop(token, None)
    response = JSONResponse({"ok": True})
    response.delete_cookie("admin_session")
    return response


@app.get("/api/admin/me")
def admin_me(request: Request):
    require_admin(request)


@app.post("/api/admin/upload")
async def admin_upload(request: Request, file: UploadFile = File(...)):
    require_admin(request)
    ctype = (file.content_type or "").lower()
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ctype.startswith("image/"):
        kind = "image"
    elif ctype.startswith("video/"):
        kind = "video"
    elif ext in IMAGE_EXT:
        kind = "image"
    elif ext in VIDEO_EXT:
        kind = "video"
    else:
        raise HTTPException(status_code=400, detail="Only image or video files are allowed")
    if kind == "image" and ext not in IMAGE_EXT:
        ext = ".jpg"
    if kind == "video" and ext not in VIDEO_EXT:
        ext = ".mp4"
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    name = "%d-%s%s" % (int(time.time()), secrets.token_hex(6), ext)
    path = os.path.join(UPLOAD_DIR, name)
    size = 0
    too_big = False
    with open(path, "wb") as out:
        while True:
            chunk = await file.read(1024 * 1024)
            if not chunk:
                break
            size += len(chunk)
            if size > MAX_UPLOAD_BYTES:
                too_big = True
                break
            out.write(chunk)
    if too_big:
        os.remove(path)
        raise HTTPException(status_code=400, detail="File is larger than 60 MB")
    return {"type": kind, "url": "/uploads/" + name, "size": size}


@app.get("/api/admin/settings")
def admin_get_settings(request: Request):
    require_admin(request)
    return storage.get_settings()


@app.put("/api/admin/settings")
def admin_save_settings(request: Request, payload: dict = Body(...)):
    require_admin(request)
    return storage.save_settings(clean_settings(payload))
    return {"ok": True}


# ---------------------------------------------------------------- admin data


@app.get("/api/admin/products")
def admin_products(request: Request) -> list:
    require_admin(request)
    return storage.get_products()


@app.post("/api/admin/products")
def admin_create_product(request: Request, payload: dict = Body(...)):
    require_admin(request)
    product = validate_product(payload)
    return storage.add_product(product)


@app.put("/api/admin/products/{product_id}")
def admin_update_product(product_id: int, request: Request, payload: dict = Body(...)):
    require_admin(request)
    fields = validate_product(payload)
    updated = storage.update_product(product_id, fields)
    if updated is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return updated


@app.delete("/api/admin/products/{product_id}")
def admin_delete_product(product_id: int, request: Request):
    require_admin(request)
    if not storage.delete_product(product_id):
        raise HTTPException(status_code=404, detail="Product not found")
    return {"ok": True}


@app.get("/api/admin/categories")
def admin_categories(request: Request) -> list:
    require_admin(request)
    products = storage.get_products()
    counts = {}
    for p in products:
        counts[p["category"]] = counts.get(p["category"], 0) + 1
    return [{**c, "products": counts.get(c["id"], 0)} for c in storage.get_categories()]


@app.post("/api/admin/categories")
def admin_create_category(request: Request, payload: dict = Body(...)):
    require_admin(request)
    data = validate_category(payload)
    used = {c["id"] for c in storage.get_categories()}
    base = slugify(data["en"])
    cid = base
    n = 2
    while cid in used:
        cid = f"{base}-{n}"
        n += 1
    return storage.add_category({"id": cid, **data})


@app.put("/api/admin/categories/{category_id}")
def admin_update_category(category_id: str, request: Request, payload: dict = Body(...)):
    require_admin(request)
    data = validate_category(payload)
    updated = storage.update_category(category_id, data)
    if updated is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return updated


@app.delete("/api/admin/categories/{category_id}")
def admin_delete_category(category_id: str, request: Request):
    require_admin(request)
    if any(p["category"] == category_id for p in storage.get_products()):
        raise HTTPException(
            status_code=400,
            detail="Move or delete the products in this category first.",
        )
    if not storage.delete_category(category_id):
        raise HTTPException(status_code=404, detail="Category not found")
    return {"ok": True}


@app.get("/api/admin/stats")
def admin_stats(request: Request) -> dict:
    require_admin(request)
    products = storage.get_products()
    avg = sum(p["price"] for p in products) / len(products) if products else 0
    return {
        "products": len(products),
        "categories": len(storage.get_categories()),
        "average_price": round(avg),
        "users": len(storage.get_users()),
        "messages": len(storage.get_messages()),
        "comments": len(storage.get_comments()),
    }


@app.get("/api/admin/messages")
def admin_messages(request: Request) -> list:
    require_admin(request)
    return list(reversed(storage.get_messages()))


@app.get("/api/products/{product_id}/comments")
def get_product_comments(product_id: int, request: Request) -> dict:
    product = None
    for p in storage.get_products():
        if p["id"] == product_id:
            product = p
            break
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    allowed = comments_allowed(product)
    comments = []
    if allowed:
        items = [
            cm
            for cm in storage.get_comments()
            if cm.get("product_id") == product_id and cm.get("enabled", True)
        ]
        items.sort(key=lambda cm: cm.get("id", 0), reverse=True)
        comments = [_public_comment(cm) for cm in items]
    return {"enabled": allowed, "comments": comments}


@app.post("/api/products/{product_id}/comments")
def create_product_comment(product_id: int, request: Request, payload: dict = Body(...)):
    user = _current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in to comment")
    product = None
    for p in storage.get_products():
        if p["id"] == product_id:
            product = p
            break
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    if not comments_allowed(product):
        raise HTTPException(status_code=403, detail="Comments are disabled for this product")
    body = str(payload.get("body", "")).strip()
    if len(body) < 3:
        raise HTTPException(status_code=400, detail="Please write a comment")
    rating = None
    raw_rating = payload.get("rating")
    if raw_rating not in (None, ""):
        try:
            rating = max(1, min(5, int(raw_rating)))
        except (TypeError, ValueError):
            rating = None
    comment = storage.add_comment(
        {
            "product_id": product_id,
            "user_id": user["id"],
            "author": _display_name(user),
            "body": body[:1000],
            "rating": rating,
            "enabled": True,
            "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        }
    )
    return {"ok": True, "comment": _public_comment(comment)}


@app.get("/api/admin/comments")
def admin_comments(request: Request) -> list:
    require_admin(request)
    products = {p["id"]: p for p in storage.get_products()}
    cats = {c["id"]: c for c in storage.get_categories()}
    out = []
    for cm in sorted(storage.get_comments(), key=lambda x: x.get("id", 0), reverse=True):
        item = _public_comment(cm)
        item["user_id"] = cm.get("user_id")
        prod = products.get(cm.get("product_id"))
        item["product_name_en"] = prod["name"]["en"] if prod else ""
        item["product_name_fa"] = prod["name"]["fa"] if prod else ""
        item["category"] = prod["category"] if prod else ""
        item["category_name_en"] = cats[prod["category"]]["en"] if prod and prod["category"] in cats else ""
        out.append(item)
    return out


@app.put("/api/admin/comments/{comment_id}")
def admin_update_comment(comment_id: int, request: Request, payload: dict = Body(...)):
    require_admin(request)
    fields = {}
    if "enabled" in payload:
        fields["enabled"] = bool(payload["enabled"])
    updated = storage.update_comment(comment_id, fields)
    if updated is None:
        raise HTTPException(status_code=404, detail="Comment not found")
    return _public_comment(updated)


@app.delete("/api/admin/comments/{comment_id}")
def admin_delete_comment(comment_id: int, request: Request):
    require_admin(request)
    if not storage.delete_comment(comment_id):
        raise HTTPException(status_code=404, detail="Comment not found")
    return {"ok": True}


# ---------------------------------------------------------------- frontend


def _spa_index():
    index = os.path.join(DIST_DIR, "index.html")
    if not os.path.isfile(index):
        return JSONResponse(
            {"detail": "Frontend not built. Run: cd frontend && npm install && npm run build"},
            status_code=503,
        )
    return FileResponse(index)


@app.get("/admin", include_in_schema=False)
def admin_page():
    return _spa_index()


for _path in ["/shop", "/about", "/blog", "/contact", "/login", "/register"]:
    app.add_api_route(_path, _spa_index, methods=["GET"], include_in_schema=False)


@app.get("/product/{product_id}", include_in_schema=False)
def product_page(product_id: str):
    return _spa_index()


@app.get("/blog/{slug}", include_in_schema=False)
def blog_post_page(slug: str):
    return _spa_index()


os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

if os.path.isdir(DIST_DIR):
    app.mount("/", StaticFiles(directory=DIST_DIR, html=True), name="static")
else:
    @app.get("/", include_in_schema=False)
    def missing_frontend():
        return JSONResponse(
            {"detail": "Frontend not built. Run: cd frontend && npm install && npm run build"},
            status_code=503,
        )
