/* The athletes: anime characters drawn and animated for this site, so there are no photos of anyone.
   img/ath/v2-faces.webp has a row for each of ATH_IDS (index.html) with 8 faces: calm, half blink, blink, three talking mouths, smile, wow.
   img/ath/v2-<id>.webp has 32 frames of their move and the same 32 while talking, and is fetched only when that athlete is picked.
   Nothing repaints unless a face really changes: one blink a second at most, a mouth only while its line is being said. */
(() => {
const still = matchMedia('(prefers-reduced-motion: reduce)'), W = ms => new Promise(r => setTimeout(r, ms));
const face = (el, f) => el.style.setProperty('--f', f), seen = el => { const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
const shown = id => [...document.querySelectorAll(id ? `.ath[data-ath="${id}"]` : '.ath')].filter(seen);
let asked = false; const need = () => { if (asked) return; asked = true; const im = new Image(); im.onload = () => document.documentElement.classList.add('ath-ok'); im.src = 'img/ath/v2-faces.webp'; };
if (document.querySelector('.ath')) need();   // later ones ask through botAvatar

/* blinking, one of them at a time */
let busy = false;
setInterval(async () => {
  if (busy || document.hidden || still.matches) return;
  const L = shown().filter(e => !e.dataset.on); if (!L.length) return;
  busy = true; const e = L[Math.random() * L.length | 0];
  for (const f of [1, 2, 1, 0]) { if (!e.dataset.on) face(e, f); await W(65); }
  busy = false;
}, 950);
/* a smile for whoever you point at */
const hov = (ev, on) => { const c = ev.target.closest && ev.target.closest('.oppcard'), e = c && c.querySelector('.ath'); if (!e || c.contains(ev.relatedTarget)) return; if (on) e.dataset.on = 1; else delete e.dataset.on; face(e, on ? 6 : 0); };
document.addEventListener('pointerover', e => hov(e, 1)); document.addEventListener('pointerout', e => hov(e, 0));

/* a chat line: they react, say it, and are pleased with themselves when it went well */
const SHOCK = /^(user_(big_capture|check|promote)|loss)$/, GLAD = /^(bot_(capture|big_capture|promote|ahead)|win|greet)$/, MOUTH = [3, 4, 5, 3, 0, 4, 3, 5, 0, 3];
let run = 0;
async function react(id, text, cat){
  const me = ++run, here = () => { const c = document.querySelectorAll('#chat-log .cmsg .ath'), last = c[c.length - 1]; return shown(id).filter(e => !e.closest('#chat-log') || e === last); };
  const set = f => here().forEach(e => { e.dataset.on = 1; face(e, f); });
  if (!still.matches) {
    if (SHOCK.test(cat)) { set(7); await W(520); }
    for (let i = 0, n = Math.min(24, Math.ceil(text.length / 3.2)); i < n && me === run && !document.hidden; i++) { set(MOUTH[i % MOUTH.length]); await W(105); }
  }
  if (me === run && GLAD.test(cat)) { set(6); await W(1900); }
  if (me === run) document.querySelectorAll('.ath[data-on]').forEach(e => { delete e.dataset.on; face(e, 0); });
}
LX.on('chat:say', d => { if (d && ATH_IDS.includes(d.id)) react(d.id, d.text, d.cat || ''); });

/* the whole figure, in the opponent picker */
let timer = 0;
function hero(box, id){
  clearInterval(timer); const fg = box && box.querySelector('.fg'); if (!fg) return;
  const im = new Image(); im.src = `img/ath/v2-${id}.webp`;
  im.decode().then(() => {
    if (!fg.isConnected) return;
    fg.style.backgroundImage = `url(img/ath/v2-${id}.webp)`; box.classList.add('on');
    let k = 0; const step = () => {
      if (!fg.isConnected) return clearInterval(timer);
      if (document.hidden || !seen(fg)) return;
      const f = k++ % 32 + (box.classList.contains('talk') ? 32 : 0); fg.style.backgroundPosition = `${f % 8 / 7 * 100}% ${(f >> 3) / 7 * 100}%`;
    };
    step(); if (!still.matches) { clearInterval(timer); timer = setInterval(step, 70); }
  }).catch(() => {});   // the face stays when the big picture can't be loaded
}
window.ATHLETES = {hero, react, need};
})();
