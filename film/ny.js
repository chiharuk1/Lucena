/* ================= New Year, on the whole site =================
   From 28 December 2026 to the end of 2 January 2027 in Japan (NY_START, NY_END in index.html); it comes and goes by itself, also in a
   page that stays open. film/cine.js draws the film on Home and asks this file for its pictures and for what hangs on the words.
   Everything that moves (fireworks, confetti) is drawn on two canvases: #ny-fx in front, only while something is in the air, and
   #ny-bg behind the other pages. Pictures: film/n-*, modelled and rendered for this site. window.NY: on, show(), stop(), air. */
(() => {
const T0 = window.NY_START || 0, END = window.NY_END || 0, in_ = () => { const n = Date.now(); return n >= T0 && n < END; }; if (!in_() || window.NY) return;
const root = document.documentElement, RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)'); } catch(e){ return {matches:false}; } })(), calm = () => RM.matches;
const TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v)), rnd = (a, b) => a + Math.random() * (b - a), one = a => a[Math.floor(Math.random() * a.length)], mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const YEAR = 2027, MID = new Date(YEAR, 0, 1).getTime(), left = () => MID - Date.now();   // midnight where the visitor is
const store_ = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch(e){} return null; };
const N = 31, IM = {}; let X = null, here = 'home';
const still = k => ({m:'n-' + k, still:`film/n-${k}.jpg`});
/* gap: a word may part around a piece, or (all its letters before the gap) end at the left of one */
const scenes = [
  {word:'Lucena', by:.50, seq:'n-hero', n:N, a:'film/n-hero-a.jpg', b:'film/n-hero-b.jpg', gap:[6, .945, 1], fx:.70},
  {word:'Play', by:.50, ...still('play'), gap:[2, .56, .655], fx:.5},
  {word:'Solve', by:.50, ...still('solve'), gap:[1, .37, .52], fx:.36},
  {word:'Duel', by:.50, ...still('duel'), gap:[1, .465, .59], fx:.56},
  {word:'Learn', by:.50, ...still('learn'), gap:[5, .845, 1], fx:.49}
];
/* the opening: four pictures on each file, and all its masks on one */
const part = (a, x, y, w, h) => ({src:a, at:[x, y, w, h], naturalWidth:w, naturalHeight:h, get ok(){ return a.ok; }}), FR = [], CU = [];
const seq = (n, k, img) => n === 'n-hero' ? FR[k] || (FR[k] = part(img(`film/n-hero-${k >> 2}.jpg`), k % 2 * 960, (k >> 1) % 2 * 540, 960, 540)) : null;
const mask = (n, k, img) => n === 'n-hero' ? CU[k] || (CU[k] = part(img('film/m-n-hero.webp'), k % 6 * 480, (k / 6 | 0) * 270, 480, 270)) : img(`film/m-${n}.webp`);

/* ---------- fireworks. Each one is worked out from its age, so a slow computer shows fewer pictures of it, never a slower one. All
   its sparks of one colour are a single line path, which costs next to nothing ---------- */
const HUE = {gold:'255,206,112', ivory:'255,244,220', red:'255,86,92', blue:'104,164,255', green:'112,232,160', pink:'255,140,200'}, PAIR = [['gold', 'ivory'], ['red', 'gold'], ['blue', 'ivory'], ['green', 'gold'], ['pink', 'ivory'], ['gold', 'blue'], ['ivory', 'red']];
const glows = {}, glow = h => { if (glows[h]) return glows[h]; const g = mk(64, 64), x = g.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, `rgba(${HUE[h]},.9)`); r.addColorStop(.18, `rgba(${HUE[h]},.42)`); r.addColorStop(.5, `rgba(${HUE[h]},.12)`); r.addColorStop(1, `rgba(${HUE[h]},0)`); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return glows[h] = g; };
/* shapes a rocket can burst into: chess pieces, and the year */
const FORM = {}; function trace(c, step){ const w = c.width, h = c.height, d = c.getContext('2d', {willReadFrequently:true}).getImageData(0, 0, w, h).data, P = [], on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 128; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y) && !(on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1))) P.push([x / h - w / h / 2, y / h - .5]); return P.filter((p, i) => i % step === 0); }
function forms(){ if (FORM.year) return; const c = mk(150, 56), x = c.getContext('2d', {willReadFrequently:true}); x.font = '900 60px system-ui,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(YEAR, 75, 31, 146); FORM.year = trace(c, 4);
  if (typeof svgFor === 'function') for (const p of 'nkqr') { const i = new Image(); i.onload = () => { const q = mk(64, 64); q.getContext('2d', {willReadFrequently:true}).drawImage(i, 0, 0, 64, 64); FORM[p] = trace(q, 3); }; i.src = 'data:image/svg+xml,' + encodeURIComponent(svgFor('classic', 'w', p).replace(/<svg /, s => `${s}${/xmlns=/.test(svgFor('classic', 'w', p)) ? '' : 'xmlns="http://www.w3.org/2000/svg" '}width="64" height="64" `)); } }
/* kind: ball, ring, willow, or the name of a shape; R: how far the sparks go, in px */
function rocket(x, y, R, o = {}){
  const kind = o.kind || one(['ball', 'ball', 'ball', 'ring', 'willow']), hue = o.hue || (kind === 'willow' ? ['gold', 'ivory'] : one(PAIR)), P = [[], []], k = kind === 'willow' ? 1.5 : 2.6;
  if (FORM[kind]) FORM[kind].forEach(([a, b], i) => P[kind === 'year' ? 0 : i % 5 ? 0 : 1].push([a * R * 1.7 * k, b * R * 1.7 * k])); else { const n = Math.round((kind === 'ring' ? 34 : 64) * (o.few || 1)); for (let i = 0; i < n; i++) { const a = i / n * TAU * (kind === 'ring' ? 1 : 7.3) + rnd(0, .1), v = kind === 'ring' ? 1 : i % 3 ? rnd(.86, 1) : rnd(.35, .6), q = kind === 'ring' ? .42 : 1, r0 = o.tilt || 0; P[kind === 'ring' ? i % 2 : i % 3 ? 0 : 1].push([Math.cos(a) * v * R * k, Math.sin(a) * v * R * k * q + Math.cos(a) * r0 * R]); } }
  return {x, y, x0:o.x0 == null ? x + rnd(-.1, .1) * R : o.x0, y0:o.y0 == null ? y + R * 2.6 : o.y0, R, k, kind, hue, P, t:-(o.wait || 0), up:o.up == null ? rnd(.75, 1.05) : o.up, life:FORM[kind] ? 2.6 : kind === 'willow' ? 2.7 : 1.9, dim:o.dim || 1, snd:o.snd};
}
function sparks(x, f, s, W){   // false: over
  f.t += s; if (f.t < 0) return true;
  if (f.t < f.up) { const u = f.t / f.up, at = q => { const e = 1 - (1 - q) * (1 - q); return [f.x0 + (f.x - f.x0) * q, f.y0 + (f.y - f.y0) * e]; }; x.strokeStyle = `rgba(${HUE.gold},${.75 * f.dim})`; x.lineWidth = W * 1.3; x.beginPath(); for (let i = 0; i < 5; i++) { const a = at(Math.max(0, u - i * .03)), b = at(Math.max(0, u - i * .03 - .018)); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); } x.stroke(); return true; }
  if (f.snd && !f.did) { f.did = 1; f.snd(); } const q = f.t - f.up, u = q / f.life; if (u >= 1) return false;
  if (q < .5) { const z = f.R * (1.6 + q * 2.4), a = (1 - q / .5) ** 2; x.globalAlpha = a * .9 * f.dim; x.drawImage(glow(f.hue[0]), f.x - z, f.y - z, z * 2, z * 2); x.globalAlpha = 1; }
  const shape = FORM[f.kind], G = shape ? f.R * .10 : f.R * (f.kind === 'willow' ? .62 : .34), tail = shape ? .05 : f.kind === 'willow' ? .30 : .11, e = t => (1 - Math.exp(-f.k * t)) / f.k, a1 = e(q), a0 = e(Math.max(0, q - tail)), g1 = .5 * G * q * q, g0 = .5 * G * Math.max(0, q - tail) ** 2, fade = (1 - u) ** (shape ? .8 : 1.3) * f.dim, tw = u > .55 ? .55 + .45 * Math.sin(f.t * 42) : 1;
  f.P.forEach((L, h) => { if (!L.length) return; x.strokeStyle = `rgba(${HUE[f.hue[h]]},${(fade * (h ? tw : 1)).toFixed(3)})`; x.lineWidth = W * (shape ? 2.1 : 1.5); x.beginPath(); for (const p of L) { x.moveTo(f.x + p[0] * a0, f.y + p[1] * a0 + g0); x.lineTo(f.x + p[0] * a1, f.y + p[1] * a1 + g1 + .1); } x.stroke(); });
  if (u < .5) { x.strokeStyle = `rgba(255,252,240,${(.9 * (1 - u * 2) * f.dim).toFixed(3)})`; x.lineWidth = W * 1.2; x.beginPath(); const c0 = e(Math.max(0, q - .022)); for (const L of f.P) for (const p of L) { x.moveTo(f.x + p[0] * c0, f.y + p[1] * c0 + g1); x.lineTo(f.x + p[0] * a1, f.y + p[1] * a1 + g1 + .1); } x.stroke(); }
  return true;
}
/* foil confetti: thin squares that turn over as they fall */
const FOIL = ['#F3D38B', '#C99A45', '#F8F1DF', '#6F93E8', '#E25560', '#F3D38B'];
const flake = (x, y, o = {}) => ({x, y, vx:o.vx || 0, vy:o.vy || 0, w:o.w || rnd(5, 9), h:o.h || rnd(3, 6), c:o.c || one(FOIL), r:rnd(0, TAU), vr:rnd(-3, 3), p:rnd(0, TAU), q:rnd(4, 9), t:0, life:o.life || 1e9, g:o.g == null ? 420 : o.g, loose:!!o.loose});

/* ---------- the canvas in front ---------- */
let fx = null, cx = null, W = 0, H = 0, D = 1, raf = 0, last = 0, few = 1, slow = 0, FW = [], AIR = [], FL = [], CUT = null, nextAt = 0, nth = 0, sy = 0, gust = 0, mx = null, big = null, film = null;
const onHome = () => !!X && here === 'home', filmTop = () => film ? film.getBoundingClientRect() : {top:0, bottom:0};
function size(){ W = innerWidth; H = innerHeight; D = Math.min(1.5, devicePixelRatio || 1, few < .6 ? .6 : few < .8 ? .8 : 9); if (fx) { fx.width = Math.round(W * D); fx.height = Math.round(H * D); } const n = onHome() ? Math.round(Math.min(46, W * H / 26000) * few) : 0; while (FL.length > n) FL.pop(); while (FL.length < n) FL.push(flake(rnd(0, W), rnd(-H, H), {loose:true, vy:rnd(26, 60), c:one(FOIL)})); }
const wake = () => { if (fx && !raf && !document.hidden) { last = performance.now(); sy = scrollY; raf = requestAnimationFrame(frame); } };
function toss(x, y, n, v, o = {}){ if (calm()) return; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + rnd(-1, 1) * (o.wide || 1.1), q = v * rnd(.35, 1); AIR.push(flake(x, y, {vx:Math.cos(a) * q, vy:Math.sin(a) * q, life:rnd(1.1, 2.2), g:v * 1.5, w:o.w, h:o.h})); } if (AIR.length > 420) AIR.splice(0, AIR.length - 420); wake(); }
function fire(x, y, R, o){ if (calm()) return; if (FW.length < 14) FW.push(rocket(x, y, R, {few, ...o})); wake(); }
/* the sky over Home: a rocket every second or two, and now and then one that turns into a chess piece */
function sky(now){
  if (now < nextAt || !CUT || scrollY > innerHeight * 5) return; nextAt = now + rnd(900, 2300) / few; const w = W, tall = H > W, R = Math.min(W, H * 1.2) * rnd(.13, .22), f = nth++ % 5 === 3 ? one(['n', 'k', 'q', 'r']) : null;
  FW.push(rocket(rnd(.08, .94) * w, rnd(tall ? .12 : .10, tall ? .40 : .38) * H, f ? R * 1.05 : R, {few, home:true, kind:f && FORM[f] ? f : null, y0:H * .62})); FW[FW.length - 1].home = true;
}
function frame(now){
  raf = 0; if (!fx || NY.pause) return; if (few < .6 && now - last < 24) { raf = requestAnimationFrame(frame); return; }
  if (!in_()) return void stop(); if (document.hidden) return;
  const gap = now - last; last = now; const s = Math.min(.06, Math.max(.001, gap / 1000)); if (gap > 0 && gap < 400) { slow = slow * .95 + (gap > (few < .6 ? 48 : 27) ? .05 : 0); if (slow > .6 && few > .4) { few = Math.max(.4, few * .7); slow = 0; size(); } }
  const ds = scrollY - sy; sy = scrollY; gust *= Math.pow(.1, s); cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H); const home = onHome(), F = home ? filmTop() : null, seen = home && F.bottom > H * .3 && CUT;
  cx.lineCap = 'round'; const lw = Math.max(1, Math.min(W, H) / 640);
  if (seen) sky(now); cx.globalCompositeOperation = 'lighter';
  /* behind the pieces and the letters: drawn first, then the pieces are cut out of it */
  const B = FW.filter(f => f.home), A = FW.filter(f => !f.home); let back = B.filter(f => sparks(cx, f, s, lw));
  if (B.length && CUT) { cx.globalCompositeOperation = 'destination-out'; cx.setTransform(1, 0, 0, 1, 0, 0); const t = CUT.at.getBoundingClientRect().top; cx.save(); cx.translate(0, t * D); if (CUT.clear) CUT.clear(cx, fx.width, CUT.h * D); if (few > .6 && CUT.show >= 1) cx.drawImage(CUT.word, 0, 0, fx.width, CUT.h * D); cx.restore(); cx.setTransform(D, 0, 0, D, 0, 0); cx.globalCompositeOperation = 'lighter'; }
  FW = back.concat(A.filter(f => { if (ds && f.t > 0) f.y -= ds; return sparks(cx, f, s, lw); })); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
  const fall = L => { for (const p of L) { p.t += s; if (p.loose) { p.y += p.vy * s - ds * .3; p.x += (Math.sin(now / 900 + p.p) * 16 + gust) * s; if (p.y > H + 12) { p.y = -12; p.x = rnd(0, W); } if (p.y < -H) p.y += H; if (p.x > W + 10) p.x = -10; if (p.x < -10) p.x = W + 10; } else { p.vy += p.g * s; p.vx *= Math.pow(.25, s); if (p.vy > 150) p.vy = 150 + (p.vy - 150) * Math.pow(.05, s); p.x += (p.vx + Math.sin(p.t * 5 + p.p) * 26) * s; p.y += p.vy * s - ds; } p.r += p.vr * s;
    const k = Math.cos(p.t * p.q + p.p), a = Math.cos(p.r) * D, b = Math.sin(p.r) * D; cx.globalAlpha = p.loose ? .8 : Math.min(1, (p.life - p.t) * 2.5); cx.setTransform(a, b, -b * k, a * k, p.x * D, p.y * D); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); } };
  if (home) fall(FL); AIR = AIR.filter(p => p.t < p.life && p.y < H + 30); fall(AIR); cx.setTransform(D, 0, 0, D, 0, 0); cx.globalAlpha = 1;
  if (big) count(now);
  if (FW.length || AIR.length || big || (home && FL.length)) raf = requestAnimationFrame(frame);
}

/* ---------- behind the other pages: a night sky with a few fireworks standing in it, and now and then a real one ---------- */
let bg = null, bx = null, bl = 0, bw = 0, bh = 0, bT = 0, bF = null, base = null; const GAMES = ['play', 'var', 'puz', 'vx', 'online', 'ana', 'rev', 'basics', 'rush'];
function paintBg(){
  if (!bg) return; bw = bg.width = Math.round(innerWidth * .75); bh = bg.height = Math.round(innerHeight * .75); base = mk(bw, bh); const x = base.getContext('2d'), light = getComputedStyle(root).colorScheme === 'light'; bg.style.opacity = light ? .5 : 1; const m = Math.min(bw, bh); x.lineCap = 'round'; x.globalCompositeOperation = light ? 'multiply' : 'lighter';
  for (const [u, v, r, k, h, t, a] of [[.90, .20, .23, 'ball', ['gold', 'ivory'], 1.2, .34], [.74, .10, .13, 'ring', ['blue', 'ivory'], 1.15, .30], [.10, .82, .20, 'ball', ['blue', 'gold'], 1.25, .22], [.97, .66, .16, 'willow', ['gold', 'ivory'], 1.7, .26]]) { const f = rocket(u * bw, v * bh, r * m, {kind:k, hue:h, up:0, dim:a}); sparks(x, f, t, Math.max(.8, m / 700)); }
  bx.clearRect(0, 0, bw, bh); bx.drawImage(base, 0, 0);
}
function bgFrame(now){ if (!bg || !bF) return; const s = Math.min(.06, (now - bl) / 1000); if (now - bl < 30) return void requestAnimationFrame(bgFrame); bl = now; bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, bw, bh); bx.drawImage(base, 0, 0); bx.globalCompositeOperation = 'lighter'; bx.lineCap = 'round'; if (sparks(bx, bF, s, Math.max(1, Math.min(bw, bh) / 640)) && !document.hidden && !bg.hidden) return void requestAnimationFrame(bgFrame); bF = null; bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, bw, bh); bx.drawImage(base, 0, 0); }
function bgTick(){ clearTimeout(bT); if (!X || !bg) return; bT = setTimeout(bgTick, rnd(5200, 9000)); if (bF || calm() || document.hidden || bg.hidden || few < .6 || GAMES.includes(here) || root.dataset.theme === 'light') return; const m = Math.min(bw, bh); bF = rocket(rnd(.35, .97) * bw, rnd(.12, .5) * bh, m * rnd(.14, .24), {dim:.42, kind:Math.random() < .3 && FORM.n ? one(['n', 'k', 'q', 'r']) : null}); bl = performance.now(); requestAnimationFrame(bgFrame); }

/* ---------- sounds: a rocket, a party horn, and Auld Lang Syne (traditional Scottish tune), one line for each letter pressed ---------- */
const ctx = () => window.SND && SND.pack() !== 'off' && SND.vol() > 0 && SND.ctx() || null; let hiss = null;
function nz(a, t, d, v, f, f2, q = .8, type = 'bandpass'){ const c = a.c; if (!hiss || hiss.sampleRate !== c.sampleRate) { hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const b = hiss.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), g = c.createGain(), k = c.createBiquadFilter(); s.buffer = hiss; s.loop = true; k.type = type; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(k); k.connect(g); g.connect(a.out); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
function tn(a, t, f, f2, d, v, w = 'sine', to){ const c = a.c, o = c.createOscillator(), g = c.createGain(); o.type = w; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(to || a.out); o.start(t); o.stop(t + d + .02); }
const boom = (v = 1, wait = 0) => { const a = ctx(); if (!a || a.c.state !== 'running') return; const t = a.c.currentTime + .01 + wait; tn(a, t, 130, 40, .5, .34 * v); nz(a, t, .35, .2 * v, 900, 180, .6, 'lowpass'); for (let i = 0; i < 12; i++) nz(a, t + .28 + Math.random() * .7, .03, .06 * v, 5200, 3400, 2); };
const horn = (sad = false) => { const a = ctx(); if (!a) return; const c = a.c, t = c.currentTime + .02, L = sad ? 1.5 : .75, o = c.createOscillator(), k = c.createBiquadFilter(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(sad ? 300 : 250, t); if (sad) { o.frequency.setValueAtTime(300, t + .45); o.frequency.exponentialRampToValueAtTime(150, t + L); } else o.frequency.exponentialRampToValueAtTime(410, t + .16); v.frequency.value = sad ? 7 : 27; vg.gain.value = sad ? 10 : 22; v.connect(vg); vg.connect(o.frequency); k.type = 'bandpass'; k.frequency.value = 1100; k.Q.value = 1.3; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.34, t + .05); g.gain.setValueAtTime(.3, t + L * .75); g.gain.exponentialRampToValueAtTime(.0001, t + L); o.connect(k); k.connect(g); g.connect(a.out); for (const q of [o, v]) { q.start(t); q.stop(t + L + .05); } };
const HZ = Object.fromEntries(['C', 'c', 'D', 'd', 'E', 'F', 'G', 'A'].map(n => [n, 261.63 * 2 ** ({C:0, D:2, E:4, F:5, G:7, A:9, c:12, d:14}[n] / 12)])), LINES = ['C1F1.5F.5F1A1G1.5F.5G1', 'A1F1.5F.5A1c1d3', 'd1c1.5A.5A1F1G1.5F.5G1', 'A1F1.5D.5D1C1F3', 'd1c1.5A.5A1F1G1.5F.5G1', 'd1c1.5A.5A1c1d3', 'd1c1.5A.5A1F1G1.5F.5G1', 'A1F1.5D.5D1C1F3'].map(l => [...l.matchAll(/([A-Gcd])([\d.]+?)(?=[A-Gcd]|$)/g)].map(m => [HZ[m[1]], +m[2]]));
let line = 0, bus = null;
function sing(all){
  const n = line; line = (line + 1) % LINES.length; const a = ctx(); if (!a) return n; const c = a.c, Bt = .34; if (bus) { try { bus.gain.setTargetAtTime(.0001, c.currentTime, .05); } catch(e){} } bus = c.createGain(); bus.gain.value = 1; bus.connect(a.out);
  let t = c.currentTime + .03; for (const L of all ? LINES : [LINES[n]]) for (const [f, l] of L) { const d = Math.max(.9, l * Bt * 1.7); [[1, .2], [2, .07], [3, .035], [4.02, .022]].forEach(([m, v]) => tn(a, t, f * 2 * m, f * 2 * m, d / Math.sqrt(m), v, 'sine', bus)); if (l >= 1) tn(a, t, f / 2, f / 2, d, .07, 'triangle', bus); if (l >= 1.5) tn(a, t, f * 1.26 * 2, f * 1.26 * 2, d, .03, 'sine', bus); t += l * Bt; } return n;
}

/* ---------- the words on Home: gold foil letters, a string of flags across them and a party hat on the first ---------- */
const FACE = '700 100px UnifrakturCook', LT = {}, tops = {}, STR = new Map(), FLAG = ['#C9303E', '#F3D38B', '#3E63C6', '#F8F1DF', '#C99A45']; let dm = 0;
const top = (x, ch) => { if (tops[ch]) return tops[ch]; const f = x.font; x.font = FACE; const m = x.measureText(ch); tops[ch] = {h:m.actualBoundingBoxAscent / 100, w:m.width / 100}; x.font = f; return tops[ch]; };
function letter(x, ch, fs, X0, Y0, k, i, d){
  if (d > dm) dm = d; const f = Math.round(fs / d * dm), id = k + ':' + i; let o = LT[id];
  if (!o || o.f !== f) { const pad = Math.ceil(f * .12), c = mk(4, 4), q = c.getContext('2d'), font = FACE.replace('100px', f + 'px'); q.font = font; const w = c.width = Math.ceil(q.measureText(ch).width) + 2 * pad, h = c.height = Math.ceil(f * 1.32) + pad; q.font = font; const y = pad + f * .95, g = q.createLinearGradient(0, y - f * .78, w * .5, y + f * .12); [[0, '#FFF3CF'], [.22, '#F0CB7E'], [.42, '#B97F33'], [.52, '#FFE9B4'], [.66, '#D9A650'], [1, '#6E4316']].forEach(s => g.addColorStop(...s)); q.fillStyle = g; q.fillText(ch, pad, y);
    q.globalCompositeOperation = 'source-atop'; let sd = i * 97 + k * 31 + 5; const r = () => (sd = (sd * 16807 + 11) % 2147483647) / 2147483647; for (let j = 0; j < f * .9; j++) { const z = f * (.002 + .005 * r()); q.fillStyle = r() < .6 ? `rgba(255,250,228,${.25 + .7 * r()})` : `rgba(96,56,14,${.2 + .3 * r()})`; q.fillRect(r() * w, r() * h, z, z); } o = LT[id] = {c, f, pad, y}; }
  const z = fs / f; x.drawImage(o.c, X0 - o.pad * z, Y0 - o.y * z, o.c.width * z, o.c.height * z);
}
/* a cone of foil with a tassel, z high */
function hat(q, z, a = '#2B4BA8', b = '#F3D38B'){ q.save(); q.beginPath(); q.moveTo(0, -z); q.lineTo(z * .36, 0); q.quadraticCurveTo(0, z * .13, -z * .36, 0); q.closePath(); const g = q.createLinearGradient(-z * .36, 0, z * .36, 0); g.addColorStop(0, '#16296A'); g.addColorStop(.35, a); g.addColorStop(.55, '#6F93E8'); g.addColorStop(1, '#12205A'); q.fillStyle = g; q.fill(); q.clip(); q.strokeStyle = b; q.lineWidth = z * .075; for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(-z * .5, -z * (.02 + i * .27)); q.lineTo(z * .5, -z * (.22 + i * .27)); q.stroke(); } q.restore(); q.save(); q.translate(0, -z); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; q.strokeStyle = i % 2 ? '#F8F1DF' : b; q.lineWidth = z * .035; q.lineCap = 'round'; q.beginPath(); q.moveTo(0, 0); q.lineTo(Math.cos(a) * z * .13, Math.sin(a) * z * .13); q.stroke(); } q.restore(); q.strokeStyle = b; q.lineWidth = z * .05; q.lineCap = 'round'; q.beginPath(); q.moveTo(-z * .35, 0); q.quadraticCurveTo(0, z * .13, z * .35, 0); q.stroke(); }
const HAT = {L:[.47, .86, -.26, .40], P:[.34, .89, -.20, .38], S:[.52, .93, -.10, .40], D:[.42, .91, -.17, .40]};
function garland(x, o){
  const n = o.word.length, fs = o.fs, key = o.k + ':' + fs.toFixed(1) + ':' + Math.round(o.xs[n - 1] - o.xs[0]); let g = STR.get(key); if (g) return g;
  const P = [], w0 = o.xs[0], Q = o.xs.map(v => v - w0), pad = fs * .4; for (let i = 0; i < n; i++) { const t = top(x, o.word[i]); P.push([Q[i] + t.w * fs * (i ? .5 : .80), -t.h * fs * (i ? .90 : .80)]); } const l = top(x, o.word[n - 1]); P.unshift([-fs * .16, -fs * .34]); P.push([Q[n - 1] + l.w * fs * 1.12, -fs * .30]);
  const L = []; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), sag = Math.min(fs * .13, d * .18), m = Math.max(6, Math.round(d / (fs * .03))); for (let j = 0; j < m; j++) { const t = j / m; L.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)]); } } L.push(P[P.length - 1]);
  const c = mk(Math.ceil(Q[n - 1] + l.w * fs * 1.12 + 2 * pad), Math.ceil(fs * 1.75)), q = c.getContext('2d'), oy = fs * 1.35; q.translate(pad, oy); let run = 0, next = fs * .03, k = 0; const z = fs * .105;
  for (let i = 1; i < L.length; i++) { run += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (run < next) continue; next += z * 1.06; const a = Math.atan2(L[i][1] - L[i - 1][1], L[i][0] - L[i - 1][0]); q.save(); q.translate(L[i][0], L[i][1]); q.rotate(a * .8); q.fillStyle = FLAG[k++ % FLAG.length]; q.beginPath(); q.moveTo(-z * .46, 0); q.lineTo(z * .46, 0); q.lineTo(0, z * 1.02); q.closePath(); q.fill(); q.fillStyle = 'rgba(0,0,0,.2)'; q.beginPath(); q.moveTo(0, 0); q.lineTo(z * .46, 0); q.lineTo(0, z * 1.02); q.closePath(); q.fill(); q.restore(); }
  q.lineWidth = Math.max(1, fs * .009); q.strokeStyle = '#F8F1DF'; q.lineJoin = 'round'; q.beginPath(); L.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.stroke(); g = {c, pad, oy}; STR.set(key, g); if (STR.size > 8) STR.delete(STR.keys().next().value); return g;
}
function over(x, o){
  const at = document.getElementById('film-cv'); if (at) CUT = {clear:o.clear, word:x.canvas, show:o.show, at, h:o.H / o.d};
  const on = clamp(o.show * 1.7 - .7); if (on <= 0) return; const fs = o.fs, a = o.xs[0], g = garland(x, o); x.globalAlpha = on; x.drawImage(g.c, a - g.pad, o.y - g.oy);
  const t = top(x, o.word[0]), v = HAT[o.word[0]] || HAT.L, u = calm() ? 1 : clamp((on - .55) / .45), e = 1 - Math.pow(1 - u, 3); x.save(); x.globalAlpha = u; x.translate(a + t.w * fs * v[0], o.y - t.h * fs * v[1] - (1 - e) * fs * .5); x.rotate(v[2] - (1 - e) * .5); hat(x, fs * v[3]); x.restore();
}

/* ---------- a letter pressed: pieces in party hats fly out of it, a rocket goes up and the song goes on; after its last line, 2027 ---------- */
let bits = null, P0 = null;
function things(){ if (bits) return bits; if (typeof svgFor !== 'function') return []; bits = [];
  for (const p of 'pnbrqk') { const c = mk(130, 150), i = new Image(); c.complete = false; i.onload = () => { const q = c.getContext('2d'); q.drawImage(i, 20, 48, 90, 90); q.translate({n:70, r:65}[p] || 65, {p:66, n:60, b:58, r:64, q:62, k:58}[p]); q.rotate(p === 'n' ? .2 : -.12); hat(q, 44, one(['#2B4BA8', '#A8303C']), '#F3D38B'); c.complete = true; c.naturalWidth = 130; }; i.src = 'data:image/svg+xml,' + encodeURIComponent(svgFor('classic', 'w', p).replace(/<svg /, s => `${s}${/xmlns=/.test(svgFor('classic', 'w', p)) ? '' : 'xmlns="http://www.w3.org/2000/svg" '}width="90" height="90" `)); bits.push(c); } return bits; }
function popOn(){ const p = CINE.POP; if (!P0) P0 = {make:p.make, sound:p.sound, n:p.n, big:p.big}; p.art = null; p.big = 1.9; p.n = 9; p.make = things;
  p.sound = (i, l) => { const x = l.x + l.w / 2, y = l.y + l.h * .3; toss(x, y, 34, l.fs * 2.6); fire(x, Math.max(H * .14, y - l.fs * .9), l.fs * .8, {x0:x, y0:y, up:.35, snd:() => boom(.6)}); if (sing() === LINES.length - 1) finale(); }; }
function popOff(){ if (P0) { Object.assign(CINE.POP, P0, {art:null, bits:[]}); CINE.POP.n = P0.n; CINE.POP.big = P0.big; } }
const finale = () => { const m = Math.min(W, H * 1.2); fire(W * .5, H * .3, Math.min(W * .24, m * .34), {kind:'year', hue:['gold', 'ivory'], wait:.5, snd:() => boom()}); for (let i = 0; i < 6; i++) fire(rnd(.1, .9) * W, rnd(.12, .5) * H, m * rnd(.12, .2), {wait:.2 + i * .35, snd:i % 2 ? () => boom(.5) : null}); };
/* fireworks over any page for a while */
function show(n = 9, o = {}){ if (calm()) return; const m = Math.min(W, H * 1.2); for (let i = 0; i < n; i++) fire(rnd(.08, .92) * W, rnd(.12, .55) * H, m * rnd(.12, .22), {wait:i * .32 + rnd(0, .2), kind:i % 4 === 2 && FORM.n ? one(['n', 'k', 'q', 'r']) : null, snd:o.loud && i % 2 === 0 ? () => boom(.55) : null}); }

/* ---------- effects in games: confetti where a piece is taken, sparks at a check, a show for a mate or a win. A lost game gets one
   tired horn and three pieces of confetti ---------- */
const spot = sq => { const e = sq && document.querySelector(`#board [data-sq="${sq}"]`), r = e && e.getBoundingClientRect(); return r && r.width ? r : null; };
function onMove(d){ if (!X || !d || d.back || calm()) return; const r = spot(d.to); if (!r) return; const x = r.left + r.width / 2, y = r.top + r.height / 2;
  if (d.mate) { show(7); toss(x, y, 40, r.width * 7); return; } if (d.check) { const k = document.querySelector('#board .sq.chk, #board .sq.check'), q = k ? k.getBoundingClientRect() : r; fire(q.left + q.width / 2, q.top + q.height * .3, r.width * .95, {up:0, kind:'ring', hue:['red', 'gold']}); }
  if (d.taken) toss(x, y, 22, r.width * 5, {w:Math.max(3, r.width * .1), h:Math.max(2, r.width * .07)}); }
function onEnd(d){ if (!X || !d) return; const res = d.result; if (res === 'win') { show(12, {loud:true}); toss(W * .06, H * .9, 60, H * 1.5, {wide:.5}); toss(W * .94, H * .9, 60, H * 1.5, {wide:.5}); setTimeout(() => horn(), 700); } else if (res === 'loss') { setTimeout(() => { horn(true); toss(W * .5, H * .2, 3, 120); }, 900); } else toss(W * .5, H * .3, 30, H * .6); }

/* ---------- the clock: how long until midnight where the visitor is, ten large numbers at the end, and then the show ---------- */
const two = n => String(n).padStart(2, '0'), say = () => { const s = Math.ceil(left() / 1000); if (s <= 0) return ''; const d = Math.floor(s / 86400), t = `${two(Math.floor(s / 3600) % 24)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; return d ? `${d} ${d === 1 ? 'day' : 'days'} ${t}` : t; };
let tk = 0, was = null, shown = '';
function tick(){
  clearTimeout(tk); if (!X) return; if (!in_()) return void stop(); const ms = left(), t = say(); tk = setTimeout(tick, ms > 0 ? ms % 1000 + 4 : 60000);
  if (t !== shown || was === null) { shown = t; document.querySelectorAll('.ny-say,.ny-chip').forEach(e => { const b = e.querySelector('b'), s = e.querySelector('span'); const h = t ? String(YEAR) : 'Happy New Year'; if (b.textContent !== h) b.textContent = h; s.textContent = t; s.hidden = !t; }); }
  const n = Math.ceil(ms / 1000); if (ms > 0 && n <= 10 && !document.hidden && !calm() && !root.classList.contains('ld-on')) { big = {n, t:performance.now()}; const a = ctx(); if (a && a.c.state === 'running') tn(a, a.c.currentTime + .01, 880, 860, .12, .16, 'triangle'); wake(); }
  if (was > 0 && ms <= 0) midnight(); was = ms;
}
function count(now){ const u = (now - big.t) / 1000; if (u >= 1) { big = null; return; } const z = Math.min(W, H) * .5, k = 1 + .5 * Math.pow(1 - clamp(u / .25), 3); cx.save(); cx.globalAlpha = Math.min(1, u * 8, (1 - u) * 3); cx.translate(W / 2, H * .46); cx.scale(k, k); cx.font = FACE.replace('100px', z + 'px'); cx.textAlign = 'center'; cx.textBaseline = 'middle'; const g = cx.createLinearGradient(0, -z * .4, 0, z * .4); g.addColorStop(0, '#FFF3CF'); g.addColorStop(.5, '#E2B25A'); g.addColorStop(1, '#7C4E1C'); cx.lineWidth = z * .035; cx.lineJoin = 'round'; cx.strokeStyle = '#0A1024'; cx.strokeText(big.n, 0, 0); cx.fillStyle = g; cx.fillText(big.n, 0, 0); cx.restore(); }
function midnight(){ store_('ch.ny27', '1'); big = null; const a = ctx(), live = a && a.c.state === 'running', quiet = GAMES.includes(here); if (live) { for (let i = 0; i < 3; i++) for (const [m, v] of [[1, .22], [2.4, .08], [3.9, .04]]) tn(a, a.c.currentTime + .05 + i * 1.1, 196 * m, 196 * m, 2.4, v); if (!quiet) setTimeout(() => { if (X) { line = 0; sing(true); } }, 3000); }
  finale(); for (let r = 0; r < (quiet ? 1 : 5); r++) setTimeout(() => { if (X) { show(8); toss(W * .06, H * .9, 50, H * 1.5, {wide:.5}); toss(W * .94, H * .9, 50, H * 1.5, {wide:.5}); if (r === 2) finale(); } }, 1800 + r * 2600); }

/* ---------- on and off ---------- */
const move = e => { if (e.pointerType === 'touch') return; if (mx != null) gust = Math.max(-140, Math.min(140, gust + (e.clientX - mx) * .4)); mx = e.clientX; };
/* a press on the open sky sends a rocket there */
const press = e => { if (!onHome() || calm() || e.target.closest('a,button,input,summary')) return; const c = document.getElementById('film-cv'), b = c && c.getBoundingClientRect(); if (!b || e.clientY - b.top > b.height * .62 || CINE.letters().some(l => e.clientX - b.left >= l.x && e.clientX - b.left <= l.x + l.w && e.clientY - b.top >= l.y && e.clientY - b.top <= l.y + l.h)) return; fire(e.clientX, e.clientY, Math.min(W, H) * rnd(.16, .24), {home:true, y0:H * .8, up:.55, snd:() => boom(.7)}); FW[FW.length - 1].home = true; };
function where(m){ here = m; if (!X) return; const h = m === 'home'; root.classList.toggle('nyh', h); if (!h) { CUT = null; FW = FW.filter(f => !f.home); } if (bg) bg.hidden = h; if (fx) size(); if (h) nextAt = performance.now() + 900; wake(); }
const back = () => { if (X && !in_()) stop(); else if (!document.hidden) { tick(); wake(); } };
function start(){
  if (X) return; X = {}; film = document.querySelector('.film'); here = typeof mode !== 'undefined' ? mode : 'home'; root.classList.add('ny'); forms();
  const say = document.createElement('p'); say.className = 'ny-say'; say.innerHTML = '<b></b> <span></span>'; const c = document.querySelector('#hero-say .cta'); if (c) c.before(say);
  const chip = document.createElement('p'); chip.className = 'ny-chip'; chip.innerHTML = '<b></b> <span></span>'; const x = document.getElementById('xp'); if (x) x.before(chip); X.el = [say, chip];
  bg = document.createElement('canvas'); bg.id = 'ny-bg'; bg.setAttribute('aria-hidden', 'true'); document.body.prepend(bg); bx = bg.getContext('2d'); X.el.push(bg);
  document.querySelectorAll('.film .pb-m>span').forEach(e => { const h = document.createElement('i'); h.className = 'ny-hat'; e.appendChild(h); X.el.push(h); });
  if (!calm()) { fx = document.createElement('canvas'); fx.id = 'ny-fx'; fx.setAttribute('aria-hidden', 'true'); document.body.appendChild(fx); cx = fx.getContext('2d'); X.el.push(fx); addEventListener('pointermove', move, {passive:true}); if (film) film.addEventListener('click', press); }
  popOn(); X.sz = () => { size(); paintBg(); wake(); }; addEventListener('resize', X.sz); document.addEventListener('visibilitychange', back); size(); paintBg(); where(here); was = null; tick(); bgTick();
  if (!X0) { X0 = true; LX.on('mode', d => d && where(d.mode)); LX.on('theme', () => setTimeout(paintBg)); LX.on('board:move', onMove); LX.on('game:end', onEnd); LX.on('vx:end', d => onEnd({result:d.winner === 0 ? 'win' : d.winner === 1 ? 'loss' : 'draw'})); LX.on('puzzle:done', d => { if (X && d && d.grade !== 'fail') { const r = document.getElementById('board').getBoundingClientRect(); if (r.width) { toss(r.left, r.bottom, 26, r.height * 1.2, {wide:.5}); toss(r.right, r.bottom, 26, r.height * 1.2, {wide:.5}); } } }); }
  /* the first visit after midnight gets the show too */
  if (left() <= 0 && !store_('ch.ny27') && here === 'home') { store_('ch.ny27', '1'); const t = setInterval(() => { if (!X) return clearInterval(t); if (document.getElementById('ld') || document.querySelector('dialog[open]')) return; clearInterval(t); setTimeout(() => { if (X) { finale(); show(6); } }, 1400); }, 300); }
}
let X0 = false;
function stop(){ if (!X) return; const x = X; X = null; NY.on = false; clearTimeout(tk); clearTimeout(bT); cancelAnimationFrame(raf); raf = 0; root.classList.remove('ny', 'nyh'); x.el.forEach(e => e.remove()); removeEventListener('resize', x.sz); removeEventListener('pointermove', move); document.removeEventListener('visibilitychange', back); if (film) film.removeEventListener('click', press); fx = bg = CUT = big = bF = null; FW = []; AIR = []; FL = []; popOff(); CINE.dress(null); LX.emit('season', {on:false}); }
window.NY = {on:true, foil:true, sky:'#050A18', scenes, seq, mask, letter, over, begin:() => { CUT = null; }, start, stop, show, finale, get air(){ return {fw:FW.length, conf:AIR.length, loose:FL.length, few, cut:!!CUT, line, big:big && big.n, run:!!raf, bg:!!bF}; }};
if (window.CINE) { CINE.dress(window.NY); start(); LX.emit('season', {on:true}); }   // the page was already open when the season began
})();
