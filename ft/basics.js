/* ================= learn by playing (#basics) =================
   Fourteen short lessons: the coach explains while the pieces move by themselves, then you move them. After the last one
   comes a whole game. Lessons that only need one or two pieces use a small board of their own (mini), because chess.js wants
   both kings; the rest use chess.js. Effects are drawn on one canvas over the board and stop as soon as nothing is left to draw. */
(() => {
'use strict';
const $ = id => document.getElementById(id), KEY = 'ch.basics', F = 'abcdefgh';
const st = Object.assign({done:{}, won:false, played:false, g:''}, store.get(KEY, {}) || {}); if (!st.done || typeof st.done !== 'object') st.done = {};
const save = () => store.set(KEY, st);
const calm = () => motionOff();
const sqn = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8 ? F[x] + (y + 1) : null, X = s => F.indexOf(s[0]), Y = s => +s[1] - 1;

/* ---------- the small board ---------- */
const ROOKW = [[1, 0], [-1, 0], [0, 1], [0, -1]], BISHW = [[1, 1], [1, -1], [-1, 1], [-1, -1]], KNW = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const read = p => { const o = {}; p.split(/[ ,]+/).filter(Boolean).forEach(t => { o[t.slice(1)] = {type:t[0].toLowerCase(), color:t[0] < 'a' ? 'w' : 'b'}; }); return o; };
function reach(o, s, attack){   // squares a piece goes to (attack: squares it hits, own pieces included)
  const p = o[s], x = X(s), y = Y(s), out = []; if (!p) return out;
  const put = q => { if (!q) return false; const t = o[q]; if (!t || attack || t.color !== p.color) out.push(q); return !t; };
  if (p.type === 'p') {
    const d = p.color === 'w' ? 1 : -1;
    [-1, 1].forEach(k => { const q = sqn(x + k, y + d); if (q && (attack || (o[q] && o[q].color !== p.color))) out.push(q); });
    if (!attack) { const a = sqn(x, y + d), b = sqn(x, y + 2 * d); if (a && !o[a]) { out.push(a); if (y === (d > 0 ? 1 : 6) && !o[b]) out.push(b); } }
    return out;
  }
  if (p.type === 'n') { KNW.forEach(([a, b]) => put(sqn(x + a, y + b))); return out; }
  if (p.type === 'k') { ROOKW.concat(BISHW).forEach(([a, b]) => put(sqn(x + a, y + b))); return out; }
  (p.type === 'r' ? ROOKW : p.type === 'b' ? BISHW : ROOKW.concat(BISHW)).forEach(([a, b]) => { for (let k = 1; put(sqn(x + a * k, y + b * k)); k++); });
  return out;
}
const hitters = (o, s, c) => Object.keys(o).filter(q => o[q].color === c && reach(o, q, true).includes(s));
function mini(place){
  const o = read(place); let n = 0;
  const king = c => Object.keys(o).find(q => o[q].type === 'k' && o[q].color === c), hit = c => { const k = king(c); return !!k && hitters(o, k, c === 'w' ? 'b' : 'w').length > 0; };
  const safe = (a, b) => { const c = o[a].color, q = Object.assign({}, o); q[b] = q[a]; delete q[a]; const k = Object.keys(q).find(s => q[s].type === 'k' && q[s].color === c); return !k || !hitters(q, k, c === 'w' ? 'b' : 'w').length; };
  const G = {mini:true, o, get:s => o[s] || null, turn:() => hit('b') ? 'b' : 'w', in_check:() => hit('b') || hit('w'), in_checkmate:() => false, game_over:() => false,
    fen(){ let h = ''; for (let y = 7; y >= 0; y--) { let e = 0; for (let x = 0; x < 8; x++) { const p = o[sqn(x, y)]; if (p) { h += (e || '') + (p.color === 'w' ? p.type.toUpperCase() : p.type); e = 0; } else e++; } h += (e || '') + (y ? '/' : ''); } return `${h} w - - 0 ${n + 1}`; },
    moves(q){ const a = []; (q && q.square ? [q.square] : Object.keys(o)).forEach(s => { const p = o[s]; if (!p || p.color !== 'w') return;
      reach(o, s).forEach(t => { if (!safe(s, t)) return; const cap = o[t] && o[t].type, m = {from:s, to:t, color:'w', piece:p.type, captured:cap, flags:cap ? 'c' : 'n', san:(p.type === 'p' ? cap ? s[0] + 'x' : '' : p.type.toUpperCase() + (cap ? 'x' : '')) + t};
        if (p.type === 'p' && t[1] === '8') 'qrbn'.split('').forEach(k => a.push(Object.assign({}, m, {promotion:k, san:m.san + '=' + k.toUpperCase()}))); else a.push(m); }); });
      return q && q.verbose ? a : a.map(m => m.san); },
    move(m){ const c = G.moves({square:m.from, verbose:true}).find(k => k.to === m.to && (!k.promotion || k.promotion === (m.promotion || 'q'))); if (!c) return null; G.raw(m.from + m.to + (c.promotion ? '=' + c.promotion : '')); return c; },
    raw(u){ const a = u.slice(0, 2), b = u.slice(2, 4), p = o[a], cap = o[b]; delete o[a]; o[b] = /=/.test(u) ? {type:u.split('=')[1][0], color:p.color} : p; const x = u.match(/x(..)$/); if (x) delete o[x[1]]; n++; return cap; }};
  return G;
}

/* ---------- lessons ----------
   see: what the coach shows, {p: pieces, m: moves, t: caption, hot: [square whose reach lights up], mark}.
   In see, a move that starts with ? is a premove (blue squares); ! takes it off again because it is no longer possible.
   do:  what you do. p (mini) or f (FEN), stars to collect, or go: take | best | check | out | mate | castle | promo | passant,
        or b: Black's moves, one after the other, with a premove to a star before each (set: one that is already there; ms: Black's time). */
const L = [
  {k:'pawn', t:'The pawn', see:[
    {p:'Pe2', m:['e2e3', 'e3e4', 'e4e5'], t:'One square at a time, straight ahead'}, {p:'Pc2 Pf2', m:['c2c4', 'f2f4'], t:'Two squares, only on its first move'}, {p:'Pd4 pd5 pe5', m:['d4e5'], t:'It captures diagonally'}],
    do:[{p:'Pe2', s:['e5'], t:'Bring the pawn to the star.'}, {p:'Pb2 pc5', go:'take', t:'Capture the black pawn. Pawns capture diagonally.'}, {p:'Pf2 pf4 pe4', s:['e5'], t:'The pawn is blocked in front. Find another way to the star.'}]},
  {k:'rook', t:'The rook', see:[{p:'Ra1', m:['a1a8', 'a8h8', 'h8h1'], t:'Straight lines, as far as it likes', hot:1}, {p:'Rc3 pc7 Pf3', m:['c3e3', 'e3e7', 'e7c7'], t:'It stops at its own pieces and captures the others'}],
    do:[{p:'Ra1', s:['a7', 'h7'], t:'Collect both stars.'}, {p:'Re1 Pe4', s:['b1', 'b8', 'e8'], t:'Collect all three stars.'}, {p:'Ra1 Pa3 Pc1', s:['b6', 'g6', 'g2'], t:'Two of your own pieces are in the way. Go around them.'}]},
  {k:'bishop', t:'The bishop', see:[{p:'Bc1', m:['c1g5', 'g5d8', 'd8a5'], t:'Diagonals, as far as it likes', hot:1}, {p:'Bc1 Bf1', m:['c1h6', 'f1a6', 'h6f8', 'a6c8'], t:'Each one keeps to its own colour'}],
    do:[{p:'Bc1', s:['h6', 'f8'], t:'Collect both stars.'}, {p:'Bf1', s:['b5', 'e8', 'h5'], t:'Collect all three stars.'}, {p:'Bg2 Pe4 Pf1', s:['c8', 'a6', 'd3'], t:'Your own pawn blocks the long diagonal. Find another way.'}]},
  {k:'queen', t:'The queen', see:[{p:'Qd1', m:['d1d5', 'd5g8', 'g8a8', 'a8e4'], t:'Rook and bishop in one piece', hot:1}],
    do:[{p:'Qd1', s:['d7', 'h3'], t:'Collect both stars.'}, {p:'Qa1', s:['h8', 'h2', 'b8'], t:'Collect all three stars.'}, {p:'Qe1 Pe3 Pd2', s:['h4', 'd8', 'a5'], t:'Three stars, three moves. Can you do it?'}]},
  {k:'king', t:'The king', see:[{p:'Ke4', m:['e4e5', 'e5d6', 'd6c6'], t:'One square, in any direction', hot:1}, {p:'Kc3 rd8', m:['c3c4', 'c4c5'], t:'He may never step onto an attacked square', beam:['d8', 'd1']}],
    do:[{p:'Ke1', s:['e4'], t:'Walk the king to the star.'}, {p:'Kc2 rd8', s:['b5'], t:'The black rook guards a whole column. Stay off it.'}, {p:'Kg1 rf5 bh6', go:'take', only:['f5'], t:'Nobody protects that rook. Walk up to it and capture it.'}]},
  {k:'knight', t:'The knight', see:[{p:'Nb1', m:['b1c3', 'c3d5', 'd5f6'], t:'Two squares, then one to the side', hot:1}, {p:'Ng1 Pe2 Pf2 Pg2 Ph2 Rh1 Bf1', m:['g1f3', 'f3e5'], t:'It jumps over everything in between'}],
    do:[{p:'Nb1', s:['c3', 'd5'], t:'Collect both stars.'}, {p:'Ng1 Pe2 Pf2 Pg2 Ph2', s:['f3', 'g5', 'e6'], t:'Jump out and collect the stars.'}, {p:'Nd4', s:['d5'], t:'Right next door, but it takes three jumps.'}]},
  {k:'capture', t:'Capturing', worth:true, see:[{p:'Rd1 nd6 bh6', m:['d1d6', 'd6h6'], t:'Land on a piece to capture it'}, {p:'Pe4 qd5', m:['e4d5'], t:'Even a pawn can take a queen'}],
    do:[{p:'Rb1 pb6 nf6 rf2', go:'take', t:'Capture all three black pieces.'}, {p:'Qd1 pd5 rg8 ng2 bc6', go:'take', t:'Capture all four. Plan the order first.'}, {p:'Nd4 qc6 pe6 bf5', go:'best', t:'You get one capture. Take the piece that’s worth the most.'}]},
  {k:'check', t:'Check', see:[{p:'Rd1 Kg1 ke8', m:['d1e1'], t:'The rook attacks the king. That’s check'}, {p:'Re1 Kg1 ke8', m:['e8d7'], t:'First answer: move the king'}, {p:'Re1 Kg1 ke8 bd6', m:['d6e7'], t:'Second answer: block the attack'}, {p:'Re1 Kg1 ke8 bc3', m:['c3e1'], t:'Third answer: capture the attacker'}],
    do:[{f:'4k3/8/8/8/8/8/3R4/6K1 w - - 0 1', go:'check', t:'Give check with the rook.'}, {f:'6k1/8/8/3N4/8/8/8/6K1 w - - 0 1', go:'check', t:'Now give check with the knight.'},
      {f:'6k1/8/8/8/8/8/6PP/r5K1 w - - 0 1', go:'out', t:'You’re in check. Move your king to safety.'}, {f:'4r1k1/8/8/8/8/8/3P1P2/3QKB2 w - - 0 1', go:'out', t:'In check again, and the king can’t move. Block it.'}, {f:'6k1/8/8/B7/8/8/6PP/4r2K w - - 0 1', go:'out', t:'This time, capture the attacker.'}]},
  {k:'mate', t:'Checkmate', see:[{p:'Re1 Kg1 kg8 pf7 pg7 ph7', m:['e1e8'], t:'In check, and nowhere to go', end:'mate'}, {p:'Ra7 Rb1 Kg1 kh8', m:['b1b8'], t:'Two rooks work together', end:'mate'}, {p:'Kg6 Qa7 kg8', m:['a7g7'], t:'The king protects his queen', end:'mate'}],
    do:[{f:'6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', go:'mate', t:'White to move. Checkmate in one.'}, {f:'7k/R7/8/8/8/8/1R6/6K1 w - - 0 1', go:'mate', t:'Finish it with the two rooks.'}, {f:'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4', go:'mate', t:'This one comes from a real game. Checkmate in one.'}]},
  {k:'stale', t:'Stalemate', see:[{p:'Qg3 Kc1 kh8', m:['g3g6'], t:'No legal move, but no check either. A draw', end:'stale'}, {p:'Qg3 Kf6 kh8', m:['g3g7'], t:'With check at the end, it’s a win', end:'mate'}],
    do:[{f:'7k/8/5K2/8/8/8/6Q1/8 w - - 0 1', go:'mate', t:'Checkmate in one. Don’t stalemate him.'}, {f:'k7/8/1K6/8/8/8/2Q5/8 w - - 0 1', go:'mate', t:'Once more. One move wins, another only draws.'}]},
  {k:'castle', t:'Castling', see:[{p:'Ke1 Rh1 Pf2 Pg2 Ph2', m:['e1g1+h1f1'], t:'The short side'}, {p:'Ke1 Ra1 Pa2 Pb2 Pc2', m:['e1c1+a1d1'], t:'The long side'}],
    do:[{f:'4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', go:'castle', t:'Castle. Move the king two squares towards the rook.'}, {f:'4k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1', go:'castle', t:'Now castle on the long side.'}, {f:'4kr2/8/8/8/8/8/PPP3PP/R3K2R w KQ - 0 1', go:'castle', t:'The black rook guards a square the king would cross. Castle on the other side.'}]},
  {k:'promo', t:'Promotion', see:[{p:'Pe6', m:['e6e7', 'e7e8=q'], t:'At the far end, a pawn becomes a new piece'}, {p:'Pb7 nb8 rc8', m:['b7c8=q'], t:'It can capture and promote in one move'}],
    do:[{p:'Pc5', go:'promo', t:'Walk the pawn to the last row and pick a piece.'}, {p:'Pd7 nd8 re8', go:'promo', t:'The way ahead is blocked. Capture your way in.'}]},
  {k:'passant', t:'En passant', see:[{p:'Pe5 pd7', m:['d7d5', 'e5d6xd5'], t:'Take it as if it had moved only one square', ghost:'d6'}],
    do:[{f:'4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1', pre:'d7d5', go:'passant', t:'Capture the pawn that just passed yours.'}, {f:'4k3/7p/8/5pP1/8/8/8/4K3 b - - 0 1', pre:'h7h5', go:'passant', t:'Two pawns stand beside yours, but only one has just moved. Capture that one.'}]},
  {k:'premove', t:'Premoves', ask:true, see:[{p:'Ng1 Kg2 ke8 pd7', m:['?g1f3', 'd7d5', 'g1f3'], t:'Set your move while Black is thinking'}, {p:'Rd1 Kg1 ke8 pa7', m:['?d1d5', 'a7a5', 'd1d5'], t:'It’s played the moment Black has moved'}, {p:'Nd4 Kg1 ke8 pe5', m:['?d4f5', 'e5d4', '!'], t:'If it’s no longer possible, nothing happens'}],
    do:[{f:'4k3/pppp4/8/8/8/8/8/4K1N1 b - - 0 1', b:['d7d5'], s:['f3'], t:'Black is thinking. Send your knight to the star now.'},
      {f:'4k3/ppp5/8/8/8/8/5PPP/R5K1 b - - 0 1', b:['c7c5'], set:'g2g4', s:['a7'], t:'A pawn move is already set. Tap an empty square to cancel it, then send the rook to the star.'},
      {f:'k7/8/8/8/6P1/8/8/6K1 b - - 0 1', b:['a8b8', 'b8a8', 'a8b8'], s:['g5', 'g6', 'g7'], one:true, ms:4500, t:'Now against the clock. Set the next pawn step before Black’s time is up, three times.'}]}
];
const N = L.length, START = 'Ra1 Nb1 Bc1 Qd1 Ke1 Bf1 Ng1 Rh1 ' + [...F].map(f => `P${f}2 p${f}7`).join(' ') + ' ra8 nb8 bc8 qd8 ke8 bf8 ng8 rh8';
const SHOW = {p:START, m:['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1+h1f1', 'g8f6', 'd2d3', 'd7d6'], t:'', drop:true};
const PTS = {p:1, n:3, b:3, r:5, q:9};

/* ---------- effects ---------- */
const GOLD = '244,205,140', WARM = '255,240,214', RED = '255,84,72', COOL = '150,196,255';
const FX = (() => {
  let cv, c, list = [], raf = 0, u = 0, stars = null, ro;
  function mount(){
    if (cv) return; const w = $('frame').querySelector('.bwrap');
    cv = document.createElement('canvas'); cv.id = 'bl-fx'; cv.setAttribute('aria-hidden', 'true'); stars = document.createElement('div'); stars.id = 'bl-stars'; stars.setAttribute('aria-hidden', 'true');
    w.append(stars, cv); c = cv.getContext('2d');
    ro = new ResizeObserver(fit); ro.observe($('board'));
  }
  function fit(){ const b = $('board'), w = b.clientWidth, d = Math.min(2, devicePixelRatio || 1); if (!w || !cv) return; for (const n of [cv, stars]) { n.style.left = b.offsetLeft + 'px'; n.style.top = b.offsetTop + 'px'; n.style.width = n.style.height = w + 'px'; } const px = Math.round(w * d); if (cv.width !== px) cv.width = cv.height = px; u = px / 8; }
  function frame(t){
    raf = 0; if (!cv) return; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    list = list.filter(f => t < f.t0 + f.dur); if (!list.length) return;
    for (const f of list) { if (t < f.t0) continue; c.setTransform(u, 0, 0, u, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = f.add ? 'lighter' : 'source-over'; f.draw(c, (t - f.t0) / f.dur, t - f.t0); }
    raf = requestAnimationFrame(frame);
  }
  const at = s => [X(s) + .5, 7.5 - Y(s)];
  function add(dur, draw, o = {}){ if (calm() && !o.still) return; mount(); fit(); list.push({t0:performance.now() + (o.wait || 0), dur, draw, add:o.add !== false}); if (!raf) raf = requestAnimationFrame(frame); }
  const dot = (c, x, y, r, rgb, a) => { c.fillStyle = `rgba(${rgb},${a * .28})`; c.beginPath(); c.arc(x, y, r * 2.4, 0, 7); c.fill(); c.fillStyle = `rgba(${rgb},${a})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const io = k => k < .5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2, out = k => 1 - (1 - k) ** 3;
  const fx = {
    at, clear(){ list = []; if (cv) { cv.width = cv.width; } }, unmount(){ if (raf) cancelAnimationFrame(raf); raf = 0; list = []; if (ro) ro.disconnect(); if (cv) { cv.remove(); stars.remove(); } cv = null; stars = null; },
    get idle(){ return !raf; }, starBox(){ mount(); fit(); return stars; },
    trail(a, b, ms, hop){ const [x1, y1] = at(a), [x2, y2] = at(b), len = Math.hypot(x2 - x1, y2 - y1), P = [];
      const pos = k => [x1 + (x2 - x1) * k, y1 + (y2 - y1) * k - (hop ? Math.sin(Math.PI * k) * .9 : 0)];
      for (let i = 0; i < 10 + len * 5; i++) P.push({k:Math.random(), dx:(Math.random() - .5) * .5, dy:(Math.random() - .5) * .5 + .12, r:.018 + Math.random() * .03});
      add(ms + 520, (c, k, t) => {
        const h = io(Math.min(1, t / ms)), tail = io(Math.max(0, Math.min(1, (t - 170) / ms))), f = t > ms ? 1 - (t - ms) / 520 : 1;
        for (let i = 0, n = 18; i < n; i++) { const p = tail + (h - tail) * i / n, q = tail + (h - tail) * (i + 1) / n; if (q <= p) break; const [ax, ay] = pos(p), [bx, by] = pos(q); c.strokeStyle = `rgba(${GOLD},${.5 * f * i / n})`; c.lineWidth = .1 + .26 * i / n; c.lineCap = 'round'; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
        P.forEach(p => { const born = ms * p.k * .9, a = (t - born) / 520; if (a < 0 || a > 1) return; const [px, py] = pos(io(Math.min(1, born / ms))); dot(c, px + p.dx * out(a), py + p.dy * out(a), p.r * (1 - a * .6), WARM, .8 * (1 - a)); });
      }); },
    land(s, rgb = GOLD, big = 1, wait = 0){ const [x, y] = at(s); add(480, (c, k) => { c.strokeStyle = `rgba(${rgb},${.8 * (1 - k)})`; c.lineWidth = .07 * (1 - k); c.beginPath(); c.arc(x, y, .3 + out(k) * .55 * big, 0, 7); c.stroke(); }, {wait}); },
    burst(s, rgb = GOLD, n = 22, wait = 0, v = 1.3){ const [x, y] = at(s), P = Array.from({length:n}, (_, i) => { const a = i / n * 6.283 + Math.random() * .4, q = (.5 + Math.random() * .8) * v; return [Math.cos(a) * q, Math.sin(a) * q, .025 + Math.random() * .045, Math.random() * 6]; });
      add(760, (c, k) => { const e = out(k), a = 1 - k; c.fillStyle = `rgba(${WARM},${.35 * Math.max(0, 1 - k * 4)})`; c.beginPath(); c.arc(x, y, .55 * (.6 + k), 0, 7); c.fill();
        P.forEach(([dx, dy, r, w]) => { c.save(); c.translate(x + dx * e, y + dy * e + k * k * .6); c.rotate(w + k * 4); c.fillStyle = `rgba(${rgb},${a})`; c.beginPath(); c.moveTo(0, -r * 2.2); c.lineTo(r, 0); c.lineTo(0, r * 2.2); c.lineTo(-r, 0); c.fill(); c.restore(); }); }, {wait}); },
    points(s, txt, wait = 0){ const [x, y] = at(s); add(1100, (c, k, t) => { const a = k < .12 ? k / .12 : 1 - Math.max(0, k - .5) / .5, z = .5; c.globalAlpha = a; c.font = `600 ${z}px ${getComputedStyle(document.body).fontFamily}`; c.textAlign = 'center'; c.lineWidth = .1; c.strokeStyle = 'rgba(0,0,0,.6)'; c.fillStyle = '#fff'; const yy = Math.max(.55, y - .35 - out(k) * .7); c.strokeText(txt, x, yy); c.fillText(txt, x, yy); }, {add:false, wait}); },
    ripple(s, squares){ const [x, y] = at(s); squares.forEach(q => { const [a, b] = at(q), d = Math.hypot(a - x, b - y); add(900, (c, k) => { const v = Math.sin(Math.PI * k); c.fillStyle = `rgba(${GOLD},${.34 * v})`; const z = .5 * out(Math.min(1, k * 2.4)); c.fillRect(a - z, b - z, 2 * z, 2 * z); }, {wait:d * 85}); }); },
    beam(a, b, rgb = RED, ms = 1100, wait = 0){ const [x1, y1] = at(a), [x2, y2] = at(b); add(ms, (c, k, t) => { const h = out(Math.min(1, t / 260)), f = k > .6 ? 1 - (k - .6) / .4 : 1, x = x1 + (x2 - x1) * h, y = y1 + (y2 - y1) * h; c.lineCap = 'round'; [[.34, .16], [.16, .35], [.05, .95]].forEach(([w, o]) => { c.strokeStyle = `rgba(${rgb},${o * f * (.85 + .15 * Math.sin(t / 40))})`; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x, y); c.stroke(); }); }, {wait}); },
    cross(sqs, wait = 0){ sqs.forEach((q, i) => { const [x, y] = at(q); add(1700, (c, k, t) => { const h = Math.min(1, t / 200), f = k > .75 ? 1 - (k - .75) / .25 : 1, r = .2; c.strokeStyle = `rgba(${RED},${.95 * f})`; c.lineWidth = .08; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x - r + 2 * r * Math.min(1, h * 2), y - r + 2 * r * Math.min(1, h * 2)); if (h > .5) { const g = (h - .5) * 2; c.moveTo(x + r, y - r); c.lineTo(x + r - 2 * r * g, y - r + 2 * r * g); } c.stroke(); }, {wait:wait + i * 70, add:false}); }); },
    ghost(q, wait = 0){ const [x, y] = at(q); add(1300, (c, k, t) => { c.strokeStyle = `rgba(${WARM},${.9 * Math.sin(Math.PI * k)})`; c.lineWidth = .06; c.setLineDash([.14, .1]); c.lineDashOffset = -t / 600; c.strokeRect(x - .42, y - .42, .84, .84); c.setLineDash([]); }, {wait}); },
    pillar(s){ const [x, y] = at(s); add(1100, (c, k) => { const a = Math.sin(Math.PI * Math.min(1, k * 1.05)), w = .5 * (1 - k * .5), g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, `rgba(${GOLD},0)`); g.addColorStop(.5, `rgba(${WARM},${.75 * a})`); g.addColorStop(1, `rgba(${GOLD},0)`); c.fillStyle = g; c.fillRect(x - w, 0, 2 * w, 8); }); fx.burst(s, WARM, 30, 160, 1.8); },
    rays(s, ms = 1600){ const [x, y] = at(s); add(ms, (c, k, t) => { const a = Math.sin(Math.PI * k) * .3, R = 9; c.fillStyle = `rgba(${GOLD},${a * .55})`; for (let i = 0; i < 10; i++) { const h = i / 10 * 6.283 + t / 2600; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(h) * R, y + Math.sin(h) * R); c.lineTo(x + Math.cos(h + .2) * R, y + Math.sin(h + .2) * R); c.fill(); } }); fx.land(s, WARM, 3); fx.land(s, GOLD, 5, 130); },
    fountain(){ const im = (window.CINE && CINE.POP && CINE.POP.make()) || [], P = Array.from({length:46}, (_, i) => ({x:4 + (Math.random() - .5) * 2, v:7 + Math.random() * 4.5, h:(Math.random() - .5) * 5.4, w:Math.random() * 700, r:(Math.random() - .5) * 6, z:.28 + Math.random() * .4, im:im.length ? im[i % im.length] : null}));
      add(3000, (c, k, t) => { P.forEach(p => { const s = (t - p.w) / 1000; if (s < 0) return; const x = p.x + p.h * s, y = 8.4 - p.v * s + 5 * s * s; if (y > 9) return; c.save(); c.translate(x, y); c.rotate(p.r * s); if (p.im && p.im.width) c.drawImage(p.im, -p.z / 2, -p.z / 2, p.z, p.z); else { c.fillStyle = `rgba(${GOLD},.9)`; c.fillRect(-p.z / 6, -p.z / 6, p.z / 3, p.z / 3); } c.restore(); }); }, {add:false}); }
  };
  return fx;
})();
const pcOf = s => $('board').querySelector(`[data-sq="${s}"] .pc`);
const speed = (a, b) => Math.min(760, 300 + 70 * Math.max(Math.abs(X(a) - X(b)), Math.abs(Y(a) - Y(b))));
function glide(a, b, ms, hop){   // the piece itself: slower than in a game, and a knight really jumps
  BFX.anim = null; const pc = pcOf(b); if (!pc || calm()) return;
  pc.getAnimations().forEach(x => x.cancel());
  $('board').querySelectorAll('.pc.fade').forEach(n => n.getAnimations().forEach(x => x.effect.updateTiming({delay:ms * .72, duration:200, fill:'both'})));   // a captured piece stays until it is hit
  const dx = (X(a) - X(b)) * 100, dy = (Y(b) - Y(a)) * 100, K = [], n = hop ? 14 : 1, io = k => k < .5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2;
  for (let i = 0; i <= n; i++) { const k = i / n, e = hop ? io(k) : k, h = hop ? Math.sin(Math.PI * e) : 0; K.push({transform:`translate(${dx * (1 - e)}%,${dy * (1 - e) - h * 90}%) scale(${1 + h * .22})`}); }
  if (!hop) K.splice(1, 0, {transform:`translate(${dx * .5}%,${dy * .5}%) scale(1.1)`});
  pc.classList.add('anim'); pc.animate(K, {duration:ms, easing:hop ? 'linear' : 'cubic-bezier(.65,0,.35,1)', fill:'backwards'}).onfinish = () => pc.classList.remove('anim');
}
function chime(k){ const a = window.SND && SND.ctx(); if (!a) return; const t = a.c.currentTime + .01, f = 523.25 * Math.pow(2, [0, 4, 7, 12, 16][Math.min(4, k)] / 12); [[1, .16], [2, .06], [3.01, .025]].forEach(([m, v]) => { const o = a.c.createOscillator(), g = a.c.createGain(); o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .7); o.connect(g); g.connect(a.out); o.start(t); o.stop(t + .75); }); }
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/></svg>';
function drawStars(){ const b = FX.starBox(); b.innerHTML = V.stars.map((s, i) => `<i data-st="${s}" style="left:${X(s) * 12.5}%;top:${(7 - Y(s)) * 12.5}%;animation-delay:${-i * .5}s">${STAR}</i>`).join(''); }

/* ---------- the page ---------- */
const P = document.createElement('section'); P.className = 'sheet'; P.id = 'bl-panel'; P.hidden = true; P.setAttribute('aria-labelledby', 'bl-t'); $('stage').appendChild(P);
P.innerHTML = '<div class="bl-h"><h2 id="bl-t"></h2><span id="bl-n"></span></div><div class="bl-track" id="bl-track" role="group" aria-label="Lessons"></div><div class="coach" id="bl-co"></div><div class="bl-w" id="bl-w" hidden></div><p class="bl-q" id="bl-q" aria-live="polite"></p><div class="bl-m" id="bl-m" hidden></div><i class="bl-time" id="bl-time" hidden></i><div class="bl-ask" id="bl-ask" hidden></div><div class="bl-b" id="bl-b"></div>';
const V = {view:'home', i:0, r:0, stars:[], got:0, G:null, busy:false, run:0, yes:0, no:0, moves:0};
const LN = () => COACHES.cur.lines.learn, here = () => mode === 'basics';
const say = (t, mood) => coach($('bl-co'), t, '', null, mood);
const yes = () => { const a = LN().yes; return a[V.yes++ % a.length]; }, no = () => { const a = LN().no; return a[V.no++ % a.length]; };
const doneN = () => L.filter(x => st.done[x.k]).length, firstOpen = () => { const i = L.findIndex(x => !st.done[x.k]); return i < 0 ? N : i; };
const btns = a => { $('bl-b').innerHTML = a.filter(Boolean).map(([k, t, main]) => `<button type="button" class="btn${main ? ' primary' : ''}" data-bl="${k}">${t}</button>`).join(''); };
const ICON = {capture:'<path d="M5 5l14 14M19 5L5 19"/>', check:'<path d="M12 4v9M12 17.5v.5"/>', mate:'<path d="M10 4L8 20M17 4l-2 16M5 9.5h15M4 14.5h15"/>', stale:'<path d="M7 9.5h10M7 14.5h10"/>', castle:'<path d="M4 9h13l-3-3M20 15H7l3 3"/>', promo:'<path d="M12 19V6M6.5 11.5L12 6l5.5 5.5M6 21h12"/>', passant:'<path d="M5 19L18 6M10 6h8v8"/>', premove:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.6 1.8M9.5 2.5h5"/>', game:'<path d="M8 5l11 7-11 7z"/>'};
const PCK = {pawn:'p', rook:'r', bishop:'b', queen:'q', king:'k', knight:'n'};
const icon = k => PCK[k] ? pieceSVG('w', PCK[k]) : `<svg class="bl-ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
function track(){
  $('bl-track').innerHTML = L.concat({k:'game', t:'A whole game'}).map((x, i) => { const d = x.k === 'game' ? st.played : st.done[x.k], cur = V.view === 'game' ? i === N : V.view !== 'home' && V.view !== 'end' && i === V.i; return `<button type="button" data-bi="${i}" class="${d ? 'ok' : ''}"${cur ? ' aria-current="step"' : ''} title="${x.t}" aria-label="${x.t}${d ? ', done' : ''}">${icon(x.k)}</button>`; }).join('');
  const c = $('bl-track').querySelector('[aria-current]'), T = $('bl-track'); if (c) T.scrollTo({left:c.offsetLeft - T.clientWidth / 2 + c.offsetWidth / 2, behavior:'auto'});
}
function head(t, n){ $('bl-t').textContent = t; $('bl-n').textContent = n || ''; }
function board(G, can){ V.G = G; Object.assign(B, {G, orient:'w', last:null, sel:null, hint:null, badge:null}); B.canMove = () => here() && !!can && !V.busy && (V.view !== 'game' || G.turn() === 'w'); B.onMove = moved; B.onBad = refused; drawArrows([]); boardJump(); renderBoard(); }
function stop(){ V.run++; B.pm = null; $('bl-time').hidden = $('bl-ask').hidden = true; clearTimers(); FX.clear(); V.stars = []; if (BFX.promo) BFX.promo(null); const s = $('bl-stars'); if (s) s.innerHTML = ''; }
const alive = run => here() && V.run === run;
const wait = (ms, run) => new Promise(ok => later(() => { if (alive(run)) ok(); }, ms));

/* what the coach shows: scenes play one after the other, over and over, until you take your turn */
async function play(u, G, ms){
  const [main, second] = u.split('+'), a = main.slice(0, 2), b = main.slice(2, 4), p = G.get(a), cap = G.get(b), t = ms || speed(a, b), hop = p.type === 'n';
  G.raw(main); if (second) G.raw(second); B.last = {from:a, to:b}; renderBoard(); glide(a, b, t, hop); FX.trail(a, b, t, hop); if (second) { glide(second.slice(0, 2), second.slice(2, 4), t, false); FX.trail(second.slice(0, 2), second.slice(2, 4), t); }
  const x = main.match(/x(..)/); if (cap || x) { FX.burst(x ? x[1] : b, WARM, 18, t * .8); FX.points(b, '+' + PTS[x ? 'p' : cap.type], t * .75); } FX.land(b, GOLD, 1, t * .85); if (/=/.test(main)) later(() => FX.pillar(b), t * .7);
  return t;
}
function around(G, c){ const k = Object.keys(G.o).find(s => G.o[s].type === 'k' && G.o[s].color === c), a = []; if (k) for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) if (x || y) { const q = sqn(X(k) + x, Y(k) + y); if (q && !(G.o[q] && G.o[q].color === c)) a.push(q); } return {k, a}; }
function topple(k, back){ const pc = pcOf(k); if (!pc) return; pc.style.transformOrigin = '50% 82%'; if (!calm()) pc.animate([{transform:'none'}, {transform:'rotate(-9deg)', offset:.25}, {transform:'rotate(84deg)', offset:.8}, {transform:'rotate(78deg)'}], {duration:900, delay:back || 0, easing:'cubic-bezier(.5,0,.6,1)', fill:'both'}); else pc.style.transform = 'rotate(78deg)'; }
async function show(scenes, run){
  for (;;) for (const s of scenes) {
    FX.clear(); const G = mini(s.p); board(G, false); $('bl-q').textContent = s.t || '';
    if (s.drop && !calm()) $('board').querySelectorAll('.pc').forEach(n => { const q = n.parentNode.dataset.sq, d = 40 + X(q) * 45 + (Y(q) > 3 ? 7 - Y(q) : Y(q)) * 90; n.animate([{transform:'translateY(-340%) scale(1.2)', opacity:0}, {transform:'translateY(6%) scale(1.05,.94)', opacity:1, offset:.7}, {transform:'none', opacity:1}], {duration:620, delay:d, easing:'cubic-bezier(.3,.7,.3,1)', fill:'backwards'}); });
    await wait(s.drop ? 1500 : 650, run); if (!alive(run)) return;
    if (s.hot) { const a = s.p.slice(1, 3), q = reach(G.o, a); FX.ripple(a, q); await wait(1150, run); }
    if (s.beam) { FX.beam(s.beam[0], s.beam[1], RED, 1800); await wait(900, run); }
    if (G.in_check()) { const k = around(G, 'b').k; hitters(G.o, k, 'w').forEach(h => FX.beam(h, k)); await wait(900, run); }
    B.pm = null;
    for (const [i, u] of s.m.entries()) {
      if (u[0] === '?') { const a = u.slice(1, 3), b = u.slice(3, 5); FX.trail(a, b, 420, G.get(a).type === 'n'); B.pm = {pre:{from:a, to:b}, on:() => false}; renderBoard(); FX.ghost(b, 300); await wait(1500, run); continue; }
      if (u === '!') { B.pm = null; renderBoard(); await wait(700, run); continue; }
      const fire = B.pm && B.pm.pre.from + B.pm.pre.to === u; if (fire) B.pm = null;
      if (s.ghost && /x/.test(u)) { FX.ghost(s.ghost); await wait(900, run); }
      const t = await play(u, G, fire ? 170 : 0); await wait(t + 60, run); if (B.pm && s.m[i + 1] !== '!') continue;   // the premove follows at once
      if (G.in_check()) { const k = around(G, 'b').k; if (k) hitters(G.o, k, 'w').forEach(h => FX.beam(h, k)); }
      if (s.end && u === s.m[s.m.length - 1]) { const {k, a} = around(G, 'b'); FX.cross(a, 250); if (s.end === 'mate') { topple(k, 1300); FX.rays(k); await wait(1200, run); } else FX.ghost(k, 500); }
      await wait(s.drop ? 420 : 620, run);
    }
    await wait(s.end ? 1900 : 1100, run);
  }
}
function home(){
  stop(); V.view = 'home'; V.busy = false; head('Learn by playing', doneN() ? `${doneN()} of ${N} done` : `${N} lessons, then a game`); $('bl-w').hidden = $('bl-m').hidden = true; $('stage').classList.remove('bl-type'); track();
  say(LN().hi); const f = firstOpen(); btns([['start', f && f < N ? 'Continue' : f === N ? 'Play the game' : 'Start', true]]); show([SHOW], V.run); $('bl-q').textContent = f && f < N ? `Next: ${L[f].t.toLowerCase()}` : 'Learn every piece and every rule by moving it yourself.';
}
function lesson(i){
  stop(); V.i = i; V.view = 'see'; V.busy = false; const x = L[i]; head(x.t, `Lesson ${i + 1} of ${N}`); track(); $('stage').classList.remove('bl-type'); $('bl-m').hidden = true;
  const w = $('bl-w'); w.hidden = !x.worth; if (x.worth) w.innerHTML = ['p', 'n', 'b', 'r', 'q'].map(t => `<span>${pieceSVG('w', t)}<b>${PTS[t]}</b><i class="sr">${NAMES[t]}</i></span>`).join('');
  say(LN()[x.k][0]); btns([['try', 'My turn', true]]); show(x.see, V.run);
}
function round(r, quiet){
  stop(); V.view = 'do'; V.r = r; V.got = 0; V.busy = false; const run = V.run, d = L[V.i].do[r]; if (!quiet) say(LN()[L[V.i].k][1]);
  const G = d.p ? mini(d.p) : new Chess(d.f); board(G, true); V.stars = (d.s || []).slice(); drawStars(); if (!calm()) $('board').querySelectorAll('.pc').forEach(n => n.animate([{transform:'scale(.6)', opacity:0}, {transform:'none', opacity:1}], {duration:260, easing:'ease-out'}));
  task(); btns([['see', 'Watch again']]);
  if (d.b) return preRound(d, G, run);
  if (d.pre) { V.busy = true; later(() => { if (!alive(run)) return; const m = G.move({from:d.pre.slice(0, 2), to:d.pre.slice(2, 4)}); B.last = {from:m.from, to:m.to}; renderBoard(); glide(m.from, m.to, 520); FX.trail(m.from, m.to, 520); V.busy = false; later(() => { if (alive(run)) renderBoard(); }, 560); }, 700); }
  if (d.go === 'out') hitters(boardMap(G), kingAt(G, 'w'), 'b').forEach(h => FX.beam(h, kingAt(G, 'w'), RED, 1500, 300));
}
/* premoves: Black thinks, you set your move, and it goes the moment Black has moved. Without ms Black waits for you */
function preRound(d, G, run){
  let k = 0, seq = 0; const ms = d.ms ? d.ms + 1500 * (V.late || 0) : 0, bar = $('bl-time'), want = () => d.one ? [d.s[k]] : d.s, P = {G, user:'w', pre:null, on:() => here() && V.run === run && V.view === 'do' && !V.busy, change};
  if (d.set) P.pre = {from:d.set.slice(0, 2), to:d.set.slice(2, 4)}; B.canMove = () => false; B.pm = P;
  const stars = () => { V.stars = want().slice(); drawStars(); };
  function change(p){ const n = ++seq; if (!p) { task(d.set ? 'Cancelled. Now send the rook to the star.' : ''); return; } if (!want().includes(p.to)) { P.pre = null; renderBoard(); flashBad(p.to); say(no()); return; } task('Set. It goes as soon as Black has moved.'); if (!ms) later(() => { if (n === seq && !drag && !B.sel) fire(); else if (n === seq) later(() => { if (n === seq) fire(); }, 2500); }, 1100); }
  function think(){ stars(); renderBoard(); if (!ms) return; bar.hidden = false; bar.getAnimations().forEach(a => a.cancel()); bar.animate([{transform:'scaleX(1)'}, {transform:'scaleX(0)'}], {duration:ms, fill:'forwards'}); later(() => { if (alive(run)) fire(); }, ms); }
  async function fire(){
    if (!alive(run) || V.busy) return; V.busy = true; bar.hidden = true; if (drag) { if (drag.ghost) drag.ghost.remove(); drag = null; document.documentElement.classList.remove('dragging'); } B.sel = null;
    const u = d.b[k], m = G.move({from:u.slice(0, 2), to:u.slice(2, 4)}), t = speed(m.from, m.to), p = P.pre; B.last = {from:m.from, to:m.to}; renderBoard(); glide(m.from, m.to, t, false); FX.trail(m.from, m.to, t); FX.land(m.to, GOLD, 1, t * .85); await wait(t + 40, run);
    if (!p) { V.late = (V.late || 0) + 1; retry(run, 'Black was faster.'); return; }
    P.pre = null; const w = G.move({from:p.from, to:p.to}); B.last = {from:w.from, to:w.to}; renderBoard(); glide(w.from, w.to, 170, w.piece === 'n'); FX.trail(w.from, w.to, 170, w.piece === 'n'); if (w.captured) FX.points(w.to, '+' + PTS[w.captured], 120);
    V.stars = []; drawStars(); FX.burst(w.to, GOLD, 26, 120); chime(V.got++); await wait(620, run);
    if (++k < d.b.length) { V.busy = false; task(`${d.b.length - k} to go. Set the next one.`); think(); } else { V.late = 0; passed(); }
  }
  think();
}
const boardMap = G => { if (G.o) return G.o; const o = {}; for (const f of F) for (let r = 1; r < 9; r++) { const p = G.get(f + r); if (p) o[f + r] = p; } return o; }, kingAt = (G, c) => { const o = boardMap(G); return Object.keys(o).find(s => o[s].type === 'k' && o[s].color === c); };
function task(note, bad){ const d = L[V.i].do[V.r], n = L[V.i].do.length, q = $('bl-q'); q.innerHTML = `<b>${V.r + 1}/${n}</b> <span${bad ? ' class="bad"' : ''}>${esc(note || d.t)}</span>`; }
function refused(from, to){
  if (!here() || (V.view !== 'do' && V.view !== 'game') || V.busy) return; const p = B.G.get(from); if (!p) return; flashBad(to); if (V.view === 'game') return;
  if (p.type === 'k') { const o = Object.assign({}, boardMap(B.G)); delete o[from]; const h = o[to] && o[to].color === 'w' ? [] : hitters(o, to, 'b'); h.forEach(q => FX.beam(q, to)); }
  say(no());
}
async function moved(from, to, cands){
  if (V.view === 'game') return gameMove(from, to, cands);
  if (V.view !== 'do' || V.busy) return; const G = B.G, run = V.run, d = L[V.i].do[V.r], dropped = !!B.dropped; let pr;
  if (cands[0].promotion) { V.busy = true; pr = await choosePromotion('w', to); V.busy = false; if (!alive(run)) return; if (!pr) { renderBoard(); return; } }
  const m = G.move({from, to, promotion:pr}); if (!m) { renderBoard(); return; }
  V.moves++; const t = dropped ? 0 : speed(from, to), hop = m.piece === 'n'; B.last = {from, to}; renderBoard(); if (!dropped) { glide(from, to, t, hop); FX.trail(from, to, t, hop); } FX.land(to, GOLD, 1, t * .8);
  if (/[kq]/.test(m.flags) && m.piece === 'k') { const s = m.flags.includes('k') ? ['h1', 'f1'] : ['a1', 'd1']; glide(s[0], s[1], t || 420, false); FX.trail(s[0], s[1], t || 420); }
  if (m.captured) { const at = m.flags.includes('e') ? to[0] + from[1] : to; FX.burst(at, WARM, 20, t * .7); FX.points(to, '+' + PTS[m.captured], t * .75); }
  if (pr) later(() => FX.pillar(to), t * .7);
  const k = V.stars.indexOf(to); if (k >= 0) { V.stars.splice(k, 1); const n = V.got++; later(() => { const i = $('bl-stars') && $('bl-stars').querySelector(`[data-st="${to}"]`); if (i) i.remove(); FX.burst(to, GOLD, 26); chime(n); }, t * .85); }
  const left = Object.keys(boardMap(G)).filter(s => G.get(s).color === 'b' && (!d.only || d.only.includes(s))).length, mate = !G.mini && G.in_checkmate();
  if (!G.mini && G.in_check()) hitters(boardMap(G), kingAt(G, 'b'), 'w').forEach(h => FX.beam(h, kingAt(G, 'b'), RED, 1100, t));
  if (mate) { const kk = kingAt(G, 'b'); FX.rays(kk); topple(kk, 700); }
  const g = d.go, ok = d.s ? !V.stars.length : g === 'take' ? !left : g === 'best' ? m.captured === 'q' : g === 'check' ? G.in_check() : g === 'out' ? true : g === 'mate' ? mate : g === 'castle' ? /[kq]/.test(m.flags) && m.piece === 'k' : g === 'promo' ? !!pr : g === 'passant' ? m.flags.includes('e') : false;
  if (ok) { V.busy = true; later(() => { if (alive(run)) passed(mate); }, t + (mate ? 1500 : 420)); return; }
  if (d.s || g === 'take' || (g === 'promo' && !stuck(G))) { if (stuck(G)) return retry(run, 'The pawn is stuck. Try it again from the start.'); return; }
  const o = {best:'There was something worth more. Look at the values again.', check:'That doesn’t attack the king. Try again.', mate:!G.mini && G.in_stalemate && G.in_stalemate() ? 'That’s stalemate: Black has no move and isn’t in check. Only a draw.' : G.in_check && G.in_check() ? 'It’s check, but the king can still get away.' : 'Black can still play on. Look for the move that ends it.', castle:'That isn’t castling. Move the king two squares.', passant:'Now it’s too late to take that pawn. Go back and capture it at once.'}[g];
  retry(run, o || 'Try again.');
}
const stuck = G => G.mini && !G.moves().length;
function retry(run, note){ V.busy = true; say(no()); task(note, true); later(() => { if (!alive(run)) return; const n = note; round(V.r, true); task(n + ' ' + L[V.i].do[V.r].t); }, 1900); }
function passed(mate){
  const x = L[V.i], last = V.r + 1 >= x.do.length, run = V.run;
  if (!last) { say(yes(), 'happy'); later(() => { if (alive(run)) round(V.r + 1, true); }, mate ? 1500 : 1000); return; }
  const first = !st.done[x.k]; st.done[x.k] = 1; save(); V.view = 'ok'; track(); say(yes(), 'happy'); SND.play('solve'); ['b2', 'g2', 'b7', 'g7', 'd5'].forEach((s, i) => FX.burst(s, i % 2 ? WARM : GOLD, 20, i * 110, 1.7));
  if (first) addXP(10, 'Lesson'); $('bl-q').innerHTML = `<b>${esc(x.t)}</b> <span>done${first ? ', +10 XP' : ''}</span>`; btns([['next', V.i + 1 < N ? `Next: ${L[V.i + 1].t.toLowerCase()}` : 'Play a whole game', true], ['again', 'Do it again']]);
  if (x.ask) { say(LN()[x.k][2], 'happy'); const a = $('bl-ask'); a.hidden = false; a.innerHTML = `<label class="tog"><span>Use premoves in my games</span><b id="bl-pre-s" aria-hidden="true">${SET.premove ? 'On' : 'Off'}</b><input type="checkbox" role="switch" id="bl-pre"${SET.premove ? ' checked' : ''}></label><p>For games against the computer. You can change it any time in Settings.</p>`; }
  const b = $('bl-b').querySelector('.primary'); if (b && innerWidth > 900) b.focus({preventScroll:true});
}

/* ---------- the game ---------- */
const GM = {G:null, over:false, think:false, warned:false};
function game(fresh){
  stop(); V.view = 'game'; V.busy = false; $('bl-w').hidden = true; $('stage').classList.add('bl-type'); head('A whole game', 'You play White'); GM.over = GM.think = GM.warned = false;
  const G = GM.G = new Chess(); if (!fresh && st.g) for (const s of st.g.split(' ')) if (!G.move(s)) break; if (G.game_over()) G.reset(); st.g = G.history().join(' '); save();
  board(G, true); const h = G.history({verbose:true}).pop(); if (h) { B.last = {from:h.from, to:h.to}; renderBoard(); } track(); say(h ? LN().go : `${LN().ready} ${LN().go}`); state(); if (!calm() && !h) $('board').querySelectorAll('.pc').forEach(n => { const q = n.parentNode.dataset.sq; n.animate([{transform:'translateY(-240%)', opacity:0}, {transform:'none', opacity:1}], {duration:420, delay:X(q) * 40 + (Y(q) > 3 ? 7 - Y(q) : Y(q)) * 70, easing:'cubic-bezier(.3,.8,.3,1)', fill:'backwards'}); });
  if (G.turn() === 'b') reply(V.run); else ensureEngine().catch(() => {});
}
function state(){
  const G = GM.G, a = G.history(), m = $('bl-m'); m.hidden = !a.length; m.innerHTML = a.map((s, i) => `${i % 2 ? '' : `<i>${i / 2 + 1}.</i> `}${i === a.length - 1 ? `<b>${esc(s)}</b>` : esc(s)}`).join(' '); m.scrollTop = m.scrollHeight;
  if (GM.over) return; $('bl-q').innerHTML = `<span>${GM.think ? 'Black is thinking' : G.in_check() ? 'You’re in check' : 'Your move'}</span>`;
  btns([['hint', 'Show me a move'], ['back', 'Take back'], ['fresh', 'Start over']]); $('bl-b').querySelector('[data-bl="back"]').disabled = a.length < 1 || GM.think; $('bl-b').querySelector('[data-bl="hint"]').disabled = GM.think;
}
function land(m, dropped){ const G = GM.G, t = dropped ? 0 : speed(m.from, m.to) * .7; B.last = {from:m.from, to:m.to}; B.hint = null; drawArrows([]); renderBoard(); if (!dropped) { glide(m.from, m.to, t, m.piece === 'n'); if (/[kq]/.test(m.flags) && m.piece === 'k') { const r = m.from[1], s = m.flags.includes('k') ? ['h' + r, 'f' + r] : ['a' + r, 'd' + r]; glide(s[0], s[1], t); } FX.trail(m.from, m.to, t, m.piece === 'n'); }
  if (m.captured) { FX.burst(m.flags.includes('e') ? m.to[0] + m.from[1] : m.to, WARM, 18, t * .7); if (m.color === 'w') FX.points(m.to, '+' + PTS[m.captured], t * .75); } if (m.promotion) later(() => FX.pillar(m.to), t * .7);
  if (G.in_check()) { const c = G.turn(), k = kingAt(G, c); hitters(boardMap(G), k, c === 'w' ? 'b' : 'w').forEach(h => FX.beam(h, k, RED, 1000, t)); } st.g = G.history().join(' '); save(); return t; }
async function gameMove(from, to, cands){
  const G = GM.G, run = V.run, dropped = !!B.dropped; if (GM.over || GM.think) return; let pr; if (cands[0].promotion) { V.busy = true; pr = await choosePromotion('w', to); V.busy = false; if (!alive(run)) return; if (!pr) { renderBoard(); return; } }
  const m = G.move({from, to, promotion:pr}); if (!m) return; land(m, dropped); if (finish(run)) return; reply(run);
}
async function reply(run){
  GM.think = true; state(); const G = GM.G, t0 = performance.now(); let u = null; try { u = await pick(G); } catch(e){} if (!alive(run)) return;
  await wait(Math.max(0, 650 + Math.random() * 500 - (performance.now() - t0)), run); GM.think = false;
  const all = G.moves({verbose:true}), m = G.move(u ? {from:u.slice(0, 2), to:u.slice(2, 4), promotion:u[4]} : all[Math.random() * all.length | 0]) || G.move(all[0]); land(m, false); if (finish(run)) return; state();
  if (G.in_check() && !GM.warned) { GM.warned = true; say(LN().check2); }
}
/* Black's move, out of the engine's list for this position */
async function pick(G){
  const all = G.moves({verbose:true}).map(m => m.from + m.to + (m.promotion || '')); if (all.length < 2) return all[0]; let list = [];
  if (await ensureEngine().catch(() => false)) { const r = await search(['setoption name MultiPV value 64', 'setoption name Skill Level value 0'], G.fen(), 'go depth 1'); list = Object.keys(r.lines).map(k => r.lines[k]).sort((a, b) => b.score - a.score).map(l => l.uci).filter(u => all.includes(u)); }
  const any = a => a[Math.random() * a.length | 0], mates = u => { const c = new Chess(G.fen()); c.move({from:u.slice(0, 2), to:u.slice(2, 4), promotion:u[4]}); return c.in_checkmate(); };
  let u = list.length && Math.random() < .3 ? any(list.slice(0, 3)) : any(all); if (mates(u) && Math.random() < .5) u = any(all); return u;
}
function finish(run){
  const G = GM.G; if (!G.game_over()) return false; GM.over = true; GM.think = false; const mate = G.in_checkmate(), won = mate && G.turn() === 'b', first = !st.played; if (won) st.won = true; st.played = true; st.g = ''; save(); state(); track();
  const why = mate ? 'Checkmate' : G.in_stalemate() ? 'Stalemate' : G.insufficient_material() ? 'Not enough pieces to win' : G.in_threefold_repetition() ? 'The same position three times' : 'Fifty moves without a capture or a pawn move';
  $('bl-q').innerHTML = `<b>${won ? 'You won' : mate ? 'Black won' : 'Draw'}</b> <span>${why}</span>`; btns([['fresh', 'Play again', !won], won && ['play', 'Choose an opponent', true], ['home', 'All lessons']]);
  if (mate) { const k = kingAt(G, G.turn()); topple(k, 700); if (won) FX.rays(k, 2400); }
  later(() => { if (!alive(run)) return; SND.play(won ? 'win' : mate ? 'loss' : 'draw'); if (won) { FX.fountain(); ['c4', 'f4', 'd6'].forEach((s, i) => FX.burst(s, GOLD, 26, 300 + i * 260, 2)); } say(won ? `${LN().win} ${LN().end}` : mate ? LN().loss : LN().draw, won ? 'happy' : ''); if (first) addXP(won ? 50 : 25, 'First game'); }, mate ? 1500 : 500); return true;
}
async function hint(){ const G = GM.G, run = V.run; if (GM.think || GM.over || G.turn() !== 'w') return; const b = $('bl-b').querySelector('[data-bl="hint"]'); if (b) b.disabled = true; let u = null; if (await ensureEngine().catch(() => false)) u = (await search(['setoption name MultiPV value 1', 'setoption name Skill Level value 20'], G.fen(), 'go movetime 350')).best; if (b) b.disabled = false; if (!alive(run) || G.turn() !== 'w') return;
  if (!u) { const m = G.moves({verbose:true}).sort((a, b) => (PTS[b.captured] || 0) - (PTS[a.captured] || 0))[0]; u = m.from + m.to; }
  B.hint = u.slice(0, 2); renderBoard(); drawArrows([{from:u.slice(0, 2), to:u.slice(2, 4), color:'var(--good)'}]); }
function back(){ const G = GM.G; if (GM.think || !G.history().length) return; G.undo(); if (G.turn() === 'b') G.undo(); const h = G.history({verbose:true}).pop(); B.last = h ? {from:h.from, to:h.to} : null; B.sel = B.hint = null; drawArrows([]); renderBoard(); st.g = G.history().join(' '); save(); GM.warned = false; state(); }

P.addEventListener('change', e => { if (e.target.id !== 'bl-pre') return; const o = $('opt-premove'); o.checked = e.target.checked; o.dispatchEvent(new Event('change', {bubbles:true})); $('bl-pre-s').textContent = SET.premove ? 'On' : 'Off'; });
P.addEventListener('click', e => {
  const n = e.target.closest('[data-bi]'); if (n) { const i = +n.dataset.bi; i < N ? lesson(i) : game(); return; }
  const b = e.target.closest('[data-bl]'); if (!b) return; const k = b.dataset.bl;
  if (k === 'start') { const f = firstOpen(); f < N ? lesson(f) : game(); } else if (k === 'try') round(0); else if (k === 'see' || k === 'again') lesson(V.i);
  else if (k === 'next') V.i + 1 < N ? lesson(V.i + 1) : game(); else if (k === 'hint') hint(); else if (k === 'back') back(); else if (k === 'fresh') game(true); else if (k === 'home') home(); else if (k === 'play') goTo('hub');
  if (innerWidth <= 900 && k !== 'hint' && k !== 'back') { const y = $('stage').getBoundingClientRect().top; if (y < -20) scrollTo({top:0, behavior:'auto'}); }
});
LX.page('basics', {el:'bl-panel', stage:true, typed:true, enter(){ $('stage').classList.add('bl-on'); home(); }, leave(){ stop(); FX.unmount(); B.onBad = null; B.last = null; $('stage').classList.remove('bl-on', 'bl-type'); drawArrows([]); sync(); }});
LX.on('coach', () => { if (here()) { if (V.view === 'home') say(LN().hi); else if (V.view === 'see') say(LN()[L[V.i].k][0]); } });

/* the way in, at the top of How to play */
const card = document.createElement('div'); card.className = 'bl-in'; { const h = $('howto'); h.insertBefore(card, h.querySelector('.ih').nextSibling); }
function sync(){ const n = doneN(), f = firstOpen(); card.innerHTML = `<div class="bl-inp" aria-hidden="true">${['p', 'n', 'b', 'r', 'q', 'k'].map(t => `<i>${pieceSVG('w', t)}</i>`).join('')}</div><div><h3>Learn by playing</h3><p>${n === 0 ? 'See every piece in action, move it yourself, then play your first game.' : n < N ? `${n} of ${N} lessons done. Next: ${L[f].t.toLowerCase()}.` : st.won ? 'All lessons done, and you won your first game.' : 'All lessons done. The game is waiting.'}</p></div><button type="button" class="btn primary" data-go="basics">${n === 0 ? 'Start' : n < N ? 'Continue' : 'Open'}</button>`; }
sync();
window.BASICS = {L, mini, reach, V, GM, FX, st, lesson, round, game, home, pick};
document.head.appendChild(Object.assign(document.createElement('style'), {textContent:`
#bl-panel{display:flex;flex-direction:column}#bl-panel[hidden]{display:none}
.bl-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 12px;padding:16px 18px 10px}.bl-h h2{margin:0;font-size:1.7rem;font-weight:500;letter-spacing:-.035em}.bl-h span{color:var(--muted);font-size:14px;white-space:nowrap}
.bl-track{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;padding:2px 18px 12px}
.bl-track button{position:relative;display:grid;place-items:center;height:44px;padding:0;border:1px solid var(--line);border-radius:8px;background:none;color:var(--muted);cursor:pointer;transition:background-color .15s,border-color .15s,transform .15s}
.bl-track svg{width:28px;height:28px;display:block;opacity:.55;transition:opacity .15s}.bl-track .bl-ic{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.bl-track button:hover{background:var(--surface2);transform:translateY(-2px)}.bl-track button:hover svg,.bl-track .ok svg,.bl-track [aria-current] svg{opacity:1}.bl-track .ok{color:var(--ink);border-color:color-mix(in srgb,var(--good) 55%,var(--line))}.bl-track .ok::after{content:"";position:absolute;right:4px;top:4px;width:7px;height:7px;border-radius:50%;background:var(--good)}.bl-track [aria-current]{color:var(--ink);background:var(--surface2);border-color:var(--ink2)}
#bl-panel .coach{border:0;padding:6px 18px 12px;background:none}#bl-panel .coach .co-img{width:72px;height:72px}
.bl-q{margin:0;padding:12px 18px;border-top:1px solid var(--line);font-size:18px;line-height:1.45;min-height:52px}.bl-q b{font-weight:600;margin-right:4px}.bl-q .bad{color:var(--red-tx,#ff8a80)}
.bl-b{display:flex;flex-wrap:wrap;gap:8px;padding:2px 18px 18px}.bl-b .btn{flex:1 1 auto;min-height:50px;font-size:17px}.bl-b .btn.primary{flex-basis:100%}
.bl-w{display:grid;grid-template-columns:repeat(5,1fr);padding:4px 18px 10px}.bl-w span{display:flex;flex-direction:column;align-items:center;font-variant-numeric:tabular-nums}.bl-w svg{width:38px;height:38px}.bl-w b{font-weight:600;font-size:18px}
.bl-m{padding:0 18px 12px;max-height:96px;overflow-y:auto;font-size:16px;line-height:1.7}.bl-m i{font-style:normal;color:var(--faint)}.bl-m b{font-weight:600}
#bl-panel .bl-time{display:block;height:5px;margin:0 18px 12px;border-radius:3px;background:var(--blue);transform-origin:0 50%}#bl-panel .bl-time[hidden]{display:none}
.bl-ask{margin:0 18px 14px;padding:12px 14px;border:1px solid var(--line);border-radius:8px;background:var(--surface2)}.bl-ask .tog{min-height:44px;font-size:17px}.bl-ask .tog b{margin-left:auto;font-weight:600}.bl-ask .tog input{appearance:none;-webkit-appearance:none;position:relative;width:52px;height:30px;margin:0;border-radius:15px;background:var(--line);cursor:pointer;transition:background-color .18s}.bl-ask .tog input::after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.4);transition:transform .18s}.bl-ask input:checked{background:var(--good)}.bl-ask input:checked::after{transform:translateX(22px)}.bl-ask input:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.bl-ask p{margin:2px 0 0;color:var(--muted);font-size:14px;line-height:1.45}
#bl-fx,#bl-stars{position:absolute;pointer-events:none;z-index:6}#bl-stars{z-index:3}
#bl-stars i{position:absolute;width:12.5%;height:12.5%;display:grid;place-items:center;animation:blstar 1.9s ease-in-out infinite}#bl-stars svg{width:62%;height:62%;fill:#FFD773;stroke:#7A4E14;stroke-width:1.1;stroke-linejoin:round}
@keyframes blstar{0%,100%{transform:scale(.94) rotate(-5deg)}50%{transform:scale(1.08) rotate(6deg)}}
#stage.bl-on:not(.bl-type) .typed:not(:focus-within){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.bl-in{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:14px 22px;padding:18px 20px;margin:14px 0 6px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}.bl-in h3{margin:0 0 2px!important;font-size:1.35rem}.bl-in p{margin:0;color:var(--muted);font-size:16px;line-height:1.45}.bl-in .btn{min-width:130px;min-height:50px;font-size:17px}
.bl-inp{display:flex}.bl-inp i{width:44px;height:44px;margin-left:-12px;transition:transform .3s cubic-bezier(.3,1.6,.5,1)}.bl-inp i:first-child{margin-left:0}.bl-inp svg{width:100%;height:100%;display:block}${[1, 2, 3, 4, 5, 6].map(i => `.bl-inp i:nth-child(${i}){transition-delay:${i * 35}ms}`).join('')}
@media (hover:hover){.bl-in:hover .bl-inp i{transform:translateY(-9px)}}
@media (max-width:900px){#stage.bl-on #bl-panel{border:0;background:none}#stage.bl-on #bl-panel>*{padding-inline:0}.bl-h{padding-top:6px;order:-2}.bl-track{display:flex;overflow-x:auto;scrollbar-width:none;margin-inline:0;padding-bottom:8px;order:5;border-top:1px solid var(--line);padding-top:12px!important}.bl-track button{flex:0 0 46px}.bl-time,.bl-ask{order:-1}#stage.bl-on #bl-panel .bl-time{margin:8px 0 4px}#stage.bl-on #bl-panel .bl-ask{margin:10px 0 4px;padding-inline:14px}.bl-q{order:-1;border-top:0;border-bottom:1px solid var(--line);padding-block:8px;min-height:44px}.bl-b{padding-bottom:12px}#bl-panel .coach .co-img{width:60px;height:60px}}
@media (max-width:640px){.bl-in{grid-template-columns:1fr}.bl-in .btn{width:100%}}
@media (prefers-reduced-motion:reduce){#bl-stars i{animation:none}.bl-ask input,.bl-ask input::after{transition:none}.bl-inp i{transition:none}}`}));
})();
