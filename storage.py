"""JSON-backed storage for categories, products, users, messages, and comments."""

import copy
import json
import os
import threading

from data import CATEGORIES, DEFAULT_SETTINGS, PRODUCTS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.environ.get("DATA_DIR", BASE_DIR)
STORE_PATH = os.path.join(DATA_DIR, "store.json")

_lock = threading.RLock()


def _seed() -> dict:
    return {
        "categories": [dict(c) for c in CATEGORIES],
        "products": [
            {
                "id": p["id"],
                "category": p["category"],
                "name": dict(p["name"]),
                "desc": dict(p["desc"]),
                "price": p["price"],
                "old_price": p["old_price"],
                "rating": p["rating"],
                "emoji": p["emoji"],
                "badge": p["badge"],
                "media": list(p.get("media", [])),
            }
            for p in PRODUCTS
        ],
        "users": [],
        "messages": [],
        "comments": [],
        "settings": copy.deepcopy(DEFAULT_SETTINGS),
    }


UPLOAD_DIR = os.path.join(DATA_DIR, "uploads")


def _existing_uploads() -> set:
    try:
        return set(os.listdir(UPLOAD_DIR))
    except OSError:
        return set()


def _drop_missing_uploads(state: dict) -> None:
    names = _existing_uploads()

    def keep(item):
        url = item.get("url", "") if isinstance(item, dict) else ""
        if not url.startswith("/uploads/"):
            return True
        return url.split("/uploads/", 1)[1].split("?")[0] in names

    for c in state.get("categories", []):
        if isinstance(c.get("media"), list):
            c["media"] = [m for m in c["media"] if keep(m)]
    for p in state.get("products", []):
        if isinstance(p.get("media"), list):
            p["media"] = [m for m in p["media"] if keep(m)]


def _normalize(state: dict) -> dict:
    """Fill fields that older store files may not have."""
    state.setdefault("users", [])
    state.setdefault("messages", [])
    state.setdefault("comments", [])
    settings = state.get("settings")
    if not isinstance(settings, dict):
        settings = copy.deepcopy(DEFAULT_SETTINGS)
    hero = settings.get("hero_media")
    if isinstance(hero, dict):
        hero = [hero]
    if not isinstance(hero, list):
        hero = []
    settings["hero_media"] = [m for m in hero if isinstance(m, dict) and m.get("url")]
    try:
        settings["hero_interval"] = max(2, min(60, int(settings.get("hero_interval", 5))))
    except (TypeError, ValueError):
        settings["hero_interval"] = 5
    if settings.get("font_en") is None:
        settings["font_en"] = settings.get("font", "default")
    settings.setdefault("font_en", "default")
    settings.setdefault("font_fa", "default")
    settings.setdefault("font_scale", 100)
    settings.setdefault("bold", False)
    settings.setdefault("italic", False)
    settings.setdefault("comments_enabled", True)
    banner = settings.get("banner_media")
    if isinstance(banner, dict):
        banner = [banner]
    if not isinstance(banner, list):
        banner = []
    settings["banner_media"] = [m for m in banner if isinstance(m, dict) and m.get("url")]
    try:
        settings["banner_interval"] = max(2, min(60, int(settings.get("banner_interval", 5))))
    except (TypeError, ValueError):
        settings["banner_interval"] = 5
    try:
        settings["banner_height"] = max(120, min(900, int(settings.get("banner_height", 280))))
    except (TypeError, ValueError):
        settings["banner_height"] = 280
    _bw = settings.get("banner_width", 100)
    if _bw in (None, ""):
        settings["banner_width"] = 100
    else:
        try:
            settings["banner_width"] = max(40, min(100, int(_bw)))
        except (TypeError, ValueError):
            settings["banner_width"] = 100
    # Hero text is nullable: missing/None becomes empty, empty stays empty.
    for key in ("hero_title_en", "hero_title_fa", "hero_sub_en", "hero_sub_fa", "banner_title_en", "banner_title_fa", "banner_sub_en", "banner_sub_fa"):
        if settings.get(key) is None:
            settings[key] = ""
        else:
            settings[key] = str(settings[key])
    feats = settings.get("features") if isinstance(settings.get("features"), list) else []
    merged = []
    for i, default in enumerate(DEFAULT_SETTINGS["features"]):
        item = feats[i] if i < len(feats) and isinstance(feats[i], dict) else {}
        merged.append(
            {
                "emoji": item.get("emoji", default["emoji"]),
                "image": item.get("image"),
                "title": {
                    "en": (item.get("title") or {}).get("en") or default["title"]["en"],
                    "fa": (item.get("title") or {}).get("fa") or default["title"]["fa"],
                },
                "desc": {
                    "en": (item.get("desc") or {}).get("en") or default["desc"]["en"],
                    "fa": (item.get("desc") or {}).get("fa") or default["desc"]["fa"],
                },
            }
        )
    settings["features"] = merged
    state["settings"] = settings
    for c in state.get("categories", []):
        c.setdefault("emoji", "")
        c["emoji"] = "" if c.get("emoji") is None else str(c["emoji"])
        c.setdefault("media", [])
        c.setdefault("comments_enabled", True)
    for p in state.get("products", []):
        p.setdefault("media", [])
        p.setdefault("emoji", "")
        p["emoji"] = "" if p.get("emoji") is None else str(p["emoji"])
        p.setdefault("comments_enabled", True)
    for cm in state.get("comments", []):
        cm.setdefault("enabled", True)
    _drop_missing_uploads(state)
    return state


def _write(state: dict) -> None:
    os.makedirs(DATA_DIR, exist_ok=True)
    tmp = STORE_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=2)
    os.replace(tmp, STORE_PATH)


def load() -> dict:
    with _lock:
        if not os.path.exists(STORE_PATH):
            state = _normalize(_seed())
            _write(state)
            return state
        with open(STORE_PATH, encoding="utf-8") as f:
            return _normalize(json.load(f))


def save(state: dict) -> None:
    with _lock:
        _write(_normalize(state))


def get_categories() -> list:
    return load()["categories"]


def get_products() -> list:
    return load()["products"]


def add_product(product: dict) -> dict:
    state = load()
    ids = [p["id"] for p in state["products"]]
    product["id"] = max(ids, default=0) + 1
    state["products"].append(product)
    save(state)
    return product


def update_product(product_id: int, fields: dict):
    state = load()
    for p in state["products"]:
        if p["id"] == product_id:
            p.update(fields)
            save(state)
            return p
    return None


def delete_product(product_id: int) -> bool:
    state = load()
    before = len(state["products"])
    state["products"] = [p for p in state["products"] if p["id"] != product_id]
    state["comments"] = [m for m in state["comments"] if m.get("product_id") != product_id]
    if len(state["products"]) == before:
        return False
    save(state)
    return True


def add_category(category: dict) -> dict:
    state = load()
    state["categories"].append(category)
    save(state)
    return category


def update_category(category_id: str, fields: dict):
    state = load()
    for c in state["categories"]:
        if c["id"] == category_id:
            c.update(fields)
            save(state)
            return c
    return None


def delete_category(category_id: str) -> bool:
    state = load()
    before = len(state["categories"])
    state["categories"] = [c for c in state["categories"] if c["id"] != category_id]
    if len(state["categories"]) == before:
        return False
    save(state)
    return True


def get_settings() -> dict:
    return load()["settings"]


def save_settings(settings: dict) -> dict:
    state = load()
    state["settings"] = settings
    save(state)
    return settings


# ---------------------------------------------------------------- users


def get_users() -> list:
    return load()["users"]


def find_user_by_phone(phone: str):
    for u in get_users():
        if u.get("phone") == phone:
            return u
    return None


def find_user_by_email(email: str):
    email = email.strip().lower()
    for u in get_users():
        if u["email"] == email:
            return u
    return None


def add_user(user: dict) -> dict:
    state = load()
    ids = [u["id"] for u in state["users"]]
    user["id"] = max(ids, default=0) + 1
    state["users"].append(user)
    save(state)
    return user


# ---------------------------------------------------------------- messages


def get_messages() -> list:
    return load()["messages"]


def add_message(message: dict) -> dict:
    state = load()
    ids = [m["id"] for m in state["messages"]]
    message["id"] = max(ids, default=0) + 1
    state["messages"].append(message)
    save(state)
    return message


# ---------------------------------------------------------------- comments


def get_comments() -> list:
    return load()["comments"]


def add_comment(comment: dict) -> dict:
    state = load()
    ids = [m["id"] for m in state["comments"]]
    comment["id"] = max(ids, default=0) + 1
    state["comments"].append(comment)
    save(state)
    return comment


def update_comment(comment_id: int, fields: dict):
    state = load()
    for cm in state["comments"]:
        if cm["id"] == comment_id:
            cm.update(fields)
            save(state)
            return cm
    return None


def delete_comment(comment_id: int) -> bool:
    state = load()
    before = len(state["comments"])
    state["comments"] = [m for m in state["comments"] if m["id"] != comment_id]
    if len(state["comments"]) == before:
        return False
    save(state)
    return True
