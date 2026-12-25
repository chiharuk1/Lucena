/* ================= cinema: Home as a film =================
   One sticky canvas behind five scenes. Scene 1 is a camera orbit and scene 3 a king toppling under gravity, both rendered
   in Blender from modelled pieces (film/hero-NN.jpg, film/fall-NN.jpg) and driven by the scroll with damping; the others are stills
   with a slow push in. window.CINE.fall(canvas) plays the falling king once (ft/duo2.js uses it on the win card). */
(() => {
const RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)'); } catch(e){ return {matches:false}; } })(), reduced = () => RM.matches;
const N = window.CINE_N, film = document.querySelector('.film'), cv = document.getElementById('film-cv');
if (!film || !cv) return;
const ctx = cv.getContext('2d'), cache = {};
const pad = n => String(n).padStart(2, '0');
function img(src){ let i = cache[src]; if (!i) { i = cache[src] = new Image(); i.decoding = 'async'; i.onload = () => { const go = () => { i.ok = true; kick(); }; i.decode ? i.decode().then(go, go) : go(); }; i.src = src; } return i; }
const seq = (name, k) => TH && TH.seq && TH.seq(name, k, img) || img(`film/${name}-${pad(k)}.jpg`);
/* fx: where the subject sits across the picture, for narrow screens */
const BASE = [
  {el:'sc-hero', word:'Lucena', by:.585, seq:'hero', n:N.hero, a:'film/hero-a.jpg', b:'film/hero-b.jpg', fx:.72},
  {el:'sc-play', word:'Play', by:.52, m:'play', still:'film/play.jpg', fx:.5},
  {el:'sc-puz', word:'Solve', by:.50, seq:'fall', n:N.fall, a:'film/fall-a.jpg', b:'film/fall-b.jpg', fx:.8},
  {el:'sc-duel', word:'Duel', by:.60, gap:[2, .555, .685], m:'duel', still:'film/duel.jpg', fx:.7},
  {el:'sc-learn', word:'Learn', by:.60, m:'pawn', still:'film/pawn.jpg', fx:.8}
], SC = BASE.map(s => ({...s, el:document.getElementById(s.el)}));
/* a season (film/xmas.js, film/ny.js) may dress the film in other pictures and decorate the words for a while; dress(null) takes it all off again */
let TH = window.XMAS && XMAS.on ? XMAS : window.NY && NY.on ? NY : null;
const wear = () => SC.forEach((s, k) => { const el = s.el; for (const q in s) delete s[q]; Object.assign(s, TH ? TH.scenes[k] : BASE[k], {el}); }); if (TH) wear();
function dress(t){ TH = t; wear(); POP.t = {}; POP.bits = []; POP.art = null; LET = []; loaded = false; if (seen) load(); size(); kick(); }
const clamp = v => Math.max(0, Math.min(1, v));
let W = 0, H = 0, cur = -1, raf = 0, seen = false, onFilm = null;
/* on a computer that cannot keep up, the picture is drawn with fewer points (its own files are 960 wide, so little is lost),
   and everything that moves goes by the clock, not by the number of frames: it takes as long on a slow machine as on a fast one */
let Q = (() => { try { return Math.max(.5, Math.min(1, +sessionStorage.getItem('film.q') || 1)); } catch(e){ return 1; } })(), slow = 0, seenAt = 0, dt = 16.7, run = false, still = true, rest = 0;
const ease = a => 1 - Math.pow(1 - a, dt / 16.7);
function pace(now){
  const gap = now - seenAt; seenAt = now; dt = run && gap > 0 ? Math.min(gap, 200) : 16.7; if (!run || gap <= 0) return;   // run: this picture was asked for by the one before it
  slow = slow * .9 + (gap > 24 ? .1 : 0) + (gap > 48 ? .06 : 0); if (slow > .6 && Q > .5) { Q = Math.max(.5, Q * .75); slow = 0; size(); try { sessionStorage.setItem('film.q', Q); } catch(e){} }
}
function size(){
  const d = Math.min(1.5, devicePixelRatio || 1, Math.sqrt(3.2e6 / Math.max(1, cv.clientWidth * cv.clientHeight))) * (still ? 1 : Q), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d);
  if (w && (w !== W || h !== H)) { W = cv.width = w; H = cv.height = h; return true; }
}
/* ---------- the mouse (computers only): the camera leans and orbits with it, a warm light follows it over the pieces, and the
   letters nearest to it rise. x, y run from -1 to 1; k says how much of the effect is on, and grows once the opening is over ---------- */
const M = {on:false, tx:0, ty:0, x:0, y:0, k:0, l:0, px:0, py:0};
const FINE = (() => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch(e){ return false; } })() && !reduced();
function lean(){
  const ready = M.on && intro && performance.now() - intro > 900, a = ease(.075); M.x += (M.tx - M.x) * a; M.y += (M.ty - M.y) * a; M.k += ((ready ? 1 : 0) - M.k) * ease(.045); M.l += ((ready && M.in ? 1 : 0) - M.l) * ease(.06);
  return Math.abs(M.tx - M.x) + Math.abs(M.ty - M.y) > .002 || Math.abs((ready ? 1 : 0) - M.k) > .003 || Math.abs((ready && M.in ? 1 : 0) - M.l) > .003 || (M.on && !ready);
}
if (FINE) {
  addEventListener('pointermove', e => { if (!seen || e.pointerType === 'touch') return; M.on = M.in = true; M.px = e.clientX; M.py = e.clientY; M.tx = e.clientX / innerWidth * 2 - 1; M.ty = e.clientY / innerHeight * 2 - 1; kick(); }, {passive:true});
  document.documentElement.addEventListener('pointerleave', () => { M.in = false; M.tx = M.ty = 0; kick(); });
}
function rect(i, zoom, fx, still){
  const tall = H > W * 1.05, bh = tall ? H * .6 : H, s = Math.max(W / i.naturalWidth, bh / i.naturalHeight) * zoom, w = i.naturalWidth * s, h = i.naturalHeight * s;
  const o = [Math.min(0, Math.max(W - w, (tall ? W * .5 : W * fx) - w * fx)), (tall ? H * .15 : 0) + (bh - h) * .5, w, h];
  if (!still && M.k > .001 && !tall) { const z = .04 * M.k, qx = -M.x * M.k * W * .016, qy = -M.y * M.k * H * .016; o[0] += -W * .5 * z + o[0] * z + qx; o[1] += -H * .5 * z + o[1] * z + qy; o[2] *= 1 + z; o[3] *= 1 + z; }
  return o;   // upright screens: lower and smaller, with room above for the word
}
function put(i, alpha, zoom, fx, c){
  if (!i || !i.ok || alpha <= 0) return false; const x = c || ctx;
  x.globalAlpha = alpha; i.at ? x.drawImage(i.src, ...i.at, ...rect(i, zoom, fx)) : x.drawImage(i, ...rect(i, zoom, fx)); x.globalAlpha = 1; return true;
}
/* ---------- the words: one per scene, in the lettering of the logo, standing behind the table. Every picture has a mask of
   its board and pieces (film/m-*.webp, rendered with the same camera); the word is drawn on its own layer, the mask is cut
   out of it, and the rest is laid over the picture. Letters come up from behind the table one after another ---------- */
const tc = document.createElement('canvas'), tx = tc.getContext('2d'), FACE = '700 100px UnifrakturCook';
const mask = (n, k) => TH && k != null && TH.mask ? TH.mask(n, k, img) : img(`film/m-${n}${k == null ? '' : '-' + pad(k)}.webp`);
let font = false, intro = 0, lead = false;
const side = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--side')) || 0;
let SX = 0;
/* where a word stands: size, left edge, baseline, and the offset of each letter */
function setting(s, pic){
  const d = W / Math.max(1, cv.clientWidth), tall = H > W * 1.05, x0 = SX * d + W * (tall ? .05 : .03), A = W - x0 - W * (tall ? .05 : .03); tx.font = FACE;
  const m = tx.measureText(s.word), w100 = m.width, fs0 = Math.min(A / w100 * 100, (tall ? H * .3 : H * .52));
  let fs = fs0; const off = () => [...s.word].map((_, i) => tx.measureText(s.word.slice(0, i)).width * fs / 100);
  const R = rect(pic, 1, s.fx, true), y = tall ? H * .3 : R[1] + R[3] * s.by;
  /* a piece may stand inside the word: the letters before it end at its left side, the rest start at its right */
  if (!tall && s.gap) { const [n, a, b] = s.gap, L = R[0] + R[2] * a, Q = R[0] + R[2] * b, wl = tx.measureText(s.word.slice(0, n)).width, wr = tx.measureText(s.word.slice(n)).width; fs = Math.min(fs0, (L - x0) / wl * 100, wr ? (W * 1.02 - Q) / wr * 100 : 1e9); if (TH && fs < fs0 * .6) fs = fs0; else { const o = off(), x = L - wl * fs / 100; return {fs, x, y, off:o.map((v, i) => i < n ? v : v - o[n] + Q - x)}; } }   // no room beside the piece on this screen: the word runs on behind it
  return {fs, x:x0 + (A - w100 * fs / 100) / 2, y, off:off()};
}
const eo = t => 1 - Math.pow(1 - t, 4);
function word(k, show, t, pic, mk, zoom){
  const s = SC[k]; if (!font || show <= 0 || !pic || !pic.ok) return; const g = setting(s, pic), n = s.word.length;
  const Y0 = Math.max(0, Math.floor(g.y - g.fs * (TH ? 1.35 : 1.15))), Y1 = Math.min(H, Math.ceil(g.y + g.fs * .27)), bh = Y1 - Y0; if (bh <= 0) return;
  if (tc.width !== W || tc.height !== H) { tc.width = W; tc.height = H; }
  tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, Y0, W, bh); tx.font = FACE.replace('100px', g.fs.toFixed(1) + 'px'); tx.textBaseline = 'alphabetic';
  const c = tx.createLinearGradient(0, g.y - g.fs * .78, 0, g.y + g.fs * .1); c.addColorStop(0, '#E2C8A2'); c.addColorStop(.55, '#B98654'); c.addColorStop(1, '#6A4022'); tx.fillStyle = c;
  tx.save(); tx.beginPath(); tx.rect(0, Y0, W, bh); tx.clip();
  const dx = reduced() ? 0 : (.5 - t) * W * .035, d = W / Math.max(1, cv.clientWidth), wx = -M.x * M.k * W * .005, wy = -M.y * M.k * H * .005, now = performance.now(); LET = [];
  for (let i = 0; i < n; i++) {
    const p = k === 0 && i === 0 && lead ? 1 : eo(clamp(show * 1.7 - i * .7 / n)); if (p <= 0) continue; tx.globalAlpha = Math.min(1, p * 1.6);
    const w = i + 1 < n ? g.off[i + 1] - g.off[i] : tx.measureText(s.word[i]).width; let up = 0; const cx0 = g.x + g.off[i] + w / 2;
    if (M.l > .001) { const u = (M.px * d - cx0) / (g.fs * .42), v = (M.py * d - (g.y - g.fs * .3)) / (g.fs * .9); up = M.l * Math.exp(-u * u - v * v) * g.fs * .085; }
    const x = g.x + g.off[i] + (k ? dx : 0) + wx, y = g.y + (1 - p) * g.fs * .8 - up + wy; if (p > .9) LET.push({k, i, x:x / d, y:(y - g.fs * .74) / d, w:Math.min(w, g.fs * .8) / d, h:g.fs * .82 / d, fs:g.fs / d});
    const pp = POP.t[k + ':' + i]; let e = pp ? (now - pp) / 620 : 1;
    if (e < 1) { const z = 1 + .34 * Math.exp(-4.6 * e) * Math.sin(e * 15 + .5), r = .16 * Math.exp(-4 * e) * Math.sin(e * 17) * (i % 2 ? 1 : -1), mx = x + w / 2, my = y - g.fs * .3; tx.save(); tx.translate(mx, my); tx.rotate(r); tx.scale(z, z); TH ? TH.letter(tx, s.word[i], g.fs, -w / 2, g.fs * .3, k, i, d) : tx.fillText(s.word[i], -w / 2, g.fs * .3); tx.restore(); }
    else TH ? TH.letter(tx, s.word[i], g.fs, x, y, k, i, d) : tx.fillText(s.word[i], x, y);
  }
  if (TH) { tx.globalAlpha = 1; TH.over(tx, {word:s.word, k, fs:g.fs, y:g.y + wy, xs:g.off.map(o => g.x + o + (k ? dx : 0) + wx), show, d, W, H, M, lead, clear:mk && mk.ok ? (c, w, h) => { c.save(); c.scale(w / W, h / H); put(mk, 1, zoom, s.fx, c); c.restore(); } : null}); }
  if (mk && mk.ok) { tx.globalAlpha = 1; tx.globalCompositeOperation = 'destination-out'; put(mk, 1, zoom, s.fx, tx); }
  tx.restore(); tx.globalAlpha = 1; tx.globalCompositeOperation = 'source-over';
  ctx.drawImage(tc, 0, Y0, W, bh, 0, Y0, W, bh);
}
/* ---------- press a letter: it springs, chess pieces fly out of it, and it sounds. Every letter has its own note.
   POP.make(n) returns the things that fly out and POP.sound(i) plays; ft/xmas.js puts presents and a jingle in their place ---------- */
let LET = [];
const POP = {t:{}, bits:[], art:null,
  pics(list){ return list.map(s => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(s.replace(/<svg /, `<svg ${/xmlns=/.test(s) ? '' : 'xmlns="http://www.w3.org/2000/svg" '}width="90" height="90" `)); return i; }); },
  make(){ return this.art || (this.art = typeof svgFor === 'function' ? this.pics([...'pnbrqk'].map(p => svgFor('classic', 'w', p))) : []); },
  sound(i){ const a = window.SND && SND.pack() !== 'off' && SND.vol() > 0 && SND.ctx(); if (!a) return; const c = a.c, t0 = c.currentTime + .005, f = [392, 440, 523.25, 587.33, 659.25, 783.99, 880][i % 7];
    const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * .5, t0); o.frequency.exponentialRampToValueAtTime(f * 1.9, t0 + .055); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.5, t0 + .006); g.gain.exponentialRampToValueAtTime(.0001, t0 + .11); o.connect(g); g.connect(a.out); o.start(t0); o.stop(t0 + .13);
    [[1, .28, .9], [2.76, .09, .4], [5.4, .04, .2]].forEach(([m, v, l]) => { const q = c.createOscillator(), h = c.createGain(); q.frequency.value = f * m; h.gain.setValueAtTime(.0001, t0 + .05); h.gain.exponentialRampToValueAtTime(v, t0 + .058); h.gain.exponentialRampToValueAtTime(.0001, t0 + .05 + l); q.connect(h); h.connect(a.out); q.start(t0 + .05); q.stop(t0 + .1 + l); }); }
};
function pop(l){
  POP.t[l.k + ':' + l.i] = performance.now(); POP.sound(l.i, l); if (reduced()) { POP.t = {}; return; }
  const A = POP.make(), n = POP.n || 11; for (let j = 0; j < n && A.length; j++) { const a = -Math.PI / 2 + (j / (n - 1) - .5) * 2.1 + (Math.random() - .5) * .3, v = l.fs * (1.5 + Math.random() * 1.5); POP.bits.push({im:A[(j * 5 + l.i) % A.length], x:l.x + l.w / 2 + Math.cos(a) * l.w * .2, y:l.y + l.h * .45, vx:Math.cos(a) * v, vy:Math.sin(a) * v, r:(Math.random() - .5), vr:(Math.random() - .5) * 9, s:l.fs * (.11 + Math.random() * .1) * (POP.big || 1), t:0, life:1.15 + Math.random() * .5}); }
  if (POP.bits.length > 90) POP.bits.splice(0, POP.bits.length - 90);
  kick();
}
function bits(){
  if (!POP.bits.length) return; const d = W / Math.max(1, cv.clientWidth), s = Math.min(.05, dt / 1000), G = cv.clientHeight * 2.1;
  POP.bits = POP.bits.filter(b => (b.t += s) < b.life);
  for (const b of POP.bits) { b.vy += G * s; b.vx *= Math.pow(.35, s); b.x += b.vx * s; b.y += b.vy * s; b.r += b.vr * s; if (!b.im.complete || !b.im.naturalWidth) continue;
    const z = b.s * Math.min(1, b.t * 14) * d; ctx.globalAlpha = Math.min(1, (b.life - b.t) * 3.2); ctx.setTransform(Math.cos(b.r), Math.sin(b.r), -Math.sin(b.r), Math.cos(b.r), b.x * d, b.y * d); ctx.drawImage(b.im, -z / 2, -z / 2, z, z); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
}
const letterAt = e => { if (!LET.length || e.target.closest('a,button,input,.btn')) return null; const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; return LET.find(l => x >= l.x && x <= l.x + l.w && y >= l.y && y <= l.y + l.h) || null; };
film.addEventListener('click', e => { const l = letterAt(e); if (l) pop(l); });
film.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') film.style.cursor = letterAt(e) ? 'pointer' : ''; }, {passive:true});
/* the box of the first letter on screen, for the loading screen to land on */
function firstLetter(){
  const s = SC[0], pic = img(s.a); if (!font || !pic.ok || !W) return null; const g = setting(s, pic), d = W / cv.clientWidth, m = tx.measureText('L'), f = g.fs / 100, b = cv.getBoundingClientRect();
  return {x:b.left + (g.x - m.actualBoundingBoxLeft * f) / d, y:b.top + (g.y - m.actualBoundingBoxAscent * f) / d, w:(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) * f / d, h:(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * f / d,
    t0:(g.fs * .78 - m.actualBoundingBoxAscent * f) / (g.fs * .88), t1:(g.fs * .78 + m.actualBoundingBoxDescent * f) / (g.fs * .88)};   // and which part of the word's shading it covers
}
try { document.fonts.load(FACE, 'LucenaPlySovDr').then(f => { font = f.length > 0; kick(); }, () => {}); } catch(e){}
/* position on the film: scene index + 0..1 through that scene */
function where(){
  const vh = innerHeight; let pos = 0;
  SC.forEach((s, k) => { const r = s.el.getBoundingClientRect(); if (r.top <= 0) pos = k + clamp(-r.top / r.height); });
  return pos;
}
/* show: how far the word is up, 0..1 */
function scene(k, t, alpha, show){
  const s = SC[k]; if (!s || alpha <= 0) return;
  if (s.still) { const z = 1 + .07 * t; put(img(s.still), alpha, z, s.fx); word(k, show, t, img(s.still), mask(s.m), z); return; }
  /* hold at both ends so the words can be read, move in between */
  let p = clamp((t - .06) / .46); if (k === 0) p = 1 - (1 - p) * (1 - p); if (k === 0 && M.k > .001) p = Math.max(p, p + (M.x + 1) / 2 * M.k * .40 * (1 - p) * (1 - p)); const f = p * (s.n - 1), i = Math.floor(f), m = f - i;
  if (reduced()) { put(img(k ? s.b : s.a), alpha, 1, s.fx); word(k, show, t, img(k ? s.b : s.a), mask(s.seq, k ? s.n - 1 : 0), 1); return; }
  let ok = false; for (let j = i; j >= 0 && !ok; j--) ok = put(seq(s.seq, j), alpha, 1, s.fx);
  if (m > .02 && i + 1 < s.n) put(seq(s.seq, i + 1), alpha * m, 1, s.fx);
  if (p < .02) put(img(s.a), alpha * (1 - p / .02), 1, s.fx);
  if (p > .98) put(img(s.b), alpha * (p - .98) / .02, 1, s.fx);
  if (!ok && p <= .02) put(img(s.a), alpha, 1, s.fx);
  let mk = null; for (let q = Math.round(f), n = 0; n < s.n && !(mk && mk.ok); n++) mk = mask(s.seq, Math.max(0, q - n));
  word(k, show, t, img(s.a), mk, 1);
}
let GL = null;
function glow(){
  if (GL) return GL; GL = document.createElement('canvas'); GL.width = GL.height = 256; const x = GL.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(128,114,98,.92)'); g.addColorStop(.45, 'rgba(118,100,82,.52)'); g.addColorStop(1, 'rgba(110,90,72,0)');   // at most about twice as bright: a full channel here would burn dark pixels out
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return GL;
}
function draw(now){
  raf = 0; pace(now || performance.now()); run = false; const over = seen && film.getBoundingClientRect().bottom > innerHeight * .55; if (over !== onFilm) document.documentElement.classList.toggle('on-film', onFilm = over);
   if (!seen || document.hidden || !film.offsetHeight) return;
  const moving = FINE && lean(), to = where(); if (cur < 0 || reduced() || Math.abs(to - cur) > 1.6) cur = to;
  cur += (to - cur) * ease(.13);
  const k = Math.min(SC.length - 1, Math.floor(cur)), t = cur - k;
  if (TH && TH.begin) TH.begin(); ctx.fillStyle = TH && TH.sky || '#050404'; ctx.fillRect(0, 0, W, H);
  /* the next picture dissolves in as the words change places */
  const vh = innerHeight / SC[k].el.offsetHeight, end = 1 - vh, last = k === SC.length - 1, inn = last ? 0 : clamp((t - end - vh * .2) / (vh * .55));
  const own = clamp(t / Math.max(.2, last ? 1 : end + vh * .4));
  const up = k ? 1 : reduced() ? 1 : intro ? clamp((performance.now() - intro) / 1500) : 0;
  scene(k, SC[k].seq ? own * .6 : own, 1, Math.min(up, 1 - clamp(inn * 1.6))); if (inn > 0) scene(k + 1, 0, inn * inn * (3 - 2 * inn), clamp((inn - .3) / .7));
  if (M.l > .004) {   // the light: brightens what is already lit, so black stays black
    const d = W / Math.max(1, cv.clientWidth), x = M.px * d, y = M.py * d, R = Math.max(W, H) * .30;
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(112,96,84,${(.34 * M.l).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'color-dodge'; ctx.globalAlpha = M.l; ctx.drawImage(glow(), x - R, y - R, R * 2, R * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  bits(); const tp = performance.now(); let busy = POP.bits.length > 0; for (const q in POP.t) if (tp - POP.t[q] < 640) busy = true; else delete POP.t[q];
  if (busy || moving || (!k && intro && up < 1) || Math.abs(to - cur) > .0004) { run = true; if (Q < 1) { clearTimeout(rest); rest = setTimeout(() => { still = true; if (size()) kick(); }, 260); if (still) { still = false; size(); } } kick(); }   // once it stands still it is drawn sharp again
}
function kick(){ if (!raf) raf = requestAnimationFrame(draw); }
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.closest('.sc').classList.add('in'); io.unobserve(e.target); } }), {threshold:.12});
SC.forEach(s => io.observe(s.el.querySelector('.cta')));
const nearby = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('near', e.isIntersecting)));   // what cannot be seen does not move
SC.forEach(s => nearby.observe(s.el));
let loaded = false;
function load(){ if (loaded) return; loaded = true; const S0 = SC[0], F = SC.find(s => s.seq === 'fall'); img(S0.a); mask(S0.seq, 0); if (reduced()) { SC.forEach(s => s.m ? mask(s.m) : mask(s.seq, s.n - 1)); return; }
  for (let i = 0; i < S0.n; i++) { seq(S0.seq, i); mask(S0.seq, i); }
  setTimeout(() => { SC.forEach(s => { if (s.still) img(s.still), mask(s.m); else img(s.b), img(s.a); }); if (F) for (let i = 0; i < N.fall; i++) { seq('fall', i); mask('fall', i); } }, 900); }
const vis = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (!seen) kick(); if (seen) { SX = side(); top0(); size(); load(); if (!intro && !document.getElementById('ld')) intro = performance.now(); kick(); } }, {rootMargin:'100px'});
/* the film starts at the very top of the window, under the header */
function top0(){ const h = document.querySelector('header.top'), w = document.querySelector('.wrap'); film.style.setProperty('--ftop', Math.round(film.parentNode.getBoundingClientRect().top - w.getBoundingClientRect().top) + 'px'); }
const ro = new ResizeObserver(() => { SX = side(); top0(); if (size()) kick(); }); ro.observe(cv);
vis.observe(film); addEventListener('scroll', () => { if (seen) kick(); }, {passive:true});
document.addEventListener('visibilitychange', kick);

/* ---------- the loading screen: the L of the logo stands there in dark stone. Something touches it at one point and it
   takes on the logo's cream from there, creeping outwards through the letter as the pictures arrive. At the end the dark field
   lifts away and, on Home, the L flies to its place as the first letter of the opening word. Every full page load, on every
   page; after the very first visit a tap, key or scroll skips the wait ---------- */
const ld = document.getElementById('ld');
/* the letter as a small lit relief. JS works out, for every point of it, which way the surface faces and how far it is from the
   touch when you have to travel through the letter; the shader does the rest. Returns null where WebGL is missing */
function relief(cvs, path){
  const VX = 36.94, VY = 29, VW = 45.16, VH = 61.73, PAD = 22, BW = VW + 2 * PAD, BH = VH + 2 * PAD, gl = cvs.getContext('webgl', {alpha:true, premultipliedAlpha:true, antialias:false}); if (!gl) return null;
  const P = new Path2D(path), raster = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', {willReadFrequently:true}); x.scale(w / BW, h / BH); x.translate(PAD - VX, PAD - VY); x.fillStyle = '#fff'; x.fill(P); return x; };
  const S = 3, w = Math.round(BW * S), h = Math.round(BH * S), n = w * h, A = raster(w, h).getImageData(0, 0, w, h).data, ins = new Uint8Array(n), D = new Float32Array(n);
  for (let i = 0; i < n; i++) ins[i] = A[i * 4 + 3] > 127 ? 1 : 0;
  /* distance to the outline, inside and outside */
  for (let i = 0; i < n; i++) { const x = i % w; D[i] = x && ins[i] !== ins[i - 1] || i >= w && ins[i] !== ins[i - w] ? .5 : 1e4; }
  const rel = (i, j, c) => { const v = D[j] + c; if (v < D[i]) D[i] = v; };
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; rel(i, i - 1, 1); rel(i, i - w, 1); rel(i, i - w - 1, 1.414); rel(i, i - w + 1, 1.414); }
  for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; rel(i, i + 1, 1); rel(i, i + w, 1); rel(i, i + w + 1, 1.414); rel(i, i + w - 1, 1.414); }
  /* a rounded edge and a face that swells a little, then softened */
  let H = new Float32Array(n), T = new Float32Array(n); const R = 9;
  for (let i = 0; i < n; i++) if (ins[i]) { const e = 1 - Math.min(1, D[i] / R); H[i] = Math.sqrt(Math.max(0, 1 - e * e)) * R * .8 + Math.min(D[i], 34) * .16; }
  for (let k = 0; k < 4; k++) { for (let i = 1; i < n - 1; i++) T[i] = (H[i - 1] + 2 * H[i] + H[i + 1]) / 4; for (let i = w; i < n - w; i++) H[i] = (T[i - w] + 2 * T[i] + T[i + w]) / 4; }
  /* the touch: the thickest place in the middle of the letter */
  let at = 0, best = -1; for (let y = Math.round((PAD + 14) * S); y < (PAD + 34) * S; y++) for (let x = Math.round(PAD * S); x < (PAD + VW) * S; x++) { const i = y * w + x; if (ins[i] && D[i] > best) { best = D[i]; at = i; } }
  /* how long the colour takes to get anywhere: quick in some places, slow in others, so the front has fingers */
  const NG = 16, seed = Array.from({length:NG * NG}, (_, i) => { const s = Math.sin(i * 127.1 + 31.7) * 43758.5; return s - Math.floor(s); });
  const vn = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, f = (p, q) => seed[(p & 15) + NG * (q & 15)], U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v); return (f(a, b) * (1 - U) + f(a + 1, b) * U) * (1 - V) + (f(a, b + 1) * (1 - U) + f(a + 1, b + 1) * U) * V; };
  const G = new Float32Array(n).fill(1e9), Q = Array.from({length:4000}, () => []); G[at] = 0; Q[0].push(at); let far = 1;
  const near = [[-1, 1], [1, 1], [-w, 1], [w, 1], [-w - 1, 1.414], [-w + 1, 1.414], [w - 1, 1.414], [w + 1, 1.414]];
  for (let q = 0; q < Q.length; q++) for (let k = 0; k < Q[q].length; k++) { const i = Q[q][k]; if (Math.floor(G[i]) < q) continue; const x = i % w, y = (i / w) | 0; if (x < 1 || y < 1 || x > w - 2 || y > h - 2) continue; if (ins[i] && G[i] > far) far = G[i];
    const c = (ins[i] ? 1 : 2.4) * (.55 + 1.1 * vn(x / 13, y / 13)); for (const [d, l] of near) { const g = G[i] + c * l; if (g < G[i + d] - .01) { G[i + d] = g; const b = Math.min(Q.length - 1, Math.floor(g)); Q[b].push(i + d); } } }
  const px = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const x = i % w, y = (i / w) | 0, dx = x && x < w - 1 ? (H[i - 1] - H[i + 1]) / 2 : 0, dy = y && y < h - 1 ? (H[i - w] - H[i + w]) / 2 : 0, l = Math.hypot(dx, dy, 1); px[i * 4] = 128 + 127 * dx / l; px[i * 4 + 1] = 128 + 127 * dy / l; px[i * 4 + 2] = Math.min(255, G[i] / far * 200); px[i * 4 + 3] = ins[i] ? 255 : Math.max(0, 254 - D[i] * 3.4); }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); }, pr = gl.createProgram();
  sh(gl.VERTEX_SHADER, 'attribute vec2 q;varying vec2 u;void main(){u=vec2(q.x*.5+.5,.5-q.y*.5);gl_Position=vec4(q,0.,1.);}');
  sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 u;uniform sampler2D N,M;uniform float p,t,g,f;uniform vec2 c,w;const vec2 B=vec2(${BW.toFixed(2)},${BH.toFixed(2)});
float h1(vec2 v){v=fract(v*vec2(.1031,.1030));v+=dot(v,v.yx+33.33);return fract((v.x+v.y)*v.x);}
float no(vec2 v){vec2 i=floor(v),k=fract(v);k=k*k*(3.-2.*k);return mix(mix(h1(i),h1(i+vec2(1,0)),k.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),k.x),k.y);}
float fb(vec2 v){return .5*no(v)+.27*no(v*2.1+7.)+.15*no(v*4.3+3.)+.08*no(v*8.7+1.);}
void main(){vec4 q=texture2D(N,u);vec2 v=u*B;float a=texture2D(M,u).a,geo=q.b*1.275,rough=fb(v*.55);
 float e=p*1.16-geo-(rough-.5)*.13-(fb(v*1.9+9.)-.5)*.035;                     // above 0: the colour has been here
 vec2 xy=(q.rg*255.-128.)/127.;vec3 n=normalize(vec3(xy,sqrt(max(.03,1.-dot(xy,xy)))));
 float gr=fb(v*2.6),pit=no(v*7.);vec3 ns=normalize(n+vec3(no(v*3.1)-.5,no(v*3.1+40.)-.5,0.)*.34);
 vec3 L=normalize(vec3(-.55,-.72,.62));float df=max(0.,dot(ns,L));
 vec3 st=vec3(.105,.090,.078)*(.55+.75*gr)*(.32+1.25*df)*(.86+.14*pit)+vec3(.10,.075,.055)*pow(1.-n.z,2.)*max(0.,-n.y+.15);
 float y=(v.y-${PAD}.)/${VH},k=mix(w.x,w.y,clamp(y,0.,1.));                             // on the way to its place it takes on the colours of the word there
 vec3 wd=k<.55?mix(vec3(.886,.784,.635),vec3(.725,.525,.329),k/.55):mix(vec3(.725,.525,.329),vec3(.416,.251,.133),(k-.55)/.45);
 vec3 go=mix(mix(vec3(.965,.937,.878),${TH && TH.foil ? 'vec3(.93,.74,.38)*(.62+.38*sin(v.x*.16+v.y*.11+fb(v*.3)*5.))+vec3(1.,.95,.80)*step(.80,h1(floor(v*2.6)))*(.35+.65*h1(floor(v*2.6)+floor(t*5.)))*.6' : 'vec3(.70,.045,.065)'},${TH ? TH.foil ? '1.' : 'smoothstep(-.09,.09,sin((v.x+v.y)*.46))' : '0.'}),wd,g);                                          // the logo's own cream, flat
 float m=smoothstep(0.,.012,e),hot=exp(-max(e,0.)*13.)*m,rim=exp(-abs(e)*62.),on=smoothstep(0.,.03,p);
 float ve=smoothstep(.055,0.,abs(fb(v*.85+5.)-.47))*exp(min(e,0.)*20.)*(1.-m);      // threads running ahead of the front
 float lit=exp(min(e,0.)*7.)*(1.-m);
 vec3 col=mix(st*(1.+lit*vec3(1.7,1.4,1.1)*on),go,m)+on*(vec3(.10,.09,.075)*hot+vec3(1.,.90,.74)*rim*.8*(1.-m*.6)+vec3(.95,.80,.62)*ve*.8);
 float out_=(1.-q.a)*74./3.,aw=exp(-out_*.21)*exp(-abs(e)*5.)*(1.-smoothstep(.98,1.2,p))*on;  // its light on the dark around it
 vec3 aura=vec3(.95,.76,.56)*aw*.30*(1.-a);
 float d=length(v-c),fl=f*exp(-d*.55)+f*.8*exp(-abs(v.x-c.x)*2.6-abs(v.y-c.y)*.16)+f*.8*exp(-abs(v.y-c.y)*2.6-abs(v.x-c.x)*.16);
 vec3 sp=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-2;j<=1;j++){vec2 k=floor(v/3.4)+vec2(float(i),float(j)+1.);float s=h1(k+3.);if(s<.55)continue;vec2 o=(k+vec2(h1(k),h1(k+9.)))*3.4;vec4 z=texture2D(N,o/B);if(z.a<.985)continue;float ag=(p*1.16-z.b*1.275)*(2.2+2.*s);if(ag<0.||ag>1.)continue;o+=vec2(sin(ag*5.+s*20.)*1.1,-ag*7.5);float b=length(v-o);sp+=vec3(1.,.90,.74)*exp(-b*b*(26.+60.*ag))*(1.-ag)*1.5;}
 vec3 add=aura+vec3(1.,.93,.82)*fl+sp;vec3 z=col*a+add;gl_FragColor=vec4(z,min(1.,max(a,max(z.r,max(z.g,z.b)))));}`);
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const ql = gl.getAttribLocation(pr, 'q'); gl.enableVertexAttribArray(ql); gl.vertexAttribPointer(ql, 2, gl.FLOAT, false, 0, 0);
  const tex = (u, up) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); up(); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  const b = cvs.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.75), cw = cvs.width = Math.round(b.width * dpr), ch = cvs.height = Math.round(b.height * dpr); gl.viewport(0, 0, cw, ch);
  tex(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, px)); tex(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, raster(cw, ch).canvas));
  const U = k => gl.getUniformLocation(pr, k), up = U('p'), ut = U('t'), ug = U('g'), uf = U('f'), uw = U('w'); gl.uniform1i(U('N'), 0); gl.uniform1i(U('M'), 1); gl.uniform2f(U('c'), (at % w) / S, ((at / w) | 0) / S);
  return {draw(p, t, g, f, a = 0, b = 1){ gl.uniform2f(uw, a, b); gl.uniform1f(up, p); gl.uniform1f(ut, t); gl.uniform1f(ug, g); gl.uniform1f(uf, f); gl.drawArrays(gl.TRIANGLES, 0, 3); }, end(){ const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }};
}
if (ld) {
  const root = document.documentElement, field = ld.querySelector('.ld-f path'), L = ld.querySelector('.ld-l'), dot = ld.querySelector('#ld-w circle'), num = ld.querySelector('b');
  let rl = null; try { rl = relief(ld.querySelector('canvas'), ld.querySelector('.ld-s').getAttribute('d')); if (rl) { rl.draw(0, 0, 0, 0); ld.classList.add('gl'); } } catch(e){ rl = null; }
  let t0 = performance.now(), last = t0; const TOUCH = 420, home = !location.hash || location.hash === '#home', MIN = home ? 2300 : 1700; let done = false, skip = false, shown = 0, held = 0;
  if (home) { SX = side(); seen = true; load(); }
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(k => addEventListener(k, () => { skip = true; }, {once:true, passive:true}));
  const io3 = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const paint = (now, g = 0, to) => { const k = clamp((now - t0 - 160) / 520), f = Math.sin(Math.PI * Math.sqrt(k)) * 1.25; if (rl) rl.draw(shown, (now - t0) / 1000, g, k < 1 ? f : 0, to ? to.t0 : 0, to ? to.t1 : 1); else dot.setAttribute('r', (shown * 62).toFixed(1)); };
  function leave(){
    if (done) return; done = true; ld.classList.add('go'); const s0 = performance.now(), from = L.getBoundingClientRect(); size(); top0(); const to = home ? firstLetter() : null, D = 950;
    root.classList.remove('ld-on'); kick();
    (function step(now){
      const p = clamp((now - s0) / D), a = io3(clamp(p / .86)), y = 100 * (1 - a), c = 26 * Math.sin(Math.PI * a);
      if (to) paint(now, clamp((p - .35) / .6), to);
      field.setAttribute('d', `M-5 -5H105V${y.toFixed(2)}Q50 ${(y + c).toFixed(2)} -5 ${y.toFixed(2)}Z`);
      if (to) { const e = io3(clamp((p - .06) / .94)), k = 1 + (to.h / from.height - 1) * e, kx = 1 + (to.w / from.width - 1) * e; L.style.transform = `translate(${((to.x - from.left) * e).toFixed(1)}px,${((to.y - from.top) * e).toFixed(1)}px) scale(${kx.toFixed(4)},${k.toFixed(4)})`; }
      else { L.style.transform = `translateY(${(-60 * a).toFixed(1)}vh)`; L.style.opacity = 1 - a; }
      if (p < 1) return void requestAnimationFrame(step);
      lead = !!to; intro = performance.now(); kick(); L.style.transition = 'opacity .25s'; L.style.opacity = 0; setTimeout(() => { if (rl) rl.end(); ld.remove(); window.LD_END = performance.now(); }, 300);
    })(s0);
  }
  if (window.LD) { LD.on = true; LD.n = 0; LD.max = 20; }
  let first = false; try { first = !localStorage.getItem('ch.ld'); localStorage.setItem('ch.ld', '1'); } catch(e){}     // the very first time, nothing skips it
  (function tick(now){
    if (done) return; const dt = now - last; if (dt > 250) t0 += dt - 16; last = now;     // a tab opened in the background, or a page still busy: the effect waits, it is not skipped
    let n = 1, of = 1; if (home) { n = 0; of = SC[0].n; for (let k = 0; k < of; k++) if (seq(SC[0].seq, k).ok) n++; } else if (document.readyState !== 'complete') n = .8;
    const el = now - t0, q = Math.min(Math.max(n / of, clamp((el - 3400) / 1200)), clamp((el - TOUCH) / (MIN - TOUCH))); shown += (q - shown) * (1 - Math.pow(.84, Math.min(250, dt || 16) / 16.7));     // pictures still on their way after 3.4 s: the letter fills all the same
    if (q >= 1 && shown > .985) shown = 1;
    if (shown >= 1 && !held) held = now;
    paint(now); num.textContent = Math.round(shown * 100);
    if ((held && now - held > 260 && (font || el > 3400)) || (skip && !first && el > 250) || el > 7000) return void leave();
    requestAnimationFrame(tick);
  })(t0);
}
/* ---------- the main button: one rank of a board. Point at it and its piece crosses to the last square, the letters hopping
   as it passes: a pawn becomes a queen, a rook or a knight takes, a queen mates and the king tips over ---------- */
{
  const PLAY = {'sc-hero':['p', 'q', 'up'], 'sc-play':['r', 'r', 'take'], 'sc-puz':['q', 'k', 'mate'], 'sc-duel':['n', 'n', 'take'], 'sc-learn':['p', 'r', 'up']};
  for (const id in PLAY) {
    const b = document.querySelector('#' + id + ' .btn.primary'); if (!b || typeof svgFor !== 'function') continue; const [p, q, how] = PLAY[id], t = b.textContent.trim(), n = t.length;
    b.classList.add('pb', how); b.setAttribute('aria-label', t);
    b.innerHTML = `<span class="pb-f"></span><span class="pb-l" aria-hidden="true">${[...t].map((c, i) => `<i style="--i:${(i / n).toFixed(3)}">${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</span><span class="pb-t" aria-hidden="true">${how === 'up' ? '' : svgFor('classic', 'b', q)}</span><span class="pb-m" aria-hidden="true"><span class="a">${svgFor('classic', 'w', p)}</span>${how === 'up' ? `<span class="b">${svgFor('classic', 'w', q)}</span>` : ''}</span>`;
  }
}
/* ---------- links on the film pull a little towards the cursor; the list under it shows a picture that trails the mouse ---------- */
if (FINE) {
  film.querySelectorAll('.btn').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(), k = b._m || [0, 0]; b._m = [(e.clientX - (r.left - k[0]) - r.width / 2) * .06, (e.clientY - (r.top - k[1]) - r.height / 2) * .16]; b.style.transform = `translate(${b._m[0].toFixed(1)}px,${b._m[1].toFixed(1)}px)`; });
    b.addEventListener('pointerleave', () => { b._m = null; b.style.transform = ''; });
  });
  const list = document.querySelector('#home .quick'), PIC = {vx:'s-neon', ana:'b-slate', rev:'s-cinema', tour:'s-marble', skins:'s-ruby', games:'s-library'}, fl = document.createElement('div'); fl.className = 'trail'; fl.setAttribute('aria-hidden', 'true'); document.body.appendChild(fl);
  let x = 0, y = 0, X = 0, Y = 0, q = 0, now = '', open = false;
  let rt = 0; const run = tm => { const f = 1 - Math.pow(.87, rt && tm - rt < 120 ? (tm - rt) / 16.7 : 1); rt = tm; const vx = X - x; x += vx * f; y += (Y - y) * f; fl.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) rotate(${Math.max(-9, Math.min(9, vx * .05)).toFixed(2)}deg)`; q = open || Math.abs(vx) > .5 ? requestAnimationFrame(run) : 0; };
  if (list) {
    list.addEventListener('pointermove', e => { const t = e.target.closest('.qtile'), n = t && PIC[t.dataset.t]; X = e.clientX + 150; Y = e.clientY; if (!open) { x = X; y = Y; }
      if (n && n !== now) { now = n; const i = new Image(); i.src = `skins/${n}.webp`; i.alt = ''; fl.appendChild(i); requestAnimationFrame(() => i.classList.add('on')); [...fl.children].slice(0, -1).forEach(o => { o.classList.remove('on'); setTimeout(() => o.remove(), 450); }); }
      open = !!n; fl.classList.toggle('on', open); if (!q) q = requestAnimationFrame(run); });
    list.addEventListener('pointerleave', () => { open = false; now = ''; fl.classList.remove('on'); }); LX.on('mode', () => { open = false; fl.classList.remove('on'); });
  }
}
/* ---------- scrolling with weight: the wheel sets a target and the page glides to it ---------- */
{
  let to = 0, at = 0, r = 0; const fine = (() => { try { return matchMedia('(pointer: fine)').matches; } catch(e){ return false; } })(), PAGES = ['home', 'skins', 'news', 'tour', 'rank', 'about', 'ach'];
  let gt = 0; const glide = tm => { const g = tm - gt; gt = tm; at += (to - at) * (1 - Math.pow(.885, g > 0 && g < 150 ? g / 16.7 : 1)); if (Math.abs(to - at) < .6) { at = to; r = 0; } else r = requestAnimationFrame(glide); scrollTo(0, at); };
  const inner = (n, dy) => { for (; n && n !== document.body && n.nodeType === 1; n = n.parentNode) { const o = getComputedStyle(n).overflowY; if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight + 1 && (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0)) return true; } return false; };
  if (fine && !reduced()) addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !PAGES.includes(mode) || document.querySelector('dialog[open]') || document.documentElement.classList.contains('ld-on') || inner(e.target, e.deltaY)) return;
    e.preventDefault(); const dy = e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1), max = document.documentElement.scrollHeight - innerHeight;
    if (!r) at = to = scrollY; to = Math.max(0, Math.min(max, to + dy)); if (!r) r = requestAnimationFrame(glide);
  }, {passive:false});
  addEventListener('keydown', () => { if (r) { cancelAnimationFrame(r); r = 0; } }); addEventListener('pointerdown', () => { if (r) { cancelAnimationFrame(r); r = 0; } });
}
/* the king on the win card does not always fall in the usual way: f = how far he has fallen, view = [zoom, x, y], over = drawn on top */
const FALLS = [
  {id:'usual', dur:1900, f:u => u},
  {id:'fine', dur:3700, f:u => u < .26 ? u / .26 * .5 : u < .5 ? .5 * (1 - eIn((u - .26) / .24)) : u < .68 ? .03 * Math.abs(Math.sin((u - .5) * 60)) : (u - .68) / .32, over:(x, u) => says(x, 'I am fine.', 800, 60, u, .5, .7)},
  {id:'zoom', dur:3300, f:u => u < .42 ? 0 : (u - .42) / .58, view:u => u < .42 ? [[1.5, 2.3, 3.6][Math.min(2, Math.floor(u / .14))], 845, 130] : [1, 480, 270]},
  {id:'flag', dur:3400, f:u => Math.min(1, u / .5), over:(x, u) => { const k = back((u - .6) / .16); if (k <= 0) return; const X = 640, Y = 372, H = 200 * k, w = (i, y) => Math.sin(u * 40 - i * .9) * 7 * i / 6 + y; x.strokeStyle = '#d9c39a'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 14, Y - H); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i <= 6; i++) x.lineTo(X + 14 + i * 20 * k, w(i, Y - H)); for (let i = 6; i >= 0; i--) x.lineTo(X + 10 + i * 20 * k, w(i, Y - H + 76 * k)); x.fill(); }},
  {id:'stars', dur:4200, f:u => Math.min(1, u / .42), over:(x, u) => { const a = Math.max(0, Math.min(1, (u - .42) * 12, (1 - u) * 6)); if (a <= 0) return; for (let i = 0; i < 5; i++) { const g = u * 26 + i * 1.257, d = Math.sin(g), R = 13 + 5 * d; x.save(); x.globalAlpha = a; x.translate(560 + Math.cos(g) * 92, 322 + d * 24); x.rotate(g); x.fillStyle = '#ffd94a'; x.beginPath(); for (let k = 0; k < 10; k++) x.lineTo(Math.cos(k * .6283) * (k % 2 ? R * .45 : R), Math.sin(k * .6283) * (k % 2 ? R * .45 : R)); x.fill(); x.restore(); } }},
  {id:'iris', dur:4600, f:u => Math.min(1, u / .38), over:(x, u) => { const q = u < .44 ? 1 : u < .58 ? 1 - eIO((u - .44) / .14) : u < .86 ? 0 : eIn((u - .86) / .14); if (q >= 1) return; x.fillStyle = '#050403'; x.beginPath(); x.rect(0, 0, 960, 540); x.moveTo(622 + 640 * q, 395); x.arc(530, 395, 92 + 640 * q, 0, 6.2832); x.fill('evenodd'); if (u > .6 && u < .86) { x.fillStyle = '#F8EEDC'; x.textAlign = 'center'; x.font = 'italic 600 78px Georgia, serif'; x.globalAlpha = Math.min(1, (u - .6) * 20, (.86 - u) * 20); x.fillText('The End', 530, 210); x.globalAlpha = 1; } }}
], eIn = u => u * u * u, eIO = u => u < .5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2, back = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
const says = (x, txt, X, Y, u, a, b) => { const k = back((u - a) / .05) * (u > b ? 0 : 1); if (k <= 0) return; x.save(); x.translate(X - 110, Y + 60); x.scale(k, k); x.font = "800 34px 'Hanken Grotesk',system-ui,sans-serif"; const w = x.measureText(txt).width + 48; x.fillStyle = '#fff'; x.beginPath(); x.roundRect ? x.roundRect(-w, -40, w, 74, 22) : x.rect(-w, -40, w, 74); x.fill(); x.beginPath(); x.moveTo(-24, -14); x.lineTo(34, 6); x.lineTo(-24, 14); x.fill(); x.fillStyle = '#0a0610'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, -w / 2, -2); x.restore(); };
let fell = '';
window.CINE = {redraw:kick, dress, POP, pop, seen:() => seen && onFilm, letters:() => LET, get q(){ return Q; }, falls:FALLS.map(v => v.id), fall(c, id){
  c.width = 960; c.height = 540; const x = c.getContext('2d'), n = N.fall, some = FALLS.filter(v => v.id !== fell), V = FALLS.find(v => v.id === id) || (Math.random() < .3 ? FALLS[0] : some[Math.floor(Math.random() * some.length)]); let t0 = 0; fell = c.dataset.fall = V.id;
  for (let i = 0; i < n; i++) seq('fall', i);
  if (reduced()) { const e = seq('fall', n - 1), go = () => x.drawImage(e, 0, 0, 960, 540); e.ok ? go() : e.addEventListener('load', go); return; }
  (function step(t){ if (!c.isConnected && t0) return; if (!seq('fall', 0).ok || !seq('fall', n - 1).ok) return void requestAnimationFrame(step);
    t0 = t0 || t; const u = Math.min(1, Math.max(0, t - t0) / V.dur), f = Math.max(0, Math.min(1, V.f(u))) * (n - 1), i = seq('fall', Math.floor(f)), j = seq('fall', Math.min(n - 1, Math.floor(f) + 1)), [z, X, Y] = V.view ? V.view(u) : [1, 480, 270];
    x.setTransform(z, 0, 0, z, Math.min(0, Math.max(960 - 960 * z, 480 - X * z)), Math.min(0, Math.max(540 - 540 * z, 270 - Y * z)));
    if (i.ok) x.drawImage(i, 0, 0, 960, 540); if (j.ok) { x.globalAlpha = f % 1; x.drawImage(j, 0, 0, 960, 540); x.globalAlpha = 1; } if (V.over) V.over(x, u);
    if (u < 1) requestAnimationFrame(step); })(performance.now());
}};
if (TH) TH.start();
})();
