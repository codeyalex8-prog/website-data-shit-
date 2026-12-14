# Prism website
Lives in `web/` and `src/web/`. Starts automatically with the bot (`npm start`) at http://localhost:3000.
Website only (no bot): `npm run web`.

Edit content (no code needed): `web/content/` -> site.js (links, FAQ), services.js (services, prices, order questions), rules.js, bot.js.
Optional .env additions (append only): WEB_PORT, WEB_BASE_URL, SESSION_SECRET, DISCORD_CLIENT_SECRET (turns on Discord login; add `<WEB_BASE_URL>/auth/callback` as a redirect in the Discord developer portal).
Orders are saved to `web/data/orders.json` and, when the bot is online, open a private `web-ec-xxxxxx` channel.
