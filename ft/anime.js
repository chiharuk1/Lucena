/* ================= anime mode: Settings > Anime mode (off by default) =================
   Every move becomes a short, overdramatic fight scene on a black screen, then the move lands on the board.
   The piece picks the attack (6), the file it lands on picks the element (8), the rank picks the place and the camera (8):
   384 different scenes, each with its own technique name. Captures, checks, mates, castling, promotion and en passant add
   their own shots. Scenes run 3 to 7 seconds. A click, a tap or any key skips one.
   Allowed with 5 minutes or more on the clock, or no clock; the clocks stand still during a scene (Clock.hold in ft/clock.js).
   With reduced motion a scene is one still picture that fades in and out.
   ANIME.want(tc) -> play scenes in this game?   ANIME.before({G, m, tc, clk}) -> a promise, done when the move may land
   ANIME.after({G, m}) -> the same for a move already played (online, against a person)   ANIME.busy()  ANIME.stop() */
(() => {
'use strict';
const X3 = ANIME3D, V = X3.V, F = AFX, {c01, lerp, eOut, eIn, eIO, back, seg, bump, h1, rgba, TAU} = AFX;
const MIN_BASE = 300, $id = x => document.getElementById(x);
const reduced = () => { try { return typeof motionOff === 'function' ? motionOff() : matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };

/* ---------- words ---------- */
const NAME = {p:'Pawn', n:'Knight', b:'Bishop', r:'Rook', q:'Queen', k:'King'}, SIDE = {w:'White', b:'Black'};
const TECH = {
  p:['Oath', 'Footstep', 'Lance', 'Uprising', 'Fist', 'Breakthrough', 'Trespass', 'Ascension'], n:['Hoofbeat', 'Fang', 'Gallop', 'Ambush', 'Fork', 'Stampede', 'Vault', 'Eclipse'],
  b:['Whisper', 'Edge', 'Crescent', 'Sermon', 'Razor', 'Verdict', 'Long Diagonal', 'Halo'], r:['Foundation', 'Rampart', 'Hammer', 'Siege', 'Pillar', 'Avalanche', 'Seventh Seal', 'Citadel'],
  q:['Waltz', 'Coronet', 'Tempest', 'Dominion', 'Barrage', 'Requiem', 'Cataclysm', 'Apotheosis'], k:['Decree', 'Footfall', 'Mandate', 'Silence', 'Burden', 'Wrath', 'Last March', 'Dynasty']};
const INTRO = {
  p:['They told this pawn to stay home. It is standing at the {place}.', 'It cannot go back. It never could.', 'One pawn. One direction. {sq} is waiting.', 'The smallest shadow at the {place} just moved.', 'Nobody remembers its name. {sq} will.', 'It trained its whole life for a single step.', 'The {place} was closed to pawns. Until tonight.'],
  n:['No straight road leads to the {place}. Good.', 'The wind stopped. The horse did not.', 'Two forward. One aside. No witnesses.', 'You were watching the front door. It came through {sq}.', 'Even the {place} cannot hear hooves in the air.', 'It has jumped over worse than you.', 'Do not blink. It turns in mid-air.'],
  b:['It has waited on this colour since the day it was carved.', 'Across the {place}, one line. One blade.', 'It has never once set foot on the other colour.', 'The whole diagonal went quiet. {sq} went first.', 'Forgive me. This line was already open.', 'It drew its blade eleven moves ago.', 'The {place} has a crack in it now. Exactly diagonal.'],
  r:['The {place} is shaking. A tower is moving.', 'It slept in the corner for ages. It is awake.', 'You left a file open. A whole file.', 'Walls do not chase people. This one does.', 'Tell {sq} to brace itself.', 'It does not dodge. It has never needed to.', 'Something heavy is above the {place}.'],
  q:['Every road out of the {place} belongs to her.', 'She did not hurry. The board hurried for her.', 'Eight directions. No exits.', 'The {place} bows. She has not even begun.', 'She counted the ways to reach {sq}. She took them all.', 'Somebody made her get up.', 'You wanted her attention. Now survive it.'],
  k:['He stands up. The {place} holds its breath.', 'One step. That is all he is allowed. That is all he needs.', 'They hid him for twenty moves. He is done hiding.', 'The crown is heavy. The footstep is heavier.', '{sq} will tell its children about this.', 'He walks. Slowly. That is the frightening part.', 'The whole war is about him. He is tired of it.']};
const CLOSE = {
  p:['{sq} has fallen to a pawn.', 'It did not look back. It is not allowed to.', 'A small step. The {place} will never recover.', 'It may be only a pawn. It is a pawn on {sq}.', 'Behind it, no road. Ahead of it, everything.', 'Seven more like that, and it will wear a crown.'],
  n:['It was on {sq} before the sound arrived.', 'The hooves landed. The echo is still running.', 'Nobody drew the shape. Everybody felt it.', '{sq}. Of course it was {sq}.', 'It is already choosing the next two victims.', 'The {place} has a horse in it now.'],
  b:['Silence returned to the diagonal. {sq} did not.', 'The blade is back in its sleeve. The line remains.', 'It ended exactly as the angles promised.', 'From {sq}, it can see everything of one colour.', 'It bowed. Only a little. Only diagonally.', 'The {place} is now in two halves.'],
  r:['{sq} is not a square any more. It is a fortress.', 'The dust will settle. The rook will not.', 'Every stone of the {place} heard that.', 'The file is closed. The file is the rook.', 'It has arrived. The floor is sorry.', 'Try moving that.'],
  q:['She is on {sq}. Everyone else is just standing nearby.', 'The {place} asked for mercy. She was looking the other way.', 'Eight directions, and she used all of them politely.', 'She did not break a sweat. She broke {sq}.', 'This is what the other pieces have nightmares about.', 'All of that, for one square. She is worth it.'],
  k:['He has moved one square. History has moved with him.', 'The king is on {sq}. Kneel or castle.', 'It was only a step. The {place} cracked anyway.', 'He will not be taking questions.', 'He stands on {sq}. Try to move him.', 'One square. Exactly as the prophecy allows.']};
const TAKE = {p:['A pawn! It had a family of seven!', 'It was only a pawn. It was somebody\'s passed pawn.', 'It never saw it coming. It was facing the other way.'], n:['The horse has jumped for the last time.', 'It was going to fork you next move. It told everyone.', 'No more tricks. No more hooves.'], b:['The diagonal is empty now.', 'The bishop pair is just a bishop.', 'It saw only one colour. The blow came on it.'],
  r:['A tower that stood all game. Rubble.', 'Five points of stone, gone in one breath.', 'They said it would hold. They said that.'], q:['NOT THE QUEEN!', 'The sky went dark. The queen is gone. THE QUEEN IS GONE!', 'Nine points of royalty, scattered like sand.'], k:['']};
const fillIn = (s, sc) => s.replace(/\{sq\}/g, sc.to).replace(/\{place\}/g, sc.place);
const pick = (a, k) => a[((k % a.length) + a.length) % a.length];

/* ---------- building a scene ---------- */
const W = s => [s.charCodeAt(0) - 100.5, +s[1] - 4.5, 0], HEAD = {p:.735, n:.8, b:.93, r:.58, q:1.13, k:1.17}, WIDE = {p:.14, n:.13, b:.155, r:.178, q:.155, k:.165};
const rot2 = (d, a) => [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a), 0];
const yawOf = (t, d) => Math.atan2(d[1], d[0]) + (t === 'n' ? Math.PI : 0);
/* the parts of a broken piece: where it splits (in its own space) */
function cellsOf(t, how, seed){
  const H = HEAD[t] + .2;
  if (how === 'cut') { const g = .35 + .5 * h1(seed), c = H * .52; return [[Math.sin(g) * .25, 0, c - Math.cos(g) * .25], [-Math.sin(g) * .25, 0, c + Math.cos(g) * .25]]; }
  const n = how === 'dust' ? 12 : 9; return Array.from({length:n}, (_, i) => { const a = i * 2.4 + seed, r = .06 + .16 * h1(seed + i * 3); return [Math.cos(a) * r, Math.sin(a) * r, (i + .5) / n * H * 1.05]; });
}
const HOW = {p:'launch', n:'crush', b:'cut', r:'shatter', q:'dust', k:'topple'};
function wreck(v, how, s, E, d, seed){    // v: the victim standing still; s: seconds since the hit
  const cells = v.cells0 || (v.cells0 = cellsOf(v.t, how, seed)), out = [];
  if (how === 'crush' && s < .28) return [{...v, tall:lerp(1, .14, eOut(s / .28))}];
  if (how === 'topple' && s < .5) return [{...v, ax:V.cross([0, 0, 1], d), ang:eIn(s / .5) * 1.45, piv:0}];
  if (how === 'cut') { const k = Math.max(0, s - .35), g = eIn(Math.min(1, k / 1.1)); return cells.map((c, i) => ({...v, cells, cell:i, pos:i ? [v.pos[0] - d[1] * g * .38 , v.pos[1] + d[0] * g * .38, v.pos[2] - g * .36 + bump(k * 2) * .02] : v.pos, c0:c, ax:d, ang:i ? -g * 1.1 : 0, fade:how === 'cut' && s > 1.5 ? 1 - (s - 1.5) * 1.2 : 2})); }
  const s1 = how === 'crush' ? s - .28 : how === 'topple' ? s - .5 : s;
  cells.forEach((c, i) => { const a = h1(seed + i * 5) * TAU, q = .7 + h1(seed + i * 9), up = how === 'launch' ? 3.1 + 1.5 * h1(i) : how === 'dust' ? .7 + .5 * h1(i) : 1.5 + 1.4 * h1(i * 2), sp = how === 'dust' ? .25 : how === 'launch' ? .6 : 1.3, g = how === 'dust' ? -.25 : 4.2;
    const x = [Math.cos(a) * sp * q + d[0] * (how === 'dust' ? .2 : 1.1), Math.sin(a) * sp * q + d[1] * (how === 'dust' ? .2 : 1.1)], z = Math.max(.06 - c[2] * .85, up * s1 - g * s1 * s1 / 2);
    out.push({...v, cells, cell:i, c0:c, pos:[v.pos[0] + x[0] * s1, v.pos[1] + x[1] * s1, z], ax:[Math.sin(i), Math.cos(i * 2), .3], ang:s1 * (how === 'dust' ? 1 : 5) * (i % 2 ? 1 : -1), fade:how === 'dust' ? 1.1 - s1 * .8 : 1.8 - s1, tall:how === 'crush' ? .6 : 1}); });
  return out;
}

function build(G, m, promo){
  const c = m.color, t = m.piece, to = m.to, file = to.charCodeAt(0) - 97, rank = +to[1] - 1, E = F.EL[file], fl = m.flags || '', seed = file * 8 + rank + 'pnbrqk'.indexOf(t) * 64;
  let S = W(m.from), T = W(to), castle = fl.includes('k') ? 'k' : fl.includes('q') ? 'q' : '';
  const ep = fl.includes('e'), vsq = castle ? null : ep ? to[0] + m.from[1] : m.captured ? to : null, V0 = vsq ? W(vsq) : null;
  if (castle) { const r = m.from[1]; T = W((castle === 'k' ? 'g' : 'c') + r); }
  let dv = V.sub(T, S); if (V.len(dv) < .1) dv = [castle === 'k' ? 1 : -1, 0, 0]; const L = V.len(dv), d = V.unit(dv), r = [d[1], -d[0], 0], h = (file + rank) % 2 ? 1 : -1;
  const san = m.san || '', mate = san.includes('#'), check = !mate && san.includes('+');
  const men = []; let foe = null, rook = null, king = null;
  for (let f = 0; f < 8; f++) for (let k = 1; k < 9; k++) { const q = 'abcdefgh'[f] + k, p = G && G.get(q); if (!p || q === m.from || q === vsq) continue;
    if (castle && p.type === 'r' && p.color === c && +m.from[1] === k) { const mine = castle === 'k' ? f > m.from.charCodeAt(0) - 97 : f < m.from.charCodeAt(0) - 97; if (mine && (!rook || castle === 'q' ? !rook : true)) { rook = {q, x:W(q)}; continue; } }
    if (p.type === 'k' && p.color !== c) { king = W(q); foe = men.length; } men.push({t:p.type, c:p.color, pos:W(q)}); }
  const sc = {c, t, m, to, from:m.from, E, file, rank, S, T, d, r, h, L, men, foe, king, rook, castle, ep, V0, vt:m.captured, check:check && king, mate:mate && king, promo:m.promotion || null, seed, san,
    place:`${E.adj} ${F.PLACES[rank]}`, tech:`${E.adj} ${castle ? (castle === 'k' ? 'Fortress' : 'Grand Fortress') : TECH[t][rank]}`.toUpperCase()};
  sc.intro = castle ? `The king and the tower trade places. The ${sc.place} locks its doors.` : fillIn(pick(INTRO[t], file * 3 + rank * 5), sc);
  sc.close = castle ? 'Safe. For now. Dramatically safe.' : sc.promo ? `It walked seven squares. It is a ${NAME[sc.promo].toLowerCase()} now.` : fillIn(pick(CLOSE[t], file * 5 + rank), sc);
  if (sc.vt) sc.take = ep ? 'It ran past. It thought it was safe. IN PASSING!' : pick(TAKE[sc.vt], seed);
  sc.sfx = pick(E.sfx, rank);
  /* the shots, in seconds */
  const Q = [], add = (k, len, x) => Q.push({k, len, ...x});
  add('intro', t === 'p' ? 1.0 : t === 'q' || t === 'k' ? 1.25 : 1.1);
  if (sc.vt) add('face', .95); else if (t !== 'p') add('eyes', .6);
  add('attack', {p:.8, n:1.05, b:1.05, r:1.1, q:1.45, k:1.45}[t]);
  add('impact', .13);
  if (sc.promo) add('promo', 1.15);
  add('after', sc.vt ? 1.45 : sc.check || sc.mate ? 1.05 : 1.2);
  if (sc.check) add('check', .95); if (sc.mate) add('mate', 1.9);
  let tot = Q.reduce((a, s) => a + s.len, 0); const k = tot > 6.8 ? 6.8 / tot : tot < 3 ? 3 / tot : 1; let at = 0;
  Q.forEach(s => { s.real = s.len; s.at = at; s.len *= k; at += s.len; }); sc.shots = Q; sc.dur = at; sc.sub = {};
  return sc;
}

/* ---------- drawing a frame ---------- */
function stage(st, sc, t){
  const {b, f, w, h} = st, E = sc.E, X = {t, w, h, men:[], eyes:[], cam:null};
  b.setTransform(1, 0, 0, 1, 0, 0); f.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = f.globalAlpha = 1; f.clearRect(0, 0, w, h); b.fillStyle = '#000'; b.fillRect(0, 0, w, h);
  const asp = w / h, tight = asp < 1.35 ? Math.pow(1.35 / asp, .52) : 1;
  X.shake = 0;
  X.tall = asp < 1;
  X.look = (eye, target, fov = .75, roll = 0) => { const s = X.shake, k = Math.floor(t * 24); if (s) { eye = [eye[0] + (h1(k) - .5) * s, eye[1] + (h1(k + 9) - .5) * s, eye[2] + (h1(k + 5) - .5) * s]; } eye[2] = Math.max(.07, eye[2]); return X.cam = X3.camera(eye, target, Math.min(1.9, 2 * Math.atan(Math.tan(fov / 2) * tight)), roll, w, h); };
  X.world = (hot = true, glow = 1) => { F.arena(b, X.cam, E, sc.rank, t, sc.seed); F.floor(b, X.cam, E, hot ? [Math.round(sc.T[0] + 3.5), Math.round(sc.T[1] + 3.5)] : null, t, glow); };
  X.put = (m, o = {}) => { X.men.push(m); if (o.shadow !== false && !m.cells) F.shadow(b, X.cam, m.pos, .34 * (m.g || 1) * Math.max(.4, 1 - m.pos[2] * .25), .6 * Math.max(.15, 1 - m.pos[2] * .3)); if (o.eyes) X.eyes.push([m, o.eyes, o.dir || sc.d, o.open == null ? 1 : o.open]); return m; };
  X.hero = (pos, o = {}) => ({t:sc.t, c:sc.c, pos, yaw:yawOf(sc.t, sc.d), ...o});
  X.foe = o => ({t:sc.vt, c:sc.c === 'w' ? 'b' : 'w', pos:sc.V0, yaw:yawOf(sc.vt, V.unit(V.sub([0, 0, 0], sc.d))), ...o});
  /* everyone else watches from their squares; whoever stands in the camera's way fades */
  X.crowd = (o = {}) => { const e = X.cam.eye, q = V.sub(X.cam.target, e), n = V.dot(q, q); sc.men.forEach((m, i) => { if (o.skip === i) return; const p = [m.pos[0], m.pos[1], .5], k = c01(V.dot(V.sub(p, e), q) / n), D = V.len(V.sub(p, V.add(e, q, k))), y = yawOf(m.t, V.unit(V.sub(sc.T, V.add(m.pos, sc.d, -.01)))); let away = V.sub(m.pos, sc.T); away = V.unit([away[0], away[1], 0]);
    X.men.push({...m, yaw:y, dim:o.dim == null ? .62 : o.dim, fade:seg(D, .42, .95) * 1.01, ax:V.cross([0, 0, 1], away), ang:(o.lean || 0) * c01(1.6 - V.len(V.sub(m.pos, sc.T)) * .25)}); }); };
  return X;
}
/* fierce glowing eyes, drawn over the piece's face */
function drawEyes(c, cam, [m, mood, dir, open], E){
  open = Math.max(.02, open);
  const g = m.g || 1, r = [dir[1], -dir[0], 0], n = m.t === 'n', H = HEAD[m.t] * g * (m.tall || 1), wd = WIDE[m.t] * g, seen = V.dot(dir, V.unit(V.sub(cam.eye, m.pos)));
  for (const s of [-1, 1]) {
    const o = n ? [.12 * g, s * .078 * g] : [wd * .9, s * wd * .42], p = [m.pos[0] + dir[0] * o[0] + r[0] * o[1], m.pos[1] + dir[1] * o[0] + r[1] * o[1], m.pos[2] + H], nn = V.unit([dir[0] * (n ? .45 : 1) + r[0] * s * (n ? .9 : .4), dir[1] * (n ? .45 : 1) + r[1] * s * (n ? .9 : .4), 0]);
    const v = V.dot(nn, V.unit(V.sub(cam.eye, p))); if (v < .12) continue; const q = cam.p(p); if (!q) continue;
    const flip = V.dot(r, cam.r) * s > 0 ? 1 : -1, L = q.s * wd * (n ? .42 : .4) * (.35 + .65 * v), hgt = L * .55 * open; c.save(); c.translate(q.x, q.y); c.rotate(cam.roll); c.scale(flip, 1); c.shadowColor = mood === 'scared' ? 'rgba(255,255,255,.6)' : E.main; c.shadowBlur = L * 1.1;
    if (mood === 'scared') { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0, L * .72, L * .9 * open, 0, 0, TAU); c.fill(); c.shadowBlur = 0; c.fillStyle = '#0a0610'; c.beginPath(); c.arc(0, 0, L * .22, 0, TAU); c.fill(); }
    else { c.fillStyle = E.hot; c.beginPath(); c.moveTo(-L, hgt * .55); c.quadraticCurveTo(-L * .2, -hgt * .5, L, -hgt * 1.25); c.quadraticCurveTo(L * .9, hgt * .8, -L * .1, hgt * .85); c.closePath(); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#0a0610'; c.lineWidth = L * .06; c.stroke(); c.fillStyle = E.main; c.beginPath(); c.arc(L * .1, 0, Math.max(.1, hgt * .42), 0, TAU); c.fill(); c.stroke(); c.lineWidth = L * .2; c.beginPath(); c.moveTo(-L * 1.05, hgt * .3 - L * .12); c.quadraticCurveTo(-L * .2, -hgt * .75 - L * .1, L * 1.1, -hgt * 1.4 - L * .15); c.stroke(); }
    c.restore();
  }
}
/* eight ways to look at a piece at o that faces d; u 0..1 */
function choreo(X, k, u, o, d, r, h, H, z = 0){
  const at = (a, dist, up) => { const e = rot2(d, a * h); return [o[0] + e[0] * dist, o[1] + e[1] * dist, z + up]; }, mid = [o[0], o[1], z + H * .62], e = eOut(u), i = eIO(u);
  switch (k) {
    case 0: return X.look(at(.35 - .1 * u, 2.5, lerp(.12, 1.25, i)), mid, .72, .06 * h);
    case 1: return X.look(at(lerp(-1.25, .3, e), 2.35, .5), mid, .74);
    case 2: return X.look(at(.22, lerp(5.2, 1.75, e), .3), mid, .72);
    case 3: { const D = lerp(1.35, 5.6, i); return X.look(at(-.3, D, .55), mid, 2 * Math.atan(.72 / D)); }
    case 4: return X.look(at(lerp(2.4, .4, e), lerp(3.4, 2.2, e), lerp(3.6, .7, e)), mid, .8);
    case 5: return X.look(at(.75, 2.3, .22), mid, .76, lerp(.5, .16, e) * h);
    case 6: return X.look(at(.1, lerp(.72, 3.1, i), lerp(H + .02, .6, i)), [mid[0], mid[1], z + lerp(H, H * .6, i)], .8, -.08 * h);
    default: return X.look(at(-.5 + .15 * u, lerp(6.8, 3.9, e), .16), [mid[0], mid[1], z + H * .7], .42);
  }
}
/* a knight is all profile, so the camera stands to its side */
const side = (sc, t) => t === 'n' ? rot2(sc.d, .95 * sc.h) : sc.d;
const SHOT = {
  intro(X, sc, u, s, st){
    const {b, f, w, h} = st, E = sc.E, H = HEAD[sc.t] + .2; choreo(X, sc.rank, u, sc.S, side(sc, sc.t), sc.r, sc.h, H); X.world(false);
    const g = eOut(u * 1.6); F.word(b, E.adj.toUpperCase(), w * (.5 + sc.h * .02 * (1 - 2 * u)), h * .4, h * .5, {max:w * 1.02, fill:rgba(E.mainv, .17 * g), line:rgba(E.mainv, .5 * g), lw:.012, skew:-.12});
    X.crowd(); F.ringWave(b, X.cam, E, sc.S, .5 + (u * 2.4) % 1.2, .8 * (1 - (u * 2) % 1)); F.aura(b, X.cam, E, sc.S, g, X.t, false);
    X.put(X.hero([sc.S[0], sc.S[1], bump(u * 1.1) * .06]), {eyes:'fierce', open:back(seg(u, .3, .55))}); X.top = () => F.aura(f, X.cam, E, sc.S, g, X.t, true);
  },
  eyes(X, sc, u, s, st){ const {b, f, w, h} = st, E = sc.E, H = HEAD[sc.t], e = rot2(sc.d, (sc.t === 'n' ? 1.15 : .28) * sc.h);
    X.look([e[0] * .95, e[1] * .95, H + .05], [0, 0, H - .02], .62, .1 * sc.h); b.fillStyle = rgba(E.deepv); b.fillRect(0, 0, w, h); F.stream(b, w, h, E, X.t, .1 * sc.h, .75, 90, 4);
    X.men.push(X.hero([-.0 + sc.r[0] * .12 * (1 - u), sc.r[1] * .12 * (1 - u), 0])); X.eyes.push([X.men[0], 'fierce', sc.d, back(seg(u, .18, .42))]);
    X.top = () => { const y = h * .5, H2 = h * .26 * back(seg(u, 0, .28)) * (1 - eIn(seg(u, .9, 1))), k = h * .1 * sc.h; f.fillStyle = '#000'; F.path(f, [[0, 0], [w, 0], [w, y - H2 - k], [0, y - H2 + k]]); f.fill(); F.path(f, [[0, h], [w, h], [w, y + H2 - k], [0, y + H2 + k]]); f.fill(); f.strokeStyle = E.hot; f.lineWidth = h * .008; F.path(f, [[0, y - H2 + k], [w, y - H2 - k]]); f.stroke(); F.path(f, [[0, y + H2 + k], [w, y + H2 - k]]); f.stroke();
      const q = seg(u, .4, .75); if (q > 0 && q < 1) { const m = X.cam.p([sc.d[0] * .15 + sc.r[0] * .06 * sc.h, sc.d[1] * .15 + sc.r[1] * .06 * sc.h, H]); if (m) { const R = h * .3 * bump(q); f.fillStyle = '#fff'; f.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + q, l = i % 2 ? R * .08 : R * (i % 4 ? .45 : 1); f.lineTo(m.x + Math.cos(a) * l, m.y + Math.sin(a) * l); } f.fill(); } } };
  },
  /* the two of them, face to face */
  face(X, sc, u, s, st){ const {b, f, w, h} = st, E = sc.E, gap = lerp(1.05, .78, eOut(u)) * (w < h ? .52 : 1), Ha = HEAD[sc.t], Hv = HEAD[sc.vt], mid = (Ha + Hv) / 2 * .86, side = sc.h, O = [0, 0, 0];
    X.look([sc.r[0] * side * 2.35 + sc.d[0] * (.35 - u * .5), sc.r[1] * side * 2.35 + sc.d[1] * (.35 - u * .5), mid + .02], [0, 0, mid], .78, .05 * side);
    b.fillStyle = '#07050b'; b.fillRect(0, 0, w, h); const A = X.cam.p(V.add([0, 0, Ha], sc.d, -gap)), B = X.cam.p(V.add([0, 0, Hv], sc.d, gap)), left = A.x < B.x, M = w / 2 + (left ? -1 : 1) * w * .02, k = h * .16; b.save(); F.path(b, left ? [[0, 0], [M + k, 0], [M - k, h], [0, h]] : [[w, 0], [M + k, 0], [M - k, h], [w, h]]); b.clip(); b.fillStyle = rgba(E.deepv, 1, 1.5); b.fillRect(0, 0, w, h); F.stream(b, w, h, E, X.t, left ? 0 : Math.PI, .6, 70, 3); b.restore();
    b.save(); F.path(b, left ? [[w, 0], [M + k, 0], [M - k, h], [w, h]] : [[0, 0], [M + k, 0], [M - k, h], [0, h]]); b.clip(); F.radial(b, w, h, B.x, B.y, E, X.t, .5, .16, 70, 'rgba(190,190,215,.22)'); b.restore();
    X.men.push(X.hero(V.add(O, sc.d, -gap)), X.foe({pos:V.add([(h1(Math.floor(X.t * 24)) - .5) * .02, 0, 0], sc.d, gap)})); X.eyes.push([X.men[0], 'fierce', V.unit(V.add(sc.d, sc.r, side * .75)), back(seg(u, .1, .3))], [X.men[1], 'scared', V.unit(V.add(V.sub(O, sc.d), sc.r, side * .75)), back(seg(u, .25, .5)) * (1 + .15 * bump(u * 3 % 1))]);
    X.top = () => { const P = [[M + k, 0], [M - k, h]], g = eOut(seg(u, 0, .2)); f.strokeStyle = '#fff'; f.lineWidth = h * .012 * g; F.path(f, P); f.stroke(); F.bolt(f, {x:M + k, y:0}, {x:M - k, y:h}, E, Math.floor(X.t * 12), h * .008 * g, .9);
      const z = seg(u, .1, .45); F.word(f, 'VS', M, h * .52, Math.min(h, w * 1.1) * lerp(.5, .2, eOut(z)), {fill:'#fff', line:'#000', lw:.16, a:z}); F.word(f, NAME[sc.t].toUpperCase(), A.x, h * (w < h ? .72 : .8), h * .1, {max:w * .36, fill:E.hot, line:'#000', lw:.2, a:eOut(z)}); F.word(f, NAME[sc.vt].toUpperCase(), B.x, h * (w < h ? .72 : .8), h * .1, {max:w * .36, fill:'#cfcbdc', line:'#000', lw:.2, a:eOut(z)}); };
  },
  attack(X, sc, u, s, st){ if (sc.castle) return SHOT.castle(X, sc, u, s, st); ATK[sc.t](X, sc, u, s, st);
    const {f, w, h} = st, q = seg(u, .02, .2), out = seg(u, .62, .82); if (q > 0 && out < 1) { const old = X.top; X.top = () => { old && old(); const y = h * (w < h ? .27 : .3), x = w * .5; F.word(f, sc.tech + '!', x + sc.h * w * (.7 * (1 - eOut(q)) - .8 * eIn(out)), y, h * (w < h ? .09 : .17), {max:w * .92, fill:sc.E.hot, line:'#050308', lw:.18, skew:-.22, rot:-.035 * sc.h}); }; } },
  impact(X, sc, u, s, st){ const {b, w, h} = st, E = sc.E; X.look(V.add(V.add(sc.T, sc.r, 2.1 * sc.h), [sc.d[0] * -.9, sc.d[1] * -.9, .7]), [sc.T[0], sc.T[1], .45], .7, .1 * sc.h); const p = X.cam.p([sc.T[0], sc.T[1], .4]);
    b.fillStyle = rgba(E.mainv, 1, .72); b.fillRect(0, 0, w, h); F.dots(b, w, h, p.x, p.y, '#000', .1); F.radial(b, w, h, p.x, p.y, E, X.t, 1, .2, 60, '#000');
    X.men.push(X.hero([sc.T[0], sc.T[1], 0], {flat:[0, 0, 0, 1]})); if (sc.vt) X.men.push(X.foe({flat:[1, 1, 1, 1], pos:V.add(sc.V0, sc.d, .34), ax:sc.r, ang:.3})); },
  after(X, sc, u, s, st){ const {b, f, w, h} = st, E = sc.E, who = sc.promo || sc.t, H = HEAD[who] + .2, sec = s, T = [sc.T[0], sc.T[1], 0]; X.shake = .11 * Math.max(0, 1 - sec * 2.6) ** 2; const kk = (sc.rank * 3 + 'pnbrqk'.indexOf(sc.t) * 2 + 1) % 8;
    choreo(X, who === 'n' ? [0, 2, 5][kk % 3] : kk === 6 ? 0 : kk, .25 + .6 * u, T, who === 'n' ? rot2(sc.d, -.95 * sc.h) : V.unit(V.add(sc.d, sc.r, .5 * sc.h)), sc.r, -sc.h, H); X.world(true);
    const g = back(seg(u, .04, .2)); F.word(b, sc.castle ? (sc.castle === 'k' ? 'O-O' : 'O-O-O') : sc.to, w * .5, h * .4, h * .78 * (.6 + .4 * g), {max:w * .95, fill:rgba(E.mainv, .3 * c01(g)), line:rgba(E.hotv, .85 * c01(g)), lw:.02, skew:-.12});
    X.crowd({lean:.35 * bump(seg(sec, 0, 1.1))}); const R = {p:.75, n:.95, b:.9, r:1.3, q:1.35, k:1.2}[sc.t] * (sc.vt ? 1.1 : 1), life = c01(sec / 1.25); F.ringWave(b, X.cam, E, T, .3 + eOut(sec / 1.1) * 3.4 * R, 1 - c01(sec / 1.1)); if (sc.t === 'k' || sc.t === 'r') F.ringWave(b, X.cam, E, T, .2 + eOut(seg(sec, .15, 1.3)) * 2.4 * R, 1 - seg(sec, .15, 1.3)); F.burst(b, X.cam, E, T, life, R, X.t, false);
    if (sc.t === 'r' || sc.t === 'k' || sc.t === 'n') cracks(b, X.cam, E, T, eOut(sec * 5), R, sc.seed);
    const sq = 1 - .22 * Math.exp(-sec * 7) * Math.cos(sec * 26); X.put({...X.hero(T), t:who, yaw:yawOf(who, sc.d), tall:sq}, {eyes:'fierce', open:1 - .9 * bump(seg(sec, .5, .62))});
    if (sc.castle) X.put({t:'r', c:sc.c, pos:[sc.T[0] + (sc.castle === 'k' ? -1 : 1), sc.T[1], 0], tall:sq}); if (sc.castle) towers(X, sc, eOut(sec * 1.6));
    if (sc.vt) for (const m of wreck(sc.vm || (sc.vm = X.foe({pos:sc.t === 'b' ? V.add(sc.V0, sc.r, -.8 * sc.h) : sc.V0})), HOW[sc.t], sec * .9, E, sc.t === 'b' ? sc.r.map(x => -x * sc.h) : sc.d, sc.seed)) X.men.push(m);
    X.top = () => { F.burst(f, X.cam, E, T, life, R, X.t, true); F.debris(f, X.cam, E, T, c01(sec / 1.1), 34, R * 1.3, X.t); const z = seg(sec, 0, .16), o = seg(sec, .5, .8); if (o < 1) F.word(f, sc.sfx, w * (.5 + .2 * sc.h), h * .23, h * .16 * lerp(1.8, 1, eOut(z)), {max:w * .55, fill:E.main, line:'#050308', lw:.2, skew:-.3, rot:-.14 * sc.h, a:z * (1 - o)}); }; },
  castle(X, sc, u, s, st){ const {b, f, w} = st, E = sc.E, a = sc.S, z = sc.T, ra = sc.rook ? sc.rook.x : V.add(z, sc.d, 1), rz = [z[0] + (sc.castle === 'k' ? -1 : 1), z[1], 0], up = sc.S[1] < 0 ? 1 : -1, e = eIO(seg(u, .15, .8)), arc = (A, B, side) => q => [lerp(A[0], B[0], q), lerp(A[1], B[1], q) + up * side * bump(q) * .75, side > 0 ? bump(q) * .5 : 0], K = arc(a, z, 1), R = arc(ra, rz, 0);
    X.look([(z[0] + rz[0]) / 2 + sc.d[0] * lerp(-1.6, 1.2, u), z[1] + up * lerp(4.4, 3.3, u), lerp(.5, 1.6, eIO(u))], [(z[0] + rz[0]) / 2, z[1], .55], .72, .05); X.world(true); X.crowd(); F.ribbon(b, X.cam, E, K, Math.max(0, e - .6), e, .5, X.t); F.ribbon(b, X.cam, E, R, Math.max(0, e - .6), e, .5, X.t);
    X.put(X.hero(K(e), {yaw:X.t * 9 * bump(e)})); X.put({t:'r', c:sc.c, pos:R(e), yaw:-X.t * 9 * bump(e)}); towers(X, sc, eOut(seg(u, .7, 1)) * .4); X.top = () => { if (u > .45 && u < .75) { const p = X.cam.p([(K(e)[0] + R(e)[0]) / 2, z[1], .6]); if (p) F.slash(f, p, .5, w * .3, E, seg(u, .45, .75)); } }; },
  promo(X, sc, u, s, st){ const {b, f, w, h} = st, E = sc.E, T = [sc.T[0], sc.T[1], 0], k = seg(u, .38, .62), Z = lerp(0, 1.25, eIO(seg(u, 0, .45))) * (1 - eIn(seg(u, .82, 1))), e = rot2(sc.d, (.5 + u * 1.4) * sc.h); X.look([T[0] + e[0] * 3.3, T[1] + e[1] * 3.3, .35], [T[0], T[1], .7 + Z * .7], .85, .06); X.world(true); X.crowd({lean:.3});
    const a = X.cam.p([T[0], T[1], 0]), R = a ? a.s * (.28 + .35 * bump(u) + .5 * bump(k)) : 0; if (a) { const g = b.createLinearGradient(a.x - R, 0, a.x + R, 0); g.addColorStop(0, rgba(E.mainv, 0)); g.addColorStop(.3, rgba(E.mainv, .7)); g.addColorStop(.5, rgba(E.hotv, .95)); g.addColorStop(.7, rgba(E.mainv, .7)); g.addColorStop(1, rgba(E.mainv, 0)); b.fillStyle = g; b.fillRect(a.x - R, 0, 2 * R, a.y); }
    F.aura(b, X.cam, E, T, 1, X.t, false, .7, 2.6); const spin = X.t * 14 * (1 - u), wh = c01(1 - Math.abs(u - .5) * 5); X.put(u < .5 ? X.hero([T[0], T[1], Z], {yaw:spin, flat:[...E.hotv, wh]}) : {t:sc.promo, c:sc.c, pos:[T[0], T[1], Z], yaw:yawOf(sc.promo, sc.d) + spin * .3, g:.55 + .45 * back(seg(u, .5, .7)), flat:[...E.hotv, wh]}); X.top = () => { F.aura(f, X.cam, E, T, 1, X.t, true, .7, 2.6); const q = seg(u, .55, .72); if (q > 0) F.word(f, NAME[sc.promo].toUpperCase() + '!!', w * .5, h * .27, h * .24 * lerp(1.7, 1, eOut(q)), {max:w * .9, fill:'#fff', line:E.main, lw:.12, a:q}); }; },
  check(X, sc, u, s, st){ const {b, f, w, h} = st, E = sc.E, K = sc.king, a = V.unit(V.sub([sc.T[0], sc.T[1], 0], K)), side = [a[1], -a[0], 0], Z = [K[0], K[1], 0], j = (h1(Math.floor(X.t * 24)) - .5) * .03; X.shake = .03; X.look(V.add(V.add(Z, a, 1.75 - .3 * u), [side[0] * .9 * sc.h, side[1] * .9 * sc.h, .28]), [K[0], K[1], .85], .78, -.14 * sc.h); X.world(false); F.radial(b, w, h, w / 2, h * .45, E, X.t, .3, .3, 80); X.crowd({skip:sc.foe});
    F.ringWave(b, X.cam, E, Z, .45 + .2 * (1 - eOut(u * 3)), .9, .08); X.put({t:'k', c:sc.c === 'w' ? 'b' : 'w', pos:[K[0] + j, K[1], 0], yaw:yawOf('k', a)}, {eyes:'scared', dir:a, open:1}); X.top = () => { const p = X.cam.p([K[0], K[1], 1.17]), q = seg(u, 0, .18); F.stream(f, w, h, E, X.t, .06, .12, 14, 3); F.word(f, 'CHECK!', w * .5, h * (w < h ? .68 : .74), h * .27 * lerp(1.9, 1, eOut(q)), {max:w * .92, fill:E.main, line:'#050308', lw:.17, a:q, rot:-.04}); }; },
  mate(X, sc, u, s, st){ const {b, f, w, h} = st, E = sc.E, K = sc.king, a = V.unit(V.sub([sc.T[0], sc.T[1], 0], K)), side = [a[1], -a[0], 0], Z = [K[0], K[1], 0], hit = .36, e = rot2(a, (-.5 + u * 1.1) * sc.h), v = {t:'k', c:sc.c === 'w' ? 'b' : 'w', pos:Z, yaw:yawOf('k', a)}; X.shake = u < hit ? .02 : .14 * Math.max(0, 1 - (u - hit) * 5); X.look([K[0] + e[0] * lerp(1.7, 3.1, eIO(u)), K[1] + e[1] * lerp(1.7, 3.1, eIO(u)), lerp(.35, .9, u)], [K[0], K[1], lerp(.95, .7, u)], .78, .08 * sc.h); X.world(false); X.crowd({skip:sc.foe, lean:.4 * seg(u, hit, .5)});
    if (u < hit) { F.radial(b, w, h, w / 2, h * .45, E, X.t, .35, .24, 80); X.put(v, {eyes:'scared', dir:a}); X.top = () => { const p = X.cam.p([K[0], K[1], .7]); if (p) for (let i = 0; i < 5; i++) F.slash(f, p, i * 1.25 + .4, h * .42, E, seg(u, i * .055, i * .055 + .16), .06); }; }
    else { const z = (u - hit) / (1 - hit), q = seg(z, .08, .24); F.word(b, 'CHECK', w * .5, h * (w < h ? .24 : .27), h * .34 * lerp(1.6, 1, eOut(q)), {max:w * .94, fill:rgba(E.mainv, .85 * q), line:'#050308', lw:.05}); F.word(b, 'MATE', w * .5, h * (w < h ? .4 : .6), h * .42 * lerp(1.6, 1, eOut(seg(z, .2, .36))), {max:w * .94, fill:rgba(E.hotv, .92 * seg(z, .2, .3)), line:'#050308', lw:.05}); F.ringWave(b, X.cam, E, Z, .3 + eOut(z) * 4, 1 - z); F.burst(b, X.cam, E, Z, z * .95, .85, X.t, false); wreck(v, 'dust', z * 1.15, E, a, 7).forEach(m => X.men.push(m)); X.top = () => { F.burst(f, X.cam, E, Z, z * .95, .85, X.t, true); F.debris(f, X.cam, E, Z, z, 46, 1.6, X.t); }; } }
};
function cracks(c, cam, E, o, u, R, seed){ c.lineJoin = 'miter'; for (let i = 0; i < 11; i++) { const P = []; let a = i / 11 * TAU + h1(seed + i) * .4, p = [o[0], o[1], .012]; for (let k = 0; k < 6; k++) { const q = cam.p(p); if (q) P.push([q.x, q.y]); if (k / 6 > u) break; a += (h1(seed + i * 7 + k) - .5) * 1.1; p = [p[0] + Math.cos(a) * .28 * R, p[1] + Math.sin(a) * .28 * R, .012]; } if (P.length < 2) continue; F.path(c, P); c.strokeStyle = '#000'; c.lineWidth = cam.w / 260; c.stroke(); c.strokeStyle = rgba(E.hotv, .8); c.lineWidth = cam.w / 900; c.stroke(); } }
/* castling: a ring of towers rises around the two of them, on the side away from the camera */
const towers = (X, sc, k) => { if (k <= .02) return; const o = [(sc.T[0] * 2 + (sc.castle === 'k' ? -1 : 1)) / 2, sc.T[1]], a0 = Math.atan2(X.cam.f[1], X.cam.f[0]); for (let i = 0; i < 5; i++) { const a = a0 + (i - 2) * .52, g = i % 2 ? 1.9 : 2.5; X.men.push({t:'r', c:sc.c, pos:[o[0] + Math.cos(a) * 3.1, o[1] + Math.sin(a) * 3.1, -1.1 * g * (1 - k)], g, dim:.5}); } };
const victim = (X, sc, o = {}) => { if (sc.vt) X.put(X.foe({pos:V.add(sc.V0, [(h1(Math.floor(X.t * 24)) - .5) * .03, 0, 0])}), {eyes:'scared', dir:V.sub([0, 0, 0], sc.d), ...o}); };
const ghosts = (X, sc, P, u, n, step, o = {}) => { for (let i = n; i > 0; i--) { const q = u - i * step; if (q > 0) X.men.push(X.hero(P(q), {flat:[...sc.E.mainv, .82], fade:.62 - i * .11, ...o})); } };

/* ---------- the six attacks ---------- */
const ATK = {
  /* pawn: crouches, then one flat-out dash and a hop onto the square */
  p(X, sc, u, s, st){ const {b, f, w, h} = st, E = sc.E, P = q => { const k = eIO(seg(q, .2, .85)); return [lerp(sc.S[0], sc.T[0], k), lerp(sc.S[1], sc.T[1], k), bump(seg(q, .55, 1)) * .55]; }, p = P(u), a = (sc.rank - 3.5) * .11, e = rot2(sc.r.map(x => x * sc.h), a); X.look([p[0] + e[0] * 2.3 - sc.d[0] * .5, p[1] + e[1] * 2.3 - sc.d[1] * .5, .22 + .07 * (sc.rank % 3)], V.add([p[0], p[1], .5 + p[2] * .5], sc.d, .25), .72, .09 * sc.h); X.world(true);
    const dir = V.dot(sc.d, X.cam.r) > 0 ? Math.PI : 0; F.stream(b, w, h, E, X.t, dir, .5 * seg(u, .15, .3), 60, 5); X.crowd(); victim(X, sc); F.ribbon(b, X.cam, E, q => V.add(P(q), [0, 0, .4]), Math.max(0, u - .4), u, .55, X.t); ghosts(X, sc, P, u, 4, .06); const c = bump(seg(u, 0, .24));
    X.put(X.hero(p, {tall:1 - .3 * c + .12 * bump(seg(u, .25, .6)), ax:sc.r.map(x => -x), ang:.5 * bump(seg(u, .2, .8))}), {eyes:'fierce'}); X.top = () => { F.aura(f, X.cam, E, p, 1 - seg(u, .3, .5), X.t, true); F.stream(f, w, h, E, X.t + 5, dir, .28 * seg(u, .2, .35), 16, 8); }; },
  /* knight: leaps the long leg, hangs in the air, turns the corner and dives */
  n(X, sc, u, s, st){ const {b, f, w, h} = st, E = sc.E, dx = sc.T[0] - sc.S[0], dy = sc.T[1] - sc.S[1], C = Math.abs(dx) > Math.abs(dy) ? [sc.T[0], sc.S[1], 0] : [sc.S[0], sc.T[1], 0], top = 2 + .12 * sc.rank, P = q => { const a = eIO(seg(q, .14, .5)), z = eIn(seg(q, .64, 1)), o = V.mix(V.mix(sc.S, C, a), V.mix(C, sc.T, z), seg(q, .5, .64)); return [o[0], o[1], top * eOut(seg(q, .14, .5)) * (1 - z)]; }, p = P(u), m = V.mix(sc.S, sc.T, .5);
    const e = rot2(sc.d, (1.25 + (sc.rank - 3.5) * .09) * sc.h); X.look([m[0] + e[0] * lerp(3.1, 2.7, u), m[1] + e[1] * lerp(3.1, 2.7, u), .25 + .05 * (sc.file % 4) + p[2] * .42], [lerp(m[0], p[0], .75), lerp(m[1], p[1], .75), .5 + p[2] * .85], .9, .07 * sc.h * Math.sin(u * 4)); X.world(true); X.crowd(); victim(X, sc);
    F.ribbon(b, X.cam, E, q => V.add(P(q), [0, 0, .45]), Math.max(.1, u - .5), u, .62, X.t); ghosts(X, sc, P, u, 4, .05); const l1 = V.unit(V.sub(C, sc.S)), l2 = V.unit(V.sub(sc.T, C)), k = eIO(seg(u, .46, .66)), a0 = Math.atan2(l1[1], l1[0]); let da = Math.atan2(l2[1], l2[0]) - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); const face = [Math.cos(a0 + da * k), Math.sin(a0 + da * k), 0], tip = [face[1], -face[0], 0];
    X.put(X.hero(p, {yaw:yawOf('n', face), ax:tip, piv:.4, ang:-.55 * bump(seg(u, 0, .4)) + .75 * seg(u, .6, .75) * (1 - seg(u, .94, 1))}), {eyes:'fierce', dir:face}); X.top = () => { const q = seg(u, .47, .66); if (q > 0 && q < 1) { const g = X.cam.p(V.add(p, [0, 0, .5])); if (g) { F.radial(f, w, h, g.x, g.y, E, X.t, .5 * bump(q), .22, 60); F.slash(f, g, 1.1, g.s * 1.5, E, q, .5); } } if (u > .66) F.stream(f, w, h, E, X.t, Math.PI / 2, .35, 26, 7); }; },
  /* bishop: gone in one draw of the blade; the cuts arrive afterwards */
  b(X, sc, u, s, st){ const {b, f, w, h} = st, E = sc.E, far = sc.vt ? .85 : 0, P = q => { const k = eIO(seg(q, .22, .4)); return [lerp(sc.S[0], sc.T[0] + sc.d[0] * far, k), lerp(sc.S[1], sc.T[1] + sc.d[1] * far, k), 0]; }, p = P(u), e = rot2(sc.d, (.95 + (sc.rank - 3.5) * .1) * sc.h), z = lerp(2.9, 2.3, u); X.look([sc.T[0] + e[0] * z, sc.T[1] + e[1] * z, .5 + .13 * (sc.rank % 5)], V.add([sc.T[0], sc.T[1], .5], sc.d, u < .35 ? -.6 * (1 - u / .35) * Math.min(2, sc.L) : 0), .8, -.12 * sc.h); X.world(true); X.crowd(); victim(X, sc);
    const line = X.cam.poly([V.add(V.add(sc.S, sc.r, .05), [0, 0, .02]), V.add(V.add(sc.T, sc.r, .05), sc.d, 7), V.add(V.add(sc.T, sc.r, -.05), sc.d, 7), V.add(sc.S, sc.r, -.05)]); if (line && u > .2) { F.path(b, line); b.closePath(); b.fillStyle = rgba(E.hotv, .9 * (1 - seg(u, .7, 1))); b.fill(); }
    F.ribbon(b, X.cam, E, q => V.add(P(q), [0, 0, .55]), .2, Math.min(u, .42), .5 * (1 - seg(u, .5, .9)), X.t); if (u < .45) ghosts(X, sc, P, u, 4, .02); const turn = seg(u, .5, .62); X.put(X.hero(p, {ax:sc.r.map(x => -x), ang:.32 * bump(seg(u, .12, .45))}), {eyes:'fierce', dir:sc.d});
    X.top = () => { const g = X.cam.p([sc.T[0], sc.T[1], .55]); if (g) for (let i = 0; i < 3 + sc.rank % 3; i++) F.slash(f, {x:g.x + (h1(sc.seed + i) - .5) * g.s * .5, y:g.y + (h1(sc.seed + i * 3) - .5) * g.s * .5}, (i % 2 ? .75 : -.75) + (h1(sc.seed + i * 5) - .5) * .5, g.s * (1.1 + .25 * i), E, seg(u, .46 + i * .085, .74 + i * .085), .1 + .05 * sc.file % .3); }; },
  /* rook: either straight through (even ranks) or straight down from the sky (odd ranks) */
  r(X, sc, u, s, st){ const {b, f, w, h} = st, E = sc.E, T = sc.T, Z0 = [T[0], T[1], 0];
    if (sc.rank % 2) { const k = eIn(seg(u, .18, .97)), P = q => { const z = eIn(seg(q, .18, .97)); return [lerp(sc.S[0], T[0], z), lerp(sc.S[1], T[1], z), 0]; }, p = P(u), g = 1 + .35 * seg(u, .2, .8), j = .035 * (1 - k); X.shake = .05 + .05 * k; X.look([T[0] + sc.d[0] * 1.9 + sc.r[0] * sc.h * .75, T[1] + sc.d[1] * 1.9 + sc.r[1] * sc.h * .75, .16 + .03 * sc.file], [lerp(p[0], T[0], .35), lerp(p[1], T[1], .35), .6], .9, .1 * sc.h); X.world(true); const c = X.cam.p([p[0], p[1], .5]); if (c) F.radial(b, w, h, c.x, c.y, E, X.t, .5 * seg(u, .15, .5), .2, 80); X.crowd({lean:.4 * k}); victim(X, sc); cracks(b, X.cam, E, p, 1, 1.1, 3 + Math.floor(u * 9));
      X.put(X.hero([p[0] + (h1(Math.floor(X.t * 24)) - .5) * j, p[1], 0], {g}), {eyes:'fierce'}); X.top = () => { for (const sd of [-1, 1]) F.debris(f, X.cam, E, V.add(p, sc.r, .4 * sd), (u * 3.1) % 1, 16, 1, X.t); F.stream(f, w, h, E, X.t, Math.PI / 2 * sc.h * .2, .12, 12, 5); }; }
    else { const up = seg(u, 0, .34), down = seg(u, .42, .98) ** 2.2, g = 1 + .7 * down * (1 - seg(u, .95, 1) * .6); if (u < .4) { const z = eIn(up) * 7; X.look(V.add(V.add(sc.S, sc.r, 2 * sc.h), [sc.d[0] * .9, sc.d[1] * .9, .25]), [sc.S[0], sc.S[1], .6 + Math.min(1.7, z * .8)], .95); X.world(false); X.crowd({lean:.25}); victim(X, sc); F.ringWave(b, X.cam, E, sc.S, .3 + up * 3, 1 - up); F.ribbon(b, X.cam, E, q => [sc.S[0], sc.S[1], q * z], 0, 1, .7, X.t); X.put(X.hero([sc.S[0], sc.S[1], z], {tall:1 + .4 * up}), {eyes:'fierce'}); X.top = () => { F.debris(f, X.cam, E, sc.S, up, 26, 1.1, X.t); F.stream(f, w, h, E, X.t, -Math.PI / 2, .4 * up, 30, 6); }; }
      else { const e = rot2(sc.d, (.8 + .1 * sc.file) * sc.h), z = 5.2 * (1 - down); X.shake = .05 * down; X.look([T[0] + e[0] * 3.3, T[1] + e[1] * 3.3, .22], [T[0], T[1], .7 + z * .3], 1.15, -.08 * sc.h); X.world(true); X.crowd({lean:.35 * down}); F.shadow(b, X.cam, Z0, .2 + .8 * seg(u, .4, .95), .8); victim(X, sc); for (let i = 0; i < 3; i++) F.ringWave(b, X.cam, E, Z0, .25 + 1.5 * (1 - (seg(u, .4, .98) * 1.6 + i / 3) % 1), .7); { F.ribbon(b, X.cam, E, q => [T[0], T[1], z + 6 - q * 6 + .5], 0, 1, 1.1, X.t); X.put(X.hero([T[0], T[1], z], {g}), {eyes:'fierce', dir:V.unit(e)}); } X.top = () => F.stream(f, w, h, E, X.t, Math.PI / 2, .5 * seg(u, .5, .7), 40, 8); } } },
  /* queen: rises, splits into eight, and every one of them comes down on the same square */
  q(X, sc, u, s, st){ const {b, f, w, h} = st, E = sc.E, up = eIO(seg(u, 0, .26)), out = back(seg(u, .26, .44)), go = eIn(seg(u, .58, .96)), O = V.mix(sc.S, sc.T, eIO(seg(u, .2, .5))), Z = 1.35 * up * (1 - go), a0 = u * 2.2 * sc.h + sc.rank * .4, e = rot2(sc.d, (.4 + sc.file * .12 + u * 1.3) * sc.h), D = lerp(3, 4.6, eIO(seg(u, .2, .5))) - go * .8; X.look([O[0] + e[0] * D, O[1] + e[1] * D, lerp(.4, 1.5 + .28 * (sc.rank % 5), eIO(seg(u, .2, .55)))], [O[0], O[1], .55 + Z * .65], .85, .05 * sc.h); X.world(true); X.crowd({lean:.3 * go}); victim(X, sc);
    F.aura(b, X.cam, E, [O[0], O[1], Z], 1, X.t, false, .55, 1.7); const R = 1.65 * out * (1 - go), q8 = Array.from({length:8}, (_, i) => { const a = a0 + i / 8 * TAU; return [O[0] + Math.cos(a) * R, O[1] + Math.sin(a) * R, Z]; });
    if (out > 0) { F.ringWave(b, X.cam, E, [O[0], O[1], 0], 1.65 * out + .1, .8 * (1 - go), .06); q8.forEach((p, i) => { const A = X.cam.p(V.add(p, [0, 0, .7])), B = X.cam.p([sc.T[0], sc.T[1], .05]); if (A && B && u > .44) { b.strokeStyle = rgba(E.hotv, .8 * seg(u, .44 + i * .012, .5 + i * .012)); b.lineWidth = A.s * .03; F.path(b, [[A.x, A.y], [B.x, B.y]]); b.stroke(); b.strokeStyle = rgba(E.mainv, .35); b.lineWidth = A.s * .09; b.stroke(); } X.men.push(X.hero(p, {flat:[...E.mainv, .55], fade:.8 * c01(out), yaw:a0 + i})); }); }
    X.put(X.hero([O[0], O[1], Z], {yaw:yawOf('q', sc.d) + X.t * 3 * up * (1 - go), fade:out > .5 && go < .9 ? .999 : 2}), {eyes:'fierce'}); X.top = () => { F.aura(f, X.cam, E, [O[0], O[1], Z], 1, X.t, true, .55, 1.7); if (go > 0) { const p = X.cam.p([sc.T[0], sc.T[1], .3]); if (p) F.radial(f, w, h, p.x, p.y, E, X.t, .4 * go, .3, 70); } }; },
  /* king: one slow step, and the world gives way under it */
  k(X, sc, u, s, st){ const {b, f, w, h} = st, E = sc.E, k = eIO(seg(u, .2, .9)), step = bump(seg(u, .2, .9)), p = [lerp(sc.S[0], sc.T[0], k), lerp(sc.S[1], sc.T[1], k), step * .32], e = rot2(sc.d, (.18 + .07 * sc.file) * sc.h), D = lerp(3.6, 2.5, eOut(u)); X.shake = .02 + .03 * k; X.look([sc.T[0] + e[0] * D, sc.T[1] + e[1] * D, .13 + .05 * (sc.rank % 4)], [p[0], p[1], .82], lerp(.62, .72, u), .05 * sc.h); X.world(true); const g = X.cam.p([p[0], p[1], .9]);
    if (g) { const R = g.s * (1.1 + .12 * Math.sin(X.t * 5)), q = b.createRadialGradient(g.x, g.y, R * .1, g.x, g.y, R * 1.9); q.addColorStop(0, rgba(E.hotv, .55)); q.addColorStop(.4, rgba(E.mainv, .3)); q.addColorStop(1, rgba(E.mainv, 0)); b.fillStyle = q; b.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + X.t * .25; b.fillStyle = rgba(E.mainv, .16); F.path(b, [[g.x, g.y], [g.x + Math.cos(a) * w, g.y + Math.sin(a) * w], [g.x + Math.cos(a + .14) * w, g.y + Math.sin(a + .14) * w]]); b.fill(); } }
    X.crowd({lean:.5 * eOut(u * 1.4)}); victim(X, sc); cracks(b, X.cam, E, sc.S, eOut(u * 3), 1.2, sc.seed); for (let i = 0; i < 2; i++) F.ringWave(b, X.cam, E, sc.S, .3 + ((u * 1.6 + i / 2) % 1) * 3.4, .6 * (1 - (u * 1.6 + i / 2) % 1)); F.aura(b, X.cam, E, p, 1, X.t, false, .55, 2); X.put(X.hero(p, {g:1.06, ax:sc.r, ang:-.1 * step}), {eyes:'fierce'});
    X.top = () => { F.aura(f, X.cam, E, p, 1, X.t * .4, true, .55, 2); for (let i = 0; i < 30; i++) { const q = X.cam.p([sc.T[0] + (h1(i) - .5) * 4, sc.T[1] + (h1(i * 2) - .5) * 4, .1 + 1.9 * h1(i * 3) * eOut(u * 1.3)]); if (q) F.mote(f, E, q.x, q.y, q.s * .035, i, X.t * .15, .8); } }; }
};

/* bits that fly at the camera thin out before they fill the screen */
const thin = X => { for (const m of X.men) if (m.cells) m.fade = Math.min(m.fade == null ? 2 : m.fade, seg(V.len(V.sub([m.pos[0], m.pos[1], m.pos[2] + .4], X.cam.eye)), .8, 1.7) * 1.01); };
function draw(st, sc, t, still){
  t = Math.max(0, Math.min(sc.dur - 1e-4, t)); let i = sc.shots.findIndex(s => t < s.at + s.len); if (i < 0) i = sc.shots.length - 1; const q = sc.shots[i], u = c01((t - q.at) / q.len), s = u * q.real, {b, f, w, h} = st, E = sc.E;
  const X = stage(st, sc, still ? 1.3 : t); SHOT[q.k](X, sc, u, s, st); thin(X);
  if (st.gl && !st.gl.lost) st.gl.draw({cam:X.cam, men:X.men, E}); else flat(st, X);
  X.eyes.forEach(e => drawEyes(f, X.cam, e, E)); if (X.top) X.top();
  /* the black bars are painted here, not in CSS: an opaque element over a WebGL canvas can make a browser cut the canvas */
  const [ba, bb] = w > h ? [.09, .13] : [.10, .19]; f.fillStyle = '#000'; f.fillRect(0, 0, w, h * ba); f.fillRect(0, h * (1 - bb), w, h * bb);
  if (!still) { if (t < .28) { const k = eIO(t / .28), g = h * .5 * (1 - k); f.fillStyle = '#000'; f.fillRect(0, 0, w, g); f.fillRect(0, h - g, w, g); if (g > 1) { f.fillStyle = E.hot; f.fillRect(0, h / 2 - h * .004 - g * 0, w * 1, h * .008 * (1 - k)); } } }
  sc.shot = q.k; return X;
}
/* no WebGL: the board's own flat pieces stand in the scene as cut-outs */
const IMG = {};
function flat(st, X){ const c = st.f; X.men.filter(m => !m.cells || m.cell === 0).sort((a, b) => V.len(V.sub(b.pos, X.cam.eye)) - V.len(V.sub(a.pos, X.cam.eye))).forEach(m => { const k = m.c + m.t; if (!IMG[k]) { const im = IMG[k] = new Image(); try { const d = new DOMParser().parseFromString(svgFor('classic', m.c, m.t), 'text/html').querySelector('svg'); d.setAttribute('width', 200); d.setAttribute('height', 200); const s = new XMLSerializer().serializeToString(d); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); } catch(e){} } const im = IMG[k], p = X.cam.p([m.pos[0], m.pos[1], m.pos[2] + .6 * (m.g || 1)]); if (!p || !im.complete || !im.naturalWidth) return; const z = p.s * 1.35 * (m.g || 1); c.save(); c.globalAlpha = Math.min(1, m.fade == null ? 1 : m.fade) * (m.dim ? .5 : 1); c.translate(p.x, p.y); c.rotate(X.cam.roll + (m.ang || 0) * .6); c.drawImage(im, -z / 2, -z / 2, z, z * (m.tall || 1)); c.restore(); }); }

/* ---------- sound: made here, in the key of the file ---------- */
function score(sc){
  let o; try { o = window.SND && SND.ctx && SND.ctx(); } catch(e){} if (!o || !o.c) return () => {};
  /* the very first sound of a visit: the browser needs a moment to wake its audio */
  if (o.c.state !== 'running') { let stop = () => {}, off = false; const t = performance.now(); try { Promise.resolve(o.c.resume()).then(() => { if (!off && o.c.state === 'running' && performance.now() - t < 400) stop = score(sc); }).catch(() => {}); } catch(e){} return () => { off = true; stop(); }; }
  const c = o.c, bus = c.createGain(), t0 = c.currentTime + .03; bus.gain.value = .55; bus.connect(o.out);
  const root = 55 * 2 ** ([0, 2, 3, 5, 7, 8, 10, 12][sc.file] / 12), noise = (() => { const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return n; })();
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + a + d); };
  const tone = (t, f0, f1, d, v, type = 'sine', a = .005) => { const x = c.createOscillator(), g = c.createGain(); x.type = type; x.frequency.setValueAtTime(f0, t); x.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, a, v, d); x.connect(g); g.connect(bus); x.start(t); x.stop(t + a + d + .05); };
  const air = (t, d, v, f0, f1, q = 1, type = 'bandpass', a = .01) => { const x = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); x.buffer = noise; x.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, v, d); x.connect(b); b.connect(g); g.connect(bus); x.start(t, Math.random() * .5); x.stop(t + a + d + .05); };
  const drum = (t, v = .7) => { tone(t, 150, 52, .32, v); air(t, .07, v * .4, 900, 300, .7); }, boom = (t, v = 1) => { tone(t, 120, 30, .9, v); air(t, .6, v * .55, 1800, 120, .5, 'lowpass'); }, cut = (t, v = .5) => { air(t, .16, v, 2500, 9000, 2.5); tone(t + .03, 2600, 3900, .3, v * .12, 'triangle'); };
  const chord = (t, d, v, notes) => notes.forEach((n, i) => { for (const k of [-6, 6]) { const x = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(); x.type = 'sawtooth'; x.detune.value = k; x.frequency.value = root * 2 ** (n / 12); b.type = 'lowpass'; b.frequency.setValueAtTime(400, t); b.frequency.linearRampToValueAtTime(2600, t + d * .5); env(g, t, .05, v / notes.length, d); x.connect(b); b.connect(g); g.connect(bus); x.start(t); x.stop(t + d + .15); } });
  const at = k => sc.shots.find(s => s.k === k), minor = sc.rank % 2 ? [0, 7, 12, 15] : [0, 7, 10, 14];
  boom(t0, .6); for (const q of sc.shots) { const t = t0 + q.at, L = q.len;
    if (q.k === 'intro') { chord(t, L, .34, minor); [0, .45, .7].forEach((x, i) => drum(t + L * x, .4 + i * .12)); air(t, L, .12, 300, 2600, 1.5, 'bandpass', L * .8); }
    if (q.k === 'eyes') { cut(t, .45); tone(t + L * .4, 1900, 2500, .5, .12, 'triangle'); } if (q.k === 'face') { drum(t, .8); drum(t + L * .3, .8); air(t, L, .12, 6000, 7000, 6); }
    if (q.k === 'attack') { air(t, L, .4, 250, 4200, 1.1, 'bandpass', L * .85); const n = {p:3, n:4, b:0, r:5, q:8, k:2}[sc.t]; for (let i = 0; i < n; i++) drum(t + L * i / n, .35 + .4 * i / n); if (sc.t === 'b') for (let i = 0; i < 3 + sc.rank % 3; i++) cut(t + L * (.46 + i * .085), .45); if (sc.t === 'q') for (let i = 0; i < 8; i++) tone(t + L * (.28 + i * .035), root * 8 * 2 ** ([0, 3, 7, 10, 12, 15, 19, 24][i] / 12), root * 8 * 2 ** ([0, 3, 7, 10, 12, 15, 19, 24][i] / 12), .3, .08, 'triangle'); if (sc.t === 'n') cut(t + L * .5, .4); }
    if (q.k === 'impact') { boom(t, 1); cut(t, .4); } if (q.k === 'after') { chord(t, Math.max(.9, L), .42, sc.vt ? [0, 7, 12, 19] : minor); const e = sc.E.id; if (e === 'frost' || e === 'petal') for (let i = 0; i < 6; i++) tone(t + .08 * i, root * 16 * (1 + h1(i)), root * 16 * (1 + h1(i)), .35, .05, 'triangle'); else if (e === 'thunder') for (let i = 0; i < 4; i++) air(t + .11 * i, .07, .4, 5000, 1500, .8, 'highpass'); else air(t, L * .8, .25, e === 'ember' ? 900 : e === 'tide' ? 2200 : 500, 200, .8); }
    if (q.k === 'promo') { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(t + i * L / 10, root * 4 * 2 ** (n / 12), root * 4 * 2 ** (n / 12), .5, .12, 'triangle')); chord(t + L * .5, .8, .4, [0, 4, 7, 12]); } if (q.k === 'check') { drum(t, .9); drum(t + .16, .9); chord(t, .9, .4, [0, 6, 12, 18]); } if (q.k === 'mate') { for (let i = 0; i < 5; i++) cut(t + L * i * .055, .4); boom(t + L * .36, 1.1); chord(t + L * .38, L * .6, .55, [0, 7, 12, 16, 24]); } }
  return () => { try { bus.gain.cancelScheduledValues(c.currentTime); bus.gain.setTargetAtTime(0, c.currentTime, .03); setTimeout(() => { try { bus.disconnect(); } catch(e){} }, 300); } catch(e){} };
}

/* ---------- playing it ---------- */
let el = null, st = null, cur = null, mute = false, quality = 1;
function ready(){
  if (el) return; const css = document.createElement('style'); css.textContent = `
#anime{position:fixed;inset:0;z-index:2147483000;background:#000;overflow:hidden;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;transition:opacity .22s}
#anime[hidden]{display:none}#anime.out{opacity:0;pointer-events:none}#anime.calm{transition:opacity .5s}#anime canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#anime .an-bar{position:absolute;left:0;right:0;height:9vh;display:flex;align-items:center;justify-content:space-between;padding:0 max(18px,env(safe-area-inset-left));color:#fff;font:700 14px/1.2 'Hanken Grotesk',system-ui,sans-serif;gap:14px}
#anime .an-t{top:0;padding-top:env(safe-area-inset-top)}#anime .an-b{bottom:0;height:13vh;justify-content:center;text-align:center;padding-bottom:env(safe-area-inset-bottom)}
#anime .an-place{letter-spacing:.02em}#anime .an-place b{color:var(--an)}#anime .an-sub{font-size:clamp(17px,2.5vw,27px);font-weight:700;line-height:1.25;color:#fff;max-width:36em;text-wrap:balance}
#anime .an-skip{appearance:none;background:none;border:0;color:#fff;opacity:.72;font:inherit;padding:12px 6px;margin:0;cursor:pointer}
@media (orientation:portrait){#anime .an-bar{height:10vh}#anime .an-b{height:19vh}}`; document.head.appendChild(css);
  el = document.createElement('div'); el.id = 'anime'; el.hidden = true; el.innerHTML = '<canvas></canvas><canvas></canvas><canvas></canvas><div class="an-bar an-t"><span class="an-place"></span><button class="an-skip" type="button" tabindex="-1">Skip</button></div><div class="an-bar an-b"><span class="an-sub" role="status"></span></div>'; document.body.appendChild(el);
  const [a, g, b] = el.querySelectorAll('canvas'); st = {b:a.getContext('2d', {alpha:false}), f:b.getContext('2d'), cv:[a, g, b], gl:X3.make(g), w:0, h:0};
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); }); el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); finish(); });
  addEventListener('keydown', e => { if (!cur || ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key) || e.ctrlKey || e.metaKey) return; e.preventDefault(); e.stopImmediatePropagation(); finish(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(true); });
}
function size(){ const W = innerWidth, H = innerHeight, k = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(2.4e6 / (W * H))) * quality, w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k)); if (st.w !== w || st.h !== h) { st.w = w; st.h = h; st.cv[0].width = st.cv[2].width = w; st.cv[0].height = st.cv[2].height = h; if (st.gl) st.gl.size(w, h); } }
const SUB = {intro:s => s.intro, eyes:s => s.intro, face:s => s.vt === 'q' ? 'The queen looked up. Too late.' : `${NAME[s.t]} against ${NAME[s.vt].toLowerCase()}. On ${s.to}. Of all places.`, attack:s => `${s.tech}!`, impact:s => `${s.tech}!`, promo:() => 'The last rank. The light. The PAPERWORK!', after:s => s.take || s.close, check:() => 'The king felt that from across the board.', mate:s => `It is over. ${SIDE[s.c]} has ended it on ${s.to}.`};
function caption(sc){ const s = SUB[sc.shot](sc), e = el.querySelector('.an-sub'); if (e.textContent !== s) e.textContent = s; }
function finish(now){ const c = cur; if (!c) return; cur = null; cancelAnimationFrame(c.raf); clearTimeout(c.to); c.hush(); el.classList.add('out'); const end = () => { if (!cur) { el.hidden = true; el.classList.remove('out', 'calm'); } }; if (now) end(); else setTimeout(end, c.calm ? 500 : 230); c.done(); }
function run(G, m){
  if (cur) finish(true); if (document.hidden) return Promise.resolve(false);
  let sc; try { ready(); sc = build(G, m); size(); if (st.gl && st.gl.lost) st.gl = null; } catch(e){ console.error('[anime]', e); return Promise.resolve(false); }
  return new Promise(res => {
    const calm = reduced(), t0 = performance.now(), me = cur = {sc, calm, hush:() => {}, done:() => res(true), t0, n:0, slow:0};
    el.style.setProperty('--an', sc.E.main); el.querySelector('.an-place').innerHTML = `The ${sc.place} <b>${sc.to}</b>`; el.classList.toggle('calm', calm); el.classList.remove('out'); el.hidden = false;
    ANIME.count++; ANIME.last = {piece:sc.t, to:sc.to, tech:sc.tech, dur:calm ? 3 : sc.dur, shots:sc.shots.map(s => s.k), calm};
    try {
      if (calm) { const s = sc.shots.find(x => x.k === (sc.mate ? 'mate' : 'after')); draw(st, sc, s.at + s.len * .62, true); caption(sc); el.classList.add('out'); void el.offsetWidth; el.classList.remove('out'); me.to = setTimeout(() => { if (cur === me) finish(); }, 3000); return; }
      me.hush = mute ? () => {} : score(sc); let last = t0;
      const loop = now => { if (cur !== me) return; const t = (now - t0) / 1000; if (t >= sc.dur) return finish(); if (now - last > 45) me.slow++; last = now; if (++me.n === 20) { if (me.slow > 11 && quality > .5) { quality *= .7; } me.n = me.slow = 0; } try { size(); draw(st, sc, Math.max(0, t)); caption(sc); } catch(e){ console.error('[anime]', e); return finish(true); } me.raf = requestAnimationFrame(loop); };
      draw(st, sc, 0); caption(sc); me.raf = requestAnimationFrame(loop); me.to = setTimeout(() => { if (cur === me) finish(true); }, sc.dur * 1000 + 700);
    } catch(e){ console.error('[anime]', e); finish(true); }
  });
}
LX.on('mode', () => finish(true));
const on = () => { try { return !!SET.anime; } catch(e){ return false; } };
const allowed = tc => !tc || !tc.base || tc.base >= MIN_BASE;
const ANIME = window.ANIME = {
  count:0, last:null, on, allowed, want:tc => on() && allowed(tc) && !document.hidden, busy:() => !!cur, stop:() => finish(true), skip:() => finish(),
  async before({G, m, tc, clk}){ if (!ANIME.want(tc) || !m) return; if (clk && clk.hold) clk.hold(); try { await run(G, m); } finally { if (clk && clk.release) clk.release(); } },
  async after({G, m, tc}){ if (ANIME.want(tc) && m) await run(G, m); },
  demo(){ const G = new Chess('r2q1rk1/ppp2ppp/2npbn2/2b1p3/2B1P3/2NP1N2/PPPQ1PPP/R1B2RK1 w - - 0 8'), ms = G.moves({verbose:true}); return run(G, ms[Math.floor(Math.random() * ms.length)]); },
  scene:build, score, frame(G, m, t, still){ ready(); size(); el.hidden = false; const sc = m.shots ? m : build(G, m); el.style.setProperty('--an', sc.E.main); el.querySelector('.an-place').innerHTML = `The ${sc.place} <b>${sc.to}</b>`; draw(st, sc, t, still); caption(sc); return sc; }, TECH, INTRO, CLOSE
};
})();
