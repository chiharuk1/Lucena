/* ================= duo: the playful, bright look =================
   - window.MASCOT(pose, size): the site mascot as SVG markup. Poses: 'wave' (default), 'cheer', 'think'.
   - Appearance (Settings): Light, Dark or Match device, saved as ch.theme and set on <html data-theme> (an inline script at
     the top of index.html applies it before the first paint). The CSS lives in the main <style>.
   - Colourful icons for the sidebar, the phone tab bar, the More sheet and the Home tiles; stat chips in the header
     (daily streak, badges, XP level); the Home greeting; icons on toasts; green fill on range sliders. */
(() => {
/* ---------- the old cartoon mascot is gone: anywhere that still asks for it gets the plain white pawn ---------- */
function MASCOT(pose, size){ const sz = Math.max(16, +size || 120); return CBURNETT.wP.replace('<svg ', `<svg class="mascot" width="${sz}" height="${sz}" `); }
window.MASCOT = MASCOT;

/* ---------- icons: 32px, flat colours on a darker lip ---------- */
const chunk = (d, face, lip, o = 2) => `<path d="${d}" fill="${lip}" transform="translate(0 ${o})"/><path d="${d}" fill="${face}"/>`;
const svg = (body, cls = 'nic') => `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${body}</svg>`;
const gear = (() => {
  let d = '';
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 16 + (i % 2 ? .07 : -.07), r = i % 2 ? 10 : 13.4; d += (i ? 'L' : 'M') + (16 + r * Math.cos(a)).toFixed(2) + ' ' + (15 + r * Math.sin(a)).toFixed(2) + (i % 2 ? '' : 'L' + (16 + r * Math.cos(a + .32)).toFixed(2) + ' ' + (15 + r * Math.sin(a + .32)).toFixed(2)); }
  return d + 'Z';
})();
const ICON = {
  home: chunk('M5 14.6 15 5.8a1.5 1.5 0 0 1 2 0l10 8.8a1.4 1.4 0 0 1-.9 2.4H25v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9H5.9a1.4 1.4 0 0 1-.9-2.4z', '#FF9600', '#E08600')
    + '<path d="M4.6 15.4 16 5.6l11.4 9.8" fill="none" stroke="#FF4B4B" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="13" y="18.5" width="6" height="9.5" rx="2" fill="#fff" opacity=".9"/>',
  play: chunk('M10 27.5h13c.8 0 1.3-.6 1.2-1.4-.3-2.6-1.3-4.6-2.6-6.4-1.1-1.6-1.2-3.4-.4-5.1 1.3-2.6.9-5.3-.6-7.4-1.9-2.6-5-3.9-8.2-3.5l-1.2-1.6c-.4-.5-1.2-.4-1.4.2l-.7 2C6.9 5.9 5.4 9 5.1 12.4l-.2 2.6c-.1 1.1.8 2 1.9 1.9l2.4-.2c.9-.1 1.7-.6 2.1-1.4l.8-1.4.5.9c.4.8.3 1.8-.4 2.4-1.8 1.7-3.2 4-3.3 6.7l-.1 1.7c0 .8.5 1.3 1.2 1.3z', '#58CC02', '#58A700')
    + '<circle cx="11.6" cy="8.8" r="1.5" fill="#fff"/><path d="M15.5 6.5c2.8.6 4.4 2.7 4.4 5.4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>',
  puz: chunk('M6 9h5a3.2 3.2 0 1 1 6.4 0h5v5a3.2 3.2 0 1 1 0 6.4v5h-5a3.2 3.2 0 1 0-6.4 0H6v-5a3.2 3.2 0 1 0 0-6.4z', '#CE82FF', '#A568CC')
    + '<path d="M9 12.5v3" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>',
  vx: chunk('M8.5 4h15A4.5 4.5 0 0 1 28 8.5v15a4.5 4.5 0 0 1-4.5 4.5h-15A4.5 4.5 0 0 1 4 23.5v-15A4.5 4.5 0 0 1 8.5 4z', '#FF4B4B', '#EA2B2B')
    + '<circle cx="10.8" cy="10.8" r="2.5" fill="#fff"/><circle cx="16" cy="16" r="2.5" fill="#fff"/><circle cx="21.2" cy="21.2" r="2.5" fill="#fff"/><circle cx="21.2" cy="10.8" r="2.5" fill="#fff"/><circle cx="10.8" cy="21.2" r="2.5" fill="#fff"/>',
  open: chunk('M3 8.2c4.2-1.9 8.2-1.6 12 .9v17.6c-3.8-2.5-7.8-2.8-12-.9z', '#FF9600', '#E08600') + chunk('M29 8.2c-4.2-1.9-8.2-1.6-12 .9v17.6c3.8-2.5 7.8-2.8 12-.9z', '#FFB020', '#E08600')
    + '<path d="M6 12.4c2.3-.7 4.5-.5 6.4.5M6 16.6c2.3-.7 4.5-.5 6.4.5M20 12.9c1.9-1 4.1-1.2 6.4-.5M20 17.1c1.9-1 4.1-1.2 6.4-.5" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".85"/>',
  rev: chunk('M8 4h16a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z', '#1CB0F6', '#1899D6')
    + '<rect x="8.5" y="16" width="4" height="7.5" rx="1.6" fill="#fff"/><rect x="14" y="11.5" width="4" height="12" rx="1.6" fill="#fff"/><rect x="19.5" y="8" width="4" height="15.5" rx="1.6" fill="#FFC800"/>',
  ana: '<circle cx="13.5" cy="15.5" r="9" fill="#00A08A"/><circle cx="13.5" cy="13.5" r="9" fill="#00C2A8"/><circle cx="13.5" cy="13.5" r="5.6" fill="#DFFAF5"/><path d="M11 10.6a3.6 3.6 0 0 1 3.8-.8" stroke="#00C2A8" stroke-width="1.8" stroke-linecap="round" fill="none"/>'
    + '<path d="m20.5 22.5 6 6" stroke="#2B70C9" stroke-width="5.2" stroke-linecap="round"/><path d="m20.5 20.5 6 6" stroke="#4C8FE5" stroke-width="5.2" stroke-linecap="round"/>',
  rank: chunk('M9 4.5h14v7a7 7 0 0 1-14 0z', '#FFC800', '#E5A500')
    + '<path d="M9 7H5.6v1.4a4.6 4.6 0 0 0 4.4 4.6M23 7h3.4v1.4a4.6 4.6 0 0 1-4.4 4.6" fill="none" stroke="#E5A500" stroke-width="2.4" stroke-linecap="round"/>'
    + chunk('M14 17.5h4v4.5h-4z', '#E5A500', '#C88F00', 0) + chunk('M9.5 22.5h13a1.5 1.5 0 0 1 1.5 1.5v2.5H8V24a1.5 1.5 0 0 1 1.5-1.5z', '#CE82FF', '#A568CC')
    + '<path d="M12.5 7.5v4" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>',
  online: '<circle cx="16" cy="17.5" r="12" fill="#1899D6"/><circle cx="16" cy="15.5" r="12" fill="#1CB0F6"/>'
    + '<path d="M8.2 8.8c2 .3 3.2 1.6 3 3.4-.1 1.4 1.4 2 2.6 2.6 1.3.7.8 2.6-.4 3.1-1.6.7-2 2.4-1.4 4.2.3 1-.6 1.8-1.6 1.2A12 12 0 0 1 8.2 8.8zM19.5 4.1a12 12 0 0 1 8.3 8.6c-1.5.6-3.2.3-4-1-.7-1.2-2.2-1.2-3.3-.6-1.3.7-2.6-.5-2.2-1.9.4-1.5 1.5-2.5 1.2-5.1zM22.8 19c1.2-.9 3-.6 3.9.7A12 12 0 0 1 19 26.9c-.8-1.8-.2-3.5 1.4-4.2 1.2-.6 1.3-2.8 2.4-3.7z" fill="#58CC02"/>',
  games: chunk('M10 3.5h14a3 3 0 0 1 3 3V23a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V6.5a3 3 0 0 1 3-3z', '#7DB4F0', '#5D95D6') + chunk('M7.5 6.5h14a3 3 0 0 1 3 3V26a3 3 0 0 1-3 3h-14a3 3 0 0 1-3-3V9.5a3 3 0 0 1 3-3z', '#2B70C9', '#1F5BA8')
    + '<path d="M9 12.5h11M9 17h11M9 21.5h7" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
  ach: '<path d="M9 2.5h5l3.5 8h-5z" fill="#1CB0F6"/><path d="M23 2.5h-5l-3.5 8h5z" fill="#FF4B4B"/>'
    + '<circle cx="16" cy="20.5" r="9" fill="#E5A500"/><circle cx="16" cy="19" r="9" fill="#FFC800"/><circle cx="16" cy="19" r="6" fill="#FFD84D"/>'
    + '<path d="m16 14.6 1.4 2.8 3.1.4-2.2 2.2.5 3.1-2.8-1.5-2.8 1.5.5-3.1-2.2-2.2 3.1-.4z" fill="#E08600"/>',
  set: `<path d="${gear}" fill="#8A9BA4" transform="translate(0 2)"/><path d="${gear}" fill="#AFBBC2"/><circle cx="16" cy="15" r="4.6" fill="#fff"/>`,
  about: '<circle cx="16" cy="17.5" r="12" fill="#1899D6"/><circle cx="16" cy="15.5" r="12" fill="#1CB0F6"/><rect x="14" y="13.5" width="4" height="10" rx="2" fill="#fff"/><circle cx="16" cy="9.6" r="2.4" fill="#fff"/>',
  more: chunk('M7 4h6a3 3 0 0 1 3 3v0H4v0a3 3 0 0 1 3-3z', '#58CC02', '#58CC02', 0)
    + '<rect x="4" y="5" width="10.5" height="10" rx="3" fill="#58A700"/><rect x="4" y="4" width="10.5" height="10" rx="3" fill="#58CC02"/><rect x="17.5" y="5" width="10.5" height="10" rx="3" fill="#1899D6"/><rect x="17.5" y="4" width="10.5" height="10" rx="3" fill="#1CB0F6"/>'
    + '<rect x="4" y="18" width="10.5" height="10" rx="3" fill="#E5A500"/><rect x="4" y="17" width="10.5" height="10" rx="3" fill="#FFC800"/><rect x="17.5" y="18" width="10.5" height="10" rx="3" fill="#A568CC"/><rect x="17.5" y="17" width="10.5" height="10" rx="3" fill="#CE82FF"/>',
  bots: chunk('M9 9.5h14a4.5 4.5 0 0 1 4.5 4.5v8.5A4.5 4.5 0 0 1 23 27H9a4.5 4.5 0 0 1-4.5-4.5V14A4.5 4.5 0 0 1 9 9.5z', '#FFC800', '#E5A500')
    + '<path d="M16 9.5V5.5" stroke="#E5A500" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="4.6" r="2.4" fill="#FF4B4B"/>'
    + '<circle cx="11.5" cy="17" r="2.6" fill="#3C3C3C"/><circle cx="20.5" cy="17" r="2.6" fill="#3C3C3C"/><circle cx="12.3" cy="16.2" r=".9" fill="#fff"/><circle cx="21.3" cy="16.2" r=".9" fill="#fff"/>'
    + '<path d="M12.5 22.2q3.5 2.4 7 0" stroke="#3C3C3C" stroke-width="2" stroke-linecap="round" fill="none"/><rect x="2" y="15" width="2.5" height="6" rx="1.2" fill="#E5A500"/><rect x="27.5" y="15" width="2.5" height="6" rx="1.2" fill="#E5A500"/>',
  page: chunk('M9 4h14a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z', '#AFBBC2', '#8A9BA4') + '<path d="M10.5 11h11M10.5 16h11M10.5 21h7" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
  bolt: chunk('M18.5 2.5 6.5 17.5h8l-2 12 13-16h-8.2z', '#FFC800', '#E5A500') + '<path d="M16.4 7.2 11 14" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>',
  medal: '<path d="M9 2.5h5l3.5 8h-5z" fill="#1CB0F6"/><path d="M23 2.5h-5l-3.5 8h5z" fill="#FF4B4B"/><circle cx="16" cy="20.5" r="9" fill="#E5A500"/><circle cx="16" cy="19" r="9" fill="#FFC800"/><circle cx="16" cy="19" r="6" fill="#FFD84D"/><path d="m16 14.6 1.4 2.8 3.1.4-2.2 2.2.5 3.1-2.8-1.5-2.8 1.5.5-3.1-2.2-2.2 3.1-.4z" fill="#E08600"/>',
  star: chunk('M16 3.2l3.7 7.6 8.3 1.2-6 5.9 1.4 8.3L16 22.3l-7.4 3.9L10 17.9l-6-5.9 8.3-1.2z', '#FFC800', '#E5A500'),
  flame: chunk('M16.4 2.6c.9 4.3-1.6 6.8-3.8 9-2.5 2.5-5.4 5.3-5.4 9.6a8.8 8.8 0 0 0 17.6 0c0-4-1.9-6.8-3.9-8.8-.4 2.2-1.3 3.7-3 4.6.8-5.6-.6-10.8-1.5-14.4z', '#FF9600', '#E08600')
    + '<path d="M16 17.6c-2.1 1.8-3.6 3.5-3.6 5.6a3.6 3.6 0 0 0 7.2 0c0-2-1.4-3.7-3.6-5.6z" fill="#FFC800"/>',
  sun: '<circle cx="16" cy="16" r="6" fill="#FFC800"/><path d="M16 3.5v3M16 25.5v3M3.5 16h3M25.5 16h3M7.2 7.2l2.1 2.1M22.7 22.7l2.1 2.1M7.2 24.8l2.1-2.1M22.7 9.3l2.1-2.1" stroke="#E5A500" stroke-width="2.6" stroke-linecap="round"/>',
  moon: '<path d="M21.5 22.5A10 10 0 0 1 12.8 6a11 11 0 1 0 13.3 13.3 10 10 0 0 1-4.6 3.2z" fill="#CE82FF"/><circle cx="23" cy="8" r="1.6" fill="#FFC800"/><circle cx="27" cy="13" r="1.1" fill="#FFC800"/>',
  device: '<rect x="4" y="5" width="24" height="16" rx="3" fill="#1CB0F6"/><rect x="6.5" y="7.5" width="19" height="11" rx="1.5" fill="#fff" opacity=".9"/><path d="M6.5 7.5h9.5l-6.5 11h-3z" fill="#3C3C3C" opacity=".85"/><rect x="11" y="23" width="10" height="3" rx="1.5" fill="#1899D6"/>'
};
/* cinema: one thin line, in the colour of the text beside it */
const LINE = {"home": "M5 14 16 5l11 9v13H5zM13 27v-8h6v8", "play": "M10 27.5h13c0-4-1.4-6.4-2.8-8.3-1.1-1.6-1.2-3.4-.4-5.1 1.9-3.8.2-9.9-6.8-9.6L11.7 3l-1.7 3C6.9 7 5.3 10.5 5 16.800l4.5-.6 2.7-2.600c.6 1 .3 2-.5 2.8-2.4 2.6-3 6-2.7 11.100z", "puz": "M6 9h5a3.2 3.2 0 1 1 6.4 0h5v5a3.2 3.2 0 1 1 0 6.400v5h-5a3.2 3.2 0 1 0-6.4 0H6v-5a3.2 3.2 0 1 0 0-6.400z", "rep": "M7 5h15a3 3 0 0 1 3 3v19H10a3 3 0 0 1-3-3zM7 24a3 3 0 0 1 3-3h15M13 10h7M13 15h7", "vx": "M6 6h20v20H6zM11.5 11.500h.01M20.5 20.500h.01M20.5 11.500h.01M11.5 20.500h.01M16 16h.01", "open": "M16 9C12 6 8 6 4 7.500V25c4-1.5 8-1.5 12 1.5 4-3 8-3 12-1.500V7.500C24 6 20 6 16 9zM16 9v17", "rev": "M6 27V17M13 27V6M20 27V12M27 27V20", "ana": "M21.5 13.500a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM19.5 19.5 27 27", "rank": "M10 5h12v7a6 6 0 0 1-12 0zM10 8H5.500c0 4 2 6 5 6M22 8h4.500c0 4-2 6-5 6M16 18v5M10 27h12", "online": "M27 16a11 11 0 1 1-22 0 11 11 0 0 1 22 0zM5 16h22M16 5c-6 7-6 15 0 22M16 5c6 7 6 15 0 22", "games": "M8 4h16v24H8zM12 11h8M12 16h8M12 21h5", "ach": "M22.5 13a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zM12 18.5 10 28l6-3 6 3-2-9.5", "acct": "M21 11a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM6 27c1-6 5-8 10-8s9 2 10 8", "set": "M4 10h13M23 10h5M4 22h5M15 22h13M20 7v6M12 19v6", "tour": "M5 6h7v7H5zM5 19h7v7H5zM12 9.5h5v13h-5M17 16h10", "news": "M5 7h18v18a2 2 0 0 0 4 0V12h-4M9 12h10M9 17h10M9 22h6", "skins": "M5 5h9v9H5zM18 5h9v9h-9zM5 18h9v9H5zM18 18h9v9h-9z", "about": "M27 16a11 11 0 1 1-22 0 11 11 0 0 1 22 0zM16 15v7M16 10h.01", "more": "M8 16h.01M16 16h.01M24 16h.01", "bots": "M6 11h20v15H6zM16 11V6M12 18h.01M20 18h.01", "page": "M8 4h16v24H8zM12 11h8M12 16h8", "bolt": "M18 4 8 18h7l-1 10 10-14h-7z", "medal": "M22.5 13a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zM12 18.5 10 28l6-3 6 3-2-9.5", "star": "M16 5l3.3 6.9 7.5 1-5.5 5.2 1.4 7.500L16 22l-6.7 3.6 1.4-7.5-5.5-5.2 7.5-1z", "flame": "M16 4c1 5-7 8-7 15a7 7 0 0 0 14 0c0-3-1.5-5-3-7-.5 2-1.5 3-3 3.500C17.5 11 17.5 8 16 4z", "sun": "M21 16a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.500l2 2M22.5 22.500l2 2M7.5 24.500l2-2M22.5 9.500l2-2", "moon": "M25 19A10 10 0 0 1 13 7a10 10 0 1 0 12 12z", "device": "M4 6h24v16H4zM11 27h10"};
for (const k in LINE) ICON[k] = `<path d="${LINE[k]}" fill="none" stroke="currentColor" stroke-width="${k === 'more' || k === 'vx' ? 2.2 : 1.7}" stroke-linecap="round" stroke-linejoin="round"/>`;
ICON.var = ICON.vx; ICON.hub = ICON.play;
const iconFor = m => ICON[m] || null;
window.DUO = {icon:(m, cls) => ICON[m] ? svg(ICON[m], cls || 'nic') : '', MASCOT};

/* ---------- appearance ---------- */
const THEMES = [['dark', 'Dark', 'moon'], ['light', 'Light', 'sun'], ['auto', 'Match device', 'device']];
const darkMq = (() => { try { return matchMedia('(prefers-color-scheme: dark)'); } catch(e){ return null; } })();
let theme = 'dark';
function readTheme(){ const t = store.get('ch.theme', 'dark'); return THEMES.some(x => x[0] === t) ? t : 'dark'; }
const isDark = () => theme === 'dark' || (theme === 'auto' && !!(darkMq && darkMq.matches));
function applyTheme(){
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', isDark() ? '#0B0A0A' : '#F5F2ED'));
  document.querySelectorAll('[data-theme-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.themeSet === theme));
}
function setTheme(t){ theme = THEMES.some(x => x[0] === t) ? t : 'dark'; store.set('ch.theme', theme); applyTheme(); LX.emit('theme', {theme, dark:isDark()}); }
if (darkMq) try { darkMq.addEventListener('change', () => { if (theme === 'auto') applyTheme(); }); } catch(e){}
function themeUI(){
  const panel = $('set-panel'); if (!panel || $('duo-theme')) return;
  const d = document.createElement('div'); d.className = 'ctl'; d.id = 'duo-theme';
  d.innerHTML = `<span class="lbl2" id="duo-theme-h">Appearance</span><div class="seg theme-seg" role="group" aria-labelledby="duo-theme-h">${THEMES.map(([k, l, ic]) =>
    `<button type="button" data-theme-set="${k}" aria-pressed="${theme === k}">${svg(ICON[ic], 'ti')}${l}</button>`).join('')}</div>`;
  const hd = panel.querySelector('.hd'); if (hd) hd.after(d); else panel.prepend(d);
  d.addEventListener('click', e => { const b = e.target.closest('[data-theme-set]'); if (b) setTheme(b.dataset.themeSet); });
}

/* ---------- navigation icons: sidebar / rail, phone tab bar, More sheet ---------- */
function navIcon(m, b){
  const s = iconFor(m); if (s) return svg(s);
  const pg = LX.pages[m], own = pg && pg.nav && typeof pg.nav.icon === 'string' && /^\s*<svg[\s>]/i.test(pg.nav.icon);
  return own ? `<span class="nic nic-own">${pg.nav.icon.replace(/^\s*<svg/i, '<svg aria-hidden="true" focusable="false"')}</span>` : svg(ICON.page);
}
function decorate(){
  document.querySelectorAll('nav.tabs [data-mode]:not(.duo-n)').forEach(b => {
    const label = b.textContent.trim();
    b.classList.add('duo-n'); b.innerHTML = `${navIcon(b.dataset.mode, b)}<span class="nl">${esc(label)}</span>`;
    if (!b.title) b.title = label;
  });
  document.querySelectorAll('.appbar button:not(.duo-n), .appsheet .as-it:not(.duo-n)').forEach(b => {
    const ic = b.querySelector('svg.ic, svg'); const m = b.dataset.mode || (b.id === 'app-more-btn' ? 'more' : '');
    b.classList.add('duo-n');
    if (ic && m) ic.outerHTML = navIcon(m, b).replace('class="nic', 'class="ic nic');
  });
}
const navObs = new MutationObserver(() => { navObs.disconnect(); decorate(); watchNav(); });
function watchNav(){ document.querySelectorAll('nav.tabs, .appbar, #app-more-grid').forEach(n => navObs.observe(n, {childList:true})); }

/* ---------- stat chips: streak (ft/daily.js), badges, XP level ---------- */
const badgeCount = () => { try { const A = window.ACH, U = A.state().unlocked; return {on:A.defs.filter(d => U[d.id]).length, all:A.defs.length}; } catch(e){ return null; } };
function statbar(){
  const hdr = document.querySelector('header.top'); if (!hdr || $('statbar')) return;
  const sb = document.createElement('div'); sb.className = 'statbar'; sb.id = 'statbar'; sb.setAttribute('role', 'group'); sb.setAttribute('aria-label', 'Your progress');
  hdr.appendChild(sb);
  const st = $('xp-streak'); if (st) { st.classList.add('stat', 'st-streak'); sb.appendChild(st); }
  if (LX.pages.ach) {
    const bd = document.createElement('button'); bd.type = 'button'; bd.className = 'stat st-badges'; bd.id = 'duo-badges'; bd.dataset.go = 'ach';
    bd.innerHTML = `${svg(ICON.medal, 'si')}<b>0</b>`; sb.appendChild(bd);
  }
  const xp = $('xp');
  if (xp) {
    xp.insertAdjacentHTML('afterbegin', svg(ICON.bolt, 'xp-ic'));
    xp.insertAdjacentHTML('beforeend', '<button type="button" class="xp-go" id="duo-xp-go" data-go="home"></button>');
    sb.appendChild(xp);
  }
  renderStats();
}
function renderStats(){
  const bd = $('duo-badges'), n = badgeCount();
  if (bd) { bd.hidden = !n; if (n) { bd.querySelector('b').textContent = n.on; bd.setAttribute('aria-label', `Badges: ${n.on} of ${n.all} unlocked. Open Badges`); bd.title = `Badges: ${n.on} of ${n.all}`; } }
  const go = $('duo-xp-go');
  if (go) { const L = levelInfo(XP.total); go.setAttribute('aria-label', `Level ${L.lvl}, ${rankOf(L.lvl)}: ${L.into} of ${L.need} XP to the next level. Open Home`); }
}
let statQ = 0;
const statsSoon = () => { clearTimeout(statQ); statQ = setTimeout(() => { renderStats(); if (mode === 'home') renderHero(); }, 60); };

/* ---------- Home: greeting, XP line, tiles ---------- */
function greeting(){
  const h = new Date().getHours();
  const g = h < 5 ? 'Up late?' : h < 12 ? 'Good morning.' : h < 18 ? 'Good afternoon.' : h < 23 ? 'Good evening.' : 'Up late?';
  const a = window.ACCT && ACCT.me ? ACCT.me() : null;   // logged in (ft/accounts.js): greet by username
  return a && a.name ? g.replace(/([.?])$/, `, ${a.name}$1`) : g;
}
function renderHero(){
  const m = $('hero-m'); if (!m) return;
  const D = window.DAILY && DAILY.state ? (() => { try { return DAILY.state(); } catch(e){ return null; } })() : null;
  const s = D ? D.streak : 0, today = D && D.days ? D.days[D.date] : null, solved = today === 'clean' || today === 'helped';
  const pose = solved ? 'cheer' : 'wave';
  let p;
  if (s && solved) p = `<span class="hi">${s}-day streak!</span> Today's puzzle is solved. Fancy a game?`;
  else if (s) p = `<span class="hi">${s}-day streak!</span> Keep it going: solve today's daily puzzle.`;
  else if (D && D.best) p = `Your best streak is ${D.best} ${D.best === 1 ? 'day' : 'days'}. Solve today's daily puzzle to start a new one.`;
  else p = 'This is the Lucena position, one square away from a new queen. It gave this site its name.';
  $('hero-p').innerHTML = `<span class="hi">${esc(greeting())}</span> ${p}`;
  const L = levelInfo(XP.total), x = $('hero-xp');
  x.hidden = false;
  x.innerHTML = `<b>Level ${L.lvl}</b><span class="bar" role="progressbar" aria-label="Progress to level ${L.lvl + 1}" aria-valuemin="0" aria-valuemax="${L.need}" aria-valuenow="${L.into}"><i style="width:${Math.round(L.into / L.need * 100)}%"></i></span><span>${L.into} / ${L.need} XP</span>`;
  const dl = document.querySelector('.hero-cta [data-dl]');
  if (dl) { dl.textContent = solved ? 'Daily puzzle ✓' : 'Daily puzzle'; dl.setAttribute('aria-label', solved ? "Daily puzzle, solved today" : "Today's daily puzzle"); }
}
const TILE = {play:'play', bots:'bots', online:'online', puz:'puz', open:'open', vx:'vx', ana:'ana', games:'games', rev:'rev', rank:'rank'};
const TILE_SUB = {games:'Your games'};
function tiles(){
  document.querySelectorAll('#home .quick > button').forEach(b => {
    if (!b.classList.contains('qtile')) {
      const go = b.dataset.go, t = TILE_SUB[go], label = b.textContent.trim();
      b.classList.add('qtile'); b.dataset.t = go;
      b.innerHTML = `<b>${esc(t || label)}</b>`;
    }
    if (!b.querySelector('.qi')) { const k = TILE[b.dataset.t] || 'page'; b.insertAdjacentHTML('afterbegin', `<span class="qi">${svg(ICON[k] || ICON.page, 'qic')}</span>`); }
    if (b.dataset.go === 'online' && !LX.pages.online) b.hidden = true;
  });
}
document.addEventListener('click', e => {
  if (!e.target.closest('[data-duo="bots"]')) return;
  setTimeout(() => {
    if (mode !== 'play' || !$('opp-pick') || !$('opp-pick').hidden) return;
    const c = $('opp-change'); if (c) c.click();
    try { $('opp').scrollIntoView({block:'start', behavior:'smooth'}); } catch(err){}
  }, 0);
});

/* after picking an opponent from the (long) list, bring the board back into view so the first move is in reach */
document.addEventListener('click', e => {
  if (!e.target.closest('#opp-grid [data-opp]')) return;
  setTimeout(() => {
    const bd = $('board'); if (!bd || mode !== 'play') return;
    const r = bd.getBoundingClientRect(); if (r.top >= 0 && r.bottom <= innerHeight) return;
    bd.scrollIntoView({block: r.height > innerHeight * .9 ? 'start' : 'center', behavior: 'instant'});
  }, 0);
});

/* ---------- toasts get an icon ---------- */
function toastIcon(t){
  if (t.querySelector('.t-ic') || t.classList.contains('ach-toast') || t.children.length) return;
  const x = t.textContent;
  const k = /^\+\d+ XP/.test(x) ? 'bolt' : /^Level \d+!/.test(x) ? 'cheer' : /[Ss]treak/.test(x) ? 'flame' : /badge/i.test(x) ? 'medal' : 'star';
  t.insertAdjacentHTML('afterbegin', k === 'cheer' ? MASCOT('cheer', 38).replace('class="mascot', 'class="t-ic mascot') : svg(ICON[k], 't-ic'));
}

/* ---------- range sliders: the green fill follows the value ---------- */
function fill(r){ const min = +r.min || 0, max = +r.max || 100, v = +r.value; r.style.setProperty('--fill', ((v - min) / ((max - min) || 1) * 100).toFixed(1) + '%'); }
const fillAll = () => document.querySelectorAll('input[type=range]').forEach(fill);
document.addEventListener('input', e => { if (e.target.matches && e.target.matches('input[type=range]')) fill(e.target); });

/* ---------- wiring ---------- */
theme = readTheme(); applyTheme();
decorate(); watchNav();
LX.on('mode', ({mode:m}) => { decorate(); fillAll(); statsSoon(); if (m === 'home') { tiles(); renderHero(); } if (m === 'set') applyTheme(); });
['xp', 'level', 'achievement', 'daily:solved', 'puzzle:done', 'game:end', 'acct'].forEach(ev => LX.on(ev, statsSoon));
LX.on('play:render', fillAll);
LX.boot(() => {
  theme = readTheme(); applyTheme(); themeUI();
  setTimeout(() => {   // after every feature file's boot: the streak chip, the badges and the More sheet exist by now
    statbar(); decorate(); watchNav(); tiles(); fillAll(); applyTheme();
    if (mode === 'home') renderHero();
    const box = $('toasts');
    if (box) { box.querySelectorAll('.toast').forEach(toastIcon); new MutationObserver(ms => ms.forEach(r => r.addedNodes.forEach(n => n.classList && n.classList.contains('toast') && toastIcon(n)))).observe(box, {childList:true}); }
  }, 0);
});
})();
