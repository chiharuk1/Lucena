/* chess testing: variant engine. One rules core for every board game in the Variants tab.
   A variant is a plain config (board, pieces, start, rules, hooks); compile() turns it into a game G.
   Squares are indexed i = (z*H + y)*W + x, y = 0 is White's home rank. Pieces are small immutable objects
   {t:type, c:colour, m:moved?, pr:promoted-from, ...}. Positions are copied on every move (copy-make). */
(function (root) {
'use strict';
const MATE = 1000000;

/* ---------- direction helpers ---------- */
function syms2(a, b) {
  const seen = new Set(), out = [];
  for (const [x, y] of [[a, b], [b, a]]) for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const k = x * sx + ',' + y * sy; if (!seen.has(k)) { seen.add(k); out.push([x * sx, y * sy, 0]); }
  }
  return out;
}
function syms3(a, b, c) {
  const seen = new Set(), out = [], v = [a, b, c];
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const p of perms) for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
    const d = [v[p[0]] * sx, v[p[1]] * sy, v[p[2]] * sz], k = d.join(',');
    if (!seen.has(k) && (d[0] || d[1] || d[2])) { seen.add(k); out.push(d); }
  }
  return out;
}
function dirFilter(ds, f) {
  if (!f) return ds;
  const t = {f: y => y > 0, b: y => y < 0, s: y => y === 0, fs: y => y >= 0, bs: y => y <= 0};
  if (f === 'v') return ds.filter(d => d[0] === 0);
  if (f === 'h') return ds.filter(d => d[1] === 0);
  if (f === 'fv') return ds.filter(d => d[0] === 0 && d[1] > 0);
  if (f === 'fd') return ds.filter(d => d[0] !== 0 && d[1] > 0);
  if (f === 'bd') return ds.filter(d => d[0] !== 0 && d[1] < 0);
  return ds.filter(d => t[f](d[1]));
}
const A = {
  leap: (a, b, o) => Object.assign({k: 'leap', d: dirFilter(syms2(a, b), o && o.dir)}, o),
  ride: (a, b, o) => Object.assign({k: 'ride', d: dirFilter(syms2(a, b), o && o.dir)}, o),
  hop: (a, b, o) => Object.assign({k: 'hop', d: dirFilter(syms2(a, b), o && o.dir)}, o),
  cannon: (a, b, o) => Object.assign({k: 'cannon', d: dirFilter(syms2(a, b), o && o.dir)}, o),
  lame: (a, b, o) => Object.assign({k: 'lame', d: dirFilter(syms2(a, b), o && o.dir)}, o),
  dirs: (list, kind, o) => Object.assign({k: kind || 'leap', d: list.map(d => [d[0], d[1], d[2] || 0])}, o),
  leap3: (a, b, c, o) => Object.assign({k: 'leap', d: syms3(a, b, c)}, o),
  ride3: (a, b, c, o) => Object.assign({k: 'ride', d: syms3(a, b, c)}, o),
  /* bent riders (Grande Acedrex gryphon / unicorn): first step d, then ride outward along cont(d) */
  bent: (a, b, cont, o) => Object.assign({k: 'bent', d: syms2(a, b), cont}, o)
};
const sgn = Math.sign;

/* ---------- compile ---------- */
function compile(V) {
  const W = V.W || 8, H = V.H || 8, D = V.D || 1, N = W * H * D;
  const G = {V, W, H, D, N, X: new Int16Array(N), Y: new Int16Array(N), Z: new Int16Array(N), mask: new Uint8Array(N), defs: {},
    nc: V.colors || 2, wx: !!V.wrapX, wy: !!V.wrapY};
  G.np = V.players || G.nc;
  for (let i = 0; i < N; i++) {
    const x = i % W, y = Math.floor(i / W) % H, z = Math.floor(i / (W * H));
    G.X[i] = x; G.Y[i] = y; G.Z[i] = z; G.mask[i] = V.mask ? (V.mask(x, y, z) ? 1 : 0) : 1;
  }
  G.idx = (x, y, z) => ((z || 0) * H + y) * W + x;
  G.orient = V.orient || ((c, d) => c === 0 ? d : [d[0], -d[1], -(d[2] || 0)]);
  G.rel = V.rel || ((c, x, y) => c === 0 ? y : H - 1 - y);
  G.team = V.team || (c => c);
  for (const t in V.pieces) {
    const src = V.pieces[t], d = Object.assign({}, src);
    d.ac = [];
    for (let c = 0; c < G.nc; c++) d.ac.push((src.a || []).map(at => Object.assign({}, at, {dc: at.d.map(v => G.orient(c, v, at))})));
    G.defs[t] = d;
  }
  G.royal = t => !!(G.defs[t] && G.defs[t].royal);
  return G;
}

/* ---------- position ---------- */
function parseStart(G, s) {
  /* rows top (y = H-1) to bottom separated by '/', layers separated by '|' (z = 0 first);
     letters: upper case = colour 0, lower = colour 1; {x:T} = colour x type T; digits = empties; '*' = hole (no square) */
  const b = new Array(G.N).fill(null);
  const layers = s.split('|');
  layers.forEach((L, z) => {
    const rows = L.split('/');
    rows.forEach((row, ri) => {
      const y = G.H - 1 - ri; let x = 0, k = 0;
      while (k < row.length) {
        const ch = row[k];
        if (/[0-9]/.test(ch)) { let n = ''; while (k < row.length && /[0-9]/.test(row[k])) n += row[k++]; x += +n; continue; }
        if (ch === '{') { const e = row.indexOf('}', k); const [cc, tt] = row.slice(k + 1, e).split(':'); b[G.idx(x, y, z)] = {t: tt, c: +cc, m: 0}; x++; k = e + 1; continue; }
        if (ch === '*' || ch === '.') { x++; k++; continue; }
        if (ch === '(') { /* multi-letter type (t) as colour 0, [t] colour 1 */ const e = row.indexOf(')', k); b[G.idx(x, y, z)] = {t: row.slice(k + 1, e), c: 0, m: 0}; x++; k = e + 1; continue; }
        if (ch === '[') { const e = row.indexOf(']', k); b[G.idx(x, y, z)] = {t: row.slice(k + 1, e), c: 1, m: 0}; x++; k = e + 1; continue; }
        const up = ch.toUpperCase();
        b[G.idx(x, y, z)] = {t: up, c: ch === up ? 0 : 1, m: 0};
        x++; k++;
      }
    });
  });
  return b;
}
function newPos(G, opts) {
  const V = G.V;
  const start = typeof V.start === 'function' ? V.start(G, opts || {}) : V.start;
  const pos = {b: Array.isArray(start) ? start : parseStart(G, start), turn: V.first || 0, ep: null, half: 0, ply: 0, tn: 1, sub: 0,
    pk: V.pockets ? Array.from({length: G.nc}, () => ({})) : null, checks: new Array(G.nc).fill(0), lost: new Array(G.nc).fill(false),
    out: new Array(G.nc).fill(false), phase: null, x: {}, last: null};
  if (V.pockets && V.initPockets) V.initPockets.forEach((pk, c) => Object.assign(pos.pk[c], pk));
  if (V.init) V.init(G, pos, opts || {});
  return pos;
}
function clone(p) {
  return {b: p.b.slice(), turn: p.turn, ep: p.ep, half: p.half, ply: p.ply, tn: p.tn, sub: p.sub,
    pk: p.pk ? p.pk.map(o => Object.assign({}, o)) : null, checks: p.checks.slice(), lost: p.lost.slice(), out: p.out.slice(),
    phase: p.phase, x: Object.assign({}, p.x), last: p.last, removed: null};
}

/* ---------- stepping ---------- */
function step(G, i, d) {
  let x = G.X[i] + d[0], y = G.Y[i] + d[1], z = G.Z[i] + (d[2] || 0);
  if (G.wx) x = ((x % G.W) + G.W) % G.W; else if (x < 0 || x >= G.W) return -1;
  if (G.wy) y = ((y % G.H) + G.H) % G.H; else if (y < 0 || y >= G.H) return -1;
  if (z < 0 || z >= G.D) return -1;
  const j = (z * G.H + y) * G.W + x;
  return G.mask[j] ? j : -1;
}

/* ---------- move generation ---------- */
function enemyOf(G, pos, c, q) { return q && q.c >= 0 && q.c !== c && G.team(q.c, pos) !== G.team(c, pos) && !q.dead; }
function isMine(G, pos, p, c) { return p.c === c || (G.V.controls && G.V.controls(G, pos, p, c)); }

function pushMove(G, pos, out, f, t, p, cap, c, extra, opts) {
  const d = G.defs[p.t], V = G.V;
  if (opts.att) { out.push({f, t}); return; }
  if (opts.caps && !cap && !(extra && extra.capLike)) {
    if (!(d.promo && inPromo(G, d, c, f, t))) return;
  }
  const base = {f, t, p: p.t, cap: cap || null};
  if (extra) Object.assign(base, extra);
  if (d.promo && inPromo(G, d, c, f, t)) {
    const to = typeof d.promo.to === 'function' ? d.promo.to(G, pos, c, t, p) : d.promo.to;
    const must = !d.promo.opt || (d.promo.must && d.promo.must(G, c, t));
    for (const pt of to) out.push(Object.assign({}, base, {promo: pt}));
    if (!must) out.push(base);
    return;
  }
  out.push(base);
}
function inPromo(G, d, c, f, t) {
  const z = d.promo.zone, rel = i => G.rel(c, G.X[i], G.Y[i], G.Z[i]);
  const inz = i => typeof z === 'function' ? z(G, c, i) : rel(i) >= G.H - z;
  return inz(t) || (d.promo.fromZone && f >= 0 && inz(f));
}
function atomsOf(G, p, c) {
  const d = G.defs[p.t];
  if (!p.abs) return d.ac[c];
  let all = d.ac[c];
  for (const t of p.abs) if (G.defs[t]) all = all.concat(G.defs[t].ac[c]);
  return all;
}
function genPiece(G, pos, s, p, c, out, opts) {
  const d = G.defs[p.t]; if (!d) return;
  const V = G.V, b = pos.b;
  if (d.gen) d.gen(G, pos, s, p, c, out, opts);
  const atoms = atomsOf(G, p, c);
  for (let ai = 0; ai < atoms.length; ai++) {
    const at = atoms[ai];
    if (at.init && p.m) continue;
    if (opts.att && at.m) continue;
    if (at.when && !at.when(G, pos, s, p, c)) continue;
    const dc = at.dc;
    for (let k = 0; k < dc.length; k++) {
      const dv = dc[k];
      const tryT = (t, extra) => {
        if (d.limit && !d.limit(G, c, t, s, p)) return false;
        const q = b[t];
        if (!q) {
          if (opts.att) { if (!at.m) out.push({f: s, t}); return true; }
          if (!at.c) pushMove(G, pos, out, s, t, p, null, c, extra, opts);
          else if (d.ep && pos.ep && pos.ep.sq.includes(t) && pos.ep.c !== c) {
            const v = b[pos.ep.cap]; if (v && enemyOf(G, pos, c, v)) pushMove(G, pos, out, s, t, p, v, c, Object.assign({epSq: pos.ep.cap}, extra), opts);
          }
          return true;
        }
        if (opts.att) { if (!at.m) out.push({f: s, t}); return false; }
        if (!at.m && !d.noCap && enemyOf(G, pos, c, q) && !(G.defs[q.t] && G.defs[q.t].immune) && !(V.canCap && !V.canCap(G, pos, s, t, p, q)))
          pushMove(G, pos, out, s, t, p, q, c, extra, opts);
        return false;
      };
      if (at.k === 'leap') { const t = step(G, s, dv); if (t >= 0) tryT(t); }
      else if (at.k === 'ride') {
        let t = s, n = 0; const lim = at.max || 999, mn = at.min || 1;
        while (n < lim) {
          t = step(G, t, dv); if (t < 0 || t === s) break; n++;
          if (n < mn) { if (b[t]) break; continue; }
          if (!tryT(t)) break;
        }
      } else if (at.k === 'lame') {
        const bl = at.blocks ? at.blocks(dv) : [[Math.trunc(dv[0] / 2), Math.trunc(dv[1] / 2), 0]];
        let ok = true; for (const o of bl) { const m = step(G, s, o); if (m < 0 || b[m]) { ok = false; break; } }
        if (ok) { const t = step(G, s, dv); if (t >= 0) tryT(t); }
      } else if (at.k === 'hop') {
        let t = s, n = 0;
        while (n++ < 64) { t = step(G, t, dv); if (t < 0 || t === s) break; if (b[t]) { const l = step(G, t, dv); if (l >= 0 && l !== s) tryT(l); break; } }
      } else if (at.k === 'cannon') {
        let t = s, n = 0, screen = false;
        while (n++ < 64) {
          t = step(G, t, dv); if (t < 0 || t === s) break;
          const q = b[t];
          if (!screen) { if (!q) { if (!opts.att && !at.c) { if (!d.limit || d.limit(G, c, t, s, p)) pushMove(G, pos, out, s, t, p, null, c, null, opts); } continue; } screen = true; continue; }
          if (!q) { if (opts.att) out.push({f: s, t}); continue; }
          if (opts.att) { out.push({f: s, t}); break; }
          if (enemyOf(G, pos, c, q) && (!d.limit || d.limit(G, c, t, s, p))) pushMove(G, pos, out, s, t, p, q, c, null, opts);
          break;
        }
      } else if (at.k === 'bent') {
        const f1 = step(G, s, dv); if (f1 < 0) continue;
        if (at.first !== false) { if (!tryT(f1)) continue; } else if (b[f1]) continue;
        for (const cd of at.cont(dv)) {
          let t = f1, n = 0;
          while (n++ < 64) { t = step(G, t, cd); if (t < 0 || t === s) break; if (!tryT(t)) break; }
        }
      }
    }
  }
  if (d.castle && !p.m && G.V.castle && !opts.caps && !opts.att) genCastle(G, pos, s, p, c, out, opts);
}
function genCastle(G, pos, s, p, c, out, opts) {
  const V = G.V, y = G.Y[s], b = pos.b, cr = V.castleRank || 0;
  if (y !== (c === 0 ? cr : G.H - 1 - cr)) return;
  for (const r of V.castle) {
    if (G.X[s] !== r.k) continue;
    const rs = G.idx(r.r, y, G.Z[s]), rook = b[rs];
    if (!rook || rook.c !== c || rook.m || !G.defs[rook.t].rook) continue;
    const lo = Math.min(r.k, r.kt, r.r, r.rt), hi = Math.max(r.k, r.kt, r.r, r.rt);
    let ok = true;
    for (let x = lo; x <= hi && ok; x++) { if (x === r.k || x === r.r) continue; if (b[G.idx(x, y, G.Z[s])]) ok = false; }
    if (!ok) continue;
    if (opts.strict && V.check) {
      const a = attackSet(G, pos, c);
      for (let x = Math.min(r.k, r.kt); x <= Math.max(r.k, r.kt) && ok; x++) if (a.has(G.idx(x, y, G.Z[s]))) ok = false;
      if (!ok) continue;
    }
    out.push({f: s, t: G.idx(r.kt, y, G.Z[s]), p: p.t, cap: null, castle: {rf: rs, rt: G.idx(r.rt, y, G.Z[s])}});
  }
}
function genMoves(G, pos, opts) {
  opts = opts || {};
  const V = G.V, c = opts.color != null ? opts.color : pos.turn;
  if (pos.phase && opts.color == null && !opts.att) return V.phaseGen(G, pos, opts);
  const out = [], b = pos.b;
  for (let s = 0; s < G.N; s++) {
    const p = b[s]; if (!p || p.dead || !isMine(G, pos, p, c)) continue;
    if (V.frozen && V.frozen(G, pos, s, p, c)) continue;
    genPiece(G, pos, s, p, c, out, opts);
  }
  if (pos.pk && !V.noDrops && !opts.caps && !opts.att) genDrops(G, pos, c, out, opts);
  if (V.extraGen && (!opts.att || V.extraAtt)) V.extraGen(G, pos, c, out, opts);
  let res = out;
  if (V.moveOk && !opts.raw) res = res.filter(m => V.moveOk(G, pos, m, c, opts));
  return V.pseudoFilter && !opts.att ? V.pseudoFilter(G, pos, res, c, opts) : res;
}
function genDrops(G, pos, c, out, opts) {
  const pk = pos.pk[c], V = G.V;
  for (const t in pk) {
    if (!(pk[t] > 0)) continue;
    for (let i = 0; i < G.N; i++) {
      if (!G.mask[i] || pos.b[i]) continue;
      if (V.dropOk && !V.dropOk(G, pos, t, i, c)) continue;
      out.push({f: -1, t: i, p: t, drop: t, cap: null});
    }
  }
}
function attackSet(G, pos, c) {
  /* squares attacked by every colour hostile to c */
  const set = new Set();
  for (let oc = 0; oc < G.nc; oc++) {
    if (pos.out[oc] || G.team(oc, pos) === G.team(c, pos) || (G.V.inactive && G.V.inactive(G, pos, oc))) continue;
    for (const m of genMoves(G, pos, {color: oc, att: true})) set.add(m.t);
  }
  return set;
}
function royalSquares(G, pos, c) {
  const r = [];
  for (let i = 0; i < G.N; i++) { const p = pos.b[i]; if (p && p.c === c && G.royal(p.t) && !p.dead) r.push(i); }
  return r;
}
function inCheck(G, pos, c) {
  if (G.V.inCheck) return G.V.inCheck(G, pos, c);
  const r = royalSquares(G, pos, c); if (!r.length) return false;
  const a = attackSet(G, pos, c);
  return r.some(i => a.has(i));
}

/* ---------- making moves ---------- */
function removeAt(np, i) { const q = np.b[i]; if (q) { np.b[i] = null; (np.removed || (np.removed = [])).push(q); } return q; }
function makeMove(G, pos, m) {
  const V = G.V, np = clone(pos), c = pos.turn;
  np.last = m;
  if (m.phase) { V.phaseMake(G, np, m, pos); finish(G, np, pos, m, c); return np; }
  if (m.special) { V.makeSpecial(G, np, m, pos); }
  else if (m.drop) {
    np.b[m.t] = {t: m.drop, c, m: V.dropMoved ? V.dropMoved(G, m.drop, m.t, c) : 1};
    np.pk[c] = Object.assign({}, np.pk[c]); np.pk[c][m.drop]--; if (!np.pk[c][m.drop]) delete np.pk[c][m.drop];
    np.ep = null; np.half++;
  } else {
    const p = pos.b[m.f], d = G.defs[p.t];
    let capSq = -1, q = null;
    if (m.cap) { capSq = m.epSq != null ? m.epSq : m.t; q = removeAt(np, capSq); }
    let np2 = Object.assign({}, p, {m: 1});
    if (m.promo) { np2 = {t: m.promo, c: p.c, m: 1, pr: p.pr || p.t}; if (p.abs && V.keepAbs) np2.abs = p.abs; }
    const stays = q && V.rifle;
    if (!stays) { np.b[m.f] = null; np.b[m.t] = np2; } else if (m.promo) np.b[m.f] = np2; else np.b[m.f] = np2;
    if (m.castle) { const r = np.b[m.castle.rf]; np.b[m.castle.rf] = null; np.b[m.castle.rt] = Object.assign({}, r, {m: 1}); }
    np.ep = null;
    if (d.pawn) {
      np.half = 0;
      if (d.ep && !m.cap) {
        const dx = G.X[m.t] - G.X[m.f], dy = G.Y[m.t] - G.Y[m.f], n = Math.max(Math.abs(dx), Math.abs(dy));
        if (n > 1) {
          const sq = []; for (let k = 1; k < n; k++) sq.push(G.idx(G.X[m.f] + dx / n * k, G.Y[m.f] + dy / n * k, G.Z[m.f]));
          np.ep = {sq, cap: m.t, c};
        }
      }
    } else np.half = q ? 0 : np.half + 1;
    if (q) {
      np.half = 0;
      if (V.pockets && !V.noPocketCapture) {
        const pt = V.pocketType ? V.pocketType(G, q) : (q.pr ? (V.promotedTo || 'P') : q.t);
        if (pt) { const owner = V.pocketOwner ? V.pocketOwner(G, np, c) : c; np.pk[owner] = Object.assign({}, np.pk[owner]); np.pk[owner][pt] = (np.pk[owner][pt] || 0) + 1; }
      }
      if (V.onCapture) V.onCapture(G, np, m, q, capSq, pos);
    }
  }
  if (V.after) V.after(G, np, m, pos);
  finish(G, np, pos, m, c);
  return np;
}
function finish(G, np, pos, m, c) {
  const V = G.V;
  if (np.removed) {
    const hit = new Set();
    for (const r of np.removed) if (r.c >= 0 && (G.royal(r.t) || V.lostIf)) hit.add(r.c);
    for (const hc of hit) {
      const lost = V.lostIf ? V.lostIf(G, np, hc) : royalSquares(G, np, hc).length === 0;
      if (lost && !np.lost[hc]) {
        np.lost[hc] = true;
        if (V.ffa) { np.out[hc] = true; for (let i = 0; i < G.N; i++) if (np.b[i] && np.b[i].c === hc) np.b[i] = null; }
      }
    }
  }
  if (V.lostAlways) for (let k = 0; k < G.nc; k++) if (!np.lost[k] && V.lostAlways(G, np, k)) np.lost[k] = true;
  if (np.phase) return;
  if (V.countChecks && !m.phase) { const o = 1 - c; if (inCheck(G, np, o)) np.checks[c] = (np.checks[c] || 0) + 1; }
  let switchTurn = true;
  if (V.movesPerTurn) {
    const need = V.movesPerTurn(G, np, c);
    np.sub = (pos.phase ? pos.sub : pos.sub) + 1;
    if (np.sub < need) {
      switchTurn = false;
      if (V.checkEndsTurn && inCheck(G, np, nextColor(G, np, c))) switchTurn = true;
      if (V.turnEndsIf && V.turnEndsIf(G, np, c)) switchTurn = true;
    }
  }
  if (switchTurn) { np.turn = nextColor(G, np, c); np.sub = 0; np.tn = pos.tn + 1; if (V.onTurn) V.onTurn(G, np, c); }
  np.ply = pos.ply + 1;
}
function nextColor(G, pos, c) {
  for (let k = 1; k <= G.np; k++) { const n = (c + k) % G.np; if (!pos.out[n]) return n; }
  return c;
}

/* ---------- legality and results ---------- */
function legalMoves(G, pos, opts) {
  const V = G.V, c = pos.turn;
  if (pos.lost.some(Boolean) && !V.ffa) return [];
  const ps = genMoves(G, pos, Object.assign({strict: true}, opts || {}));
  const out = [];
  for (const m of ps) {
    const np = makeMove(G, pos, m);
    if (np.lost[c]) continue;
    if (V.check && !opponentsLost(G, np, c) && inCheck(G, np, c)) continue;
    m._np = np;
    out.push(m);
  }
  return V.legalFilter ? V.legalFilter(G, pos, out) : out;
}
function opponentsLost(G, np, c) { for (let k = 0; k < G.nc; k++) if (G.team(k, np) !== G.team(c, np) && np.lost[k]) return true; return false; }
/* result: null while the game is on, else {winner: team or -1 for a draw, reason} */
function result(G, pos, legal) {
  const V = G.V;
  if (V.result) { const r = V.result(G, pos, legal); if (r) return r; }
  if (V.ffa) {
    const alive = []; for (let k = 0; k < G.nc; k++) if (!pos.out[k]) alive.push(k);
    if (alive.length === 1) return {winner: alive[0], reason: 'Last king standing'};
  } else for (let k = 0; k < G.nc; k++) if (pos.lost[k]) return {winner: G.team(k, pos) === 0 ? 1 : 0, reason: V.lostReason || 'King captured'};
  if (pos.phase) return null;
  legal = legal || legalMoves(G, pos);
  if (!legal.length) {
    const c = pos.turn, tm = G.team(c, pos), chk = V.check && inCheck(G, pos, c);
    if (V.noMoves) return V.noMoves(G, pos, chk);
    if (chk) return {winner: 1 - tm, reason: 'Checkmate'};
    const sm = V.stalemate || 'draw';
    if (sm === 'draw') return {winner: -1, reason: 'Stalemate'};
    if (sm === 'win') return {winner: tm, reason: 'Stalemate'};
    if (sm === 'pass') return null;
    return {winner: 1 - tm, reason: 'No moves left'};
  }
  if (pos.half >= (V.fifty || 100)) return {winner: -1, reason: '50-move rule'};
  if (V.insufficient !== false && onlyRoyals(G, pos)) return {winner: -1, reason: 'Insufficient material'};
  return null;
}
function onlyRoyals(G, pos) {
  if (pos.pk && pos.pk.some(o => Object.keys(o).length)) return false;
  let any = false;
  for (let i = 0; i < G.N; i++) { const p = pos.b[i]; if (p && p.c >= 0) { any = true; if (!G.royal(p.t)) return false; } }
  return any;
}

/* ---------- evaluation ---------- */
function evaluate(G, pos, me) {
  const V = G.V, b = pos.b, cx = (G.W - 1) / 2, cy = (G.H - 1) / 2;
  let s = 0;
  const sign = V.matSign || 1;
  for (let i = 0; i < G.N; i++) {
    const p = b[i]; if (!p || p.c < 0 || p.dead) continue;
    const d = G.defs[p.t]; if (!d) continue;
    let v = (d.v || 0) * sign;
    if (p.abs) for (const t of p.abs) v += ((G.defs[t] && G.defs[t].v) || 0) * 0.6 * sign;
    if (!d.royal || V.matSign) {
      const cen = (G.W + G.H) / 2 - Math.abs(G.X[i] - cx) - Math.abs(G.Y[i] - cy);
      v += cen * (d.cw != null ? d.cw : d.pawn ? 1 : 3);
      if (d.pawn) v += G.rel(p.c, G.X[i], G.Y[i], G.Z[i]) * (d.adv != null ? d.adv : 6);
    } else if (d.royal && !V.kingCentral) {
      const rr = G.rel(p.c, G.X[i], G.Y[i], G.Z[i]); v -= rr * 4;
    }
    s += G.team(p.c, pos) === me ? v : -v;
  }
  if (pos.pk) for (let c = 0; c < pos.pk.length; c++) for (const t in pos.pk[c]) {
    const v = ((G.defs[t] && G.defs[t].v) || 0) * pos.pk[c][t] * (V.pocketWeight || 0.95) * sign;
    s += G.team(c, pos) === me ? v : -v;
  }
  if (V.eval) s += V.eval(G, pos, me);
  return s;
}

/* ---------- search ---------- */
function orderKey(G, m) {
  let k = 0;
  if (m.cap) k += 10 * ((G.defs[m.cap.t] && G.defs[m.cap.t].v) || 100) - ((G.defs[m.p] && G.defs[m.p].v) || 100) / 10 + 100000;
  if (m.promo) k += 50000 + ((G.defs[m.promo] && G.defs[m.promo].v) || 0);
  if (m.boom) k += 20000;
  return k;
}
function think(G, pos, opts) {
  opts = opts || {};
  const V = G.V, t0 = Date.now(), limit = opts.time || 800, maxDepth = opts.depth || 64;
  let nodes = 0, stop = false;
  const rootColor = pos.turn;
  const team = V.ffa ? (c => c === rootColor ? 0 : 1) : (c => G.team(c, pos));
  const TG = V.ffa ? Object.assign({}, G, {team: (c) => c === rootColor ? 0 : 1}) : G;
  const root = opts.moves || legalMoves(TG, pos, {root: true});
  if (!root.length) return null;
  if (root.length === 1 && !opts.full) return {move: root[0], score: 0, depth: 0};
  const killers = [];
  const timeUp = () => { if ((++nodes & 511) === 0 && Date.now() - t0 > limit) stop = true; return stop; };
  function qs(p, alpha, beta, qd) {
    const me = team(p.turn);
    for (let k = 0; k < TG.nc; k++) if (p.lost[k]) return team(k) === me ? -MATE : MATE;
    if (V.quick) { const r = V.quick(TG, p); if (r) return r.winner === -1 ? 0 : r.winner === me ? MATE - 50 : -MATE + 50; }
    let stand = evaluate(TG, p, me);
    if (qd <= 0 || p.phase) return stand;
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    const ms = genMoves(TG, p, {caps: true});
    ms.sort((a, b) => orderKey(TG, b) - orderKey(TG, a));
    for (const m of ms) {
      if (timeUp()) break;
      if (m.cap && TG.royal(m.cap.t) && !V.noRoyalCapture) return MATE - 10;
      const c = makeMove(TG, p, m);
      if (c.lost[p.turn]) continue;
      const sc = team(c.turn) === me ? qs(c, alpha, beta, qd - 1) : -qs(c, -beta, -alpha, qd - 1);
      if (sc >= beta) return sc;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }
  function nm(p, depth, alpha, beta, ply) {
    const me = team(p.turn);
    for (let k = 0; k < TG.nc; k++) if (p.lost[k]) return team(k) === me ? -MATE + ply : MATE - ply;
    if (V.quick) { const r = V.quick(TG, p); if (r) return r.winner === -1 ? 0 : r.winner === me ? MATE - ply : -MATE + ply; }
    if (depth <= 0) return qs(p, alpha, beta, opts.qdepth != null ? opts.qdepth : 6);
    if (p.half >= (V.fifty || 100)) return 0;
    let ms = genMoves(TG, p, {inner: true});
    if (!ms.length) {
      if (V.noMoves) { const r = V.noMoves(TG, p, V.check && inCheck(TG, p, p.turn)); if (!r) return 0; return r.winner === -1 ? 0 : r.winner === me ? MATE - ply : -MATE + ply; }
      const sm = V.stalemate || 'draw';
      if (V.check && inCheck(TG, p, p.turn)) return -MATE + ply;
      return sm === 'win' ? MATE - ply : sm === 'loss' ? -MATE + ply : 0;
    }
    if (V.searchLimit && ms.length > V.searchLimit) ms = V.searchCull ? V.searchCull(TG, p, ms) : ms;
    const kl = killers[ply];
    ms.sort((a, b) => (orderKey(TG, b) + (kl && sameMove(b, kl) ? 9000 : 0)) - (orderKey(TG, a) + (kl && sameMove(a, kl) ? 9000 : 0)));
    let best = -Infinity, any = false;
    for (const m of ms) {
      if (timeUp()) break;
      const c = makeMove(TG, p, m);
      if (c.lost[p.turn] && !V.ffa) continue;
      if (V.ffa && c.lost[rootColor] && p.turn === rootColor) continue;
      any = true;
      const sc = team(c.turn) === me ? nm(c, depth - 1, alpha, beta, ply + 1) : -nm(c, depth - 1, -beta, -alpha, ply + 1);
      if (sc > best) best = sc;
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) { if (!m.cap) killers[ply] = m; break; }
    }
    if (!any) return V.check ? (inCheck(TG, p, p.turn) ? -MATE + ply : 0) : -MATE + ply;
    if (best <= -MATE + 1000 && V.check && !stop && !inCheck(TG, p, p.turn) && !V.noStalemateFix) {
      /* every move walks into check: that is stalemate unless the variant says otherwise */
      const sm = V.stalemate || 'draw';
      return sm === 'win' ? MATE - ply : sm === 'loss' ? -MATE + ply : 0;
    }
    return best;
  }
  let bestMove = root[0], bestScore = -Infinity, scores = new Map(), reached = 0;
  const me = team(rootColor);
  for (let depth = 1; depth <= maxDepth; depth++) {
    let iterBest = null, iterScore = -Infinity, alpha = -Infinity;
    const ordered = root.slice().sort((a, b) => (scores.has(b) ? scores.get(b) : orderKey(TG, b) - 1e6) - (scores.has(a) ? scores.get(a) : orderKey(TG, a) - 1e6));
    for (const m of ordered) {
      const c = m._np || makeMove(TG, pos, m);
      let sc;
      if (c.lost.some((l, k) => l && team(k) !== me) && !c.lost[rootColor]) sc = MATE;
      else sc = team(c.turn) === me ? nm(c, depth - 1, alpha, Infinity, 1) : -nm(c, depth - 1, -Infinity, -alpha, 1);
      if (stop && depth > 1) break;
      scores.set(m, sc);
      if (sc > iterScore) { iterScore = sc; iterBest = m; }
      if (sc > alpha) alpha = sc;
    }
    if (stop && depth > 1) break;
    if (iterBest) { bestMove = iterBest; bestScore = iterScore; reached = depth; }
    if (Math.abs(bestScore) > MATE - 1000 || Date.now() - t0 > limit * 0.45) break;
  }
  /* weaker levels: pick among moves close to the best */
  if (opts.noise) {
    const cands = root.filter(m => scores.has(m) && scores.get(m) >= bestScore - opts.noise && scores.get(m) > -MATE + 1000);
    if (cands.length) bestMove = cands[Math.floor(Math.random() * cands.length)];
  }
  return {move: bestMove, score: bestScore, depth: reached, nodes};
}
function sameMove(a, b) { return a.f === b.f && a.t === b.t && a.promo === b.promo && a.drop === b.drop; }

/* ---------- keys (repetition) ---------- */
function key(G, pos) {
  let s = pos.turn + ':' + pos.sub + ':' + (pos.phase ? pos.phase.k : '') + ':';
  for (let i = 0; i < G.N; i++) { const p = pos.b[i]; s += p ? p.t + p.c + (p.abs ? p.abs.join('') : '') : '.'; }
  if (pos.pk) s += JSON.stringify(pos.pk);
  return s;
}

root.VX = {genPiece, A, syms2, syms3, compile, newPos, parseStart, clone, step, genMoves, legalMoves, makeMove, result, inCheck, attackSet,
  royalSquares, evaluate, think, key, removeAt, nextColor, sameMove, MATE, sgn};
})(typeof self !== 'undefined' ? self : globalThis);
