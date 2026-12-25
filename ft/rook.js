/* ================= the ROOOK moment =================
   Game Review: stepping onto a brilliant rook sacrifice (a rook move Game Review marks brilliant, so the rook was left
   where it can be taken) turns the board into 3D. The board tilts back and slowly turns, carved pieces grow out of the
   flat ones (ft/rook3d.js), the rook leaps into the air under a "ROOOOOOOOK!" title and slams down on the K: a flash, a
   shockwave across the board, and every other piece hops. The sound is an original synthesized shout and fanfare
   (SND.rook in ft/sound.js), timed to SND.ROOK_AT. A click, tap or key skips it; stepping to another move ends it. With
   reduced motion only a glow on the square and the title fade in and out. The ROOOOOOOOK badge (ft/achievements.js)
   counts these from 'review:done'.
   More often than not the moment has a joke in it (VAR): the rook bounces like a rubber ball, lands as a giant and flattens
   everyone, starts a dance, has the O's watching it, or forgets to come down.
   Everything goes through one camera (cam, proj): the board gets it as a CSS transform and the 3D pieces as numbers, so
   they stand exactly on their squares. Without WebGL, or with a piece set that is not chess pieces, the flat pieces
   stand up as cut-outs instead. */
(() => {
const DLY = 200;                      // the move's own slide (BFX.ms, 180) lands first
const TILT = 53, ORBIT = [-9, 6];     // degrees
const TM = {tilt:620, rise0:240, rise1:860, out:2450, down0:2620, end:3250, grow:360, sink:380, fade:150};
const AT = () => (window.SND && SND.ROOK_AT) || {shout:.3, hit:1.4};
const TSH = () => AT().shout * 1000 + 20, THIT = () => AT().hit * 1000 + 20, TK = () => THIT() - 50;
const SKIP = 220, OS = 8;
let cur = null, pend = 0, last = {data:null, i:-1};

const isRook = m => !!m && m.cls === 'brilliant' && m.piece === 'r';
const calmNow = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };
const c01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const eOut = x => 1 - (1 - x) ** 3;
const eIO = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
const backOut = x => { const a = 1.70158; return 1 + (a + 1) * (x - 1) ** 3 + a * (x - 1) ** 2; };

function tiltAt(t){
  if (t <= 0) return 0;
  if (t < TM.tilt) return eOut(t / TM.tilt);
  if (t < TM.out) return 1;
  return t < TM.end ? 1 - eIO((t - TM.out) / (TM.end - TM.out)) : 0;
}
function orbitAt(t){
  if (t < TM.tilt) return ORBIT[0] * eOut(c01(t / TM.tilt));
  if (t < TM.out) return ORBIT[0] + (ORBIT[1] - ORBIT[0]) * eIO((t - TM.tilt) / (TM.out - TM.tilt));
  return ORBIT[1] * (1 - eIO(c01((t - TM.out) / (TM.end - TM.out))));
}
/* the rook: up with a spring, a moment in the air while the O's stretch, then down hard on the K. 0 on the board, 1 at the top */
const FALL = 150;
const VAR = ['ball', 'giant', 'dance', 'eyes', 'late'], LATE = 720, BEAT = 230, HOPS = [[400, .7], [300, .42], [210, .22], [140, .1]];
let seen = [];
function vary(){ if (Math.random() < .3) return ''; const f = VAR.filter(v => !seen.includes(v)), v = f[Math.floor(Math.random() * f.length)]; seen = [v, ...seen].slice(0, 2); return v; }
function riseAt(t, v){
  const h = THIT();
  if (v === 'late' && t >= h - FALL) { const L = h + LATE; return t >= L ? 0 : t < L - 110 ? 1 + .03 * Math.sin(t / 45) : 1 - ((t - L + 110) / 110) ** 2; }
  if (v === 'ball' && t >= h) { let q = t - h; for (const [d, z] of HOPS) { if (q < d) return z * 4 * (q / d) * (1 - q / d); q -= d; } return 0; }
  if (t < TM.rise0 || t >= h) return 0;
  if (t < TM.rise1) return backOut((t - TM.rise0) / (TM.rise1 - TM.rise0));
  const top = 1 + .05 * Math.sin((t - TM.rise1) / (h - FALL - TM.rise1) * Math.PI);
  return t < h - FALL ? top : 1 - ((t - h + FALL) / FALL) ** 2;
}
const spinAt = t => eIO(c01((t - TM.rise0) / (THIT() - TM.rise0))) * Math.PI * 2;
/* what is left of the hit: 1 as the rook lands, gone within a second */
const hitAt = (t, at = THIT()) => { const u = (t - at) / 1000; return u < 0 || u > 1 ? 0 : (1 - u) ** 2; };
/* how far a piece d squares from the rook has grown out of the board; they sink back before the board is flat */
const tallAt = (t, d) => t < TM.down0 ? backOut(c01((t - 60 - d * 26) / TM.grow)) : 1 - eIO(c01((t - TM.down0 - 40) / TM.sink));

/* ---------- geometry: everything relative to the frame's padding box, measured while the board is flat ---------- */
function measure(fr, bw, bd){
  const F = fr.getBoundingClientRect(), W = bw.getBoundingClientRect(), D = bd.getBoundingClientRect();
  const ox = F.left + fr.clientLeft, oy = F.top + fr.clientTop, wcx = W.left + W.width / 2, wcy = W.top + W.height / 2;
  return {cx:wcx - ox, cy:wcy - oy, wcx, wcy, h:W.height, sq:D.width / 8, P:Math.max(700, Math.round(D.width * 2.3)), fw:fr.clientWidth, fh:fr.clientHeight};
}
function cam(G, e, ph){
  const s = 1 - .16 * e, th = e * TILT * Math.PI / 180, phi = ph * Math.PI / 180, ty = e * .05 * G.h;
  return {e, ph, s, ty, cp:Math.cos(phi), sp:Math.sin(phi), ct:Math.cos(th), st:Math.sin(th)};
}
/* x, y: a point on the board, px from the board's centre, and z px above it; returns its place in the frame and the perspective scale */
function proj(G, C, x, y, z = 0){
  const X = x * C.s, Y = y * C.s, Z = z * C.s, x1 = X * C.cp - Y * C.sp, y1 = X * C.sp + Y * C.cp, k = 1 / (1 - (y1 * C.st + Z * C.ct) / G.P);
  return [G.cx + x1 * k, G.cy + (y1 * C.ct - Z * C.st + C.ty) * k, k];
}
const tf = (G, C) => C.e < .0005 && Math.abs(C.ph) < .005 ? ''
  : `perspective(${G.P}px) translateY(${C.ty.toFixed(2)}px) rotateX(${(C.e * TILT).toFixed(3)}deg) rotateZ(${C.ph.toFixed(3)}deg) scale(${C.s.toFixed(4)})`;

/* ---------- the 3D pieces: one canvas, made once and kept ---------- */
let R3 = null, cv3 = null, no3 = false;
function gl3(){
  if (R3 && !R3.lost) return R3;
  if (no3 || !window.ROOK3D) return null;
  cv3 = document.createElement('canvas'); cv3.className = 'rk-cv';
  try { R3 = ROOK3D.make(cv3); } catch(e){ R3 = null; }
  if (!R3) no3 = true;
  return R3;
}
/* the men on the board: {sq: {type, color}}, or null when what is on the squares is not a set of chess pieces */
function men(){ try { if (B.set && B.set !== 'classic') return null; const o = {}; for (const el of $('board').querySelectorAll('[data-sq]')) { const m = B.G.get(el.dataset.sq); if (!!m !== !!el.querySelector('.pc')) return null; if (m) o[el.dataset.sq] = m; } return o; } catch(e){ return null; } }

/* ---------- one moment ---------- */
function start(m, v){
  const fr = $('frame'), bw = fr && fr.querySelector('.bwrap'), bd = $('board');
  if (!fr || !bw || !bd || !bd.querySelector(`[data-sq="${m.to}"]`)) return null;
  if (cur) finish(cur);
  const calm = calmNow(), G = measure(fr, bw, bd); v = calm ? '' : v == null ? ROOOK.only == null ? vary() : ROOOK.only : v;
  const run = {m, v, hitT:THIT() + (v === 'late' ? LATE : 0), fr, bw, bd, G, calm, t0:performance.now(), anims:[], rings:[], fired:{}, raf:0, done:false, skip:null, sprites:[], rook:null};
  const ov = run.ov = document.createElement('div');
  ov.className = 'rk-ov' + (calm ? ' calm' : ''); ov.setAttribute('aria-hidden', 'true');
  const word = ['R', ...'O'.repeat(OS), 'K', '!'];
  ov.innerHTML = `<div class="rk-rays"><i></i><b></b></div><div class="rk-fl"></div>`
    + `<div class="rk-t">${word.map(ch => `<span class="rk-l${ch === 'O' ? ' o' : ''}">${ch}${ch === 'O' && v === 'eyes' ? '<i class="rk-ey"><b></b></i>' : ''}</span>`).join('')}</div>`;
  run.rays = ov.querySelector('.rk-rays'); run.flash = ov.querySelector('.rk-fl'); run.title = ov.querySelector('.rk-t');
  run.title.style.fontSize = Math.round(Math.max(26, Math.min(78, G.fw * .1))) + 'px';
  const wc = G.wcx, hc = G.wcy, sqs = [...bd.querySelectorAll('.sq')];
  const at = sq => { const r = sq.getBoundingClientRect(); return [r.left + r.width / 2 - wc, r.top + r.height / 2 - hc]; };
  const rsq = bd.querySelector(`[data-sq="${m.to}"]`), [rx, ry] = at(rsq);
  const set3 = calm ? null : men(), D3 = set3 && set3[m.to] ? gl3() : null;
  if (!D3 && (v === 'giant' || v === 'dance')) run.v = '';
  if (D3) {
    run.gl = D3; run.men = [];
    for (const sq of sqs) { const k = set3[sq.dataset.sq]; if (!k) continue;
      const [x, y] = at(sq), d = Math.hypot(x - rx, y - ry) / G.sq, p = {t:k.type, c:k.color, x, y, d, hop:d * 45, lift:0, grow:1, tall:0, rot:k.type === 'n' ? (x > 0 ? .3 : Math.PI - .3) : 0};
      if (sq.dataset.sq === m.to) { p.hop = null; run.rook = p; } run.men.push(p); }
    /* a little wider than the frame, but never wider than the page */
    const f = fr.getBoundingClientRect(), l = Math.min(G.fw * .07, Math.max(0, f.left)), rr = Math.min(G.fw * .07, Math.max(0, document.documentElement.clientWidth - f.right)), v = G.fh * .06;
    run.cv = {l, t:v}; cv3.style.cssText = `left:${-l}px;top:${-v}px;width:${G.fw + l + rr}px;height:${G.fh + 2 * v}px;opacity:0`;
    D3.size(G.fw + l + rr, G.fh + 2 * v); ov.insertBefore(cv3, run.flash);
  } else if (!calm) {
    for (const sq of sqs) {
      const pc = sq.querySelector('.pc'); if (!pc) continue;
      const [x, y] = at(sq), el = document.createElement('div'), sh = document.createElement('div');
      el.className = 'rk-s'; el.innerHTML = pc.innerHTML; el.style.width = el.style.height = G.sq + 'px';
      sh.className = 'rk-sh'; sh.style.width = G.sq + 'px'; sh.style.height = G.sq + 'px';
      const p = {sq:sq.dataset.sq, x, y, el, sh, hop:Math.hypot(x - rx, y - ry) / G.sq * 45};
      if (p.sq === m.to) { p.hop = null; el.classList.add('rk-r'); run.rook = p; }
      ov.appendChild(sh); ov.appendChild(el); run.sprites.push(p);
    }
    if (!run.rook) return null;
  } else {
    const gl = run.glow = document.createElement('div');
    gl.className = 'rk-gl'; gl.style.width = gl.style.height = G.sq * 2.6 + 'px';
    gl.style.left = G.cx + rx - G.sq * 1.3 + 'px'; gl.style.top = G.cy + ry - G.sq * 1.3 + 'px';
    ov.appendChild(gl);
  }
  /* the title goes to the bottom when the risen rook would sit under it */
  const Cf = cam(G, 1, ORBIT[0]), rp = proj(G, Cf, rx, ry, D3 ? G.sq * .8 : 0);
  run.title.classList.add(rp[1] - G.sq * (D3 ? 1.3 : 1.4) < G.fh * (D3 ? .13 : .3) ? 'bot' : 'top');
  fr.appendChild(ov); document.documentElement.classList.add('rk-on');
  if (!calm) { bd.dataset.rk = D3 ? 'gl' : '1'; bw.style.willChange = 'transform'; }
  cur = run;
  titleIn(run);
  try { if (window.SND && SND.rook) SND.rook({word:an && an.word}); if (run.v) foley(run); } catch(e){}
  addEventListener('pointerdown', onSkip, true); addEventListener('keydown', onSkip, true); addEventListener('resize', onResize);
  if (calm) {
    run.anims.push(run.glow.animate([{opacity:0}, {opacity:1, offset:.1}, {opacity:1, offset:.85}, {opacity:0}], {duration:2600, fill:'forwards'}));
    run.calmT = setTimeout(() => finish(run), 2700);
  } else {
    pose(run, 0, 0, 0, 0);
    run.raf = requestAnimationFrame(loop);
  }
  LX.emit('rook:moment', {sq:m.to, calm, joke:run.v});
  return run;
}

/* the title: R as the shout starts, the O's one by one as it stretches, K and ! on the final hit */
function titleIn(run){
  const L = [...run.title.children], add = a => (run.anims.push(a), a);
  if (run.calm) {
    add(run.title.animate([{opacity:0}, {opacity:1, offset:.12}, {opacity:1, offset:.86}, {opacity:0}], {duration:2400, delay:200, fill:'both'}));
    return;
  }
  const sh = TSH(), k = TK(), step = (k - 80 - (sh + 80)) / OS;
  L.forEach((el, i) => {
    const ch = el.textContent[0];
    if (ch === 'R') add(el.animate([{opacity:0, transform:'translateY(-.45em) scale(1.7)'}, {opacity:1, transform:'none'}], {duration:200, delay:sh, fill:'both', easing:'cubic-bezier(.2,1.4,.4,1)'}));
    else if (ch === 'O') add(el.animate([{opacity:0, transform:'scale(.2,.3)'}, {opacity:1, transform:'scale(1.3,1.12)', offset:.6}, {opacity:1, transform:'none'}], {duration:220, delay:sh + 80 + (i - 1) * step, fill:'both', easing:'ease-out'}));
    else add(el.animate([{opacity:0, transform:'scale(3)'}, {opacity:1, transform:'scale(.88)', offset:.65}, {opacity:1, transform:'none'}], {duration:240, delay:ch === 'K' ? k : k + 50, fill:'both', easing:'cubic-bezier(.3,0,.2,1)'}));
  });
  L.filter(el => el.classList.contains('o')).forEach((el, i) => add(el.animate([{transform:'none'}, {transform:'translateY(-.09em)'}, {transform:'none'}], {duration:520, delay:THIT() + 260 + i * 55, iterations:1, easing:'ease-in-out', composite:'add'})));
  add(run.title.animate([{transform:'none'}, {transform:'scale(1.12) rotate(-2deg)', offset:.35}, {transform:'none'}], {duration:320, delay:THIT(), easing:'ease-out'}));
  add(run.title.animate([{opacity:1, transform:'none'}, {opacity:0, transform:'translateY(-22%) scale(1.06)'}], {duration:300, delay:TM.out, fill:'forwards', easing:'ease-in'}));
}

function loop(){
  const run = cur; if (!run || run.done || run.calm) return;
  const now = performance.now(), t = now - run.t0;
  let e, ph, r;
  if (run.skip) {
    const u = eIO(c01((now - run.skip.t) / SKIP));
    if (u >= 1) return finish(run);
    run.skip.k = 1 - u; e = run.skip.e * (1 - u); ph = run.skip.ph * (1 - u); r = run.skip.r * (1 - u);
  } else {
    if (t >= TM.end) return finish(run);
    e = tiltAt(t); ph = orbitAt(t); r = riseAt(t, run.v);
    events(run, t);
  }
  pose(run, t, e, ph, r);
  run.raf = requestAnimationFrame(loop);
}

function pose(run, t, e, ph, r){
  const {G, bw, bd} = run, C = cam(G, e, ph), live = !run.skip, hit = live ? hitAt(t, run.hitT) * (run.v === 'late' ? .35 : 1) : 0;
  bw.style.transform = tf(G, C);
  bd.style.setProperty('--rk-e', e.toFixed(3));
  if (run.gl) pose3(run, C, t, r, hit); else poseFlat(run, C, t, e, r);
  if (run.v === 'eyes') eyes(run, t);
  if (run.rc) {
    const [x, y, W] = run.rc, R = W * 2.3, a = Math.max(c01(r) * (live ? .85 : .5), hit);
    run.rays.style.transform = `translate(${(x - R).toFixed(2)}px,${(y - R).toFixed(2)}px)`;
    run.rays.style.width = run.rays.style.height = (R * 2).toFixed(1) + 'px';
    run.rays.style.opacity = a.toFixed(3);
  }
}
const LIFT = 1.15;   // squares the rook leaps
/* what a joke does to a piece in 3D: q = time since the landing */
const JOKE = {
  /* squashed a little each time it lands */
  ball(run, p, q, t, me){ if (!me || q < 0) return; let a = 0; for (const [d] of HOPS) { const k = (q - a) / 90; if (k >= 0 && k < 1) { p.tall *= 1 - .32 * Math.sin(k * Math.PI); } a += d; } p.rot = 0; },
  /* a giant comes down, the others go flat and pop back up one by one */
  giant(run, p, q, t, me){ const back = c01((q - 760) / 260); if (me) { p.grow = 1 + 1.5 * (q < 0 ? eIO(c01((t - TM.rise0 - 200) / 700)) : 1 - eIO(back)); return; } if (q < 0) return; const w = p.wait = p.wait || 420 + Math.random() * 480, k = q < 90 ? 1 - q / 90 : q < w ? 0 : backOut(c01((q - w) / 240)); p.tall *= .1 + .9 * k; p.lift = q > w && q < w + 240 ? Math.sin((q - w) / 240 * Math.PI) * .3 : 0; },
  /* everyone dances until the board turns back */
  dance(run, p, q, t, me){ const g = q - 240, end = c01((TM.down0 - 60 - t) / 160); if (g < 0) return; const b = g / BEAT, k = Math.min(1, g / 160) * end, o = Math.round((p.x + p.y) / run.G.sq) & 1; p.lift = Math.abs(Math.sin((b + o * .5) * Math.PI)) * (me ? .42 : .32) * k; p.rot += (me ? b * Math.PI / 2 * end : Math.sin((b + o) * Math.PI) * .55 * k); p.tall *= 1 - .12 * k * Math.abs(Math.cos((b + o * .5) * Math.PI)); },
  /* the fanfare is over and it is still up there */
  late(run, p, q, t, me){ if (me && q < 0 && t > THIT()) p.rot = Math.sin(t / 60) * .16; }
};
/* the O's keep an eye on the rook, and roll them when it lands */
function eyes(run, t){
  const E = run.eyes = run.eyes || [...run.title.querySelectorAll('.rk-ey')].map(el => ({el, b:el.firstChild, k:.7 + Math.random() * .6})), q = t - run.hitT; if (!run.rc) return;
  if (!run.eyeAt) { const f = run.fr.getBoundingClientRect(); run.eyeAt = E.map(({el}) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - f.left, r.top + r.height / 2 - f.top]; }); }
  E.forEach((e, i) => { let a = Math.atan2(run.rc[1] - run.eyeAt[i][1], run.rc[0] - run.eyeAt[i][0]); if (q > 0) a += Math.max(0, 1 - q / 900) ** 2 * 14 * e.k * (i & 1 ? 1 : -1); e.b.style.transform = `translate(${(Math.cos(a) * 46).toFixed(1)}%,${(Math.sin(a) * 46).toFixed(1)}%)`; });
}
/* their sounds; they stop with the moment */
function foley(run){
  const a = SND.ctx && SND.ctx(); if (!a || a.c.state !== 'running') return; const c = a.c, T = c.currentTime + .02, h = run.hitT / 1000, out = run.snd = c.createGain(); out.gain.value = 1; out.connect(a.out);
  const tone = (t, f, f2, d, g, w = 'sine') => { const o = c.createOscillator(), v = c.createGain(); o.type = w; o.frequency.setValueAtTime(f, T + t); o.frequency.exponentialRampToValueAtTime(f2, T + t + d); v.gain.setValueAtTime(0, T + t); v.gain.linearRampToValueAtTime(g, T + t + .006); v.gain.exponentialRampToValueAtTime(.001, T + t + d); o.connect(v); v.connect(out); o.start(T + t); o.stop(T + t + d + .02); };
  if (run.v === 'ball') { let q = h; HOPS.forEach(([d], i) => { q += d / 1000; tone(q - .02, 210 + i * 60, 520 + i * 90, .16, .3 / (1 + i * .4), 'triangle'); }); }
  if (run.v === 'giant') { tone(h, 90, 30, .7, .6); for (let i = 0; i < 9; i++) tone(h + .44 + i * .055, 320 + i * 40, 900 + i * 60, .06, .14); }
  if (run.v === 'dance') for (let i = 0; i < 6; i++) { const q = h + .24 + i * BEAT / 1000; tone(q, 150, 48, .14, .5); [[0, 4, 7], [5, 9, 12], [7, 11, 14]][i >> 1].forEach(n => tone(q + BEAT / 2000, 392 * 2 ** (n / 12), 392 * 2 ** (n / 12), .09, .07, 'square')); }
  if (run.v === 'eyes') for (let i = 0; i < 8; i++) tone(h + i * .1, i & 1 ? 520 : 330, i & 1 ? 330 : 520, .1, .12 * (1 - i / 9), 'triangle');
  if (run.v === 'late') { tone(h - .26, 1500, 260, .24, .2); tone(h, 420, 160, .09, .4, 'triangle'); }
}
function pose3(run, C, t, r, hit){
  const {G, gl} = run, k = run.skip ? run.skip.k : 1, rook = run.rook;
  /* the flat pieces fade into the carved ones at the start and back at the end */
  const show = run.skip ? k : Math.min(c01(t / TM.fade), c01((TM.end - 20 - t) / TM.fade));
  for (const p of run.men) {
    p.tall = Math.max(.02, (run.skip ? p.tall0 == null ? (p.tall0 = p.tall) : p.tall0 : tallAt(t, p.d)) * (run.skip ? k : 1));
    if (p === rook) { p.lift = r * LIFT; p.grow = 1 + .16 * r; p.rot = run.skip ? 0 : spinAt(t); }
    else { const u = run.skip ? 0 : (t - run.hitT - p.hop) / 340; p.lift = u > 0 && u < 1 ? Math.sin(u * Math.PI) * (run.v === 'late' ? .1 : .34) / (1 + p.d * .12) : 0; }
    if (!run.skip && t < TM.down0 && JOKE[run.v]) JOKE[run.v](run, p, t - run.hitT, t, p === rook);
  }
  const up = (rook.lift + .5 * rook.tall) * G.sq, [x, y, q] = proj(G, C, rook.x, rook.y, up);
  run.rc = [x, y, G.sq * C.s * q * 1.15];
  cv3.style.opacity = show.toFixed(3); run.bd.style.setProperty('--rk-pc', (1 - show).toFixed(3));
  gl.draw({cam:Object.assign({P:G.P}, C), cx:G.cx + run.cv.l, cy:G.cy + run.cv.t, sq:G.sq, men:run.men, shade:.46 * c01(C.e * 1.4),
    glow:{x:rook.x, y:rook.y + G.sq * .3, z:up + G.sq * .25}, heat:c01(r) * .8 + hit * 1.5});
  if (gl.lost) { R3 = null; skip(run); }
}
function poseFlat(run, C, t, e, r){
  const {G} = run, live = !run.skip;
  for (const p of run.sprites) {
    const [bx, by, k] = proj(G, C, p.x, p.y + G.sq * (.5 - .2 * e)), w = G.sq * C.s * k;
    let lift = 0, grow = 1;
    if (p === run.rook) { lift = r * .8 * w; grow = 1 + .3 * r; }
    else if (live && p.hop != null) { const u = (t - run.hitT - p.hop) / 320; if (u > 0 && u < 1) lift = Math.sin(u * Math.PI) * .16 * w * e; }
    const W = w * grow;
    p.el.style.transform = `translate(${(bx - W / 2).toFixed(2)}px,${(by - lift - W).toFixed(2)}px) scale(${(W / G.sq).toFixed(4)})`;
    p.el.style.zIndex = String(10000 + Math.round(by * 4));
    const [sx, sy] = proj(G, C, p.x, p.y + G.sq * .08), sw = w * (p === run.rook ? 1 + .5 * r : 1) * .74, shh = sw * (C.ct * .55 + .25);
    p.sh.style.transform = `translate(${(sx - sw / 2).toFixed(2)}px,${(sy - shh / 2).toFixed(2)}px) scale(${(sw / G.sq).toFixed(4)},${(shh / G.sq).toFixed(4)})`;
    p.sh.style.opacity = (e * (p === run.rook ? .55 - .3 * c01(r) : .55)).toFixed(3);
    if (p === run.rook) run.rc = [bx, by - lift - W / 2, W];
  }
}

/* one-off effects along the way */
function events(run, t){
  const once = (k, at, fn) => { if (t >= at && !run.fired[k]) { run.fired[k] = 1; fn(); } };
  once('rise', TM.rise0 + 120, () => { ring(run, ''); sparks(run, 12, .9); });
  if (run.v === 'late') { const x = run.title.lastChild; once('huh', THIT() - 60, () => { x.textContent = '?'; }); once('plop', run.hitT, () => { x.textContent = '!'; ring(run, ''); sparks(run, 6, .7); run.fired.hit = 1; }); return; }
  if (run.v === 'giant') once('stomp', run.hitT, () => sparks(run, 30, 2.6));
  once('hit', THIT(), () => {
    ring(run, 'big'); sparks(run, 26, 1.7);
    if (run.rc) { run.flash.style.setProperty('--x', run.rc[0] + 'px'); run.flash.style.setProperty('--y', run.rc[1] + 'px'); }
    run.anims.push(run.flash.animate([{opacity:0}, {opacity:.6, offset:.15}, {opacity:0}], {duration:420, easing:'ease-out'}));
    run.anims.push(run.fr.animate([{transform:'none'}, {transform:'translate(-5px,3px)'}, {transform:'translate(4px,-3px)'}, {transform:'translate(-3px,2px)'}, {transform:'translate(2px,-1px)'}, {transform:'none'}], {duration:300}));
  });
}
function ring(run, cls){
  const sq = run.bd.querySelector(`[data-sq="${run.m.to}"]`); if (!sq) return;
  const r = document.createElement('span'); r.className = 'rk-ring' + (cls ? ' ' + cls : ''); sq.appendChild(r); run.rings.push(r);
  const a = r.animate([{transform:'translate(-50%,-50%) scale(.35)', opacity:.95}, {transform:`translate(-50%,-50%) scale(${cls ? 8 : 5})`, opacity:0}], {duration:cls ? 1000 : 800, easing:'cubic-bezier(.1,.6,.3,1)', fill:'forwards'});
  a.onfinish = () => r.remove();
}
const SPK = ['#F6EBD6', '#FFFFFF', '#E8A862', '#FFD08A'];
function sparks(run, n, k){
  if (!run.rc) return;
  const [x, y, W] = run.rc, spread = W * k;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'), a = Math.random() * Math.PI * 2, v = spread * (.45 + Math.random() * .8);
    const dx = Math.cos(a) * v, dy = Math.sin(a) * v * .8 - spread * .3, z = 4 + Math.random() * 6;
    s.className = 'rk-sp'; s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.width = s.style.height = z.toFixed(1) + 'px';
    s.style.color = s.style.background = SPK[i % SPK.length];
    run.ov.appendChild(s);
    const an = s.animate([{transform:'translate(-50%,-50%) scale(1)', opacity:1},
      {transform:`translate(calc(-50% + ${(dx * .7).toFixed(1)}px),calc(-50% + ${(dy * .7).toFixed(1)}px)) scale(.9)`, opacity:1, offset:.55},
      {transform:`translate(calc(-50% + ${dx.toFixed(1)}px),calc(-50% + ${(dy + spread * .4).toFixed(1)}px)) scale(.3)`, opacity:0}],
      {duration:700 + Math.random() * 350, easing:'cubic-bezier(.15,.7,.3,1)', fill:'forwards'});
    an.onfinish = () => s.remove();
  }
}

/* ---------- ending ---------- */
const mute = run => { if (run.snd) { try { run.snd.disconnect(); } catch(e){} run.snd = null; } };
function skip(run){
  if (!run || run.done || run.skip) return;
  mute(run);
  try { if (window.SND && SND.hush) SND.hush(); } catch(e){}
  if (run.calm) return finish(run);
  const t = performance.now() - run.t0;
  run.skip = {k:1, t:performance.now(), e:tiltAt(t), ph:orbitAt(t), r:Math.max(0, riseAt(t, run.v))};
  run.anims.forEach(a => { try { a.cancel(); } catch(e){} }); run.anims = [];
  run.title.style.transition = 'opacity .15s ease'; run.title.style.opacity = '0';
  run.title.querySelectorAll('.rk-l').forEach(el => { el.style.opacity = getComputedStyle(el).opacity; });
}
function finish(run){
  if (!run || run.done) return;
  run.done = true; if (run.snd) setTimeout(() => mute(run), 400);
  cancelAnimationFrame(run.raf); clearTimeout(run.calmT);
  run.anims.forEach(a => { try { a.cancel(); } catch(e){} });
  run.rings.forEach(r => r.remove());
  run.ov.remove(); document.documentElement.classList.remove('rk-on');
  run.bw.style.transform = ''; run.bw.style.willChange = '';
  delete run.bd.dataset.rk; run.bd.style.removeProperty('--rk-e'); run.bd.style.removeProperty('--rk-pc');
  removeEventListener('pointerdown', onSkip, true); removeEventListener('keydown', onSkip, true); removeEventListener('resize', onResize);
  if (cur === run) cur = null;
  LX.emit('rook:end', {sq:run.m.to, skipped:!!run.skip});
}
function stop(){ clearTimeout(pend); pend = 0; if (ld) ld.end(true); if (cur) { try { if (window.SND && SND.hush) SND.hush(); } catch(e){} finish(cur); } }
function onSkip(e){
  if (!cur || cur.done) return;
  if (e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab'].includes(e.key)) return;
  skip(cur);
}
function onResize(){ if (cur && !cur.done) skip(cur); }

/* ---------- the announcer ----------
   A recorded voice (Kokoro-82M, see voice/README.md) sets it up over the flat board, "In this position, you sacrificed... the",
   and the board turns on ROOOOK. A click or key goes straight to the 3D part; without sound or recordings that is all there is. */
let an = null, anP = null, ld = null;
function announcer(){
  if (anP) return anP; const a = window.SND && SND.ctx ? SND.ctx() : null; if (!a) return Promise.resolve(null);
  const one = n => fetch(`voice/announcer/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => a.c.decodeAudioData(b, ok, no)));
  anP = Promise.all(['you', 'they', 'white', 'black', 'rook'].map(one)).then(b => an = {you:b[0], they:b[1], white:b[2], black:b[3], word:b[4]}).catch(() => { anP = null; return null; });
  return anP;
}
function lead(m, u){
  const a = window.SND && SND.ctx ? SND.ctx() : null, k = u ? (m.color === u ? 'you' : 'they') : m.color === 'w' ? 'white' : 'black';
  if (!an || !a || a.c.state !== 'running' || !SND.vol()) return start(m);
  const fr = $('board').closest('.frame'), el = document.createElement('div'), s = a.c.createBufferSource(), g = a.c.createGain(), J = ld = {};
  el.className = 'rk-lead'; el.innerHTML = `<span>In this position, ${{you:'you', they:'they', white:'White', black:'Black'}[k]} sacrificed…</span>`; fr.appendChild(el);
  s.buffer = an[k]; g.gain.value = 1.7; s.connect(g); g.connect(a.out); s.start();
  const go = e => { if (ld !== J || (e && e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab'].includes(e.key))) return; J.end(!!e); start(m); };
  /* the board starts to turn while "the" is still being said: the word itself comes a moment into the turn */
  J.t = setTimeout(go, Math.max(0, (s.buffer.duration - AT().shout) * 1000));
  J.end = cut => { clearTimeout(J.t); if (cut) try { s.stop(); } catch(e){} el.remove(); removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); if (ld === J) ld = null; };
  addEventListener('pointerdown', go, true); addEventListener('keydown', go, true);
}

/* ---------- when it plays ---------- */
LX.on('review:step', d => {
  if (!d) return;
  const same = d.data === last.data && d.i === last.i;
  last = {data:d.data, i:d.i};
  if (same) return;
  stop();
  if (typeof mode === 'undefined' || mode !== 'rev' || !isRook(d.m)) return;
  const m = d.m, data = d.data, i = d.i;
  pend = setTimeout(() => { pend = 0; if (mode === 'rev' && RV.data === data && RV.idx === i && !document.hidden) lead(m, data.u); }, DLY);
});
LX.on('mode', d => { if (!d || d.mode !== 'rev') stop(); });
/* the pieces are made while the review is being read, so that the moment starts without a hitch */
LX.on('review:done', d => { if (d && Array.isArray(d.moves) && d.moves.some(isRook) && !calmNow()) (window.requestIdleCallback || setTimeout)(() => gl3()); if (d && Array.isArray(d.moves) && d.moves.some(isRook)) announcer(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

window.ROOOK = {busy:() => !!pend || !!ld || (!!cur && !cur.done), isRook, play:(m, v) => start(m, v), jokes:VAR, skip:() => skip(cur), stop, on:() => !!cur && !cur.done, state:() => cur ? {t:performance.now() - cur.t0, joke:cur.v, calm:cur.calm, skip:!!cur.skip, sprites:cur.sprites.length, men:cur.men ? cur.men.length : 0, gl:!!cur.gl} : null, TM, DLY};

/* ---------- styles ---------- */
const css = `
html.rk-on{overflow-x:clip}
.rk-ov{position:absolute;inset:0;pointer-events:none;z-index:40}
.rk-s{position:absolute;left:0;top:0;display:grid;place-items:center;transform-origin:0 0;will-change:transform}
.rk-s svg{width:100%;height:100%;display:block}
.frame.f1 .rk-s svg{width:92%;height:92%}
.rk-s.rk-r{filter:drop-shadow(0 0 5px rgba(255,226,180,.95)) drop-shadow(0 0 16px rgba(242,160,80,.6))}
.rk-sh{position:absolute;left:0;top:0;z-index:1;border-radius:50%;transform-origin:0 0;opacity:0;background:radial-gradient(closest-side,rgba(0,0,0,.55),rgba(0,0,0,0))}
.rk-rays{position:absolute;left:0;top:0;width:0;height:0;z-index:2;opacity:0}
.rk-rays>i{position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,214,150,.34) 0deg 3deg,rgba(255,214,150,0) 8deg 17deg,rgba(255,214,150,.2) 20deg 21deg,rgba(255,214,150,0) 25deg 36deg);-webkit-mask:radial-gradient(closest-side,#000 18%,rgba(0,0,0,.5) 45%,transparent 72%);mask:radial-gradient(closest-side,#000 18%,rgba(0,0,0,.5) 45%,transparent 72%);animation:rk-spin 7s linear infinite}
.rk-rays>b{position:absolute;inset:24%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,238,206,.75),rgba(242,160,80,.26) 55%,rgba(242,160,80,0))}
@keyframes rk-spin{to{transform:rotate(360deg)}}
.rk-ring{position:absolute;left:50%;top:50%;width:100%;height:100%;border-radius:50%;border:2px solid rgba(255,236,206,.95);box-shadow:0 0 12px rgba(242,170,96,.8),inset 0 0 14px rgba(242,170,96,.55);z-index:1;pointer-events:none}
.rk-ring.big{border-width:3px}
.rk-cv{position:absolute;z-index:3;max-width:none}
.rk-sp{position:absolute;border-radius:50%;z-index:99990;box-shadow:0 0 8px currentColor}
.rk-fl{position:absolute;inset:0;z-index:99995;opacity:0;background:radial-gradient(circle at var(--x,50%) var(--y,50%),rgba(255,248,234,.95),rgba(255,206,140,.35) 30%,rgba(255,206,140,0) 60%)}
.rk-t{position:absolute;left:0;right:0;display:flex;justify-content:center;z-index:99999;white-space:nowrap;font-family:var(--hand),system-ui,sans-serif;font-weight:900;line-height:1;letter-spacing:-.045em}
.rk-lead{position:absolute;inset:0;z-index:40;pointer-events:none;display:flex;align-items:flex-end;justify-content:center;padding:0 5% 6%;background:linear-gradient(rgba(7,6,6,.1),rgba(7,6,6,.62));animation:rk-in .35s ease-out}
.rk-lead span{color:#F8EEDC;font-weight:700;font-size:clamp(19px,3.4cqi,30px);line-height:1.25;text-align:center;text-shadow:0 2px 12px rgba(0,0,0,.8)}
@keyframes rk-in{from{opacity:0}}
.rk-t.top{top:3%}.rk-t.bot{bottom:4%}
.rk-l{display:inline-block;opacity:0;color:#F8EEDC;text-shadow:0 .018em 0 #D9A877,0 .036em 0 #C08A55,0 .054em 0 #A3703F,0 .072em 0 #84562D,0 .09em 0 #64401F,0 .16em .3em rgba(0,0,0,.6)}
.rk-l.o{position:relative}.rk-ey{position:absolute;left:50%;top:52%;width:.44em;height:.44em;margin:-.22em;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 .02em rgba(20,10,4,.5),0 .03em .06em rgba(0,0,0,.5)}.rk-ey b{position:absolute;inset:26%;border-radius:50%;background:#120a06}
.rk-ov.calm .rk-l{opacity:1}
.rk-gl{position:absolute;z-index:2;border-radius:50%;opacity:0;background:radial-gradient(closest-side,rgba(255,238,206,.9),rgba(242,160,80,.35) 55%,rgba(242,160,80,0))}
#board[data-rk="1"] .pc{visibility:hidden}#board[data-rk="gl"] .pc{opacity:var(--rk-pc,1);transition:none}
#board[data-rk]{box-shadow:0 0 0 2px color-mix(in srgb,var(--sq-d) 82%,#000),0 calc(var(--rk-e,0)*15px) 0 0 color-mix(in srgb,var(--sq-d) 40%,#000),0 calc(var(--rk-e,0)*44px) 40px -4px rgba(0,0,0,calc(var(--rk-e,0)*.5))}`;
if (!$('ft-rook-css')) document.head.insertAdjacentHTML('beforeend', `<style id="ft-rook-css">${css}</style>`);
})();
