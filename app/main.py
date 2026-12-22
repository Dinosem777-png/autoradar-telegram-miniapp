import os
import json
import hmac
import hashlib
import sqlite3
import time
from pathlib import Path
from urllib.parse import parse_qsl

from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.providers.demo import DemoProvider

APP_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = APP_DIR / "web"
DB_PATH = Path(os.getenv("DATABASE_PATH", str(APP_DIR / "data" / "autoradar.sqlite3")))

app = FastAPI(title="AutoRadar API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
provider = DemoProvider()


def db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=20)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys=ON")
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def init_db():
    with db() as conn:
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            telegram_id TEXT PRIMARY KEY,
            username TEXT,
            first_name TEXT,
            plan TEXT NOT NULL DEFAULT 'free',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            last_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS favorites (
            telegram_id TEXT NOT NULL,
            listing_id TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (telegram_id, listing_id),
            FOREIGN KEY (telegram_id) REFERENCES users(telegram_id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(telegram_id);
        """)


@app.on_event("startup")
async def startup():
    init_db()


def verified_telegram_user(init_data: str):
    token = os.getenv("BOT_TOKEN", "")
    if not token or not init_data:
        return None
    pairs = parse_qsl(init_data, keep_blank_values=True)
    data = dict(pairs)
    received_hash = data.pop("hash", None)
    if not received_hash:
        return None
    check_string = "\n".join(f"{k}={v}" for k, v in sorted(data.items()))
    secret = hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()
    calculated = hmac.new(secret, check_string.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(calculated, received_hash):
        return None
    try:
        auth_date = int(data.get("auth_date", "0"))
        if auth_date <= 0 or abs(time.time() - auth_date) > 86400:
            return None
        user = json.loads(data.get("user", "{}"))
        if not user.get("id"):
            return None
        return user
    except (ValueError, TypeError, json.JSONDecodeError):
        return None


def require_user(x_telegram_init_data: str):
    user = verified_telegram_user(x_telegram_init_data)
    if not user:
        raise HTTPException(status_code=401, detail="Нужен действительный вход через Telegram Mini App.")
    telegram_id = str(user["id"])
    with db() as conn:
        conn.execute(
            """INSERT INTO users (telegram_id, username, first_name, last_seen)
               VALUES (?, ?, ?, CURRENT_TIMESTAMP)
               ON CONFLICT(telegram_id) DO UPDATE SET
                 username=excluded.username,
                 first_name=excluded.first_name,
                 last_seen=CURRENT_TIMESTAMP""",
            (telegram_id, user.get("username"), user.get("first_name"))
        )
    return telegram_id


@app.get("/health")
async def health():
    try:
        with db() as conn:
            conn.execute("SELECT 1").fetchone()
        return {"ok": True, "service": "autoradar-api", "database": "sqlite", "mode": "demo"}
    except Exception:
        raise HTTPException(status_code=503, detail="Database unavailable")


@app.get("/api/search")
async def search(
    q: str = Query("", max_length=120),
    sort: str = "date_desc",
    min_price: int | None = None,
    max_price: int | None = None,
    year_from: int | None = None,
    year_to: int | None = None
):
    items = await provider.search(q, {
        "min_price": min_price, "max_price": max_price,
        "year_from": year_from, "year_to": year_to
    })
    if sort == "price_asc":
        items.sort(key=lambda x: x.price)
    elif sort == "price_desc":
        items.sort(key=lambda x: x.price, reverse=True)
    elif sort == "date_asc":
        items.sort(key=lambda x: x.published_at)
    else:
        items.sort(key=lambda x: x.published_at, reverse=True)
    return {
        "items": [x.model_dump() for x in items],
        "count": len(items),
        "demo": True,
        "notice": "Пока показаны демонстрационные карточки. Реальные источники объявлений ещё не подключены."
    }


@app.get("/api/plans")
async def plans():
    return {"plans": [
        {"id": "free", "name": "Бесплатный", "price_rub": 0, "searches_per_day": 5, "favorites": 10},
        {"id": "pro", "name": "PRO", "price_rub": 199, "searches_per_day": -1, "favorites": 100, "alerts": 10},
        {"id": "premium", "name": "PREMIUM", "price_rub": 399, "searches_per_day": -1, "favorites": -1, "alerts": 50, "price_history": True}
    ], "payment_enabled": False}


@app.get("/api/me")
async def me(x_telegram_init_data: str = Header(default="")):
    telegram_id = require_user(x_telegram_init_data)
    with db() as conn:
        row = conn.execute("SELECT plan, created_at FROM users WHERE telegram_id=?", (telegram_id,)).fetchone()
    return {"telegram_user": telegram_id, "plan": row["plan"], "searches_left": 5}


@app.get("/api/favorites")
async def get_favorites(x_telegram_init_data: str = Header(default="")):
    telegram_id = require_user(x_telegram_init_data)
    with db() as conn:
        rows = conn.execute(
            "SELECT listing_id FROM favorites WHERE telegram_id=? ORDER BY created_at DESC",
            (telegram_id,)
        ).fetchall()
    return {"ids": [row["listing_id"] for row in rows]}


@app.post("/api/favorites/{listing_id}")
async def add_favorite(listing_id: str, x_telegram_init_data: str = Header(default="")):
    telegram_id = require_user(x_telegram_init_data)
    with db() as conn:
        conn.execute(
            "INSERT OR IGNORE INTO favorites (telegram_id, listing_id) VALUES (?, ?)",
            (telegram_id, listing_id)
        )
    return {"ok": True}


@app.delete("/api/favorites/{listing_id}")
async def remove_favorite(listing_id: str, x_telegram_init_data: str = Header(default="")):
    telegram_id = require_user(x_telegram_init_data)
    with db() as conn:
        conn.execute(
            "DELETE FROM favorites WHERE telegram_id=? AND listing_id=?",
            (telegram_id, listing_id)
        )
    return {"ok": True}


@app.get("/api/admin/stats")
async def admin_stats(x_admin_token: str = Header(default="")):
    expected = os.getenv("ADMIN_TOKEN", "")
    if not expected or not hmac.compare_digest(x_admin_token, expected):
        raise HTTPException(status_code=401, detail="Unauthorized")
    with db() as conn:
        users = conn.execute("SELECT COUNT(*) AS n FROM users").fetchone()["n"]
        favorites = conn.execute("SELECT COUNT(DISTINCT telegram_id) AS n FROM favorites").fetchone()["n"]
    return {"users": users, "favorite_users": favorites, "provider": provider.name}


app.mount("/", StaticFiles(directory=str(WEB_DIR), html=True), name="web")
