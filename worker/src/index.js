const DEMO_LISTINGS = [
  { id: "demo-1", title: "BMW 530 • 2016 • 2.0d", price: 1350000, year: 2016, mileage_km: 148000, city: "Москва", source: "Демо", published_at: "2026-12-08T12:30:00+03:00", url: "https://example.com/listing/demo-1", demo: true },
  { id: "demo-2", title: "Kia Rio • 2017 • 1.6", price: 890000, year: 2017, mileage_km: 121000, city: "Казань", source: "Демо", published_at: "2026-12-07T17:10:00+03:00", url: "https://example.com/listing/demo-2", demo: true },
  { id: "demo-3", title: "Volkswagen Passat • 2015 • 2.0 TDI", price: 1190000, year: 2015, mileage_km: 190000, city: "Ростов-на-Дону", source: "Демо", published_at: "2026-12-09T08:15:00+03:00", url: "https://example.com/listing/demo-3", demo: true }
];

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

async function hmac(keyBytes, message) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
}
const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");

async function telegramUser(request, env) {
  const initData = request.headers.get("x-telegram-init-data") || "";
  if (!initData) return null;
  if (!env.BOT_TOKEN) throw new Error("BOT_TOKEN_NOT_CONFIGURED");
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const check = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = await hmac(new TextEncoder().encode(env.BOT_TOKEN), "WebAppData");
  const expected = hex(await hmac(secret, check));
  if (expected !== hash) return null;
  const authDate = Number(params.get("auth_date") || 0);
  if (!authDate || Math.abs(Date.now() / 1000 - authDate) > 86400) return null;
  try {
    const user = JSON.parse(params.get("user") || "{}");
    return user.id ? String(user.id) : null;
  } catch { return null; }
}

function filteredListings(url) {
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const min = Number(url.searchParams.get("min_price") || 0);
  const max = Number(url.searchParams.get("max_price") || Number.MAX_SAFE_INTEGER);
  const yearFrom = Number(url.searchParams.get("year_from") || 0);
  const yearTo = Number(url.searchParams.get("year_to") || 9999);
  const items = DEMO_LISTINGS
    .filter(x => x.price >= min && x.price <= max && x.year >= yearFrom && x.year <= yearTo)
    .map(x => q ? { ...x, title: `${q} • ${x.year} • ${x.id === "demo-1" ? "2.0d" : x.id === "demo-2" ? "1.6" : "2.0 TDI"}` } : x);
  const sort = url.searchParams.get("sort") || "date_desc";
  if (sort === "price_asc") items.sort((a,b) => a.price-b.price);
  else if (sort === "price_desc") items.sort((a,b) => b.price-a.price);
  else if (sort === "date_asc") items.sort((a,b) => a.published_at.localeCompare(b.published_at));
  else items.sort((a,b) => b.published_at.localeCompare(a.published_at));
  return items;
}

async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path === "/health") return json({ ok: true, service: "autoradar-cloudflare", mode: "demo" });
  if (path === "/api/search" && request.method === "GET") {
    const items = filteredListings(url);
    return json({ items, count: items.length, demo: true, notice: "Пока показаны демонстрационные карточки, это не реальные объявления." });
  }
  if (path === "/api/plans" && request.method === "GET") {
    return json({ plans: [
      { id:"free", name:"Бесплатный", price_rub:0, searches_per_day:5, favorites:10 },
      { id:"pro", name:"PRO", price_rub:199, searches_per_day:-1, favorites:100, alerts:10 },
      { id:"premium", name:"PREMIUM", price_rub:399, searches_per_day:-1, favorites:-1, alerts:50, price_history:true }
    ], payment_enabled:false });
  }

  if (path.startsWith("/api/")) {
    let userId;
    try { userId = await telegramUser(request, env); }
    catch (e) { return json({ error: e.message }, 503); }
    if (!userId) return json({ error:"Нужен действительный вход через Telegram Mini App." }, 401);

    if (path === "/api/me" && request.method === "GET") {
      const row = await env.DB.prepare("SELECT telegram_id, plan, created_at FROM users WHERE telegram_id = ?").bind(userId).first();
      await env.DB.prepare("INSERT OR IGNORE INTO users (telegram_id) VALUES (?)").bind(userId).run();
      return json({ telegram_user:userId, plan:row?.plan || "free", searches_left:5 });
    }
    if (path === "/api/favorites" && request.method === "GET") {
      const result = await env.DB.prepare("SELECT listing_id FROM favorites WHERE telegram_id = ? ORDER BY created_at DESC").bind(userId).all();
      return json({ ids:(result.results || []).map(x => x.listing_id) });
    }
    const match = path.match(/^\/api\/favorites\/([a-zA-Z0-9_-]+)$/);
    if (match && request.method === "POST") {
      await env.DB.prepare("INSERT OR IGNORE INTO favorites (telegram_id, listing_id) VALUES (?, ?)").bind(userId, match[1]).run();
      return json({ ok:true });
    }
    if (match && request.method === "DELETE") {
      await env.DB.prepare("DELETE FROM favorites WHERE telegram_id = ? AND listing_id = ?").bind(userId, match[1]).run();
      return json({ ok:true });
    }
    if (path === "/api/admin/stats" && request.method === "GET") {
      if (!env.ADMIN_TOKEN || request.headers.get("x-admin-token") !== env.ADMIN_TOKEN) return json({ error:"Unauthorized" }, 401);
      const users = await env.DB.prepare("SELECT COUNT(*) AS n FROM users").first();
      const favorites = await env.DB.prepare("SELECT COUNT(DISTINCT telegram_id) AS n FROM favorites").first();
      return json({ users:users?.n || 0, favorite_users:favorites?.n || 0, provider:"Demo" });
    }
  }
  return json({ error:"Not found" }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/") || url.pathname === "/health") return handleApi(request, env);
    return env.ASSETS.fetch(request);
  }
};