/* Lucena Chess service worker, for the installable GitHub Pages copy only (ft/app.js never registers it inside
   the claude.ai artifact). tools/build-pages.py writes VERSION and PRECACHE between the markers.
   - app shell (PRECACHE): cache first, refreshed as a whole when VERSION changes;
     a new version waits until the page asks for it ('skip-waiting'), so one page never mixes two versions. The page asks at once
     when nothing can be lost (ft/app.js): just opened, on Home, or out of sight
   - navigations: the cached index.html, so the app opens offline
   - feed.json, yt/ thumbnails, voice/ recordings (once heard), Google Fonts: stale-while-revalidate in a runtime cache
   - anything else, non-GET and range requests: straight to the network */
const VERSION = /*VERSION*/'a113d434fd73'/*END*/;
const PRECACHE = /*PRECACHE*/[
"index.html",
"botphotos.js",
"bots.js",
"coach/cat-calm-f.webp",
"coach/cat-calm.webp",
"coach/cat-happy-f.webp",
"coach/cat-wow-f.webp",
"coach/crow-calm-f.webp",
"coach/crow-calm.webp",
"coach/crow-happy-f.webp",
"coach/crow-wow-f.webp",
"coach/monkey-calm-f.webp",
"coach/monkey-calm.webp",
"coach/monkey-happy-f.webp",
"coach/monkey-wow-f.webp",
"coach/penguin-calm-f.webp",
"coach/penguin-calm.webp",
"coach/penguin-happy-f.webp",
"coach/penguin-wow-f.webp",
"coach/raccoon-calm-f.webp",
"coach/raccoon-calm.webp",
"coach/raccoon-happy-f.webp",
"coach/raccoon-wow-f.webp",
"events.json",
"film/btn.css",
"film/cine.css",
"film/cine.js",
"film/duel.jpg",
"film/fall-00.jpg",
"film/fall-01.jpg",
"film/fall-02.jpg",
"film/fall-03.jpg",
"film/fall-04.jpg",
"film/fall-05.jpg",
"film/fall-06.jpg",
"film/fall-07.jpg",
"film/fall-08.jpg",
"film/fall-09.jpg",
"film/fall-10.jpg",
"film/fall-11.jpg",
"film/fall-12.jpg",
"film/fall-13.jpg",
"film/fall-14.jpg",
"film/fall-15.jpg",
"film/fall-16.jpg",
"film/fall-17.jpg",
"film/fall-18.jpg",
"film/fall-19.jpg",
"film/fall-20.jpg",
"film/fall-21.jpg",
"film/fall-22.jpg",
"film/fall-23.jpg",
"film/fall-24.jpg",
"film/fall-25.jpg",
"film/fall-26.jpg",
"film/fall-27.jpg",
"film/fall-28.jpg",
"film/fall-29.jpg",
"film/fall-a.jpg",
"film/fall-b.jpg",
"film/hero-00.jpg",
"film/hero-01.jpg",
"film/hero-02.jpg",
"film/hero-03.jpg",
"film/hero-04.jpg",
"film/hero-05.jpg",
"film/hero-06.jpg",
"film/hero-07.jpg",
"film/hero-08.jpg",
"film/hero-09.jpg",
"film/hero-10.jpg",
"film/hero-11.jpg",
"film/hero-12.jpg",
"film/hero-13.jpg",
"film/hero-14.jpg",
"film/hero-15.jpg",
"film/hero-16.jpg",
"film/hero-17.jpg",
"film/hero-18.jpg",
"film/hero-19.jpg",
"film/hero-20.jpg",
"film/hero-21.jpg",
"film/hero-22.jpg",
"film/hero-23.jpg",
"film/hero-24.jpg",
"film/hero-25.jpg",
"film/hero-26.jpg",
"film/hero-27.jpg",
"film/hero-28.jpg",
"film/hero-29.jpg",
"film/hero-30.jpg",
"film/hero-31.jpg",
"film/hero-32.jpg",
"film/hero-33.jpg",
"film/hero-34.jpg",
"film/hero-35.jpg",
"film/hero-36.jpg",
"film/hero-a.jpg",
"film/hero-b.jpg",
"film/m-duel.webp",
"film/m-fall-00.webp",
"film/m-fall-01.webp",
"film/m-fall-02.webp",
"film/m-fall-03.webp",
"film/m-fall-04.webp",
"film/m-fall-05.webp",
"film/m-fall-06.webp",
"film/m-fall-07.webp",
"film/m-fall-08.webp",
"film/m-fall-09.webp",
"film/m-fall-10.webp",
"film/m-fall-11.webp",
"film/m-fall-12.webp",
"film/m-fall-13.webp",
"film/m-fall-14.webp",
"film/m-fall-15.webp",
"film/m-fall-16.webp",
"film/m-fall-17.webp",
"film/m-fall-18.webp",
"film/m-fall-19.webp",
"film/m-fall-20.webp",
"film/m-fall-21.webp",
"film/m-fall-22.webp",
"film/m-fall-23.webp",
"film/m-fall-24.webp",
"film/m-fall-25.webp",
"film/m-fall-26.webp",
"film/m-fall-27.webp",
"film/m-fall-28.webp",
"film/m-fall-29.webp",
"film/m-hero-00.webp",
"film/m-hero-01.webp",
"film/m-hero-02.webp",
"film/m-hero-03.webp",
"film/m-hero-04.webp",
"film/m-hero-05.webp",
"film/m-hero-06.webp",
"film/m-hero-07.webp",
"film/m-hero-08.webp",
"film/m-hero-09.webp",
"film/m-hero-10.webp",
"film/m-hero-11.webp",
"film/m-hero-12.webp",
"film/m-hero-13.webp",
"film/m-hero-14.webp",
"film/m-hero-15.webp",
"film/m-hero-16.webp",
"film/m-hero-17.webp",
"film/m-hero-18.webp",
"film/m-hero-19.webp",
"film/m-hero-20.webp",
"film/m-hero-21.webp",
"film/m-hero-22.webp",
"film/m-hero-23.webp",
"film/m-hero-24.webp",
"film/m-hero-25.webp",
"film/m-hero-26.webp",
"film/m-hero-27.webp",
"film/m-hero-28.webp",
"film/m-hero-29.webp",
"film/m-hero-30.webp",
"film/m-hero-31.webp",
"film/m-hero-32.webp",
"film/m-hero-33.webp",
"film/m-hero-34.webp",
"film/m-hero-35.webp",
"film/m-hero-36.webp",
"film/m-pawn.webp",
"film/m-play.webp",
"film/pawn-s.jpg",
"film/pawn.jpg",
"film/play.jpg",
"film/xmas.css",
"film/xmas.js",
"ft/accounts.js",
"ft/achievements.js",
"ft/anime.js",
"ft/anime3d.js",
"ft/animefx.js",
"ft/app.js",
"ft/basics.js",
"ft/clock.js",
"ft/coaches.js",
"ft/coachpick.js",
"ft/daily.js",
"ft/duo.js",
"ft/duo2.js",
"ft/extra.js",
"ft/highlights.js",
"ft/history.js",
"ft/hub.js",
"ft/human.js",
"ft/info.js",
"ft/jigsaw.js",
"ft/online.js",
"ft/phil.js",
"ft/rep.js",
"ft/rook.js",
"ft/rook3d.js",
"ft/sound.js",
"ft/voice.js",
"ft/wiggle.js",
"hub/bots.webp",
"hub/friend.webp",
"hub/pawn.webp",
"hub/tour.webp",
"icons/apple-touch-icon.png",
"icons/favicon-32.png",
"icons/icon-192.png",
"icons/icon-512-maskable.png",
"icons/icon-512.png",
"icons/icon.svg",
"img/aristotle.webp",
"img/bots/albon.jpg",
"img/bots/antonelli.jpg",
"img/bots/doncic.jpg",
"img/bots/hachimura.jpg",
"img/bots/hamilton.jpg",
"img/bots/lebron.jpg",
"img/bots/piastri.jpg",
"img/bots/russell.jpg",
"img/bots/sga.jpg",
"img/bots/verstappen.jpg",
"img/nietzsche.webp",
"img/socrates.webp",
"manifest.webmanifest",
"philbots.js",
"sf/stockfish-17.1-lite-single-03e3232.js",
"sf/stockfish-17.1-lite-single-03e3232.wasm",
"skins/b-amethyst.webp",
"skins/b-burgundy.webp",
"skins/b-charcoal.webp",
"skins/b-cherry.webp",
"skins/b-club.webp",
"skins/b-coral.webp",
"skins/b-emerald.webp",
"skins/b-f1.webp",
"skins/b-green.webp",
"skins/b-ice.webp",
"skins/b-marble.webp",
"skins/b-meadow.webp",
"skins/b-midnight.webp",
"skins/b-neon.webp",
"skins/b-ocean.webp",
"skins/b-olive.webp",
"skins/b-paper.webp",
"skins/b-rose.webp",
"skins/b-sand.webp",
"skins/b-sky.webp",
"skins/b-slate.webp",
"skins/b-std.webp",
"skins/b-walnut.webp",
"skins/p-classic.webp",
"skins/p-frost.webp",
"skins/p-gold.webp",
"skins/p-ruby.webp",
"skins/p-wood.webp",
"skins/s-cinema.webp",
"skins/s-frost.webp",
"skins/s-gold.webp",
"skins/s-library.webp",
"skins/s-marble.webp",
"skins/s-neon.webp",
"skins/s-ruby.webp",
"skins/t-alp.webp",
"skins/t-ast.webp",
"skins/t-aud.webp",
"skins/t-cad.webp",
"skins/t-fer.webp",
"skins/t-haa.webp",
"skins/t-mcl.webp",
"skins/t-mer.webp",
"skins/t-rb.webp",
"skins/t-rbr.webp",
"skins/t-wil.webp",
"vx/chess.js",
"vx/engine.js",
"vx/go.js",
"vx/ui.js",
"vx/vdefs1.js",
"vx/vdefs2.js",
"vx/vdefs3.js",
"vx/worker.js",
"world.json"
]/*END*/;
const CDN = [];
const SHELL = 'lucena-shell-' + VERSION, RT = 'lucena-rt-1';
const BASE = new URL('./', self.location).href, INDEX = new URL('index.html', BASE).href;
const OWN = new Set(PRECACHE.map(p => new URL(p, BASE).href));

/* Pages from before 25 December 2026 never ask for a new version, so a visitor who only refreshed kept the old one. Such a page
   does not answer 'you-there': then the new version takes over by itself, and a page that was opened just now is shown again in it */
const answers = async () => {
  const w = await self.clients.matchAll({type:'window', includeUncontrolled:true});
  const got = await Promise.all(w.map(c => new Promise(ok => { const m = new MessageChannel(), t = setTimeout(() => ok(false), 1500); m.port1.onmessage = () => { clearTimeout(t); ok(true); }; try { c.postMessage({type:'you-there'}, [m.port2]); } catch(e){ ok(false); } })));
  return {n:w.length, all:got.every(Boolean)};
};
let again = false;
self.addEventListener('install', e => {
  const t0 = Date.now();
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    const got = await Promise.all(PRECACHE.map(p => {
      const u = new URL(p, BASE).href;
      return fetch(new Request(u, {cache:'reload'})).then(r => r.ok ? c.put(u, r).then(() => true) : u !== INDEX).catch(() => u !== INDEX);
    }));
    if (got.includes(false)) throw new Error('index.html could not be cached');
    await Promise.all(CDN.map(u => fetch(u, {mode:'cors', cache:'reload'}).catch(() => fetch(u, {mode:'no-cors'}))
      .then(r => (r.ok || r.type === 'opaque') && c.put(u, r)).catch(() => {})));
    if (self.registration.active) { const a = await answers(); if (!a.all) { again = Date.now() - t0 < 20000; self.skipWaiting(); } }
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('lucena-') && k !== SHELL && k !== RT) await caches.delete(k);
    await self.clients.claim();
    if (again) for (const c of await self.clients.matchAll({type:'window'})) { try { c.navigate(c.url).catch(() => {}); } catch(err){} }
  })());
});

self.addEventListener('message', e => { if (e.data && e.data.type === 'skip-waiting') self.skipWaiting(); });

const fromShell = async req => {
  const c = await caches.open(SHELL), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok && OWN.has(req.url.split('#')[0])) c.put(req, r.clone()).catch(() => {});
  return r;
};
function swr(e){
  let put;
  const net = fetch(e.request).then(r => {
    if (r.ok || r.type === 'opaque') { const cl = r.clone(); put = caches.open(RT).then(async c => { if (/\?v=/.test(e.request.url)) await c.delete(e.request, {ignoreSearch:true}); return c.put(e.request, cl); }).catch(() => {}); }
    return r;
  });
  e.respondWith(caches.match(e.request).then(hit => hit || net));
  e.waitUntil(net.then(() => put, () => {}));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    if (url.origin !== location.origin || !url.href.startsWith(BASE)) return;
    const path = url.pathname.slice(new URL(BASE).pathname.length);
    if (path === '' || path === 'index.html') e.respondWith(caches.match(INDEX, {cacheName:SHELL}).then(hit => hit || fetch(req)).catch(() => fetch(req)));
    else e.respondWith(fetch(req).catch(() => caches.match(INDEX, {cacheName:SHELL}).then(hit => hit || Response.error())));
    return;
  }
  if (url.origin === location.origin) {
    if (/\/feed\.json$/.test(url.pathname) || /\/yt\/[^/]+$/.test(url.pathname) || /\/voice\/.+/.test(url.pathname)) return swr(e);
    if (OWN.has(url.href.split('#')[0])) e.respondWith(fromShell(req));
    return;
  }
  if (CDN.includes(url.href)) return e.respondWith(caches.match(url.href).then(hit => hit || fetch(req)));
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') return swr(e);
});
