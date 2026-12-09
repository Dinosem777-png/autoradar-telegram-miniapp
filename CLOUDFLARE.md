# AutoRadar on Cloudflare Workers

This is the Cloudflare deployment of AutoRadar. The original Python/FastAPI version remains in `app/` for reference. Cloudflare serves the existing `web/` frontend as static assets and routes API requests to `worker/src/index.js`.

## Cloudflare resources

- Worker: `autoradar`
- D1 database: `autoradar-db`
- D1 binding: `DB`
- Static assets binding: `ASSETS`

## First-time setup

1. In Cloudflare Dashboard open **Workers & Pages → D1 SQL Database → Create database**. Name it `autoradar-db`.
2. Copy the database ID from its overview page.
3. Replace `PASTE_D1_DATABASE_ID_HERE` in `wrangler.jsonc` with that ID and commit the change.
4. Open the D1 database → **Console**, paste the contents of `migrations/0001_init.sql`, and execute.
5. Create or connect the Worker named `autoradar` using this GitHub repository and the root directory. Build/deploy command: `npx wrangler deploy`.
6. In Worker → **Settings → Variables and Secrets**, add secret `BOT_TOKEN` (the Telegram bot token) and secret `ADMIN_TOKEN` (a long random value). Never put secrets in GitHub.
7. Deploy again. Open `https://autoradar.<your-subdomain>.workers.dev/health`; it should return JSON with `"ok":true`.

## Important

- Search currently returns three clearly labeled demo listings. It does not scrape or aggregate live marketplace ads.
- Telegram-only endpoints require a valid Telegram Mini App `initData`; the frontend search demo works without login.
- PRO/PREMIUM prices are placeholders. Telegram Stars checkout and subscription enforcement are not implemented yet.
- Do not publish a real bot token in source control, screenshots, or chat.
