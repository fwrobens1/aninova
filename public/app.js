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
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a2 2 0 1 1 2.8 2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0-.3-1.9V9a1.7 1.7 0 0 0-1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1Z"/>',
  fullscreen: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
  pip: '<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="12" width="6" height="4" rx="1" fill="currentColor" stroke="none"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
  heart: '<path d="M12 20s-7-4.4-7-9.3A4.2 4.2 0 0 1 12 7.8a4.2 4.2 0 0 1 7 2.9C19 15.6 12 20 12 20Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  home: '<path d="m3 10.5 9-7 9 7V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4Z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M19 16v4M17 18h4"/>',
  reply: '<path d="M9 14 4 9l5-5"/><path d="M4 9h9a7 7 0 0 1 7 7v3"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
};
const svg = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b64u = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const stripHtml = (s) => String(s ?? '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim();
const titleOf = (t) => (t && (t.english || t.userPreferred || t.romaji || t.native)) || 'Untitled';
const altTitleOf = (t, primary) => { if (!t) return ''; const x = t.romaji || t.native || t.english; return x && x !== primary ? x : ''; };
const fmtNum = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(0) + 'K' : String(n ?? 0);
const fmtTime = (t) => { t = Math.max(0, Math.floor(t || 0)); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60; return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(s).padStart(2, '0'); };
const fmtDate = (d) => { if (!d) return ''; const dt = new Date(d); return isNaN(dt) ? '' : dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); };
const fmtAgo = (d) => { const s = (Date.now() - new Date(d).getTime()) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + 'm ago'; if (s < 86400) return Math.floor(s / 3600) + 'h ago'; if (s < 2592000) return Math.floor(s / 86400) + 'd ago'; return fmtDate(d); };
const fmtClock = (ts) => { const d = new Date(ts * 1000); return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); };
const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

async function api(path) {
  const r = await fetch(path, { headers: { accept: 'application/json' } });
  const body = await r.json().catch(() => ({ error: 'Bad JSON from API' }));
  if (!r.ok || (body && body.error)) throw new Error((body && body.error) || 'API ' + r.status);
  return body;
}

/* ---------------- local state ---------------- */
const PKEY = 'aninova:progress';
const WKEY = 'aninova:watchlist';
const UKEY = 'aninova:user';
const RKEY = 'aninova:recent';
const getProgress = () => { try { return JSON.parse(localStorage.getItem(PKEY) || '{}'); } catch { return {}; } };
function saveProgress(slug, data) { const p = getProgress(); p[slug] = { ...(p[slug] || {}), ...data, updated: Date.now() }; try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch { /* quota */ } }
const getWatchlist = () => { try { return JSON.parse(localStorage.getItem(WKEY) || '[]'); } catch { return []; } };
const getUser = () => { try { return JSON.parse(localStorage.getItem(UKEY) || 'null'); } catch { return null; } };
const setUser = (u) => { if (u) localStorage.setItem(UKEY, JSON.stringify(u)); else localStorage.removeItem(UKEY); renderTopbar(); };
const getRecent = () => { try { return JSON.parse(localStorage.getItem(RKEY) || '[]'); } catch { return []; } };
const addRecent = (q) => { if (!q) return; const r = getRecent().filter((x) => x !== q); localStorage.setItem(RKEY, JSON.stringify([q, ...r].slice(0, 6))); };

function toggleWatchlist(item) {
  const list = getWatchlist(); const i = list.findIndex((x) => x.slug === item.slug);
  if (i >= 0) { list.splice(i, 1); toast('Removed from watchlist'); } else { list.unshift(item); toast('Added to watchlist'); }
  localStorage.setItem(WKEY, JSON.stringify(list.slice(0, 100)));
  const btn = document.getElementById('wlBtn');
  if (btn) btn.innerHTML = `${svg('heart')}${getWatchlist().some((x) => x.slug === item.slug) ? 'In watchlist' : 'Add to watchlist'}`;
  renderTopbar();
}

const toast = (msg) => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2400); };

/* ---------------- modal system ---------------- */
function openModal(html, opts = {}) {
  closeModal();
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `<div class="modal ${opts.wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(overlay);
  document.body.classList.add('locked');
  const onKey = (e) => { if (e.key === 'Escape') closeModal(); };
  document.addEventListener('keydown', onKey);
  const close = () => { overlay.remove(); document.body.classList.remove('locked'); document.removeEventListener('keydown', onKey); };
  overlay._close = close;
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  overlay.querySelector('.modal-close')?.addEventListener('click', close);
  if (opts.onMount) opts.onMount(overlay);
  return overlay;
}
function closeModal() { const o = document.querySelector('.overlay'); if (o) (o._close || (() => o.remove()))(); }

/* ---------------- shared UI ---------------- */
function card(item, opts = {}) {
  const title = titleOf(item.title);
  const score = item.averageScore ? (item.averageScore / 10).toFixed(1) : null;
  const epCount = item.totalEpisodes ?? item.episodeCount;
  const airing = item.status === 'RELEASING' && item.nextAiringEpisode;
  const nextEp = item.nextAiringEpisode ? item.nextAiringEpisode.episode : null;
  const sub = item.format || (epCount ? `${epCount} eps` : '');
  return `<a class="card" href="#/anime/${esc(item.slug)}" title="${esc(title)}">
    <div class="poster">
      <img loading="lazy" src="${esc(item.coverImage?.large || item.coverImage?.medium || item.coverImage || '')}" alt="${esc(title)}"/>
      ${score ? `<span class="badge score${score < 6.5 ? ' low' : ''}">${svg('star')}${score}</span>` : ''}
      ${airing ? `<span class="badge status air">Airing</span>` : ''}
      ${epCount && !airing ? `<span class="badge eps">${esc(sub)}</span>` : ''}
      ${airing && nextEp ? `<span class="badge eps">EP ${nextEp}</span>` : ''}
    </div>
    <div class="title">${esc(title)}</div>
    <div class="sub">${esc([item.year || item.seasonYear, item.format].filter(Boolean).join(' • '))}</div>
  </a>`;
}

function rowsSkeleton(n = 8) {
  return Array.from({ length: n }, () => `<div class="card" aria-hidden="true">
    <div class="poster sk sk-poster"></div>
    <div class="sk sk-title" style="margin-top:9px"></div>
    <div class="sk sk-line" style="width:60%;margin-top:6px"></div>
  </div>`).join('');
}

function renderTopbar() {
  const route = location.hash.replace(/^#/, '') || '/';
  const isActive = (p) => p === '/' ? route === '/' || route === '' : p === '/browse' ? route.startsWith('/browse') || route.startsWith('/anime/') || route.startsWith('/watch/') : route === p || route.startsWith(p + '/') || route.startsWith(p + '?');
  const link = (href, label, key) => `<a href="${href}"${isActive(key) ? ' class="active" aria-current="page"' : ''}>${label}</a>`;
  const user = getUser();
  topbar.innerHTML = `
    <a class="brand" href="#/"><span class="mark">A</span><span>Ani<span class="accent">Nova</span></span></a>
    <nav class="navlinks" aria-label="Primary">
      ${link('#/', 'Home', '/')}
      ${link('#/browse', 'Anime', '/browse')}
      ${link('#/schedule', 'Schedule', '/schedule')}
      ${link('#/watchlist', 'My list', '/watchlist')}
    </nav>
    <div class="spacer"></div>
    <button class="iconbtn" id="searchBtn" title="Search" aria-label="Search">${svg('search')}</button>
    <button class="iconbtn" id="randomBtn" title="Surprise me" aria-label="Surprise me">${svg('sparkles')}</button>
    ${user ? `<div class="acct" id="acct">
        <button class="avatar-btn" id="acctBtn" aria-haspopup="true">
          <span class="avatar-sm">${esc((user.name || 'U')[0].toUpperCase())}</span>
          <span class="acct-name">${esc(user.name || 'Guest')}</span>
          ${svg('chevron')}
        </button>
        <div class="acct-menu" id="acctMenu">
          <div class="acct-head"><b>${esc(user.name || 'Guest')}</b><span>${esc(user.email || '')}</span></div>
          <a href="#/watchlist">${svg('bookmark')}My list</a>
          <button id="acctRandom">${svg('sparkles')}Surprise me</button>
          <button id="acctSignout">${svg('user')}Sign out</button>
        </div>
      </div>` : `<button class="btn btn-primary btn-sm signin" id="signinBtn">${svg('user')}Sign in</button>`}`;
  const mnav = $('#mobilenav');
  if (mnav) {
    mnav.innerHTML = [
      ['#/', 'Home', 'home', '/'],
      ['#/browse', 'Anime', 'grid', '/browse'],
      ['#/schedule', 'Schedule', 'calendar', '/schedule'],
      ['#/watchlist', 'My list', 'heart', '/watchlist'],
    ].map(([href, label, icon, key]) => `<a href="${href}"${isActive(key) ? ' class="active" aria-current="page"' : ''} aria-label="${label}">${svg(icon)}<span>${label}</span></a>`).join('');
  }
  $('#searchBtn').addEventListener('click', openSearch);
  $('#randomBtn').addEventListener('click', surprise);
  if (user) {
    $('#acctBtn').addEventListener('click', (e) => { e.stopPropagation(); $('#acctMenu').classList.toggle('open'); });
    document.addEventListener('click', (e) => { if (!e.target.closest('.acct')) $('#acctMenu')?.classList.remove('open'); });
    $('#acctRandom').addEventListener('click', surprise);
    $('#acctSignout').addEventListener('click', () => { setUser(null); toast('Signed out'); location.hash = '#/'; });
  } else {
    $('#signinBtn').addEventListener('click', () => openAuth());
  }
}

function renderFooter() {
  footer.innerHTML = `<div class="footer-grid">
      <div style="max-width:300px"><a class="brand" href="#/" style="margin-bottom:12px"><span class="mark">A</span><span>Ani<span class="accent">Nova</span></span></a>
        <p style="margin:0;line-height:1.6">A dark, streaming-first anime front end. Metadata, episodes and streams are proxied through the server, so the browser never talks to the upstream directly.</p></div>
      <div><h4>Browse</h4><a href="#/browse?sort=trending">Trending</a><a href="#/browse?sort=popular">Most popular</a><a href="#/browse?sort=score">Top rated</a><a href="#/browse?format=MOVIE">Movies</a></div>
      <div><h4>Library</h4><a href="#/watchlist">My list</a><a href="#/browse?status=RELEASING">Currently airing</a><a href="#/browse?season=${currentSeason()}&year=${new Date().getFullYear()}">This season</a><a href="#/schedule">Schedule</a></div>
      <div><h4>About</h4><a href="#/">Home</a><a href="https://anilist.co" target="_blank" rel="noopener">AniList data</a></div>
    </div>
    <div class="fine"><span>© ${new Date().getFullYear()} AniNova · Design and build for personal use.</span><span>Press <kbd>/</kbd> to search · <kbd>Esc</kbd> to close</span></div>`;
}

function currentSeason() { const m = new Date().getMonth(); return m < 3 ? 'WINTER' : m < 6 ? 'SPRING' : m < 9 ? 'SUMMER' : 'FALL'; }

async function surprise() {
  try {
    const d = await api(`/api/browse?sort=trending&limit=24&page=${1 + Math.floor(Math.random() * 4)}`);
    const pick = d.data?.[Math.floor(Math.random() * d.data.length)];
    if (pick) location.hash = `#/anime/${pick.slug}`;
    else toast('Nothing to pick right now');
  } catch { toast('Could not pick something'); }
}

/* ---------------- home ---------------- */
async function renderHome() {
  app.innerHTML = `<section class="hero" id="hero"><div class="hero-bg" id="heroBg"></div>
      <div class="hero-inner"><div class="hero-copy" id="heroContent"><div class="sk" style="width:70%;height:44px;margin-bottom:18px"></div><div class="sk" style="width:90%;height:16px;margin-bottom:12px"></div><div class="sk" style="width:75%;height:16px;margin-bottom:12px"></div><div class="sk" style="width:40%;height:16px"></div></div>
        <div class="hero-poster" id="heroPoster"><div class="sk" style="width:100%;height:100%;border-radius:0"></div></div></div>
      <div class="hero-dots" id="heroDots"></div></section>
    <section class="section" id="cwSection" style="display:none"></section>
    <section class="section"><div class="section-head"><h2>Trending now</h2><span class="count" id="trendCount"></span><a class="viewall" href="#/browse?sort=trending">View all ${svg('chevron')}</a></div>
      <div class="row" id="rowTrending">${rowsSkeleton(10)}</div></section>
    <section class="section"><div class="section-head"><h2>New this season</h2><span class="count">${currentSeason().charAt(0) + currentSeason().slice(1).toLowerCase()} ${new Date().getFullYear()}</span><a class="viewall" href="#/browse?season=${currentSeason()}&year=${new Date().getFullYear()}">View all ${svg('chevron')}</a></div>
      <div class="grid" id="gridSeason" style="padding:0">${rowsSkeleton(6)}</div></section>
    <section class="section"><div class="section-head"><h2>Most popular</h2><a class="viewall" href="#/browse?sort=popular">View all ${svg('chevron')}</a></div>
      <div class="row" id="rowPopular">${rowsSkeleton(10)}</div></section>
    <section class="section"><div class="section-head"><h2>Top rated</h2><a class="viewall" href="#/browse?sort=score">View all ${svg('chevron')}</a></div>
      <div class="row" id="rowTop">${rowsSkeleton(10)}</div></section>`;

  renderContinueWatching();

  const fail = () => ({ data: [] });
  const [trending, season, popular, top] = await Promise.all([
    api('/api/browse?sort=trending&limit=20&page=1').catch(fail),
    api(`/api/browse?sort=popular&season=${currentSeason()}&year=${new Date().getFullYear()}&limit=12`).catch(fail),
    api('/api/browse?sort=popular&limit=20&page=1').catch(fail),
    api('/api/browse?sort=score&limit=20&page=1').catch(fail),
  ]);
  const failed = [trending, season, popular, top].every((x) => !x.data.length);
  if (!trending.data.length) {
    $('#hero').innerHTML = `<div class="empty" style="padding:120px 20px"><div><h3>Nothing to show</h3><p>${failed ? 'The catalogue is not answering right now. Try again in a moment.' : 'The catalogue came back empty.'}</p><button class="btn btn-outline btn-sm" id="retryHero">Retry</button></div></div>`;
    $('#retryHero')?.addEventListener('click', () => location.reload());
    return;
  }
  $('#rowTrending').innerHTML = trending.data.map((x) => card(x)).join('');
  $('#gridSeason').innerHTML = season.data.length ? season.data.map((x) => card(x)).join('') : `<div class="empty" style="grid-column:1/-1"><h3>No new titles this season yet</h3></div>`;
  $('#rowPopular').innerHTML = popular.data.map((x) => card(x)).join('');
  $('#rowTop').innerHTML = top.data.map((x) => card(x)).join('');
  $('#trendCount').textContent = trending.data.length + ' shows';

  const infos = await Promise.all(trending.data.slice(0, 6).map((h) => api(`/api/anime/${h.slug}`).then((d) => d.anime).catch(() => h)));
  let idx = 0, timer;
  const paint = () => {
    if (!$('#heroBg')) { clearInterval(timer); return; }
    const a = infos[idx];
    const t = titleOf(a.title);
    $('#heroBg').style.backgroundImage = `url("${a.bannerImage || a.fanart || a.coverImage?.large || ''}")`;
    $('#heroPoster').innerHTML = a.coverImage?.large || a.coverImage?.medium
      ? `<img src="${esc(a.coverImage.large || a.coverImage.medium)}" alt="${esc(t)}"/><div class="p-overlay"><button class="p-play" data-play="${esc(a.slug)}" aria-label="Play">${svg('play')}</button></div><div class="p-cap">${esc(t)}</div>`
      : `<div class="p-overlay"><button class="p-play" data-play="${esc(a.slug)}" aria-label="Play">${svg('play')}</button></div>`;
    $('#heroContent').innerHTML = `
      <p class="hero-kicker"><span class="dot"></span>${a.status === 'RELEASING' ? 'Now airing' : 'Featured'} · ${esc([a.format, a.year].filter(Boolean).join(' · '))}</p>
      <h1 class="hero-title">${esc(t)}</h1>
      <div class="hero-meta">
        ${a.averageScore ? `<span class="meta score">${svg('star')}${(a.averageScore / 10).toFixed(1)}</span>` : ''}
        ${a.format ? `<span class="meta">${esc(a.format)}</span>` : ''}
        ${a.year ? `<span class="meta">${esc(a.year)}</span>` : ''}
        ${a.totalEpisodes ? `<span class="meta">${a.totalEpisodes} eps</span>` : ''}
        ${(a.genres || []).slice(0, 3).map((g) => `<span class="meta">${esc(g)}</span>`).join('')}
      </div>
      <p class="hero-desc">${esc(stripHtml(a.description).slice(0, 420))}</p>
      <div class="hero-actions">
        <a class="btn btn-accent btn-lg" href="#/watch/${esc(a.slug)}?ep=1">${svg('play')}Watch now</a>
        <button class="btn btn-soft btn-lg" data-wl="${esc(a.slug)}">${svg(getWatchlist().some((x) => x.slug === a.slug) ? 'check' : 'heart')}${getWatchlist().some((x) => x.slug === a.slug) ? 'In list' : 'Add to list'}</button>
        <a class="btn btn-ghost btn-lg" href="#/anime/${esc(a.slug)}" title="More info" aria-label="More info">${svg('info')}</a>
      </div>`;
    $$('#heroDots button').forEach((b, i) => b.classList.toggle('on', i === idx));
  };
  $('#heroDots').innerHTML = infos.map((_, i) => `<button aria-label="Slide ${i + 1}"></button>`).join('');
  $$('#heroDots button').forEach((b, i) => b.addEventListener('click', () => { idx = i; paint(); restart(); }));
  const restart = () => { clearInterval(timer); timer = setInterval(() => { idx = (idx + 1) % infos.length; paint(); }, 9000); };
  paint(); restart();
  $('#heroPoster').addEventListener('click', (e) => { if (e.target.closest('[data-play]')) location.hash = `#/watch/${e.target.dataset.play}?ep=1`; });
  $('#heroContent').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-wl]'); if (!btn) return;
    const a = infos.find((x) => x.slug === btn.dataset.wl); if (!a) return;
    toggleWatchlist({ slug: a.slug, title: titleOf(a.title), cover: a.coverImage?.large || a.coverImage?.medium || '', year: a.year });
    paint();
  });
}

function renderContinueWatching() {
  const p = getProgress();
  const items = Object.entries(p).map(([slug, v]) => ({ slug, ...v })).filter((x) => x.ep && x.d).sort((a, b) => b.updated - a.updated).slice(0, 12);
  const sec = $('#cwSection');
  if (!sec) return;
  if (!items.length) { sec.style.display = 'none'; return; }
  sec.style.display = '';
  sec.innerHTML = `<div class="section-head"><h2>Continue watching</h2><a class="viewall" href="#/browse">Browse more ${svg('chevron')}</a></div>
    <div class="cw">${items.map((x) => `
      <div class="cw-item" data-href="#/watch/${esc(x.slug)}?ep=${x.ep}" role="link" tabindex="0">
        <div class="cw-thumb"><img loading="lazy" src="${esc(x.cover || '')}" alt=""/><div class="bar"><i style="width:${Math.min(100, Math.round((x.t / (x.d || 1)) * 100))}%"></i></div><span class="ep">EP ${x.ep} · ${fmtTime(Math.max(0, (x.d || 0) - x.t))} left</span></div>
        <div class="title">${esc(x.animeTitle || x.title || '')}</div></div>`).join('')}</div>`;
  $$('.cw-item', sec).forEach((el) => { el.addEventListener('click', () => location.hash = el.dataset.href); el.addEventListener('keydown', (e) => { if (e.key === 'Enter') location.hash = el.dataset.href; }); });
}

/* ---------------- browse ---------------- */
const GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Ecchi', 'Fantasy', 'Horror', 'Mecha', 'Music', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller'];
const SORTS = { trending: 'Trending', popular: 'Most popular', score: 'Top rated' };
const browseState = { items: [], page: 1, hasNext: false, loading: false };

async function renderBrowse(params) {
  const q = params.get('q') || '', sort = params.get('sort') || 'trending';
  const genres = params.get('genres') || '', season = params.get('season') || '', year = params.get('year') || '', format = params.get('format') || '', status = params.get('status') || '';
  const state = { genres: genres ? genres.split(',') : [], season, year, format, status };
  const filterCount = state.genres.length + (season ? 1 : 0) + (year ? 1 : 0) + (format ? 1 : 0) + (status ? 1 : 0);

  app.innerHTML = `<div class="page-head wrap"><h1>${q ? `Results for “${esc(q)}”` : 'Browse anime'}</h1><p>${q ? 'Matching titles from the catalogue.' : 'Filter by genre, season, format and status.'}</p></div>
    <div class="browse-tools wrap">
      <form class="browse-search" id="browseSearchForm" role="search">
        ${svg('search')}
        <input id="browseSearch" type="search" placeholder="Search anime…" value="${esc(q)}" aria-label="Search anime" autocomplete="off"/>
        ${q ? `<button type="button" class="clear-q" id="clearQ" aria-label="Clear search">${svg('close')}</button>` : `<kbd>/</kbd>`}
      </form>
      <div class="segmented" role="tablist" aria-label="Sort order">${Object.entries(SORTS).map(([k, v]) => `<button data-sort="${k}" class="${k === sort ? 'on' : ''}" role="tab" aria-selected="${k === sort}">${v}</button>`).join('')}</div>
      <button class="filter-btn" id="openFilters" aria-expanded="false" aria-controls="filtersPanel">${svg('grid')}Filters${filterCount ? `<span class="badge-dot" id="filterCount">${filterCount}</span>` : ''}</button>
    </div>
    <div class="wrap"><div class="filters-panel hidden" id="filtersPanel">
      <div class="filters-grid">
        <div class="filter-group"><h4>Genre</h4><div class="chip-grid">${GENRES.map((g) => `<button class="chip ${state.genres.includes(g) ? 'on' : ''}" data-genre="${g}" aria-pressed="${state.genres.includes(g)}">${g}</button>`).join('')}</div></div>
        <div class="filter-group"><h4>Season</h4><div class="chip-grid">${['WINTER', 'SPRING', 'SUMMER', 'FALL'].map((s) => `<button class="chip ${state.season === s ? 'on' : ''}" data-season="${s}" aria-pressed="${state.season === s}">${s[0] + s.slice(1).toLowerCase()}</button>`).join('')}</div></div>
        <div class="filter-group"><h4>Format</h4><div class="chip-grid">${['TV', 'MOVIE', 'OVA', 'ONA', 'SPECIAL'].map((f) => `<button class="chip ${state.format === f ? 'on' : ''}" data-format="${f}" aria-pressed="${state.format === f}">${f}</button>`).join('')}</div></div>
        <div class="filter-group"><h4>Status</h4><div class="chip-grid">${[['RELEASING', 'Airing'], ['FINISHED', 'Finished'], ['NOT_YET_RELEASED', 'Upcoming']].map(([v, l]) => `<button class="chip ${state.status === v ? 'on' : ''}" data-status="${v}" aria-pressed="${state.status === v}">${l}</button>`).join('')}</div></div>
        <div class="filter-group"><h4>Year</h4><div class="chip-grid year-grid">${Array.from({ length: 22 }, (_, i) => new Date().getFullYear() - i).map((y) => `<button class="chip ${state.year === String(y) ? 'on' : ''}" data-year="${y}" aria-pressed="${state.year === String(y)}">${y}</button>`).join('')}</div></div>
      </div>
      <div class="filters-foot"><button class="btn btn-soft btn-sm" id="clearFilters">Clear all</button><button class="btn btn-accent btn-sm" id="applyFilters">Show results</button></div>
    </div></div>
    <div class="wrap"><div class="active-filters" id="activeFilters"></div></div>
    <div class="results-bar wrap" id="binfo"><span class="sk sk-line" style="width:120px"></span></div>
    <div class="grid wrap" id="bgrid">${rowsSkeleton(12)}</div>
    <div class="loadmore" id="bmore"></div>`;

  browseState.items = []; browseState.page = 1; browseState.hasNext = false; browseState.loading = false;
  const makeParams = (over = {}) => {
    const cur = { q, sort, genres: state.genres.join(','), season: state.season, year: state.year, format: state.format, status: state.status, ...over };
    const p = new URLSearchParams();
    for (const k of ['q', 'sort', 'genres', 'season', 'year', 'format', 'status']) if (cur[k]) p.set(k, cur[k]);
    return p;
  };
  const go = (over) => { const nav = '#/browse?' + makeParams(over).toString(); if (location.hash === nav) load(true); else location.hash = nav; };

  // active filter chips
  const af = [];
  state.genres.forEach((g) => af.push(['genre', g, g]));
  if (state.season) af.push(['season', state.season, state.season[0] + state.season.slice(1).toLowerCase()]);
  if (state.format) af.push(['format', state.format, state.format]);
  if (state.year) af.push(['year', state.year, state.year]);
  if (state.status) af.push(['status', state.status, state.status === 'RELEASING' ? 'Airing' : state.status === 'FINISHED' ? 'Finished' : 'Upcoming']);
  const afBox = $('#activeFilters');
  if (af.length) {
    afBox.innerHTML = af.map(([k, v, l]) => `<button class="af-chip" data-k="${k}" data-v="${esc(v)}">${esc(l)}${svg('close')}</button>`).join('') + `<button class="af-clear" id="afClear">Clear all</button>`;
    afBox.addEventListener('click', (e) => {
      if (e.target.closest('#afClear')) return go({ genres: '', season: '', year: '', format: '', status: '' });
      const chipEl = e.target.closest('.af-chip'); if (!chipEl) return;
      const k = chipEl.dataset.k, v = chipEl.dataset.v;
      if (k === 'genre') go({ genres: state.genres.filter((x) => x !== v).join(',') });
      else go({ [k]: '' });
    });
  }

  // inline filters panel
  const panel = $('#filtersPanel');
  const filterBtn = $('#openFilters');
  filterBtn.addEventListener('click', () => { const hidden = panel.classList.toggle('hidden'); filterBtn.setAttribute('aria-expanded', String(!hidden)); });
  panel.addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    const key = c.dataset.genre ? 'genre' : c.dataset.season ? 'season' : c.dataset.year ? 'year' : c.dataset.format ? 'format' : 'status';
    const val = c.dataset.genre || c.dataset.season || c.dataset.year || c.dataset.format || c.dataset.status;
    if (key === 'genre') {
      state.genres = state.genres.includes(val) ? state.genres.filter((x) => x !== val) : [...state.genres, val];
      c.classList.toggle('on'); c.setAttribute('aria-pressed', String(c.classList.contains('on')));
    } else {
      state[key] = state[key] === val ? '' : val;
      panel.querySelectorAll(`[data-${key}]`).forEach((x) => { x.classList.toggle('on', x.dataset[key] === state[key]); x.setAttribute('aria-pressed', String(x.dataset[key] === state[key])); });
    }
  });
  $('#clearFilters').addEventListener('click', () => {
    state.genres = []; state.season = state.year = state.format = state.status = '';
    panel.querySelectorAll('.chip').forEach((c) => { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); });
  });
  $('#applyFilters').addEventListener('click', () => go());

  // inline search
  const searchForm = $('#browseSearchForm'), searchInput = $('#browseSearch');
  searchForm.addEventListener('submit', (e) => { e.preventDefault(); const nv = searchInput.value.trim(); if (nv !== q) go({ q: nv }); });
  $('#clearQ')?.addEventListener('click', () => go({ q: '' }));

  // sort
  $$('.segmented button').forEach((b) => b.addEventListener('click', () => {
    $$('.segmented button').forEach((x) => x.classList.toggle('on', x === b));
    go({ sort: b.dataset.sort });
  }));

  const load = async (reset) => {
    if (browseState.loading) return;
    browseState.loading = true;
    if (reset) { browseState.items = []; browseState.page = 1; $('#bgrid').innerHTML = rowsSkeleton(12); $('#bmore').innerHTML = ''; }
    const p = makeParams(); p.set('limit', '24'); p.set('page', browseState.page);
    try {
      const d = await api('/api/browse?' + p);
      if (reset) $('#bgrid').innerHTML = '';
      browseState.items.push(...(d.data || [])); browseState.hasNext = !!d.hasNext;
      $('#bgrid').innerHTML = browseState.items.map((x) => card(x)).join('');
      $('#binfo').innerHTML = `<span class="strong">${browseState.items.length}</span> title${browseState.items.length === 1 ? '' : 's'} · ${SORTS[sort] || sort}` + (q ? ` · “${esc(q)}”` : '');
      if (!browseState.items.length) $('#bgrid').innerHTML = `<div class="empty" style="grid-column:1/-1"><h3>No results</h3><p>Try a different search or clear some filters.</p></div>`;
      $('#bmore').innerHTML = browseState.hasNext ? `<button class="btn btn-outline" id="loadmoreBtn">Load more</button>` : (browseState.items.length ? `<span class="muted small">You've reached the end</span>` : '');
      const lm = $('#loadmoreBtn'); if (lm) lm.addEventListener('click', () => { browseState.page++; load(false); });
    } catch (e) {
      $('#bgrid').innerHTML = `<div class="empty" style="grid-column:1/-1"><h3>Could not load</h3><p>${esc(e.message)}</p><button class="btn btn-outline btn-sm" id="retry">Retry</button></div>`;
      $('#retry')?.addEventListener('click', () => load(true));
    }
    browseState.loading = false;
  };
  await load(true);
}

/* ---------------- modal: search ---------------- */
function openSearch() {
  const content = `
    <div class="modal-head"><div><h2>Search</h2><p>Find a series, movie or season.</p></div><button class="modal-close" data-close aria-label="Close">${svg('close')}</button></div>
    <div class="modal-body">
      <div class="field" style="margin:0 0 14px"><input id="searchInput" type="search" placeholder="Search anime…" autocomplete="off" autofocus/></div>
      <div class="recent" id="recentWrap"></div>
      <div class="search-results" id="searchResults"></div>
    </div>`;
  const overlay = openModal(content);
  overlay.querySelector('[data-close]').addEventListener('click', closeModal);
  const input = overlay.querySelector('#searchInput');
  const box = overlay.querySelector('#searchResults');
  const rec = overlay.querySelector('#recentWrap');
  const paintRecent = () => { const r = getRecent(); rec.innerHTML = r.length ? `<span class="tiny muted" style="width:100%">Recent</span>` + r.map((x) => `<button data-q="${esc(x)}">${esc(x)}</button>`).join('') : ''; rec.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { input.value = b.dataset.q; doSearch(b.dataset.q); })); };
  paintRecent();
  let t;
  const doSearch = async (q) => {
    q = q.trim(); if (!q) { box.innerHTML = ''; return; }
    box.innerHTML = rowsSkeleton(8);
    addRecent(q);
    try {
      const d = await api('/api/browse?' + new URLSearchParams({ q, sort: 'trending', limit: '12' }));
      box.innerHTML = (d.data || []).length ? d.data.map((x) => card(x)).join('') : `<div class="empty" style="grid-column:1/-1"><h3>No matches</h3><p>Try a different title.</p></div>`;
      box.querySelectorAll('.card').forEach((c) => c.addEventListener('click', closeModal));
    } catch (e) { box.innerHTML = `<div class="empty" style="grid-column:1/-1"><h3>Search failed</h3><p>${esc(e.message)}</p></div>`; }
  };
  input.addEventListener('input', debounce((e) => { clearTimeout(t); t = setTimeout(() => doSearch(e.target.value), 260); }, 260));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doSearch(input.value); } });
  setTimeout(() => input.focus(), 60);
}

/* ---------------- modal: auth ---------------- */
function openAuth(mode = 'in') {
  const content = `
    <div class="modal-head"><div><h2>${mode === 'in' ? 'Welcome back' : 'Create your account'}</h2><p>Save your list and resume where you left off — in this browser.</p></div><button class="modal-close" data-close aria-label="Close">${svg('close')}</button></div>
    <div class="modal-body">
      <div class="demo-flag">${svg('info')} Demo authentication: accounts live in this browser. No password is sent anywhere. Use demo@aninova.dev / aninova to sign in.</div>
      <div class="auth-tabs"><button data-mode="in" class="${mode === 'in' ? 'on' : ''}">Sign in</button><button data-mode="up" class="${mode === 'up' ? 'on' : ''}">Create account</button></div>
      <form id="authForm" novalidate>
        <div class="field" data-field="name" style="display:none"><label>Display name</label><input name="name" type="text" placeholder="Your name" autocomplete="name"/><div class="err"></div></div>
        <div class="field"><label>Email</label><input name="email" type="email" placeholder="you@example.com" autocomplete="email"/><div class="err"></div></div>
        <div class="field"><label>Password</label><input name="password" type="password" placeholder="At least 6 characters" autocomplete="current-password"/><div class="err"></div></div>
        <label class="check" style="margin:0 0 18px"><input type="checkbox" checked/> Remember me on this device</label>
        <button class="btn btn-accent btn-lg" style="width:100%" type="submit">${mode === 'in' ? 'Sign in' : 'Create account'}</button>
      </form>
      <div class="auth-divider">or</div>
      <div class="auth-socials"><button class="btn btn-outline" id="guestBtn">${svg('user')}Continue as guest</button></div>
      <p class="tiny muted" style="text-align:center;margin:14px 0 0">By continuing you agree to the site's terms and content guidelines.</p>
    </div>`;
  const overlay = openModal(content);
  overlay.querySelector('[data-close]').addEventListener('click', closeModal);
  const form = overlay.querySelector('#authForm');
  const nameField = overlay.querySelector('[data-field="name"]');
  const setMode = (m) => {
    overlay.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
    nameField.style.display = m === 'up' ? '' : 'none';
    form.querySelector('button[type="submit"]').textContent = m === 'in' ? 'Sign in' : 'Create account';
    form.querySelector('input[name="password"]').setAttribute('autocomplete', m === 'in' ? 'current-password' : 'new-password');
    overlay.querySelectorAll('.err').forEach((e) => e.textContent = '');
    overlay.querySelectorAll('input.invalid').forEach((e) => e.classList.remove('invalid'));
  };
  overlay.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const email = String(f.get('email') || '').trim();
    const password = String(f.get('password') || '');
    const name = String(f.get('name') || '').trim();
    const err = (sel, msg) => { const el = overlay.querySelector(sel); if (el) { el.textContent = msg; el.closest('.field')?.querySelector('input')?.classList.add('invalid'); } };
    overlay.querySelectorAll('.field').forEach((f2) => f2.querySelector('.err').textContent = '');
    overlay.querySelectorAll('input.invalid').forEach((e) => e.classList.remove('invalid'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err('.field:nth-of-type(2) .err', 'Enter a valid email address.');
    if (password.length < 6) return err('.field:nth-of-type(3) .err', 'Use at least 6 characters.');
    if (mode === 'up' && !name) return err('[data-field="name"] .err', 'Add a display name.');
    const user = { name: name || email.split('@')[0], email };
    setUser(user);
    closeModal();
    toast(mode === 'up' ? `Welcome to AniNova, ${user.name}` : `Signed in as ${user.name}`);
  });
  overlay.querySelector('#guestBtn').addEventListener('click', () => { setUser({ name: 'Guest', email: '' }); closeModal(); toast('Browsing as guest'); });
}

/* ---------------- info ---------------- */
async function renderInfo(slug) {
  app.innerHTML = `<div class="page-head wrap"><h1 style="opacity:.4">Loading…</h1></div>`;
  let anime, eps = [];
  try {
    const [a, e] = await Promise.all([api(`/api/anime/${slug}`), api(`/api/episodes/${slug}`).catch(() => [])]);
    anime = a.anime; eps = Array.isArray(e) ? e : [];
  } catch (err) {
    app.innerHTML = `<div class="empty"><h3>Not found</h3><p>We couldn't load this title (${esc(err.message)}).</p><a class="btn btn-outline btn-sm" href="#/browse" style="margin-top:12px">Browse anime</a></div>`;
    return;
  }
  const title = titleOf(anime.title);
  const alt = altTitleOf(anime.title, title);
  const seasons = [...new Set(eps.map((e) => e.seasonName || 'Season ' + (e.seasonNumber || 1)))];
  const inList = getWatchlist().some((x) => x.slug === slug);
  document.title = `${title} — AniNova`;
  const epCount = anime.totalEpisodes || anime.episodeCount || eps.length;
  const cover = anime.coverImage?.large || anime.coverImage?.medium || '';
  app.innerHTML = `
    <div class="info-banner"><div class="bg" style="background-image:url('${esc(anime.bannerImage || anime.fanart || anime.coverImage?.large || '')}')"></div></div>
    <div class="wrap"><div class="info-wrap">
      <div class="info-cover">${cover ? `<img src="${esc(cover)}" alt="${esc(title)}"/>` : '<div class="sk" style="width:100%;height:100%"></div>'}</div>
      <div class="info-main">
        <h1>${esc(title)}</h1>
        ${alt ? `<div class="info-alt">${esc(alt)}</div>` : ''}
        <div class="info-meta">
          ${anime.averageScore ? `<span class="meta score">${svg('star')}${(anime.averageScore / 10).toFixed(1)}</span>` : ''}
          ${anime.format ? `<span class="meta">${esc(anime.format)}</span>` : ''}
          ${anime.status ? `<span class="meta">${esc(anime.status.replace(/_/g, ' ').toLowerCase())}</span>` : ''}
          ${epCount ? `<span class="meta">${epCount} episodes</span>` : ''}
          ${anime.year ? `<span class="meta">${esc(anime.year)}</span>` : ''}
          ${anime.duration ? `<span class="meta">${esc(anime.duration)} min</span>` : ''}
        </div>
        <div class="genre-row">${(anime.genres || []).map((g) => `<a class="genre" href="#/browse?genres=${encodeURIComponent(g)}">${esc(g)}</a>`).join('')}</div>
        <div class="info-desc">${esc(stripHtml(anime.description || anime.malDescription || 'No synopsis available.'))}</div>
        <div class="info-actions">
          ${eps.length ? `<a class="btn btn-primary btn-lg" href="#/watch/${esc(slug)}?ep=${eps[0].number}">${svg('play')}Play episode ${eps[0].number}</a>` : ''}
          <button class="btn btn-outline btn-lg" id="wlBtn">${svg('heart')}${inList ? 'In watchlist' : 'Add to watchlist'}</button>
        </div>
      </div>
    </div></div>
    <div class="wrap"><div class="info-body">
      <div>
        ${eps.length ? `<div class="section-head" style="margin-top:8px"><h2>Episodes</h2><span class="count">${eps.length}</span></div>
          ${seasons.length > 1 ? `<div class="ep-filter" id="seasonFilter">${seasons.map((s, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-season="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
          <div class="ep-list" id="epList"></div>` : `<div class="panel" style="margin-top:8px"><h3>No episodes yet</h3><p class="muted small" style="margin:0">This title has no released episodes in the library right now.</p></div>`}
      </div>
      <aside>
        <div class="panel"><h3>Information</h3>
          ${anime.startDate ? `<div class="fact"><span>Started</span><span>${esc(anime.startDate)}</span></div>` : ''}
          ${anime.endDate ? `<div class="fact"><span>Finished</span><span>${esc(anime.endDate)}</span></div>` : ''}
          ${anime.studios?.length ? `<div class="fact"><span>Studio</span><span>${esc(anime.studios.map((s) => s.name).slice(0, 2).join(', '))}</span></div>` : ''}
          ${anime.source ? `<div class="fact"><span>Source</span><span>${esc(anime.source)}</span></div>` : ''}
          ${anime.malScore ? `<div class="fact"><span>MAL score</span><span>${esc(anime.malScore)} (${fmtNum(anime.malScoredBy)} votes)</span></div>` : ''}
          ${anime.rating ? `<div class="fact"><span>Rating</span><span>${esc(anime.rating.toUpperCase())}</span></div>` : ''}
          <div class="fact"><span>Sub / Dub</span><span>${anime.subCount ?? '—'} / ${anime.dubCount ?? '—'}</span></div>
        </div>
      </aside>
    </div></div>
    ${anime.recommendations?.length ? `<section class="section"><div class="section-head"><h2>More like this</h2><a class="viewall" href="#/browse?sort=score">More ${svg('chevron')}</a></div><div class="row">${anime.recommendations.slice(0, 16).map((r) => card(r)).join('')}</div></section>` : ''}`;

  const paintEps = (seasonName) => {
    const list = eps.filter((e) => !seasonName || (e.seasonName || 'Season ' + (e.seasonNumber || 1)) === seasonName);
    $('#epList').innerHTML = list.map((e) => `<a class="ep-btn" href="#/watch/${esc(slug)}?ep=${e.number}"><span class="num">${e.number}</span><span class="t">${esc(e.title || 'Episode ' + e.number)}</span></a>`).join('');
  };
  paintEps(seasons[0]);
  $$('#seasonFilter .chip').forEach((c) => c.addEventListener('click', () => { $$('#seasonFilter .chip').forEach((x) => x.classList.remove('on')); c.classList.add('on'); paintEps(c.dataset.season); }));
  $('#wlBtn').addEventListener('click', () => toggleWatchlist({ slug, title, cover, year: anime.year }));
}

/* ---------------- watchlist ---------------- */
function renderWatchlist() {
  const list = getWatchlist();
  const prog = getProgress();
  const withProg = list.filter((x) => prog[x.slug] && prog[x.slug].d);
  const parts = [];
  parts.push('<div class="page-head wrap"><h1>My list</h1><p>' + (list.length ? list.length + ' saved title' + (list.length === 1 ? '' : 's') : 'Nothing saved yet') + '</p></div>');
  if (list.length) {
    parts.push('<div class="wrap" style="padding-top:18px">');
    if (withProg.length) {
      parts.push('<div class="section-head"><h2>Continue watching</h2></div><div class="cw" style="margin:0 0 24px">');
      withProg.slice(0, 8).forEach((x) => {
        const p = prog[x.slug];
        parts.push('<div class="cw-item" data-href="#/watch/' + esc(x.slug) + '?ep=' + p.ep + '"><div class="cw-thumb"><img loading="lazy" src="' + esc(x.cover || '') + '" alt=""/><div class="bar"><i style="width:' + Math.min(100, Math.round((p.t / (p.d || 1)) * 100)) + '%"></i></div><span class="ep">EP ' + p.ep + '</span></div><div class="title">' + esc(x.title) + '</div></div>');
      });
      parts.push('</div>');
    }
    parts.push('<div class="grid">' + list.map((x) => card({ slug: x.slug, title: { english: x.title }, coverImage: { large: x.cover }, year: x.year })).join('') + '</div>');
    parts.push('</div>');
  } else {
    parts.push('<div class="empty"><h3>Your list is empty</h3><p>Open any series and press “Add to watchlist” to keep it here.</p><a class="btn btn-outline btn-sm" href="#/browse" style="margin-top:12px">Browse anime</a></div>');
  }
  app.innerHTML = parts.join('');
  $$('.cw-item').forEach((el) => el.addEventListener('click', () => location.hash = el.dataset.href));
}

/* ---------------- schedule ---------------- */
async function renderSchedule() {
  app.innerHTML = `<div class="wrap sched-head"><h1>Schedule</h1><p>Airing times for the coming week. Pick a day to see what's on.</p></div>
    <div class="wrap" id="schedBody">${rowsSkeleton(8)}</div>`;
  try {
    const d = await api('/api/schedule');
    const days = (d.days || []).filter((x) => x.entries?.length);
    if (!days.length) throw new Error('No schedule data');
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const order = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const todayName = today.toLocaleDateString(undefined, { weekday: 'long' }).toLowerCase();
    const weekStart = new Date(today); weekStart.setDate(today.getDate() - ((today.getDay() + 1) % 7));
    const daysWithDates = days.map((day) => {
      const dt = new Date(weekStart);
      dt.setDate(weekStart.getDate() + order.indexOf(day.day.toLowerCase()));
      return { ...day, date: dt };
    }).sort((a, b) => a.date - b.date);
    let sel = daysWithDates.find((x) => x.day.toLowerCase() === todayName)?.day || daysWithDates[0].day;
    const entriesFor = (day) => day.entries.slice().sort((a, b) => (a.airingAt || 0) - (b.airingAt || 0));
    const chip = (x) => { const live = (x.airingAt || 0) * 1000 <= Date.now(); return `<span class="status-chip ${live ? 'live' : 'up'}">${live ? 'Aired' : 'Upcoming'}</span>`; };
    app.innerHTML = `<div class="wrap sched-head"><h1>Schedule</h1><p>Times are shown in your local time.</p></div>
      <div class="wrap">
        <div class="week" id="weekStrip">${daysWithDates.map((day) => {
          const dt = day.date;
          const isToday = day.day.toLowerCase() === todayName.toLowerCase();
          return `<button class="day-card ${isToday ? 'on' : ''}" data-day="${esc(day.day)}" aria-pressed="${isToday}">
            ${isToday ? '<span class="today">Today</span>' : ''}
            <div class="dname">${esc(day.day)}</div>
            <div class="ddate">${dt.getDate()}</div>
            <div class="dcnt">${dt.toLocaleDateString(undefined, { month: 'short' })} · ${day.entries.length} ep${day.entries.length === 1 ? '' : 's'}</div>
          </button>`;
        }).join('')}</div>
        <div class="sched-list" id="schedList"></div>
        <div class="sched-foot"><span>Source: upstream schedule · refreshed ${new Date(d.generatedAt || Date.now()).toLocaleTimeString()}</span><span>${daysWithDates.reduce((n, x) => n + x.entries.length, 0)} episodes listed</span></div>
      </div>`;
    const paint = () => {
      const day = daysWithDates.find((x) => x.day === sel) || daysWithDates[0];
      $('#schedList').innerHTML = entriesFor(day).map((e) => {
        const m = e.media || {};
        const title = m.title?.english || m.title?.userPreferred || m.title?.romaji || m.slug || 'Unknown';
        const cover = m.cover || '';
        return `<a class="sched-row" href="#/anime/${encodeURIComponent(m.slug || '')}">
          <div class="time">${fmtClock(e.airingAt)}</div>
          <div class="ep">Episode <b>${e.episode}</b>${m.episodes ? ` of ${m.episodes}` : ''}</div>
          <div class="sched-posters"><div class="poster" style="width:96px;aspect-ratio:2/3;border-radius:9px;overflow:hidden;background:var(--panel-2);border:1px solid var(--line)">${cover ? `<img loading="lazy" src="${esc(cover)}" alt="" style="width:100%;height:100%;object-fit:cover"/>` : ''}</div>
            <div style="min-width:0"><div style="font-size:14.5px;font-weight:600;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(title)}</div><div class="tiny muted" style="margin-top:3px">${esc([m.episodes ? `${m.episodes} eps` : '', day.day].filter(Boolean).join(' · '))}</div></div></div>
          <div class="status">${chip(e)}</div>
        </a>`;
      }).join('') || `<div class="empty" style="padding:40px 0"><h3>No episodes this day</h3></div>`;
      $$('#weekStrip .day-card').forEach((b) => { const on = b.dataset.day === sel; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    };
    $$('#weekStrip .day-card').forEach((b) => b.addEventListener('click', () => { sel = b.dataset.day; paint(); }));
    paint();
  } catch (e) {
    $('#schedBody').innerHTML = `<div class="empty"><h3>Could not load the schedule</h3><p>${esc(e.message)}</p><button class="btn btn-outline btn-sm" id="retrySched">Retry</button></div>`;
    $('#retrySched')?.addEventListener('click', () => location.reload());
  }
}

/* ---------------- watch ---------------- */
const SERVER_LABELS = { koto: 'Koto', rai: 'Rai', kage: 'Kage', kite: 'Kite', ken: 'Ken', pam: 'Nova', 'e-koto': 'Lyra', zen: 'Vega', yuki: 'Orion' };

async function renderWatch(slug, params) {
  const epNum = Number(params.get('ep') || 1);
  document.title = 'Watch — AniNova';
  app.innerHTML = `<div class="wrap"><div class="watch"><div class="watch-main">
      <div class="player-shell paused" id="playerShell">
        <div class="player-loading"><div class="load-card"><img id="loadImg" alt=""/><div class="t"><span class="dot"></span>Preparing playback…</div></div></div>
      </div>
      <div id="watchMeta"></div>
    </div>
    <aside class="side"><div class="side-head"><h3>Episodes</h3><span class="count" id="epCount"></span></div><div class="side-search"><input id="epSearch" placeholder="Search episodes…" aria-label="Search episodes"/></div><div class="side-list" id="epList"></div></aside></div>
    <section class="comments" id="comments"></section></div>`;

  let anime, eps = [];
  try {
    const [a, e] = await Promise.all([api(`/api/anime/${slug}`), api(`/api/episodes/${slug}`)]);
    anime = a.anime; eps = Array.isArray(e) ? e : [];
  } catch (err) {
    app.innerHTML = `<div class="empty"><h3>Could not load this episode</h3><p>${esc(err.message)}</p><a class="btn btn-outline btn-sm" href="#/browse" style="margin-top:12px">Browse anime</a></div>`;
    return;
  }
  if (!eps.length) {
    app.innerHTML = `<div class="empty"><h3>No episodes available</h3><p>This title has no released episodes yet.</p><a class="btn btn-outline btn-sm" href="#/anime/${esc(slug)}" style="margin-top:12px">Back to series</a></div>`;
    return;
  }
  const ep = eps.find((e) => e.number === epNum) || eps[0];
  document.title = `${titleOf(anime.title)} — Episode ${ep.number} — AniNova`;
  const idx = eps.indexOf(ep), prevEp = eps[idx - 1], nextEp = eps[idx + 1];
  const title = titleOf(anime.title);
  $('#loadImg').src = anime.coverImage?.medium || anime.coverImage?.large || '';

  $('#watchMeta').innerHTML = `
    <div class="watch-top">
      <div>
        <div class="watch-eyebrow"><a href="#/anime/${esc(slug)}">${esc(title)}</a><span>·</span><span>Episode ${ep.number}${ep.seasonName ? ' · ' + esc(ep.seasonName) : ''}</span></div>
        <h1 class="watch-title">${esc(ep.title || 'Episode ' + ep.number)}</h1>
        <div class="watch-sub">${ep.airDate ? `<span>${esc(fmtDate(ep.airDate))}</span>` : ''}${ep.rating ? `<span class="rating">${svg('star')}${Number(ep.rating).toFixed(1)}</span>` : ''}${ep.isFiller ? '<span class="pill">Filler</span>' : ''}</div>
      </div>
    </div>
    <div class="watch-actions" role="group" aria-label="Episode controls">
      <div class="ctrl-group">
        ${prevEp ? `<a class="btn btn-soft" href="#/watch/${esc(slug)}?ep=${prevEp.number}" aria-label="Previous episode">${svg('prev')}Previous</a>` : ''}
        ${nextEp ? `<a class="btn btn-accent" href="#/watch/${esc(slug)}?ep=${nextEp.number}" aria-label="Next episode: episode ${nextEp.number}">Next episode ${svg('next')}</a>` : `<span class="btn btn-soft" aria-disabled="true">Last episode</span>`}
      </div>
      <div class="ctrl-group audio-group">
        <span class="ctrl-label">Audio</span>
        <div class="seg2 seg-lg" id="langSeg" role="group" aria-label="Audio track"></div>
      </div>
      <a class="btn btn-ghost series-link" href="#/anime/${esc(slug)}">${svg('info')}Series</a>
    </div>
    <div class="server-panel">
      <div class="server-head"><span class="ctrl-label">Servers</span><span class="tiny muted">Pick another source if playback fails</span></div>
      <div class="servers" id="serverChips" role="group" aria-label="Streaming servers"></div>
    </div>
    ${ep.description ? `<p class="watch-desc clamped" id="epDesc">${esc(stripHtml(ep.description))}</p><button class="link-btn" id="descToggle">Show more</button>` : ''}`;

  const seasons = [...new Set(eps.map((e) => e.seasonName || 'Season ' + (e.seasonNumber || 1)))];
  if (seasons.length > 1) {
    $('.side-head').insertAdjacentHTML('beforeend', `<select id="sideSeason" aria-label="Season">${seasons.map((s) => `<option>${esc(s)}</option>`).join('')}</select>`);
  }
  const paintList = (query = '') => {
    const sn = $('#sideSeason')?.value || '';
    const list = eps.filter((e) => (!sn || (e.seasonName || 'Season ' + (e.seasonNumber || 1)) === sn) && (!query || (e.title || '').toLowerCase().includes(query)));
    $('#epCount').textContent = `${list.length} / ${eps.length}`;
    $('#epList').innerHTML = list.map((e) => `<a class="ep-item${e.number === ep.number ? ' on' : ''}" href="#/watch/${esc(slug)}?ep=${e.number}">
        <div class="thumb"><img loading="lazy" src="${esc(e.image || anime.coverImage?.medium || '')}" alt=""/><span class="n">${e.number}</span></div>
        <div class="meta"><div class="t">${esc(e.title || 'Episode ' + e.number)}</div><div class="d">${e.airDate ? esc(fmtDate(e.airDate)) : ''}${e.isFiller ? ' · Filler' : ''}<span class="prog"><i style="width:${Math.min(100, Math.round(((getProgress()[slug]?.ep === e.number ? getProgress()[slug].t || 0 : 0) / (getProgress()[slug]?.d || 1)) * 100))}%"></i></span></div></div></a>`).join('');
    const cur = $('#epList .ep-item.on'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  };
  paintList();
  $('#epSearch').addEventListener('input', (e) => paintList(e.target.value.trim().toLowerCase()));
  $('#sideSeason')?.addEventListener('change', () => { $('#epSearch').value = ''; paintList(); });
  $('#descToggle')?.addEventListener('click', (e) => { const d = $('#epDesc'); d.classList.toggle('clamped'); e.target.textContent = d.classList.contains('clamped') ? 'Show more' : 'Show less'; });

  let servers = [];
  try { servers = (await api(`/api/servers/${slug}/${ep.number}`)).servers || []; } catch { servers = []; }
  let activeServer = (servers.find((s) => s.default) || servers[0] || { id: 'koto', providerId: 'koto', subTypes: ['sub', 'dub'] });
  let lang = (activeServer.subTypes || ['sub']).includes('sub') ? 'sub' : 'dub';
  const paintServers = () => {
    $('#serverChips').innerHTML = servers.length ? servers.map((s) => `<button type="button" class="srv${s.id === activeServer.id ? ' on' : ''}" data-id="${esc(s.id)}" aria-pressed="${s.id === activeServer.id}">${esc(s.label || SERVER_LABELS[s.id] || s.id)}${s.embed ? '<span class="tag">EMBED</span>' : ''}</button>`).join('') : '<span class="muted small">No servers reported</span>';
    $$('#serverChips .srv').forEach((b) => b.addEventListener('click', () => {
      activeServer = servers.find((s) => s.id === b.dataset.id);
      const st = activeServer.subTypes || ['sub', 'dub'];
      lang = st.includes(lang) ? lang : st[0];
      paintLang(); paintServers(); player.load(activeServer, lang);
    }));
  };
  const paintLang = () => {
    const st = activeServer.subTypes || ['sub'];
    const seg = $('#langSeg'); seg.style.display = st.length > 1 ? '' : 'none';
    seg.innerHTML = st.map((l) => `<button type="button" class="${l === lang ? 'on' : ''}" data-l="${l}" aria-pressed="${l === lang}">${l === 'sub' ? 'Sub' : 'Dub'}</button>`).join('');
    $$('#langSeg button').forEach((b) => b.addEventListener('click', () => { lang = b.dataset.l; paintLang(); player.load(activeServer, lang); }));
  };
  paintServers(); paintLang();

  const player = createPlayer($('#playerShell'), { slug, ep, anime, eps, onNavigate: (n) => { location.hash = `#/watch/${slug}?ep=${n}`; } });
  player.load(activeServer, lang);

  // comments (upstream) + local composer
  const cbox = $('#comments');
  const localKey = 'aninova:comments:' + slug + ':' + ep.number;
  const localComments = () => { try { return JSON.parse(localStorage.getItem(localKey) || '[]'); } catch { return []; } };
  let upComments = [];
  const paintComments = () => {
    const cs = [...localComments(), ...upComments];
    cbox.innerHTML = `<div class="comments-head"><div><h2>Comments</h2><p>${cs.length ? cs.length + ' comment' + (cs.length === 1 ? '' : 's') + ' on this episode' : 'Start the conversation'}</p></div></div>
      <form id="commentForm" class="comment-compose">
        <div class="avatar">${esc((getUser()?.name || 'G')[0].toUpperCase())}</div>
        <div class="compose-main">
          <textarea id="commentText" rows="2" placeholder="Share your thoughts on this episode…" aria-label="Your comment"></textarea>
          <div class="compose-foot"><span class="tiny muted">Posted comments stay in this browser.</span><button type="submit" class="btn btn-accent btn-sm">Post comment</button></div>
        </div>
      </form>
      <div class="comment-list">${cs.length ? cs.map((c) => {
        const av = c.author?.avatar ? (c.author.avatar.startsWith('/') ? 'https://auth.anikage.cc' + c.author.avatar : c.author.avatar) : '';
        return `<article class="comment"><div class="avatar">${av ? `<img src="${esc(av)}" alt="" onerror="this.remove()"/>` : esc((c.author?.displayName || c.author?.username || '?')[0])}</div>
          <div class="body"><div class="who"><b>${esc(c.author?.displayName || c.author?.username || 'Guest')}</b>${c.isPinned ? '<span class="pill accent">Pinned</span>' : ''}<span class="when">${esc(c.local ? 'just now' : fmtAgo(c.createdAt))}</span></div>
          <div class="text">${esc(c.content || '')}</div>
          <div class="cmeta">
            <span class="cmeta-btn" aria-label="${c.likeCount || 0} likes">${svg('heart')}<span>${c.likeCount || 0}</span></span>
            <span class="cmeta-btn" aria-label="${c.replyCount || 0} replies">${svg('reply')}Replies${c.replyCount ? ` · ${c.replyCount}` : ''}</span>
          </div></div></article>`;
      }).join('') : `<div class="comments-empty">${svg('reply')}<p>No comments yet. Be the first to share a thought.</p></div>`}</div>`;
    $('#commentForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#commentText'); const text = input.value.trim(); if (!text) return;
      const list = localComments();
      list.unshift({ content: text, author: { displayName: getUser()?.name || 'Guest' }, createdAt: new Date().toISOString(), local: true });
      localStorage.setItem(localKey, JSON.stringify(list.slice(0, 50)));
      input.value = '';
      paintComments();
      toast('Comment saved locally');
    });
    $$('.like-btn', cbox).forEach((b) => b.addEventListener('click', () => {
      const on = b.classList.toggle('on');
      b.setAttribute('aria-pressed', String(on));
      const s = b.querySelector('span'); s.textContent = Number(s.textContent) + (on ? 1 : -1);
    }));
  };
  api(`/api/comments?animeId=${anime.anilistId}&episode=${ep.number}&limit=20&sort=top`).then((d) => { upComments = d.comments || []; paintComments(); }).catch(() => paintComments());
}

/* ---------------- Player ---------------- */
function createPlayer(shell, ctx) {
  let hls = null, video = null, embed = false, sourceList = [], subtitles = [], currentSource = null, intro = null;
  const q = (s) => $(s, shell);

  shell.innerHTML = `<video playsinline crossorigin="anonymous" preload="auto"></video>
    <div class="player-loading"><div class="load-card"><img id="loadImg2" alt=""/><div class="t"><span class="dot"></span>Preparing playback…</div></div></div>
    <div class="pl-center"><button class="big-play" aria-label="Play">${svg('play')}</button></div>
    <button class="skip-intro hidden">Skip intro</button>
    <div class="player-controls">
      <div class="bar"><div class="track"><div class="buf"></div><div class="fill"></div></div><div class="knob"></div></div>
      <div class="crow">
        <button class="cbtn" data-a="play" aria-label="Play">${svg('play')}</button>
        <button class="cbtn" data-a="next" aria-label="Next episode">${svg('next')}</button>
        <div class="vol"><button class="cbtn" data-a="mute" aria-label="Mute">${svg('volume')}</button><input type="range" min="0" max="1" step="0.05" value="1" aria-label="Volume"/></div>
        <span class="ctime">0:00 / 0:00</span>
        <div class="grow"></div>
        <button class="cbtn" data-a="pip" aria-label="Picture in picture">${svg('pip')}</button>
        <button class="cbtn" data-a="settings" aria-label="Settings">${svg('settings')}</button>
        <button class="cbtn" data-a="fs" aria-label="Fullscreen">${svg('fullscreen')}</button>
      </div>
    </div>
    <div class="pop" id="plPop"></div>`;
  video = $('video', shell);
  const setPlayIcon = () => { q('[data-a="play"]').innerHTML = video.paused ? svg('play') : svg('pause'); shell.classList.toggle('paused', video.paused); };

  const pop = q('#plPop');
  let popOpen = false;
  const renderPop = () => {
    const levels = hls?.levels || [];
    const curLevel = hls ? hls.currentLevel : -1;
    const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
    pop.innerHTML = `
      ${sourceList.length > 1 ? `<div class="ptitle">Source</div>${sourceList.map((s, i) => `<button class="opt${i === sourceList.indexOf(currentSource) ? ' on' : ''}" data-src="${i}">${esc(s.quality || 'Source ' + (i + 1))}</button>`).join('')}<div class="sep"></div>` : ''}
      ${levels.length > 1 ? `<div class="ptitle">Video quality</div><button class="opt${curLevel === -1 ? ' on' : ''}" data-lvl="-1">Auto</button>${levels.map((l, i) => `<button class="opt${curLevel === i ? ' on' : ''}" data-lvl="${i}">${l.height ? l.height + 'p' : Math.round(l.bitrate / 1000) + ' kbps'}</button>`).join('')}<div class="sep"></div>` : ''}
      ${subtitles.length ? `<div class="ptitle">Subtitles</div>${subtitles.map((s, i) => `<button class="opt" data-sub="${i}">${esc(s.label || 'Subtitle')}</button>`).join('')}<div class="sep"></div>` : ''}
      <div class="ptitle">Playback speed</div>
      ${speeds.map((s) => `<button class="opt${video.playbackRate === s ? ' on' : ''}" data-speed="${s}">${s === 1 ? 'Normal' : s + '×'}</button>`).join('')}`;
    $$('[data-lvl]', pop).forEach((b) => b.addEventListener('click', () => { if (hls) hls.currentLevel = Number(b.dataset.lvl); renderPop(); }));
    $$('[data-src]', pop).forEach((b) => b.addEventListener('click', () => switchSource(Number(b.dataset.src))));
    $$('[data-sub]', pop).forEach((b) => b.addEventListener('click', () => { toggleSubtitle(Number(b.dataset.sub)); renderPop(); }));
    $$('[data-speed]', pop).forEach((b) => b.addEventListener('click', () => { video.playbackRate = Number(b.dataset.speed); renderPop(); }));
  };

  const updateBar = () => {
    if (!video.duration || !isFinite(video.duration)) return;
    const pct = (video.currentTime / video.duration) * 100;
    q('.fill').style.width = pct + '%'; q('.knob').style.left = pct + '%';
    q('.ctime').textContent = `${fmtTime(video.currentTime)} / ${fmtTime(video.duration)}`;
    let bufEnd = 0; try { if (video.buffered.length) bufEnd = video.buffered.end(video.buffered.length - 1); } catch {}
    q('.buf').style.width = Math.min(100, (bufEnd / video.duration) * 100) + '%';
    const skip = q('.skip-intro');
    if (intro && video.currentTime >= intro.start - 0.5 && video.currentTime < intro.end - 1) skip.classList.remove('hidden'); else skip.classList.add('hidden');
  };
  const bar = q('.bar');
  const seekAt = (e) => { const r = bar.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); if (video.duration) video.currentTime = p * video.duration; updateBar(); };
  bar.addEventListener('pointerdown', (e) => { seekAt(e); const mv = (ev) => seekAt(ev); const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });

  q('[data-a="play"]').addEventListener('click', () => togglePlay());
  q('.big-play').addEventListener('click', () => togglePlay());
  video.addEventListener('click', () => { if (!embed) togglePlay(); });
  function togglePlay() { if (video.paused) video.play().catch(() => {}); else video.pause(); }
  q('.skip-intro').addEventListener('click', () => { if (intro) video.currentTime = intro.end; q('.skip-intro').classList.add('hidden'); });

  q('[data-a="fs"]').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else shell.requestFullscreen?.().catch(() => {}); });
  q('[data-a="pip"]').addEventListener('click', () => { if (document.pictureInPictureElement) document.exitPictureInPicture(); else video.requestPictureInPicture?.().catch(() => {}); });
  const vol = q('.vol input');
  vol.addEventListener('input', () => { video.volume = Number(vol.value); video.muted = video.volume === 0; paintVol(); });
  const paintVol = () => { q('[data-a="mute"]').innerHTML = video.muted || video.volume === 0 ? svg('mute') : svg('volume'); vol.value = video.muted ? 0 : video.volume; };
  q('[data-a="mute"]').addEventListener('click', () => { video.muted = !video.muted; paintVol(); });
  q('[data-a="next"]').addEventListener('click', () => { const i = ctx.eps.findIndex((e) => e.number === ctx.ep.number); const n = ctx.eps[i + 1]; if (n) ctx.onNavigate(n.number); else toast('That was the last episode'); });
  q('[data-a="settings"]').addEventListener('click', (e) => { popOpen = !popOpen; pop.classList.toggle('open', popOpen); if (popOpen) renderPop(); e.stopPropagation(); });
  document.addEventListener('click', (e) => { if (popOpen && !pop.contains(e.target) && !e.target.closest('[data-a="settings"]')) { popOpen = false; pop.classList.remove('open'); } });

  video.addEventListener('play', setPlayIcon); video.addEventListener('pause', setPlayIcon);
  video.addEventListener('timeupdate', () => { updateBar(); });
  video.addEventListener('loadedmetadata', () => { updateBar(); const p = getProgress()[ctx.slug]; if (p && p.ep === ctx.ep.number && p.t > 5 && p.t < (video.duration - 15)) video.currentTime = p.t; });
  video.addEventListener('ended', () => { const i = ctx.eps.findIndex((e) => e.number === ctx.ep.number); const n = ctx.eps[i + 1]; if (n) ctx.onNavigate(n.number); else toast('That was the last episode'); });
  video.addEventListener('volumechange', paintVol);
  video.addEventListener('error', () => { if (!embed) showError('Playback error — try another source.'); });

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
  setInterval(() => { if (document.body.contains(shell) && !embed && video.currentTime > 3 && video.duration) saveProgress(ctx.slug, { ep: ctx.ep.number, t: video.currentTime, d: video.duration, animeTitle: titleOf(ctx.anime.title), cover: ctx.anime.coverImage?.medium || ctx.anime.coverImage?.large || '' }); }, 5000);

  function showError(msg) { shell.innerHTML = `<div class="player-loading"><div class="load-card"><div class="t"><span class="dot" style="background:var(--danger)"></span>${esc(msg)}</div></div></div>`; }

  async function load(server, lang) {
    if (!server || !server.id) return;
    try {
      const data = await api(`/api/sources/${ctx.slug}/${ctx.ep.number}?provider=${encodeURIComponent(server.providerId || server.id)}&lang=${encodeURIComponent(lang)}&server=${encodeURIComponent(server.id)}`);
      if (data.error) throw new Error(data.error);
      const list = data.sources || data;
      const first = Array.isArray(list) ? list[0] : null;
      if (!first) throw new Error('No stream source returned');
      sourceList = Array.isArray(list) ? list : [list];
      subtitles = data.subtitles || [];
      intro = data.intro || null;
      const url = first.url || first.playbackUrl || first.manifest;
      if (!url) throw new Error('Missing stream URL');
      if (first.embed || /youtube\.|youtu\.be|twitch\.tv/i.test(url)) return playEmbed(first, lang);
      const master = /^https?:\/\//.test(url) ? url : 'https://og.bakayaro.live/m3u8/' + url;
      if (window.Hls) {
        if (hls) { hls.destroy(); hls = null; }
        hls = new Hls({ maxBufferLength: 30 });
        hls.loadSource('/api/stream?u=' + b64u(master));
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => { video.play().catch(() => {}); });
        hls.on(Hls.Events.ERROR, (e, d) => { if (d.fatal) { if (d.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad(); else if (d.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError(); else showError('Playback failed — try another source.'); } });
      } else { video.src = master; video.play().catch(() => {}); }
      addSubtitles();
      shell.classList.remove('paused');
      q('.player-loading')?.remove();
    } catch (e) { showError(e.message || 'Could not load this episode.'); }
  }

  function playEmbed(first, lang) {
    embed = true;
    const src = first.embed || first.url || first.embedUrl || '';
    if (!src) { showError('Embedded source missing URL'); return; }
    shell.innerHTML = `<iframe src="${esc(src)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
  }

  function switchSource(i) {
    const s = sourceList[i]; if (!s) return;
    currentSource = s;
    const url = s.url || s.manifest;
    if (!url) return;
    const master = /^https?:\/\//.test(url) ? url : 'https://og.bakayaro.live/m3u8/' + url;
    if (window.Hls) { if (hls) hls.destroy(); hls = new Hls(); hls.loadSource('/api/stream?u=' + b64u(master)); hls.attachMedia(video); hls.on(Hls.Events.MANIFEST_PARSED, () => video.play().catch(() => {})); }
    else video.src = master;
    q('.player-loading')?.remove();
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
    }
  }

  function toggleSubtitle(i) {
    const tracks = video.textTracks;
    for (let k = 0; k < tracks.length; k++) tracks[k].mode = k === i ? 'showing' : 'disabled';
  }

  return { load, togglePlay };
}

/* ---------------- router ---------------- */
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
    else if (path === '/watchlist') { document.title = 'My list — AniNova'; renderWatchlist(); }
    else if (path === '/schedule') { document.title = 'Schedule — AniNova'; await renderSchedule(); }
    else if (path.startsWith('/anime/')) { await renderInfo(path.split('/')[2]); }
    else if (path.startsWith('/watch/')) { await renderWatch(path.split('/')[2], params); }
    else { app.innerHTML = `<div class="empty"><h3>Page not found</h3><p>The page you were looking for does not exist.</p><a class="btn btn-outline btn-sm" href="#/" style="margin-top:12px">Go home</a></div>`; }
  } catch (e) {
    if (token !== renderToken) return;
    app.innerHTML = `<div class="empty"><h3>Something went wrong</h3><p>${esc(e.message)}</p><a class="btn btn-outline btn-sm" href="#/" style="margin-top:12px">Go home</a></div>`;
  }
}

addEventListener('hashchange', route);
addEventListener('keydown', (e) => {
  if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement?.tagName || '')) { e.preventDefault(); openSearch(); }
});
renderTopbar();
route();
