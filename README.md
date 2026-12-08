# keboon-app

The Keboon Directory as an installable app (PWA). Static files only — no build step, no
dependencies to install. The backend is the existing Google Apps Script endpoint in
`scripts/config.js`; nothing here changes it.

## What makes it a PWA

| File | Role |
| --- | --- |
| `manifest.webmanifest` | name, icons, `display: standalone`, `start_url: ./`, shortcuts |
| `sw.js` | offline shell, cache strategy, update on deploy |
| `scripts/pwa.js` | registers the worker, shows the install button, iOS hint |
| `offline.html` | served for any page requested while offline (icon is inlined — a failed URL breaks relative paths) |
| `assets/icons/` | 192, 512, maskable 512, apple-touch 180 |

Paths are **relative to the service worker**, so the same build works at `/`, at
`/keboon-app/` on GitHub Pages, and at any future subdomain.

`sw.js` cache strategy, deliberately:

- **Pages** — network first, cache as fallback. A deploy shows immediately; a dead network
  still opens the last page.
- **Static assets** — cache first, refreshed in the background.
- **Apps Script API** — never cached. A stale grower list is worse than an honest error, so
  offline API calls return `503` with `{ ok: false, error: { message } }`, which is the shape
  `scripts/api.js` already understands.

## Deploy

1. Settings → Pages → Source: **Deploy from a branch**, branch **main**, folder **/ (root)**.
2. Live at `https://aimi-keboon.github.io/keboon-app/`.

After changing anything in the shell (`index.html`, CSS, `pwa.js`, icons), bump `VERSION` in
`sw.js` — otherwise installed clients keep serving the old cache.

## Local check

```bash
python3 -m http.server 4180 --bind 127.0.0.1   # then open http://127.0.0.1:4180/
```

Service workers need `http://localhost` or https; `file://` will not register one.
