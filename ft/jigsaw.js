/* ================= the daily puzzle as a jigsaw =================
   Point at the daily puzzle card on Home and its little board comes apart into jigsaw pieces and puts itself back together; the
   piece under the pointer then lifts a little. The Daily puzzle button in the opening is filled by wooden pieces that fly in and lock,
   and leave when the pointer does. Keyboard focus does the same. On touch screens, where nothing hovers, the board plays once
   when it scrolls into view and the button once after the opening. Nothing moves with reduced motion. window.JIGSAW for tests. */
(() => {
const NS = 'http://www.w3.org/2000/svg';
const mm = q => { try { return matchMedia(q).matches; } catch(e){ return false; } };
const still = () => mm('(prefers-reduced-motion: reduce)'), touch = () => mm('(hover: none)');
/* one side of a piece from (x,y) along (dx,dy): straight, or with a tab pushed to its left (k 1) or right (k -1) by h */
function side(x, y, dx, dy, k, h){
  const p = (t, o) => `${(x + dx * t + (dy ? Math.sign(dy) : 0) * o * k * h).toFixed(3)} ${(y + dy * t - (dx ? Math.sign(dx) : 0) * o * k * h).toFixed(3)}`;
  return k ? `L${p(.37, 0)}C${p(.43, 0)} ${p(.43, .2)} ${p(.39, .42)}C${p(.31, 1.1)} ${p(.69, 1.1)} ${p(.61, .42)}C${p(.57, .2)} ${p(.57, 0)} ${p(.63, 0)}L${p(1, 0)}` : `L${p(1, 0)}`;
}
/* a grid of interlocking pieces: [{d, x, y, w, h, c, r}] */
function cut(W, H, cols, rows){
  const w = W / cols, h = H / rows, t = Math.min(w, h) * .23, out = [], V = (c, r) => (c * 7 + r * 5 + c * r) % 3 ? 1 : -1, Z = (c, r) => (c * 5 + r * 3 + 1) % 2 ? 1 : -1;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = c * w, y = r * h;
    out.push({c, r, x, y, w, h, d:`M${x.toFixed(3)} ${y.toFixed(3)}` + side(x, y, w, 0, r ? Z(c, r) : 0, t) + side(x + w, y, 0, h, c < cols - 1 ? V(c + 1, r) : 0, t)
      + side(x + w, y + h, -w, 0, r < rows - 1 ? -Z(c, r + 1) : 0, t) + side(x, y + h, 0, -h, c ? -V(c, r) : 0, t) + 'Z'});
  }
  return out;
}
const rnd = (a, b) => a + Math.random() * (b - a), mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const move = (x, y, r, s = 1) => `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${r.toFixed(1)}deg) scale(${s})`;
const LOCK = 'cubic-bezier(.3,.05,.2,1)';
let uid = 0;

/* ---------- the board on the card ---------- */
const N = 4;
let J = null;   // the board being played with: {box, svg, P, playing, away}
function take(card){
  const box = card && card.querySelector('.dl-board'), base = box && box.querySelector('svg:not(.jg)'); if (!box || !base) return null;
  if (J && J.box === box) return J;
  drop();
  const id = 'jg' + ++uid, S = cut(8, 8, N, N), svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 8 8'); svg.setAttribute('class', 'jg'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  svg.innerHTML = `<defs><g id="${id}">${base.innerHTML}</g>${S.map((p, i) => `<clipPath id="${id}c${i}"><path d="${p.d}"/></clipPath>`).join('')}</defs><rect class="jg-tray" width="8" height="8" rx=".55"/>`
    + S.map((p, i) => `<g class="jg-p"><path class="jg-s" d="${p.d}"/><g clip-path="url(#${id}c${i})"><use href="#${id}"/></g><path class="jg-e" d="${p.d}"/></g>`).join('');
  box.appendChild(svg); box.classList.add('jig');
  J = {box, svg, S, P:[...svg.querySelectorAll('.jg-p')], playing:false, away:false, lift:-1, card};
  return J;
}
function drop(){ if (!J) return; const j = J; J = null; j.svg.remove(); j.box.classList.remove('jig', 'jig-on'); }
function leaveBoard(){
  const j = J; if (!j) return; j.away = true; lift(-1); if (j.playing) return;      // it is always put back together first
  j.box.classList.remove('jig-on'); setTimeout(() => { if (J === j && j.away && !j.playing) drop(); }, 260);
}
function lift(i){ if (!J || J.lift === i) return; if (J.P[J.lift]) J.P[J.lift].classList.remove('up'); J.lift = i; if (J.P[i]) { J.P[i].classList.add('up'); J.svg.appendChild(J.P[i]); } }
function playBoard(card){
  const j = take(card); if (!j) return; j.away = false; if (j.playing || j.box.classList.contains('jig-on')) return;
  if (still()) { j.box.classList.add('jig-on'); return; }
  j.playing = true; const order = mix(j.P.map((_, i) => i)), OUT = 340, HOLD = 170, STEP = 42, IN = 400;
  const all = j.P.map((el, i) => {
    const p = j.S[i], cx = p.x + p.w / 2 - 4, cy = p.y + p.h / 2 - 4, k = order.indexOf(i), away = move(cx * rnd(.18, .34) + rnd(-.3, .3), cy * rnd(.2, .38) + rnd(-.3, .3), rnd(-34, 34)), T = OUT + HOLD + k * STEP + IN;
    el.animate([{transform:move(0, 0, 0), easing:'cubic-bezier(.15,.7,.3,1)'}, {transform:away, offset:OUT / T}, {transform:away, offset:(OUT + HOLD + k * STEP) / T, easing:LOCK}, {transform:move(0, 0, 0, 1.05), offset:1 - 90 / T}, {transform:move(0, 0, 0)}], {duration:T});
    el.querySelector('.jg-e').animate([{strokeOpacity:.55, offset:0}, {strokeOpacity:.55, offset:1 - 120 / T}, {strokeOpacity:1, stroke:'#FFF1D6', offset:1 - 60 / T}, {strokeOpacity:.55}], {duration:T + 160});
    return T;
  });
  setTimeout(() => { if (J !== j) return; j.playing = false; j.box.classList.add('jig-on'); if (j.away) leaveBoard(); }, Math.max(...all) + 30);
}

/* ---------- the button in the opening ---------- */
const WOOD = ['#6B4529', '#5A3A23', '#74502F', '#63402A'];
function fill(b){
  if (b._jg) return b._jg; const W = b.clientWidth, H = b.clientHeight; if (!W || !H) return null;
  const S = cut(W, H, Math.max(3, Math.round(W / 38)), Math.max(1, Math.round(H / 38))), el = document.createElement('span'); el.className = 'jb'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" focusable="false">${S.map((p, i) => `<path class="jb-p" d="${p.d}" fill="${WOOD[(p.c + p.r * 2 + (i % 3 ? 0 : 1)) % 4]}"/>`).join('')}</svg>`;
  b.prepend(el); return b._jg = {el, S, W, H, P:[...el.querySelectorAll('.jb-p')], on:false};
}
function fillIn(b){
  const j = fill(b); if (!j || j.on) return; j.on = true; clearTimeout(j.t); b.classList.add('jb-on');
  const order = mix(j.P.map((_, i) => i));
  j.P.forEach((el, i) => { const p = j.S[i], up = p.y + p.h / 2 < j.H / 2 ? -1 : j.S.length > 6 && p.h < j.H ? 1 : i % 2 ? 1 : -1;
    el.getAnimations().forEach(a => a.cancel());
    if (still()) return;
    el.animate([{transform:move((p.x + p.w / 2 - j.W / 2) * .35 + rnd(-16, 16), up * rnd(34, 62), rnd(-95, 95), .9), opacity:0}, {opacity:1, offset:.35}, {transform:move(0, 0, 0, 1), opacity:1}], {duration:430, delay:order.indexOf(i) * 26, easing:LOCK, fill:'backwards'}); });
}
function fillOut(b){
  const j = b._jg; if (!j || !j.on) return; j.on = false; b.classList.remove('jb-on');
  const end = () => { if (!j.on) { j.el.remove(); b._jg = null; } };
  if (still()) return end();
  j.P.forEach((el, i) => { const p = j.S[i]; el.animate([{opacity:getComputedStyle(el).opacity, transform:getComputedStyle(el).transform}, {transform:move((p.x + p.w / 2 - j.W / 2) * .18 + rnd(-10, 10), rnd(26, 54), rnd(-60, 60), .9), opacity:0}], {duration:300, delay:rnd(0, 90), easing:'cubic-bezier(.5,0,.9,.5)', fill:'both'}); });
  j.t = setTimeout(end, 420);
}

/* ---------- when ---------- */
const CARD = '#daily .dl-card', BTN = '.hero-cta [data-dl="open"]';
const at = (e, q) => e.target && e.target.closest ? e.target.closest(q) : null, into = (e, el) => e.relatedTarget && el.contains(e.relatedTarget);
document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; let x = at(e, CARD); if (x && !into(e, x)) playBoard(x); x = at(e, BTN); if (x && !into(e, x)) fillIn(x); });
document.addEventListener('pointerout', e => { if (e.pointerType === 'touch') return; let x = at(e, CARD); if (x && !into(e, x)) leaveBoard(); x = at(e, BTN); if (x && !into(e, x) && document.activeElement !== x) fillOut(x); });
document.addEventListener('pointermove', e => {
  if (!J || J.playing || J.away || e.pointerType === 'touch' || still()) return; const r = J.box.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N);
  lift(x >= 0 && y >= 0 && x < N && y < N ? y * N + x : -1);
}, {passive:true});
const seen = el => { try { return el.matches(':focus-visible'); } catch(e){ return false; } };
document.addEventListener('focusin', e => { if (!e.target.closest || !seen(e.target)) return; let x = at(e, CARD); if (x) playBoard(x); x = at(e, BTN); if (x) fillIn(x); });
document.addEventListener('focusout', e => { let x = at(e, CARD); if (x && !into(e, x) && !x.matches(':hover')) leaveBoard(); x = at(e, BTN); if (x && !x.matches(':hover')) fillOut(x); });
LX.on('mode', d => { if (d.mode !== 'home') { drop(); document.querySelectorAll(BTN).forEach(fillOut); } });
if (touch() && !still() && window.IntersectionObserver) {
  const card = document.getElementById('daily'), b = document.querySelector(BTN), open = () => !document.getElementById('ld') && !document.querySelector('dialog[open]') && !document.hidden && (!window.LD_END || performance.now() - LD_END > 1700);
  let did = false, hid = false;
  if (card) new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; if (!on) { did = false; return; } if (did || !open()) return; did = true; const c = card.querySelector('.dl-card'); playBoard(c); leaveBoard(); }, {threshold:.75}).observe(card);
  if (b) { const go = (n = 0) => { if (hid || n > 240) return; if (!open() || typeof mode !== 'string' || mode !== 'home' || scrollY > innerHeight * .4) return void setTimeout(go, 250, n + 1); hid = true; fillIn(b); setTimeout(() => fillOut(b), 1900); }; go(); }
}
document.head.insertAdjacentHTML('beforeend', `<style id="ft-jigsaw-css">
.dl-board.jig{position:relative;overflow:visible;z-index:2;box-shadow:none}
.dl-board.jig>svg:not(.jg){visibility:hidden}
.jg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.jg-tray{fill:#1A1410;stroke:var(--line);stroke-width:.12}
.jg-p{transform-box:fill-box;transform-origin:center;transition:transform .16s ease-out}
.jg-s{fill:rgba(0,0,0,.45);transform:translate(.07px,.13px)}
.jg-e{fill:none;stroke:#1B110A;stroke-width:.075;stroke-opacity:.55;transition:stroke-opacity .2s}
.jg-p.up{transform:translate(0,-.16px) scale(1.09)}.jg-p.up .jg-e{stroke:#FFF1D6;stroke-opacity:.9}
.hero-cta [data-dl="open"]{position:relative;isolation:isolate}
.jb{position:absolute;inset:0;z-index:-1;pointer-events:none}.jb svg{display:block;overflow:visible}
.jb-p{stroke:#2A1A0F;stroke-width:1.2;transform-box:fill-box;transform-origin:center}
.hero-cta .btn.jb-on,.hero-cta .btn.jb-on:hover:not(:disabled){--bt:#FBF1DF;--bb:#8A6443}
@media (prefers-reduced-motion:reduce){.jg-p{transition:none}}
</style>`);
window.JIGSAW = {cut, playBoard, leaveBoard, fillIn, fillOut, get board(){ return J; }};
})();
