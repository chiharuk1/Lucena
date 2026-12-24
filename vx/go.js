/* chess testing: Go. Board with a border ring, Chinese area scoring, simple ko, and a Monte-Carlo (RAVE) computer player. */
(function (root) {
'use strict';
const EMPTY = 0, BLACK = 1, WHITE = 2, EDGE = 3;
function create(n, komi) {
  const W = n + 2, b = new Int8Array(W * W).fill(EDGE);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) b[(y + 1) * W + x + 1] = EMPTY;
  return {n, W, b, toPlay: BLACK, ko: -1, caps: [0, 0, 0], passes: 0, komi: komi == null ? 7.5 : komi, moves: [], over: null};
}
const pt = (g, x, y) => (y + 1) * g.W + x + 1;
const xy = (g, p) => [p % g.W - 1, Math.floor(p / g.W) - 1];
function nbrs(g, p) { return [p - 1, p + 1, p - g.W, p + g.W]; }
function copy(g) { return {n: g.n, W: g.W, b: g.b.slice(), toPlay: g.toPlay, ko: g.ko, caps: g.caps.slice(), passes: g.passes, komi: g.komi, moves: g.moves.slice(), over: g.over}; }

/* flood fill: returns [stones, libertyCount] using a scratch stamp */
let stamp = null, stampV = 0;
function groupInfo(g, p, wantStones) {
  if (!stamp || stamp.length < g.b.length) stamp = new Int32Array(g.b.length);
  stampV++;
  const c = g.b[p], stack = [p], stones = wantStones ? [] : null;
  let libs = 0; stamp[p] = stampV;
  while (stack.length) {
    const q = stack.pop(); if (stones) stones.push(q);
    const ns = [q - 1, q + 1, q - g.W, q + g.W];
    for (let k = 0; k < 4; k++) {
      const r = ns[k]; if (stamp[r] === stampV) continue;
      const v = g.b[r];
      if (v === EMPTY) { stamp[r] = stampV; libs++; }
      else if (v === c) { stamp[r] = stampV; stack.push(r); }
    }
  }
  return {stones, libs};
}
function removeGroup(g, p) { const {stones} = groupInfo(g, p, true); for (const s of stones) g.b[s] = EMPTY; return stones.length; }

/* play a stone; returns false (and leaves g untouched) when illegal */
function play(g, p) {
  if (p < 0) { g.passes++; g.ko = -1; g.moves.push(-1); g.toPlay = 3 - g.toPlay; return true; }
  if (g.b[p] !== EMPTY || p === g.ko) return false;
  const c = g.toPlay, o = 3 - c;
  g.b[p] = c;
  let captured = 0, capAt = -1;
  const ns = [p - 1, p + 1, p - g.W, p + g.W];
  for (let k = 0; k < 4; k++) {
    const r = ns[k];
    if (g.b[r] === o && groupInfo(g, r, false).libs === 0) { const n = removeGroup(g, r); captured += n; capAt = r; }
  }
  const mine = groupInfo(g, p, true);
  if (mine.libs === 0) { g.b[p] = EMPTY; return false; }
  g.ko = captured === 1 && mine.stones.length === 1 && mine.libs === 1 ? capAt : -1;
  g.caps[c] += captured; g.passes = 0; g.moves.push(p); g.toPlay = o;
  return true;
}
function isLegal(g, p) { if (p < 0) return true; if (g.b[p] !== EMPTY || p === g.ko) return false; const t = copy(g); return play(t, p); }
function isEye(g, p, c) {
  const ns = [p - 1, p + 1, p - g.W, p + g.W];
  for (let k = 0; k < 4; k++) { const v = g.b[ns[k]]; if (v !== c && v !== EDGE) return false; }
  let bad = 0, edge = false;
  for (const d of [-g.W - 1, -g.W + 1, g.W - 1, g.W + 1]) { const v = g.b[p + d]; if (v === EDGE) edge = true; else if (v === 3 - c) bad++; }
  return edge ? bad === 0 : bad < 2;
}

/* area score from Black's point of view (positive = Black ahead), counting dead stones as removed */
function area(g, dead) {
  const b = g.b.slice();
  if (dead) for (const p of dead) b[p] = EMPTY;
  const own = new Int8Array(b.length), seen = new Uint8Array(b.length);
  let s = 0;
  for (let p = 0; p < b.length; p++) {
    if (b[p] === BLACK) { s++; own[p] = BLACK; } else if (b[p] === WHITE) { s--; own[p] = WHITE; }
    else if (b[p] === EMPTY && !seen[p]) {
      const region = [], stack = [p]; let touch = 0; seen[p] = 1;
      while (stack.length) {
        const q = stack.pop(); region.push(q);
        for (const r of [q - 1, q + 1, q - g.W, q + g.W]) {
          const v = b[r];
          if (v === EMPTY && !seen[r]) { seen[r] = 1; stack.push(r); }
          else if (v === BLACK) touch |= 1; else if (v === WHITE) touch |= 2;
        }
      }
      if (touch === 1) { s += region.length; region.forEach(q => own[q] = BLACK); }
      else if (touch === 2) { s -= region.length; region.forEach(q => own[q] = WHITE); }
    }
  }
  return {score: s - g.komi, own};
}

/* ---------- playouts ---------- */
function rnd(n) { return (Math.random() * n) | 0; }
function playout(g, maxMoves, amaf) {
  /* plays g to the end with a light policy; returns final position. amaf records who played each point first */
  const empties = [];
  for (let p = 0; p < g.b.length; p++) if (g.b[p] === EMPTY) empties.push(p);
  let passes = 0, n = 0;
  while (passes < 2 && n < maxMoves) {
    const c = g.toPlay;
    let mv = -1;
    /* capture heuristic: take any enemy group in atari next to the last move */
    const last = g.moves.length ? g.moves[g.moves.length - 1] : -1;
    if (last >= 0 && Math.random() < 0.9) {
      for (const r of [last - 1, last + 1, last - g.W, last + g.W, last]) {
        if (g.b[r] !== 3 - c && r !== last) continue;
        if (g.b[r] === EMPTY || g.b[r] === EDGE) continue;
        const gi = groupInfo(g, r, true); if (gi.libs !== 1) continue;
        for (const s of gi.stones) { for (const q of [s - 1, s + 1, s - g.W, s + g.W]) if (g.b[q] === EMPTY && q !== g.ko) { mv = q; break; } if (mv >= 0) break; }
        if (mv >= 0) break;
      }
      if (mv >= 0 && !play(g, mv)) mv = -1;
      else if (mv >= 0) { const k = empties.indexOf(mv); if (k >= 0) { empties[k] = empties[empties.length - 1]; empties.pop(); } }
    }
    if (mv < 0) {
      let tries = empties.length;
      while (tries-- > 0) {
        const k = rnd(empties.length), p = empties[k];
        if (g.b[p] !== EMPTY) { empties[k] = empties[empties.length - 1]; empties.pop(); continue; }
        if (isEye(g, p, c)) continue;
        if (play(g, p)) { mv = p; empties[k] = empties[empties.length - 1]; empties.pop(); break; }
      }
      if (mv < 0) { play(g, -1); passes++; }
      else passes = 0;
    }
    if (mv >= 0) {
      if (amaf && !amaf[mv]) amaf[mv] = c;
      /* captured stones free their points again */
      if (g.caps[1] + g.caps[2] !== (g._lc || 0)) { g._lc = g.caps[1] + g.caps[2]; empties.length = 0; for (let p = 0; p < g.b.length; p++) if (g.b[p] === EMPTY) empties.push(p); }
    }
    n++;
  }
  return g;
}

/* ownership estimate: fraction of playouts each point ends up Black (+1) or White (-1) */
function ownership(g, runs) {
  const acc = new Float32Array(g.b.length);
  for (let i = 0; i < runs; i++) {
    const t = playout(copy(g), g.n * g.n * 3, null);
    const {own} = area(t, null);
    for (let p = 0; p < acc.length; p++) acc[p] += own[p] === BLACK ? 1 : own[p] === WHITE ? -1 : 0;
  }
  for (let p = 0; p < acc.length; p++) acc[p] /= runs;
  return acc;
}
function deadStones(g, runs) {
  const own = ownership(g, runs || 160), dead = [];
  for (let p = 0; p < g.b.length; p++) {
    if (g.b[p] === BLACK && own[p] < -0.5) dead.push(p);
    if (g.b[p] === WHITE && own[p] > 0.5) dead.push(p);
  }
  return dead;
}
function finalScore(g) {
  const dead = deadStones(g, 200), a = area(g, dead);
  return {score: a.score, own: a.own, dead, winner: a.score > 0 ? BLACK : WHITE};
}

/* ---------- computer player: flat Monte-Carlo with RAVE ---------- */
function think(g, opts) {
  opts = opts || {};
  const t0 = Date.now(), limit = opts.time || 1000, me = g.toPlay;
  const cands = [];
  for (let p = 0; p < g.b.length; p++) if (g.b[p] === EMPTY && !isEye(g, p, me) && isLegal(g, p)) cands.push(p);
  if (!cands.length) return {move: -1, win: 0.5};
  const N = cands.length, n = new Float64Array(N), w = new Float64Array(N);
  const an = new Float64Array(g.b.length), aw = new Float64Array(g.b.length);
  const idx = new Map(cands.map((p, i) => [p, i]));
  let total = 0;
  const maxMoves = g.n * g.n * 3;
  while (Date.now() - t0 < limit || total < N) {
    for (let rep = 0; rep < 8; rep++) {
      /* pick a candidate by UCB on the RAVE-blended value */
      let best = 0, bv = -1;
      for (let i = 0; i < N; i++) {
        const p = cands[i];
        if (n[i] === 0 && an[p] === 0) { best = i; bv = 9; break; }
        const beta = Math.sqrt(300 / (3 * n[i] + 300));
        const q = n[i] ? w[i] / n[i] : 0.5, r = an[p] ? aw[p] / an[p] : 0.5;
        const v = (1 - beta) * q + beta * r + 0.4 * Math.sqrt(Math.log(total + 1) / (n[i] + 1));
        if (v > bv) { bv = v; best = i; }
      }
      const t = copy(g); t.moves = [];
      if (!play(t, cands[best])) { n[best] += 1e6; continue; }
      const am = new Int8Array(g.b.length);
      playout(t, maxMoves, am);
      const s = area(t, null).score, won = (s > 0) === (me === BLACK) ? 1 : 0;
      n[best]++; w[best] += won; total++;
      for (let p = 0; p < am.length; p++) if (am[p] === me && idx.has(p)) { an[p]++; aw[p] += won; }
    }
  }
  let bi = 0;
  for (let i = 1; i < N; i++) if (n[i] > n[bi]) bi = i;
  /* weaker levels: sometimes pick a decent but not best move */
  if (opts.noise) {
    const good = []; for (let i = 0; i < N; i++) if (n[i] > 0 && n[i] < 1e6 && w[i] / n[i] >= w[bi] / n[bi] - opts.noise) good.push(i);
    if (good.length) bi = good[rnd(good.length)];
  }
  const win = n[bi] ? w[bi] / n[bi] : 0.5;
  /* pass when every move loses ground and we are already winning after the opponent passed */
  if (g.passes > 0) {
    const est = finalScore(g); if ((est.score > 0) === (me === BLACK)) return {move: -1, win, playouts: total};
  }
  if (win < 0.04 && g.moves.length > g.n * 3) return {move: -2, win, playouts: total};
  return {move: cands[bi], win, playouts: total};
}

root.GO = {create, pt, xy, copy, play, isLegal, area, finalScore, think, ownership, EMPTY, BLACK, WHITE, EDGE};
})(typeof self !== 'undefined' ? self : globalThis);
