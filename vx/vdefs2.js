/* chess testing: variant definitions, part 2 (other boards, historical and regional games, special turn structures) */
(function (root) {
'use strict';
const VX = root.VX, A = VX.A, L = VX.LIB, pawn = VX.pawn, pcs = VX.pcs, chess = VX.chess, def = VX.def;
const W1 = A.leap(1, 0), F1 = A.leap(1, 1);

/* ================= East Asian games ================= */
/* Xiangqi: 9 files x 10 ranks, pieces stand on points */
const palace = (G, c, i) => G.X[i] >= 3 && G.X[i] <= 5 && G.rel(c, G.X[i], G.Y[i]) <= 2;
const ownSide = (G, c, i) => G.rel(c, G.X[i], G.Y[i]) <= 4;
function flyingGeneral(G, pos, s, p, c, out, opts) {
  for (const dy of [1, -1]) {
    let t = s;
    for (;;) {
      t = VX.step(G, t, [0, dy, 0]); if (t < 0) break;
      const q = pos.b[t]; if (!q) continue;
      if (q.t === 'K' && q.c !== c) { if (opts.att) out.push({f: s, t}); else if (!opts.inner || true) out.push({f: s, t, p: 'K', cap: q}); }
      break;
    }
  }
}
def('xiangqi', {name: 'Xiangqi', W: 9, H: 10, check: true, stalemate: 'loss', insufficient: false, ui: {points: true, river: true, palace: true, style: 'xiangqi'},
  pieces: {
    K: {n: 'General', v: 0, royal: true, cw: 0, a: [W1], limit: (G, c, t) => palace(G, c, t), gen: flyingGeneral, txt: ['帥', '將']},
    A: {n: 'Advisor', v: 200, a: [F1], limit: (G, c, t) => palace(G, c, t), txt: ['仕', '士'], cw: 0},
    E: {n: 'Elephant', v: 200, a: [A.lame(2, 2)], limit: (G, c, t) => ownSide(G, c, t), txt: ['相', '象'], cw: 0},
    H: {n: 'Horse', v: 400, a: [A.lame(1, 2)], txt: ['傌', '馬']},
    R: {n: 'Chariot', v: 900, a: [A.ride(1, 0)], txt: ['俥', '車'], cw: 1},
    C: {n: 'Cannon', v: 450, a: [A.cannon(1, 0)], txt: ['炮', '砲'], cw: 1},
    P: {n: 'Soldier', v: 100, a: [A.dirs([[0, 1]]), A.dirs([[1, 0], [-1, 0]], 'leap', {when: (G, pos, s, p, c) => G.rel(c, G.X[s], G.Y[s]) >= 5})], txt: ['兵', '卒'], adv: 0, cw: 2}
  },
  start: 'rheakaehr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RHEAKAEHR',
  colorNames: ['Red', 'Black'],
  eval: (G, pos, me) => { let s = 0; for (let i = 0; i < G.N; i++) { const p = pos.b[i]; if (p && p.t === 'P' && G.rel(p.c, G.X[i], G.Y[i]) >= 5) s += (G.team(p.c) === me ? 1 : -1) * 90; } return s; },
  blurb: 'Chinese chess: cannons that jump to capture, generals locked in their palace, and a river across the middle.',
  rules: ['Pieces stand on the points. Red moves first.', 'The general and advisors stay inside the palace (the box with the cross). Generals may never face each other on an open file.', 'Elephants move two points diagonally and cannot cross the river. Horses move like knights but can be blocked by a piece next to them.', 'Chariots move like rooks. Cannons move like rooks but capture by jumping over exactly one piece.', 'Soldiers move one point forward, and also sideways once they have crossed the river. Checkmate or stalemate wins.']});

/* Janggi: Korean chess */
const JPAL = new Set();
function inJPal(G, i) { const x = G.X[i], y = G.Y[i]; return x >= 3 && x <= 5 && (y <= 2 || y >= 7); }
function jDiag(G, a, b) {
  /* is the diagonal step a->b drawn on a palace? one end must be a palace centre */
  if (!inJPal(G, a) || !inJPal(G, b)) return false;
  const cen = i => G.X[i] === 4 && (G.Y[i] === 1 || G.Y[i] === 8);
  return cen(a) || cen(b);
}
function jPalGen(G, pos, s, p, c, out, opts, kind) {
  /* palace-diagonal moves for general/guard (1 step), chariot (slide), soldier (forward diagonal 1), cannon (jump) */
  if (!inJPal(G, s)) return;
  const b = pos.b;
  for (const d of [[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0]]) {
    if (kind === 'soldier' && G.orient(c, [0, 1, 0])[1] * d[1] <= 0) continue;
    if (kind === 'cannon') {
      const m = VX.step(G, s, d); if (m < 0 || !jDiag(G, s, m) || !b[m] || b[m].t === 'C') continue;
      const t = VX.step(G, m, d); if (t < 0 || !jDiag(G, m, t)) continue;
      const q = b[t];
      if (opts.att) { out.push({f: s, t}); continue; }
      if (!q) { if (!opts.caps) out.push({f: s, t, p: p.t, cap: null}); }
      else if (q.c !== c && q.t !== 'C') out.push({f: s, t, p: p.t, cap: q});
      continue;
    }
    let t = s, n = 0;
    for (;;) {
      const nt = VX.step(G, t, d); if (nt < 0 || !jDiag(G, t, nt)) break;
      t = nt; n++;
      if (kind !== 'chariot' && n > 1) break;
      if ((kind === 'king' || kind === 'guard') && !inJPal(G, t)) break;
      const q = b[t];
      if (opts.att) { out.push({f: s, t}); if (q) break; continue; }
      if (!q) { if (!opts.caps) out.push({f: s, t, p: p.t, cap: null}); }
      else { if (q.c !== c) out.push({f: s, t, p: p.t, cap: q}); break; }
    }
  }
}
function jCannon(G, pos, s, p, c, out, opts) {
  const b = pos.b;
  for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) {
    let t = s, screen = false;
    for (;;) {
      t = VX.step(G, t, d); if (t < 0) break;
      const q = b[t];
      if (!screen) { if (q) { if (q.t === 'C') break; screen = true; } continue; }
      if (!q) { if (opts.att) out.push({f: s, t}); else if (!opts.caps) out.push({f: s, t, p: 'C', cap: null}); continue; }
      if (opts.att) { out.push({f: s, t}); break; }
      if (q.c !== c && q.t !== 'C') out.push({f: s, t, p: 'C', cap: q});
      break;
    }
  }
  jPalGen(G, pos, s, p, c, out, opts, 'cannon');
}
const jPalaceOnly = (G, c, t) => inJPal(G, t) && G.rel(c, G.X[t], G.Y[t]) <= 2;
def('janggi', {name: 'Janggi', W: 9, H: 10, check: true, stalemate: 'pass', insufficient: false, ui: {points: true, palace: true, style: 'janggi'},
  pieces: {
    K: {n: 'General', v: 0, royal: true, cw: 0, a: [W1], limit: jPalaceOnly, gen: (G, pos, s, p, c, out, o) => jPalGen(G, pos, s, p, c, out, o, 'king'), txt: ['楚', '漢']},
    A: {n: 'Guard', v: 300, cw: 0, a: [W1], limit: jPalaceOnly, gen: (G, pos, s, p, c, out, o) => jPalGen(G, pos, s, p, c, out, o, 'guard'), txt: ['士', '士']},
    E: {n: 'Elephant', v: 300, a: [A.lame(2, 3, {blocks: d => Math.abs(d[1]) === 3 ? [[0, Math.sign(d[1]), 0], [Math.sign(d[0]), 2 * Math.sign(d[1]), 0]] : [[Math.sign(d[0]), 0, 0], [2 * Math.sign(d[0]), Math.sign(d[1]), 0]]})], txt: ['象', '象']},
    H: {n: 'Horse', v: 500, a: [A.lame(1, 2)], txt: ['馬', '馬']},
    R: {n: 'Chariot', v: 1300, a: [A.ride(1, 0)], gen: (G, pos, s, p, c, out, o) => jPalGen(G, pos, s, p, c, out, o, 'chariot'), txt: ['車', '車'], cw: 1},
    C: {n: 'Cannon', v: 700, a: [], gen: jCannon, txt: ['包', '包'], cw: 1},
    P: {n: 'Soldier', v: 200, a: [A.dirs([[0, 1], [1, 0], [-1, 0]])], gen: (G, pos, s, p, c, out, o) => jPalGen(G, pos, s, p, c, out, o, 'soldier'), txt: ['卒', '兵'], adv: 4, cw: 2}
  },
  start: 'rehak1ehr/4a4/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/4A4/REHAK1EHR'.replace('4a4', '9').replace('4A4', '9'),
  init: (G, pos) => {
    /* generals start in the palace centre; guards beside them on the back rank */
    for (const c of [0, 1]) {
      const y0 = c === 0 ? 0 : 9, y1 = c === 0 ? 1 : 8;
      pos.b[G.idx(4, y0)] = null;
      pos.b[G.idx(4, y1)] = {t: 'K', c, m: 0};
      pos.b[G.idx(3, y0)] = {t: 'A', c, m: 0}; pos.b[G.idx(5, y0)] = {t: 'A', c, m: 0};
    }
  },
  extraGen: (G, pos, c, out, opts) => { if (!opts.caps && !opts.inner) out.push({f: -1, t: -1, p: '-', special: 'pass', cap: null}); },
  makeSpecial: (G, np) => { np.half++; },
  colorNames: ['Cho (blue)', 'Han (red)'],
  blurb: 'Korean chess: like Xiangqi but with no river, palaces with diagonal lines, and cannons that must jump to move at all.',
  rules: ['Cho (blue) moves first. Pieces stand on the points.', 'Generals and guards stay in the palace and may move along its diagonal lines. Chariots and soldiers may also use the palace diagonals.', 'Horses move like blockable knights. Elephants move one point straight then two diagonally, and can be blocked.', 'Cannons must jump over exactly one piece to move or capture, and can never jump over or capture another cannon.', 'Soldiers move one point forward or sideways. You may pass your turn. Checkmate wins.']});

/* Shogi */
const sgold = [W1, A.dirs([[1, 1], [-1, 1]])];
const sPromo = (to, must) => ({zone: 3, fromZone: true, opt: true, to: [to], must});
const lastRank = (G, c, t) => G.rel(c, G.X[t], G.Y[t]) === 8;
const last2 = (G, c, t) => G.rel(c, G.X[t], G.Y[t]) >= 7;
const SHOGI_PIECES = {
  K: {n: 'King', v: 0, royal: true, cw: 0, a: [W1, F1], kanji: ['玉', '王']},
  R: {n: 'Rook', v: 950, a: [A.ride(1, 0)], promo: sPromo('+R'), kanji: '飛', cw: 1},
  B: {n: 'Bishop', v: 850, a: [A.ride(1, 1)], promo: sPromo('+B'), kanji: '角'},
  G: {n: 'Gold', v: 550, a: sgold, kanji: '金', cw: 1},
  S: {n: 'Silver', v: 500, a: [F1, A.dirs([[0, 1]])], promo: sPromo('+S'), kanji: '銀'},
  N: {n: 'Knight', v: 350, a: [A.dirs([[1, 2], [-1, 2]])], promo: sPromo('+N', last2), kanji: '桂'},
  L: {n: 'Lance', v: 300, a: [A.dirs([[0, 1]], 'ride')], promo: sPromo('+L', lastRank), kanji: '香'},
  P: {n: 'Pawn', v: 100, a: [A.dirs([[0, 1]])], promo: sPromo('+P', lastRank), kanji: '歩', adv: 3, cw: 1},
  '+R': {n: 'Dragon', v: 1200, a: [A.ride(1, 0), F1], kanji: '龍', red: true},
  '+B': {n: 'Horse', v: 1050, a: [A.ride(1, 1), W1], kanji: '馬', red: true},
  '+S': {n: 'Promoted silver', v: 560, a: sgold, kanji: '全', red: true},
  '+N': {n: 'Promoted knight', v: 560, a: sgold, kanji: '圭', red: true},
  '+L': {n: 'Promoted lance', v: 560, a: sgold, kanji: '杏', red: true},
  '+P': {n: 'Tokin', v: 560, a: sgold, kanji: 'と', red: true}
};
def('shogi', {name: 'Shogi', W: 9, H: 9, check: true, stalemate: 'loss', insufficient: false, pockets: true, pocketWeight: 1.15, ui: {style: 'shogi'},
  pieces: SHOGI_PIECES,
  start: 'lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL',
  pocketType: (G, q) => q.pr || q.t,
  dropOk: (G, pos, t, i, c) => {
    const r = G.rel(c, G.X[i], G.Y[i]);
    if ((t === 'P' || t === 'L') && r === 8) return false;
    if (t === 'N' && r >= 7) return false;
    if (t === 'P') for (let y = 0; y < 9; y++) { const q = pos.b[G.idx(G.X[i], y)]; if (q && q.c === c && q.t === 'P') return false; }
    return true;
  },
  legalFilter: (G, pos, ms) => ms.filter(m => {
    if (m.drop !== 'P') return true;
    const np = m._np, o = 1 - pos.turn;
    if (!VX.inCheck(G, np, o)) return true;
    return VX.legalMoves(G, np).length > 0;
  }),
  colorNames: ['Sente', 'Gote'],
  blurb: 'Japanese chess: captured pieces change sides and can be dropped back in, and most pieces promote in the last three ranks.',
  rules: ['Sente (bottom) moves first. Pieces point towards the opponent.', 'Captured pieces go to your hand and can be dropped on any empty square instead of moving. You cannot drop a pawn on a file that already has one of your unpromoted pawns, or give checkmate with a pawn drop.', 'A piece that moves into, out of or within the last three ranks may promote (flip over). Pawns, lances and knights must promote when they would otherwise have no moves.', 'Golds and promoted pieces move one step orthogonally or diagonally forward. Silvers move one step diagonally or straight forward. Knights jump two forward and one sideways. Lances slide straight forward.', 'Checkmate wins.']});

/* Makruk family */
const met = Object.assign({}, L.ferz, {n: 'Met'});
const khon = {n: 'Khon', v: 250, a: [F1, A.dirs([[0, 1]])], img: 'B', sym: 'Kh'};
def('makruk', {name: 'Makruk', W: 8, H: 8, check: true,
  pieces: {K: Object.assign({}, L.king, {castle: false}), M: Object.assign({}, met, {img: 'Q', sym: null}), S: Object.assign({}, khon, {sym: null}), N: L.knight, R: L.rook,
    P: {n: 'Bia', v: 100, pawn: true, a: [A.dirs([[0, 1]], 'leap', {m: 1}), A.dirs([[1, 1], [-1, 1]], 'leap', {c: 1})], promo: {zone: 3, to: ['M']}, img: 'P'}},
  start: 'rnsmksnr/8/pppppppp/8/8/PPPPPPPP/8/RNSKMSNR',
  blurb: 'Thai chess: a weak queen (the Met), bishop-like Khons, and pawns that start on the third rank and promote on the sixth.',
  rules: ['The Met moves one square diagonally. The Khon moves one square diagonally or one square straight forward.', 'Pawns start on the 3rd rank, move one square, capture diagonally, and promote to a Met on the 6th rank.', 'No castling, no double pawn steps. Checkmate wins, stalemate is a draw.']});
def('ouk', {name: 'Ouk Chatrang', W: 8, H: 8, check: true,
  pieces: {K: Object.assign({}, L.king, {castle: false, gen: (G, pos, s, p, c, out, o) => { if (p.m || o.att) return; for (const d of [[1, 2, 0], [-1, 2, 0]]) { const t = VX.step(G, s, G.orient(c, d)); if (t >= 0 && !pos.b[t] && !o.caps) out.push({f: s, t, p: 'K', cap: null}); } }}),
    M: Object.assign({}, met, {n: 'Neang', img: 'Q', sym: null, gen: (G, pos, s, p, c, out, o) => { if (p.m || o.att || o.caps) return; const m1 = VX.step(G, s, G.orient(c, [0, 1, 0])), t = m1 >= 0 ? VX.step(G, m1, G.orient(c, [0, 1, 0])) : -1; if (t >= 0 && !pos.b[t]) out.push({f: s, t, p: 'M', cap: null}); }}),
    S: Object.assign({}, khon, {n: 'Kol', sym: null}), N: Object.assign({}, L.knight, {n: 'Ses'}), R: Object.assign({}, L.rook, {n: 'Tuuk'}),
    P: {n: 'Trey', v: 100, pawn: true, a: [A.dirs([[0, 1]], 'leap', {m: 1}), A.dirs([[1, 1], [-1, 1]], 'leap', {c: 1})], promo: {zone: 3, to: ['M']}, img: 'P'}},
  start: 'rnsmksnr/8/pppppppp/8/8/PPPPPPPP/8/RNSKMSNR',
  blurb: 'Cambodian chess, a close cousin of Makruk with two special opening moves.',
  rules: ['Pieces move as in Makruk: the Neang moves one square diagonally, the Kol one square diagonally or straight forward.', 'On its first move the king may jump like a knight to a square in front of it, and the Neang may jump two squares straight forward.', 'Pawns start on the 3rd rank and promote to a Neang on the 6th. Checkmate wins.']});
def('sittuyin', {name: 'Sittuyin', W: 8, H: 8, check: true,
  pieces: {K: Object.assign({}, L.king, {castle: false}), M: Object.assign({}, met, {n: 'General', img: 'Q', sym: null}), S: Object.assign({}, khon, {n: 'Elephant', sym: null}), N: L.knight, R: L.rook,
    P: {n: 'Pawn', v: 100, pawn: true, a: [A.dirs([[0, 1]], 'leap', {m: 1}), A.dirs([[1, 1], [-1, 1]], 'leap', {c: 1})], img: 'P',
      promo: {zone: (G, c, i) => G.rel(c, G.X[i], G.Y[i]) >= 4 && (G.X[i] === G.Y[i] || G.X[i] === 7 - G.Y[i]), to: (G, pos, c) => VX.countType(G, pos, c, 'M') ? [] : ['M'], opt: true}}},
  start: '8/r1s2snr/1n1mk3/pppp4/4pppp/PPPP4/4PPPP/RNS2SNR/8'.split('/').slice(1).join('/').replace('RNS2SNR', 'RNS2SNR'),
  init: (G, pos) => {
    pos.b.fill(null);
    const W = [[0, 0, 'R'], [1, 0, 'N'], [2, 1, 'S'], [3, 1, 'M'], [4, 1, 'K'], [5, 1, 'S'], [6, 0, 'N'], [7, 0, 'R']];
    for (const [x, y, t] of W) { pos.b[G.idx(x, y)] = {t, c: 0, m: 0}; pos.b[G.idx(7 - x, 7 - y)] = {t, c: 1, m: 0}; }
    for (let x = 0; x < 8; x++) { const y = x < 4 ? 2 : 3; pos.b[G.idx(x, y)] = {t: 'P', c: 0, m: 0}; pos.b[G.idx(7 - x, 7 - y)] = {t: 'P', c: 1, m: 0}; }
  },
  blurb: 'Burmese chess: staggered pawns, a one-step General, and promotion only on the long diagonals.',
  rules: ['Pawns start staggered across the 3rd and 4th ranks. They move one square and capture diagonally.', 'The General moves one square diagonally, the Elephant one square diagonally or straight forward.', 'A pawn on a long diagonal square in the opponent\'s half may promote to a General, but only if you no longer have one.', 'Checkmate wins (this version uses a fixed starting arrangement).']});

/* Shatranj family */
const shatPieces = (extra) => Object.assign({K: Object.assign({}, L.king, {castle: false}), Q: Object.assign({}, L.ferz, {n: 'Firzan', sym: null}), B: Object.assign({}, L.alfil, {n: 'Alfil', sym: null}), N: L.knight, R: L.rook,
  P: {n: 'Pawn', v: 100, pawn: true, a: [A.dirs([[0, 1]], 'leap', {m: 1}), A.dirs([[1, 1], [-1, 1]], 'leap', {c: 1})], promo: {zone: 1, to: ['Q']}, img: 'P'}}, extra || {});
def('shatranj', {name: 'Shatranj', W: 8, H: 8, check: true, stalemate: 'loss', pieces: shatPieces(), start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR',
  result: (G, pos) => {
    const n = [VX.piecesOf(G, pos, 0), VX.piecesOf(G, pos, 1)];
    if (n[0] === 1 && n[1] > 1) return {winner: 1, reason: 'Bare king'};
    if (n[1] === 1 && n[0] > 1) return {winner: 0, reason: 'Bare king'};
    return null;
  },
  blurb: 'Medieval Persian chess: a weak firzan for a queen, jumping alfils for bishops, and stalemate counts as a win.',
  rules: ['The firzan (queen) moves one square diagonally. The alfil (bishop) jumps exactly two squares diagonally.', 'Pawns move one square, never two, and promote only to a firzan.', 'You win by checkmate, by stalemating your opponent, or by capturing all their pieces except the king (a bare king).']});
def('chaturanga', {name: 'Chaturanga', W: 8, H: 8, check: true, pieces: shatPieces({Q: Object.assign({}, L.ferz, {n: 'Mantri', sym: null}), B: Object.assign({}, L.alfil, {n: 'Gaja', sym: null})}),
  start: 'rnbkqbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR',
  blurb: 'The ancient Indian ancestor of chess, with elephants, chariots and a counsellor.',
  rules: ['The mantri (counsellor) moves one square diagonally. The gaja (elephant) jumps two squares diagonally.', 'Rooks (chariots), knights (horses) and the king move as in chess, without castling.', 'Pawns move one square and promote to a mantri. Checkmate wins; stalemate is a draw.']});
def('senterej', {name: 'Senterej', W: 8, H: 8, check: true, pieces: shatPieces({Q: Object.assign({}, L.ferz, {n: 'Fers', sym: null}), B: Object.assign({}, L.alfil, {n: 'Saba', sym: null})}),
  start: 'rnbkqbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR',
  result: (G, pos) => {
    for (let c = 0; c < 2; c++) if (VX.piecesOf(G, pos, c) === 1 && VX.piecesOf(G, pos, 1 - c) > 1) return {winner: 1 - c, reason: 'Bare king'};
    return null;
  },
  blurb: 'Ethiopian chess, a shatranj relative where baring the enemy king wins.',
  rules: ['Pieces move as in shatranj: the fers one square diagonally, the saba two squares diagonally (jumping).', 'Pawns move one square and promote to a fers.', 'Checkmate wins, and so does capturing every piece except the king. (The traditional free opening phase is not used here.)']});

def('courier', {name: 'Courier Chess', W: 12, H: 8, check: true,
  pieces: {K: Object.assign({}, L.king, {castle: false}), Q: Object.assign({}, L.ferz, {n: 'Queen (ferz)', sym: 'F'}), R: L.rook, N: L.knight, B: Object.assign({}, L.alfil, {n: 'Bishop (alfil)'}),
    C: Object.assign({}, L.bishop, {n: 'Courier', sym: 'Co'}), M: Object.assign({}, L.commoner, {n: 'Mann', sym: 'Mn'}), S: Object.assign({}, L.wazir, {n: 'Schleich', sym: 'Sc'}),
    P: {n: 'Pawn', v: 100, pawn: true, a: [A.dirs([[0, 1]], 'leap', {m: 1}), A.dirs([[1, 1], [-1, 1]], 'leap', {c: 1})], promo: {zone: 1, to: ['Q']}, img: 'P'}},
  start: 'rnbcmkqscbnr/pppppppppppp/12/12/12/12/PPPPPPPPPPPP/RNBCMKQSCBNR',
  blurb: 'A 12-file medieval German game where the courier (a modern bishop) first appeared.',
  rules: ['The courier moves like a modern bishop. The bishop is an alfil that jumps two squares diagonally.', 'The queen (ferz) moves one square diagonally, the schleich one square orthogonally, and the mann one square in any direction.', 'Pawns move one square and promote to a queen. Checkmate wins.']});

def('tamerlane', {name: 'Tamerlane Chess', W: 11, H: 10, check: true,
  pieces: {K: Object.assign({}, L.king, {castle: false}), F: Object.assign({}, L.ferz, {n: 'General'}), W: Object.assign({}, L.wazir, {n: 'Vizier'}),
    G: {n: 'Giraffe', v: 600, a: [A.bent(1, 1, d => [[d[0], 0, 0], [0, d[1], 0]], {first: false})], img: 'N', sym: 'Gi'},
    T: {n: 'Picket', v: 350, a: [A.ride(1, 1, {min: 2})], img: 'B', sym: 'Pk'}, N: L.knight, R: L.rook, E: Object.assign({}, L.alfil, {n: 'Elephant'}),
    L: Object.assign({}, L.camel), D: Object.assign({}, L.dabbaba, {n: 'War engine'}),
    P: {n: 'Pawn', v: 100, pawn: true, a: [A.dirs([[0, 1]], 'leap', {m: 1}), A.dirs([[1, 1], [-1, 1]], 'leap', {c: 1})], promo: {zone: 1, to: ['F']}, img: 'P'}},
  start: 'e1l1d1d1l1e/rntgfkwgtnr/ppppppppppp/11/11/11/11/PPPPPPPPPPP/RNTGFKWGTNR/E1L1D1D1L1E',
  blurb: 'Timur\'s great 14th-century game on an 11×10 board with giraffes, camels, war engines and pickets.',
  rules: ['The giraffe moves one square diagonally, then any distance straight outward (at least one square). The picket is a bishop that must move at least two squares.', 'Camels jump 1×3, war engines jump two squares straight, elephants jump two squares diagonally, the general moves one square diagonally and the vizier one square straight.', 'Pawns promote to a general. Checkmate wins. (This version leaves out the citadels and the different pawn types.)']});

def('grandeacedrex', {name: 'Grande Acedrex', W: 12, H: 12, check: true,
  pieces: {K: Object.assign({}, L.king, {castle: false}), G: Object.assign({}, L.gryphon, {n: 'Gryphon'}), C: Object.assign({}, L.bishop, {n: 'Crocodile', sym: 'Cr'}),
    F: Object.assign({}, L.zebra, {n: 'Giraffe', sym: 'Gi'}), U: Object.assign({}, L.unicorn), N: {n: 'Lion', v: 300, a: [A.leap(0, 3), A.leap(1, 3)], img: 'N', sym: 'Li'}, R: L.rook,
    P: {n: 'Pawn', v: 100, pawn: true, a: [A.dirs([[0, 1]], 'leap', {m: 1}), A.dirs([[1, 1], [-1, 1]], 'leap', {c: 1})], img: 'P',
      promo: {zone: 1, to: (G, pos, c, t) => [['R', 'N', 'U', 'F', 'C', 'G', 'G', 'C', 'F', 'U', 'N', 'R'][G.X[t]]]}}},
  start: 'rnufcgkcfunr/12/12/pppppppppppp/12/12/12/12/PPPPPPPPPPPP/12/12/RNUFCGKCFUNR',
  blurb: 'King Alfonso X\'s 1283 game on a 12×12 board, with gryphons, unicorns, lions, giraffes and crocodiles.',
  rules: ['The gryphon steps one square diagonally and may then slide straight outward. The unicorn jumps like a knight and may then slide diagonally outward.', 'The lion leaps three squares straight or 3×1. The giraffe leaps 3×2. The crocodile moves like a bishop.', 'Pawns start on the 4th rank, move one square and promote to the piece that began on their file. Checkmate wins.']});

/* ================= bigger and smaller boards ================= */
def('capablanca', chess({name: 'Capablanca Chess', W: 10, H: 8, start: 'rnabqkbcnr/pppppppppp/10/10/10/10/PPPPPPPPPP/RNABQKBCNR',
  castle: [{k: 5, kt: 8, r: 9, rt: 7}, {k: 5, kt: 2, r: 0, rt: 3}],
  pieces: pcs({A: L.archbishop, C: L.chancellor, P: pawn({to: ['Q', 'C', 'A', 'R', 'B', 'N']})}),
  blurb: 'José Raúl Capablanca\'s 10×8 chess with an archbishop and a chancellor.',
  rules: ['Two new pieces: the archbishop (bishop + knight) and the chancellor (rook + knight).', 'Castling moves the king three squares towards the rook.', 'Pawns may promote to either new piece. Checkmate wins.']}));
def('capablancarandom', chess({name: 'Capablanca Random', W: 10, H: 8, castle: null,
  pieces: pcs({A: L.archbishop, C: L.chancellor, P: pawn({to: ['Q', 'C', 'A', 'R', 'B', 'N']})}),
  start: (G, o) => { const w = VX.shuffleBack(o.rng || Math.random, 'RNBQKBNRAC'.split(''), 10); return VX.parseStart(G, w.toLowerCase() + '/pppppppppp/10/10/10/10/PPPPPPPPPP/' + w); },
  blurb: 'Capablanca chess with a shuffled back rank, like Chess960 for the 10×8 board.',
  rules: ['The back rank is shuffled (bishops on opposite colours, king between the rooks), mirrored for both sides.', 'Archbishops and chancellors as in Capablanca chess. There is no castling in this version. Checkmate wins.']}));
def('janus', chess({name: 'Janus Chess', W: 10, H: 8, castle: null, start: 'rjnbkqbnjr/pppppppppp/10/10/10/10/PPPPPPPPPP/RJNBKQBNJR',
  pieces: pcs({J: Object.assign({}, L.archbishop, {n: 'Janus', sym: 'J'}), P: pawn({to: ['Q', 'J', 'R', 'B', 'N']})}),
  blurb: 'A 10×8 game with two Januses per side, pieces that move like a bishop or a knight.',
  rules: ['Each side has two Januses next to its rooks. A Janus moves like a bishop or jumps like a knight.', 'There is no castling in this version. Checkmate wins.']}));
def('chancellor', chess({name: 'Chancellor Chess', W: 9, H: 9, castle: null, start: 'rnbqkcbnr/ppppppppp/9/9/9/9/9/PPPPPPPPP/RNBQKCBNR',
  pieces: pcs({C: L.chancellor, P: pawn({to: ['Q', 'C', 'R', 'B', 'N']})}),
  blurb: 'Ben Foster\'s 1887 game on a 9×9 board with a chancellor (rook + knight).',
  rules: ['Each side has a chancellor, which moves like a rook or jumps like a knight.', 'There is no castling. Checkmate wins.']}));
def('grand', chess({name: 'Grand Chess', W: 10, H: 10, castle: null, start: 'r8r/1nbqkmcbn1/pppppppppp/10/10/10/10/PPPPPPPPPP/1NBQKMCBN1/R8R',
  pieces: pcs({M: Object.assign({}, L.chancellor, {n: 'Marshal', sym: 'M'}), C: Object.assign({}, L.archbishop, {n: 'Cardinal', sym: 'C'}),
    P: pawn({zone: 3, promoOpts: {opt: true, must: (G, c, t) => G.rel(c, G.X[t], G.Y[t]) === 9},
      to: (G, pos, c) => { const full = {Q: 1, M: 1, C: 1, R: 2, B: 2, N: 2}; return Object.keys(full).filter(t => VX.countType(G, pos, c, t) < full[t]); }})}),
  blurb: 'Christian Freeling\'s 10×10 game with marshals and cardinals and rooks in the corners.',
  rules: ['The marshal moves like a rook or a knight; the cardinal like a bishop or a knight.', 'Pawns may promote on the 8th or 9th rank and must on the 10th, but only to a piece you have already lost.', 'There is no castling. Checkmate wins.']}));
def('omega', chess({name: 'Omega Chess', W: 12, H: 12, castle: null,
  mask: (x, y) => (x >= 1 && x <= 10 && y >= 1 && y <= 10) || ((x === 0 || x === 11) && (y === 0 || y === 11)),
  start: 'w10w/1crnbqkbnrc1/1pppppppppp1/12/12/12/12/12/12/1PPPPPPPPPP1/1CRNBQKBNRC1/W10W',
  pieces: pcs({C: L.champion, W: L.wizard, P: pawn({dbl: 3, zone: (G, c, i) => c === 0 ? G.Y[i] === 10 : G.Y[i] === 1, to: ['Q', 'C', 'W', 'R', 'B', 'N']})}),
  blurb: 'A 10×10 board with four extra corner squares, plus champions and wizards.',
  rules: ['The champion steps one square straight, or jumps two squares straight or diagonally. The wizard steps one square diagonally or jumps like a camel (1×3).', 'Wizards start on the four extra corner squares outside the board.', 'Pawns may move up to three squares on their first move. There is no castling. Checkmate wins.']}));
def('losalamos', chess({name: 'Los Alamos Chess', W: 6, H: 6, castle: null, start: 'rnqknr/pppppp/6/6/PPPPPP/RNQKNR',
  pieces: pcs({P: pawn({dbl: false, to: ['Q', 'R', 'N']})}),
  blurb: 'The 6×6 chess played by the MANIAC I computer in 1956: no bishops.',
  rules: ['A 6×6 board with no bishops.', 'Pawns move one square and promote to a queen, rook or knight. No castling, no en passant. Checkmate wins.']}));
def('minichess', chess({name: 'Minichess', W: 5, H: 5, castle: null, start: 'rnbqk/ppppp/5/PPPPP/RNBQK',
  pieces: pcs({P: pawn({dbl: false})}),
  blurb: 'Martin Gardner\'s 5×5 minichess with a full set of piece types.',
  rules: ['A 5×5 board with one of each piece. Pawns move one square and promote on the last rank.', 'No castling and no double steps. Checkmate wins.']}));
def('baby', chess({name: 'Baby Chess', W: 5, H: 5, castle: null, start: 'kqbnr/ppppp/5/PPPPP/RNBQK',
  pieces: pcs({P: pawn({dbl: false})}),
  blurb: 'A 5×5 game where the two armies face each other diagonally across the board.',
  rules: ['Each side has king, queen, bishop, knight, rook and five pawns, with Black\'s set reversed.', 'Pawns move one square and promote on the last rank. No castling. Checkmate wins.']}));
def('microchess', chess({name: 'Microchess', W: 4, H: 5, castle: null, start: 'knbr/p3/4/3P/RBNK',
  pieces: pcs({P: pawn({dbl: false})}),
  blurb: 'Peter Glimne\'s tiny 4×5 chess with one of each piece except the queen.',
  rules: ['Each side has king, rook, bishop, knight and one pawn on a 4×5 board.', 'Pawns move one square and promote on the last rank. No castling. Checkmate wins.']}));
def('double', chess({name: 'Double Chess', W: 16, H: 12, castle: null,
  start: 'rnbqkbnrrnbqkbnr/pppppppppppppppp/16/16/16/16/16/16/16/16/PPPPPPPPPPPPPPPP/RNBQKBNRRNBQKBNR',
  pieces: pcs({P: pawn({dbl: 3})}),
  blurb: 'Two complete armies each on a 16×12 board. Checkmate either enemy king to win.',
  rules: ['Each player has two full sets, including two kings.', 'You may not leave either king in check. Checkmating one king wins.', 'Pawns may move up to three squares at first. No castling.']}));

def('legan', {name: 'Legan Chess', W: 8, H: 8, check: true,
  orient: (c, d) => c === 0 ? d : [-d[0], -d[1], -(d[2] || 0)], rel: (c, x, y) => c === 0 ? Math.max(y, 7 - x) : Math.max(7 - y, x),
  pieces: {K: Object.assign({}, L.king, {castle: false}), Q: L.queen, R: L.rook, B: L.bishop, N: L.knight,
    P: {n: 'Pawn', v: 100, pawn: true, img: 'P', a: [A.dirs([[-1, 1]], 'leap', {m: 1}), A.dirs([[0, 1], [-1, 0]], 'leap', {c: 1})],
      promo: {zone: (G, c, i) => c === 0 ? (G.Y[i] === 7 && G.X[i] <= 3) || (G.X[i] === 0 && G.Y[i] >= 4) : (G.Y[i] === 0 && G.X[i] >= 4) || (G.X[i] === 7 && G.Y[i] <= 3), to: ['Q', 'R', 'B', 'N']}}},
  start: 'knbrp3/bqpp4/npp5/rp5P/p5PR/5PPN/4PPQB/3PRBNK',
  blurb: 'An 1913 game where the armies face each other across the diagonal and pawns march diagonally.',
  rules: ['White starts in the bottom-right corner, Black in the top-left.', 'Pawns move one square diagonally towards the enemy corner and capture one square straight up or straight sideways (towards the enemy).', 'Pawns promote on the edges of the enemy corner. Other pieces move normally. Checkmate wins.']});

def('infinite', chess({name: 'Infinite Chess', W: 24, H: 24, castle: null, ui: {scroll: true},
  start: (G) => { const b = new Array(G.N).fill(null), back = 'RNBQKBNR'; for (let x = 0; x < 8; x++) { b[G.idx(8 + x, 8)] = {t: back[x], c: 0, m: 0}; b[G.idx(8 + x, 9)] = {t: 'P', c: 0, m: 0}; b[G.idx(8 + x, 15)] = {t: back[x], c: 1, m: 0}; b[G.idx(8 + x, 14)] = {t: 'P', c: 1, m: 0}; } return b; },
  pieces: pcs({P: pawn({zone: (G, c, i) => c === 0 ? G.Y[i] >= 15 : G.Y[i] <= 8})}),
  blurb: 'Chess on a board with no edges in sight: a 24×24 field that stands in for the infinite plane.',
  rules: ['The normal armies start in the middle of a huge 24×24 board, so pieces can run around the sides.', 'Pawns promote when they reach the rank where the enemy\'s pieces started.', 'There is no castling. Checkmate wins (it is much harder here!).']}));

/* Hexagonal (Glinski): axial coordinates q,r stored as x = q+5, y = r+5 */
const HO = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const HD = [[1, 1], [2, -1], [1, -2], [-1, -1], [-2, 1], [-1, 2]];
const HN = []; for (let i = 0; i < 6; i++) { const a = HO[i], b1 = HO[(i + 1) % 6], b2 = HO[(i + 5) % 6]; HN.push([2 * a[0] + b1[0], 2 * a[1] + b1[1]]); HN.push([2 * a[0] + b2[0], 2 * a[1] + b2[1]]); }
const hexMask = (x, y) => { const q = x - 5, r = y - 5; return Math.abs(q) <= 5 && Math.abs(r) <= 5 && Math.abs(q + r) <= 5; };
def('hexagonal', {name: "Hexagonal Chess (Gliński's)", W: 11, H: 11, check: true, mask: hexMask, ui: {hex: true}, stalemate: 'draw',
  orient: (c, d) => c === 0 ? d : [d[0], -d[1] - d[0], 0],
  rel: (c, x, y) => { const q = x - 5, r = y - 5; const yy = c === 0 ? r + q / 2 : -(r + q / 2); return Math.round(yy + 5); },
  pieces: {K: Object.assign({}, L.king, {castle: false, a: [A.dirs(HO), A.dirs(HD)]}), Q: Object.assign({}, L.queen, {a: [A.dirs(HO, 'ride'), A.dirs(HD, 'ride')]}),
    R: Object.assign({}, L.rook, {a: [A.dirs(HO, 'ride')]}), B: Object.assign({}, L.bishop, {a: [A.dirs(HD, 'ride')]}), N: Object.assign({}, L.knight, {a: [A.dirs(HN)]}),
    P: {n: 'Pawn', v: 100, pawn: true, ep: true, img: 'P', a: [A.dirs([[0, 1]], 'leap', {m: 1}), A.dirs([[0, 1]], 'ride', {m: 1, min: 2, max: 2, init: 1, when: (G, pos, s, p, c) => !p.m}), A.dirs([[-1, 1], [1, 0]], 'leap', {c: 1})],
      promo: {zone: (G, c, i) => { const q = G.X[i] - 5, r = G.Y[i] - 5; return c === 0 ? (r === 5 || q + r === 5) : (r === -5 || q + r === -5); }, to: ['Q', 'R', 'B', 'N']}}},
  start: (G) => {
    const b = new Array(G.N).fill(null), files = 'abcdefghikl';
    const at = (f, rank) => { const q = files.indexOf(f) - 5, rmin = Math.max(-5, -5 - q); return [q, rmin + rank - 1]; };
    const put = (f, rank, t) => { const [q, r] = at(f, rank); b[G.idx(q + 5, r + 5)] = {t, c: 0, m: 0}; b[G.idx(q + 5, -r - q + 5)] = {t, c: 1, m: 0}; };
    put('g', 1, 'K'); put('e', 1, 'Q'); put('c', 1, 'R'); put('i', 1, 'R'); put('d', 1, 'N'); put('h', 1, 'N'); put('f', 1, 'B'); put('f', 2, 'B'); put('f', 3, 'B');
    [['b', 1], ['c', 2], ['d', 3], ['e', 4], ['f', 5], ['g', 4], ['h', 3], ['i', 2], ['k', 1]].forEach(([f, r]) => put(f, r, 'P'));
    return b;
  },
  blurb: 'Władysław Gliński\'s chess on a board of 91 hexagons, once played by half a million people.',
  rules: ['The board is made of hexagons in three colours. Each side has three bishops, one for each colour.', 'Rooks move in the 6 directions through hexagon edges, bishops in the 6 directions through corners, queens both. Knights jump to the 12 nearest cells not reachable by a queen.', 'Pawns move one cell straight forward (two from their start) and capture at 60° forward. They promote on the far edge.', 'Checkmate wins. Stalemate is a draw here.']});

/* Three-dimensional: Raumschach 5x5x5 */
def('raumschach', {name: 'Three-Dimensional Chess (Raumschach)', W: 5, H: 5, D: 5, check: true, ui: {layers: true},
  pieces: {K: {n: 'King', v: 0, royal: true, cw: 0, a: [A.leap3(1, 0, 0), A.leap3(1, 1, 0), A.leap3(1, 1, 1)], img: 'K'},
    Q: {n: 'Queen', v: 1000, a: [A.ride3(1, 0, 0), A.ride3(1, 1, 0), A.ride3(1, 1, 1)], img: 'Q'}, R: {n: 'Rook', v: 500, a: [A.ride3(1, 0, 0)], img: 'R'},
    B: {n: 'Bishop', v: 400, a: [A.ride3(1, 1, 0)], img: 'B'}, U: {n: 'Unicorn', v: 250, a: [A.ride3(1, 1, 1)], img: 'B', sym: 'U'}, N: {n: 'Knight', v: 400, a: [A.leap3(1, 2, 0)], img: 'N'},
    P: {n: 'Pawn', v: 100, pawn: true, img: 'P', a: [A.dirs([[0, 1, 0], [0, 0, 1]], 'leap', {m: 1}), A.dirs([[1, 1, 0], [-1, 1, 0], [0, 1, 1]], 'leap', {c: 1})],
      promo: {zone: (G, c, i) => c === 0 ? G.Y[i] === 4 && G.Z[i] === 4 : G.Y[i] === 0 && G.Z[i] === 0, to: ['Q', 'R', 'B', 'U', 'N']}}},
  start: '5/5/5/PPPPP/RNKNR|5/5/5/PPPPP/BUQBU|5/5/5/5/5|buqbu/ppppp/5/5/5|rnknr/ppppp/5/5/5',
  rel: (c, x, y, z) => c === 0 ? y : 4 - y,
  blurb: 'Ferdinand Maack\'s 1907 chess in a 5×5×5 cube: five boards stacked on top of each other.',
  rules: ['The five boards (A at the bottom to E at the top) form a cube. White starts on A and B, Black on D and E.', 'Rooks move through faces, bishops through edges, unicorns through corners (all three coordinates change), queens and kings any of these. Knights jump 2 and 1 in any two directions.', 'Pawns move one step forward or up (Black: back or down) and capture diagonally forward or forward-up. They promote on the far rank of the top board.', 'Checkmate wins.']});

/* Dragonchess (simplified): three 12x8 boards. z = 0 underworld, 1 ground, 2 sky */
const up = [0, 0, 1], dn = [0, 0, -1];
function dragonGen(kind) {
  return (G, pos, s, p, c, out, opts) => {
    const b = pos.b, z = G.Z[s];
    const add = (t, mode) => {
      if (t < 0) return; const q = b[t];
      if (opts.att) { if (mode !== 'm') out.push({f: s, t}); return; }
      if (!q) { if (mode !== 'c' && !opts.caps) out.push({f: s, t, p: p.t, cap: null}); }
      else if (q.c !== c && mode !== 'm') out.push({f: s, t, p: p.t, cap: q});
    };
    const fw = G.orient(c, [0, 1, 0])[1];
    if (kind === 'sylph') {
      if (z === 2) { add(VX.step(G, s, [1, fw, 0]), 'm'); add(VX.step(G, s, [-1, fw, 0]), 'm'); add(VX.step(G, s, [0, fw, 0]), 'c'); add(VX.step(G, s, dn), 'c'); }
      if (z === 1) { add(VX.step(G, s, up), 'm'); }
    } else if (kind === 'griffon') {
      if (z === 2) { for (const d of VX.syms2(2, 3)) add(VX.step(G, s, d)); for (const d of [[1, 1, -1], [1, -1, -1], [-1, 1, -1], [-1, -1, -1]]) add(VX.step(G, s, d)); }
      if (z === 1) { for (const d of [[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0], [1, 1, 1], [1, -1, 1], [-1, 1, 1], [-1, -1, 1]]) add(VX.step(G, s, d)); }
    } else if (kind === 'dragon') {
      if (z === 2) {
        for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) add(VX.step(G, s, d));
        for (const d of [[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0]]) { let t = s; for (;;) { t = VX.step(G, t, d); if (t < 0) break; add(t); if (b[t]) break; } }
        const below = VX.step(G, s, dn); if (below >= 0) { add(below, 'c'); for (const d of [[1, 0, -1], [-1, 0, -1], [0, 1, -1], [0, -1, -1]]) add(VX.step(G, s, d), 'c'); }
      }
    } else if (kind === 'warrior') {
      if (z === 1) { add(VX.step(G, s, [0, fw, 0]), 'm'); add(VX.step(G, s, [1, fw, 0]), 'c'); add(VX.step(G, s, [-1, fw, 0]), 'c'); }
    } else if (kind === 'oliphant') {
      if (z === 1) for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) { let t = s; for (;;) { t = VX.step(G, t, d); if (t < 0) break; add(t); if (b[t]) break; } }
    } else if (kind === 'unicorn') {
      if (z === 1) for (const d of VX.syms2(1, 2)) add(VX.step(G, s, d));
    } else if (kind === 'hero') {
      if (z === 1) { for (const d of VX.syms2(1, 1).concat(VX.syms2(2, 2))) add(VX.step(G, s, d)); for (const d of [[1, 1, 1], [1, -1, 1], [-1, 1, 1], [-1, -1, 1], [1, 1, -1], [1, -1, -1], [-1, 1, -1], [-1, -1, -1]]) add(VX.step(G, s, d)); }
      else for (const d of [[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0], [1, 1, z === 2 ? -1 : 1], [1, -1, z === 2 ? -1 : 1], [-1, 1, z === 2 ? -1 : 1], [-1, -1, z === 2 ? -1 : 1]]) add(VX.step(G, s, d));
    } else if (kind === 'thief') {
      if (z === 1) for (const d of [[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0]]) { let t = s; for (;;) { t = VX.step(G, t, d); if (t < 0) break; add(t); if (b[t]) break; } }
    } else if (kind === 'cleric') {
      for (const d of VX.syms2(1, 0).concat(VX.syms2(1, 1))) add(VX.step(G, s, d)); add(VX.step(G, s, up)); add(VX.step(G, s, dn));
    } else if (kind === 'mage') {
      if (z === 1) { for (const d of VX.syms2(1, 0).concat(VX.syms2(1, 1))) { let t = s; for (;;) { t = VX.step(G, t, d); if (t < 0) break; add(t); if (b[t]) break; } } for (const d of [up, dn, [0, 0, 2], [0, 0, -2]]) add(VX.step(G, s, d)); }
      else { for (const d of VX.syms2(1, 0)) add(VX.step(G, s, d)); add(VX.step(G, s, z === 2 ? dn : up)); }
    } else if (kind === 'king') {
      if (z === 1) { for (const d of VX.syms2(1, 0).concat(VX.syms2(1, 1))) add(VX.step(G, s, d)); }
      else add(VX.step(G, s, z === 2 ? dn : up));
      if (z === 1) { add(VX.step(G, s, up)); add(VX.step(G, s, dn)); }
    } else if (kind === 'paladin') {
      if (z === 1) { for (const d of VX.syms2(1, 0).concat(VX.syms2(1, 1), VX.syms2(1, 2))) add(VX.step(G, s, d)); }
      for (const d of [[2, 0, 1], [-2, 0, 1], [0, 2, 1], [0, -2, 1], [1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [2, 0, -1], [-2, 0, -1], [0, 2, -1], [0, -2, -1], [1, 0, -2], [-1, 0, -2], [0, 1, -2], [0, -1, -2]]) add(VX.step(G, s, d));
    } else if (kind === 'dwarf') {
      if (z === 0) { add(VX.step(G, s, [0, fw, 0]), 'm'); add(VX.step(G, s, [1, 0, 0]), 'm'); add(VX.step(G, s, [-1, 0, 0]), 'm'); add(VX.step(G, s, [1, fw, 0]), 'c'); add(VX.step(G, s, [-1, fw, 0]), 'c'); add(VX.step(G, s, up), 'c'); }
      else { add(VX.step(G, s, [0, fw, 0]), 'm'); add(VX.step(G, s, [1, 0, 0]), 'm'); add(VX.step(G, s, [-1, 0, 0]), 'm'); add(VX.step(G, s, [1, fw, 0]), 'c'); add(VX.step(G, s, [-1, fw, 0]), 'c'); add(VX.step(G, s, dn), 'm'); }
    } else if (kind === 'basilisk') {
      if (z === 0) { add(VX.step(G, s, [0, fw, 0])); add(VX.step(G, s, [1, fw, 0])); add(VX.step(G, s, [-1, fw, 0])); add(VX.step(G, s, [0, -fw, 0]), 'm'); }
    } else if (kind === 'elemental') {
      if (z === 0) { for (const d of VX.syms2(1, 0)) { add(VX.step(G, s, d)); const m = VX.step(G, s, d); if (m >= 0 && !b[m]) add(VX.step(G, m, d)); } for (const d of VX.syms2(1, 1)) add(VX.step(G, s, d), 'm'); for (const d of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]]) add(VX.step(G, s, d), 'c'); }
      else { for (const d of [[1, 0, -1], [-1, 0, -1], [0, 1, -1], [0, -1, -1]]) add(VX.step(G, s, d), 'm'); }
    }
  };
}
const dp = (n, v, kind, img, sym, royal) => ({n, v, a: [], gen: dragonGen(kind), img, sym, royal: !!royal, cw: royal ? 0 : 2});
def('dragon', {name: 'Dragonchess', W: 12, H: 8, D: 3, check: true, insufficient: false, ui: {layers: true, layerNames: ['Underworld', 'Ground', 'Sky']},
  pieces: {S: dp('Sylph', 100, 'sylph', 'P', 'Sy'), G: dp('Griffon', 500, 'griffon', 'N', 'Gf'), R: dp('Dragon', 900, 'dragon', 'Q', 'Dr'),
    W: Object.assign(dp('Warrior', 100, 'warrior', 'P', null), {pawn: true, promo: {zone: 1, to: ['H']}}), O: dp('Oliphant', 500, 'oliphant', 'R', null), U: dp('Unicorn', 300, 'unicorn', 'N', null),
    H: dp('Hero', 450, 'hero', 'B', 'He'), T: dp('Thief', 350, 'thief', 'B', null), C: dp('Cleric', 300, 'cleric', 'K', 'Cl'), M: dp('Mage', 1000, 'mage', 'Q', null),
    K: dp('King', 0, 'king', 'K', null, true), P: dp('Paladin', 600, 'paladin', 'N', 'Pa'),
    D: Object.assign(dp('Dwarf', 150, 'dwarf', 'P', 'Dw'), {pawn: true}), B: dp('Basilisk', 300, 'basilisk', 'B', 'Bs'), E: dp('Elemental', 400, 'elemental', 'R', 'El')},
  start: [
    '2b3b3b2/1e9e/dddddddddddd/12/12/DDDDDDDDDDDD/1E9E/2B3B3B2',
    'outhmkpcthuo/wwwwwwwwwwww/12/12/12/12/WWWWWWWWWWWW/OUTHMKPCTHUO'.replace('outhmkpcthuo', 'outhckmphtuo').replace('OUTHMKPCTHUO', 'OUTHCKMPHTUO'),
    '2g3r3g2/s1s1s1s1s1s1/12/12/12/12/S1S1S1S1S1S1/2G3R3G2'
  ].join('|'),
  blurb: 'Gary Gygax\'s 1985 game on three 12×8 boards (sky, ground and underworld) with dragons, griffons, mages and basilisks.',
  rules: ['Three boards are stacked: the sky (top), the ground (middle) and the underworld (bottom). Many pieces can fly or tunnel between boards.', 'Sky: sylphs, griffons and the dragon, which can breathe down to capture on the ground. Ground: warriors (pawns), oliphants (rooks), unicorns (knights), heroes, thieves (bishops), clerics, the mage, the king and the paladin. Underworld: dwarves, basilisks and elementals.', 'Click a piece to see exactly where it can go, including other boards.', 'Checkmate the king to win. (Movement is simplified from the original rules; basilisks do not freeze.)']});

/* ================= special turn structures ================= */
def('alice', chess({name: 'Alice Chess', D: 2, ui: {layers: true, layerNames: ['Board A', 'Board B (through the looking glass)']},
  start: VX.STD + '|8/8/8/8/8/8/8/8', pieces: pcs({P: pawn({})}),
  pseudoFilter: (G, pos, ms) => ms.filter(m => {
    if (m.f < 0 || m.phase || m.special) return true;
    const other = t => G.idx(G.X[t], G.Y[t], 1 - G.Z[t]);
    if (pos.b[other(m.t)]) return false;
    if (m.castle && pos.b[other(m.castle.rt)]) return false;
    return true;
  }),
  after: (G, np, m) => {
    if (m.f < 0) return;
    const mv = (a) => { const p = np.b[a]; if (!p) return; const o = G.idx(G.X[a], G.Y[a], 1 - G.Z[a]); np.b[o] = p; np.b[a] = null; };
    mv(m.t); if (m.castle) mv(m.castle.rt);
    np.ep = null;
  },
  blurb: 'Two boards: every piece that moves passes through the looking glass onto the other board.',
  rules: ['All pieces start on board A. A move must be legal on the board the piece stands on.', 'After moving, the piece transfers to the same square on the other board, which must be empty.', 'A king is only in check from pieces on its own board (and only if the capturing piece could then transfer). Checkmate wins.']}));

def('parallel', chess({name: 'Parallel Chess', D: 2, house: true, castle: null, ui: {layers: true, layerNames: ['Board 1', 'Board 2']},
  start: VX.STD + '|' + VX.STD, movesPerTurn: () => 2,
  lostIf: (G, np, c) => VX.royalSquares(G, np, c).length < 2,
  pseudoFilter: (G, pos, ms) => pos.sub === 1 && pos.last && pos.last.f >= 0 ? ms.filter(m => m.special || G.Z[m.f] !== G.Z[pos.last.f]) : ms,
  extraGen: (G, pos, c, out, opts) => { if (pos.sub === 1 && !opts.caps) out.push({f: -1, t: -1, p: '-', special: 'pass', cap: null}); },
  makeSpecial: () => {},
  legalFilter: (G, pos, ms) => { const real = ms.filter(m => !m.special); return pos.sub === 1 && real.length ? real : ms; },
  blurb: 'Two games at once. Every turn you move once on each board, and a checkmate on either board wins.',
  rules: ['Both boards start in the normal position. Each turn you make one move on board 1 and one on board 2, in either order.', 'Neither of your kings may be left in check. If you have no legal move on the second board, that half of your turn is skipped.', 'Checkmate on either board wins.']}));

def('duck', chess({name: 'Duck Chess', check: false, stalemate: 'win', insufficient: false,
  pieces: pcs({D: {n: 'Duck', v: 0, immune: true, img: 'duck', a: []}}),
  after: (G, np, m) => { if (!np.lost.some(Boolean)) np.phase = {k: 'duck'}; },
  phaseGen: (G, pos, opts) => {
    const out = []; let cur = -1;
    for (let i = 0; i < G.N; i++) if (pos.b[i] && pos.b[i].t === 'D') cur = i;
    const empt = []; for (let i = 0; i < G.N; i++) if (!pos.b[i] && i !== cur) empt.push(i);
    let list = empt;
    if (opts.inner) {
      const ks = [];
      for (let i = 0; i < G.N; i++) { const p = pos.b[i]; if (p && p.t === 'K') ks.push(i); }
      list = empt.filter(i => ks.some(k => Math.abs(G.X[i] - G.X[k]) <= 1 && Math.abs(G.Y[i] - G.Y[k]) <= 1));
      for (let k = 0; k < 4 && empt.length; k++) list.push(empt[(pos.ply * 7 + k * 13) % empt.length]);
    }
    for (const t of list) out.push({f: cur, t, p: 'D', phase: true, cap: null});
    return out;
  },
  phaseMake: (G, np, m) => { if (m.f >= 0) np.b[m.f] = null; np.b[m.t] = {t: 'D', c: -1, m: 1}; np.phase = null; },
  blurb: 'After every move you must also move the duck, a blocker that no one can capture. There is no check: take the king to win.',
  rules: ['Each turn has two parts: make a normal move, then move the duck to any other empty square.', 'The duck blocks everyone and can never be captured or jumped onto. Knights can jump over it.', 'There is no check or checkmate: you win by capturing the king. If you have no legal move, you win.']}));

def('dice', chess({name: 'Dice Chess', check: false, insufficient: false, ui: {dice: true},
  pseudoFilter: (G, pos, ms) => pos.x.die && !pos.phase ? ms.filter(m => m.p === pos.x.die) : ms,
  after: (G, np) => { np.x.die = null; },
  blurb: 'Roll the die to find out which piece you must move. There is no check: capture the king to win.',
  rules: ['Each turn a die is rolled: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king.', 'You must move a piece of the rolled type. If none can move, your turn is skipped.', 'There is no check. You win by capturing the enemy king.']}));

def('fog', chess({name: 'Fog of War', check: false, insufficient: false, ui: {fog: true},
  hideForAI: (pos, G, me) => { const vis = VX.visible(G, pos, me), p = VX.clone(pos); for (let i = 0; i < G.N; i++) if (p.b[i] && p.b[i].c !== me && !vis.has(i)) p.b[i] = null; return p; },
  blurb: 'You can only see the squares your pieces could move to. There is no check: capture the king to win.',
  rules: ['You only see your own pieces and the squares they can move to. Everything else is fog. The computer plays with the same blindfold.', 'There is no check, so you can (accidentally) move into danger. You win by capturing the king.', 'Pawns, castling and promotion work as normal.']}));
VX.visible = function (G, pos, c) {
  const vis = new Set();
  for (let i = 0; i < G.N; i++) { const p = pos.b[i]; if (p && p.c === c) { vis.add(i); if (p.t === 'P') { const f = VX.step(G, i, G.orient(c, [0, 1, 0])); if (f >= 0) vis.add(f); } } }
  for (const m of VX.genMoves(G, pos, {color: c})) vis.add(m.t);
  return vis;
};

def('avalanche', chess({name: 'Avalanche Chess',
  after: (G, np, m) => { if (np.lost.some(Boolean)) return; if (pushes(G, np, 1 - np.turn).length) np.phase = {k: 'push'}; },
  phaseGen: (G, pos) => pushes(G, pos, 1 - pos.turn).map(([f, t]) => ({f, t, p: 'P', phase: true, cap: null, push: true})),
  phaseMake: (G, np, m) => { const p = np.b[m.f]; np.b[m.f] = null; np.b[m.t] = Object.assign({}, p, {m: 1}); np.phase = null; },
  blurb: 'After every move you must also push one of your opponent\'s pawns one square forward.',
  rules: ['Each turn: make a normal move, then push one enemy pawn one square towards your side (onto an empty square, never onto its last rank).', 'If no enemy pawn can be pushed, skip that part.', 'You may not push a pawn if it would leave your own king in check. Checkmate wins.']}));
function pushes(G, pos, oc) {
  const out = [];
  for (let i = 0; i < G.N; i++) { const p = pos.b[i]; if (!p || p.c !== oc || p.t !== 'P') continue; const t = VX.step(G, i, G.orient(oc, [0, 1, 0])); if (t >= 0 && !pos.b[t] && G.rel(oc, G.X[t], G.Y[t]) < 7) out.push([i, t]); }
  return out;
}

def('replacement', chess({name: 'Replacement Chess',
  onCapture: (G, np, m, q) => { if (q.t !== 'K') np.phase = {k: 'place', piece: {t: q.t, c: q.c, m: 1}}; },
  phaseGen: (G, pos, opts) => {
    const out = [], pc = pos.phase.piece;
    const empt = []; for (let i = 0; i < G.N; i++) if (!pos.b[i] && !(pc.t === 'P' && (G.Y[i] === 0 || G.Y[i] === 7))) empt.push(i);
    let list = empt;
    if (opts.inner) list = empt.filter(i => G.rel(pc.c, G.X[i], G.Y[i]) <= 1).slice(0, 4).concat(empt.slice(0, 2));
    for (const t of list) out.push({f: -1, t, p: pc.t, phase: true, cap: null, place: pc});
    return out;
  },
  phaseMake: (G, np, m) => { np.b[m.t] = Object.assign({}, m.place); np.phase = null; },
  blurb: 'When you capture a piece, you put it back on the board wherever you like.',
  rules: ['After capturing, you must place the captured enemy piece on any empty square of your choice (pawns not on the first or last rank).', 'You may not place it so that it checks your own king.', 'Checkmate wins.']}));

def('hostage', chess({name: 'Hostage Chess', pockets: true, noPocketCapture: true,
  init: (G, pos) => { pos.x.pr = [{}, {}]; },
  onCapture: (G, np, m, q) => { const c = np.turn; np.x.pr = [Object.assign({}, np.x.pr[0]), Object.assign({}, np.x.pr[1])]; const t = q.pr ? 'P' : q.t; np.x.pr[c][t] = (np.x.pr[c][t] || 0) + 1; },
  dropOk: (G, pos, t, i, c) => t !== 'P' || (G.Y[i] !== 0 && G.Y[i] !== 7),
  extraGen: (G, pos, c, out, opts) => {
    if (opts.caps) return;
    const mine = pos.x.pr[c], theirs = pos.x.pr[1 - c], V = {P: 1, N: 3, B: 3, R: 5, Q: 9};
    for (const give in mine) for (const take in theirs) {
      if (!(mine[give] > 0) || !(theirs[take] > 0) || V[take] > V[give]) continue;
      let n = 0;
      for (let i = 0; i < G.N; i++) {
        if (pos.b[i] || (take === 'P' && (G.Y[i] === 0 || G.Y[i] === 7))) continue;
        if (opts.inner && (n++ > 3)) break;
        out.push({f: -1, t: i, p: take, drop: null, special: 'hostage', give, take, cap: null});
      }
    }
  },
  makeSpecial: (G, np, m, pos) => {
    const c = pos.turn; np.x.pr = [Object.assign({}, np.x.pr[0]), Object.assign({}, np.x.pr[1])];
    np.x.pr[c][m.give]--; if (!np.x.pr[c][m.give]) delete np.x.pr[c][m.give];
    np.x.pr[1 - c][m.take]--; if (!np.x.pr[1 - c][m.take]) delete np.x.pr[1 - c][m.take];
    np.pk[1 - c] = Object.assign({}, np.pk[1 - c]); np.pk[1 - c][m.give] = (np.pk[1 - c][m.give] || 0) + 1;
    np.b[m.t] = {t: m.take, c, m: 1}; np.ep = null; np.half++;
  },
  eval: (G, pos, me) => { const V = {P: 80, N: 250, B: 260, R: 400, Q: 700}; let s = 0; for (let c = 0; c < 2; c++) for (const t in pos.x.pr[c]) s += (c === me ? 1 : -1) * V[t] * pos.x.pr[c][t] * 0.5; return s; },
  blurb: 'Captured pieces become hostages that can be traded back and dropped into play.',
  rules: ['A piece you capture goes into your prison as a hostage.', 'As a move, you may exchange: release one of your hostages to your opponent (it goes into their hand) and rescue one of your own captured pieces of equal or lower value, dropping it straight onto any empty square.', 'Pieces in your hand (released to you by your opponent) can be dropped on any empty square as a move. Checkmate wins.']}));

/* ================= more than two players ================= */
const MASK14 = (x, y) => !((x < 3 || x > 10) && (y < 3 || y > 10));
const rot4 = [d => d, d => [d[1], -d[0], 0], d => [-d[0], -d[1], 0], d => [-d[1], d[0], 0]];
const rel4 = (c, x, y) => [y, x, 13 - y, 13 - x][c];
function fourStart(G, colors) {
  const b = new Array(G.N).fill(null), back = 'RNBQKBNR';
  for (const c of colors) for (let i = 0; i < 8; i++) for (const [ry, t] of [[0, back[i]], [1, 'P']]) {
    let vx = 3 + i - 6.5, vy = ry - 6.5;
    const v = rot4[c]([vx, vy]);
    b[G.idx(Math.round(v[0] + 6.5), Math.round(v[1] + 6.5))] = {t: c === 2 && t === 'K' ? 'K' : t, c, m: 0};
  }
  return b;
}
def('fourplayer', {name: 'Four-Player Chess (Teams)', W: 14, H: 14, colors: 4, check: true, mask: MASK14, stalemate: 'pass', insufficient: false,
  orient: (c, d) => rot4[c](d), rel: rel4, team: c => c % 2,
  pieces: pcs({P: pawn({zone: (G, c, i) => rel4(c, G.X[i], G.Y[i]) >= 7, to: ['Q']})}),
  start: G => fourStart(G, [0, 1, 2, 3]),
  colorNames: ['Red', 'Blue', 'Yellow', 'Green'], colorHex: ['#D7463C', '#3C7CD7', '#E6C03A', '#3DAE5C'],
  blurb: 'Four armies on a cross-shaped board, playing as two teams: Red and Yellow against Blue and Green.',
  rules: ['You play Red. Yellow (opposite you) is your partner; Blue and Green are the computer\'s team. Turns go Red, Blue, Yellow, Green.', 'Pieces move as in chess. Pawns move towards the opposite side and promote to a queen on the 8th rank (the middle of the board).', 'Checkmate either enemy king and your team wins. A player with no legal moves who is not in check skips the turn. There is no castling.']});
def('threeplayer', {name: 'Three-Player Chess', W: 14, H: 14, colors: 3, check: false, mask: MASK14, ffa: true, insufficient: false,
  orient: (c, d) => rot4[c](d), rel: rel4,
  pieces: pcs({P: pawn({zone: (G, c, i) => rel4(c, G.X[i], G.Y[i]) >= 7, to: ['Q']})}),
  start: G => fourStart(G, [0, 1, 2]),
  colorNames: ['Red', 'Blue', 'Yellow'], colorHex: ['#D7463C', '#3C7CD7', '#E6C03A'],
  blurb: 'Three armies, every player for themselves, on a cross-shaped board.',
  rules: ['You play Red against two computer players, Blue and Yellow. Turns go Red, Blue, Yellow.', 'There is no check: kings are captured. When a king is taken, that army leaves the board.', 'The last king standing wins. Pawns promote to a queen on the 8th rank (the middle of the board).']});

def('bughouse', chess({name: 'Bughouse', pockets: true, noPocketCapture: true, ui: {bughouse: true},
  dropOk: (G, pos, t, i, c) => t !== 'P' || (G.rel(c, G.X[i], G.Y[i]) > 0 && G.rel(c, G.X[i], G.Y[i]) < 7),
  blurb: 'Two boards, two teams. Pieces you capture are passed to your partner, who can drop them on their board.',
  rules: ['You play White on the left board. Your computer partner plays Black on the right board; both opponents are computers too.', 'Every piece you capture goes to your partner\'s hand, and everything your partner captures comes to yours.', 'Instead of moving, you may drop a piece from your hand on any empty square (pawns not on the first or last rank).', 'The first checkmate on either board decides the match for both teams.']}));

def('kungfu', chess({name: 'Kung-Fu Chess', check: false, castle: VX.CASTLE8, insufficient: false, ui: {realtime: true},
  blurb: 'Real-time chess with no turns. Move any piece whenever it is ready; each piece needs a short rest after moving.',
  rules: ['There are no turns: both sides move at the same time.', 'After a piece moves it rests for two seconds (the shaded ring) before it can move again.', 'There is no check. Capture the enemy king to win.']}));

/* Sovereign chess, simplified: neutral armies controlled by occupying their coloured squares */
const SOV = {2: [[4, 4], [7, 7]], 3: [[7, 4], [4, 7]], 4: [[5, 5], [6, 6]], 5: [[6, 5], [5, 6]]};
function sovCtrl(G, pos, k) {
  let who = -1;
  for (const [x, y] of SOV[k]) { const p = pos.b[y * 12 + x]; if (p && (p.c === 0 || p.c === 1)) { if (who === -1) who = p.c; else if (who !== p.c) return -1; } }
  return who;
}
def('sovereign', chess({name: 'Sovereign Chess', house: true, W: 12, H: 12, colors: 6, players: 2, castle: null, insufficient: false,
  team: (c, pos) => { if (c < 2) return c; if (!pos) return 10 + c; const w = sovCtrl(null, pos, c); return w >= 0 ? w : 10 + c; },
  controls: (G, pos, p, c) => p.c >= 2 && sovCtrl(G, pos, p.c) === c,
  inactive: (G, pos, oc) => oc >= 2 && sovCtrl(G, pos, oc) < 0,
  marks: Object.entries(SOV).flatMap(([k, sq]) => sq.map(([x, y]) => [x, y, 'sov' + k])),
  colorHex: ['#F4F1EA', '#20242B', '#C9473F', '#3B7DD8', '#3DAE5C', '#E6A23A'], colorNames: ['White', 'Black', 'Red', 'Blue', 'Green', 'Orange'],
  start: '12/2rnbqkbnr2/2pppppppp2/{2:R}10{3:R}/{2:N}10{3:N}/{2:B}10{3:B}/{4:B}10{5:B}/{4:N}10{5:N}/{4:R}10{5:R}/2PPPPPPPP2/2RNBQKBNR2/12'.split('/').map((r, i, a) => r).join('/'),
  blurb: 'Neutral armies wait at the edges. Put one of your pieces on an army\'s coloured square and its pieces fight for you.',
  rules: ['Besides the white and black armies there are four neutral armies (red, blue, green and orange) of a rook, knight and bishop each.', 'Each neutral army has two coloured squares in the middle. While one of your own pieces stands on one of them (and your opponent has none on the other), you control that army and may move its pieces as your own.', 'Uncontrolled neutral pieces never move but can be captured by either side.', 'Checkmate the enemy king to win. (A simplified version of the 16×16 original.)']}));

/* ================= unusual games ================= */
/* Baroque / Ultima */
const Q8 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0]];
const O4 = Q8.slice(0, 4);
function ultFrozen(G, pos, s, p) {
  for (const d of Q8) { const j = VX.step(G, s, d); if (j < 0) continue; const q = pos.b[j]; if (q && q.c !== p.c && (q.t === 'I' || (p.t === 'I' && q.t === 'H'))) return true; }
  return false;
}
function ultGen(G, pos, s, p, c, out, opts) {
  const b = pos.b, en = q => q && q.c !== c && q.c >= 0;
  const push = (t, eats, kingCap) => { if (opts.att) return; if (opts.caps && !eats.length && !kingCap) return; out.push({f: s, t, p: p.t, cap: kingCap || null, eats, capLike: eats.length > 0}); };
  const pincer = (t, asCham) => {
    const e = [];
    for (const d of O4) { const a = VX.step(G, t, d); if (a < 0 || !en(b[a]) || (asCham && b[a].t !== 'P')) continue; const z = VX.step(G, a, d); if (z >= 0 && z !== s && b[z] && b[z].c === c) e.push(a); }
    return e;
  };
  const coord = (t) => {
    let k = -1; for (let i = 0; i < G.N; i++) if (b[i] && b[i].c === c && b[i].t === 'K') k = i;
    if (k < 0 || k === s) return [];
    const e = [], a = G.idx(G.X[t], G.Y[k]), z = G.idx(G.X[k], G.Y[t]);
    for (const i of [a, z]) if (i !== t && en(b[i])) e.push(i);
    return e;
  };
  if (p.t === 'K') {
    for (const d of Q8) { const t = VX.step(G, s, d); if (t < 0) continue; const q = b[t]; if (opts.att) { out.push({f: s, t}); continue; } if (!q) { if (!opts.caps) out.push({f: s, t, p: 'K', cap: null}); } else if (en(q)) out.push({f: s, t, p: 'K', cap: q}); }
    return;
  }
  for (const d of (p.t === 'P' ? O4 : Q8)) {
    let t = s;
    const behind = VX.step(G, s, [-d[0], -d[1], 0]);
    for (;;) {
      t = VX.step(G, t, d); if (t < 0) break;
      const q = b[t];
      if (q) {
        if ((p.t === 'L' || p.t === 'H') && en(q) && (p.t === 'L' || q.t === 'L')) {
          /* long leaper jumps over enemies, capturing each */
          const eats = []; let cur = t;
          while (cur >= 0 && en(b[cur]) && (p.t === 'L' || b[cur].t === 'L')) {
            const land = VX.step(G, cur, d); if (land < 0 || b[land]) break;
            eats.push(cur);
            let l2 = land; cur = -1;
            for (;;) { push(l2, eats.slice()); const nx = VX.step(G, l2, d); if (nx < 0) break; if (b[nx]) { cur = nx; break; } l2 = nx; }
            if (cur < 0) break;
          }
        }
        if (p.t === 'H' && en(q) && q.t === 'K' && VX.step(G, s, d) === t) push(t, [], q);
        break;
      }
      let eats = [];
      if (p.t === 'P') eats = pincer(t, false);
      else if (p.t === 'W') { if (behind >= 0 && en(b[behind]) && VX.step(G, s, d) === t) eats = [behind]; else if (behind >= 0 && en(b[behind])) eats = [behind]; }
      else if (p.t === 'C') eats = coord(t);
      else if (p.t === 'H') { eats = pincer(t, true); if (behind >= 0 && en(b[behind]) && b[behind].t === 'W') eats.push(behind); }
      if (p.t === 'I') eats = [];
      push(t, eats);
    }
  }
}
def('baroque', {name: 'Baroque Chess (Ultima)', W: 8, H: 8, check: false, insufficient: false,
  pieces: {K: {n: 'King', v: 0, royal: true, cw: 0, a: [], gen: ultGen, img: 'K'}, P: {n: 'Pincer pawn', v: 150, a: [], gen: ultGen, img: 'P'},
    W: {n: 'Withdrawer', v: 500, a: [], gen: ultGen, img: 'Q', sym: 'Wd'}, L: {n: 'Long leaper', v: 450, a: [], gen: ultGen, img: 'N', sym: 'LL'},
    C: {n: 'Coordinator', v: 450, a: [], gen: ultGen, img: 'R', sym: 'Co'}, I: {n: 'Immobilizer', v: 600, a: [], gen: ultGen, img: 'B', sym: 'Im'},
    H: {n: 'Chameleon', v: 400, a: [], gen: ultGen, img: 'B', sym: 'Ch'}},
  frozen: (G, pos, s, p) => ultFrozen(G, pos, s, p),
  after: (G, np, m) => { if (m.eats) for (const e of m.eats) VX.removeAt(np, e); },
  start: 'clhkwhli/pppppppp/8/8/8/8/PPPPPPPP/ILHWKHLC',
  blurb: 'Every piece captures in a different way: by pinching, withdrawing, leaping, coordinating or imitating. Immobilizers freeze their neighbours.',
  rules: ['All pieces except the king and pawns move like queens; pawns move like rooks. Only the king captures by landing on a piece.', 'Pincer pawn: captures an enemy sandwiched between where it lands and another of your pieces. Withdrawer: captures the enemy it moves directly away from. Long leaper: captures by jumping over enemies in a line.', 'Coordinator: captures enemies on the two squares where its row and column cross your king\'s column and row. Chameleon: captures each piece the way that piece captures. Immobilizer: freezes any enemy next to it.', 'Capture the enemy king to win.']});

/* Laser chess (Khet-style) */
const DIRV = [[0, 1, 0], [1, 0, 0], [0, -1, 0], [-1, 0, 0]];
function laserGen(G, pos, s, p, c, out, opts) {
  if (opts.att || opts.caps) return;
  if (p.t !== 'X') for (const d of Q8) {
    const t = VX.step(G, s, d); if (t < 0) continue; const q = pos.b[t];
    if (!q) out.push({f: s, t, p: p.t, cap: null});
    else if (p.t === 'S' && (q.t === 'Y' || q.t === 'A')) out.push({f: s, t, p: 'S', cap: null, special: 'swap'});
  }
  if (p.t !== 'K') for (const r of [1, 3]) { if (p.t === 'X' && ((p.o + r) % 4) !== (c === 0 ? 0 : 2) && ((p.o + r) % 4) !== (c === 0 ? 1 : 3)) continue; if (p.t === 'S' && r === 3) continue; out.push({f: s, t: s, p: p.t, cap: null, special: 'rot', r}); }
}
function fireLaser(G, np, c) {
  let src = -1; for (let i = 0; i < G.N; i++) { const p = np.b[i]; if (p && p.t === 'X' && p.c === c) src = i; }
  if (src < 0) return null;
  let dir = np.b[src].o, cur = src; const path = [src];
  for (let n = 0; n < 200; n++) {
    cur = VX.step(G, cur, DIRV[dir]); if (cur < 0) break;
    path.push(cur);
    const p = np.b[cur]; if (!p) continue;
    const face = (dir + 2) % 4;
    if (p.t === 'Y') { if (face === p.o) { dir = (p.o + 1) % 4; continue; } if (face === (p.o + 1) % 4) { dir = p.o; continue; } VX.removeAt(np, cur); break; }
    if (p.t === 'S') { const sl = p.o % 2 === 0; dir = sl ? [1, 0, 3, 2][dir] : [3, 2, 1, 0][dir]; continue; }
    if (p.t === 'A') { if (face === p.o) break; VX.removeAt(np, cur); break; }
    if (p.t === 'K') { VX.removeAt(np, cur); break; }
    break;
  }
  return path;
}
def('laser', {name: 'Laser Chess', house: true, W: 10, H: 8, check: false, insufficient: false, ui: {laser: true},
  pieces: {K: {n: 'Pharaoh', v: 0, royal: true, a: [], gen: laserGen, img: 'K', cw: 0}, Y: {n: 'Pyramid', v: 300, a: [], gen: laserGen, img: 'pyramid'},
    S: {n: 'Scarab', v: 500, a: [], gen: laserGen, img: 'scarab', immune: true}, A: {n: 'Anubis', v: 350, a: [], gen: laserGen, img: 'anubis'},
    X: {n: 'Laser', v: 0, a: [], gen: laserGen, img: 'laser', immune: true}},
  start: G => {
    const b = new Array(G.N).fill(null);
    const W = [[0, 0, 'X', 0], [4, 0, 'K', 0], [3, 0, 'A', 0], [5, 0, 'A', 0], [6, 0, 'Y', 0], [2, 3, 'Y', 1], [2, 4, 'Y', 2], [7, 1, 'Y', 3], [9, 3, 'Y', 3], [9, 4, 'Y', 2], [4, 3, 'S', 0], [5, 3, 'S', 1], [6, 5, 'Y', 1]];
    for (const [x, y, t, o] of W) { b[G.idx(x, y)] = {t, c: 0, m: 0, o}; b[G.idx(9 - x, 7 - y)] = {t, c: 1, m: 0, o: (o + 2) % 4}; }
    return b;
  },
  makeSpecial: (G, np, m, pos) => {
    const p = pos.b[m.f];
    if (m.special === 'rot') np.b[m.f] = Object.assign({}, p, {o: (p.o + m.r) % 4});
    else if (m.special === 'swap') { const q = pos.b[m.t]; np.b[m.t] = p; np.b[m.f] = q; }
    np.half++;
  },
  after: (G, np, m) => { np.x.beam = fireLaser(G, np, np.turn); },
  extraGen: null,
  eval: (G, pos, me) => {
    let s = 0;
    for (const c of [0, 1]) { const t = VX.clone(pos); const path = fireLaser(G, t, c) || []; if (t.lost[1 - c]) s += (c === me ? 1 : -1) * 3000; s += (c === me ? 1 : -1) * path.length * 2; }
    return s;
  },
  blurb: 'Mirror-and-laser strategy: move or rotate one piece, then your laser fires. Hit the enemy pharaoh to win.',
  rules: ['On your turn, move one piece one square in any direction, or rotate it a quarter turn. Then your laser fires automatically.', 'Pyramids have one mirrored side that bends the beam 90°; hit anywhere else, they are destroyed. Scarabs have mirrors on both sides, can never be destroyed, and may swap places with an adjacent pyramid or anubis.', 'Anubises block the beam with their front shield but die if hit from the side or back. The laser itself can only rotate.', 'Light up the enemy pharaoh to win.']});

/* Martian chess (two-player Icehouse game) */
const MV = {Q: 3, D: 2, P: 1};
function marGen(G, pos, s, p, c, out, opts) {
  if (opts.att) return;
  const zone = i => G.Y[i] < 4 ? 0 : 1;
  if (zone(s) !== c) return;
  const b = pos.b, last = pos.x.lastCross;
  const add = (t) => {
    const q = b[t];
    if (last && last.f === t && last.t === s) return;
    if (!q) { if (!opts.caps) out.push({f: s, t, p: p.t, cap: null}); return true; }
    if (zone(t) !== c) out.push({f: s, t, p: p.t, cap: q, capLike: true});
    else {
      const have = t2 => { for (let i = 0; i < G.N; i++) if (b[i] && zone(i) === c && b[i].t === t2) return true; return false; };
      const sum = MV[p.t] + MV[q.t];
      if (sum === 2 && !have('D') && !opts.caps) out.push({f: s, t, p: p.t, cap: null, special: 'merge', into: 'D'});
      if (sum === 3 && !have('Q') && !opts.caps) out.push({f: s, t, p: p.t, cap: null, special: 'merge', into: 'Q'});
    }
    return false;
  };
  if (p.t === 'P') for (const d of [[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0]]) { const t = VX.step(G, s, d); if (t >= 0) add(t); }
  if (p.t === 'D') for (const d of O4) { let t = s; for (let n = 0; n < 2; n++) { t = VX.step(G, t, d); if (t < 0) break; if (!add(t)) break; } }
  if (p.t === 'Q') for (const d of Q8) { let t = s; for (;;) { t = VX.step(G, t, d); if (t < 0) break; if (!add(t)) break; } }
}
def('martian', {name: 'Martian Chess', W: 4, H: 8, check: false, insufficient: false, ui: {martian: true},
  pieces: {Q: {n: 'Queen', v: 300, a: [], gen: marGen, img: 'pyr3'}, D: {n: 'Drone', v: 200, a: [], gen: marGen, img: 'pyr2'}, P: {n: 'Pawn', v: 100, a: [], gen: marGen, img: 'pyr1'}},
  controls: (G, pos, p, c) => p.c === -2,
  start: G => {
    const b = new Array(G.N).fill(null);
    const L3 = [[0, 0, 'Q'], [1, 0, 'Q'], [0, 1, 'Q'], [2, 0, 'D'], [1, 1, 'D'], [0, 2, 'D'], [2, 1, 'P'], [1, 2, 'P'], [2, 2, 'P']];
    for (const [x, y, t] of L3) { b[G.idx(x, y)] = {t, c: -2, m: 0}; b[G.idx(3 - x, 7 - y)] = {t, c: -2, m: 0}; }
    return b;
  },
  init: (G, pos) => { pos.x.score = [0, 0]; },
  onCapture: (G, np, m, q) => { np.x.score = np.x.score.slice(); np.x.score[np.turn] += MV[q.t]; },
  makeSpecial: (G, np, m, pos) => { np.b[m.f] = null; np.b[m.t] = {t: m.into, c: -2, m: 1}; },
  after: (G, np, m) => { const z = i => G.Y[i] < 4 ? 0 : 1; np.x.lastCross = m.f >= 0 && z(m.f) !== z(m.t) && !m.cap ? {f: m.f, t: m.t} : null; },
  result: (G, pos) => {
    const zc = [0, 0]; for (let i = 0; i < G.N; i++) if (pos.b[i]) zc[G.Y[i] < 4 ? 0 : 1]++;
    if (zc[0] && zc[1]) return null;
    const s = pos.x.score;
    if (s[0] === s[1]) return {winner: pos.last ? 1 - pos.turn : -1, reason: 'A zone is empty: tie on points, the last mover wins'};
    return {winner: s[0] > s[1] ? 0 : 1, reason: `A zone is empty: ${s[0]}–${s[1]} on points`};
  },
  quick: (G, pos) => { const zc = [0, 0]; for (let i = 0; i < G.N; i++) if (pos.b[i]) zc[G.Y[i] < 4 ? 0 : 1]++; if (zc[0] && zc[1]) return null; const s = pos.x.score; return {winner: s[0] === s[1] ? 1 - pos.turn : s[0] > s[1] ? 0 : 1}; },
  eval: (G, pos, me) => { let s = (pos.x.score[me] - pos.x.score[1 - me]) * 150; for (let i = 0; i < G.N; i++) { const p = pos.b[i]; if (p) s += ((G.Y[i] < 4 ? 0 : 1) === me ? 1 : -1) * MV[p.t] * 10; } return s; },
  matSign: 0,
  blurb: 'Andrew Looney\'s pyramid game: you own whatever stands in your half of the board, and score points for what you capture.',
  rules: ['Pieces have no colour. You may move any piece in your half (the bottom four rows); the canal in the middle divides the halves.', 'Pawns (1 point) move one square diagonally. Drones (2) move one or two squares straight. Queens (3) move any distance in any direction.', 'Capture by moving across the canal onto a piece in the other half; you score its points. If you have no drone (or queen), you may merge two pawns (or a pawn and a drone) in your half to make one.', 'You may not immediately move a piece straight back across the canal after your opponent moved it over. The game ends when one half is empty; most points wins.']});

/* ================= pointers to the other implementations ================= */
VX.ORDER = ['chess960', 'crazyhouse', 'threecheck', 'koth', 'atomic', 'antichess', 'horde', 'racingkings', 'bughouse', 'duck', 'fog', 'fourplayer', 'xiangqi', 'shogi',
  'blindfold', 'janggi', 'makruk', 'capablanca', 'seirawan', 'alice', 'kungfu', 'dice', 'minichess', 'threeplayer', 'grand', 'losers', 'hexagonal', 'raumschach',
  'extinction', 'monster', 'progressive', 'twomove', 'pocketknight', 'chaturanga', 'shatranj', 'capablancarandom', 'kamikaze', 'checkless', 'torus', 'cylinder', 'circe',
  'berolina', 'amazon', 'maharajah', 'dunsany', 'losalamos', 'microchess', 'baby', 'omega', 'janus', 'grasshopper', 'nightrider', 'quantum', 'laser', 'martian', 'baroque',
  'infinite', 'courier', 'tamerlane', 'grandeacedrex', 'sittuyin', 'ouk', 'senterej', 'byzantine', 'dragon', 'double', 'avalanche', 'rifle', 'absorber', 'einstein',
  'knightrelay', 'patrol', 'monochromatic', 'grid', 'hostage', 'noretreat', 'transcendental', 'legan', 'chancellor', 'falconhunter', 'sovereign', 'replacement', 'mastodon',
  'archbishop', 'empress', 'emperor', 'centaur', 'camel', 'giraffe', 'zebra', 'gnu', 'unicorn', 'gorgon', 'gladiator', 'vampire', 'magnetic', 'gravity', 'icage',
  'minefield', 'portal', 'pacman', 'chessers', 'lego', 'naval', 'space', 'stealth', 'tile', 'parallel', 'mega', 'giant', 'elena', 'kurdistani'];
def('chess960', {name: 'Chess960', external: 'var', blurb: 'Bobby Fischer\'s shuffled chess against Stockfish. The back rank is one of 960 starting positions.', rules: []});

/* Byzantine (round chess): 16 sectors x 4 rings, wrapping around */
def('byzantine', {name: 'Byzantine Chess', W: 16, H: 4, wrapX: true, check: true, ui: {polar: true}, insufficient: true,
  orient: (c, d) => d, rel: (c, x, y) => 0,
  pieces: {K: Object.assign({}, L.king, {castle: false}), Q: L.queen, R: L.rook, B: L.bishop, N: L.knight,
    P: {n: 'Pawn', v: 100, pawn: true, img: 'P', adv: 0, a: [A.dirs([[1, 0]], 'leap', {m: 1}), A.dirs([[1, 1], [1, -1]], 'leap', {c: 1})], dir: 1},
    O: {n: 'Pawn', v: 100, pawn: true, img: 'P', adv: 0, a: [A.dirs([[-1, 0]], 'leap', {m: 1}), A.dirs([[-1, 1], [-1, -1]], 'leap', {c: 1})], dir: -1}},
  start: G => {
    const b = new Array(G.N).fill(null);
    const put = (x, y, t, c) => { b[G.idx(((x % 16) + 16) % 16, y)] = {t, c, m: 0}; };
    ['R', 'N', 'B', 'K'].forEach((t, y) => put(0, y, t, 0)); ['R', 'N', 'B', 'Q'].forEach((t, y) => put(1, y, t, 0));
    for (let y = 0; y < 4; y++) { put(2, y, 'P', 0); put(15, y, 'O', 0); }
    ['R', 'N', 'B', 'K'].forEach((t, y) => put(9, y, t, 1)); ['R', 'N', 'B', 'Q'].forEach((t, y) => put(8, y, t, 1));
    for (let y = 0; y < 4; y++) { put(7, y, 'O', 1); put(10, y, 'P', 1); }
    return b;
  },
  blurb: 'Round chess from the Byzantine empire: four rings of sixteen squares with no edges to hide behind.',
  rules: ['The board is a ring of 4 circles × 16 sectors. Rooks slide around the circles or across the rings; bishops slide diagonally; everything wraps around.', 'Each side has pawns on both flanks, marching in opposite directions around the ring. Pawns move one square and capture diagonally forward; they do not promote.', 'There is no castling. Checkmate wins.']});
})(typeof self !== 'undefined' ? self : globalThis);
