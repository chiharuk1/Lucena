/* ================= Christmas on Home =================
   On until 26 December 2026, 13:00 in Japan (XMAS_END in index.html); after that Home is its usual self again, also in a page that
   stays open. film/cine.js draws the film and asks this file for its pictures and for what hangs on the words: snow, a string of
   lights, baubles, a hat. What moves all the time (snowfall, the twinkling, the sleigh) lives on a canvas of its own, so the big
   picture behind it is only drawn again when it has to be. Pictures: film/x-*, modelled and rendered for this site. */
(() => {
const END = window.XMAS_END || 0; if (!(Date.now() < END)) return;
const root = document.documentElement, RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)'); } catch(e){ return {matches:false}; } })(), calm = () => RM.matches;
const clamp = v => Math.max(0, Math.min(1, v)), rnd = (a, b) => a + Math.random() * (b - a), mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const N = 16, IM = {}; let X = null;
const still = k => ({m:'x-' + k, still:`film/x-${k}.jpg`});
/* gap: a word may part around a piece, or (all its letters before the gap) end at the left of one */
const scenes = [
  {word:'Lucena', by:.50, seq:'x-hero', n:N, a:'film/x-hero-a.jpg', b:'film/x-hero-b.jpg', gap:[6, .945, 1], fx:.70},
  {word:'Play', by:.50, ...still('play'), gap:[2, .56, .655], fx:.5},
  {word:'Solve', by:.50, ...still('solve'), gap:[1, .37, .52], fx:.36},
  {word:'Duel', by:.50, ...still('duel'), gap:[1, .465, .59], fx:.56},
  {word:'Learn', by:.50, ...still('learn'), gap:[5, .845, 1], fx:.66}
];
/* the 16 masks of the opening share one picture, six in a row */
const cut = []; function mask(n, k, img){ if (n !== 'x-hero') return img(`film/m-${n}.webp`); const a = img('film/m-x-hero.webp'); return cut[k] || (cut[k] = {src:a, at:[k % 6 * 480, (k / 6 | 0) * 270, 480, 270], naturalWidth:480, naturalHeight:270, get ok(){ return a.ok; }}); }

/* ---------- cut-outs: presents, baubles, a hat, a cane, a star and the sleigh, all on one picture ---------- */
const NAMES = ['gift1', 'gift2', 'gift3', 'gift4', 'gift5', 'baub1', 'baub2', 'baub3', 'baub4', 'hat', 'cane', 'star'];
const bits = new Image(); bits.onload = () => { NAMES.forEach((n, i) => { const c = mk(200, 200); c.getContext('2d').drawImage(bits, i % 6 * 200, (i / 6 | 0) * 200, 200, 200, 0, 0, 200, 200); c.complete = true; c.naturalWidth = 200; IM[n] = c; }); IM.sleigh = mk(900, 375); IM.sleigh.getContext('2d').drawImage(bits, 0, 400, 1200, 500, 0, 0, 900, 375); if (window.CINE) CINE.redraw(); }; bits.src = 'film/x-bits.webp';

/* ---------- snow on the letters. It settles on every edge that faces up: the letter moved up a little, minus the letter itself.
   It grows in steps, and pressing a letter shakes it off ---------- */
const FACE = '700 100px UnifrakturCook', CAP = {}, FELL = {}, STEPS = 5, noise = (x, s) => .5 + .5 * Math.sin(x * .061 + s * 2.1) * Math.sin(x * .023 + s * 5.3) + .12 * Math.sin(x * .19 + s);
function cap(ch, fs, lv, key){
  const id = key + ch, o = CAP[id]; if (o && o.lv === lv && o.fs === fs) return o; if (!lv) return null;
  const pad = Math.ceil(fs * .12), font = FACE.replace('100px', fs + 'px'), g = mk(4, 4), q = g.getContext('2d'); q.font = font; const w = Math.ceil(q.measureText(ch).width) + 2 * pad, h = Math.ceil(fs * 1.2) + pad; g.width = w; g.height = h;
  q.font = font; q.fillStyle = '#F3F7FD'; q.fillText(ch, pad, pad + fs * .9); const c = mk(w, h), x = c.getContext('2d'), T = fs * .062 * lv / STEPS, sd = key.charCodeAt(2) || 1, st = 3;
  for (let i = 0; i < w; i += st) x.drawImage(g, i, 0, st, h, i, -T * (.35 + .75 * noise(i * 300 / fs, sd)), st, h);
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < w; i += st) x.drawImage(g, i, 0, st, h, i, T * (.18 + .3 * noise(i * 420 / fs + 40, sd + 3)), st, h);
  q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(136,160,204,.62)'; q.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-atop'; x.drawImage(g, 0, -T * .12);   // the shaded underside
  return CAP[id] = {c, lv, fs, pad};
}
const level = id => { const t = FELL[id]; return calm() ? STEPS : t == null ? 0 : Math.max(0, Math.min(STEPS, Math.floor((performance.now() - t) / 1500))); };
/* a letter in its gold with the snow on it, kept as one picture and only made again when the snow has grown */
const LT = {}; let dm = 0;
function letter(x, ch, fs, X0, Y0, k, i, d){
  const id = k + ':' + i; if (FELL[id] == null) FELL[id] = performance.now() - (k ? 4500 : 0) - i * 240;   // not all at once
  if (d > dm) dm = d; const f = Math.round(fs / d * dm), lv = level(id); let o = LT[id];
  if (!o || o.f !== f || o.lv !== lv) { const pad = Math.ceil(f * .12), c = o && o.f === f ? o.c : mk(4, 4), q = c.getContext('2d'), font = FACE.replace('100px', f + 'px'); q.font = font; c.width = Math.ceil(q.measureText(ch).width) + 2 * pad; c.height = Math.ceil(f * 1.32) + pad; q.font = font; const y = pad + f * .95, g = q.createLinearGradient(0, y - f * .78, 0, y + f * .1); g.addColorStop(0, '#E2C8A2'); g.addColorStop(.55, '#B98654'); g.addColorStop(1, '#6A4022'); q.fillStyle = g; q.fillText(ch, pad, y);
    const e = Math.min(260, f), s = cap(ch, e, lv, id), z = f / e; if (s) q.drawImage(s.c, pad - s.pad * z, y - (s.pad + e * .9) * z, s.c.width * z, s.c.height * z); o = LT[id] = {c, f, lv, pad, y}; }
  const z = fs / f; x.drawImage(o.c, X0 - o.pad * z, Y0 - o.y * z, o.c.width * z, o.c.height * z);
}
let grown = ''; setInterval(() => { if (!X || document.hidden || !live()) return; const k = Object.keys(FELL).map(level).join(''); if (k !== grown) { grown = k; CINE.redraw(); } }, 240);

/* ---------- the string of lights: it rests on the letters and sags between them. The bulbs are drawn with the word, so the pieces
   stand in front of them; their light is on the canvas on top ---------- */
const HUE = [[255, 214, 150], [255, 70, 52], [255, 190, 90], [70, 214, 120]], glowOf = {}; let BULBS = [];
const glow = c => { if (glowOf[c]) return glowOf[c]; const g = mk(64, 64), x = g.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32), h = HUE[c].join(','); r.addColorStop(0, `rgba(${h},.95)`); r.addColorStop(.12, `rgba(${h},.6)`); r.addColorStop(.4, `rgba(${h},.16)`); r.addColorStop(1, `rgba(${h},0)`); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return glowOf[c] = g; };
const probe = mk(96, 54), px = probe.getContext('2d', {willReadFrequently:true}), tops = {};
function top(x, ch){ if (tops[ch]) return tops[ch]; const f = x.font; x.font = FACE; const m = x.measureText(ch); tops[ch] = {h:m.actualBoundingBoxAscent / 100, w:m.width / 100}; x.font = f; return tops[ch]; }
const HAT = {L:[.47, .90, -.30, .56], P:[.34, .93, -.22, .52], S:[.52, .97, -.10, .56], D:[.42, .95, -.18, .56]};   // where the hat sits on each capital: across, up, tilt, size
/* the wire and its bulbs, drawn once for each size of a word and kept: they only move along with it */
const STR = new Map();
function garland(x, o){
  const n = o.word.length, fs = o.fs, key = o.k + ':' + (IM.hat && o.show >= 1 ? 'h' : '') + fs.toFixed(1) + ':' + Math.round(o.xs[n - 1] - o.xs[0]); let g = STR.get(key); if (g) return g;
  const P = [], w0 = o.xs[0], X = o.xs.map(v => v - w0), pad = fs * .4;
  for (let i = 0; i < n; i++) { const t = top(x, o.word[i]); P.push([X[i] + t.w * fs * (i ? .5 : .80), -t.h * fs * (i ? .90 : .80)]); }
  const l = top(x, o.word[n - 1]); P.unshift([-fs * .16, -fs * .34]); P.push([X[n - 1] + l.w * fs * 1.12, -fs * .30]);
  const W = []; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), sag = Math.min(fs * .17, L * .22), m = Math.max(6, Math.round(L / (fs * .03))); for (let j = 0; j < m; j++) { const t = j / m; W.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)]); } } W.push(P[P.length - 1]);
  const c = mk(Math.ceil(X[n - 1] + l.w * fs * 1.12 + 2 * pad), Math.ceil(fs * 1.75)), q = c.getContext('2d'), oy = fs * 1.35; q.translate(pad, oy);
  q.lineWidth = Math.max(1, fs * .0085); q.strokeStyle = '#14261B'; q.lineJoin = 'round'; q.beginPath(); W.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.stroke();
  let run = 0, next = fs * .05, k = 0; const r = fs * .0145, B = [];
  for (let i = 1; i < W.length; i++) { run += Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]); if (run < next) continue; next += fs * .125; const h = k++ % 4, a = Math.atan2(W[i][1] - W[i - 1][1], W[i][0] - W[i - 1][0]) + (k % 2 ? .22 : -.22); B.push([W[i][0] - Math.sin(a) * r * 1.9, W[i][1] + Math.cos(a) * r * 1.9, h, a]); }
  q.globalCompositeOperation = 'lighter'; for (const b of B) { const z = fs * .26; q.globalAlpha = .34; q.drawImage(glow(b[2]), b[0] - z / 2, b[1] - z / 2, z, z); } q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1;
  for (const [bx, by, h, a] of B) { q.save(); q.translate(bx, by); q.rotate(a); q.fillStyle = '#1D3324'; q.fillRect(-r * .55, -r * 2, r * 1.1, r * 1.1); q.fillStyle = `rgb(${HUE[h]})`; q.beginPath(); q.ellipse(0, r * .25, r * .95, r * 1.55, 0, 0, 7); q.fill(); q.fillStyle = 'rgba(255,252,240,.92)'; q.beginPath(); q.ellipse(0, r * .3, r * .45, r * .85, 0, 0, 7); q.fill(); q.restore(); }
  const hat = IM.hat && o.show >= 1; if (hat) { const t = top(x, o.word[0]), v = HAT[o.word[0]] || HAT.L, z = fs * v[3]; q.translate(t.w * fs * v[0], -t.h * fs * v[1]); q.rotate(v[2]); q.drawImage(IM.hat, -z * .63, -z * .735, z, z); }
  g = {c, pad, oy, B, P, hat}; STR.set(key, g); if (STR.size > 8) STR.delete(STR.keys().next().value); return g;
}
let seenT = 0, seenV = null, seenK = '';
function over(x, o){
  const n = o.word.length, fs = o.fs, on = clamp(o.show * 1.7 - .7); BULBS = []; if (on <= 0) return;
  const first = o.xs[0], g = garland(x, o), P = g.P.map(p => [p[0] + first, p[1] + o.y]); x.globalAlpha = on; x.drawImage(g.c, first - g.pad, o.y - g.oy);
  /* baubles on short threads, swinging a little when the camera moves */
  const sw = calm() ? 0 : (o.M.tx - o.M.x) * -.35 * o.M.k; [[1, 'baub3'], [Math.max(2, n - 2), 'baub1'], [n > 5 ? 3 : -1, 'baub2']].forEach(([i, b], q) => { if (i < 1 || i >= n || !IM[b]) return; const a = P[i], c = P[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]), z = fs * (q === 1 ? .25 : .20), bx = (a[0] + c[0]) / 2, by = (a[1] + c[1]) / 2 + Math.min(fs * .17, L * .22), th = fs * (.05 + .05 * q);
    x.save(); x.translate(bx, by); x.rotate(sw * (1 + q * .3)); x.lineWidth = Math.max(1, fs * .004); x.strokeStyle = 'rgba(233,196,128,.9)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, th + z * .12); x.stroke(); x.drawImage(IM[b], -z / 2, th, z, z); x.restore(); });
  /* a hat on the first letter; it waits until the L of the loading screen has landed */
  if (IM.hat && !g.hat) { const t = top(x, o.word[0]), q = HAT[o.word[0]] || [.5, .95, -.2, .5], z = fs * q[3], u = calm() ? 1 : clamp((on - .55) / .45), e = 1 - Math.pow(1 - u, 3); x.save(); x.globalAlpha = u; x.translate(first + t.w * fs * q[0], o.y - t.h * fs * q[1] - (1 - e) * fs * .5); x.rotate(q[2] - (1 - e) * .5); x.drawImage(IM.hat, -z * .63, -z * .735, z, z); x.restore(); }
  if (on < .98) return;
  /* which bulbs stand behind a piece: looked up now and then, not in every picture of a movement */
  const now = performance.now(), key = o.k + ':' + g.B.length; if (key !== seenK || now - seenT > 160) { seenT = now; seenK = key; let D = null; if (o.clear) { px.clearRect(0, 0, 96, 54); o.clear(px, 96, 54); try { D = px.getImageData(0, 0, 96, 54).data; } catch(e){} }
    seenV = g.B.map(b => { const i = Math.floor(clamp((b[0] + first) / o.W) * 95.9), j = Math.floor(clamp((b[1] + o.y) / o.H) * 53.9); return D ? 1 - D[(j * 96 + i) * 4 + 3] / 255 : 1; }); }
  g.B.forEach((b, i) => { if (seenV[i] > .3) BULBS.push([(b[0] + first) / o.d, (b[1] + o.y) / o.d, b[2], seenV[i], fs / o.d]); });
}

/* ---------- a letter pressed: presents, and the next line of Jingle Bells (James Pierpont, 1857), played here on small bells ---------- */
const C4 = 523.25, HZ = {C:C4, D:C4 * 1.12246, E:C4 * 1.25992, F:C4 * 1.33484, G:C4 * 1.49831}, LINES = ['E1E1E2', 'E1E1E2', 'E1G1C1.5D.5E4', 'F1F1F1.5F.5F1E1E1E.5E.5', 'E1D1D1E1D2G2', 'E1E1E2', 'E1E1E2', 'E1G1C1.5D.5E4', 'F1F1F1.5F.5F1E1E1E.5E.5', 'G1G1F1D1C4'].map(l => [...l.matchAll(/([A-G])([\d.]+?)(?=[A-G]|$)/g)].map(m => [HZ[m[1]], +m[2]]));
let line = 0, bus = null;
function chime(a, t, f, v, to){ const c = a.c; [[1, 1, 1.1], [2, .32, .7], [3.01, .16, .45], [5.43, .10, .22]].forEach(([m, l, d]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * l, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(to); o.start(t); o.stop(t + d + .02); }); }
let hiss = null; function shake(a, t, v, to){ const c = a.c; if (!hiss || hiss.sampleRate !== c.sampleRate) { hiss = c.createBuffer(1, c.sampleRate * .16, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) { const u = i / c.sampleRate; d[i] = (Math.sin(u * 6.283 * 6200) + Math.sin(u * 6.283 * 7430) + Math.sin(u * 6.283 * 8870) + (Math.random() - .5) * 1.6) * .25 * Math.exp(-u * 34) * Math.min(1, u * 900); } } const s = c.createBufferSource(), g = c.createGain(); s.buffer = hiss; g.gain.value = v; s.connect(g); g.connect(to); s.start(t); }
function jingle(){
  const n = line; line = (line + 1) % LINES.length; const a = window.SND && SND.pack() !== 'off' && SND.vol() > 0 && SND.ctx(); if (!a) return n;
  const c = a.c, t0 = c.currentTime + .02, B = .21; if (bus) { try { bus.gain.setTargetAtTime(.0001, c.currentTime, .03); } catch(e){} } bus = c.createGain(); bus.gain.value = 1; bus.connect(a.out);
  let t = t0; for (const [f, l] of LINES[n]) { chime(a, t, f, .20, bus); if (l >= 2) chime(a, t, f * .749, .07, bus); t += l * B; } for (let i = 0, k = Math.round((t - t0) / B * 2); i < k; i++) shake(a, t0 + i * B / 2, i % 2 ? .10 : .22, bus); return n;
}
const POPS = ['gift1', 'gift3', 'gift2', 'baub1', 'gift4', 'star', 'gift5', 'baub3', 'cane', 'gift1', 'baub2'];
let P0 = null; function popOn(){ const p = CINE.POP; if (!P0) P0 = {make:p.make, sound:p.sound, n:p.n, big:p.big}; p.art = null; p.big = 2.1; p.n = 12;
  p.make = () => IM.gift1 ? POPS.map(n => IM[n]) : [];
  p.sound = (i, l) => { const id = l.k + ':' + i; FELL[id] = performance.now() + 500; if (!calm()) burst(l.x + l.w / 2, l.y + l.h * .3, 26, l.fs); if (jingle() === LINES.length - 1) rain(); }; }
function popOff(){ if (P0) { Object.assign(CINE.POP, P0, {art:null, bits:[]}); CINE.POP.n = P0.n; CINE.POP.big = P0.big; } }
/* the last line of the song: it rains presents */
function rain(){ if (calm() || !IM.gift1) return; const w = innerWidth, h = innerHeight; for (let i = 0; i < 44; i++) CINE.POP.bits.push({im:IM[POPS[i % POPS.length]], x:rnd(0, w), y:-rnd(40, h * 1.1), vx:rnd(-30, 30), vy:rnd(0, 60), r:rnd(-1, 1), vr:rnd(-4, 4), s:rnd(.05, .11) * Math.min(w, h * 1.4), t:0, life:3}); }

/* ---------- the air: snow in three depths, moved by the wind of the mouse and by scrolling, the twinkling, flying snow, and now
   and then a sleigh. Everything goes by the clock; a slow computer gets fewer flakes and points, never a slower scene ---------- */
let cv = null, cx = null, W = 0, H = 0, D = 1, raf = 0, last = 0, F = [], PUFF = [], few = 1, slow = 0, wind = 0, gust = 0, mx = null, sy = 0, SL = null, slAt = 0, bottom = 0;
const live = () => !!cv && !document.hidden && typeof mode !== 'undefined' && mode === 'home';
const flake = {}; function dot(kind, dark){ const id = kind + dark; if (flake[id]) return flake[id]; const c = mk(48, 48), x = c.getContext('2d'), h = dark ? '118,146,190' : '244,248,255';
  if (kind === 2) { x.translate(24, 24); x.strokeStyle = `rgba(${h},.95)`; x.lineWidth = 2; x.lineCap = 'round'; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -20); x.moveTo(0, -11); x.lineTo(5.5, -16.5); x.moveTo(0, -11); x.lineTo(-5.5, -16.5); x.moveTo(0, -5.5); x.lineTo(3.6, -9); x.moveTo(0, -5.5); x.lineTo(-3.6, -9); x.stroke(); x.rotate(Math.PI / 3); } }
  else { const g = x.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, `rgba(${h},1)`); g.addColorStop(kind ? .25 : .5, `rgba(${h},${kind ? .55 : .9})`); g.addColorStop(1, `rgba(${h},0)`); x.fillStyle = g; x.fillRect(0, 0, 48, 48); } return flake[id] = c; }
function fill(){ const n = Math.round(Math.min(190, W * H / 6800) * few); while (F.length > n) F.pop(); while (F.length < n) { const u = Math.random(), z = u < .55 ? 0 : u < .9 ? 1 : 2; F.push({z, k:z === 2 ? (Math.random() < .6 ? 2 : 1) : 0, x:Math.random(), y:Math.random(), s:z === 0 ? rnd(1.6, 3.2) : z === 1 ? rnd(3.4, 6) : rnd(11, 20), v:z === 0 ? rnd(22, 38) : z === 1 ? rnd(44, 74) : rnd(84, 130), p:rnd(0, 6.3), a:z === 0 ? rnd(.35, .65) : z === 1 ? rnd(.6, .95) : rnd(.28, .5), r:rnd(0, 6), w:rnd(-.8, .8)}); } }
function size(){ W = innerWidth; H = innerHeight; D = few < .6 ? .5 : few < .8 ? .7 : 1; cv.width = Math.round(W * D); cv.height = Math.round(H * D); fill(); }
function burst(x, y, n, fs){ for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, 0) , v = rnd(.3, 1.5) * fs; PUFF.push({x:x + rnd(-.25, .25) * fs, y:y + rnd(-.1, .1) * fs, vx:Math.cos(a) * v, vy:Math.sin(a) * v * .8, s:rnd(2.5, 8), t:0, l:rnd(.6, 1.3), c:-1}); } if (PUFF.length > 260) PUFF.splice(0, PUFF.length - 260); }
function sleigh(now, s){
  if (!SL) { if (!IM.sleigh || !slAt || now < slAt || scrollY > innerHeight * .5) return; const w = Math.min(430, Math.max(230, W * .30)); SL = {w, h:w * 375 / 900, x:-w * 1.1, y0:H * (W < 700 ? .13 : .15), t:0}; }
  SL.t += s; SL.x += (W * .085 + 80) * s; const p = (SL.x + SL.w) / (W + SL.w), y = SL.y = SL.y0 - Math.sin(p * Math.PI) * H * .045 + Math.sin(SL.t * 1.7) * 5 - scrollY, r = -Math.cos(p * Math.PI) * .07 + Math.sin(SL.t * 1.7 + 1) * .018;
  if (Math.random() < s * 60 * few) PUFF.push({x:SL.x + SL.w * rnd(.02, .3), y:y + SL.h * rnd(.75, .98), vx:rnd(-30, 5), vy:rnd(6, 34), s:rnd(4, 13), t:0, l:rnd(.8, 1.9), c:Math.random() < .75 ? 2 : 0});
  cx.save(); cx.translate(SL.x + SL.w / 2, y + SL.h / 2); cx.rotate(r); cx.drawImage(IM.sleigh, -SL.w / 2, -SL.h / 2, SL.w, SL.h); cx.globalCompositeOperation = 'lighter'; const z = SL.w * .16 * (.85 + .15 * Math.sin(now / 160)); cx.drawImage(glow(1), SL.w * .473 - z / 2, -SL.h * .057 - z / 2, z, z); cx.restore();
  if (SL.x > W + 20) { SL = null; slAt = now + 32000; }
}
function frame(now){
  raf = 0; if (!cv || XMAS.pause) return; if (few < .6 && now - last < 24) { raf = requestAnimationFrame(frame); return; }   // a slow computer: every second picture
  if (Date.now() >= END) return void stop(); if (!live()) { cx.clearRect(0, 0, cv.width, cv.height); return; }
  const gap = now - last; last = now; const s = Math.min(.06, Math.max(.001, gap / 1000)); if (gap > 0 && gap < 400) { slow = slow * .95 + (gap > (few < .6 ? 48 : 27) ? .05 : 0); if (slow > .6 && few > .4) { few = Math.max(.4, few * .7); slow = 0; size(); } }
  const ds = scrollY - sy; sy = scrollY; gust *= Math.pow(.12, s); wind += (9 * Math.sin(now / 5200) + 6 * Math.sin(now / 1900) + gust - wind) * (1 - Math.pow(.02, s));
  cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H); const light = root.dataset.theme === 'light'; if (light || !bottom) { const f = document.querySelector('.film'); bottom = f ? f.getBoundingClientRect().bottom : 0; }
  /* the lights breathe, each in its own time */
  if (BULBS.length && CINE.seen() ) { cx.globalCompositeOperation = 'lighter'; for (let i = 0; i < BULBS.length; i++) { const [x, y, h, v, fs] = BULBS[i], b = Math.pow(.5 + .5 * Math.sin(now / 1000 * (1.3 + (i * 37 % 11) * .11) + i * 2.4), 2), z = fs * (.22 + .20 * b); cx.globalAlpha = v * (.10 + .75 * b); cx.drawImage(glow(h), x - z / 2, y - z / 2, z, z); } cx.globalCompositeOperation = 'source-over'; }
  sleigh(now, s);
  for (const f of F) { const k = f.z + 1; f.y += (f.v * s - ds * .16 * k) / H; f.x += (wind * k * .8 + Math.sin(now / 1000 * .9 + f.p) * 7 * k) * s / W; if (f.y > 1.05 || f.y < -.05) { f.x = Math.random(); f.y = ((f.y + .05) % 1.1 + 1.1) % 1.1 - .05; } if (f.x > 1.03) f.x -= 1.06; else if (f.x < -.03) f.x += 1.06;
    const x = f.x * W, y = f.y * H, d = f.s * 2, im = dot(f.k, light && y > bottom ? 1 : 0); cx.globalAlpha = f.a; if (f.k === 2) { const r = f.r + now / 1000 * f.w, a = Math.cos(r) * D, b = Math.sin(r) * D; cx.setTransform(a, b, -b, a, x * D, y * D); cx.drawImage(im, -d / 2, -d / 2, d, d); cx.setTransform(D, 0, 0, D, 0, 0); } else cx.drawImage(im, x - d / 2, y - d / 2, d, d); }
  if (PUFF.length) { PUFF = PUFF.filter(p => (p.t += s) < p.l); for (const p of PUFF) { p.vy += (p.c < 0 ? 520 : 16) * s; p.vx *= Math.pow(.3, s); p.x += p.vx * s; p.y += p.vy * s - ds; const u = 1 - p.t / p.l; if (p.c < 0) { cx.globalAlpha = u; cx.drawImage(dot(0, 0), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); } else { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = u * (.6 + .4 * Math.sin(p.t * 22 + p.x)); const z = p.s * (1 + u); cx.drawImage(glow(p.c), p.x - z, p.y - z, z * 2, z * 2); cx.globalCompositeOperation = 'source-over'; } } }
  cx.globalAlpha = 1; raf = requestAnimationFrame(frame);
}
const go = () => { if (cv && !raf && live()) { last = performance.now(); sy = scrollY; raf = requestAnimationFrame(frame); } };
/* a press on the sleigh drops presents from it */
const hit = e => { if (!SL || e.clientX < SL.x || e.clientX > SL.x + SL.w || e.clientY < SL.y || e.clientY > SL.y + SL.h || e.target.closest('a,button,input')) return; e.stopPropagation(); jingle(); for (let i = 0; i < 9; i++) CINE.POP.bits.push({im:IM[POPS[i]], x:SL.x + SL.w * rnd(.1, .4), y:SL.y + SL.h * .6, vx:rnd(-90, 160), vy:rnd(-160, 20), r:rnd(-1, 1), vr:rnd(-6, 6), s:SL.w * rnd(.10, .16), t:0, life:2.4}); CINE.redraw(); };
const move = e => { if (mx != null && e.pointerType !== 'touch') gust = Math.max(-150, Math.min(150, gust + (e.clientX - mx) * .5)); mx = e.clientX; };

/* ---------- on and off ---------- */
const home = () => { const on = !!X && typeof mode !== 'undefined' && mode === 'home'; root.classList.toggle('xm', on); if (cv) cv.hidden = !on; if (on) { slAt = slAt || performance.now() + 6500; bottom = 0; go(); } };
function start(){
  root.classList.add('xm'); const f = document.querySelector('.film'); popOn();
  const p = document.createElement('p'); p.className = 'xm-say'; p.innerHTML = '<b>Merry Christmas</b><span>Press a letter to open it</span>'; const c = document.querySelector('#hero-say .cta'); if (c) c.before(p); X.say = p;
  document.querySelectorAll('.film .pb-m>span,.film .pb.mate .pb-t').forEach(e => { const h = document.createElement('i'); h.className = 'xm-hat'; e.appendChild(h); });
  if (!calm()) { cv = document.createElement('canvas'); cv.id = 'xm-cv'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); cx = cv.getContext('2d'); size(); addEventListener('resize', size); document.addEventListener('visibilitychange', go); addEventListener('pointermove', move, {passive:true}); if (f) f.addEventListener('click', hit, true); }
  const list = document.querySelector('#home .quick'); if (list && 'IntersectionObserver' in window) new IntersectionObserver(es => root.classList.toggle('xm-list', es[es.length - 1].isIntersecting)).observe(list);   // what cannot be seen does not blink
  LX.on('mode', home); home(); setTimeout(check, Math.min(2e9, END - Date.now() + 200)); document.addEventListener('visibilitychange', check);
}
const check = () => { if (X && Date.now() >= END) stop(); };
function stop(){
  if (!X) return; const x = X; X = null; XMAS.on = false; root.classList.remove('xm'); root.classList.remove('xmas'); if (x.say) x.say.remove(); document.querySelectorAll('.xm-hat').forEach(e => e.remove());
  if (cv) { cancelAnimationFrame(raf); raf = 0; removeEventListener('resize', size); removeEventListener('pointermove', move); const f = document.querySelector('.film'); if (f) f.removeEventListener('click', hit, true); cv.remove(); cv = null; } BULBS = []; F = []; PUFF = []; SL = null; popOff(); CINE.dress(null);
}
X = {}; window.XMAS = {on:true, sky:'#060B14', scenes, mask, letter, over, start, stop, get air(){ return {n:F.length, few, sleigh:SL, bulbs:BULBS.length, puff:PUFF.length, line}; }, sleigh(){ slAt = 1; }};
})();
