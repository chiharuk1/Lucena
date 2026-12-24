/* chess testing: variant definitions, part 1 (piece library, chess-family variants) */
(function (root) {
'use strict';
const VX = root.VX, A = VX.A;
const VARS = VX.VARIANTS = VX.VARIANTS || {};
const W1 = A.leap(1, 0), F1 = A.leap(1, 1);
const STD = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
const CASTLE8 = [{k: 4, kt: 6, r: 7, rt: 5}, {k: 4, kt: 2, r: 0, rt: 3}];

/* ---------- piece library ---------- */
function pawn(o) {
  o = o || {};
  const fw = o.fwd || [0, 1];
  const a = [A.dirs([fw], 'leap', {m: 1})];
  if (o.dbl !== false) a.push(A.dirs([fw], 'ride', {m: 1, min: 2, max: o.dbl || 2, init: 1}));
  a.push(A.dirs(o.caps || [[1, 1], [-1, 1]], 'leap', {c: 1}));
  const d = {n: o.n || 'Pawn', v: o.v || 100, pawn: true, ep: o.ep !== false && o.dbl !== false, a, img: 'P'};
  if (o.promo !== false) d.promo = Object.assign({zone: o.zone || 1, to: o.to || ['Q', 'R', 'B', 'N']}, o.promoOpts || {});
  return d;
}
const L = VX.LIB = {
  king: {n: 'King', v: 0, royal: true, castle: true, cw: 0, a: [W1, F1], img: 'K'},
  queen: {n: 'Queen', v: 900, a: [A.ride(1, 0), A.ride(1, 1)], img: 'Q', cw: 1},
  rook: {n: 'Rook', v: 500, rook: true, a: [A.ride(1, 0)], img: 'R', cw: 1},
  bishop: {n: 'Bishop', v: 330, a: [A.ride(1, 1)], img: 'B'},
  knight: {n: 'Knight', v: 320, a: [A.leap(1, 2)], img: 'N'},
  commoner: {n: 'Commoner', v: 300, a: [W1, F1], img: 'K', sym: 'C'},
  ferz: {n: 'Ferz', v: 150, a: [F1], img: 'Q', sym: 'F'},
  wazir: {n: 'Wazir', v: 120, a: [W1], img: 'R', sym: 'W'},
  alfil: {n: 'Alfil', v: 120, a: [A.leap(2, 2)], img: 'B', sym: 'Al'},
  dabbaba: {n: 'War engine', v: 150, a: [A.leap(2, 0)], img: 'R', sym: 'D'},
  camel: {n: 'Camel', v: 250, a: [A.leap(1, 3)], img: 'N', sym: 'Ca'},
  zebra: {n: 'Zebra', v: 250, a: [A.leap(2, 3)], img: 'N', sym: 'Z'},
  giraffe: {n: 'Giraffe', v: 230, a: [A.leap(1, 4)], img: 'N', sym: 'Gi'},
  gnu: {n: 'Gnu', v: 550, a: [A.leap(1, 2), A.leap(1, 3)], img: 'N', sym: 'Gn'},
  nightrider: {n: 'Nightrider', v: 550, a: [A.ride(1, 2)], img: 'N', sym: 'NN'},
  grasshopper: {n: 'Grasshopper', v: 200, a: [A.hop(1, 0), A.hop(1, 1)], img: 'Q', sym: 'G', flip: true},
  archbishop: {n: 'Archbishop', v: 850, a: [A.ride(1, 1), A.leap(1, 2)], img: 'B', sym: 'A'},
  chancellor: {n: 'Chancellor', v: 900, a: [A.ride(1, 0), A.leap(1, 2)], img: 'R', sym: 'C'},
  amazon: {n: 'Amazon', v: 1250, a: [A.ride(1, 0), A.ride(1, 1), A.leap(1, 2)], img: 'Q', sym: 'Am'},
  centaur: {n: 'Centaur', v: 550, a: [W1, F1, A.leap(1, 2)], img: 'N', sym: 'Ce'},
  champion: {n: 'Champion', v: 450, a: [W1, A.leap(2, 0), A.leap(2, 2)], img: 'R', sym: 'Ch'},
  wizard: {n: 'Wizard', v: 400, a: [F1, A.leap(1, 3)], img: 'B', sym: 'Wz'},
  unicorn: {n: 'Unicorn', v: 600, a: [A.bent(1, 2, d => [[Math.sign(d[0]), Math.sign(d[1]), 0]])], img: 'N', sym: 'U'},
  gryphon: {n: 'Gryphon', v: 800, a: [A.bent(1, 1, d => [[d[0], 0, 0], [0, d[1], 0]])], img: 'Q', sym: 'Gr'},
  mastodon: {n: 'Mastodon', v: 450, a: [W1, F1, A.leap(2, 0), A.leap(2, 2)], img: 'K', sym: 'M'},
  hawk: {n: 'Hawk', v: 800, a: [A.ride(1, 1), A.leap(1, 2)], img: 'B', sym: 'H'},
  elephantS: {n: 'Elephant', v: 900, a: [A.ride(1, 0), A.leap(1, 2)], img: 'R', sym: 'E'},
  falcon: {n: 'Falcon', v: 450, a: [A.ride(1, 1, {dir: 'f'}), A.ride(1, 0, {dir: 'b'})], img: 'B', sym: 'Fa'},
  hunter: {n: 'Hunter', v: 450, a: [A.ride(1, 0, {dir: 'f'}), A.ride(1, 1, {dir: 'b'})], img: 'R', sym: 'Hu'},
  pawn
};
VX.pawn = pawn;
function pcs(extra) {
  return Object.assign({K: L.king, Q: L.queen, R: L.rook, B: L.bishop, N: L.knight, P: pawn()}, extra || {});
}
VX.pcs = pcs;
function chess(over) {
  return Object.assign({W: 8, H: 8, pieces: pcs(), check: true, start: STD, castle: CASTLE8}, over);
}
VX.chess = chess; VX.STD = STD; VX.CASTLE8 = CASTLE8;
function def(id, cfg) { cfg.id = id; VARS[id] = cfg; return cfg; }
VX.def = def;
const nameOf = (G, i) => 'abcdefghijklmnopqrstuvwxyz'[G.X[i]] + (G.Y[i] + 1);
VX.nameOf = nameOf;
function countType(G, pos, c, t) { let n = 0; for (const p of pos.b) if (p && p.c === c && p.t === t) n++; return n; }
function piecesOf(G, pos, c) { let n = 0; for (const p of pos.b) if (p && p.c === c) n++; return n; }
VX.countType = countType; VX.piecesOf = piecesOf;
function shuffleBack(rng, set, files) {
  /* random back rank: bishops on opposite colours, king between rooks */
  for (;;) {
    const a = set.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    const bs = []; a.forEach((t, i) => { if (t === 'B') bs.push(i); });
    if (bs.length === 2 && bs[0] % 2 === bs[1] % 2) continue;
    const r = a.indexOf('R'), r2 = a.lastIndexOf('R'), k = a.indexOf('K');
    if (r >= 0 && r2 > r && !(k > r && k < r2)) continue;
    return a.join('');
  }
}
VX.shuffleBack = shuffleBack;

/* ================= the popular ones ================= */
def('crazyhouse', chess({name: 'Crazyhouse', pockets: true,
  dropOk: (G, pos, t, i, c) => t !== 'P' || (G.rel(c, G.X[i], G.Y[i]) > 0 && G.rel(c, G.X[i], G.Y[i]) < 7),
  dropMoved: (G, t, i, c) => t === 'P' && G.rel(c, G.X[i], G.Y[i]) === 1 ? 0 : 1,
  blurb: 'Captured pieces switch sides and join your army. On any turn you can drop one onto an empty square instead of moving.',
  rules: ['Normal chess rules, plus drops.', 'Every piece you capture goes into your pocket in your colour.', 'Instead of moving, you can drop a pocket piece on any empty square. Pawns cannot be dropped on the first or last rank.', 'A promoted pawn goes back to being a pawn when it is captured.']}));

def('threecheck', chess({name: 'Three-Check', countChecks: true,
  result: (G, pos) => { for (let c = 0; c < 2; c++) if (pos.checks[c] >= 3) return {winner: c, reason: 'Third check'}; return null; },
  quick: (G, pos) => { for (let c = 0; c < 2; c++) if (pos.checks[c] >= 3) return {winner: c}; return null; },
  eval: (G, pos, me) => (pos.checks[me] - pos.checks[1 - me]) * 180,
  blurb: 'Normal chess, but you also win by giving check three times.',
  rules: ['All the normal rules apply, and checkmate still wins.', 'You also win the moment you give your third check.', 'The check counter is shown under the board.']}));

const HILL = [[3, 3], [4, 3], [3, 4], [4, 4]];
def('koth', chess({name: 'King of the Hill', kingCentral: true, marks: HILL.map(([x, y]) => [x, y, 'hill']),
  result: (G, pos) => { for (const [x, y] of HILL) { const p = pos.b[G.idx(x, y)]; if (p && p.t === 'K') return {winner: p.c, reason: 'King reached the hill'}; } return null; },
  quick: (G, pos) => { for (const [x, y] of HILL) { const p = pos.b[G.idx(x, y)]; if (p && p.t === 'K') return {winner: p.c}; } return null; },
  eval: (G, pos, me) => {
    let s = 0;
    for (let i = 0; i < G.N; i++) { const p = pos.b[i]; if (p && p.t === 'K') { const d = Math.max(Math.abs(G.X[i] - 3.5), Math.abs(G.Y[i] - 3.5)) - 0.5; s += (p.c === me ? -1 : 1) * d * 45; } }
    return s;
  },
  blurb: 'Bring your king to one of the four centre squares to win. Checkmate still works too.',
  rules: ['Normal chess rules.', 'You also win instantly when your king reaches d4, e4, d5 or e5 (the hill, highlighted).']}));

def('atomic', chess({name: 'Atomic',
  canCap: (G, pos, s, t, p) => p.t !== 'K',
  insufficient: false,
  onCapture: (G, np, m) => {
    const c = m.t;
    VX.removeAt(np, c);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue; const j = VX.step(G, c, [dx, dy, 0]); if (j < 0) continue;
      const q = np.b[j]; if (q && q.t !== 'P') VX.removeAt(np, j);
    }
  },
  inCheck: (G, pos, c) => {
    const ks = VX.royalSquares(G, pos, c), ok = VX.royalSquares(G, pos, 1 - c);
    if (!ks.length) return false;
    if (ok.length && Math.abs(G.X[ks[0]] - G.X[ok[0]]) <= 1 && Math.abs(G.Y[ks[0]] - G.Y[ok[0]]) <= 1) return false;
    return VX.genMoves(G, pos, {color: 1 - c, caps: true}).some(m => m.cap && m.cap.t === 'K');
  },
  blurb: 'Every capture is an explosion that wipes out all pieces next to it, except pawns. Blow up the enemy king to win.',
  rules: ['A capture explodes: the capturing piece, the captured piece and every non-pawn piece on the eight squares around it are removed.', 'Kings cannot capture. Kings standing next to each other cannot give check.', 'You win by exploding the enemy king or by checkmate. A move that would blow up your own king is illegal.']}));

def('antichess', chess({name: 'Antichess', check: false, castle: null, matSign: -1,
  pieces: pcs({K: Object.assign({}, L.commoner, {n: 'King', img: 'K', sym: null}), P: pawn({to: ['Q', 'R', 'B', 'N', 'K']})}),
  pseudoFilter: (G, pos, ms) => { const caps = ms.filter(m => m.cap); return caps.length ? caps : ms; },
  stalemate: 'win', insufficient: false,
  result: (G, pos) => { for (let c = 0; c < 2; c++) if (!VX.piecesOf(G, pos, c)) return {winner: c, reason: 'Lost every piece'}; return null; },
  quick: (G, pos) => { for (let c = 0; c < 2; c++) if (!VX.piecesOf(G, pos, c)) return {winner: c}; return null; },
  blurb: 'Lose all your pieces to win. Captures are compulsory and the king is just another piece.',
  rules: ['If you can capture, you must (you choose which capture).', 'The king has no royal power: no check, no checkmate, no castling. Pawns may promote to a king.', 'You win by losing all your pieces, or by having no legal move.']}));

def('horde', chess({name: 'Horde', start: 'rnbqkbnr/pppppppp/8/1PP2PP1/PPPPPPPP/PPPPPPPP/PPPPPPPP/PPPPPPPP',
  lostAlways: (G, pos, c) => c === 0 && !VX.piecesOf(G, pos, 0), lostReason: 'The horde was wiped out',
  insufficient: false, pieces: pcs({P: pawn()}),
  blurb: 'White is a horde of 36 pawns with no king. Black must capture every one of them; White must checkmate.',
  rules: ['White has 36 pawns and no king, so White can never be in check.', 'White pawns on the first rank may move two squares, like pawns on the second.', 'Black wins by capturing all of White\'s pieces. White wins by checkmating Black.']}));

def('racingkings', chess({name: 'Racing Kings', start: '8/8/8/8/8/8/krbnNBRK/qrbnNBRQ', castle: null, pieces: pcs(),
  legalFilter: (G, pos, ms) => ms.filter(m => !VX.inCheck(G, m._np, 1 - pos.turn)),
  result: (G, pos, legal) => {
    let wk = false, bk = false;
    for (let x = 0; x < 8; x++) { const p = pos.b[G.idx(x, 7)]; if (p && p.t === 'K') { if (p.c === 0) wk = true; else bk = true; } }
    if (wk && bk) return {winner: -1, reason: 'Both kings reached the finish'};
    if (bk) return {winner: 1, reason: 'Black reached the finish'};
    if (wk && pos.turn === 0) return {winner: 0, reason: 'White reached the finish'};
    if (wk && pos.turn === 1) {
      legal = legal || VX.legalMoves(G, pos);
      const can = legal.some(m => m.p === 'K' && G.Y[m.t] === 7);
      if (!can) return {winner: 0, reason: 'White reached the finish'};
    }
    return null;
  },
  quick: (G, pos) => {
    for (let x = 0; x < 8; x++) { const p = pos.b[G.idx(x, 7)]; if (p && p.t === 'K' && (p.c === 1 || pos.turn === 0)) return {winner: p.c}; }
    return null;
  },
  eval: (G, pos, me) => { let s = 0; for (let i = 0; i < G.N; i++) { const p = pos.b[i]; if (p && p.t === 'K') s += (p.c === me ? 1 : -1) * G.Y[i] * 90; } return s; },
  rel: (c, x, y) => y, kingCentral: true,
  blurb: 'Both kings race to the top rank. Giving check is not allowed.',
  rules: ['There are no pawns, and both armies start on the bottom two ranks.', 'The first king to reach the 8th rank wins. If White gets there first, Black gets one more move to draw by reaching it too.', 'You may never give check, and you may not move into check.']}));

/* ================= simple setups ================= */
def('blindfold', chess({name: 'Blindfold', ui: {blind: true},
  blurb: 'Normal chess, but the pieces are invisible. Keep the position in your head.',
  rules: ['Normal chess rules.', 'The pieces are hidden. The move list and the last move highlight are your only clues.', 'Hold the Peek button to look at the board for a moment.']}));

def('transcendental', chess({name: 'Transcendental', castle: null,
  start: (G, o) => { const r = o.rng || Math.random, w = shuffleBack(r, 'RNBQKBNR'.split(''), 8), b = shuffleBack(r, 'RNBQKBNR'.split(''), 8);
    return VX.parseStart(G, b.toLowerCase() + '/pppppppp/8/8/8/8/PPPPPPPP/' + w); },
  blurb: 'Each side gets its own random back rank, so the two armies don\'t even mirror each other.',
  rules: ['White\'s and Black\'s back ranks are shuffled independently. Bishops always start on opposite colours.', 'There is no castling. Everything else is normal chess.']}));

def('pocketknight', chess({name: 'Pocket Knight', pockets: true, noPocketCapture: true, initPockets: [{N: 1}, {N: 1}],
  blurb: 'Each side has a spare knight in its pocket that can be dropped onto any empty square once.',
  rules: ['Normal chess, plus one extra knight in each player\'s pocket.', 'Instead of moving, you may drop your pocket knight on any empty square. Captured pieces do not go into pockets.']}));

def('amazon', chess({name: 'Amazon', pieces: pcs({Q: Object.assign({}, L.amazon, {n: 'Amazon'})}),
  blurb: 'Both queens are amazons: they move like a queen or a knight.',
  rules: ['The queen is replaced by an amazon, which moves like a queen or jumps like a knight.', 'Pawns promote to amazons, rooks, bishops or knights.']}));

def('archbishop', chess({name: 'Archbishop Chess', house: true, pieces: pcs({Q: Object.assign({}, L.archbishop)}),
  blurb: 'The queen is swapped for an archbishop, which moves like a bishop or a knight.',
  rules: ['The queen is replaced by an archbishop: it moves like a bishop or jumps like a knight.', 'Pawns promote to an archbishop, rook, bishop or knight.']}));

def('empress', chess({name: 'Empress Chess', house: true, pieces: pcs({Q: Object.assign({}, L.chancellor, {n: 'Empress', sym: 'E'})}),
  blurb: 'The queen is swapped for an empress, which moves like a rook or a knight.',
  rules: ['The queen is replaced by an empress: it moves like a rook or jumps like a knight.', 'Pawns promote to an empress, rook, bishop or knight.']}));

def('emperor', chess({name: 'Emperor Chess', house: true, pieces: pcs({K: Object.assign({}, L.king, {n: 'Emperor', a: [W1, F1, A.leap(1, 2)], sym: 'Em'})}),
  blurb: 'Your king is an emperor that can also jump like a knight. Checkmating it takes real work.',
  rules: ['Both kings are emperors: they move like a king or jump like a knight.', 'Check and checkmate work as normal. Castling is allowed.']}));

def('centaur', chess({name: 'Centaur Chess', house: true, pieces: pcs({N: Object.assign({}, L.centaur)}), start: STD,
  blurb: 'Both knights become centaurs, which move like a king or a knight.',
  rules: ['Knights are replaced by centaurs: they move one square in any direction, or jump like a knight.', 'Pawns promote to a queen, rook, bishop or centaur.']}));

function knightSwap(id, name, piece, text, house) {
  def(id, chess({name, house: !!house, pieces: pcs({N: Object.assign({}, piece)}),
    blurb: `Both knights are replaced by ${text}.`,
    rules: [`Knights are replaced by the ${piece.n.toLowerCase()}: ${piece.how}.`, `Pawns promote to a queen, rook, bishop or ${piece.n.toLowerCase()}.`, 'Everything else is normal chess.']}));
}
knightSwap('camel', 'Camel Chess', Object.assign({}, L.camel, {how: 'it jumps one square one way and three the other (a long knight)'}), 'camels, long-jumping knights', true);
knightSwap('giraffe', 'Giraffe Chess', Object.assign({}, L.giraffe, {how: 'it jumps one square one way and four the other'}), 'giraffes, extra-long jumpers', true);
knightSwap('zebra', 'Zebra Chess', Object.assign({}, L.zebra, {how: 'it jumps two squares one way and three the other'}), 'zebras', true);
knightSwap('gnu', 'Gnu Chess', Object.assign({}, L.gnu, {how: 'it jumps like a knight or like a camel (1 and 3)'}), 'gnus, which jump like a knight or a camel', true);
knightSwap('nightrider', 'Nightrider Chess', Object.assign({}, L.nightrider, {how: 'it makes any number of knight jumps in the same direction, as long as the landing squares are empty'}), 'nightriders, knights that keep jumping in a straight line');
knightSwap('unicorn', 'Unicorn Chess', Object.assign({}, L.unicorn, {how: 'it jumps like a knight, then may keep sliding diagonally outward like a bishop (the Grande Acedrex unicorn)'}), 'unicorns', true);

def('gladiator', chess({name: 'Gladiator Chess', house: true,
  pieces: pcs({Q: {n: 'Gladiator', v: 700, a: [A.ride(1, 0, {max: 3}), A.ride(1, 1, {max: 3}), A.leap(1, 2)], img: 'Q', sym: 'Gl'}}),
  blurb: 'The queen is a gladiator: up to three squares in any line, or a knight jump.',
  rules: ['The queen is replaced by a gladiator: it moves like a queen but at most three squares, or jumps like a knight.', 'Everything else is normal chess.']}));

def('elena', chess({name: 'Elena Chess', house: true,
  pieces: pcs({N: Object.assign({}, L.knight, {promo: {zone: 1, to: ['Q']}}), B: Object.assign({}, L.bishop, {promo: {zone: 1, to: ['Q']}}), R: Object.assign({}, L.rook, {promo: {zone: 1, to: ['Q']}})}),
  blurb: 'Every piece, not just pawns, becomes a queen when it reaches the far rank.',
  rules: ['Knights, bishops and rooks promote to a queen when they land on the opponent\'s back rank.', 'Pawns promote as usual. Everything else is normal chess.']}));

def('kurdistani', chess({name: 'Kurdistani Chess', house: true,
  pieces: pcs({P: pawn({caps: [[1, 1], [-1, 1]], zone: 3}), Q: {n: 'Vizier', v: 700, a: [A.ride(1, 0), F1], img: 'Q', sym: 'V'}}),
  blurb: 'A regional-style rule set: a rook-like vizier instead of a queen, and pawns that promote early.',
  rules: ['The queen is a vizier: it moves like a rook, or one square diagonally.', 'Pawns promote as soon as they reach the 6th rank.', 'Everything else is normal chess.']}));

def('grasshopper', chess({name: 'Grasshopper Chess', start: 'rnbqkbnr/gggggggg/pppppppp/8/8/PPPPPPPP/GGGGGGGG/RNBQKBNR', castle: CASTLE8,
  pieces: pcs({G: L.grasshopper, P: pawn({dbl: false, to: ['Q', 'R', 'B', 'N', 'G']})}),
  blurb: 'A row of grasshoppers sits behind the pawns. They hop over a piece and land just beyond it.',
  rules: ['Each side has eight grasshoppers on its 2nd rank, with the pawns pushed up to the 3rd. Pawns move one square at a time.', 'A grasshopper moves along any queen line, must hop over exactly the first piece in its way, and lands on the square right behind it (capturing if an enemy is there).', 'Pawns may also promote to a grasshopper.']}));

def('berolina', chess({name: 'Berolina Chess',
  pieces: pcs({P: {n: 'Berolina pawn', v: 100, pawn: true, ep: true, img: 'P', promo: {zone: 1, to: ['Q', 'R', 'B', 'N']},
    a: [A.dirs([[1, 1], [-1, 1]], 'leap', {m: 1}), A.dirs([[1, 1], [-1, 1]], 'ride', {m: 1, min: 2, max: 2, init: 1}), A.dirs([[0, 1]], 'leap', {c: 1})]}}),
  blurb: 'Pawns move diagonally and capture straight ahead.',
  rules: ['Pawns move one square diagonally forward (two on their first move), and capture one square straight ahead.', 'Everything else is normal chess.']}));

def('maharajah', chess({name: 'Maharajah and the Sepoys', start: 'rnbqkbnr/pppppppp/8/8/8/8/8/4M3', castle: CASTLE8,
  pieces: pcs({M: {n: 'Maharajah', v: 1300, royal: true, a: [A.ride(1, 0), A.ride(1, 1), A.leap(1, 2)], img: 'Q', sym: 'Mj'}}),
  blurb: 'White has a single all-powerful piece, the Maharajah. Black has a full army.',
  rules: ['White has only the Maharajah, which moves like a queen or a knight and is White\'s royal piece.', 'Black wins by checkmating or capturing the Maharajah. White wins by checkmating Black\'s king.', 'Black pawns may promote. Black may castle.']}));

def('dunsany', chess({name: "Dunsany's Chess", first: 1, start: 'rnbqkbnr/pppppppp/8/8/WWWWWWWW/WWWWWWWW/WWWWWWWW/WWWWWWWW', castle: CASTLE8,
  pieces: pcs({W: pawn({dbl: false})}),
  lostAlways: (G, pos, c) => c === 0 && !VX.piecesOf(G, pos, 0), lostReason: 'All the pawns were captured', insufficient: false,
  blurb: 'Thirty-two white pawns against a normal black army. Black moves first.',
  rules: ['White has 32 pawns and no king. They never make a double step, but they can promote.', 'Black has the normal army and moves first.', 'White wins by checkmate. Black wins by capturing every white piece.']}));

def('monster', chess({name: 'Monster Chess', start: 'rnbqkbnr/pppppppp/8/8/8/8/2PPPP2/4K3', check: false, castle: CASTLE8,
  movesPerTurn: (G, pos, c) => c === 0 ? 2 : 1, insufficient: false,
  blurb: 'White has only a king and four pawns, but moves twice every turn.',
  rules: ['White has a king and pawns on c2 to f2. Black has the full army.', 'White makes two moves each turn, Black makes one.', 'There is no check: you win by capturing the enemy king.']}));

def('progressive', chess({name: 'Progressive Chess', movesPerTurn: (G, pos) => pos.tn, checkEndsTurn: true,
  blurb: 'White makes one move, Black two, White three, and so on. A check ends your turn early.',
  rules: ['Turn 1 is one White move, turn 2 is two Black moves, turn 3 is three White moves, and so on.', 'Giving check ends your series straight away.', 'If you are in check, your first move must get out of it. Checkmate wins.']}));

def('twomove', chess({name: 'Two-Move Chess', movesPerTurn: (G, pos) => pos.tn === 1 ? 1 : 2, checkEndsTurn: true,
  blurb: 'After White\'s first move, every turn is two moves in a row (Marseillais chess).',
  rules: ['White opens with one move, then each player makes two moves per turn.', 'Giving check on your first move ends your turn.', 'If you are in check, your first move must deal with it. Checkmate wins.']}));

def('checkless', chess({name: 'Checkless Chess',
  legalFilter: (G, pos, ms) => ms.filter(m => !VX.inCheck(G, m._np, 1 - pos.turn) || !VX.legalMoves(G, m._np).length),
  blurb: 'You may never give check, unless it is checkmate.',
  rules: ['A move that gives check is illegal, unless it is checkmate.', 'Everything else is normal chess.']}));

def('losers', chess({name: "Loser's Chess", castle: CASTLE8, matSign: -1,
  pseudoFilter: (G, pos, ms) => { const caps = ms.filter(m => m.cap); return caps.length ? caps : ms; },
  legalFilter: (G, pos, ms) => { const caps = ms.filter(m => m.cap); return caps.length ? caps : ms; },
  noMoves: (G, pos) => ({winner: pos.turn, reason: 'No legal moves'}),
  insufficient: false,
  result: (G, pos) => { for (let c = 0; c < 2; c++) if (VX.piecesOf(G, pos, c) === 1) return {winner: c, reason: 'Lost every piece but the king'}; return null; },
  blurb: 'Try to lose: give away everything but your king, or get checkmated. Captures are compulsory.',
  rules: ['If you can capture, you must.', 'The king is still royal: you cannot move into check.', 'You win by losing all your pieces except the king, by being checkmated, or by being stalemated.']}));

def('extinction', chess({name: 'Extinction Chess', check: false,
  pieces: pcs({K: Object.assign({}, L.commoner, {n: 'King', img: 'K', sym: null, castle: true}), P: pawn({to: ['Q', 'R', 'B', 'N', 'K']})}),
  lostAlways: (G, pos, c) => { const have = {}; for (const p of pos.b) if (p && p.c === c) have[p.t] = 1; return ['K', 'Q', 'R', 'B', 'N', 'P'].some(t => !have[t]); },
  lostReason: 'A whole species died out', insufficient: false,
  blurb: 'Wipe out one whole piece type of your opponent: all their knights, or all their pawns, or their king.',
  rules: ['There is no check. The king is an ordinary piece and may be captured.', 'You lose as soon as one of your piece types (king, queen, rooks, bishops, knights or pawns) is gone from the board.', 'Pawns may promote to a king.']}));

def('kamikaze', chess({name: 'Kamikaze Chess',
  onCapture: (G, np, m) => { VX.removeAt(np, m.t); },
  blurb: 'A capturing piece dies along with its victim.',
  rules: ['Whenever a piece captures, it is removed from the board too.', 'So kings can never capture (it would be suicide). Check and checkmate work as normal.']}));

def('rifle', chess({name: 'Rifle Chess', rifle: true,
  blurb: 'Pieces shoot instead of moving: a capture removes the enemy piece but the shooter stays put.',
  rules: ['When you capture, the captured piece is removed but your piece does not move.', 'Everything else, including check and checkmate, is normal.']}));

def('circe', chess({name: 'Circe Chess',
  onCapture: (G, np, m, q, capSq) => {
    const home = q.c === 0 ? 0 : 7, sc = (G.X[capSq] + G.Y[capSq]) % 2;
    let x = -1, y = home;
    if (q.t === 'P') { x = G.X[capSq]; y = q.c === 0 ? 1 : 6; }
    else if (q.t === 'Q') x = 3;
    else { const fx = {R: [0, 7], N: [1, 6], B: [2, 5]}[q.t]; if (fx) x = fx.find(f => (f + home) % 2 === sc); }
    if (x < 0) return;
    const j = G.idx(x, y);
    if (!np.b[j]) np.b[j] = {t: q.t, c: q.c, m: q.t === 'P' ? 0 : 1};
  },
  blurb: 'A captured piece is reborn on its starting square, if that square is empty.',
  rules: ['When a piece is captured it reappears on its starting square: pawns on the same file, rooks, knights and bishops on the start square of the same colour as where they died, queens on d1/d8.', 'If that square is occupied, the piece is gone for good.', 'Check and checkmate work as normal.']}));

def('vampire', chess({name: 'Vampire Chess', house: true,
  onCapture: (G, np, m, q) => {
    const c = 1 - q.c; let t = q.t;
    if (t === 'P' && G.rel(c, G.X[m.f], G.Y[m.f]) === 7) t = 'Q';
    if (!m.castle) np.b[m.f] = {t, c, m: 1};
    np.removed = np.removed.filter(r => r !== q);
  },
  blurb: 'Capturing bites the enemy piece: it turns to your side and takes the square your piece came from.',
  rules: ['When you capture, the bitten piece is not removed. It changes to your colour and appears on the square your capturing piece left.', 'Kings cannot be bitten: check and checkmate work as normal.']}));

def('einstein', chess({name: 'Einstein Chess',
  after: (G, np, m) => {
    if (m.drop || m.p === 'K' || m.castle || m.promo) return;
    const up = {P: 'N', N: 'B', B: 'R', R: 'Q', Q: 'Q'}, dn = {Q: 'R', R: 'B', B: 'N', N: 'P', P: 'P'};
    const i = m.t, p = np.b[i]; if (!p) return;
    let t = m.cap ? up[p.t] : dn[p.t];
    if (t === 'P' && (G.Y[i] === 0 || G.Y[i] === 7)) t = p.t;
    if (t && t !== p.t) np.b[i] = Object.assign({}, p, {t});
  },
  blurb: 'Pieces gain energy by capturing and lose it by moving: capture to upgrade, move quietly to downgrade.',
  rules: ['After a capture the capturing piece upgrades: pawn to knight, knight to bishop, bishop to rook, rook to queen.', 'After a quiet move the piece downgrades the same way (queen to rook, ... knight to pawn). Pieces cannot turn into pawns on the first or last rank.', 'Kings never change. Check and checkmate work as normal.']}));

def('absorber', chess({name: 'Absorber Chess', keepAbs: true,
  onCapture: (G, np, m, q) => {
    const i = m.t, p = np.b[i]; if (!p || p.t === 'K' || p.t === 'P' || q.t === 'P' || q.t === 'K') return;
    const set = new Set(p.abs || []); set.add(q.t); (q.abs || []).forEach(t => set.add(t)); set.delete(p.t);
    np.b[i] = Object.assign({}, p, {abs: [...set].sort()});
  },
  blurb: 'A piece absorbs the powers of every piece it captures, and keeps them.',
  rules: ['When a knight, bishop, rook or queen captures one of those pieces, it gains the captured piece\'s moves on top of its own (shown as small letters).', 'Pawns and kings do not absorb, and absorbing a pawn adds nothing.', 'Check and checkmate work as normal.']}));

def('monochromatic', chess({name: 'Monochromatic Chess',
  moveOk: (G, pos, m) => m.f < 0 || (G.X[m.f] + G.Y[m.f]) % 2 === (G.X[m.t] + G.Y[m.t]) % 2,
  blurb: 'Every move must stay on the same colour square, so knights are stuck forever.',
  rules: ['A piece may only move to a square of the same colour as the one it left.', 'That means knights can never move, and pawns can only capture or make a double step.', 'Check and checkmate work as normal.']}));

def('noretreat', chess({name: 'No-Retreat Chess',
  moveOk: (G, pos, m) => { if (m.f < 0) return true; const p = pos.b[m.f]; if (!p || p.t === 'K') return true; return G.rel(p.c, G.X[m.t], G.Y[m.t]) >= G.rel(p.c, G.X[m.f], G.Y[m.f]); },
  blurb: 'No piece except the king may ever move backwards.',
  rules: ['Queens, rooks, bishops and knights may move forwards or sideways, never back towards your side.', 'The king moves normally. Check and checkmate work as normal.']}));

def('grid', chess({name: 'Grid Chess', ui: {grid: 2},
  moveOk: (G, pos, m) => m.f < 0 || (G.X[m.f] >> 1) !== (G.X[m.t] >> 1) || (G.Y[m.f] >> 1) !== (G.Y[m.t] >> 1),
  blurb: 'The board is cut into 2×2 boxes. Every move must cross at least one grid line.',
  rules: ['The board is divided into sixteen 2×2 boxes (drawn as thick lines).', 'A move is only legal if it ends in a different box than it started.', 'A piece only gives check if its capture would cross a line. Checkmate wins.']}));

function patrolled(G, pos, c, s) {
  const k = '_pat' + c; if (!pos[k]) { const set = new Set(); for (const m of VX.genMoves(G, pos, {color: c, att: true, raw: true})) set.add(m.t); pos[k] = set; }
  return pos[k].has(s);
}
def('patrol', chess({name: 'Patrol Chess',
  moveOk: (G, pos, m, c, opts) => { if (m.f < 0) return true; const p = pos.b[m.f]; if (!p || p.t === 'K') return true; if (!opts.att && !m.cap) return true; return patrolled(G, pos, p.c, m.f); },
  blurb: 'A piece can only capture or give check while it is protected by one of your own pieces.',
  rules: ['A piece may capture, or give check, only if a friendly piece defends the square it stands on.', 'Kings capture normally. Everything else is normal chess.']}));

def('knightrelay', chess({name: 'Knight Relay Chess', extraAtt: true,
  pieces: pcs({N: Object.assign({}, L.knight, {noCap: true, immune: true})}),
  extraGen: (G, pos, c, out, opts) => {
    const b = pos.b;
    for (let s = 0; s < G.N; s++) {
      const p = b[s]; if (!p || p.c !== c || p.t === 'N' || p.t === 'K') continue;
      let relayed = false;
      for (const d of VX.syms2(1, 2)) { const j = VX.step(G, s, d); if (j >= 0 && b[j] && b[j].c === c && b[j].t === 'N') { relayed = true; break; } }
      if (!relayed) continue;
      for (const d of VX.syms2(1, 2)) {
        const t = VX.step(G, s, d); if (t < 0) continue;
        if (p.t === 'P' && (G.Y[t] === 0 || G.Y[t] === 7)) continue;
        const q = b[t];
        if (opts.att) { out.push({f: s, t}); continue; }
        if (q && (q.c === c || q.t === 'N')) continue;
        if (opts.caps && !q) continue;
        out.push({f: s, t, p: p.t, cap: q || null});
      }
    }
  },
  blurb: 'Any piece standing a knight\'s jump from one of your knights may jump like a knight too. Knights cannot capture or be captured.',
  rules: ['If one of your knights is a knight\'s move away from a piece of yours, that piece may also move like a knight (and capture that way).', 'Knights themselves can neither capture nor be captured.', 'Pawns cannot relay onto the first or last rank. Kings never relay. Check and checkmate work as normal.']}));

def('cylinder', chess({name: 'Cylinder Chess', wrapX: true, ui: {wrap: 'x'},
  blurb: 'The a-file and h-file are glued together, so pieces can slide off one side and come back on the other.',
  rules: ['The board wraps around left to right: moving left from the a-file brings you to the h-file and vice versa.', 'This works for every piece, including knights and pawn captures. Check and checkmate work as normal.']}));

def('torus', chess({name: 'Torus Chess', wrapX: true, wrapY: true, ui: {wrap: 'xy'}, pieces: pcs({P: pawn()}), castle: null,
  start: '8/rnbqkbnr/pppppppp/8/8/PPPPPPPP/RNBQKBNR/8',
  blurb: 'The board wraps both left-right and top-bottom, like a doughnut.',
  rules: ['Pieces can leave any edge and reappear on the opposite edge, so the armies start one rank in from the edges.', 'Pawns move towards the opponent and promote on the far edge rank; they never wrap.', 'There is no castling. Check and checkmate work as normal.']}));

def('pacman', chess({name: 'Pac-Man Chess', house: true, wrapX: true, ui: {wrap: 'x'},
  pieces: pcs({Q: {n: 'Pac-Man', v: 800, img: 'Q', sym: 'Pm', a: [],
    gen: (G, pos, s, p, c, out, opts) => {
      for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) {
        let t = s; const eats = [];
        for (let n = 0; n < 3; n++) {
          t = VX.step(G, t, d); if (t < 0 || t === s) break;
          const q = pos.b[t];
          if (q && q.c === c) break;
          if (opts.att) { out.push({f: s, t}); if (q) eats.push(t); continue; }
          if (q) eats.push(t);
          const pre = eats.filter(e => e !== t);
          if (opts.caps && !eats.length) continue;
          out.push({f: s, t, p: 'Q', cap: q || null, eats: pre, capLike: eats.length > 0});
        }
      }
    }}}),
  after: (G, np, m) => { if (m.eats) for (const e of m.eats) VX.removeAt(np, e); },
  blurb: 'The board wraps left-right like the Pac-Man tunnel, and your queen is a Pac-Man that gobbles everything in its path.',
  rules: ['The a-file and h-file are connected, like the tunnel in Pac-Man.', 'Instead of a queen you have a Pac-Man. It moves 1 to 3 squares straight up, down, left or right and eats every enemy piece it passes through. It cannot pass your own pieces.', 'Pawns promote to a Pac-Man, rook, bishop or knight. Check and checkmate work as normal.']}));

def('portal', chess({name: 'Portal Chess', house: true,
  marks: [[2, 3, 'portalA'], [5, 4, 'portalA'], [5, 3, 'portalB'], [2, 4, 'portalB']],
  after: (G, np, m) => {
    const pairs = [[G.idx(2, 3), G.idx(5, 4)], [G.idx(5, 3), G.idx(2, 4)]];
    for (const [a, b] of pairs) for (const [x, y] of [[a, b], [b, a]]) if (m.t === x && np.b[x] && !np.b[y]) { np.b[y] = np.b[x]; np.b[x] = null; return; }
  },
  blurb: 'Two pairs of portals sit in the middle of the board. Land on one and you pop out of its twin.',
  rules: ['c4 is linked to f5, and f4 to c5 (the coloured squares).', 'A piece that ends its move on a portal is teleported to the twin square, if it is empty.', 'Check and checkmate work as normal, counting where pieces end up.']}));

def('space', chess({name: 'Space Chess', house: true, mask: (x, y) => !((x === 3 || x === 4) && (y === 3 || y === 4)), ui: {holes: true},
  blurb: 'A black hole has swallowed the four centre squares. Nothing can stand on them or fly across them.',
  rules: ['d4, e4, d5 and e5 do not exist. Pieces cannot land on them, and rooks, bishops and queens cannot slide across them.', 'Knights can still jump over the black hole. Everything else is normal chess.']}));

def('gravity', chess({name: 'Gravity Chess', house: true,
  after: (G, np, m) => {
    if (m.drop || m.castle) return;
    const p = np.b[m.t]; if (!p || p.t === 'K' || p.t === 'P' || p.t === 'N') return;
    const dy = p.c === 0 ? 1 : -1; let t = m.t;
    for (;;) { const n = VX.step(G, t, [0, dy, 0]); if (n < 0 || np.b[n]) break; t = n; }
    if (t !== m.t) { np.b[t] = p; np.b[m.t] = null; }
  },
  blurb: 'Gravity pulls towards your opponent: after a queen, rook or bishop moves, it keeps falling forward until it hits something.',
  rules: ['After you move a queen, rook or bishop, it slides straight forward (towards the opponent) until it reaches the edge or the square before another piece.', 'Kings, knights and pawns are not affected.', 'Check and checkmate are judged after the piece has fallen.']}));

def('magnetic', chess({name: 'Magnetic Chess', house: true,
  after: (G, np, m) => {
    if (m.drop) return;
    const s = m.t, p = np.b[s]; if (!p || p.t === 'K') return;
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) {
      let j = s, prev = s; const path = [];
      for (;;) { j = VX.step(G, j, d); if (j < 0) break; if (np.b[j]) break; path.push(j); }
      if (j < 0) continue;
      const q = np.b[j]; if (!q || q.t === 'K') continue;
      if (q.c !== p.c) { if (path.length) { const to = path[0]; let nq = q; if (q.t === 'P' && (G.Y[to] === 0 || G.Y[to] === 7)) nq = Object.assign({}, q, {t: 'Q'}); np.b[to] = nq; np.b[j] = null; } }
      else {
        let t = j; for (;;) { const n = VX.step(G, t, d); if (n < 0 || np.b[n]) break; t = n; }
        if (t !== j) { let nq = q; if (q.t === 'P' && (G.Y[t] === 0 || G.Y[t] === 7)) nq = Object.assign({}, q, {t: 'Q'}); np.b[t] = nq; np.b[j] = null; }
      }
    }
  },
  blurb: 'Pieces are magnets: after a move, the nearest enemy in each straight line is pulled next to your piece, and the nearest friend is pushed away.',
  rules: ['After you move a piece (not the king), look along its four straight lines.', 'The first enemy piece in each line is pulled to the square next to your piece. The first friendly piece in each line is pushed as far away as it can go.', 'Kings are never moved by magnetism. A pawn pushed or pulled onto the last rank becomes a queen. You may not end a move with your own king in check.']}));

def('icage', chess({name: 'Ice Age Chess', house: true, ui: {ice: true},
  pieces: pcs({I: {n: 'Ice', v: 0, immune: true, img: 'ice', a: []}}),
  frozen: (G, pos, s) => !!(pos.x.ice && pos.x.ice.includes(s)),
  onTurn: (G, np) => {
    const age = Math.floor((np.tn - 1) / 20);
    if (age > (np.x.age || 0) && age <= 3) {
      np.x.age = age; const ring = age - 1, ice = (np.x.ice || []).slice();
      for (let i = 0; i < 64; i++) { const x = G.X[i], y = G.Y[i]; if (Math.min(x, y, 7 - x, 7 - y) === ring) { if (!np.b[i]) np.b[i] = {t: 'I', c: -1, m: 1}; else ice.push(i); } }
      np.x.ice = ice;
    }
  },
  blurb: 'Every ten moves the ice creeps one ring further in from the edge, freezing the squares and every piece on them.',
  rules: ['After every 10 moves by each player, the outermost unfrozen ring of squares freezes. This happens three times.', 'Empty frozen squares turn to ice: nothing can stand on them or cross them. Pieces caught on a frozen square can never move again, but they still guard squares.', 'Check and checkmate work as normal, so a frozen king in check with nowhere to go is mated.']}));

def('minefield', chess({name: 'Minefield Chess', house: true,
  init: (G, pos, o) => { const r = o.rng || Math.random, set = new Set(); while (set.size < 4) { const x = Math.floor(r() * 8), y = 2 + Math.floor(r() * 4); set.add(G.idx(x, y)); } pos.x.mines = [...set]; pos.x.boom = []; },
  after: (G, np, m) => {
    if (!np.x.mines) return;
    const t = m.t, k = np.x.mines.indexOf(t);
    if (k >= 0 && np.b[t] && np.b[t].t !== 'K') { np.x.mines = np.x.mines.filter(x => x !== t); np.x.boom = (np.x.boom || []).concat([t]); VX.removeAt(np, t); }
  },
  hideForAI: pos => { const p = VX.clone(pos); p.x.mines = []; return p; },
  ui: {mines: true},
  blurb: 'Four hidden mines lie somewhere in the middle of the board. Neither player knows where.',
  rules: ['At the start, four mines are hidden at random on ranks 3 to 6. Nobody can see them, including the computer.', 'Any piece except a king that ends its move on a mine is blown up, and that mine is used up.', 'Check and checkmate work as normal.']}));

def('tile', chess({name: 'Tile Chess', house: true,
  pieces: pcs({X: {n: 'Hole', v: 0, immune: true, img: 'hole', a: []}}),
  extraGen: (G, pos, c, out, opts) => {
    if (opts.caps || opts.inner) return;
    if ((pos.x['t' + c] || 0) >= 3) return;
    for (let i = 0; i < 64; i++) if (!pos.b[i] && G.Y[i] >= 2 && G.Y[i] <= 5) out.push({f: -1, t: i, p: 'X', special: 'tile', cap: null});
  },
  makeSpecial: (G, np, m, pos) => { np.b[m.t] = {t: 'X', c: -1, m: 1}; np.x['t' + pos.turn] = (pos.x['t' + pos.turn] || 0) + 1; np.half++; np.ep = null; },
  blurb: 'Instead of moving, you may pull a tile out of the board, leaving a hole nothing can cross.',
  rules: ['On your turn you can either move, or lift one empty tile from ranks 3 to 6 (up to three times per game).', 'A hole cannot be stood on or slid across. Knights can still jump over holes.', 'Check and checkmate work as normal.']}));

def('lego', chess({name: 'Lego Chess', house: true, keepAbs: true,
  extraGen: (G, pos, c, out, opts) => {
    if (opts.caps) return;
    const b = pos.b, ok = p => p && p.c === c && p.t !== 'K' && p.t !== 'P' && !p.abs;
    for (let s = 0; s < G.N; s++) {
      const p = b[s]; if (!ok(p)) continue;
      const att = []; VX.genPiece(G, pos, s, p, c, att, {att: true});
      for (const m of att) {
        const q = b[m.t];
        if (ok(q) && q.t !== p.t && m.t !== s) out.push({f: s, t: m.t, p: p.t, cap: null, special: 'merge'});
      }
    }
  },
  makeSpecial: (G, np, m, pos) => { const p = pos.b[m.f], q = pos.b[m.t]; np.b[m.f] = null; np.b[m.t] = {t: q.t, c: p.c, m: 1, abs: [p.t]}; np.half++; np.ep = null; },
  blurb: 'Click two of your pieces together like Lego bricks: the combined piece moves like both.',
  rules: ['Move a queen, rook, bishop or knight onto a different friendly piece of those kinds (as if capturing it) to snap them together.', 'The combined piece can move like either of its parts. A combined piece cannot take on a third piece.', 'Kings and pawns never combine. Check and checkmate work as normal.']}));

def('gorgon', chess({name: 'Gorgon Chess', house: true,
  pieces: pcs({Q: {n: 'Gorgon', v: 600, noCap: true, a: [A.ride(1, 0), A.ride(1, 1)], img: 'Q', sym: 'Go'}, P: pawn({to: ['G2', 'R', 'B', 'N']}), G2: {n: 'Gorgon', v: 600, noCap: true, a: [A.ride(1, 0), A.ride(1, 1)], img: 'Q', sym: 'Go'}}),
  frozen: (G, pos, s, p, c) => {
    for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const j = VX.step(G, s, d); if (j < 0) continue; const q = pos.b[j];
      if (q && q.c !== p.c && q.c >= 0 && (q.t === 'Q' || q.t === 'G2')) return true;
    }
    return false;
  },
  blurb: 'Your queen is a Gorgon. It cannot capture, but any enemy piece next to it is turned to stone.',
  rules: ['The queen is replaced by a Gorgon, which moves like a queen but can never capture.', 'Enemy pieces on the eight squares around a Gorgon are frozen: they cannot move, capture or give check.', 'A frozen king that is checkmated loses as normal.']}));

def('chessers', chess({name: 'Chessers', house: true, castle: CASTLE8,
  pieces: pcs({P: {n: 'Checker', v: 120, pawn: true, img: 'checker', promo: {zone: 1, to: ['Q', 'R', 'B', 'N']}, a: [A.dirs([[1, 1], [-1, 1]], 'leap', {m: 1})],
    gen: (G, pos, s, p, c, out, opts) => {
      for (const d of [[1, 1, 0], [-1, 1, 0]]) {
        const dd = G.orient(c, d), mid = VX.step(G, s, dd); if (mid < 0) continue;
        const q = pos.b[mid]; if (!q || q.c === c || q.c < 0) continue;
        const t = VX.step(G, mid, dd); if (t < 0 || pos.b[t]) continue;
        if (opts.att) { out.push({f: s, t: mid}); continue; }
        const rel = G.rel(c, G.X[t], G.Y[t]);
        if (rel === 7) for (const pr of ['Q', 'R', 'B', 'N']) out.push({f: s, t, p: 'P', cap: q, epSq: mid, promo: pr});
        else out.push({f: s, t, p: 'P', cap: q, epSq: mid});
      }
    }}}),
  blurb: 'Pawns are replaced by checkers men that slide diagonally and capture by jumping.',
  rules: ['Your pawns are checkers: they move one square diagonally forward onto an empty square.', 'They capture by jumping diagonally forward over an adjacent enemy piece onto the empty square behind it.', 'They promote to a queen, rook, bishop or knight on the last rank. The other pieces are normal chess pieces, and checkmate wins.']}));

def('mega', chess({name: 'Mega Chess', house: true, W: 12, H: 12, castle: null,
  start: 'rlnabqkbcnlr/pppppppppppp/12/12/12/12/12/12/12/12/PPPPPPPPPPPP/RLNABQKBCNLR',
  pieces: pcs({L: L.camel, A: L.archbishop, C: L.chancellor, P: pawn({dbl: 3, to: ['Q', 'C', 'A', 'R', 'B', 'N', 'L']})}),
  blurb: 'A 12×12 board with archbishops, chancellors and camels joining the usual army.',
  rules: ['Each side adds an archbishop (bishop + knight), a chancellor (rook + knight) and two camels (long knights).', 'Pawns may move up to three squares on their first move.', 'There is no castling. Checkmate wins.']}));

def('giant', chess({name: 'Giant Chess', house: true, W: 10, H: 10, castle: null,
  start: 'rngbqkbgnr/pppppppppp/10/10/10/10/10/10/PPPPPPPPPP/RNGBQKBGNR',
  pieces: pcs({G: {n: 'Giant', v: 500, a: [A.ride(1, 0, {max: 2}), A.ride(1, 1, {max: 2})], img: 'K', sym: 'Gt'}, P: pawn({dbl: 3, to: ['Q', 'G', 'R', 'B', 'N']})}),
  blurb: 'A 10×10 board where each side has two giants that stride up to two squares in any direction.',
  rules: ['Each side has two giants. A giant moves like a queen, but at most two squares.', 'Pawns may move up to three squares on their first move. There is no castling. Checkmate wins.']}));

def('naval', chess({name: 'Naval Chess', house: true, W: 10, H: 8, castle: null, ui: {sea: true},
  start: 'rnbuqkubnr/pppppppppp/10/10/10/10/PPPPPPPPPP/RNBUQKUBNR',
  pieces: pcs({K: Object.assign({}, L.king, {n: 'Flagship'}), Q: Object.assign({}, L.queen, {n: 'Admiral'}), R: Object.assign({}, L.rook, {n: 'Battleship'}),
    B: Object.assign({}, L.bishop, {n: 'Cruiser'}), N: Object.assign({}, L.knight, {n: 'Destroyer'}), U: Object.assign({}, L.mastodon, {n: 'Submarine', sym: 'Sb'}),
    P: Object.assign(pawn({to: ['Q', 'R', 'B', 'N', 'U']}), {n: 'Frigate'})}),
  blurb: 'Two fleets clash on a 10×10 sea, with submarines that dive under one piece.',
  rules: ['A 10-file sea. The flagship is your king; admirals, battleships, cruisers and destroyers move like queens, rooks, bishops and knights.', 'Each side has two submarines: they move one or two squares in any straight line and may dive under a piece in the way.', 'Frigates are pawns. Sink the enemy flagship with checkmate.']}));

def('mastodon', chess({name: 'Mastodon Chess', house: true, W: 10, H: 8, castle: null,
  start: 'rmnbqkbnmr/pppppppppp/10/10/10/10/PPPPPPPPPP/RMNBQKBNMR',
  pieces: pcs({M: Object.assign({}, L.mastodon), P: pawn({to: ['Q', 'M', 'R', 'B', 'N']})}),
  blurb: 'A 10×8 board where each side gets two mastodons that stomp one or two squares in any direction.',
  rules: ['Each side has two mastodons. A mastodon moves one square in any direction, or jumps exactly two squares in a straight or diagonal line.', 'There is no castling. Checkmate wins.']}));

def('stealth', chess({name: 'Stealth Chess', house: true, ui: {stealth: true},
  hideForAI: (pos, G, me) => {
    const p = VX.clone(pos);
    for (let i = 0; i < 64; i++) { const q = p.b[i]; if (q && q.c !== me && q.t === 'N' && !nearEnemy(G, p, i, q.c)) p.b[i] = null; }
    return p;
  },
  blurb: 'Knights wear invisibility cloaks: you can only see enemy knights when they are right next to one of your pieces.',
  rules: ['Enemy knights are invisible unless they stand next to one of your pieces. The computer plays by the same rule.', 'If an invisible knight gives check, you are told you are in check.', 'Everything else is normal chess.']}));
function nearEnemy(G, pos, s, c) {
  for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const j = VX.step(G, s, d); if (j >= 0 && pos.b[j] && pos.b[j].c === 1 - c) return true; }
  return false;
}
VX.nearEnemy = nearEnemy;

def('seirawan', chess({name: 'Seirawan Chess (S-Chess)', pockets: true, noDrops: true, noPocketCapture: true, initPockets: [{H: 1, E: 1}, {H: 1, E: 1}],
  pieces: pcs({H: L.hawk, E: L.elephantS, P: pawn({to: ['Q', 'R', 'B', 'N', 'H', 'E']})}),
  pseudoFilter: (G, pos, ms, c) => {
    const pk = pos.pk[c], out = [];
    for (const m of ms) {
      out.push(m);
      if (m.f < 0) continue;
      const p = pos.b[m.f]; if (!p || p.m || G.rel(c, G.X[m.f], G.Y[m.f]) !== 0) continue;
      for (const g of ['H', 'E']) if (pk[g] > 0) out.push(Object.assign({}, m, {gate: g}));
    }
    return out;
  },
  after: (G, np, m) => { if (m.gate) { np.b[m.f] = {t: m.gate, c: m.castle ? np.b[m.t].c : np.turn, m: 1}; np.pk[np.turn] = Object.assign({}, np.pk[np.turn]); np.pk[np.turn][m.gate]--; } },
  blurb: 'Two extra pieces, the hawk and the elephant, wait in hand and enter by gating onto squares your pieces vacate.',
  rules: ['Each player has a hawk (bishop + knight) and an elephant (rook + knight) in hand.', 'When a piece on your back rank moves for the first time, you may place a hawk or elephant on the square it just left.', 'Pawns may promote to a hawk or elephant too. Checkmate wins.']}));

def('falconhunter', chess({name: 'Falcon-Hunter Chess', pockets: true, noPocketCapture: true, initPockets: [{F: 1, H: 1}, {F: 1, H: 1}],
  pieces: pcs({F: L.falcon, H: L.hunter, P: pawn({to: ['Q', 'R', 'B', 'N', 'F', 'H']})}),
  dropOk: (G, pos, t, i, c) => G.rel(c, G.X[i], G.Y[i]) === 0,
  blurb: 'A falcon and a hunter wait in hand and can be dropped onto any empty square of your back rank.',
  rules: ['Each side has a falcon and a hunter in hand. Instead of moving, you may drop one onto an empty square of your own back rank.', 'The falcon moves like a bishop going forward and like a rook going backward. The hunter is the opposite: rook forward, bishop backward.', 'Checkmate wins.']}));

def('quantum', chess({name: 'Quantum Chess', house: true, extraAtt: true,
  init: (G, pos, o) => {
    const r = o.rng || Math.random, opts = {Q: ['R', 'B', 'N'], R: ['Q', 'B', 'N'], B: ['Q', 'R', 'N'], N: ['Q', 'R', 'B']};
    const pairs = {};
    for (let i = 0; i < 64; i++) { const p = pos.b[i]; if (p && opts[p.t]) { const k = G.X[i] + ':' + p.t; if (!pairs[k]) pairs[k] = opts[p.t][Math.floor(r() * 3)]; pos.b[i] = Object.assign({}, p, {qp: pairs[k]}); } }
  },
  extraGen: (G, pos, c, out, opts) => {
    for (let s = 0; s < G.N; s++) {
      const p = pos.b[s]; if (!p || p.c !== c || !p.qp) continue;
      const tmp = {t: p.qp, c, m: p.m}, before = out.length;
      VX.genPiece(G, pos, s, tmp, c, out, opts);
      for (let k = before; k < out.length; k++) { out[k].as = p.qp; out[k].p = p.t; }
    }
  },
  after: (G, np, m, pos) => {
    if (m.drop) return;
    const i = m.t, p = np.b[i]; if (!p || !p.qp) return;
    np.b[i] = m.as ? {t: m.as, c: p.c, m: 1} : Object.assign({}, p, {qp: undefined});
  },
  blurb: 'Every piece except the king and pawns is in a superposition of two pieces. Moving it collapses it into whichever piece it moved as.',
  rules: ['Each queen, rook, bishop and knight carries a second, quantum identity (shown in the corner). It can move like either one.', 'The first time it moves, it collapses into the piece it moved as and stays that piece for the rest of the game.', 'A piece attacks with both identities until it collapses, so watch for hidden checks. Checkmate wins.']}));
})(typeof self !== 'undefined' ? self : globalThis);
