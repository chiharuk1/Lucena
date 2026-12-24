/* ================= anime mode: elements, places and drawn effects =================
   The file of the square a piece lands on picks the element (colours, particles, how the hit erupts); the rank picks the
   place (what stands on the horizon). Everything is drawn from the time alone, so any frame can be drawn on its own.
   All of it is original, drawn here with lines and shapes. window.AFX. */
(() => {
'use strict';
const TAU = Math.PI * 2, V = ANIME3D.V;
const c01 = x => x < 0 ? 0 : x > 1 ? 1 : x, lerp = (a, b, k) => a + (b - a) * k;
const eOut = x => 1 - (1 - c01(x)) ** 3, eIn = x => c01(x) ** 3, eIO = x => { x = c01(x); return x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
const back = x => { x = c01(x); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; }, seg = (t, a, b) => c01((t - a) / (b - a)), bump = x => Math.sin(Math.PI * c01(x));
const h1 = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
const rgba = (v, a = 1, k = 1) => `rgba(${v.map(x => Math.round(Math.min(1, x * k) * 255)).join(',')},${a})`;
const mk = (id, adj, main, hot, deep, sfx) => ({id, adj, main, hot, deep, sfx, mainv:hex(main), hotv:hex(hot), deepv:hex(deep)});
const EL = [
  mk('ember', 'Ember', '#ff6a2e', '#ffe6a8', '#3a0f05', ['FWOOOSH', 'KA-BLAZE']), mk('tide', 'Tidal', '#2f9dff', '#d9f4ff', '#04203f', ['SPLAAASH', 'DOOOOSH']),
  mk('gale', 'Gale', '#46e09a', '#e2ffe9', '#04301f', ['VWOOOOM', 'SHHHAAA']), mk('thunder', 'Thunder', '#ffd62e', '#fffbd6', '#33270a', ['KRA-KOOOM', 'BZZZAAAK']),
  mk('petal', 'Petal', '#ff74b8', '#ffe8f3', '#3a0a26', ['FWAAASH', 'SHIIIING']), mk('frost', 'Frost', '#8fe6ff', '#ffffff', '#0a2a3d', ['KRSSSHH', 'SHAKIIIN']),
  mk('void', 'Void', '#a266ff', '#eedcff', '#1b0a3a', ['VMMMMMM', 'DOOOOOM']), mk('crimson', 'Crimson', '#ff3150', '#ffd9dc', '#38040f', ['ZAAAASH', 'GA-SHUNK'])];
const PLACES = ['Hall', 'Moonfield', 'Bridge', 'Sea', 'Summit', 'Crater', 'Gate', 'Cosmos'];

/* ---------- the place on the horizon ---------- */
/* things stand around the horizon at angles, so they slide past as the camera turns */
function arena(c, cam, E, rank, t, seed){
  const {w, h, f} = cam, K = cam.K, yaw = Math.atan2(f[1], f[0]), hy = Math.tan(Math.asin(Math.max(-.97, Math.min(.97, f[2])))) * K;
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
  c.save(); c.translate(w / 2, h / 2); c.rotate(cam.roll); c.translate(0, hy);
  const R = Math.hypot(w, h), g = c.createLinearGradient(0, -h * .75, 0, h * .3);
  g.addColorStop(0, '#000'); g.addColorStop(.62, rgba(E.deepv, .8)); g.addColorStop(.77, rgba(E.mainv, .34, .8)); g.addColorStop(.79, rgba(E.deepv, .7, .7)); g.addColorStop(1, '#000');
  c.fillStyle = g; c.fillRect(-R, -R * 1.5, 2 * R, R * 3);
  const each = (n, spread, fn, off = 0) => { for (let i = 0; i < n; i++) { let a = (i + (h1(seed + i * 3.7 + off) - .5) * spread) / n * TAU - yaw + off; a = ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; if (Math.abs(a) < 1.2) fn(-Math.tan(a) * K, i, K); } };
  const ink = k => rgba(E.deepv.map(x => x * .55), 1, k), P = pts => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  const disc = (az, el, r, fill) => { let a = az - yaw; a = ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; if (Math.abs(a) > 1.3) return null; const x = -Math.tan(a) * K, y = -el * K; if (fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r * K, 0, TAU); c.fill(); } return [x, y, r * K]; };
  c.strokeStyle = rgba(E.mainv, .5); c.lineWidth = Math.max(1, K * .0022);
  if (rank === 0) {            // throne hall: columns, arches and banners
    for (const [n, s, k] of [[30, .55, .8], [16, 1, 1.5]]) each(n, 0, (x, i) => { const W = .045 * s * K, H = .95 * s * K; c.fillStyle = ink(k); c.fillRect(x - W, -H, 2 * W, H + .02 * K); c.fillRect(x - W * 1.6, -H, 3.2 * W, W * .7); c.fillRect(x - W * 1.6, -W * .6, 3.2 * W, W * .9);
      c.strokeStyle = rgba(E.mainv, .35 * s); c.beginPath(); c.moveTo(x + W, -H); c.lineTo(x + W, 0); c.stroke();
      if (s === 1 && i % 2) { const b = W * 1.5, sw = Math.sin(t * 1.6 + i) * W * .3; c.fillStyle = rgba(E.mainv, .5, .55); P([[x + 3 * W, -H * .9], [x + 3 * W + 2 * b, -H * .9], [x + 3 * W + 2 * b + sw, -H * .32], [x + 3 * W + b + sw, -H * .42], [x + 3 * W + sw, -H * .32]]); } }, s);
  } else if (rank === 1) {     // moonfield: a huge moon over hills and tall grass
    const m = disc(seed % 6, .42, .3, rgba(V.mix(E.mainv, E.hotv, .5), .92)); if (m) { c.fillStyle = rgba(E.mainv, .35, .7); [[-.3, -.2, .22], [.35, .15, .15], [-.05, .45, .12], [.2, -.45, .1]].forEach(([a, b, r]) => { c.beginPath(); c.arc(m[0] + a * m[2], m[1] + b * m[2], r * m[2], 0, TAU); c.fill(); }); }
    c.fillStyle = ink(1); each(9, .8, x => { c.beginPath(); c.ellipse(x, .02 * K, .5 * K, .11 * K, 0, 0, TAU); c.fill(); });
    c.strokeStyle = ink(2.1); c.lineCap = 'round'; each(150, 1, (x, i) => { const H = (.07 + .1 * h1(i)) * K, s = Math.sin(t * 2.1 + i * .35) * H * .35; c.lineWidth = .006 * K; c.beginPath(); c.moveTo(x, .04 * K); c.quadraticCurveTo(x, -H * .5, x + s, -H); c.stroke(); }, 2);
  } else if (rank === 2) {     // broken bridge: a ruined viaduct in the mist
    for (const [s, k] of [[.6, .7], [1, 1.5]]) each(14, 0, (x, i) => { const W = .23 * s * K, H = .5 * s * K, brk = h1(seed + i * 9) < .3; c.fillStyle = ink(k);
      c.fillRect(x - W * .16, -H, W * .32, H + .03 * K); if (!brk) { c.beginPath(); c.moveTo(x, -H * 1.12); c.lineTo(x + W * 2, -H * 1.12); c.lineTo(x + W * 2, -H * .6); c.quadraticCurveTo(x + W, -H * 1.25, x, -H * .6); c.fill(); c.strokeStyle = rgba(E.mainv, .4 * s); c.beginPath(); c.moveTo(x, -H * 1.12); c.lineTo(x + W * 2, -H * 1.12); c.stroke(); }
      else P([[x - W * .2, -H * 1.12], [x + W * .7, -H * 1.12], [x + W * .45, -H * .98], [x + W * .55, -H * .85], [x, -H * .6]]); }, s);
    for (let i = 0; i < 4; i++) { c.fillStyle = rgba(E.mainv, .06); c.beginPath(); c.ellipse(Math.sin(t * .3 + i * 2) * w * .3, (.03 + i * .02) * K, w, .06 * K, 0, 0, TAU); c.fill(); }
  } else if (rank === 3) {     // black sea: rolling waves and slanted rain
    for (let l = 0; l < 5; l++) { const y = (-.12 + l * .055) * K, A = (.03 + l * .012) * K; c.fillStyle = ink(.7 + l * .35); c.beginPath(); c.moveTo(-R, R); for (let x = -R; x <= R; x += 16) { const q = x / K * (5 - l * .4) - yaw * 5 + t * (.7 + l * .2) + l * 2; c.lineTo(x, y - A * (Math.abs(Math.sin(q)) ** .7 + .3 * Math.sin(q * 2.3))); } c.lineTo(R, R); c.fill();
      c.strokeStyle = rgba(E.mainv, .22 + l * .05); c.stroke(); }
    c.strokeStyle = rgba(E.hotv, .16); c.beginPath(); for (let i = 0; i < 90; i++) { const x = (h1(i) - .5) * 2 * R, y = -((h1(i + 50) - t * 1.6 % 1 + 1) % 1) * 1.1 * h; c.moveTo(x, y); c.lineTo(x - .02 * K, y + .1 * K); } c.stroke();
  } else if (rank === 4) {     // cloud summit: a sun with turning rays above the clouds
    const s = disc((seed * 1.7) % 6, .34, .13, rgba(E.hotv, .95)); if (s) { c.fillStyle = rgba(E.mainv, .16); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * .12; P([[s[0], s[1]], [s[0] + Math.cos(a) * R, s[1] + Math.sin(a) * R], [s[0] + Math.cos(a + .2) * R, s[1] + Math.sin(a + .2) * R]]); } }
    for (const [n, y, s2, k] of [[22, -.03, .1, 1], [16, .03, .15, 1.9]]) { c.fillStyle = ink(k); each(n, 1, (x, i) => { for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(x + (j - 1.5) * s2 * K * .9, y * K + Math.sin(t * .7 + i) * .004 * K, s2 * K * (.7 + .5 * h1(i * 4 + j)), 0, TAU); c.fill(); } }, n); c.fillRect(-R, y * K + .04 * K, 2 * R, .1 * K); }
  } else if (rank === 5) {     // floating crater: spikes and hanging rocks
    c.fillStyle = ink(1.2); each(34, 1, (x, i) => { const H = (.08 + .22 * h1(i + 3)) * K, W = .07 * K; P([[x - W, .03 * K], [x - W * .2, -H], [x + W * .25, -H * .8], [x + W, .03 * K]]); });
    each(15, 1, (x, i) => { const s = (.03 + .08 * h1(i * 5)) * K, y = -(.2 + .5 * h1(i * 7)) * K + Math.sin(t * 1.1 + i * 2) * .02 * K; c.fillStyle = ink(2); P([[x - s, y - s * .3], [x - s * .4, y - s * .7], [x + s * .7, y - s * .6], [x + s, y], [x + s * .2, y + s * 1.1], [x - s * .5, y + s * .6]]); c.fillStyle = rgba(E.mainv, .4); P([[x - s, y - s * .3], [x - s * .4, y - s * .7], [x + s * .7, y - s * .6], [x + s, y], [x, y - s * .3]]); }, 1);
  } else if (rank === 6) {     // iron gate: walls, towers, lit windows and searchlights
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + Math.sin(t * .5 + i * 1.9) * .6, x = (i - 2) * .5 * K; c.fillStyle = rgba(E.mainv, .10); P([[x, 0], [x + Math.cos(a - .05) * R, Math.sin(a - .05) * R], [x + Math.cos(a + .05) * R, Math.sin(a + .05) * R]]); }
    c.fillStyle = ink(1.3); c.fillRect(-R, -.2 * K, 2 * R, .25 * K); each(64, 0, x => c.fillRect(x - .025 * K, -.235 * K, .05 * K, .05 * K));
    each(12, .3, (x, i) => { const W = .085 * K, H = (.42 + .22 * h1(i * 3)) * K; c.fillStyle = ink(1.7); c.fillRect(x - W, -H, 2 * W, H); for (let j = -2; j <= 2; j += 2) c.fillRect(x + j * W * .5 - W * .22, -H - W * .4, W * .44, W * .5); c.fillStyle = rgba(E.hotv, .8); for (let j = 0; j < 3; j++) if (h1(i * 11 + j) > .35) c.fillRect(x - W * .12, -H + W * (.6 + j * 1.1), W * .24, W * .45); }, 1);
  } else {                     // edge of the cosmos: stars and a ringed world
    each(170, 1, (x, i) => { const y = -h1(i * 1.7) * 1.3 * K, r = (.7 + 1.8 * h1(i * 9)) * K / 700; c.fillStyle = rgba(E.hotv, .3 + .6 * Math.abs(Math.sin(t * 1.3 + i))); c.fillRect(x - r, y - r, 2 * r, 2 * r); });
    const s = disc((seed * 2.3) % 6, .42, .17, rgba(E.mainv, 1, .55)); if (s) { c.save(); c.beginPath(); c.arc(s[0], s[1], s[2], 0, TAU); c.clip(); c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(s[0] + s[2] * .45, s[1] + s[2] * .3, s[2] * 1.05, 0, TAU); c.fill(); c.restore(); c.strokeStyle = rgba(E.hotv, .75); c.lineWidth = .009 * K; c.beginPath(); c.ellipse(s[0], s[1], s[2] * 1.9, s[2] * .42, -.35, -.35, Math.PI + .35); c.stroke(); }
  }
  c.restore();
}
/* the real board, floating in the dark; the square being fought over burns */
function floor(c, cam, E, hotSq, t, glow = 1){
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
    const X = x - 4, Y = y - 4, p = cam.poly([[X, Y, 0], [X + 1, Y, 0], [X + 1, Y + 1, 0], [X, Y + 1, 0]]); if (!p) continue;
    const d = Math.hypot(X + .5 - cam.target[0], Y + .5 - cam.target[1]), k = c01(1.15 - d * .13), light = (x + y) % 2, hot = hotSq && hotSq[0] === x && hotSq[1] === y;
    c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath();
    c.fillStyle = light ? rgba(V.mix(E.deepv, E.mainv, .3).map(v => v * .9 + .04), .95, .35 + .65 * k) : rgba(E.deepv.map(v => v * .4 + .012), .96, .4 + .6 * k); c.fill();
    if (hot) { c.fillStyle = rgba(E.mainv, (.45 + .15 * Math.sin(t * 9)) * glow); c.fill(); c.strokeStyle = rgba(E.hotv, .9 * glow); c.lineWidth = Math.max(1.5, cam.w / 500); c.stroke(); }
  }
  const rim = cam.poly([[-4, -4, 0], [4, -4, 0], [4, 4, 0], [-4, 4, 0]]); if (rim) { c.beginPath(); rim.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); c.strokeStyle = rgba(E.mainv, .55); c.lineWidth = Math.max(1, cam.w / 700); c.stroke(); }
}
const circle = (o, r, n = 40, z = .01) => Array.from({length:n}, (_, i) => [o[0] + Math.cos(i / n * TAU) * r, o[1] + Math.sin(i / n * TAU) * r, z]);
const path = (c, p) => { c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); };
function shadow(c, cam, o, r, a = .55){ const p = cam.poly(circle(o, r, 24)); if (p) { path(c, p); c.closePath(); c.fillStyle = `rgba(0,0,0,${a})`; c.fill(); } }
/* a ring running out over the floor */
function ringWave(c, cam, E, o, r, a, wide = .12){ const p = cam.poly(circle(o, r, 56, .02)), q = cam.poly(circle(o, Math.max(.01, r - wide), 56, .02)); if (!p || !q) return; path(c, p); c.closePath(); path2(c, q); c.fillStyle = rgba(E.mainv, a * .55); c.fill('evenodd'); path(c, p); c.closePath(); c.strokeStyle = rgba(E.hotv, a); c.lineWidth = Math.max(1.2, cam.w / 480); c.stroke(); }
const path2 = (c, p) => { p.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); };

/* ---------- lines ---------- */
/* lines rushing from a point: the ink is redrawn 8 times a second, the way hand-drawn ones are */
function radial(c, w, h, x, y, E, t, a = .5, inner = .3, n = 90, ink){
  const k = Math.floor(t * 8), R = Math.hypot(w, h); c.fillStyle = ink || rgba(E.hotv, a);
  c.beginPath(); for (let i = 0; i < n; i++) { const g = (i + h1(i + k * 31)) / n * TAU, r = R * (inner + .22 * h1(i * 3 + k * 17)), d = .0035 + .009 * h1(i * 7 + k); c.moveTo(x + Math.cos(g) * r, y + Math.sin(g) * r); c.lineTo(x + Math.cos(g - d) * R * 1.3, y + Math.sin(g - d) * R * 1.3); c.lineTo(x + Math.cos(g + d) * R * 1.3, y + Math.sin(g + d) * R * 1.3); } c.fill();
}
/* lines streaming past in one direction (radians on the screen) */
function stream(c, w, h, E, t, dir, a = .5, n = 60, speed = 3){
  const R = Math.hypot(w, h); c.save(); c.translate(w / 2, h / 2); c.rotate(dir); c.lineCap = 'butt';
  for (let i = 0; i < n; i++) { const y = (h1(i * 5.1) - .5) * R, L = R * (.15 + .5 * h1(i * 2.3)), sp = speed * (.6 + .8 * h1(i * 8.7)), x = ((h1(i) + t * sp) % 1) * (R + 2 * L) - R / 2 - L; c.fillStyle = rgba(h1(i * 13) > .6 ? E.hotv : E.mainv, a * (.25 + .75 * h1(i * 11))); const H = (1 + 5 * h1(i * 4.4) ** 3) * h / 700; c.fillRect(x - L, y, L, H); }
  c.restore();
}
function bolt(c, a, b, E, k, w, a1 = 1, fork = true){
  const n = 9, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, P = [];
  for (let i = 0; i <= n; i++) { const u = i / n, o = i && i < n ? (h1(i * 3.3 + k * 7.1) - .5) * L * .22 : 0; P.push([a.x + dx * u + nx * o, a.y + dy * u + ny * o]); }
  c.lineJoin = 'miter'; for (const [m, s] of [[3.4, rgba(E.mainv, .35 * a1)], [1.5, rgba(E.mainv, .9 * a1)], [.6, rgba(E.hotv, a1)]]) { path(c, P); c.strokeStyle = s; c.lineWidth = w * m; c.stroke(); }
  if (fork) for (const i of [3, 6]) { const p = P[i], g = Math.atan2(dy, dx) + (h1(i + k) > .5 ? .7 : -.7); bolt(c, {x:p[0], y:p[1]}, {x:p[0] + Math.cos(g) * L * .28, y:p[1] + Math.sin(g) * L * .28}, E, k + i, w * .5, a1 * .8, false); }
}
/* a trail behind something moving: P(u) gives the world point; from u0 (tail) to u1 (head) */
function ribbon(c, cam, E, P, u0, u1, width, t, a = 1){
  if (u1 <= u0) return; const n = 26, pts = [];
  for (let i = 0; i <= n; i++) { const u = lerp(u0, u1, i / n), q = cam.p(P(u)); if (q) pts.push([q.x, q.y, q.s * width * Math.sin(Math.PI * Math.min(1, i / n * .55)) ** 1.2, i]); }
  if (pts.length < 3) return; const k = Math.floor(t * 14);
  const wob = i => E.id === 'thunder' ? (h1(i * 3 + k) - .5) * 2.6 : E.id === 'tide' || E.id === 'gale' ? Math.sin(i * .8 - t * 16) * .8 : E.id === 'ember' || E.id === 'crimson' ? (h1(i + k * 5) - .5) * .9 : Math.sin(i * .5 - t * 9) * .4;
  for (const [m, col] of [[1.5, rgba(E.mainv, .28 * a)], [.95, rgba(E.mainv, .92 * a)], [.45, rgba(E.hotv, a)]]) {
    const A = [], B = []; pts.forEach((p, j) => { const q = pts[Math.min(pts.length - 1, j + 1)], o = pts[Math.max(0, j - 1)], dx = q[0] - o[0], dy = q[1] - o[1], L = Math.hypot(dx, dy) || 1, s = wob(p[3]) * p[2] * .5, W = p[2] * m * .5; A.push([p[0] - dy / L * (s + W), p[1] + dx / L * (s + W)]); B.unshift([p[0] - dy / L * (s - W), p[1] + dx / L * (s - W)]); });
    path(c, A.concat(B)); c.closePath(); c.fillStyle = col; c.fill(); }
}
/* a crescent cut across the screen at p */
function slash(c, p, ang, len, E, u, bend = .22){
  if (u <= 0 || u >= 1) return; const g = eOut(seg(u, 0, .35)), o = 1 - seg(u, .45, 1), L = len * g; c.save(); c.translate(p.x, p.y); c.rotate(ang);
  for (const [m, col] of [[1.5, rgba(E.mainv, .4 * o)], [1, rgba(E.mainv, o)], [.5, rgba(E.hotv, o)]]) { const W = len * .085 * m * (.35 + .65 * o); c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -len * bend - W, L, 0); c.quadraticCurveTo(0, -len * bend + W, -L, 0); c.fillStyle = col; c.fill(); }
  c.restore();
}

/* ---------- particles, one kind for each element ---------- */
function mote(c, E, x, y, s, i, t, a){
  s = Math.min(s, c.canvas.height * .035); c.globalAlpha = Math.max(0, a); c.fillStyle = h1(i * 5) > .55 ? E.hot : E.main;
  const id = E.id;
  if (id === 'petal' || id === 'gale') { c.save(); c.translate(x, y); c.rotate(t * (2 + h1(i) * 4) + i); c.scale(1, .3 + .7 * Math.abs(Math.sin(t * 5 + i))); c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * (id === 'petal' ? 1.1 : .6), s, 0); c.quadraticCurveTo(0, s * (id === 'petal' ? 1.1 : .35), -s, 0); c.fill(); c.restore(); }
  else if (id === 'frost') { c.save(); c.translate(x, y); c.rotate(i + t); c.beginPath(); c.moveTo(0, -s * 1.3); c.lineTo(s * .5, 0); c.lineTo(0, s * 1.3); c.lineTo(-s * .5, 0); c.fill(); c.restore(); }
  else if (id === 'thunder') { const g = h1(i + Math.floor(t * 12)) * TAU; c.strokeStyle = c.fillStyle; c.lineWidth = s * .35; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(g) * s * 1.6, y + Math.sin(g) * s * 1.6); c.lineTo(x + Math.cos(g + .9) * s * 2.6, y + Math.sin(g + .9) * s * 2.6); c.stroke(); }
  else if (id === 'crimson') { c.save(); c.translate(x, y); c.rotate(i * 2.4); c.beginPath(); c.moveTo(-s * 2, 0); c.lineTo(0, -s * .3); c.lineTo(s * 2, 0); c.lineTo(0, s * .3); c.fill(); c.restore(); }
  else { c.beginPath(); c.arc(x, y, s * (id === 'ember' ? .6 : .75), 0, TAU); c.fill(); }
  c.globalAlpha = 1;
}
/* energy gathering round a piece: u 0..1 grows it */
function aura(c, cam, E, o, u, t, front, R = .5, H = 1.9){
  const n = 26; for (let i = front ? 1 : 0; i < n * 2; i += 2) { const g = i / n * Math.PI + (E.id === 'void' ? -t : t) * .8, r = R * (1 + .25 * h1(i)), k = (h1(i * 3) + t * (1.1 + h1(i * 9))) % 1, p = [o[0] + Math.cos(g) * r, o[1] + Math.sin(g) * r];
    const inFront = (p[0] - o[0]) * cam.f[0] + (p[1] - o[1]) * cam.f[1] < 0; if (inFront !== !!front) continue;
    const z = (o[2] || 0) + (E.id === 'void' ? 1 - k : k) * H * u, a = cam.p([...p, z]), b = cam.p([...p, z + .35 * u * (.5 + h1(i * 5))]); if (!a || !b) continue;
    c.strokeStyle = rgba(h1(i * 7) > .5 ? E.hotv : E.mainv, .75 * u * bump(k)); c.lineWidth = a.s * .028; c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  for (let i = front ? 0 : 1; i < 44; i += 2) { const k = (h1(i * 1.9) + t * .5 * (.6 + h1(i))) % 1, inn = E.id === 'void' || E.id === 'frost' ? 1 - k : k, g = h1(i * 6) * TAU + t * .7, r = R * (.7 + 2.2 * inn * h1(i * 8) + .4), q = cam.p([o[0] + Math.cos(g) * r, o[1] + Math.sin(g) * r, (o[2] || 0) + inn * H * 1.1 * h1(i * 4) + .05]); if (q) mote(c, E, q.x, q.y, q.s * .03 * (1 + h1(i)), i, t, bump(k) * u); }
}
/* bits thrown out of a hit */
function debris(c, cam, E, o, u, n, R, t){
  for (let i = 0; i < n; i++) { const g = h1(i * 2.1) * TAU, sp = R * (.35 + .9 * h1(i * 3.3)), v = R * (.9 + 1.7 * h1(i * 4.7)), k = eOut(u), z = Math.max(.02, (o[2] || 0) + v * u * 1.5 - 2.6 * u * u * R * .8), q = cam.p([o[0] + Math.cos(g) * sp * k, o[1] + Math.sin(g) * sp * k, z]); if (q) mote(c, E, q.x, q.y, q.s * .05 * (.5 + h1(i * 6)), i, t, 1 - u ** 3); }
}
/* how the ground answers a hit: eight different eruptions. u 0..1 over its life, R its size in squares; drawn back half, then front half */
function burst(c, cam, E, o, u, R, t, front){
  if (u <= 0 || u >= 1) return; const id = E.id, grow = eOut(u / .45), out = 1 - seg(u, .5, 1);
  const side = p => (p[0] - o[0]) * cam.f[0] + (p[1] - o[1]) * cam.f[1] < 0 === !!front, tri = (a, b, d, col) => { if (a && b && d) { c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(d.x, d.y); c.lineTo(b.x, b.y); c.closePath(); c.fillStyle = col; c.fill(); } };
  if (!front && id !== 'void') { const p = cam.p([o[0], o[1], .3]); if (p) { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * R * 1.6); g.addColorStop(0, rgba(E.mainv, .55 * out)); g.addColorStop(1, rgba(E.mainv, 0)); c.fillStyle = g; c.fillRect(0, 0, cam.w, cam.h); } }
  if (id === 'ember') for (let i = 0; i < 22; i++) { const g = i / 22 * TAU, r = R * (.35 + .5 * grow), p = [o[0] + Math.cos(g) * r, o[1] + Math.sin(g) * r, 0]; if (!side(p)) continue; const H = R * (.7 + 1.1 * h1(i)) * (front ? .55 : 1.1) * grow * (.35 + .65 * out) * (.85 + .15 * Math.sin(t * 17 + i * 2)), q = cam.p(p), a = cam.p([p[0], p[1], H]); if (!q || !a) continue; const W = q.s * .2 * R * (.6 + .6 * h1(i * 3)), lean = Math.sin(t * 9 + i) * W * .8;
      for (const [m, col] of [[1, rgba(E.mainv, .9 * out)], [.5, rgba(E.hotv, out)]]) { c.beginPath(); c.moveTo(q.x - W * m, q.y); c.quadraticCurveTo(q.x - W * 1.2 * m, lerp(q.y, a.y, .4 * m), q.x + lean * m, lerp(q.y, a.y, m)); c.quadraticCurveTo(q.x + W * 1.3 * m, lerp(q.y, a.y, .35 * m), q.x + W * m, q.y); c.fillStyle = col; c.fill(); } }
  else if (id === 'tide') { for (let l = 0; l < 2; l++) for (let i = 0; i < 26; i++) { const g = (i + l * .5) / 26 * TAU, r = R * (.4 + .75 * grow) * (1 - l * .35), p = [o[0] + Math.cos(g) * r, o[1] + Math.sin(g) * r, 0]; if (!side(p)) continue; const H = R * (1 - l * .2) * (front ? .5 : 1) * (.6 + .7 * h1(i + l * 40)) * Math.sin(Math.min(1, u * 1.25) * Math.PI), a = cam.p(p), b = cam.p([p[0] + Math.cos(g) * H * .45, p[1] + Math.sin(g) * H * .45, H]), W = a ? a.s * .13 * R : 0; if (!a || !b) continue; c.beginPath(); c.moveTo(a.x - W, a.y); c.quadraticCurveTo(a.x, (a.y + b.y) / 2, b.x, b.y); c.arc(b.x, b.y, W * .45, 0, TAU); c.quadraticCurveTo(a.x + W * .7, (a.y + b.y) / 2, a.x + W, a.y); c.fillStyle = rgba(l ? E.hotv : E.mainv, .85 * Math.min(1, out + .2)); c.fill(); } }
  else if (id === 'gale') { for (let l = 0; l < 11; l++) { const z = l / 11 * R * 2.2 * grow, r = R * (.18 + .75 * (l / 11) ** 1.2) * (.4 + .6 * grow), a0 = t * 11 + l * .8, P = []; for (let i = 0; i <= 14; i++) { const g = a0 + i / 14 * 3.7, p = [o[0] + Math.cos(g) * r, o[1] + Math.sin(g) * r, z + i * .008]; if (side(p)) { const q = cam.p(p); if (q) P.push([q.x, q.y]); } else if (P.length > 1) break; else P.length = 0; } if (P.length > 1) { path(c, P); c.lineCap = 'round'; for (const [m, col] of [[.13, rgba(E.mainv, .55 * out)], [.045, rgba(E.hotv, .95 * out)]]) { c.strokeStyle = col; c.lineWidth = cam.p([o[0], o[1], z])?.s * m * R || 1; c.stroke(); } } } }
  else if (id === 'thunder') { const k = Math.floor(t * 6); if (front) { for (let i = 0; i < 5; i++) { const g = i / 5 * TAU + 1, a = cam.p([o[0] + Math.cos(g) * .5, o[1] + Math.sin(g) * .5, 5.5]), b = cam.p([o[0] + Math.cos(g) * R * .5 * h1(i + k), o[1] + Math.sin(g) * R * .5 * h1(i + k), 0]); if (a && b && u < .2 + i * .15 && out > .2) bolt(c, a, b, E, k + i * 5, b.s * .035, out); } }
    for (let i = 0; i < 10; i++) { const g = i / 10 * TAU, p = [o[0] + Math.cos(g) * R * grow, o[1] + Math.sin(g) * R * grow, .02]; if (!side(p)) continue; const a = cam.p([o[0], o[1], .05]), b = cam.p(p); if (a && b) bolt(c, a, b, E, k + i * 9, b.s * .02, out, false); } }
  else if (id === 'petal') for (let i = 0; i < 90; i++) { const g = h1(i) * TAU + u * (3 + h1(i * 2) * 3), r = R * (.2 + 1.5 * h1(i * 3) * grow), p = [o[0] + Math.cos(g) * r, o[1] + Math.sin(g) * r, R * 2.1 * h1(i * 5) * eOut(u) + .05]; if (!side(p)) continue; const q = cam.p(p); if (q) mote(c, E, q.x, q.y, q.s * .1 * R * (.4 + .7 * h1(i * 6)), i, t, Math.min(1, out * 1.3)); }
  else if (id === 'frost') for (let i = 0; i < 20; i++) { const g = i / 20 * TAU + h1(i) * .3, l = i % 2, r = R * (l ? .5 : .85), p = [o[0] + Math.cos(g) * r, o[1] + Math.sin(g) * r, 0]; if (!side(p)) continue; const H = R * (l ? 1.1 : .75) * (front ? .6 : 1.1) * (.6 + .7 * h1(i * 4)) * back(seg(u, h1(i * 7) * .12, .3)), a = cam.p([p[0] - Math.sin(g) * .13 * R, p[1] + Math.cos(g) * (front ? .075 : .12) * R, 0]), b = cam.p([p[0] + Math.sin(g) * .13 * R, p[1] - Math.cos(g) * (front ? .075 : .12) * R, 0]), d = cam.p([p[0] + Math.cos(g) * H * .4, p[1] + Math.sin(g) * H * .4, H]), m = cam.p([p[0], p[1], 0]); c.globalAlpha = Math.min(1, out * 1.6); tri(a, b, d, rgba(E.mainv, 1, .8)); tri(m, b, d, rgba(E.hotv, 1)); c.globalAlpha = 1; }
  else if (id === 'void') { if (!front) { const p = cam.p([o[0], o[1], .55 * R]); if (p) { const r = p.s * R * .75 * grow * (.3 + .7 * out); for (let i = 0; i < 5; i++) { c.strokeStyle = rgba(i % 2 ? E.hotv : E.mainv, .7 * out); c.lineWidth = r * .06; c.beginPath(); c.ellipse(p.x, p.y, r * (1.2 + i * .22), r * (.35 + i * .07), -.25, t * 7 + i, t * 7 + i + 4.4); c.stroke(); } c.fillStyle = '#000'; c.strokeStyle = rgba(E.hotv, out); c.lineWidth = r * .07; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); c.stroke(); } }
    else { const p = cam.p([o[0], o[1], .55 * R]); if (p) { c.strokeStyle = rgba(E.mainv, .8 * out); c.lineWidth = p.s * .02; c.beginPath(); for (let i = 0; i < 40; i++) { const g = h1(i) * TAU, k = 1 - (h1(i * 3) + t * 1.7) % 1, r = p.s * R * (.9 + 2.2 * k); c.moveTo(p.x + Math.cos(g) * r, p.y + Math.sin(g) * r * .6); c.lineTo(p.x + Math.cos(g + .06) * r * 1.16, p.y + Math.sin(g + .06) * r * .7); } c.stroke(); } } }
  else if (front) { const p = cam.p([o[0], o[1], .5]); if (p) for (let i = 0; i < 6; i++) slash(c, {x:p.x + (h1(i) - .5) * p.s * .5, y:p.y + (h1(i * 2) - .5) * p.s * .5}, i * 1.05 + .3, p.s * R * 1.15, E, seg(u, i * .06, .45 + i * .08), .12); }
}
/* halftone dots thinning out from a point */
function dots(c, w, h, x, y, col, r0){ const s = Math.max(9, w / 90), R = Math.hypot(w, h) * .75; c.fillStyle = col; c.beginPath(); for (let j = 0, Y = 0; Y < h + s; Y += s * .87, j++) for (let X = (j % 2) * s / 2; X < w + s; X += s) { const k = Math.hypot(X - x, Y - y) / R - r0; if (k > 0) { const r = Math.min(.62, k * .8) * s; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU); } } c.fill(); }
const FONT = px => `900 ${Math.max(6, px)}px 'Hanken Grotesk','Arial Black',Impact,system-ui,sans-serif`;
/* big slanted lettering, shrunk to fit `max` px wide */
function word(c, s, x, y, px, {max = 1e9, fill = '#fff', line = '', lw = .12, skew = -.2, rot = 0, a = 1, sx = 1, align = 'center'} = {}){
  c.save(); c.globalAlpha = a; c.font = FONT(px); const W = c.measureText(s).width * sx; if (W > max) { px *= max / W; c.font = FONT(px); }
  c.translate(x, y); c.rotate(rot); c.transform(sx, 0, skew, 1, 0, 0); c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (line) { c.strokeStyle = line; c.lineWidth = px * lw; c.strokeText(s, 0, 0); } if (fill) { c.fillStyle = fill; c.fillText(s, 0, 0); } c.restore(); return px;
}
window.AFX = {EL, PLACES, arena, floor, shadow, ringWave, radial, stream, bolt, ribbon, slash, mote, aura, debris, burst, dots, word, circle, path, c01, lerp, eOut, eIn, eIO, back, seg, bump, h1, rgba, TAU};
})();
