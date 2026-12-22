// AniNova SPA — vanilla JS, hash routing, hls.js playback through the local proxy.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const app = $('#app');
const topbar = $('#topbar');
const footer = $('#footer');

const ICONS = {
  play: '<path d="M8 5.14v13.72L19 12 8 5.14Z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" stroke="none"/>',
  next: '<path d="M5 5.5v13l10-6.5-10-6.5ZM17 5v14" stroke-width="2"/>',
  prev: '<path d="M19 5.5v13l-10-6.5 10-6.5ZM7 5v14" stroke-width="2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  star: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8L12 3.6Z" fill="currentColor" stroke="none"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  volume: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4Z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4Z"/><path d="m16 9.5 5 5m0-5-5 5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1Z"/>',
  fullscreen: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
  pip: '<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="12" width="6" height="4" rx="1" fill="currentColor" stroke="none"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
  heart: '<path d="M12 20s-7-4.4-7-9.3A4.2 4.2 0 0 1 12 7.8a4.2 4.2 0 0 1 7 2.9C19 15.6 12 20 12 20Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
};
const svg = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const stripHtml = (s) => String(s ?? '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim();
const titleOf = (t) => (t && (t.english || t.userPreferred || t.romaji || t.native)) || 'Untitled';
const altTitleOf = (t, primary) => { if (!t) return ''; const x = t.romaji || t.native || t.english; return x && x !== primary ? x : ''; };
const fmtNum = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(0) + 'K' : String(n ?? 0);
const fmtTime = (t) => { t = Math.max(0, Math.floor(t || 0)); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60; return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(s).padStart(2, '0'); };
const fmtDate = (d) => { if (!d) return ''; const dt = new Date(d); return isNaN(dt) ? '' : dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); };
const fmtAgo = (d) => { const s = (Date.now() - new Date(d).getTime()) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + 'm ago'; if (s < 86400) return Math.floor(s / 3600) + 'h ago'; if (s < 2592000) return Math.floor(s / 86400) + 'd ago'; return fmtDate(d); };
const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const b64u = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const toast = (msg) => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2200); };

async function api(path) {
  const r = await fetch(path, { headers: { accept: 'application/json' } });
  const body = await r.json().catch(() => ({ error: 'Bad JSON from API' }));
  if (!r.ok || (body && body.error)) throw new Error((body && body.error) || 'API ' + r.status);
  return body;
}

/* ---------------- progress (localStorage) ---------------- */
const PKEY = 'aninova:progress';
const getProgress = () => { try { return JSON.parse(localStorage.getItem(PKEY) || '{}'); } catch { return {}; } };
function saveProgress(slug, data) { const p = getProgress(); p[slug] = { ...(p[slug] || {}), ...data, updated: Date.now() }; try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch { /* quota */ } }
const WKEY = 'aninova:watchlist';
const getWatchlist = () => { try { return JSON.parse(localStorage.getItem(WKEY) || '[]'); } catch { return []; } };
function toggleWatchlist(item) {
  const list = getWatchlist(); const i = list.findIndex((x) => x.slug === item.slug);
  if (i >= 0) { list.splice(i, 1); toast('Removed from watchlist'); } else { list.unshift(item); toast('Added to watchlist'); }
  localStorage.setItem(WKEY, JSON.stringify(list.slice(0, 100)));
}

/* ---------------- shared UI ---------------- */
function card(item, opts = {}) {
  const title = titleOf(item.title); const score = item.averageScore ? (item.averageScore / 10).toFixed(1) : null;
  const epCount = item.totalEpisodes ?? item.episodeCount;
  const airing = item.status === 'RELEASING' || (item.nextAiringEpisode && item.nextAiringEpisode.airingAt);
  const dub = item.dubCount && item.subCount && item.dubCount >= item.subCount && airing;
  const sub = item.status === 'FINISHED' && epCount ? `${epCount} eps` : item.format || '';
  return `<a class="card" href="#/anime/${esc(item.slug)}" title="${esc(title)}">
    <div class="poster">
      <img loading="lazy" src="${esc(item.coverImage?.large || item.coverImage?.medium || item.coverImage || '')}" alt="${esc(title)}" />
      ${score ? `<span class="badge score${score < 6.5 ? ' low' : ''}">${svg('star')}${score}</span>` : ''}
      ${epCount ? `<span class="badge eps">${item.status === 'RELEASING' && item.nextAiringEpisode ? 'EP ' + (item.nextAiringEpisode.episode - 1) : 'Sub: ' + epCount}</span>` : ''}
      ${dub ? `<span class="badge airing">Dub</span>` : airing ? `<span class="badge airing">Airing</span>` : ''}
    </div>
    <div class="title">${esc(title)}</div>
    <div class="sub">${esc([item.format, item.year || item.seasonYear, sub].filter(Boolean).join(' • '))}</div>
  </a>`;
}

function rowsSkeleton(n = 8) {
  return Array.from({ length: n }, () => `<div class="card"><div class="poster" style="background:var(--card);animation:pulse 1.4s infinite"></div><div class="title" style="height:14px;background:var(--card);border-radius:4px;margin-top:9px"></div></div>`).join('');
}

function renderTopbar() {
  const route = location.hash.replace(/^#/, '') || '/';
  const active = (p) => route === p || (p !== '/' && route.startsWith(p)) ? ' class="active"' : '';
  topbar.innerHTML = `
    <a class="brand" href="#/"><span class="mark">A</span><span>Ani<span class="dot">Nova</span></span></a>
    <nav class="navlinks">
      <a href="#/"${active('/')}>Home</a>
      <a href="#/browse"${active('/browse')}>Browse</a>
      <a href="#/schedule"${active('/schedule')}>Schedule</a>
      <a href="#/watchlist"${active('/watchlist')}>Watchlist</a>
    </nav>
    <div class="spacer"></div>
    <form class="navsearch" id="navSearch">
      <input type="search" placeholder="Search anime…" aria-label="Search anime" />
      ${svg('search')}
    </form>
    <button class="iconbtn" id="randomBtn" title="Surprise me">${svg('clock')}</button>
    <button class="signin" id="signinBtn">Sign in</button>`;
  $('#navSearch').addEventListener('submit', (e) => { e.preventDefault(); const q = e.target.querySelector('input').value.trim(); if (q) location.hash = `#/browse?q=${encodeURIComponent(q)}`; });
  $('#randomBtn').addEventListener('click', async () => { try { const d = await api(`/api/browse?sort=trending&limit=24&page=${1 + Math.floor(Math.random() * 5)}`); const pick = d.data?.[Math.floor(Math.random() * d.data.length)]; if (pick) location.hash = `#/anime/${pick.slug}`; } catch { toast('Could not pick something'); } });
  $('#signinBtn').addEventListener('click', () => toast('Sign-in is local-only in this build'));
}

function renderFooter() {
  footer.innerHTML = `<div class="footer-grid">
      <div style="max-width:280px"><a class="brand" href="#/" style="margin-bottom:12px"><span class="mark">A</span><span>Ani<span class="dot">Nova</span></span></a>
        <p style="margin:0;line-height:1.6">A self-hosted anime streaming front end. Metadata, episodes and streams are proxied from the upstream source configured in <code>server.mjs</code>.</p></div>
      <div><h4>Browse</h4><a href="#/browse?sort=trending">Trending</a><a href="#/browse?sort=popular">Popular</a><a href="#/browse?sort=score">Top rated</a><a href="#/browse?format=MOVIE">Movies</a></div>
      <div><h4>Library</h4><a href="#/watchlist">Watchlist</a><a href="#/browse?status=RELEASING">Currently airing</a><a href="#/browse?season=${currentSeason()}&year=${new Date().getFullYear()}">This season</a></div>
      <div><h4>About</h4><a href="#/">Home</a><a href="https://anilist.co" target="_blank" rel="noopener">AniList data</a></div>
    </div>
    <div class="fine"><span>© ${new Date().getFullYear()} AniNova · Built as a design/feature clone for personal use.</span><span>Press <kbd>/</kbd> to search</span></div>`;
}

function currentSeason() { const m = new Date().getMonth(); return m < 3 ? 'WINTER' : m < 6 ? 'SPRING' : m < 9 ? 'SUMMER' : 'FALL'; }

/* ---------------- HOME ---------------- */
async function renderHome() {
  app.innerHTML = `<section class="hero" id="hero"><div class="hero-bg" id="heroBg"></div>
      <div class="hero-inner"><div id="heroContent" style="max-width:820px"><div class="hero-title" style="opacity:.5">Loading…</div></div></div>
      <div class="hero-dots" id="heroDots"></div></section>
    <section class="section" id="cwSection" style="display:none"></section>
    <section class="section"><div class="section-head"><h2>Trending now</h2><span class="pill-hot">HOT</span><a class="viewall" href="#/browse?sort=trending">View all ${svg('chevron')}</a></div>
      <div class="row scroll-x" id="rowTrending">${rowsSkeleton()}</div></section>
    <section class="section"><div class="section-head"><h2>New this season</h2><a class="viewall" href="#/browse?season=${currentSeason()}&year=${new Date().getFullYear()}">View all ${svg('chevron')}</a></div>
      <div class="grid" id="gridSeason" style="padding:0">${rowsSkeleton(6)}</div></section>
    <section class="section"><div class="section-head"><h2>Most popular</h2><a class="viewall" href="#/browse?sort=popular">View all ${svg('chevron')}</a></div>
      <div class="row scroll-x" id="rowPopular">${rowsSkeleton()}</div></section>
    <section class="section"><div class="section-head"><h2>Top rated</h2><a class="viewall" href="#/browse?sort=score">View all ${svg('chevron')}</a></div>
      <div class="row scroll-x" id="rowTop">${rowsSkeleton()}</div></section>`;

  renderContinueWatching();

  const fail = (e) => ({ data: [], _err: e && e.message });
  const [trending, season, popular, top] = await Promise.all([
    api('/api/browse?sort=trending&limit=20&page=1').catch(fail),
    api(`/api/browse?sort=popular&season=${currentSeason()}&year=${new Date().getFullYear()}&limit=12`).catch(fail),
    api('/api/browse?sort=popular&limit=20&page=1').catch(fail),
    api('/api/browse?sort=score&limit=20&page=1').catch(fail),
  ]);
  const allFailed = [trending, season, popular, top].every((x) => !x.data.length);

  $('#rowTrending').innerHTML = trending.data.map((x) => card(x)).join('');
  const sGrid = $('#gridSeason'); sGrid.style.padding = ''; sGrid.innerHTML = season.data.map((x) => card(x)).join('');
  $('#rowPopular').innerHTML = popular.data.map((x) => card(x)).join('');
  $('#rowTop').innerHTML = top.data.map((x) => card(x)).join('');

  // Hero: top 5 trending, enriched with synopsis/logo
  const heroes = trending.data.slice(0, 5);
  if (!heroes.length) {
    const msg = allFailed ? 'The upstream catalogue is not answering right now. Try again in a moment.' : 'Upstream returned no results.';
    $('#hero').innerHTML = `<div class="empty" style="display:grid;place-items:center;height:100%"><div><h3>Nothing to show</h3><p>${esc(msg)}</p><button class="btn btn-ghost btn-sm" onclick="location.reload()" style="margin-top:10px">Retry</button></div></div>`;
    return;
  }
  const infos = await Promise.all(heroes.map((h) => api(`/api/anime/${h.slug}`).then((d) => d.anime).catch(() => h)));
  let idx = 0, timer;
  const paint = () => {
    if (!$('#heroBg')) { clearInterval(timer); return; }
    const a = infos[idx];
    const t = titleOf(a.title);
    $('#heroBg').style.backgroundImage = `url("${a.bannerImage || a.fanart || a.coverImage?.large || ''}")`;
    $('#heroContent').innerHTML = `
      ${a.clearLogo ? `<img class="hero-logo" src="${esc(a.clearLogo)}" alt="" onerror="this.remove()"/>` : ''}
      <h1 class="hero-title">${a.clearLogo ? '' : esc(t)}</h1>
      <div class="hero-meta">
        ${a.averageScore ? `<span class="meta-chip" style="color:#ffd166">${svg('star')}${(a.averageScore / 10).toFixed(1)}</span>` : ''}
        ${a.format ? `<span class="meta-chip">${esc(a.format)}</span>` : ''}
        ${a.year ? `<span class="meta-chip">${esc(a.year)}</span>` : ''}
        ${a.totalEpisodes ? `<span class="meta-chip">${a.totalEpisodes} eps</span>` : ''}
        ${a.genres?.slice(0, 3).map((g) => `<span class="meta-chip">${esc(g)}</span>`).join('') || ''}
      </div>
      <p class="hero-desc">${esc(stripHtml(a.description).slice(0, 420))}</p>
      <div class="hero-actions">
        <a class="btn btn-play" href="#/watch/${esc(a.slug)}?ep=1">${svg('play')}Play</a>
        <a class="btn btn-ghost" href="#/anime/${esc(a.slug)}">${svg('info')}More info</a>
      </div>`;
    $$('#heroDots button').forEach((b, i) => b.classList.toggle('on', i === idx));
  };
  $('#heroDots').innerHTML = infos.map((_, i) => `<button aria-label="Slide ${i + 1}"></button>`).join('');
  $$('#heroDots button').forEach((b, i) => b.addEventListener('click', () => { idx = i; paint(); restart(); }));
  const restart = () => { clearInterval(timer); timer = setInterval(() => { idx = (idx + 1) % infos.length; paint(); }, 8000); };
  paint(); restart();
}

function renderContinueWatching() {
  const p = getProgress(); const items = Object.entries(p).map(([slug, v]) => ({ slug, ...v })).filter((x) => x.ep && x.d).sort((a, b) => b.updated - a.updated).slice(0, 12);
  const sec = $('#cwSection'); if (!sec) return;
  if (!items.length) { sec.style.display = 'none'; return; }
  sec.style.display = '';
  sec.innerHTML = `<div class="section-head"><h2>Continue watching</h2></div><div class="cw-scroll scroll-x">${items.map((x) => `
    <div class="cw-item" data-href="#/watch/${esc(x.slug)}?ep=${x.ep}" role="link" tabindex="0">
      <div class="cw-thumb"><img loading="lazy" src="${esc(x.cover || '')}" alt=""/><div class="bar"><i style="width:${Math.min(100, Math.round((x.t / (x.d || 1)) * 100))}%"></i></div><span class="ep">EP ${x.ep} · ${fmtTime(x.d - x.t)} left</span></div>
      <div class="title">${esc(x.animeTitle || x.title || '')}</div></div>`).join('')}</div>`;
  $$('.cw-item', sec).forEach((el) => el.addEventListener('click', () => { location.hash = el.dataset.href; }));
}

/* ---------------- BROWSE ---------------- */
const GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Ecchi', 'Fantasy', 'Horror', 'Mecha', 'Music', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller'];
const SORTS = { trending: 'Trending', popular: 'Most popular', score: 'Top rated' };
const browseState = { items: [], page: 1, hasNext: false, loading: false };

async function renderBrowse(params) {
  const q = params.get('q') || '', sort = params.get('sort') || 'trending', genres = params.get('genres') || '', season = params.get('season') || '', year = params.get('year') || '', format = params.get('format') || '', status = params.get('status') || '';
  const years = Array.from({ length: 30 }, (_, i) => new Date().getFullYear() - i);
  app.innerHTML = `<div class="page-head"><h1>${q ? `Results for “${esc(q)}”` : 'Browse anime'}</h1><p>Search the catalogue, filter by genre, season, format and status.</p></div>
    <div class="filters">
      <input type="search" id="bq" placeholder="Search anime…" value="${esc(q)}" />
      <select id="bsort">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}"${k === sort ? ' selected' : ''}>${v}</option>`).join('')}</select>
      <select id="bseason"><option value="">Any season</option>${['WINTER', 'SPRING', 'SUMMER', 'FALL'].map((s) => `<option value="${s}"${s === season ? ' selected' : ''}>${s[0] + s.slice(1).toLowerCase()}</option>`).join('')}</select>
      <select id="byear"><option value="">Any year</option>${years.map((y) => `<option value="${y}"${String(y) === year ? ' selected' : ''}>${y}</option>`).join('')}</select>
      <select id="bformat"><option value="">Any format</option>${['TV', 'MOVIE', 'OVA', 'ONA', 'SPECIAL'].map((f) => `<option value="${f}"${f === format ? ' selected' : ''}>${f}</option>`).join('')}</select>
      <select id="bstatus"><option value="">Any status</option>${[['RELEASING', 'Airing'], ['FINISHED', 'Finished'], ['NOT_YET_RELEASED', 'Upcoming']].map(([v, l]) => `<option value="${v}"${v === status ? ' selected' : ''}>${l}</option>`).join('')}</select>
    </div>
    <div class="chips" id="bgenres">${GENRES.map((g) => `<button class="chip${genres.split(',').includes(g) ? ' on' : ''}" data-g="${g}">${g}</button>`).join('')}</div>
    <div class="results-info" id="binfo"></div>
    <div class="grid" id="bgrid"></div>
    <div class="loadmore" id="bmore"></div>`;

  browseState.items = []; browseState.page = 1;
  const build = () => {
    const p = new URLSearchParams();
    if (q) p.set('q', q); if (sort) p.set('sort', sort); if (genres) p.set('genres', genres); if (season) p.set('season', season); if (year) p.set('year', year); if (format) p.set('format', format); if (status) p.set('status', status);
    return p;
  };
  const go = () => { const p = build(); location.hash = '#/browse' + (p.toString() ? '?' + p.toString() : ''); };
  const load = async (reset) => {
    if (browseState.loading) return; browseState.loading = true;
    if (reset) { browseState.items = []; browseState.page = 1; $('#bgrid').innerHTML = rowsSkeleton(12); $('#bmore').innerHTML = ''; }
    const p = build(); p.set('limit', '24'); p.set('page', browseState.page);
    try {
      const d = await api('/api/browse?' + p);
      if (reset) $('#bgrid').innerHTML = '';
      browseState.items.push(...d.data); browseState.hasNext = d.hasNext; browseState.total = d.total;
      $('#bgrid').innerHTML = browseState.items.map((x) => card(x)).join('');
      $('#binfo').innerHTML = browseState.items.length ? `${d.total?.toLocaleString?.() ?? d.total} titles` : '';
      $('#bmore').innerHTML = browseState.hasNext ? `<button class="btn btn-ghost btn-sm" id="loadmoreBtn">Load more</button>` : (browseState.items.length ? '<span style="color:var(--muted);font-size:13px">You have reached the end</span>' : '');
      if (!browseState.items.length) $('#bgrid').innerHTML = `<div class="empty" style="grid-column:1/-1"><h3>No results</h3><p>Try a different search or clear some filters.</p></div>`;
      const lm = $('#loadmoreBtn'); if (lm) lm.addEventListener('click', () => { browseState.page++; load(false); });
    } catch (e) { $('#bgrid').innerHTML = `<div class="empty" style="grid-column:1/-1"><h3>Could not load</h3><p>${esc(e.message)}</p></div>`; }
    browseState.loading = false;
  };
  $('#bq').addEventListener('input', debounce((e) => { const v = e.target.value.trim(); const p = build(); v ? p.set('q', v) : p.delete('q'); location.hash = '#/browse' + (p.toString() ? '?' + p.toString() : ''); }, 450));
  $('#bq').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.target.blur(); } });
  $('#bsort').addEventListener('change', (e) => { const p = build(); p.set('sort', e.target.value); location.hash = '#/browse?' + p; });
  for (const [id, key] of [['bseason', 'season'], ['byear', 'year'], ['bformat', 'format'], ['bstatus', 'status']]) {
    $(`#${id}`).addEventListener('change', (e) => { const p = build(); e.target.value ? p.set(key, e.target.value) : p.delete(key); location.hash = '#/browse' + (p.toString() ? '?' + p : ''); });
  }
  $$('#bgenres .chip').forEach((c) => c.addEventListener('click', () => {
    const set = new Set(genres.split(',').filter(Boolean)); set.has(c.dataset.g) ? set.delete(c.dataset.g) : set.add(c.dataset.g);
    const p = build(); set.size ? p.set('genres', [...set].join(',')) : p.delete('genres'); location.hash = '#/browse?' + p;
  }));
  await load(true);
}

/* ---------------- INFO ---------------- */
async function renderInfo(slug) {
  app.innerHTML = `<div class="page-head"><h1 style="opacity:.5">Loading…</h1></div>`;
  let anime, eps = [];
  try {
    const [a, e] = await Promise.all([api(`/api/anime/${slug}`), api(`/api/episodes/${slug}`).catch(() => [])]);
    anime = a.anime; eps = Array.isArray(e) ? e : [];
  } catch (err) { app.innerHTML = `<div class="empty"><h3>Not found</h3><p>We couldn't load this title (${esc(err.message)}).</p><a class="btn btn-ghost btn-sm" href="#/browse" style="margin-top:12px">Browse anime</a></div>`; return; }
  const title = titleOf(anime.title); const alt = altTitleOf(anime.title, title);
  const seasons = [...new Set(eps.map((e) => e.seasonName || 'Season ' + (e.seasonNumber || 1)))];
  const inList = getWatchlist().some((x) => x.slug === slug);
  document.title = `${title} — AniNova`;
  const epCount = anime.totalEpisodes || anime.episodeCount || eps.length;
  app.innerHTML = `
    <div class="info-banner"><div class="bg" style="background-image:url('${esc(anime.bannerImage || anime.fanart || anime.coverImage?.large || '')}')"></div></div>
    <div class="info-wrap">
      <div class="info-cover"><img src="${esc(anime.coverImage?.large || anime.coverImage?.medium || '')}" alt="${esc(title)}"/></div>
      <div class="info-main">
        <h1>${esc(title)}</h1>
        ${alt ? `<div class="info-alt">${esc(alt)}</div>` : ''}
        <div class="info-meta">
          ${anime.averageScore ? `<span class="meta-chip" style="color:#ffd166">${svg('star')}${(anime.averageScore / 10).toFixed(1)} <span style="color:var(--muted)">${fmtNum(anime.popularity)}</span></span>` : ''}
          ${anime.format ? `<span class="meta-chip">${esc(anime.format)}</span>` : ''}
          ${anime.status ? `<span class="meta-chip">${esc(anime.status.replace(/_/g, ' ').toLowerCase())}</span>` : ''}
          ${epCount ? `<span class="meta-chip">${epCount} episodes</span>` : ''}
          ${anime.season && anime.year ? `<span class="meta-chip">${esc(anime.season[0] + anime.season.slice(1).toLowerCase())} ${anime.year}</span>` : (anime.year ? `<span class="meta-chip">${anime.year}</span>` : '')}
          ${anime.duration ? `<span class="meta-chip">${anime.duration} min</span>` : ''}
        </div>
        <div class="genre-row">${(anime.genres || []).map((g) => `<a class="genre" href="#/browse?genres=${encodeURIComponent(g)}">${esc(g)}</a>`).join('')}</div>
        <div class="info-desc">${esc(stripHtml(anime.description || anime.malDescription || 'No synopsis available.'))}</div>
        <div class="info-actions">
          ${eps.length ? `<a class="btn btn-play" href="#/watch/${esc(slug)}?ep=${eps[0].number}">${svg('play')}Play episode ${eps[0].number}</a>` : ''}
          <button class="btn btn-ghost" id="wlBtn">${svg('heart')}${inList ? 'In watchlist' : 'Add to watchlist'}</button>
        </div>
      </div>
    </div>
    <div class="info-body">
      <div>
        ${eps.length ? `<h2 style="font-size:18px;margin:0 0 12px">Episodes <span style="color:var(--muted);font-weight:400;font-size:13.5px">· ${eps.length}</span></h2>
          ${seasons.length > 1 ? `<select id="seasonSel" style="height:36px;border-radius:9px;background:var(--fill);border:1px solid var(--line);padding:0 10px;margin-bottom:12px">${seasons.map((s) => `<option>${esc(s)}</option>`).join('')}</select>` : ''}
          <div class="ep-list" id="epList"></div>` : `<div class="empty" style="padding:20px 0;text-align:left"><h3>No episodes yet</h3><p>This title has no released episodes in the library right now.</p></div>`}
      </div>
      <aside>
        <div class="panel"><h3>Information</h3>
          ${anime.startDate ? `<div class="fact"><span>Started</span><span>${esc(anime.startDate)}</span></div>` : ''}
          ${anime.endDate ? `<div class="fact"><span>Finished</span><span>${esc(anime.endDate)}</span></div>` : ''}
          ${anime.studios?.length ? `<div class="fact"><span>Studio</span><span>${esc(anime.studios.map((s) => s.name).slice(0, 2).join(', '))}</span></div>` : ''}
          ${anime.source ? `<div class="fact"><span>Source</span><span>${esc(anime.source)}</span></div>` : ''}
          ${anime.malScore ? `<div class="fact"><span>MAL score</span><span>${esc(anime.malScore)} (${fmtNum(anime.malScoredBy)} votes)</span></div>` : ''}
          ${anime.rating ? `<div class="fact"><span>Rating</span><span>${esc(anime.rating.toUpperCase())}</span></div>` : ''}
          ${anime.episodeCount ? `<div class="fact"><span>Available</span><span>Sub ${anime.subCount ?? '—'} · Dub ${anime.dubCount ?? '—'}</span></div>` : ''}
        </div>
      </aside>
    </div>
    ${anime.recommendations?.length ? `<section class="section"><div class="section-head"><h2>More like this</h2></div><div class="row scroll-x">${anime.recommendations.slice(0, 16).map((r) => card(r)).join('')}</div></section>` : ''}`;

  const paintEps = (seasonName) => {
    const list = eps.filter((e) => !seasonName || (e.seasonName || 'Season ' + (e.seasonNumber || 1)) === seasonName);
    $('#epList').innerHTML = list.map((e) => `<a class="ep-btn" href="#/watch/${esc(slug)}?ep=${e.number}"><span class="num">${e.number}</span><span class="t">${esc(e.title || 'Episode ' + e.number)}</span></a>`).join('');
  };
  if (eps.length) {
    paintEps(seasons[0]);
    const sel = $('#seasonSel'); if (sel) sel.addEventListener('change', () => paintEps(sel.value));
  }
  $('#wlBtn').addEventListener('click', () => { toggleWatchlist({ slug, title, cover: anime.coverImage?.large || anime.coverImage?.medium || '', year: anime.year }); const inL = getWatchlist().some((x) => x.slug === slug); $('#wlBtn').innerHTML = `${svg('heart')}${inL ? 'In watchlist' : 'Add to watchlist'}`; });
}

/* ---------------- WATCHLIST ---------------- */
function renderWatchlist() {
  const list = getWatchlist();
  app.innerHTML = `<div class="page-head"><h1>Your watchlist</h1><p>${list.length ? list.length + ' saved titles' : 'Nothing saved yet'}</p></div>
    ${list.length ? `<div class="grid" style="padding-top:20px">${list.map((x) => card({ slug: x.slug, title: { english: x.title }, coverImage: { large: x.cover }, year: x.year })).join('')}</div>` : `<div class="empty"><h3>Your watchlist is empty</h3><p>Open any anime and press “Add to watchlist”.</p><a class="btn btn-ghost btn-sm" href="#/browse" style="margin-top:10px">Browse anime</a></div>`}`;
}

/* ---------------- SCHEDULE ---------------- */
async function renderSchedule() {
  app.innerHTML = `<div class="page-head"><h1>Schedule</h1><p>Currently airing titles, most anticipated first.</p></div><div class="grid" style="padding-top:20px">${rowsSkeleton(12)}</div>`;
  try {
    const d = await api('/api/browse?status=RELEASING&sort=popular&limit=48');
    app.innerHTML = `<div class="page-head"><h1>Schedule</h1><p>Currently airing titles — ${d.total ?? d.data.length} shows.</p></div><div class="grid" style="padding-top:20px">${d.data.map((x) => card(x)).join('')}</div>`;
  } catch (e) { app.innerHTML = `<div class="empty"><h3>Could not load schedule</h3><p>${esc(e.message)}</p></div>`; }
}

/* ---------------- WATCH ---------------- */
const SERVER_LABELS = { koto: 'Koto', rai: 'Rai', kage: 'Kage', kite: 'Kite', ken: 'Ken', pam: 'Nova', 'e-koto': 'Lyra', zen: 'Vega', yuki: 'Orion' };

async function renderWatch(slug, params) {
  const epNum = Number(params.get('ep') || 1);
  document.title = 'Watch — AniNova';
  app.innerHTML = `<div class="watch"><div><div class="player-shell paused" id="playerShell"><div class="player-loading"><div><div class="spinner"></div>Loading episode…</div></div></div></div>
      <aside class="side"><div class="side-head"><h3>Episodes</h3><span class="count" id="epCount"></span></div><div class="side-search"><input id="epSearch" placeholder="Search episodes…"/></div><div class="side-list" id="epList"></div></aside></div>
    <section class="comments" id="comments"></section>`;
  let anime, eps, servers = [];
  try {
    const [a, e] = await Promise.all([api(`/api/anime/${slug}`), api(`/api/episodes/${slug}`)]);
    anime = a.anime; eps = Array.isArray(e) ? e : [];
  } catch (err) { app.innerHTML = `<div class="empty"><h3>Could not load this episode</h3><p>${esc(err.message)}</p><a class="btn btn-ghost btn-sm" href="#/browse" style="margin-top:10px">Browse anime</a></div>`; return; }
  if (!eps.length) { app.innerHTML = `<div class="empty"><h3>No episodes available</h3><p>This title has no released episodes yet.</p><a class="btn btn-ghost btn-sm" href="#/anime/${esc(slug)}" style="margin-top:10px">Back to series</a></div>`; return; }
  const ep = eps.find((e) => e.number === epNum) || eps[0];
  document.title = `${titleOf(anime.title)} — Episode ${ep.number} — AniNova`;
  const idx = eps.indexOf(ep); const prevEp = eps[idx - 1], nextEp = eps[idx + 1];

  // secondary layout under player
  const main = $('.watch > div');
  main.insertAdjacentHTML('beforeend', `
    <h1 class="watch-title">${esc(ep.title || 'Episode ' + ep.number)}</h1>
    <div class="watch-sub"><a href="#/anime/${esc(slug)}" style="color:#fff;font-weight:500">${esc(titleOf(anime.title))}</a><span>·</span><span>Episode ${ep.number}${ep.seasonName ? ' · ' + esc(ep.seasonName) : ''}</span>${ep.airDate ? `<span>·</span><span>${esc(fmtDate(ep.airDate))}</span>` : ''}${ep.rating ? `<span>·</span><span style="color:#ffd166">★ ${Number(ep.rating).toFixed(1)}</span>` : ''}</div>
    <div class="watch-actions">
      <div class="seg" id="langSeg"></div>
      ${prevEp ? `<a class="btn btn-ghost" href="#/watch/${esc(slug)}?ep=${prevEp.number}">${svg('prev')}Previous</a>` : ''}
      ${nextEp ? `<a class="btn btn-ghost" href="#/watch/${esc(slug)}?ep=${nextEp.number}">Next episode${svg('next')}</a>` : ''}
      <a class="btn btn-ghost" href="#/anime/${esc(slug)}">${svg('info')}Series info</a>
    </div>
    <div class="server-chips" id="serverChips"></div>
    ${ep.description ? `<p class="watch-desc clamped" id="epDesc">${esc(stripHtml(ep.description))}</p><button class="link-btn" id="descToggle">Show more</button>` : ''}`);

  // episodes side list
  const seasons = [...new Set(eps.map((e) => e.seasonName || 'Season ' + (e.seasonNumber || 1)))];
  if (seasons.length > 1) {
    $('.side-head').insertAdjacentHTML('beforeend', `<select id="sideSeason">${seasons.map((s) => `<option>${esc(s)}</option>`).join('')}</select>`);
  }
  const paintList = (query = '') => {
    const sn = $('#sideSeason')?.value || '';
    const list = eps.filter((e) => (!sn || (e.seasonName || 'Season ' + (e.seasonNumber || 1)) === sn) && (!query || (e.title || '').toLowerCase().includes(query)));
    $('#epCount').textContent = `${list.length} / ${eps.length}`;
    $('#epList').innerHTML = list.map((e) => `<a class="side-item${e.number === ep.number ? ' on' : ''}" href="#/watch/${esc(slug)}?ep=${e.number}">
        <div class="thumb"><img loading="lazy" src="${esc(e.image || anime.coverImage?.medium || '')}" alt=""/><span class="n">${e.number}</span></div>
        <div class="meta"><div class="t">${esc(e.title || 'Episode ' + e.number)}</div><div class="d">${e.airDate ? esc(fmtDate(e.airDate)) : ''}${e.isFiller ? ' · Filler' : ''}</div></div></a>`).join('');
    const cur = $('#epList .side-item.on'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  };
  paintList();
  $('#epSearch').addEventListener('input', (e) => paintList(e.target.value.trim().toLowerCase()));
  $('#sideSeason')?.addEventListener('change', () => { $('#epSearch').value = ''; paintList(); });
  $('#descToggle')?.addEventListener('click', (e) => { const d = $('#epDesc'); d.classList.toggle('clamped'); e.target.textContent = d.classList.contains('clamped') ? 'Show more' : 'Show less'; });

  // servers + language
  try { servers = (await api(`/api/servers/${slug}/${ep.number}`)).servers || []; } catch { servers = []; }
  let activeServer = (servers.find((s) => s.default) || servers[0] || { id: 'koto', providerId: 'koto', subTypes: ['sub', 'dub'] });
  let lang = (activeServer.subTypes || ['sub']).includes('sub') ? 'sub' : 'dub';

  const paintServers = () => {
    $('#serverChips').innerHTML = servers.length ? servers.map((s) => `<button class="srv${s.id === activeServer.id ? ' on' : ''}" data-id="${esc(s.id)}">${esc(s.label || SERVER_LABELS[s.id] || s.id)}${s.embed ? '<span class="tag">EMBED</span>' : ''}</button>`).join('') : '<span style="color:var(--muted);font-size:13px">No servers reported</span>';
    $$('#serverChips .srv').forEach((b) => b.addEventListener('click', () => { activeServer = servers.find((s) => s.id === b.dataset.id); const st = activeServer.subTypes || ['sub', 'dub']; lang = st.includes(lang) ? lang : st[0]; paintLang(); paintServers(); player.load(activeServer, lang); }));
  };
  const paintLang = () => {
    const st = activeServer.subTypes || ['sub'];
    const seg = $('#langSeg');
    seg.style.display = st.length > 1 ? '' : 'none';
    seg.innerHTML = st.map((l) => `<button class="${l === lang ? 'on' : ''}" data-l="${l}">${l === 'sub' ? 'Sub' : 'Dub'}</button>`).join('');
    $$('#langSeg button').forEach((b) => b.addEventListener('click', () => { lang = b.dataset.l; paintLang(); player.load(activeServer, lang); }));
  };
  paintServers(); paintLang();

  const player = createPlayer($('#playerShell'), { slug, ep, anime, eps, onNavigate: (n) => { location.hash = `#/watch/${slug}?ep=${n}`; } });
  player.load(activeServer, lang);

  // comments
  const cbox = $('#comments');
  api(`/api/comments?animeId=${anime.anilistId}&episode=${ep.number}&limit=20&sort=top`).then((d) => {
    const cs = d.comments || [];
    cbox.innerHTML = `<h3>Comments <span class="pill">${d.total ?? cs.length}</span></h3>` + (cs.length ? cs.map((c) => {
      const av = c.author?.avatar ? (c.author.avatar.startsWith('/') ? 'https://auth.anikage.cc' + c.author.avatar : c.author.avatar) : '';
      return `<div class="comment"><div class="avatar">${av ? `<img src="${esc(av)}" alt="" onerror="this.remove()"/>` : esc((c.author?.displayName || '?')[0])}</div>
        <div class="body"><div class="who"><b>${esc(c.author?.displayName || c.author?.username || 'Anonymous')}</b>${c.isPinned ? '<span class="pill accent">Pinned</span>' : ''}<span>· ${esc(fmtAgo(c.createdAt))}</span></div>
        <div class="text">${esc(c.content || '')}</div><div class="cmeta"><span>♥ ${c.likeCount || 0}</span><span>Replies ${c.replyCount || 0}</span></div></div></div>`;
    }).join('') : '<p style="color:var(--muted)">No comments yet for this episode.</p>');
  }).catch(() => { cbox.innerHTML = ''; });
}

/* ---------------- Player ---------------- */
function createPlayer(shell, ctx) {
  let hls = null, video = null, embed = false, sources = [], subtitles = [], current = { t: 0, d: 0 }, saveTimer = null, intro = null;
  const isTouch = matchMedia('(hover: none)').matches;

  shell.innerHTML = `
    <video playsinline crossorigin="anonymous" preload="auto"></video>
    <div class="player-loading"><div><div class="spinner"></div>Loading episode…</div></div>
    <div class="pl-center"><button class="pl-bigplay" aria-label="Play">${svg('play')}</button></div>
    <button class="pl-skip hidden">Skip intro</button>
    <div class="pl-ctrls">
      <div class="pl-bar"><div class="track"><div class="buf"></div><div class="fill"></div></div><div class="knob"></div></div>
      <div class="pl-row">
        <button class="pl-btn" data-a="play" aria-label="Play">${svg('play')}</button>
        <button class="pl-btn" data-a="next" aria-label="Next episode">${svg('next')}</button>
        <div class="pl-vol"><button class="pl-btn" data-a="mute" aria-label="Mute">${svg('volume')}</button><input type="range" min="0" max="1" step="0.05" value="1" aria-label="Volume"/></div>
        <span class="pl-time">0:00 / 0:00</span>
        <div class="grow"></div>
        <button class="pl-btn" data-a="pip" aria-label="Picture in picture">${svg('pip')}</button>
        <button class="pl-btn" data-a="settings" aria-label="Settings">${svg('settings')}</button>
        <button class="pl-btn" data-a="fs" aria-label="Fullscreen">${svg('fullscreen')}</button>
      </div>
    </div>
    <div class="pl-pop" id="plPop"></div>`;
  video = $('video', shell);
  const loading = $('.player-loading', shell);

  const q = (s) => $(s, shell);
  const setPlayIcon = () => { const b = q('[data-a="play"]'); b.innerHTML = video.paused ? svg('play') : svg('pause'); shell.classList.toggle('paused', video.paused); };

  const pop = q('#plPop');
  let popOpen = false;
  const renderPop = () => {
    const levels = hls?.levels || [];
    const curLevel = hls ? hls.currentLevel : -1;
    const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
    pop.innerHTML = `
      ${sources.length > 1 ? `<div class="pop-title">Quality</div>${sources.map((s, i) => `<button class="opt${i === sources.indexOf(currentSource) ? ' on' : ''}" data-src="${i}">${esc(s.quality || 'Source ' + (i + 1))}${i === sources.indexOf(currentSource) ? svg('check') : ''}</button>`).join('')}<div class="sep"></div>` : ''}
      ${levels.length > 1 ? `<div class="pop-title">Video quality</div><button class="opt${curLevel === -1 ? ' on' : ''}" data-lvl="-1">Auto${curLevel === -1 ? svg('check') : ''}</button>${levels.map((l, i) => `<button class="opt${curLevel === i ? ' on' : ''}" data-lvl="${i}">${l.height ? l.height + 'p' : Math.round(l.bitrate / 1000) + ' kbps'}${curLevel === i ? svg('check') : ''}</button>`).join('')}<div class="sep"></div>` : ''}
      ${subtitles.length ? `<div class="pop-title">Subtitles</div>${subtitles.map((s, i) => `<button class="opt" data-sub="${i}">${esc(s.label || 'Subtitle')}</button>`).join('')}<div class="sep"></div>` : ''}
      <div class="pop-title">Playback speed</div>
      ${speeds.map((s) => `<button class="opt${video.playbackRate === s ? ' on' : ''}" data-speed="${s}">${s === 1 ? 'Normal' : s + '×'}${video.playbackRate === s ? svg('check') : ''}</button>`).join('')}`;
    $$('[data-lvl]', pop).forEach((b) => b.addEventListener('click', () => { if (hls) hls.currentLevel = Number(b.dataset.lvl); renderPop(); }));
    $$('[data-src]', pop).forEach((b) => b.addEventListener('click', () => switchSource(Number(b.dataset.src))));
    $$('[data-sub]', pop).forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.sub); toggleSubtitle(i); renderPop(); }));
    $$('[data-speed]', pop).forEach((b) => b.addEventListener('click', () => { video.playbackRate = Number(b.dataset.speed); renderPop(); }));
  };
  let currentSource = null;

  const updateBar = () => {
    if (!video.duration || !isFinite(video.duration)) return;
    const pct = (video.currentTime / video.duration) * 100;
    q('.fill').style.width = pct + '%'; q('.knob').style.left = pct + '%';
    q('.pl-time').textContent = `${fmtTime(video.currentTime)} / ${fmtTime(video.duration)}`;
    let bufEnd = 0; try { if (video.buffered.length) bufEnd = video.buffered.end(video.buffered.length - 1); } catch {}
    q('.buf').style.width = Math.min(100, (bufEnd / video.duration) * 100) + '%';
    const skip = q('.pl-skip');
    if (intro && video.currentTime >= intro.start - 0.5 && video.currentTime < intro.end - 1) skip.classList.remove('hidden'); else skip.classList.add('hidden');
  };
  const bar = q('.pl-bar');
  const seekAt = (e) => { const r = bar.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); if (video.duration) video.currentTime = p * video.duration; updateBar(); };
  bar.addEventListener('pointerdown', (e) => { seekAt(e); const mv = (ev) => seekAt(ev); const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });

  q('[data-a="play"]').addEventListener('click', () => togglePlay());
  q('.pl-bigplay').addEventListener('click', () => togglePlay());
  video.addEventListener('click', () => { if (!embed) togglePlay(); });
  function togglePlay() { if (video.paused) video.play().catch(() => {}); else video.pause(); }
  q('.pl-skip').addEventListener('click', () => { if (intro) video.currentTime = intro.end; q('.pl-skip').classList.add('hidden'); });

  q('[data-a="fs"]').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else shell.requestFullscreen?.().catch(() => {}); });
  q('[data-a="pip"]').addEventListener('click', () => { if (document.pictureInPictureElement) document.exitPictureInPicture(); else video.requestPictureInPicture?.().catch(() => {}); });
  const vol = q('.pl-vol input');
  vol.addEventListener('input', () => { video.volume = Number(vol.value); video.muted = video.volume === 0; paintVol(); });
  const paintVol = () => { q('[data-a="mute"]').innerHTML = video.muted || video.volume === 0 ? svg('mute') : svg('volume'); vol.value = video.muted ? 0 : video.volume; };
  q('[data-a="mute"]').addEventListener('click', () => { video.muted = !video.muted; paintVol(); });
  q('[data-a="next"]').addEventListener('click', () => { const i = ctx.eps.findIndex((e) => e.number === ctx.ep.number); const n = ctx.eps[i + 1]; if (n) ctx.onNavigate(n.number); else toast('That was the last episode'); });
  q('[data-a="settings"]').addEventListener('click', (e) => { popOpen = !popOpen; pop.classList.toggle('open', popOpen); if (popOpen) renderPop(); e.stopPropagation(); });
  document.addEventListener('click', (e) => { if (popOpen && !pop.contains(e.target) && !e.target.closest('[data-a="settings"]')) { popOpen = false; pop.classList.remove('open'); } });

  video.addEventListener('play', setPlayIcon); video.addEventListener('pause', setPlayIcon);
  video.addEventListener('timeupdate', () => { updateBar(); current.t = video.currentTime; current.d = video.duration || 0; });
  video.addEventListener('loadedmetadata', () => { current.d = video.duration || 0; updateBar(); const p = getProgress()[ctx.slug]; if (p && p.ep === ctx.ep.number && p.t > 5 && p.t < (video.duration - 15)) { video.currentTime = p.t; toast('Resumed where you left off'); } });
  video.addEventListener('ended', () => { const p = getProgress()[ctx.slug]; if (p) saveProgress(ctx.slug, { ep: ctx.ep.number, t: 0, d: current.d }); const i = ctx.eps.findIndex((e) => e.number === ctx.ep.number); const n = ctx.eps[i + 1]; if (n) ctx.onNavigate(n.number); });
  video.addEventListener('volumechange', paintVol);
  video.addEventListener('error', () => { if (!embed) showError('Playback error — try another server.'); });

  // keyboard shortcuts (only while watch page is mounted)
  const onKey = (e) => {
    if (!document.body.contains(shell)) { removeEventListener('keydown', onKey); return; }
    const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (embed) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (e.code === 'ArrowRight') { video.currentTime = Math.min(video.duration || 0, video.currentTime + 5); }
    else if (e.code === 'ArrowLeft') { video.currentTime = Math.max(0, video.currentTime - 5); }
    else if (e.code === 'KeyF') q('[data-a="fs"]').click();
    else if (e.code === 'KeyM') q('[data-a="mute"]').click();
  };
  addEventListener('keydown', onKey);

  saveTimer = setInterval(() => {
    if (!document.body.contains(shell)) { clearInterval(saveTimer); return; }
    if (!embed && video.currentTime > 3 && video.duration) {
      saveProgress(ctx.slug, { ep: ctx.ep.number, t: video.currentTime, d: video.duration, title: ctx.ep.title || 'Episode ' + ctx.ep.number, animeTitle: titleOf(ctx.anime.title), cover: ctx.anime.bannerImage || ctx.anime.coverImage?.large || '' });
    }
  }, 4000);

  function showError(msg) {
    loading.style.display = 'grid';
    loading.innerHTML = `<div><div style="font-size:28px;margin-bottom:8px">⚠︎</div><div>${esc(msg)}</div></div>`;
  }
  function setLoading(msg = 'Loading episode…') {
    loading.style.display = 'grid';
    loading.innerHTML = `<div><div class="spinner"></div>${esc(msg)}</div>`;
  }
  function toggleSubtitle(i) {
    const tracks = video.textTracks;
    for (let k = 0; k < tracks.length; k++) tracks[k].mode = k === i ? 'showing' : 'disabled';
    subtitleMode = i;
  }
  let subtitleMode = -1;

  function teardown() {
    if (hls) { hls.destroy(); hls = null; }
    video.removeAttribute('src'); video.load();
  }

  function switchSource(i) {
    currentSource = sources[i];
    if (!currentSource) return;
    setLoading();
    const master = `https://og.bakayaro.live/m3u8/${currentSource.url}`;
    hls = new Hls({ maxBufferLength: 30, capLevelToPlayerSize: true, startLevel: -1 });
    hls.attachMedia(video);
    hls.on(Hls.Events.MANIFEST_PARSED, () => { loading.style.display = 'none'; video.play().catch(() => {}); });
    hls.on(Hls.Events.ERROR, (_, data) => {
      if (data.fatal) {
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) { showError('Stream not reachable — try another server.'); }
        else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) { try { hls.recoverMediaError(); } catch { showError('Playback failed.'); } }
        else showError('Playback failed.');
      }
    });
    hls.loadSource('/api/stream?u=' + b64u(master));
  }

  async function load(server, lang) {
    embed = false; sources = []; subtitles = []; intro = null; subtitleMode = -1; currentSource = null;
    shell.querySelectorAll('iframe').forEach((f) => f.remove());
    if (hls) { hls.destroy(); hls = null; }
    video.style.display = '';
    q('.pl-ctrls').style.display = ''; q('.pl-center').style.display = ''; q('.pl-skip').classList.add('hidden');
    setLoading('Fetching stream…');
    let data;
    try { data = await api(`/api/sources/${ctx.slug}/${ctx.ep.number}?provider=${encodeURIComponent(server.providerId || server.id)}&lang=${encodeURIComponent(lang)}&server=${encodeURIComponent(server.id)}`); }
    catch (e) { showError('Could not fetch sources.'); return; }
    // token or embed?
    if (data.sources?.length) {
      sources = data.sources;
      subtitles = data.subtitles || [];
      intro = data.intro || null;
      await addSubtitles();
      switchSource(0);
    } else if (data.embedOptions?.[0]?.url) {
      embed = true; loading.style.display = 'none';
      video.style.display = 'none'; q('.pl-ctrls').style.display = 'none'; q('.pl-center').style.display = 'none';
      const f = document.createElement('iframe');
      f.src = data.embedOptions[0].url; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'origin';
      shell.appendChild(f);
    } else { showError('No playable sources on this server. Try another.'); }
  }

  async function addSubtitles() {
    video.querySelectorAll('track').forEach((t) => t.remove());
    for (let i = 0; i < subtitles.length; i++) {
      const s = subtitles[i]; if (!s.file) continue;
      const tr = document.createElement('track');
      tr.kind = 'captions'; tr.label = s.label || 'Subtitle'; tr.srclang = (s.label || 'en').slice(0, 2).toLowerCase() || 'en';
      tr.src = '/api/subtitle?url=' + encodeURIComponent('https://og.bakayaro.live/stream/' + s.file);
      if (s.default) tr.default = true;
      video.appendChild(tr);
      tr.addEventListener('load', () => { if (s.default) { try { video.textTracks[i].mode = 'showing'; } catch {} } });
    }
    if (subtitles.some((s) => s.default)) subtitleMode = subtitles.findIndex((s) => s.default);
  }

  return { load };
}

/* ---------------- Router ---------------- */
function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  return { path: pathPart || '/', params: new URLSearchParams(queryPart) };
}

let renderToken = 0;
async function route() {
  const token = ++renderToken;
  const { path, params } = parseHash();
  renderTopbar(); renderFooter();
  window.scrollTo(0, 0);
  try {
    if (path === '/' || path === '') { document.title = 'AniNova — Watch anime online'; await renderHome(); }
    else if (path === '/browse') { document.title = 'Browse — AniNova'; await renderBrowse(params); }
    else if (path === '/watchlist') { document.title = 'Watchlist — AniNova'; renderWatchlist(); }
    else if (path === '/schedule') { document.title = 'Schedule — AniNova'; await renderSchedule(); }
    else if (path.startsWith('/anime/')) { await renderInfo(path.split('/')[2]); }
    else if (path.startsWith('/watch/')) { await renderWatch(path.split('/')[2], params); }
    else { app.innerHTML = `<div class="empty"><h3>Page not found</h3><p>The page you were looking for does not exist.</p><a class="btn btn-ghost btn-sm" href="#/" style="margin-top:10px">Go home</a></div>`; }
  } catch (e) {
    if (token !== renderToken) return;
    app.innerHTML = `<div class="empty"><h3>Something went wrong</h3><p>${esc(e.message)}</p><a class="btn btn-ghost btn-sm" href="#/" style="margin-top:10px">Go home</a></div>`;
  }
}

addEventListener('hashchange', route);
addEventListener('keydown', (e) => { if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement?.tagName || '')) { e.preventDefault(); $('#navSearch input')?.focus(); } });
route();
