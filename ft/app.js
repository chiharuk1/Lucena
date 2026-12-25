/* ================= app: phone navigation, Back button, install and offline =================
   - Phones (<=700px): a bottom tab bar (Home, Play, Puzzles, Learn, More) and a More sheet; the top tab row hides.
     Pages registered with LX.page(name, {nav:{label, icon}}) get a top tab and a More-sheet entry.
   - Every setMode pushes a history entry with the page's hash, so Back and Forward move between pages.
   - The service worker (sw.js) registers only in the installable GitHub Pages build (it links a manifest), at
     top level, over https or on localhost, and never on a claude.ai host. Install button, iOS tip, offline banner. */
(() => {
const SITE_URL = 'https://chiharuk1.github.io/Lucena/';   // the public website (GitHub Pages) copy; once set, the artifact links to it for installing

const TOP = (() => { try { return window.top === window; } catch(e){ return false; } })();
const CLAUDE = /(^|\.)(claude\.ai|claudeusercontent\.com)$/i.test(location.hostname);
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const PAGES = !!document.querySelector('link[rel="manifest"]');
const CAN_SW = 'serviceWorker' in navigator && TOP && !CLAUDE && (location.protocol === 'https:' || LOCAL) && PAGES;
const IN_ARTIFACT = !TOP || CLAUDE || !!window.claude;
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const mq = q => { try { return matchMedia(q); } catch(e){ return null; } };
const PHONE = mq('(max-width:700px)');
const isPhone = () => !!(PHONE && PHONE.matches);
const swCtl = () => { try { return CAN_SW ? navigator.serviceWorker.controller : null; } catch(e){ return null; } };   // the getter throws in opaque-origin frames
const standalone = () => ['standalone', 'fullscreen', 'minimal-ui'].some(d => { const m = mq(`(display-mode: ${d})`); return m && m.matches; }) || navigator.standalone === true;

const ico = (p, cls = '') => `<svg class="ic${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`;
const I = {
  home:'<path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9v11h4.5v-6h4v6h4.5V9"/>',
  play:'<circle cx="12" cy="6" r="2.6"/><path d="M9.6 9.4h4.8l-1 2c1.9 1.5 2.9 3.8 2.9 6.6H7.7c0-2.8 1-5.1 2.9-6.6z"/><path d="M6 21h12"/>',
  puz:'<path d="M5 7h3.6a2.4 2.4 0 1 1 4.8 0H17v3.6a2.4 2.4 0 1 1 0 4.8V19h-3.6a2.4 2.4 0 1 0-4.8 0H5v-3.6a2.4 2.4 0 1 0 0-4.8z"/>',
  open:'<path d="M3 5.5c3-1.2 6-1 9 1 3-2 6-2.2 9-1V19c-3-1.2-6-1-9 1-3-2-6-2.2-9-1z"/><path d="M12 6.5V20"/>',
  more:'<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
  vx:'<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/><circle cx="15" cy="15" r=".9" fill="currentColor"/>',
  rev:'<path d="M4 4v16h16"/><path d="m7.5 14.5 3.5-4 3 2.5 4.5-6"/>',
  ana:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/><path d="M8 10.5h5M10.5 8v5"/>',
  rank:'<path d="M8 4h8v5.5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3.2 4.2M16 6h3a3 3 0 0 1-3.2 4.2"/><path d="M12 13.5V17"/><path d="M8.5 20.5h7l-.6-3.5H9.1z"/>',
  set:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  about:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.6v.4"/>',
  page:'<rect x="5" y="4" width="14" height="16" rx="2.5"/><path d="M9 9h6M9 13h6"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  share:'<path d="M12 3.5v11"/><path d="m8 7.5 4-4 4 4"/><path d="M8 10.5H6v10h12v-10h-2"/>',
  get:'<path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/>',
  off:'<path d="M2 9a15 15 0 0 1 5-2.9M9.6 5.5A15 15 0 0 1 22 9"/><path d="M5 12.6a10 10 0 0 1 4.3-2.4M13.2 10a10 10 0 0 1 5.8 2.6"/><path d="M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r=".8" fill="currentColor"/><path d="M3 3l18 18"/>'
};
const MAIN = [['home', 'Home'], ['puz', 'Puzzles'], ['hub', 'Play'], ['open', 'Learn']];
const MORE0 = [['vx', 'Variants'], ['rev', 'Review'], ['ana', 'Analysis'], ['rank', 'Rankings']], MORE1 = [['set', 'Settings'], ['about', 'About']];
const BUILTIN = ['home', 'play', 'puz', 'var', 'vx', 'open', 'rev', 'ana', 'rank', 'set', 'about'];
const navPages = () => Object.keys(LX.pages).filter(k => { const n = LX.pages[k].nav; return n && n.label && !BUILTIN.includes(k); });
const pageIcon = k => { const s = LX.pages[k].nav.icon; return typeof s === 'string' && /^\s*<svg[\s>]/i.test(s) ? s.replace(/^\s*<svg/i, '<svg class="ic" aria-hidden="true" focusable="false"') : ico(I.page); };
const lit = (k, m) => k === m || (k === 'vx' && m === 'var');

/* ---------- styles ---------- */
const CSS = `
html{-webkit-tap-highlight-color:transparent}
button,a,input,select,label,summary,[role="button"]{touch-action:manipulation}
.board,.frame,.vxframe,#vx-board,.boardcol .pbar,button,.seg,.chips,nav.tabs,.appbar,.appsheet,.promo{-webkit-user-select:none;user-select:none}
.board,.vxframe{-webkit-touch-callout:none}
.wrap{padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
.appbar,.app-sbar{display:none}
.appbar .ic,.appsheet .ic,.appcard .ic,.appnote .ic{width:24px;height:24px;flex:none}
.appnote{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;margin:0 0 12px;padding:8px 14px;border:1px solid var(--line);border-radius:8px;background:var(--surface);font-size:16px;line-height:1.3;color:var(--muted)}
.appnote>span{flex:1 1 12em;min-width:0}
.appnote b{color:var(--ink);font-weight:600}
.appnote .btn{margin-left:auto;min-height:44px}
.appnote.off{border-color:var(--orange);background:var(--orange-soft)}
.appnote.off .ic{color:var(--orange-tx)}
.appcard{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px 14px;margin:18px 0;padding:14px 16px;border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;background:var(--surface)}
.appcard .ac-tile{flex:none;width:52px;height:52px;border-radius:8px;overflow:hidden;box-shadow:0 0 0 2px var(--line)}
.appcard .ac-tile svg{display:block;width:100%;height:100%}
.appcard .ac-tx{min-width:0;display:flex;flex-direction:column;gap:2px}
.appcard .ac-tx strong{font-size:19px;font-weight:600;color:var(--ink2)}
.appcard .ac-tx span{font-size:16px;color:var(--muted)}
.appcard .ac-tx .ic{width:20px;height:20px;vertical-align:-4px;color:var(--blue-tx)}
.appcard .ac-go{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.appcard .btn{min-height:44px;display:inline-flex;align-items:center;gap:8px;text-decoration:none}
.appcard .btn .ic{width:20px;height:20px}
.appcard .ac-x{align-self:start;width:44px;height:44px;display:grid;place-items:center;border:0;border-radius:8px;background:none;color:var(--muted);cursor:pointer}
.appcard .ac-x:hover{color:var(--ink);background:var(--surface2)}
.appcard .ac-x .ic{width:20px;height:20px}
.appcard.tip{padding:10px 8px 10px 12px;gap:10px 12px}
.appcard.tip .ac-tile{width:40px;height:40px;border-radius:11px}
.appcard.tip .ac-tx strong{font-size:17px}
.appcard.tip .ac-x{align-self:center}
#app-set{border-top:1px solid var(--line);border-bottom:0}
#app-set .appcard{margin:0;border:0;padding:0;background:none}
#app-set .appcard .ac-tile{width:44px;height:44px}
#app-set .ac-state{margin:0;font-size:16px;color:var(--muted)}
dialog.appsheet{position:fixed;inset:auto 0 0 0;margin:0;width:100%;max-width:none;max-height:min(82vh,640px);padding:0;border:0;border-top:1px solid var(--line);border-radius:8px 24px 0 0;background:var(--surface);color:var(--ink);box-shadow:0 -10px 40px rgba(0,0,0,.18);overflow:auto;overscroll-behavior:contain}
dialog.appsheet[open]{animation:asin .24s cubic-bezier(.2,1.1,.4,1)}
dialog.appsheet::backdrop{background:var(--scrim)}
@keyframes asin{from{transform:translateY(40%);opacity:.4}}
.appsheet .as-in{padding:6px max(16px,env(safe-area-inset-left,0px)) calc(18px + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-right,0px))}
.appsheet .as-grab{display:block;width:44px;height:5px;margin:6px auto 2px;border-radius:3px;background:var(--line)}
.appsheet .as-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 10px}
.appsheet h2{margin:0;font-size:22px;font-weight:600}
.appsheet .as-x{width:44px;height:44px;display:grid;place-items:center;border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;background:var(--surface);color:var(--muted);cursor:pointer}
.appsheet .as-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.appsheet .as-it{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:84px;padding:10px 4px;border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;background:var(--surface);color:var(--ink2);font-size:13px;font-weight:600;letter-spacing:0;text-transform:none;line-height:1.15;text-align:center;cursor:pointer;transition:background-color .15s,border-color .15s,transform .1s}
.appsheet .as-it .ic{width:34px;height:34px;color:var(--muted)}
.appsheet .as-it:hover{background:var(--surface2)}
.appsheet .as-it[aria-pressed="true"]{border-color:var(--blue-line);background:var(--blue-soft);color:var(--blue-tx)}
.appsheet .as-it:active{transform:translateY(2px);border-bottom-width:1px}
@media (max-width:700px){
  nav.tabs{display:none}
  .wrap{padding-top:8px;padding-bottom:calc(96px + env(safe-area-inset-bottom,0px))}
  header.top{flex-wrap:nowrap;align-items:center;gap:8px;margin:0 0 14px;min-height:0}
  header.top>div:first-child{flex:0 0 auto;min-width:0}
  header.top .tagline{display:none}
  header.top .brand h1{width:44px;height:44px;overflow:hidden;border-radius:8px;flex:none}
  header.top .brand h1 .logo{height:44px;width:auto;max-width:none}
  header.top .statbar{gap:2px;min-width:0}
  header.top .stat{padding:4px 8px 4px 4px;font-size:17px}
  header.top .xp{width:auto;min-width:0;display:flex;align-items:center;gap:6px;min-height:44px;padding:4px 10px 4px 6px;border-radius:8px}
  header.top .xp .xp-ic{width:28px;height:28px}
  header.top .xp .top{display:block}
  header.top .xp .lvl{font-size:17px}
  header.top .xp .rank,header.top .xp .pts{display:none}
  header.top .xp .bar{width:44px;height:10px;flex:none}
  header.top .xp .bar i::after{top:2px;height:2.5px;left:4px;right:4px}
  .frame:not(.f1){padding:0;background:none}
  .frame.f1{padding:30px 6px 22px}
  .frame.f1::before,.frame.f1::after{left:6px;right:6px}
  .seg button{min-height:44px}
  .appcard .ac-go{grid-column:1/-1}
  .appcard .ac-go .btn{flex:1 1 auto;justify-content:center;white-space:normal;text-align:center}
  .toasts{left:12px;right:12px;align-items:center;bottom:calc(84px + env(safe-area-inset-bottom,0px))}
  .appbar{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;position:fixed;left:0;right:0;bottom:0;z-index:45;padding:6px max(8px,env(safe-area-inset-left,0px)) calc(6px + env(safe-area-inset-bottom,0px)) max(8px,env(safe-area-inset-right,0px));background:var(--surface);border-top:1px solid var(--line)}
  .appbar button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;min-height:58px;padding:4px 2px;border:1px solid transparent;border-radius:8px;background:none;color:var(--muted);font-size:11px;font-weight:600;letter-spacing:0;text-transform:none;line-height:1.1;cursor:pointer}
  .appbar button>span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .appbar button .ic{width:32px;height:32px;padding:0;border-radius:0;transition:transform .15s ease}
  .appbar button[aria-pressed="true"],.appbar button.on{color:var(--blue-tx);background:var(--blue-soft);border-color:var(--blue-line)}
  .appbar button:active .ic{transform:scale(.9)}
  .appbar button:focus-visible{outline-offset:-2px}
}
@media (max-width:360px){
  header.top .xp .bar{display:none}
  .appbar{gap:2px;padding-left:4px;padding-right:4px}
  .appbar button{font-size:10px;letter-spacing:0}
  .appsheet .as-it{font-size:12px;letter-spacing:0}
}
html.app-standalone,html.app-standalone body{overscroll-behavior:none}
html.app-standalone .app-sbar{display:block;position:fixed;top:0;left:0;right:0;height:env(safe-area-inset-top,0px);background:var(--bg);z-index:70;pointer-events:none}
@media (prefers-reduced-motion:reduce){dialog.appsheet[open]{animation:none}.appbar button .ic,.appsheet .as-it{transition:none}.appbar button:active .ic{transform:none}.appsheet .as-it:active{transform:none;border-bottom-width:1px;margin-bottom:0}}`;
if (!$('ft-app-css')) document.head.insertAdjacentHTML('beforeend', `<style id="ft-app-css">${CSS}</style>`);

/* standalone (installed) mode: from display-mode, or iOS's navigator.standalone */
const syncStandalone = () => document.documentElement.classList.toggle('app-standalone', standalone());
syncStandalone();
['standalone', 'fullscreen', 'minimal-ui'].forEach(d => { const m = mq(`(display-mode: ${d})`); if (m) try { m.addEventListener('change', () => { syncStandalone(); renderInstall(); }); } catch(e){} });

/* ---------- phone tab bar and More sheet ---------- */
const bar = document.createElement('nav');
bar.className = 'appbar'; bar.id = 'appbar'; bar.setAttribute('aria-label', 'Main');
bar.innerHTML = MAIN.map(([m, l]) => `<button type="button" data-mode="${m}" aria-pressed="false">${ico(I[m === 'hub' ? 'play' : m])}<span>${l}</span></button>`).join('')
  + `<button type="button" id="app-more-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="app-more">${ico(I.more)}<span>More</span></button>`;
const sheet = document.createElement('dialog');
sheet.className = 'appsheet'; sheet.id = 'app-more'; sheet.setAttribute('aria-labelledby', 'app-more-h');
sheet.innerHTML = `<div class="as-in"><span class="as-grab" aria-hidden="true"></span><div class="as-hd"><h2 id="app-more-h">More</h2>
  <button type="button" class="as-x" aria-label="Close">${ico(I.x)}</button></div><div class="as-grid" id="app-more-grid"></div></div>`;
const sbar = document.createElement('div'); sbar.className = 'app-sbar'; sbar.setAttribute('aria-hidden', 'true');
document.body.append(bar, sheet, sbar);
const moreBtn = $('app-more-btn');

function moreItems(){
  const pages = navPages().map(k => [k, LX.pages[k].nav.label, pageIcon(k)]);
  return [...MORE0, ...pages, ...MORE1].map(([k, l, svg]) => `<button type="button" class="as-it" data-mode="${esc(k)}" aria-pressed="${lit(k, mode)}">${svg || ico(I[k] || I.page)}<span>${esc(l)}</span></button>`).join('');
}
function openMore(){
  $('app-more-grid').innerHTML = moreItems();
  try { sheet.showModal(); } catch(e){ sheet.setAttribute('open', ''); }
  moreBtn.setAttribute('aria-expanded', 'true');
  const cur = sheet.querySelector('.as-it[aria-pressed="true"]'); if (cur) cur.focus();
}
function closeMore(){ if (!sheet.open) return; if (sheet.close) sheet.close(); else { sheet.removeAttribute('open'); sheet.dispatchEvent(new Event('close')); } }
sheet.addEventListener('close', () => moreBtn.setAttribute('aria-expanded', 'false'));
moreBtn.addEventListener('click', () => sheet.open ? closeMore() : openMore());
sheet.addEventListener('click', e => {
  if (e.target === sheet || e.target.closest('.as-x')) return closeMore();
  if (e.target.closest('[data-mode]')) closeMore();
});
if (PHONE) try { PHONE.addEventListener('change', () => { if (!isPhone()) closeMore(); }); } catch(e){}
/* a tab tap starts the page at the top (smoothly when it was already open); the capture listener runs before
   the main script's delegated [data-mode] handler switches pages */
let reTap = false;
const navBtn = e => e.target.closest('.appbar [data-mode], .appsheet [data-mode]');
document.addEventListener('click', e => { const b = navBtn(e); if (b) reTap = lit(b.dataset.mode, mode); }, true);
document.addEventListener('click', e => {
  if (!navBtn(e)) return;
  try { window.scrollTo({top:0, behavior:reTap ? 'smooth' : 'auto'}); } catch(err){ window.scrollTo(0, 0); }
});

const label = m => { const b = [...MORE0, ...MORE1].find(([k]) => lit(k, m)); return b ? b[1] : LX.pages[m] && LX.pages[m].nav ? LX.pages[m].nav.label : ''; };
function syncBar(m){
  const inMore = !MAIN.some(([k]) => k === m) && m !== 'play' && m !== 'online' && m !== 'basics', lbl = inMore ? label(m) : '';
  moreBtn.classList.toggle('on', inMore);
  moreBtn.setAttribute('aria-label', lbl ? `More, current page: ${lbl}` : 'More');
  if (sheet.open) sheet.querySelectorAll('.as-it').forEach(b => b.setAttribute('aria-pressed', lit(b.dataset.mode, m)));
}

/* top tabs for registered pages that declare nav, before Settings, in registration order */
const NAVORD = ["home", "hub", "online", "tour", "puz", "open", "rep", "vx", "ana", "rev", "rank", "news", "skins", "games", "ach", "acct", "info", "set"];
function syncTabs(){
  const tabs = document.querySelector('nav.tabs'); if (!tabs) return;
  const before = tabs.querySelector('[data-mode="set"]');
  navPages().forEach(k => {
    if (tabs.querySelector(`[data-mode="${k}"]`)) return;
    requestAnimationFrame(fitTabs);
    const b = document.createElement('button'); b.type = 'button'; b.dataset.mode = k; b.setAttribute('aria-pressed', 'false'); b.textContent = LX.pages[k].nav.label;
    tabs.insertBefore(b, before);
  });
  const now = [...tabs.children], want = now.slice().sort((a, b) => (NAVORD.indexOf(a.dataset.mode) + 99) % 99 - (NAVORD.indexOf(b.dataset.mode) + 99) % 99);
  if (want.some((b, i) => b !== now[i])) want.forEach(b => tabs.appendChild(b));
}

/* the row tightens a little instead of wrapping when registered pages add tabs */
function fitTabs(){
  const t = document.querySelector('nav.tabs'); if (!t || isPhone()) return;
  t.classList.remove('tight');
  if (getComputedStyle(t).flexDirection.startsWith('column')) return;   // the sidebar / icon rail never wraps
  const bs = [...t.children].filter(b => b.offsetParent);
  if (bs.length > 1 && bs[bs.length - 1].offsetTop > bs[0].offsetTop) t.classList.add('tight');
}
let fitQ = 0;
addEventListener('resize', () => { cancelAnimationFrame(fitQ); fitQ = requestAnimationFrame(fitTabs); });
try { document.fonts.ready.then(fitTabs); } catch(e){}

/* ---------- Back button: one history entry per page, the page in the hash ---------- */
let routed = false, popping = false;
const vxView = () => { const S = window.VXUI && VXUI._S; return S && S.inited ? (S.view === 'go' ? 'go' : S.view === 'game' && S.id ? S.id : null) : null; };
function hashFor(m){
  const h = location.hash.slice(1);
  if (m === 'home') return h === 'home' ? '#home' : '';
  if (m === 'vx') { const v = vxView(); return v ? '#vx-' + v : h.startsWith('vx-') && !window.VXUI ? '#' + h : '#vx'; }
  if (h === m || h.startsWith(m + '-')) return '#' + h;          // a page's own sub-hash (#online-<code>, ...)
  if (m === 'open' && h === 'howto') return '#howto';
  return '#' + m;
}
function setUrl(push, m){
  const want = hashFor(m), url = want || location.pathname + location.search;
  const same = (location.hash || '') === want;
  const st = Object.assign({}, history.state, {lx:m});
  if (same && !push) { try { history.replaceState(st, ''); } catch(e){} return; }
  if (same) return;
  if (push) try { history.pushState(st, '', url); return; } catch(e){}
  try { history.replaceState(st, '', url); } catch(e){}
}
LX.on('mode', ({mode:m}) => {
  syncTabs(); syncBar(m);
  if (!routed || popping) { routed = true; setUrl(false, m); return; }
  setUrl(true, m);
});
function route(){
  const h = location.hash.slice(1);
  const all = BUILTIN.concat(Object.keys(LX.pages));
  let m = null, sub = null;
  if (!h) m = 'home';
  else if (h === 'howto') m = 'open';
  else if (all.includes(h)) m = h;
  else { const p = h.slice(0, h.indexOf('-')); if (p && all.includes(p)) { m = p; sub = h.slice(p.length + 1); } }
  if (!m) return;                                     // an unknown hash belongs to someone else
  closeMore();
  popping = true;
  try {
    if (m === 'vx') vxRoute(sub);
    else if (m !== mode) setMode(m);
  } finally { popping = false; }
}
function vxRoute(sub){
  const V = window.VXUI, S = V && V._S, now = vxView();
  if (mode === 'vx' && (now || null) === (sub || null)) return;
  if (S && S.inited) {
    const resume = sub && (sub === 'go' ? !!S.go : sub === S.id && !!S.pos);
    if (!sub || resume) {
      if (mode === 'vx') V.leave();
      S.view = !sub ? 'hub' : sub === 'go' ? 'go' : 'game';
      if (mode === 'vx') V.enter(); else setMode('vx');
      return;
    }
  }
  window.__vxSub = sub || null;
  if (mode === 'vx' && V) { V.enter(sub); window.__vxSub = null; } else setMode('vx');
}
addEventListener('popstate', route);
addEventListener('hashchange', route);

/* ---------- install: browser prompt, iOS tip, or a link from the artifact to the website ---------- */
let bip = null, gotReg = null, wantReload = false;
const APP = Object.assign({tip:false}, store.get('ch.app', {}));
if (TOP) {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; renderInstall(); });
  addEventListener('appinstalled', () => { bip = null; renderInstall(); toast('Lucena Chess is installed. Open it from your home screen.'); });
}
function installKind(){
  if (standalone()) return 'app';
  if (bip) return 'prompt';
  if (IOS && TOP && !CLAUDE && PAGES) return 'ios';
  if (IN_ARTIFACT && SITE_URL) return 'site';
  return null;
}
function tileSVG(){
  const l = document.querySelector('header .logo'); if (!l) return ico(I.page);
  const parts = [...l.children].filter(n => n.tagName.toLowerCase() !== 'title' && !n.classList.contains('lg-ink') && !n.classList.contains('lg-gold'));
  return `<svg viewBox="4 4 112 112" aria-hidden="true" focusable="false">${parts.map(n => n.outerHTML).join('')}</svg>`;
}
function cardHTML(k, where){
  const tile = `<span class="ac-tile">${tileSVG()}</span>`;
  if (k === 'prompt') return `${tile}<div class="ac-tx"><strong>Lucena Chess as an app</strong><span>Opens full screen from your home screen or dock, and works offline.</span></div>
    <div class="ac-go"><button class="btn primary" type="button" data-app="install">${ico(I.get)}Install the app</button></div>`;
  if (k === 'ios') return `${tile}<div class="ac-tx"><strong>Install the app</strong><span>Tap Share ${ico(I.share)}, then Add to Home Screen.</span></div>
    ${where === 'home' ? `<button class="ac-x" type="button" data-app="dismiss" aria-label="Hide this tip">${ico(I.x)}</button>` : ''}`;
  if (k === 'site') return `${tile}<div class="ac-tx"><strong>Want it as an app?</strong><span>The website version installs on your phone or computer and works offline.</span></div>
    <div class="ac-go"><a class="btn primary" href="${esc(SITE_URL)}" target="_blank" rel="noopener">${ico(I.get)}Install the app from the website version</a></div>`;
  return '';
}
function renderInstall(){
  const k = installKind();
  const home = $('app-home');
  if (home) {
    const show = k === 'prompt' || k === 'site' || (k === 'ios' && !APP.tip);
    home.hidden = !show;
    if (show && home.dataset.k !== k) { home.innerHTML = cardHTML(k, 'home'); home.dataset.k = k; home.classList.toggle('tip', k === 'ios'); }
    if (!show) home.dataset.k = '';
  }
  const set = $('app-set');
  if (set) {
    const ctl = swCtl();
    const state = k === 'app' ? `You are using the installed app.${ctl ? ' It works offline.' : ''}` : ctl ? 'This page is saved for offline use.' : '';
    const body = k && k !== 'app' ? `<div class="appcard">${cardHTML(k, 'set')}</div>` : '';
    set.hidden = !body && !state;
    set.innerHTML = `<span class="lbl2">App</span>${body}${state ? `<p class="ac-state">${state}</p>` : ''}`;
  }
}
async function install(){
  const e = bip; if (!e) return;
  bip = null;
  try { await e.prompt(); const c = await e.userChoice; if (c && c.outcome === 'accepted') toast('Installing Lucena Chess…'); } catch(err){}
  renderInstall();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-app]'); if (!b) return;
  const k = b.dataset.app;
  if (k === 'install') install();
  else if (k === 'dismiss') { APP.tip = true; store.set('ch.app', APP); renderInstall(); }
  else if (k === 'reload') { const w = gotReg && gotReg.waiting; if (w) { wantReload = true; w.postMessage({type:'skip-waiting'}); } else location.reload(); }
});

/* ---------- offline and update banners ---------- */
const offNote = document.createElement('div');
offNote.className = 'appnote off'; offNote.id = 'app-offline'; offNote.setAttribute('role', 'status'); offNote.hidden = true;
offNote.innerHTML = `${ico(I.off)}<span><b>Offline:</b> everything except news and videos works</span>`;
const updNote = document.createElement('div');
updNote.className = 'appnote'; updNote.id = 'app-update'; updNote.setAttribute('role', 'status'); updNote.hidden = true;
updNote.innerHTML = `${ico(I.get)}<span><b>A new version is ready.</b></span><button class="btn" type="button" data-app="reload">Reload</button>`;
const wrap = document.querySelector('.wrap') || document.body;
wrap.prepend(offNote, updNote);
const syncOnline = () => { offNote.hidden = IN_ARTIFACT || navigator.onLine !== false; };
addEventListener('online', syncOnline); addEventListener('offline', syncOnline);

/* ---------- service worker (installable website copy only) ---------- */
function registerSW(){
  if (!CAN_SW) return;
  let sw; try { sw = navigator.serviceWorker; } catch(e){ return; }
  sw.addEventListener('controllerchange', () => { renderInstall(); if (wantReload) { wantReload = false; location.reload(); } });
  /* a new version is put in place by itself when nothing can be lost by it: the page was opened just now and nothing was touched, or Home
     is open, or the page is out of sight without a game on it. In a game the banner waits instead. Never twice within a minute */
  let touched = false; ['pointerdown', 'keydown'].forEach(k => addEventListener(k, () => { touched = true; }, {once:true, passive:true, capture:true}));
  const idle = ['home', 'hub', 'news', 'tour', 'rank', 'skins', 'about', 'info', 'ach'];
  const free = () => !document.querySelector('dialog[open]') && !(window.ANIME && ANIME.busy()) && ((!touched && performance.now() < 30000) || idle.includes(mode));
  const swap = () => { const w = gotReg && gotReg.waiting; if (!w || !sw.controller) return; let last = 0; try { last = +sessionStorage.getItem('ch.upd') || 0; } catch(e){ last = Date.now(); }
    if (!free() || Date.now() - last < 60000) { updNote.hidden = false; return; }
    try { sessionStorage.setItem('ch.upd', Date.now()); } catch(e){ return; } wantReload = true; w.postMessage({type:'skip-waiting'}); };
  sw.addEventListener('message', e => { if (e.data && e.data.type === 'you-there' && e.ports[0]) e.ports[0].postMessage('yes'); });
  if (sw.startMessages) sw.startMessages();
  LX.on('mode', () => setTimeout(swap, 0)); document.addEventListener('visibilitychange', swap);
  const go = () => sw.register('sw.js', {updateViaCache:'none'}).then(reg => {
    gotReg = reg; swap();
    reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') swap(); if (w.state === 'activated') renderInstall(); }); });
    let checked = Date.now();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - checked > 6e5) { checked = Date.now(); reg.update().catch(() => {}); } });
  }).catch(() => {});
  if (document.readyState === 'complete') go(); else addEventListener('load', go, {once:true});
}

/* ---------- standalone: links that leave the app open outside it ---------- */
document.addEventListener('click', e => {
  if (!standalone()) return;
  const a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
  let u; try { u = new URL(a.getAttribute('href'), location.href); } catch(err){ return; }
  if (u.origin !== location.origin && /^https?:$/.test(u.protocol)) { a.target = '_blank'; a.rel = 'noopener'; }
}, true);

/* ---------- boot ---------- */
LX.boot(() => {
  registerSW();
  syncTabs(); fitTabs();
  const hero = document.querySelector('#home .hero');
  if (hero && !$('app-home')) { const c = document.createElement('div'); c.className = 'appcard'; c.id = 'app-home'; c.setAttribute('role', 'region'); c.setAttribute('aria-label', 'Install the app'); c.hidden = true; hero.after(c); }
  const panel = $('set-panel');
  if (panel && !$('app-set')) { const c = document.createElement('div'); c.className = 'ctl'; c.id = 'app-set'; c.hidden = true; panel.appendChild(c); }   // below Reset: it is not a setting
  renderInstall(); syncOnline();
});

window.LXAPP = {route, openMore, closeMore, installKind, canSW:CAN_SW, inArtifact:IN_ARTIFACT, SITE_URL};
})();
