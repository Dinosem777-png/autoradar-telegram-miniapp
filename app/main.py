import os
from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.providers.demo import DemoProvider

app = FastAPI(title="AutoRadar API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
provider = DemoProvider()
favorites: dict[str, set[str]] = {}
users: dict[str, dict] = {}

@app.get("/health")
async def health():
    return {"ok": True, "service": "autoradar-api", "mode": "demo"}

@app.get("/api/search")
async def search(q: str = Query("", max_length=120), sort: str = "date_desc", min_price: int | None = None, max_price: int | None = None, year_from: int | None = None, year_to: int | None = None):
    items = await provider.search(q, {"min_price": min_price, "max_price": max_price, "year_from": year_from, "year_to": year_to})
    if sort == "price_asc": items.sort(key=lambda x: x.price)
    elif sort == "price_desc": items.sort(key=lambda x: x.price, reverse=True)
    elif sort == "date_asc": items.sort(key=lambda x: x.published_at)
    else: items.sort(key=lambda x: x.published_at, reverse=True)
    return {"items": [x.model_dump() for x in items], "count": len(items), "demo": True, "notice": "Демонстрационные данные. Подключите разрешённые источники для реальных объявлений."}

@app.get("/api/plans")
async def plans():
    return {"plans": [{"id":"free","name":"Бесплатный","price_rub":0,"searches_per_day":5,"favorites":10},{"id":"pro","name":"PRO","price_rub":199,"searches_per_day":-1,"favorites":100,"alerts":10},{"id":"premium","name":"PREMIUM","price_rub":399,"searches_per_day":-1,"favorites":-1,"alerts":50,"price_history":True}]}

@app.get("/api/me")
async def me(x_telegram_user: str = Header(default="demo-user")):
    return {"telegram_user": x_telegram_user, "plan": "free", "searches_left": 5}

@app.get("/api/favorites")
async def get_favorites(x_telegram_user: str = Header(default="demo-user")):
    return {"ids": sorted(favorites.get(x_telegram_user, set()))}

@app.post("/api/favorites/{listing_id}")
async def add_favorite(listing_id: str, x_telegram_user: str = Header(default="demo-user")):
    favorites.setdefault(x_telegram_user, set()).add(listing_id)
    return {"ok": True, "ids": sorted(favorites[x_telegram_user])}

@app.delete("/api/favorites/{listing_id}")
async def remove_favorite(listing_id: str, x_telegram_user: str = Header(default="demo-user")):
    favorites.setdefault(x_telegram_user, set()).discard(listing_id)
    return {"ok": True}

@app.get("/api/admin/stats")
async def admin_stats(x_admin_token: str = Header(default="")):
    expected = os.getenv("ADMIN_TOKEN", "change-this-long-random-secret")
    if not expected or x_admin_token != expected:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return {"users_demo": len(users), "favorite_users": len(favorites), "provider": provider.name}


# Serve the Mini App frontend from the same HTTPS service.
app.mount("/", StaticFiles(directory="web", html=True), name="web")
