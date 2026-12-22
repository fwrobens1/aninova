# AniNova

A self-hosted anime streaming website modeled on [anikage.cc](http://anikage.cc/): dark "cinema" UI, hero carousel, trending/popular/season rows, filterable browse + search, anime detail pages, an HLS watch page with episode sidebar, sub/dub and multi-server switching, subtitles, Skip Intro, resume/continue-watching, watchlist and per-episode comments.

Zero runtime dependencies — a single Node 18+ file (`server.mjs`) serves the SPA and proxies the upstream metadata/stream API so the browser never hits CORS.

## Run

```bash
node server.mjs          # http://127.0.0.1:8080
PORT=3000 node server.mjs
```

Requires Node 18+ and `curl` on PATH (used as the upstream HTTP transport — see note below). No `npm install` needed. The included `Dockerfile` installs curl.

> **Why curl?** anikage.cc / auth.anikage.cc are behind Cloudflare's bot challenge, which answers Node/undici's TLS fingerprint from datacenter IPs with a 403 "Just a moment…" page. The server shells out to `curl` with a browser-like header set, which passes the challenge (verified on Render); if `curl` is missing it falls back to `fetch`.

## How it was reverse engineered

`https://rea.tools` was installed for Hermes (`npx rea-agents@latest setup --client hermes`, registers the `rea` MCP server in `config.yaml`) and its CLI/Playwright capture support was used to inspect anikage.cc:

| Finding | Value |
| --- | --- |
| Frontend | SvelteKit (`_app/immutable/...`), Rubik font, dark theme tokens (`--surface:#0a0a0a`, `--surface-card:#121212`, `--fg:#ededed`, hot accent `#ff7423`) |
| Browse/search API | `GET /api/media/anime/browse?sort=trending\|popular\|score&q=&genres=&season=&year=&format=&status=&page=&limit=` |
| Anime detail | `GET /api/media/anime/{slug}` (includes `anilistId`, `recommendations`, `clearLogo`, `bannerImage`) |
| Episodes | `GET /api/media/anime/{slug}/episodes?view=site` |
| Servers / sub-dub | `GET /api/media/anime/{slug}/episodes/{n}/servers` |
| Stream sources | `GET /api/media/anime/{slug}/episodes/{n}/sources?provider=koto&lang=sub&server=koto` → opaque token; manifest at `https://og.bakayaro.live/m3u8/{token}` |
| Subtitles | `GET /api/subtitle?url=https://og.bakayaro.live/stream/{file}` → WebVTT |
| Comments | `GET https://auth.anikage.cc/api/comments?animeId={anilistId}&episode={n}&limit=20&sort=top` |
| Schedule | `GET /schedule` (SSR HTML; weekly list embedded as a SvelteKit payload object — parsed server-side into `/api/schedule`) |

Notes discovered along the way:
- Stream manifests answer with **"forbidden origin"** unless the request carries `Referer/Origin: https://anikage.cc` — the proxy adds them.
- The manifest returns normal `#EXTM3U` playlists and MPEG-TS segments (segment responses have odd content types), so the proxy rewrites playlist URIs through itself and streams segments/keys with Range support.
- Embed providers (`pam`, `zen`, …) return no `sources`, only `embedOptions[].url`; the watch page drops those into an `<iframe>`. Some embeds (e.g. settlar.io) send `X-Frame-Options: sameorigin` and will stay blank — pick another server.

## Project layout

```
server.mjs             Node server: static SPA + /api proxy + /api/stream (playlist rewriting, Range passthrough)
public/index.html      Shell, Rubik font, hls.js
public/styles.css      Theme, layout, player chrome, responsive rules
public/app.js          Router (hash), home/browse/info/watch/schedule/watchlist, HLS player, comments, progress store
public/vendor/hls.min.js  hls.js 1.5.20 (vendored)
screenshots/           Home / info / watch captures from the verification run
```

### API surface exposed by this server

| Route | Purpose |
| --- | --- |
| `GET /api/browse` | Catalogue (whitelisted query params, 2 min cache) |
| `GET /api/anime/:slug` | Anime detail |
| `GET /api/episodes/:slug` | Episode list |
| `GET /api/servers/:slug/:ep` | Streaming servers + sub/dub types |
| `GET /api/sources/:slug/:ep?provider=&lang=&server=` | Tokens / embed options / intro range / subtitles |
| `GET /api/subtitle?url=` | WebVTT text |
| `GET /api/comments?animeId=&episode=` | Episode comments |
| `GET /api/top?limit=&period=` | Most-viewed slugs |
| `GET /api/schedule` | Current week's airing schedule, grouped by day (15 min cache) |
| `GET /api/stream?u=<b64url>` | Playlist rewrite + segment/key/subtitle proxy (sends upstream Referer/Origin, Range passthrough) |

## Features

- **Home** — auto-rotating hero (banner art, poster, score/format/year/eps/genres, Watch now, Add to list, info), Continue watching, Trending now, New this season, Most popular, Top rated.
- **Browse** — debounced search, sort (trending / popular / top rated), 17 genre chips, season, year, format, status; load-more pagination; result count.
- **Anime page** — cover, banner, alt title, meta chips, genre links, synopsis, episode list (season selector), info panel, More like this.
- **Watch** — HLS.js player with custom controls (seek with drag, buffer bar, volume, speed, quality levels, source quality, subtitles selector, PiP, fullscreen, keyboard Space/←/→/F/M), Skip Intro, prev/next, auto-next, sub/dub toggle, server chips with EMBED fallback, episode sidebar with search + seasons, resume playback, comments.
- **Schedule** — week strip with real dates (today highlighted), local-time airings, airing/upcoming chips, poster + episode + status per row.
- **Auth** — sign-in / create-account modal (e-mail + password validation, guest mode); session kept in `localStorage` (`aninova:user`).
- **Design** — dark editorial theme, pill buttons, static skeleton placeholders (no spinner animations), custom scrollbars for the episode list, auth sheet and scroll containers, bottom sheets for filters on mobile.
- **Local state** — Continue watching progress, watchlist and comments in `localStorage` (`aninova:progress`, `aninova:watchlist`, `aninova:comments:*`).
- **Schedule / Watchlist** pages; `/` focuses search.

## Deploying

The container here has no public ingress, so run locally with `node server.mjs` and open `http://127.0.0.1:8080`. For public hosting deploy the folder to any Node host (VPS, Fly.io, Render, Railway) — it is a normal HTTP server listening on `$PORT`. A static-only host (GitHub Pages/Netlify) will not work by itself because the browser cannot call the upstream API cross-origin; keep the Node process in front.

## Disclaimer

Personal-use clone for learning. Metadata, episodes and streams come from the configured upstream; the content belongs to its respective rights holders.
