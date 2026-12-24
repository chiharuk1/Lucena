/* chess testing: variant definitions, part 3 (well-known variants added in 2026; each one is tagged isNew for the hub).
   Setups and rules follow the Chess Variant Pages, Wikipedia and the Fairy-Stockfish/pychess definitions. */
(function (root) {
'use strict';
const VX = root.VX, A = VX.A, L = VX.LIB, pawn = VX.pawn, pcs = VX.pcs, chess = VX.chess;
const def = (id, cfg) => VX.def(id, Object.assign(cfg, {isNew: true}));
const W1 = A.leap(1, 0), F1 = A.leap(1, 1), O4 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
const mk = (base, o) => Object.assign({}, base, o);

/* shared rules: campmate (a king on the far rank wins) and kings that may not face each other on an open line */
function camp(G, pos) {
  for (let x = 0; x < G.W; x++) {
    const a = pos.b[G.idx(x, G.H - 1)], z = pos.b[G.idx(x, 0)];
    if (a && a.t === 'K' && a.c === 0) return {winner: 0, reason: 'Campmate: the king reached the far rank'};
    if (z && z.t === 'K' && z.c === 1) return {winner: 1, reason: 'Campmate: the king reached the far rank'};
  }
  return null;
}
function faceOff(G, pos, s, p, c, out, opts) {
  for (const d of O4) {
    let t = s;
    for (;;) {
      t = VX.step(G, t, d); if (t < 0) break;
      const q = pos.b[t]; if (!q) continue;
      if (q.t === 'K' && q.c !== c && q.c >= 0) out.push(opts.att ? {f: s, t} : {f: s, t, p: 'K', cap: q});
      break;
    }
  }
}
/* a cannon that must hop over exactly one screen to move or capture, and never hops over or captures a cannon */
function hopCannon(G, pos, s, p, c, out, opts) {
  const b = pos.b;
  for (const d of O4) {
    let t = s, screen = false;
    for (;;) {
      t = VX.step(G, t, d); if (t < 0) break;
      const q = b[t];
      if (!screen) { if (q) { if (q.t === p.t) break; screen = true; } continue; }
      if (!q) { if (opts.att) out.push({f: s, t}); else if (!opts.caps) out.push({f: s, t, p: p.t, cap: null}); continue; }
      if (opts.att) out.push({f: s, t});
      else if (q.c !== c && q.c >= 0 && q.t !== p.t) out.push({f: s, t, p: p.t, cap: q});
      break;
    }
  }
}
const soldier = {n: 'Soldier', v: 150, a: [A.dirs([[0, 1], [1, 0], [-1, 0]])], img: 'P', sym: 'So', cw: 2};
/* moves like a queen, captures like something else */
const queenMover = (n, v, img, sym, caps) => ({n, v, img, sym, a: [A.ride(1, 0, {m: 1}), A.ride(1, 1, {m: 1})].concat(caps)});

/* ================= new pieces, same board ================= */
def('knightmate', chess({name: 'Knightmate', start: 'rmbqkbmr/pppppppp/8/8/8/8/PPPPPPPP/RMBQKBMR',
  pieces: {K: mk(L.king, {n: 'Royal knight', a: [A.leap(1, 2)], img: 'N', sym: 'K'}), Q: L.queen, R: L.rook, B: L.bishop,
    M: mk(L.commoner, {n: 'Mann', sym: 'M'}), P: pawn({to: ['Q', 'R', 'B', 'M']})},
  blurb: 'The knight is the royal piece and the kings are ordinary soldiers. Checkmate the enemy knight to win.',
  rules: ['Each side has one royal knight (marked K, on the king\'s square) and two manns (marked M, on the knights\' squares). A mann moves like a king but is not royal.',
    'The royal knight can be checked and checkmated. It castles with a rook exactly as a king does in chess.',
    'Pawns promote to a queen, rook, bishop or mann, never to a knight. Checkmate the royal knight to win.']}));

def('hoppelpoppel', chess({name: 'Hoppel-Poppel',
  pieces: pcs({N: mk(L.knight, {n: 'Knibis', v: 330, a: [A.leap(1, 2, {m: 1}), A.ride(1, 1, {c: 1})]}),
    B: mk(L.bishop, {n: 'Biskni', v: 320, a: [A.ride(1, 1, {m: 1}), A.leap(1, 2, {c: 1})]})}),
  blurb: 'Knights and bishops swap the way they capture: the knight captures like a bishop, the bishop like a knight.',
  rules: ['The knight (knibis) moves like a knight but captures like a bishop, along a diagonal.', 'The bishop (biskni) moves like a bishop but captures with a knight\'s jump.', 'Everything else is normal chess: castling, en passant, promotion (to these pieces too) and checkmate.']}));

def('coregal', chess({name: 'Coregal Chess', insufficient: false,
  castle: [{k: 4, kt: 6, r: 7, rt: 5}, {k: 4, kt: 2, r: 0, rt: 3}, {k: 3, kt: 5, r: 7, rt: 4}, {k: 3, kt: 1, r: 0, rt: 2}],
  pieces: pcs({Q: mk(L.queen, {royal: true, castle: true})}),
  result: (G, pos) => pos.b.every(p => !p || p.t === 'K') ? {winner: -1, reason: 'Only kings are left'} : null,
  blurb: 'The queen is royal too: it can be checked and checkmated just like the king.',
  rules: ['Kings and queens are both royal. You may not leave either one attacked, and a checkmated queen loses the game like a checkmated king.',
    'A pawn that promotes to a queen gives you another royal queen, so underpromotion is often wiser.',
    'Kings and queens may both castle, long and short, under the usual rules: the queen moves two squares towards an unmoved rook, which jumps to her other side.']}));

def('andernach', chess({name: 'Andernach Chess',
  after: (G, np, m) => {
    if (!m.cap || m.p === 'K' || m.f < 0) return;
    const p = np.b[m.t]; if (!p) return;
    const c = 1 - p.c;
    np.b[m.t] = {t: p.t, c, m: G.defs[p.t] && G.defs[p.t].pawn && G.rel(c, G.X[m.t], G.Y[m.t]) === 1 ? 0 : 1};
  },
  blurb: 'Every piece that captures changes colour and joins the other side. Only the king stays loyal.',
  rules: ['When a piece other than the king makes a capture, it changes colour on the square where it captured.', 'A pawn that captures on the last rank promotes first and then changes colour.', 'Quiet moves are normal. A capture that would leave your own king in check (for example because your piece changes sides) is illegal. Checkmate wins.']}));

def('chigorin', chess({name: 'Chigorin Chess', start: 'rbbqkbbr/pppppppp/8/8/8/8/PPPPPPPP/RNNCKNNR',
  pieces: pcs({C: L.chancellor, P: pawn({to: (G, pos, c) => c ? ['Q', 'R', 'B'] : ['C', 'R', 'N']})}),
  blurb: 'Knights against bishops: White has four knights and a chancellor, Black four bishops and a queen.',
  rules: ['White has knights on b1, c1, f1 and g1 and a chancellor (rook + knight) on d1. Black has bishops on b8, c8, f8 and g8 and a queen.', 'Pawns promote only to pieces of their own army: White to a chancellor, rook or knight; Black to a queen, rook or bishop.', 'Everything else is normal chess, including castling. Checkmate wins.']}));

/* ================= new setups ================= */
def('upsidedown', chess({name: 'Upside-Down Chess', start: 'RNBKQBNR/PPPPPPPP/8/8/8/8/pppppppp/rnbkqbnr', castle: null, kingCentral: true,
  pieces: pcs({P: pawn({dbl: false})}),
  blurb: 'The armies swap ends of the board: every pawn starts one step from promotion, blocked only by its own pieces.',
  rules: ['White\'s pieces start on the 8th rank with the pawns on the 7th; Black\'s start on the 1st rank with pawns on the 2nd. Pawns still move towards the far side.', 'A pawn promotes as soon as the square in front of it (or a capture square) is open, so clear a path for it.', 'There is no castling and no double step. Checkmate wins.']}));

def('peasant', chess({name: "Peasants' Revolt", start: '1nn1k1n1/4p3/8/8/8/8/PPPPPPPP/4K3', castle: null,
  blurb: 'Eight peasants rise against the palace: White has a king and eight pawns, Black a king, three knights and one pawn.',
  rules: ['White: king on e1 and pawns on a2 to h2. Black: king on e8, knights on b8, c8 and g8, and a pawn on e7.', 'Normal chess rules apply, including promotion. Checkmate wins.']}));

def('pawnsgame', chess({name: 'Pawns Game', start: '8/pppppppp/8/8/8/8/PPPPPPPP/8', check: false, castle: null, stalemate: 'loss', insufficient: false,
  pieces: {P: pawn({to: ['Q']}), Q: L.queen},
  result: (G, pos) => { for (const p of pos.b) if (p && p.t === 'Q') return {winner: p.c, reason: 'First to promote'}; return null; },
  quick: (G, pos) => { for (const p of pos.b) if (p && p.t === 'Q') return {winner: p.c}; return null; },
  eval: (G, pos, me) => { let s = 0; for (let i = 0; i < G.N; i++) { const p = pos.b[i]; if (p && p.t === 'P') { const r = G.rel(p.c, G.X[i], G.Y[i]); s += (p.c === me ? 1 : -1) * r * r * 5; } } return s; },
  blurb: 'Only the pawns are on the board. The first player to promote a pawn wins.',
  rules: ['Each side has just its eight pawns. They move and capture as usual, with double steps and en passant.', 'The first player to get a pawn to the last rank (it becomes a queen) wins at once.', 'A player who cannot make a move loses.']}));

def('threekings', chess({name: 'Three Kings', start: 'knbqkbnk/pppppppp/8/8/8/8/PPPPPPPP/KNBQKBNK', check: false, castle: null, insufficient: false,
  lostIf: (G, np, c) => VX.countType(G, np, c, 'K') < 3, lostReason: 'A king was captured',
  blurb: 'Each side has three kings and there is no check. Capture any one enemy king to win.',
  rules: ['The rooks are replaced by kings, so each side has three kings and no rooks.', 'There is no check or checkmate: kings may move into danger and be captured.', 'Capturing any one of the opponent\'s kings wins the game. Pawns promote as usual.']}));

def('placement', chess({name: 'Placement Chess', start: '8/pppppppp/8/8/8/8/PPPPPPPP/8', pockets: true, noPocketCapture: true,
  initPockets: [{K: 1, Q: 1, R: 2, B: 2, N: 2}, {K: 1, Q: 1, R: 2, B: 2, N: 2}],
  dropOk: (G, pos, t, i, c) => {
    if (G.rel(c, G.X[i], G.Y[i]) !== 0) return false;
    if (t === 'B') for (let j = 0; j < G.N; j++) { const q = pos.b[j]; if (q && q.c === c && q.t === 'B' && (G.X[j] + G.Y[j]) % 2 === (G.X[i] + G.Y[i]) % 2) return false; }
    return true;
  },
  dropMoved: () => 0,
  pseudoFilter: (G, pos, ms, c) => Object.keys(pos.pk[c]).length ? ms.filter(m => m.drop) : ms,
  legalFilter: (G, pos, ms) => ms.filter(m => !m.drop || placeable(G, m._np, pos.turn)),
  blurb: 'Pre-chess: the back ranks start empty and the players take turns placing their pieces before the game begins.',
  rules: ['Only the pawns start on the board. Players take turns placing one piece from their hand on any empty square of their own back rank, White first, until every piece is placed.', 'Your two bishops must stand on opposite-coloured squares, so you cannot place a piece where it would leave your second bishop no square of the right colour.', 'Then normal chess begins. You may castle only if the king and that rook ended up on their usual squares (e1 with a1 or h1).']}));
/* can the rest of the hand still be placed, with the bishops on opposite colours? */
function placeable(G, pos, c) {
  const pk = pos.pk[c], y = c === 0 ? 0 : G.H - 1, free = [0, 0]; let placedB = -1;
  for (let x = 0; x < G.W; x++) { const q = pos.b[G.idx(x, y)]; if (!q) free[(x + y) % 2]++; else if (q.c === c && q.t === 'B') placedB = (x + y) % 2; }
  const nb = pk.B || 0;
  if (nb === 2) return free[0] >= 1 && free[1] >= 1;
  if (nb === 1) return placedB < 0 ? free[0] + free[1] >= 1 : free[1 - placedB] >= 1;
  return true;
}

def('jesonmor', {name: 'Jeson Mor', W: 9, H: 9, check: false, insufficient: false, castle: null,
  pieces: {N: mk(L.knight, {v: 300})}, start: 'nnnnnnnnn/9/9/9/9/9/9/9/NNNNNNNNN', marks: [[4, 4, 'hill']],
  result: (G, pos) => {
    if (pos.last && pos.last.f === G.idx(4, 4)) return {winner: 1 - pos.turn, reason: 'Left the centre square'};
    for (let c = 0; c < 2; c++) if (!VX.piecesOf(G, pos, c)) return {winner: 1 - c, reason: 'Captured every knight'};
    return null;
  },
  quick: (G, pos) => pos.last && pos.last.f === G.idx(4, 4) ? {winner: 1 - pos.turn} : null,
  eval: (G, pos, me) => { const p = pos.b[G.idx(4, 4)]; return p ? (p.c === me ? 60 : -60) : 0; },
  blurb: 'Mongolian knights-only game on a 9×9 board: be the first to ride into the centre square and out again.',
  rules: ['Each side has nine knights on its first rank. They move and capture like chess knights.', 'You win by moving a knight onto the centre square e5 and then, on a later turn, moving it off again. A knight standing on e5 can be captured.', 'You also win by capturing all of your opponent\'s knights.']});

/* ================= 10-file boards ================= */
def('gothic', chess({name: 'Gothic Chess', W: 10, H: 8, start: 'rnbqckabnr/pppppppppp/10/10/10/10/PPPPPPPPPP/RNBQCKABNR',
  castle: [{k: 5, kt: 8, r: 9, rt: 7}, {k: 5, kt: 2, r: 0, rt: 3}],
  pieces: pcs({A: L.archbishop, C: L.chancellor, P: pawn({to: ['Q', 'C', 'A', 'R', 'B', 'N']})}),
  blurb: 'Ed Trice\'s 10×8 chess with an archbishop and a chancellor, arranged so that every pawn starts protected.',
  rules: ['The back rank is R N B Q C K A B N R: the chancellor (rook + knight) stands on e1 and the archbishop (bishop + knight) on g1.', 'Castling moves the king three squares towards the rook (to i1 or c1); the rook lands on the square the king crossed.', 'Pawns may also promote to an archbishop or chancellor. Checkmate wins.']}));

def('embassy', chess({name: 'Embassy Chess', W: 10, H: 8, start: 'rnbqkmcbnr/pppppppppp/10/10/10/10/PPPPPPPPPP/RNBQKMCBNR',
  castle: [{k: 4, kt: 7, r: 9, rt: 6}, {k: 4, kt: 1, r: 0, rt: 2}],
  pieces: pcs({M: mk(L.chancellor, {n: 'Marshal', sym: 'M'}), C: mk(L.archbishop, {n: 'Cardinal', sym: 'C'}), P: pawn({to: ['Q', 'M', 'C', 'R', 'B', 'N']})}),
  blurb: 'Kevin Hill\'s 10×8 chess: a marshal and a cardinal slot in beside the king of the normal army.',
  rules: ['The back rank is R N B Q K M C B N R. The marshal moves like a rook or a knight; the cardinal like a bishop or a knight.', 'Castling moves the king three squares towards the rook (to h1 or b1); the rook lands on the square the king crossed.', 'Pawns may also promote to a marshal or cardinal. Checkmate wins.']}));

const cannon = {n: 'Cannon', v: 450, a: [A.cannon(1, 0)], img: 'cannon', cw: 1};
def('shako', chess({name: 'Shako', W: 10, H: 10, castleRank: 1,
  start: 'c8c/ernbqkbnre/pppppppppp/10/10/10/10/PPPPPPPPPP/ERNBQKBNRE/C8C',
  castle: [{k: 5, kt: 7, r: 8, rt: 6}, {k: 5, kt: 3, r: 1, rt: 4}],
  pieces: pcs({E: {n: 'Elephant', v: 280, a: [F1, A.leap(2, 2)], img: 'B', sym: 'El'}, C: cannon, P: pawn({to: ['Q', 'R', 'B', 'N', 'C', 'E']})}),
  blurb: 'Jean-Louis Cazaux\'s 10×10 chess, adding Xiangqi cannons and jumping elephants to the usual army.',
  rules: ['The usual army stands on the 2nd rank with elephants in its corners; cannons sit on the corner squares behind, and pawns start on the 3rd rank (they may still step two at first).', 'The cannon moves like a rook but captures by jumping over exactly one piece of either colour. The elephant moves one or two squares diagonally and may jump over the first square.', 'Castling happens on the 2nd rank: the king moves two squares towards the rook. Pawns promote on the 10th rank to a queen, rook, bishop, knight, cannon or elephant. Checkmate wins.']}));

/* ================= asymmetric armies ================= */
def('spartan', chess({name: 'Spartan Chess', start: 'lgkcckwl/hhhhhhhh/8/8/8/8/PPPPPPPP/RNBQKBNR', noRoyalCapture: true,
  pieces: pcs({P: pawn({ep: false}),
    H: {n: 'Hoplite', v: 100, pawn: true, img: 'P', a: [A.dirs([[1, 1], [-1, 1]], 'leap', {m: 1}), A.dirs([[2, 2], [-2, 2]], 'leap', {m: 1, init: 1}), A.dirs([[0, 1]], 'leap', {c: 1})],
      promo: {zone: 1, to: (G, pos, c) => VX.countType(G, pos, c, 'K') < 2 ? ['G', 'W', 'L', 'C', 'K'] : ['G', 'W', 'L', 'C']}},
    L: {n: 'Lieutenant', v: 320, a: [F1, A.leap(2, 2), A.leap(1, 0, {dir: 's', m: 1})], img: 'B', sym: 'Lt'},
    G: {n: 'General', v: 750, a: [A.ride(1, 0), F1], img: 'Q', sym: 'Gn', cw: 1},
    W: mk(L.archbishop, {n: 'Warlord', sym: 'Wl'}),
    C: {n: 'Captain', v: 300, a: [W1, A.leap(2, 0)], img: 'R', sym: 'Cp'}}),
  inCheck: (G, pos, c) => {
    const r = VX.royalSquares(G, pos, c); if (!r.length) return false;
    const a = VX.attackSet(G, pos, c);
    return r.length > 1 ? r.every(i => a.has(i)) : r.some(i => a.has(i));
  },
  blurb: 'The Persians (White, normal army) against the Spartans (Black), who have two kings and a whole new set of warriors.',
  rules: ['Spartans: two kings, two lieutenants (Lt: one or two squares diagonally, jumping, or one square sideways without capturing), a general (Gn: rook + king), a warlord (Wl: bishop + knight) and two captains (Cp: one or two squares straight, jumping).',
    'Hoplites (Spartan pawns) move one square diagonally forward, or two on their first move (jumping), and capture one square straight ahead. They promote to any Spartan piece, and to a king only when one king is left.',
    'While both Spartan kings stand, one may be attacked or even captured; attacking both at once is "duple check" and must be answered. The last king is checked and mated normally.',
    'There is no en passant. Only the Persians can castle. Checkmate wins for either side.']}));

const ordaPawn = Object.assign(pawn({dbl: false, to: ['Q', 'H']}), {ep: true});
def('orda', chess({name: 'Orda Chess', start: 'lhaykahl/8/oooooooo/8/8/8/PPPPPPPP/RNBQKBNR',
  pieces: pcs({P: pawn({to: ['Q', 'H']}), O: ordaPawn,
    L: {n: 'Lancer', v: 450, a: [A.leap(1, 2, {m: 1}), A.ride(1, 0, {c: 1})], img: 'R', sym: 'La'},
    H: mk(L.centaur, {n: 'Kheshig', v: 600, sym: 'Kh'}),
    A: {n: 'Horse archer', v: 400, a: [A.leap(1, 2, {m: 1}), A.ride(1, 1, {c: 1})], img: 'B', sym: 'Ar'},
    Y: {n: 'Yurt', v: 250, a: [F1, A.dirs([[0, 1]])], img: 'K', sym: 'Yu'}}),
  result: camp, quick: camp,
  blurb: 'The Kingdom (White) against the Orda (Black), a horde of horsemen that move like knights but capture in other ways.',
  rules: ['Orda pieces: lancers (La) move like knights and capture like rooks; horse archers (Ar) move like knights and capture like bishops; kheshigs (Kh) move like a king or a knight; the yurt (Yu) steps one square diagonally or straight forward.',
    'Orda pawns start on the 6th rank and never make a double step. Pawns on both sides promote only to a queen or a kheshig. The Orda cannot castle.',
    'Checkmate wins. Campmate also wins: bring your king safely to the far rank.']}));

def('synochess', chess({name: 'Synochess', start: 'rneakenr/8/1c4c1/1ss2ss1/8/8/PPPPPPPP/RNBQKBNR', pockets: true, noPocketCapture: true,
  initPockets: [{}, {S: 2}], stalemate: 'loss', perpetual: true,
  pieces: pcs({K: mk(L.king, {gen: faceOff}),
    E: {n: 'Elephant', v: 250, a: [F1, A.leap(2, 2)], img: 'B', sym: 'El'},
    A: mk(L.commoner, {n: 'Advisor', v: 280, sym: 'Ad'}),
    C: {n: 'Cannon', v: 350, a: [], gen: hopCannon, img: 'cannon', cw: 1},
    S: soldier}),
  moveOk: (G, pos, m, c) => !(m.castle && c === 1),
  dropOk: (G, pos, t, i, c) => c === 1 && G.Y[i] === 4,
  result: camp, quick: camp,
  blurb: 'Chess against Xiangqi: the Kingdom (White) faces the Dynasty (Black) with cannons, elephants and two soldiers in reserve.',
  rules: ['Dynasty pieces: chariots (rooks) and knights as in chess; elephants (El) move one or two squares diagonally, jumping; advisors (Ad) move like a king but are not royal; soldiers (So) step one square forward or sideways and never promote.',
    'Cannons move and capture only by jumping over exactly one piece along a line, and can neither jump over nor capture another cannon.',
    'The Dynasty starts with two soldiers in hand, which it may drop on any empty square of the 5th rank. The Dynasty cannot castle.',
    'The two kings may never face each other on an open file or rank. Checkmate or campmate (king safely on the far rank) wins; stalemate loses; perpetual check loses for the checking side.']}));

def('empire', chess({name: 'Empire Chess', start: 'rnbqkbnr/pppppppp/8/8/8/IIISSIII/8/TECDKCET', stalemate: 'loss', repetition: 'loss',
  pieces: pcs({K: mk(L.king, {gen: faceOff}), P: pawn({to: ['Q']}), I: Object.assign(pawn({dbl: false, to: ['Q']}), {ep: true}),
    T: queenMover('Siege tower', 650, 'R', 'To', [A.ride(1, 0, {c: 1})]),
    E: queenMover('Eagle', 600, 'N', 'Ea', [A.leap(1, 2, {c: 1})]),
    C: queenMover('Cardinal', 550, 'B', 'Cd', [A.ride(1, 1, {c: 1})]),
    D: queenMover('Duke', 450, 'K', 'Du', [A.leap(1, 0, {c: 1}), A.leap(1, 1, {c: 1})]),
    S: soldier}),
  result: camp, quick: camp,
  blurb: 'The Empire (White) brings pieces that all move like queens but capture like rooks, knights, bishops or kings.',
  rules: ['Empire pieces move like a queen but capture differently: the siege tower (To) captures like a rook, the eagle (Ea) like a knight, the cardinal (Cd) like a bishop and the duke (Du) like a king. Soldiers (So) step one square forward or sideways.',
    'Imperial pawns start on the 3rd rank and never make a double step. Pawns on both sides promote only to a queen. Only Black can castle.',
    'The kings may never face each other on an open file or rank.',
    'Checkmate or campmate (king safely on the far rank) wins. Stalemate loses, and so does repeating a position for the third time.']}));

/* ================= hub order: slot the new games in by popularity ================= */
const put = (after, ...ids) => { const k = VX.ORDER.indexOf(after); VX.ORDER.splice(k < 0 ? VX.ORDER.length : k + 1, 0, ...ids); };
put('shogi', 'knightmate');
put('seirawan', 'placement');
put('dice', 'spartan', 'orda', 'synochess', 'empire');
put('grand', 'gothic', 'embassy');
put('hexagonal', 'shako');
put('raumschach', 'jesonmor');
put('extinction', 'threekings');
put('pocketknight', 'coregal', 'hoppelpoppel');
put('kamikaze', 'andernach');
put('maharajah', 'peasant', 'pawnsgame', 'upsidedown', 'chigorin');
})(typeof self !== 'undefined' ? self : globalThis);
