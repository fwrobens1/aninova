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
const UP_HEADERS = { 'user-agent': UA, referer: UP + '/', origin: UP };

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

const b64u = (s) => Buffer.from(s).toString('base64url');
const unb64u = (s) => Buffer.from(String(s), 'base64url').toString('utf8');

// ---------- tiny upstream fetcher with TTL cache + in-flight dedupe ----------
const cache = new Map();
const inflight = new Map();
async function upJson(url, { ttl = 60_000, headers = {} } = {}) {
  const hit = cache.get(url);
  if (hit && hit.exp > Date.now()) return hit.body;
  if (inflight.has(url)) return inflight.get(url);
  const p = (async () => {
    const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json', ...headers } });
    const text = await r.text();
    let body;
    try { body = JSON.parse(text); } catch { body = { error: 'upstream returned non-JSON', status: r.status }; }
    if (r.ok) cache.set(url, { exp: Date.now() + ttl, body });
    return body;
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
  const headers = { ...UP_HEADERS };
  if (req.headers.range) headers.range = req.headers.range;
  let up;
  try {
    up = await fetch(target, { headers, redirect: 'follow' });
  } catch (e) {
    res.writeHead(502, { 'content-type': 'text/plain' }); res.end('upstream fetch failed: ' + e.message); return;
  }
  if (!up.ok) {
    res.writeHead(up.status === 404 ? 404 : 502, { 'content-type': 'text/plain', 'access-control-allow-origin': '*' });
    res.end('upstream ' + up.status); return;
  }
  const ctype = up.headers.get('content-type') || '';
  const isM3u8 = /mpegurl/i.test(ctype);
  if (kind === 'auto') kind = isM3u8 ? 'playlist' : 'seg';
  if (kind === 'playlist' || isM3u8) {
    const text = await up.text();
    if (!text.trimStart().startsWith('#EXTM3U')) {
      // not actually a playlist — pass through bytes
      res.writeHead(200, { 'content-type': 'video/mp2t', 'access-control-allow-origin': '*' });
      res.end(text); return;
    }
    const body = rewritePlaylist(text, up.url || target);
    res.writeHead(200, {
      'content-type': 'application/vnd.apple.mpegurl',
      'access-control-allow-origin': '*',
      'cache-control': 'public, max-age=60',
    });
    res.end(body); return;
  }
  // binary segment / key: stream through preserving ranges
  const outHeaders = {
    'content-type': kind === 'sub' ? 'text/vtt; charset=utf-8' : (isM3u8 ? 'application/vnd.apple.mpegurl' : (ctype.startsWith('text/') ? 'video/mp2t' : ctype || 'video/mp2t')),
    'access-control-allow-origin': '*',
    'cache-control': 'public, max-age=86400',
  };
  if (up.headers.get('content-length')) outHeaders['content-length'] = up.headers.get('content-length');
  if (up.headers.get('content-range')) outHeaders['content-range'] = up.headers.get('content-range');
  if (up.headers.get('accept-ranges')) outHeaders['accept-ranges'] = up.headers.get('accept-ranges');
  res.writeHead(up.status, outHeaders);
  const buf = Buffer.from(await up.arrayBuffer());
  res.end(buf);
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
    if (p === '/api/debug/curl') {
      const target = url.searchParams.get('url') || `${UP}/api/media/anime/browse?sort=trending&limit=1`;
      const out = await new Promise((resolve) => {
        execFile('curl', ['-sS', '-m', '25', '-A', UA, '-H', 'accept: application/json', '-H', 'accept-language: en-US,en;q=0.9', '-H', `referer: ${UP}/`, '-o', '-', '-w', '\n__META__%{http_code} %{content_type}', target], { maxBuffer: 8 << 20 }, (err, stdout, stderr) => {
          resolve({ err: err ? String(err.message) : null, stderr: stderr.slice(0, 300), body: stdout.slice(0, 1500) });
        });
      });
      return send(res, 200, out);
    }
    if (p === '/api/debug/upstream') {
      const mode = url.searchParams.get('mode') || '0';
      const target = url.searchParams.get('url') || `${UP}/api/media/anime/browse?sort=trending&limit=2`;
      const profiles = [
        { 'user-agent': UA, accept: 'application/json' },
        { 'user-agent': UA, accept: 'application/json', 'accept-language': 'en-US,en;q=0.9', referer: UP + '/', origin: UP },
        { 'user-agent': UA, accept: 'application/json, text/plain, */*', 'accept-language': 'en-US,en;q=0.9', 'sec-ch-ua': '"Chromium";v="131", "Not_A Brand";v="24"', 'sec-ch-ua-mobile': '?0', 'sec-ch-ua-platform': '"Windows"', 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'cors', 'sec-fetch-site': 'same-origin', referer: UP + '/', origin: UP },
      ];
      const h = profiles[Number(mode) % profiles.length];
      const r = await fetch(target, { headers: h, redirect: 'follow' });
      const t = await r.text();
      return send(res, 200, { mode: Number(mode), status: r.status, ctype: r.headers.get('content-type'), server: r.headers.get('server'), cf: r.headers.get('cf-mitigated'), len: t.length, head: t.slice(0, 200) });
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
        const r = await fetch(`${UP}/api/subtitle?url=${encodeURIComponent(target)}`, { headers: { ...UP_HEADERS, accept: '*/*' } });
        vtt = await r.text();
        if (r.ok) cache.set(key, { exp: Date.now() + 600_000, body: vtt });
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
