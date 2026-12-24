/* ================= human: a human-like computer opponent =================
   HUMAN.pick asks Stockfish (the page's worker, through search()) for 6 to 16 lines (more for weaker players) at full strength, turns them into
   win-chance losses as Review does, and samples one with a softmax whose temperature falls as the rating rises, plus a
   few human habits and the odd real mistake. The first moves come from a small book built from the Learn openings and
   the user's own past games. Think times are log-normal and follow the clock, the position and the time control.
   Variants use VX.think in the variants worker with rating-scaled time and noise. Always labelled as a bot by callers. */
(() => {
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* piecewise-linear in Elo: pts = [[elo, v], ...] */
const byElo = (elo, pts) => { if (elo <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (elo <= pts[i][0]) { const [a, x] = pts[i - 1], [b, y] = pts[i]; return x + (y - x) * (elo - a) / (b - a); } return pts[pts.length - 1][1]; };
let R = Math.random;
const gauss = () => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const pick1 = a => a[Math.floor(R() * a.length)];
const winp = cp => typeof wp === 'function' ? wp(cp) : cp >= 9000 ? 100 : cp <= -9000 ? 0 : 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
const pkey = fen => fen.split(' ').slice(0, 4).join(' ');

/* ---------- the user's strength ---------- */
function games(){ try { return window.HX ? HX.load() : (store.get('ch.games', []) || []); } catch(e){ return []; } }
/* an Elo-style estimate from rated results (Stockfish at a set Elo, the celebrity bots, rated online games); not bot or same-device games */
function estimate(acct){
  if (Number.isFinite(+acct) && +acct > 0) return clamp(Math.round(+acct), 400, 2800);
  const L = games().filter(g => g && ['win', 'loss', 'draw'].includes(g.r) && Number.isFinite(+g.oe) && +g.oe >= 300 && +g.oe <= 3400
    && g.ot !== 'bot' && !/same device/i.test(String(g.on || '')) && ['play', 'var', 'online'].includes(g.m)).sort((a, b) => (+a.t || 0) - (+b.t || 0)).slice(-80);
  if (!L.length) return 1200;
  let r = 1200, k = 0;
  for (const g of L) { const e = 1 / (1 + Math.pow(10, (+g.oe - r) / 400)), s = g.r === 'win' ? 1 : g.r === 'draw' ? .5 : 0; r += (k < 6 ? 90 : k < 20 ? 48 : 30) * (s - e); k++; }
  return clamp(Math.round(r / 10) * 10, 400, 2600);
}
/* the bot plays near the user: the estimate plus or minus 100 */
const botElo = me => clamp(Math.round(((Number.isFinite(+me) ? +me : estimate()) + (R() * 200 - 100)) / 10) * 10, 400, 2700);

/* ---------- persona: a made-up handle, never a real person ---------- */
const ADJ = [[900, ['rookie', 'sleepy', 'happy', 'lucky', 'fuzzy', 'sunny', 'humble', 'cozy']], [1400, ['casual', 'curious', 'steady', 'jolly', 'brave', 'quiet', 'nimble', 'merry']],
  [1900, ['clever', 'sneaky', 'tricky', 'bold', 'swift', 'crafty', 'witty', 'keen']], [9999, ['sharp', 'silent', 'iron', 'deep', 'grand', 'cool', 'stoic', 'arctic']]];
const ANIMALS = ['owl', 'fox', 'otter', 'panda', 'koala', 'badger', 'falcon', 'lynx', 'heron', 'tiger', 'wolf', 'raven', 'gecko', 'bison', 'seal', 'yak', 'moose', 'crane', 'puffin', 'hare', 'orca', 'mole', 'newt', 'robin'];
function persona(elo){
  elo = clamp(Math.round(+elo || 1200), 400, 2800);
  const name = `${pick1(ADJ.find(([e]) => elo < e)[1])}_${pick1(ANIMALS)}_${10 + Math.floor(R() * 90)}`;
  const hue = Math.floor(R() * 360);
  return {name, elo, hue, avatar:avatar(hue)};
}
/* a little robot face: it says "bot" before the label does */
function avatar(hue){
  const h = ((+hue % 360) + 360) % 360, bg = `hsl(${h} 62% 46%)`, lt = `hsl(${h} 70% 86%)`;
  return `<svg viewBox="0 0 40 40" aria-hidden="true" class="hm-av"><rect width="40" height="40" rx="20" fill="${bg}"/><path d="M20 7v4" stroke="${lt}" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="6.5" r="2.4" fill="${lt}"/>`
    + `<rect x="9" y="12" width="22" height="18" rx="6" fill="${lt}"/><circle cx="15.5" cy="20" r="2.6" fill="${bg}"/><circle cx="24.5" cy="20" r="2.6" fill="${bg}"/><path d="M15.5 25.6h9" stroke="${bg}" stroke-width="2.2" stroke-linecap="round"/></svg>`;
}

/* ---------- opening book: Learn openings plus the moves people played in this browser's saved games ----------
   Lines go into a tree of SAN moves first (cheap), then each position is worked out once, a slice at a time, so building
   it never blocks the page. */
let BK = null, BKP = null;
const BSRC = {openings:0, games:0, lines:0, moves:0};
function bookReady(){ return BKP || (BKP = buildBook()); }
async function buildBook(){
  const root = {k:new Map()};
  const line = (sans, w, max, take) => {
    let n = root;
    for (let i = 0; i < sans.length && i < max; i++) {
      const s = String(sans[i]).replace(/[+#!?]+$/, ''); if (!s) break;
      let c = n.k.get(s); if (!c) n.k.set(s, c = {k:new Map(), w:0});
      if (!take || take(i)) c.w += w;
      n = c;
    }
  };
  const first = new Set(new Chess().moves());
  try { (typeof OPENINGS !== 'undefined' ? OPENINGS : []).forEach(o => { if (o && !o.fen && typeof o.moves === 'string' && first.has(o.moves.split(' ')[0])) { line(o.moves.split(' '), 4, 16); BSRC.openings++; } }); } catch(e){}
  /* human moves from saved games: the user's own moves, and both sides of human-vs-human games (online, same device, imported) */
  try {
    games().slice(0, 400).forEach(g => {
      if (!g || typeof g.mv !== 'string' || !g.mv || g.n != null || g.sf || g.m === 'vx') return;
      const both = (g.m === 'online' && g.ot !== 'bot') || g.m === 'import', u = g.u === 'b' ? 1 : 0;
      line(g.mv.split(' '), 1, 14, both ? null : i => i % 2 === u); BSRC.games++;
    });
  } catch(e){}
  const out = new Map(), queue = [[root, new Chess().fen()]];
  let t = performance.now();
  while (queue.length) {
    const [n, fen] = queue.shift();
    if (!n.k.size) continue;
    const c = new Chess(fen), all = c.moves({verbose:true}), by = new Map(all.map(m => [m.san.replace(/[+#]$/, ''), m]));
    for (const [san, ch] of n.k) {
      const m = by.get(san); if (!m) continue;
      const u = m.from + m.to + (m.promotion || '');
      if (ch.w > 0) { const k = pkey(fen); let e = out.get(k); if (!e) out.set(k, e = new Map()); e.set(u, (e.get(u) || 0) + ch.w); BSRC.moves++; }
      if (ch.k.size) { c.move(m); queue.push([ch, c.fen()]); c.undo(); }
    }
    if (performance.now() - t > 12) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); }
  }
  BSRC.lines = out.size;
  return BK = out;
}
function bookMove(fen, ply, elo){
  if (!BK || ply >= byElo(elo, [[800, 6], [1200, 9], [1800, 13], [2200, 16]])) return null;
  const m = BK.get(pkey(fen)); if (!m || !m.size) return null;
  /* weaker players drift out of theory sooner */
  if (R() < byElo(elo, [[800, .22], [1200, .12], [1800, .05], [2200, .02]]) * Math.min(ply, 8) / 4) return null;
  const all = [...m.entries()], tot = all.reduce((s, [, w]) => s + w, 0);
  let x = R() * tot; for (const [u, w] of all) { x -= w; if (x <= 0) return u; }
  return all[0][0];
}

/* ---------- the engine ---------- */
/* the strength knobs, by rating (calibrated against Review accuracy: see test/online2-calib.js) */
const K = {
  depth:[[800, 7], [1200, 8], [1800, 10], [2200, 12], [2700, 14]],
  mpv:[[800, 16], [1200, 11], [1800, 8], [2200, 6]],                         // candidate lines: weaker players pick from more of the bad ones
  T:[[800, 11], [1200, 6.5], [1800, 3], [2200, 1.7], [2700, .6]],            // softmax temperature, in win-chance points
  pm:[[800, .19], [1200, .1], [1800, .04], [2200, .02], [2700, .005]],       // chance of a real mistake on a move
  maxLoss:[[800, 90], [1200, 50], [1800, 35], [2200, 22]]                    // how bad that mistake may be
};
const depthFor = elo => Math.round(byElo(elo, K.depth));
async function lines(fen, depth, c960, mpv){
  if (typeof ensureEngine !== 'function' || !(await ensureEngine())) return null;
  const setup = ['setoption name UCI_LimitStrength value false', 'setoption name Skill Level value 20', `setoption name MultiPV value ${mpv || 6}`];
  if (c960) setup.push('setoption name UCI_Chess960 value true');
  const r = await search(setup, fen, `go depth ${depth}`);
  const out = [], seen = new Set();
  Object.keys(r.lines).map(Number).sort((a, b) => a - b).forEach(k => { const l = r.lines[k]; if (l && l.uci && l.uci !== '(none)' && !seen.has(l.uci)) { seen.add(l.uci); out.push(l); } });
  return out;
}

/* chess.js view of a position (960 castling rights dropped: castles show up from the engine lines only) */
function board(fen){
  const f = fen.split(' ');
  if (!/^(-|K?Q?k?q?)$/.test(f[2])) f[2] = '-';
  try { const c = new Chess(f.join(' ')); return c; } catch(e){ return null; }
}
const VAL = {p:1, n:3, b:3, r:5, q:9, k:0};
function sanOf(c, uci, fen){
  const m = c && c.move({from:uci.slice(0, 2), to:uci.slice(2, 4), promotion:uci[4]});
  if (m) { c.undo(); return m.san; }
  /* a 960 castle (king takes own rook) */
  const p = c && c.get(uci.slice(0, 2));
  if (p && p.type === 'k') return uci.charCodeAt(2) > uci.charCodeAt(0) ? 'O-O' : 'O-O-O';
  return uci;
}
/* human habits, as weights on a candidate */
function prior(c, uci, o, elo){
  if (!c) return 1;
  const from = uci.slice(0, 2), to = uci.slice(2, 4), p = c.get(from), t = c.get(to), ply = o.ply || 0;
  if (!p) return 1;
  let w = 1;
  const last = o.lastTo, castle = p.type === 'k' && ((t && t.color === p.color) || Math.abs(from.charCodeAt(0) - to.charCodeAt(0)) > 1);
  if (last && to === last && t && t.color !== p.color) w *= byElo(elo, [[800, 1.8], [1800, 1.35], [2200, 1.15]]);    // recapture
  if (castle) w *= ply < 24 ? 1.5 : 1.1;
  else if (p.type === 'k' && !c.in_check() && ply < 50) w *= .55;
  if ((p.type === 'n' || p.type === 'b') && ply < 16 && (from[1] === '1' || from[1] === '8')) w *= 1.3;                      // develop
  if (p.type === 'r' && ply < 18 && !t) w *= .5;                                                                               // no early rook shuffles
  if (p.type === 'q' && ply < 8 && !t) w *= elo < 1000 ? 1.1 : .7;
  if (p.type === 'p' && ply < 12 && 'ah'.includes(from[0])) w *= .75;
  if (elo < 1500) { const m = c.move({from, to, promotion:uci[4]}); if (m) { if (c.in_check()) w *= byElo(elo, [[800, 1.7], [1500, 1.15]]); if (m.captured) w *= byElo(elo, [[800, 1.35], [1500, 1.05]]); c.undo(); } }
  return w;
}
/* a plausible-looking human move with no engine help: captures, checks and developing moves first */
function natural(c){
  const ms = c.moves({verbose:true}); if (!ms.length) return null;
  const sc = ms.map(m => ({m, s:R() + (m.captured ? VAL[m.captured] * .5 : 0) + (m.san.includes('+') ? .8 : 0) + ('nb'.includes(m.piece) ? .4 : 0) - (m.piece === 'k' ? .8 : 0)}));
  sc.sort((a, b) => b.s - a.s);
  const m = sc[Math.floor(Math.pow(R(), 2) * Math.min(4, sc.length))].m;
  return m.from + m.to + (m.promotion || '');
}

/* ---------- think time ---------- */
const TT = {scale:1};
function budget(tc, ms, ply){
  if (!tc) return 4200;
  const base = tc.base * 1000, inc = tc.inc * 1000, left = Math.max(16, 44 - (Math.floor(ply / 2) + 1) * .6);
  return (ms == null ? base : ms) / left + inc * .8;
}
/* o: {tc, myMs, ply, book, forced, obvious, close, swing, cp} */
function thinkTime(o){
  const tc = o.tc || null, base = tc ? tc.base * 1000 : 0, inc = tc ? tc.inc * 1000 : 0, ms = tc ? (o.myMs == null ? base : o.myMs) : Infinity;
  const bud = budget(tc, tc ? ms : null, o.ply || 0);
  let f;
  if (o.forced) f = .18;
  else if (o.book) f = .2 + R() * .2;
  else if (o.obvious) f = .35;
  else f = clamp(.72 + .2 * ((o.close || 1) - 1) + (o.swing ? .4 : 0), .55, 2.1) * ((o.ply || 0) < 16 ? .7 : 1);
  let t = bud * f * Math.exp(.45 * gauss());
  if (!o.forced && !o.book && (o.ply || 0) > 14 && R() < .05 && (!tc || ms > base * .3)) t *= 2.2 + R() * 1.8;     // a long think
  if (tc) {
    const trouble = ms < Math.max(base * .12, 12000);
    if (trouble) t *= .6;
    if (ms < 5000) t = Math.min(t, 300 + R() * 400);
    t = Math.min(t, ms * (o.cp != null && o.cp >= 300 ? .07 : .15), Math.max(150, ms - 900 - (inc ? 0 : 400)));
    if (o.book && !trouble) t = Math.min(t, 2600);
  }
  return Math.round(clamp(t, tc && base <= 60000 ? 180 : 320, tc ? Infinity : 15000) * TT.scale);
}

/* ---------- the move ---------- */
async function pick(fen, o = {}){
  const elo = clamp(+o.elo || 1200, 400, 2800), ply = Number.isInteger(o.ply) ? o.ply : (+fen.split(' ')[5] - 1) * 2 + (fen.split(' ')[1] === 'b' ? 1 : 0);
  const c960 = !!o.c960 || !/^(-|K?Q?k?q?)$/.test(fen.split(' ')[2]);
  const c = board(fen), hist = Array.isArray(o.history) ? o.history : [];
  const lastTo = typeof hist[hist.length - 1] === 'string' && /^[a-h][1-8][a-h][1-8]/.test(hist[hist.length - 1]) ? hist[hist.length - 1].slice(2, 4) : o.lastTo || null;
  const ctx = {ply, lastTo};
  const nLegal = Number.isInteger(o.nLegal) ? o.nLegal : c ? c.moves().length : 2;
  const out = (uci, x) => ({uci, san:sanOf(c, uci, fen), thinkMs:thinkTime(Object.assign({tc:o.tc, myMs:o.myMs, ply}, x)), cp:x.cp == null ? null : x.cp, mate:x.mate == null ? null : x.mate, book:!!x.book, loss:x.loss || 0});
  if (!c960 && !o.noBook) { if (!BK) await bookReady(); const b = bookMove(fen, ply, elo); if (b && c && c.move({from:b.slice(0, 2), to:b.slice(2, 4), promotion:b[4]})) { c.undo(); return out(b, {book:true}); } }
  let L = null; try { L = await lines(fen, depthFor(elo), c960, Math.round(byElo(elo, K.mpv))); } catch(e){ L = null; }
  if (!L || !L.length) { const u = c && natural(c); return u ? out(u, {}) : null; }
  const best = L[0], bw = winp(best.score);
  const cands = L.map(l => ({l, uci:l.uci, loss:Math.max(0, bw - winp(l.score))}));
  if (nLegal <= 1 || cands.length === 1) return out(best.uci, {forced:nLegal <= 1, cp:best.score, mate:best.mate});
  const close = cands.filter(x => x.loss <= 4).length, gap = cands[1] ? cands[1].loss : 99;
  const swing = o.prevCp != null && Math.abs(winp(best.score) - winp(o.prevCp)) >= 15;
  const trouble = o.tc && o.myMs != null && o.myMs < Math.max(o.tc.base * 120, 12000);
  /* a real mistake: rarer as the rating rises, likelier in time trouble or when only one move holds */
  let pm = byElo(elo, K.pm) * (trouble ? 1.9 : 1) * (gap >= 12 ? 1.5 : 1);
  let ch = null;
  if (R() < pm && best.score > -9000 && best.score < 9000) {
    const bad = cands.filter(x => x.loss >= 4 && x.loss <= byElo(elo, K.maxLoss));
    if (bad.length) ch = bad[Math.floor(R() * bad.length)];
    else if (elo < 1500 && R() < .5) { const u = natural(c); if (u && !cands.some(x => x.uci === u)) return out(u, {cp:best.score, mate:best.mate, close, swing, loss:-1}); }
  }
  if (!ch) {
    const T = byElo(elo, K.T);
    const ws = cands.map(x => Math.exp(-x.loss / T) * prior(c, x.uci, ctx, elo));
    const tot = ws.reduce((s, w) => s + w, 0);
    let r = R() * tot; ch = cands[cands.length - 1];
    for (let i = 0; i < cands.length; i++) { r -= ws[i]; if (r <= 0) { ch = cands[i]; break; } }
  }
  const obvious = gap >= 15 && ch === cands[0];
  return out(ch.uci, {cp:best.score, mate:best.mate, close, swing, obvious, loss:ch.loss});
}

/* social: draws only when level or worse; resign only when it is hopeless, and not every time */
const acceptsDraw = (cp, ply) => cp != null && cp <= 30 && (ply || 0) >= 16;
const resigns = (cp, mate, ply, elo, streak) => (ply || 0) >= 20 && (streak || 0) >= 2 && ((mate != null && mate < 0) || (cp != null && cp <= -900)) && R() < byElo(elo, [[800, .45], [1500, .7], [2200, .92]]);

/* ---------- variants: VX.think in its own worker, with rating-scaled time and noise ---------- */
let vw = null, vfail = false, vrid = 0;
const vpend = new Map(), vcache = {};
const vgame = id => vcache[id] || (vcache[id] = VX.compile(VX.VARIANTS[id]));
const vstrip = m => { const o = {}; for (const k in m) if (k !== '_np') o[k] = m[k]; return o; };
const vsend = p => { const o = {}; for (const k in p) if (k[0] !== '_') o[k] = p[k]; o.last = p.last ? vstrip(p.last) : null; o.removed = null; return o; };
const vkey = m => [m.f, m.t, m.promo || '', m.drop || '', m.special || '', m.gate || '', m.as || '', m.r || '', m.give || '', m.take || '', m.into || '', m.phase ? 1 : 0].join('|');
function vlocal(d){ try { const r = VX.think(vgame(d.id), d.pos, d.opts); return r && r.move ? {move:vstrip(r.move), score:r.score} : null; } catch(e){ return null; } }
function vask(d){
  return new Promise(res => {
    if (!vw && !vfail) try {
      vw = new Worker('vx/worker.js');
      vw.onmessage = e => { const x = e.data, p = vpend.get(x.rid); if (p) { vpend.delete(x.rid); p(x.err ? vlocal(p.d) : x.r); } };
      vw.onerror = ev => { if (ev && ev.preventDefault) ev.preventDefault(); vfail = true; vw = null; const ps = [...vpend.values()]; vpend.clear(); ps.forEach(p => p(vlocal(p.d))); };
    } catch(e){ vfail = true; vw = null; }
    if (!vw) { setTimeout(() => res(vlocal(d)), 10); return; }
    const id = ++vrid, cb = r => res(r); cb.d = d; vpend.set(id, cb);
    try { vw.postMessage(Object.assign({rid:id}, d)); } catch(e){ vpend.delete(id); res(vlocal(d)); }
  });
}
/* o: {elo, tc, myMs, ply, legal} → {move (one of legal), thinkMs, score, mated} */
async function pickVx(id, pos, o = {}){
  const elo = clamp(+o.elo || 1200, 400, 2800), V = VX.VARIANTS[id], G = vgame(id), legal = o.legal || VX.legalMoves(G, pos);
  if (!legal.length) return null;
  const ply = o.ply || 0, t = {tc:o.tc, myMs:o.myMs, ply};
  if (legal.length === 1) return {move:legal[0], thinkMs:thinkTime(Object.assign(t, {forced:true})), score:null};
  let p = pos; try { if (V.hideForAI) p = V.hideForAI(pos, G, pos.turn); } catch(e){}
  const time = Math.round(byElo(elo, [[800, 180], [1200, 450], [1800, 1100], [2200, 1900]])), noise = Math.round(byElo(elo, [[800, 170], [1200, 90], [1800, 30], [2200, 8]]));
  let m = null, score = null;
  if (R() < byElo(elo, [[800, .09], [1200, .05], [1800, .02], [2200, .008]])) m = legal[Math.floor(R() * legal.length)];
  else {
    const r = await vask({id, pos:vsend(p), opts:{time, noise}});
    if (r && r.move) { const k = vkey(r.move); m = legal.find(x => vkey(x) === k) || null; score = Number.isFinite(r.score) ? r.score : null; }
    if (!m) m = legal[Math.floor(R() * legal.length)];
  }
  const close = Math.min(6, Math.max(1, Math.round(legal.length / 8)));
  return {move:m, thinkMs:thinkTime(Object.assign(t, {close, cp:score})), score, mated:score != null && score <= -(VX.MATE - 1000)};
}

/* start the engine and the book early (while searching for a person), so the bot's first move is quick */
function warm(){ bookReady(); try { if (typeof ensureEngine === 'function') ensureEngine(); } catch(e){} }
window.HUMAN = {pick, persona, estimate, botElo, pickVx, acceptsDraw, resigns, thinkTime, avatar, warm,
  book:async () => (await bookReady(), Object.assign({}, BSRC)), depthFor,
  /* tests: a seeded random source, and a speed factor for think times */
  _seed(n){ let a = n >>> 0; R = n == null ? Math.random : () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
  _tt:TT, _k:K};
})();
