// AniNova — a self-hosted anime streaming front end modeled on anikage.cc
// Zero-dependency Node server: static SPA + thin API/stream proxy.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 8080);
const UP = 'https://anikage.cc';
const AUTH = 'https://auth.anikage.cc';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

const b64u = (s) => Buffer.from(s).toString('base64url');
const unb64u = (s) => Buffer.from(String(s), 'base64url').toString('utf8');

// ---------- upstream fetcher: curl transport ----------
// anikage.cc / auth.anikage.cc sit behind Cloudflare's bot challenge, which
// rejects Node/undici's TLS fingerprint from datacenter IPs ("Just a moment…",
// HTTP 403). Spawning curl with a full browser header set passes the challenge
// reliably from hosts like Render, so every upstream request goes through curl
// when it is available, with plain fetch as the fallback (local/dev machines).

const CURL = process.env.CURL_BIN || 'curl';
let curlOk = null;
function hasCurl() {
  if (curlOk !== null) return Promise.resolve(curlOk);
  return new Promise((resolve) => {
    execFile(CURL, ['--version'], { timeout: 5000 }, (err) => { curlOk = !err; resolve(curlOk); });
  });
}

function curlRequest(url, { headers = {}, timeout = 30000, maxBuffer = 64 << 20 } = {}) {
  const h = {
    'user-agent': UA,
    accept: 'application/json, text/plain, */*',
    'accept-language': 'en-US,en;q=0.9',
    'sec-ch-ua': '"Chromium";v="131", "Not_A Brand";v="24"',
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': '"Windows"',
    'sec-fetch-dest': 'empty',
    'sec-fetch-mode': 'cors',
    'sec-fetch-site': 'same-origin',
    ...headers,
  };
  const args = ['-sS', '--compressed', '-L', '-m', String(Math.round(timeout / 1000) || 30), '-X', 'GET'];
  for (const [k, v] of Object.entries(h)) if (v != null) args.push('-H', `${k}: ${v}`);
  args.push('-w', '\n__CURLMETA__{"code":%{http_code},"ctype":"%{content_type}","url":"%{url_effective}","headers":%{header_json}}', '-o', '-', url);
  return new Promise((resolve, reject) => {
    execFile(CURL, args, { maxBuffer, timeout: timeout + 5000, encoding: 'buffer' }, (err, stdout, stderr) => {
      if (err && !stdout?.length) return reject(new Error(`curl: ${err.message} ${stderr ? String(stderr).slice(0, 200) : ''}`));
      const marker = Buffer.from('\n__CURLMETA__');
      const i = stdout.lastIndexOf(marker);
      if (i < 0) return reject(new Error('curl: missing meta'));
      let meta = {};
      try { meta = JSON.parse(stdout.subarray(i + marker.length).toString('utf8')); } catch { return reject(new Error('curl: bad meta')); }
      resolve({ status: meta.code, ctype: meta.ctype || '', finalUrl: meta.url || url, headers: meta.headers || {}, body: stdout.subarray(0, i) });
    });
  });
}

async function upFetchRaw(url, opts = {}) {
  if (await hasCurl()) return curlRequest(url, opts);
  const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json', ...(opts.headers || {}) }, redirect: 'follow' });
  return { status: r.status, ctype: r.headers.get('content-type') || '', finalUrl: r.url, headers: {}, body: Buffer.from(await r.arrayBuffer()) };
}

// ---------- schedule page scraper ----------
// anikage.cc/schedule embeds its weekly listing in the SvelteKit payload as a
// JS object literal: {type:"data",data:{schedule:[{id,weekStart,weekEnd},
// {day,schedule:[{episode,airingAt,media:{anilistId,slug,title,episodes,
// coverImage}}]}]}}. It isn't JSON, so we slice it with day markers and pull
// the fields we need with a regex instead of eval'ing the whole payload.
const ENTRY_RE = /\{episode:(\d+),airingAt:(\d+),media:\{anilistId:(\d+),slug:"([^"]+)",title:\{(?:english|romaji|userPreferred):(?:"([^"]*)"|null),[^{}]*\},episodes:(\d+|null),coverImage:\{extraLarge:"([^"]*)"/;
const DAY_RE = /\{day:"(\w+)",schedule:\[/g;

function parseSchedule(html) {
  const week = /\{id:"schedule",weekStart:(\d+),weekEnd:(\d+)\}/.exec(html);
  if (!week) return null;
  const base = week.index + week[0].length;
  const marks = [...html.slice(base).matchAll(DAY_RE)];
  const days = marks.map((m, i) => {
    const from = base + m.index;
    const to = i + 1 < marks.length ? base + marks[i + 1].index : html.length;
    const entries = [];
    const re = new RegExp(ENTRY_RE.source, 'g');
    for (const e of html.slice(from, to).matchAll(re)) {
      entries.push({
        episode: Number(e[1]),
        airingAt: Number(e[2]),
        media: {
          anilistId: Number(e[3]),
          slug: e[4],
          title: e[5] ? { english: e[5] } : {},
          episodes: e[6] === 'null' ? null : Number(e[6]),
          cover: e[7],
        },
      });
    }
    return { day: m[1], entries };
  });
  return { weekStart: Number(week[1]), weekEnd: Number(week[2]), days };
}

async function getSchedule() {
  const key = 'sched:' + UP;
  const hit = cache.get(key);
  if (hit && hit.exp > Date.now()) return hit.body;
  let html = '';
  try {
    const r = await upFetchRaw(`${UP}/schedule`, { headers: { 'accept': 'text/html,application/xhtml+xml,*/*;q=0.8', 'accept-language': 'en-US,en;q=0.9' }, timeout: 30000 });
    html = r.body.toString('utf8');
  } catch (e) { return { error: 'schedule fetch failed', message: e.message }; }
  const parsed = parseSchedule(html);
  if (!parsed) return { error: 'schedule payload not found' };
  const out = { ...parsed, generatedAt: Date.now() };
  cache.set(key, { exp: Date.now() + 15 * 60_000, body: out });
  return out;
}

const cache = new Map();
const inflight = new Map();
const CURL_HDR = { referer: UP + '/', origin: UP };
async function upJson(url, { ttl = 60_000, headers = {} } = {}) {
  const hit = cache.get(url);
  if (hit && hit.exp > Date.now()) return hit.body;
  if (inflight.has(url)) return inflight.get(url);
  const p = (async () => {
    let last = { error: 'upstream unavailable', status: 0 };
    for (let attempt = 0; attempt < 2; attempt++) {
      let r;
      try { r = await upFetchRaw(url, { headers: { ...CURL_HDR, ...headers } }); }
      catch (e) { last = { error: 'upstream request failed: ' + e.message, status: 0 }; continue; }
      const text = r.body.toString('utf8');
      let body;
      try { body = JSON.parse(text); } catch { body = { error: 'upstream returned non-JSON', status: r.status, upstream: r.ctype }; }
      if (r.status >= 200 && r.status < 300 && !(body && body.error)) { cache.set(url, { exp: Date.now() + ttl, body }); return body; }
      last = body;
      if (r.status !== 403 && r.status !== 429 && r.status !== 503) break;
      await new Promise((res2) => setTimeout(res2, 700));
    }
    return last;
  })().finally(() => inflight.delete(url));
  inflight.set(url, p);
  return p;
}

function send(res, status, obj, extra = {}) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': '*',
    'cache-control': 'no-store',
    ...extra,
  });
  res.end(body);
}

// ---------- HLS playlist rewriting ----------
function absolutize(u, base) { try { return new URL(u, base).toString(); } catch { return u; } }

function rewritePlaylist(text, baseUrl) {
  const out = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { out.push(''); continue; }
    if (line.startsWith('#')) {
      // URI="..." attributes inside tags (EXT-X-KEY, EXT-X-MAP, EXT-X-MEDIA, EXT-X-I-FRAME-STREAM-INF)
      out.push(line.replace(/URI="([^"]+)"/g, (_, uri) => `URI="/api/stream?u=${b64u(absolutize(uri, baseUrl))}"`));
      continue;
    }
    out.push(`/api/stream?u=${b64u(absolutize(line, baseUrl))}`);
  }
  return out.join('\n');
}

async function streamProxy(req, res, target, kind) {
  const headers = { ...CURL_HDR };
  if (req.headers.range) headers.range = req.headers.range;
  let up;
  try {
    up = await upFetchRaw(target, { headers, timeout: 45000, maxBuffer: 128 << 20 });
  } catch (e) {
    res.writeHead(502, { 'content-type': 'text/plain' }); res.end('upstream fetch failed: ' + e.message); return;
  }
  if (up.status < 200 || up.status >= 300) {
    res.writeHead(up.status === 404 ? 404 : 502, { 'content-type': 'text/plain', 'access-control-allow-origin': '*' });
    res.end('upstream ' + up.status); return;
  }
  const h = (name) => { const v = up.headers[name.toLowerCase()]; return Array.isArray(v) ? v[0] : v; };
  const ctype = up.ctype || '';
  const isM3u8 = /mpegurl/i.test(ctype);
  const bodyText = up.body.length < 4 << 20 ? up.body.toString('utf8') : '';
  const looksPlaylist = bodyText.startsWith('#EXTM3U');
  if (kind === 'auto') kind = (isM3u8 || looksPlaylist) ? 'playlist' : 'seg';
  if (kind === 'playlist') {
    if (!looksPlaylist) {
      // not actually a playlist — pass through bytes
      res.writeHead(200, { 'content-type': 'video/mp2t', 'access-control-allow-origin': '*' });
      res.end(up.body); return;
    }
    const body = rewritePlaylist(bodyText, up.finalUrl || target);
    res.writeHead(200, {
      'content-type': 'application/vnd.apple.mpegurl',
      'access-control-allow-origin': '*',
      'cache-control': 'public, max-age=60',
    });
    res.end(body); return;
  }
  // binary segment / key: pass through preserving ranges
  const outHeaders = {
    'content-type': kind === 'sub' ? 'text/vtt; charset=utf-8' : (isM3u8 ? 'application/vnd.apple.mpegurl' : (ctype.startsWith('text/') ? 'video/mp2t' : ctype || 'video/mp2t')),
    'access-control-allow-origin': '*',
    'cache-control': 'public, max-age=86400',
  };
  const cl = h('content-length'); if (cl) outHeaders['content-length'] = cl;
  const cr = h('content-range'); if (cr) outHeaders['content-range'] = cr;
  outHeaders['accept-ranges'] = 'bytes';
  res.writeHead(up.status, outHeaders);
  res.end(up.body);
}

// ---------- HTTP server ----------
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;

    if (p === '/api/stream') {
      const target = unb64u(url.searchParams.get('u') || '');
      if (!/^https:\/\//.test(target)) { send(res, 400, { error: 'bad u' }); return; }
      return streamProxy(req, res, target, url.searchParams.get('kind') || 'auto');
    }

    // ---- API proxies ----
    if (p === '/api/schedule') {
      const body = await getSchedule();
      return send(res, 200, body);
    }
    if (p === '/api/browse') {
      const allowed = ['q', 'sort', 'genres', 'season', 'year', 'status', 'format', 'page', 'limit', 'adult', 'type'];
      const qs = new URLSearchParams();
      for (const k of allowed) if (url.searchParams.get(k) != null) qs.set(k, url.searchParams.get(k));
      if (!qs.has('limit')) qs.set('limit', '24');
      if (!qs.has('page')) qs.set('page', '1');
      const body = await upJson(`${UP}/api/media/anime/browse?${qs}`, { ttl: 120_000 });
      return send(res, 200, body);
    }
    if (p === '/api/top') {
      const qs = new URLSearchParams();
      qs.set('limit', url.searchParams.get('limit') || '20');
      qs.set('period', url.searchParams.get('period') || 'today');
      const body = await upJson(`${AUTH}/api/views/top?${qs}`, { ttl: 120_000 });
      return send(res, 200, body);
    }
    if (p === '/api/comments') {
      const qs = new URLSearchParams();
      for (const k of ['animeId', 'episode', 'limit', 'sort', 'cursor']) if (url.searchParams.get(k) != null) qs.set(k, url.searchParams.get(k));
      const body = await upJson(`${AUTH}/api/comments?${qs}`, { ttl: 60_000 });
      return send(res, 200, body);
    }
    let m;
    if ((m = p.match(/^\/api\/anime\/([\w-]+)$/))) {
      const body = await upJson(`${UP}/api/media/anime/${encodeURIComponent(m[1])}`, { ttl: 300_000 });
      return send(res, 200, body);
    }
    if ((m = p.match(/^\/api\/episodes\/([\w-]+)$/))) {
      const body = await upJson(`${UP}/api/media/anime/${encodeURIComponent(m[1])}/episodes?view=site`, { ttl: 300_000 });
      return send(res, 200, body);
    }
    if ((m = p.match(/^\/api\/servers\/([\w-]+)\/(\d+)$/))) {
      const body = await upJson(`${UP}/api/media/anime/${encodeURIComponent(m[1])}/episodes/${m[2]}/servers`, { ttl: 300_000 });
      return send(res, 200, body);
    }
    if ((m = p.match(/^\/api\/sources\/([\w-]+)\/(\d+)$/))) {
      const qs = new URLSearchParams();
      for (const k of ['provider', 'lang', 'server']) if (url.searchParams.get(k) != null) qs.set(k, url.searchParams.get(k));
      const body = await upJson(`${UP}/api/media/anime/${encodeURIComponent(m[1])}/episodes/${m[2]}/sources?${qs}`, { ttl: 120_000 });
      return send(res, 200, body);
    }
    if ((m = p.match(/^\/api\/subtitle$/))) {
      const target = url.searchParams.get('url') || '';
      if (!/^https:\/\//.test(target)) { send(res, 400, { error: 'bad url' }); return; }
      const key = 'sub:' + target;
      let vtt = cache.get(key)?.body;
      if (!vtt) {
        const r = await upFetchRaw(`${UP}/api/subtitle?url=${encodeURIComponent(target)}`, { headers: CURL_HDR, timeout: 30000 });
        vtt = r.body.toString('utf8');
        if (r.status >= 200 && r.status < 300) cache.set(key, { exp: Date.now() + 600_000, body: vtt });
      }
      res.writeHead(200, { 'content-type': 'text/vtt; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=600' });
      res.end(vtt); return;
    }

    // ---- static files ----
    let file = decodeURIComponent(p);
    if (file === '/' || !path.extname(file)) file = '/index.html';
    const full = path.join(PUBLIC, path.normalize(file).replace(/^(\.\.[/\\])+/, ''));
    if (!full.startsWith(PUBLIC)) { res.writeHead(403); res.end(); return; }
    fs.stat(full, (err, st) => {
      if (err || !st.isFile()) { // SPA fallback
        const idx = path.join(PUBLIC, 'index.html');
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        fs.createReadStream(idx).pipe(res); return;
      }
      res.writeHead(200, {
        'content-type': MIME[path.extname(full)] || 'application/octet-stream',
        'cache-control': full.includes('/vendor/') ? 'public, max-age=604800' : 'no-cache',
      });
      fs.createReadStream(full).pipe(res);
    });
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 500, { error: String(e && e.message || e) });
    else res.end();
  }
});

server.listen(PORT, '0.0.0.0', () => console.log(`AniNova running on http://127.0.0.1:${PORT}`));
