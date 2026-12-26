/* ================= extra: News, Skins, leaderboards, tournaments, facts, rating =================
   Data: world.json (FIDE rating lists, December 2026, and upcoming events from the FIDE calendar and the Japan Chess
   Federation, read on 24 December 2026). Arena entries live in the database at arena/<uid>, one document per player. */
(() => {
const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const wrap = document.querySelector('.wrap'), anchor = $('rank');
const page = (id, label) => { const s = el('section', 'xp-page'); s.id = id; s.hidden = true; s.setAttribute('aria-labelledby', id + '-h'); wrap.insertBefore(s, anchor); return s; };
let WORLD = null, worldP = null;
const getJ = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
/* rating lists and tournaments are separate files, so that each can be refreshed on its own */
const world = () => worldP || (worldP = Promise.all([getJ('world.json'), getJ('events.json')]).then(([w, v]) => { if (!(w && w.women)) { worldP = null; return WORLD = null; } w.events = v && Array.isArray(v.events) ? v.events.filter(e => e && typeof e.n === 'string' && /^\d{4}-\d\d/.test(e.s) && /^\d{4}-\d\d/.test(e.e)) : []; w.evAsOf = v && v.asOf || w.asOf; if (!v) worldP = null; return WORLD = w; }));

/* ---------- News: moved off Home ---------- */
LX.page('news', {el:'newspage', stage:false, nav:{label:'News'}, enter(){ renderHome(); }});

/* ---------- Skins: a gallery of sets, boards and pieces ---------- */
const KIND = {std:'Wood', meadow:'Matte', f1:'Asphalt', slate:'Stone', green:'Matte', walnut:'Wood', cherry:'Wood', marble:'Stone', ocean:'Matte', club:'Matte', sky:'Glass', ice:'Glass', emerald:'Glass', olive:'Matte', sand:'Stone', amethyst:'Glass', rose:'Matte', coral:'Matte', burgundy:'Lacquer', paper:'Matte', charcoal:'Stone', midnight:'Lacquer', neon:'Glow'};
const PKIND = {classic:'Staunton', gold:'Metal', ruby:'Lacquer', frost:'Glass', wood:'Wood'};
const SETS = [['s-cinema', 'Cinema', 'Wood', 'std', 'classic'], ['s-gold', 'After dark', 'Gold', 'midnight', 'gold'], ['s-ruby', 'Ruby room', 'Lacquer', 'burgundy', 'ruby'], ['s-library', 'Library', 'Boxwood', 'walnut', 'wood'],
  ['s-frost', 'First frost', 'Glass', 'ice', 'frost'], ['s-marble', 'Museum', 'Marble', 'marble', 'gold'], ['s-neon', 'Night shift', 'Glow', 'neon', 'frost']];
/* what a design is shown with: a different position for every set, board and pieces, each from a master game in the puzzle
   collection (Spassky-Fischer 1970, Carlsen-Anand 2014, Karpov-Kasparov 1985 and so on) */
const POSN = [
  '6k1/p1q4p/3r2p1/1p1N2P1/2nQ1P2/7P/P3R3/6K1', '1kbr3r/1p2qp2/p1p2n1p/PnNp4/3P2pN/1Q1BP1P1/1P3PP1/R1R3K1', '6rr/1k3p2/1pb1p1np/p1p1P2R/2P3R1/2P1B3/P1BK1PP1/8',
  '4r3/5pk1/7p/8/1p4P1/1P1Rq1P1/1N4BP/1NrR3K', '4q2k/2r1r1p1/4Pn1p/p1p2R2/P2pQ2P/1P1B1R2/6P1/6K1', '1rq3k1/1p2rp2/2n1p1pb/pRN4p/P1PpQ3/3P2PP/5PB1/1R4K1',
  'kr2r3/3b1p1p/pq3p2/2bP1p1N/2pN4/P1Q2R1P/1PP3P1/1K1R4', '3r2k1/pb1r1pp1/1pn2q1p/3B4/6Q1/P4NP1/1P3PP1/3RR1K1', 'rn2r1k1/pp3p1p/3p2p1/2pP3P/2P5/2N5/PPKQ3P/1R3B1q',
  '2R5/4bppk/1p1p4/5R1P/4PQ2/5P2/r4q1P/7K', '3r1k2/pR3pbn/r6p/2p1P3/2P3RP/1KB2N2/8/8', '6rk/5pqp/1pnr4/p1pnPp2/8/PP1PPNPP/5Q1K/1R2RB2',
  'r1b1r1k1/1p4p1/8/pPpq1p1p/3npR1P/2QP2P1/PB2P1B1/1R2K3', 'r3qr1k/pb1n2pp/1p1bp3/5pB1/2BP3R/1Q3N2/PP3PPP/2R3K1', '2r3k1/2bq1p1p/2R5/3rp1p1/2QP4/p3P1B1/6PP/R5K1',
  '3rrbk1/7b/2pq3p/2p1pppn/2P5/1PNP1PNP/1B3QP1/1R1R3K', '4r1k1/pp3p2/2p1r1q1/3pn1p1/4Pn1p/1PR2PP1/PB3Q1P/3R1BK1', '1kr5/3p1pR1/p3p2p/1p2PP1P/1q1NQ3/bPr5/P1P5/1K1R4',
  '3r4/4k2p/1rp3p1/8/p3pnN1/PbN1K3/1P2P2P/2R2R2', '2q2rk1/6bp/4pnp1/p2p4/Nn1P4/1P2B1PP/1N1Q1P2/2R2K2', '8/1pb3k1/2p1r1p1/p2p2np/3P1q2/P4P2/1P3QPP/1B2R1BK',
  '5bk1/6r1/2p4n/2N3R1/3P2b1/r4qB1/3Q1P2/4R1K1', '2bq2rk/pr2p1bp/2np4/2p2p1P/2P1PB2/1PN1RN2/P4QP1/5RK1', 'r4r2/bp1kqpR1/p1pp3p/4Pp2/3P4/2P5/PP1Q4/2KBR3',
  'r2r4/4b2k/pq4pB/1p1p1p2/P1B1pP2/6QP/2P3P1/1R3R1K', 'r3r1k1/4Bpbp/3p2p1/2pP4/Pn2PnqP/2N2NP1/1P3P2/R2QR1K1', 'r4rk1/1bq1np1p/p4np1/6B1/1p1R4/P1N2N2/1PQ2PPP/1B4K1',
  'r1qr2k1/pp3bpp/n7/1NbP1p2/Qp2pN2/P3P1BP/5PP1/2RR2K1', '5b1k/3q1p2/p4p2/1p1P3r/5PbN/P1r2BP1/7P/3RRQ1K', '3r4/2p3kp/1p3p2/p1p1PQr1/P1Pq4/3P1Pp1/2P3K1/4RR2',
  '3r3k/q5pp/p2P2b1/Pp1Qp1Pn/1P6/2r2P2/B3N2P/3RKR2', '5krr/1bq5/4pp2/4Rp2/1P6/5PP1/1Q1N3P/3R2K1', '5rk1/5qp1/4n1Np/p1ppQ3/Prb3PP/4P1KB/5P2/1R2R3',
  '1rb3k1/p2p1pb1/2p3pp/2Bn4/1P2N1PP/q4N1B/2QKP3/3R4', 'br3n1R/3knQ2/p2q2p1/3P4/1rp3P1/2N2P2/1PK1B3/1R6', '3r1q1k/p2n2pp/5p2/3BbP1Q/2PpR3/3P4/Pr3B1P/5R1K',
  'R7/1p3pp1/1Pb2k2/p1np1n2/P3p3/2N3P1/2K3P1/7R', '3r1rk1/2N1p3/5bp1/1p2n2p/3np1BP/P3B3/3R1PP1/3R2K1', '2r5/1pPR2R1/p3k3/2BnP3/P4nP1/7r/1P6/5K2',
  '4r1rk/1p2n2p/2p2p2/5P2/3PpR2/pPN1P2P/P7/1K5R', '6kr/pp1r1pp1/1b1Pp2p/2p1Pb1P/2B3q1/PPB5/4Q1P1/R4RK1', '5rk1/pp1qnr1p/4b1p1/3pBn2/3Pp2Q/2P1N2P/PP2BRP1/5RK1',
  '1k1r4/4bp2/Bq1pp3/2n3p1/4n1P1/R4N2/1PP2Q2/1K3R2', '6r1/pp6/4P3/5P1p/Pp1n3P/1P1p2P1/4k1K1/2R1B3', 'rr4k1/3b1p2/2p2npp/4N3/p3PP2/4R2P/1PB3P1/3R2K1',
  '7Q/2p1q3/7p/pB2rkp1/4R3/P1P2P2/P5PK/3r4', 'r1q3k1/1Np2pp1/pr3b1p/3P1b2/8/1Q3P2/PP4PP/2R1RB1K', '3R2bk/1p5p/2p2p2/p7/2P4P/3Q4/5PP1/q3rBK1',
  'r2qnk2/ppp1N1pQ/3p1p2/2b5/2b2P1B/8/P1P3PP/1R5K', '2r5/p3bp2/2p3k1/2P2ppp/3P4/3K1B1P/P4PP1/1R6', '5rk1/4q1p1/1pb4p/4n3/2P1p3/1P2Q1P1/4BN1P/R5K1',
  '1r6/4npk1/1p1n2pp/p1p1p3/P1P1P3/2P1NPPP/4KB2/1R6', 'r5k1/p1b1nbp1/1pp1rp1B/8/P1PqN1Q1/3N3P/4RPP1/4R1K1', 'r5k1/1p3pp1/4p2p/PP3n2/1Q6/4PP1P/1B2qP2/2R3K1',
  '7r/1Rnkpp1p/6p1/r7/p2P4/2N5/P2K1PPP/7R', 'r1br4/pp2qpk1/8/4pR2/2P4P/P7/1PQ1KPP1/5B1R', '4r1k1/1p1b1ppp/1q3n2/p2p4/3Nr3/1NQ1R2P/PPP2PP1/4R1K1'];
const DESIGNS = SETS.map(s => s[0]).concat(BOARDS.filter(b => b[6] !== 'gift').map(b => 'b-' + b[0]), PSETS.filter(p => p[2] !== 'gift').map(p => 'p-' + p[0]));
const posFor = (b, p, set) => POSN[Math.max(0, DESIGNS.indexOf(set === 's-ny27' ? 's-gold' : set || (b ? 'b-' + b : 'p-' + p))) % POSN.length];
const FRAME = '<svg class="sk-f" viewBox="0 0 400 430" aria-hidden="true"><path d="M13 1.500H387A11.5 11.5 0 0 1 398.5 13V376A11.5 11.5 0 0 1 387 387.500H268C250 387.5 246 396 238 407.500S224 428.5 206 428.500H13A11.5 11.5 0 0 1 1.5 417V13A11.5 11.5 0 0 1 13 1.500Z" fill="none" stroke="currentColor" stroke-width="1.5"/><path class="sk-b" d="M13 1.500H387A11.5 11.5 0 0 1 398.5 13V376A11.5 11.5 0 0 1 387 387.500H268C250 387.5 246 396 238 407.500S224 428.5 206 428.500H13A11.5 11.5 0 0 1 1.5 417V13A11.5 11.5 0 0 1 13 1.500Z"/><path class="sk-l" d="M13 1.500H387A11.5 11.5 0 0 1 398.5 13V376A11.5 11.5 0 0 1 387 387.500H268C250 387.5 246 396 238 407.500S224 428.5 206 428.500H13A11.5 11.5 0 0 1 1.5 417V13A11.5 11.5 0 0 1 13 1.500Z" pathLength="1"/></svg>';
const sw = (b, p) => { const B = BOARDS.find(x => x[0] === b) || BOARDS[0]; return `<span class="sk-m" aria-hidden="true"><i style="background:${B[2]}">${svgFor(p, 'b', 'n')}</i><i style="background:${B[3]}">${svgFor(p, 'w', 'n')}</i></span>`; };
const card = (img, name, tag, b, p) => `<button type="button" class="sk" data-b="${b || ''}" data-p="${p || ''}" data-n="${img}">${FRAME}<img src="skins/${img}.webp" alt="" loading="lazy" decoding="async">${sw(b || SET.board, p || SET.pieces)}<span class="sk-n">${esc(name)} <em>${esc(tag)}</em></span></button>`;
const sk = page('skins');
let drawn = false;
function drawSkins(){
  const sec = (h, sub, list) => `<div class="sk-s"><h3>${h}</h3><p class="sub">${sub}</p><div class="sk-g">${list.join('')}</div></div>`;
  sk.innerHTML = `<div class="ih"><h2 id="skins-h">Skins</h2><span class="lbl2" id="sk-now" role="status"></span></div>`
    + (nyShown() ? sec('New Year 2027', hasGift('ny27') ? 'Yours to keep.' : 'For everyone who has an account between 28 December and 2 January, Japan time. It stays yours afterwards.', [card('s-ny27', '2027', 'Gold leaf', 'ny27', 'ny27')]) : '')
    + sec('Sets', 'A board and pieces that belong together.', SETS.map(s => card(s[0], s[1], s[2], s[3], s[4])))
    + sec('Boards', 'Keep your pieces, change what they stand on.', BOARDS.filter(b => !b[6]).map(b => card('b-' + b[0], b[1], KIND[b[0]] || 'Matte', b[0], '')))
    + sec('Pieces', 'Keep your board, change the army.', PSETS.filter(p => !p[2]).map(p => card('p-' + p[0], p[1], PKIND[p[0]] || '', '', p[0])))
    + sec('Racing teams', 'One full set for each of the 11 teams on the 2026 grid. Fan designs in team colours, not official.', TEAMS.map(t => card('t-' + t[0], t[1], '2026', 'f1-' + t[0], 'f1-' + t[0])));
  drawn = true; markSkins();
}
/* the New Year set: for every account that is used while the season is on, and kept from then on, in this browser
   (ch.gift) and with the account (its private settings) */
const nyNow = () => Date.now() >= window.NY_START && Date.now() < window.NY_END, nyShown = () => nyNow() || hasGift('ny27');
const gdlg = document.createElement('dialog'); gdlg.className = 'gdlg'; gdlg.setAttribute('aria-labelledby', 'gdlg-h'); document.body.appendChild(gdlg);
const giftOf = () => store.get('ch.gift', null) || {};
function give(t){ if (hasGift('ny27')) return; const g = giftOf(); g.ny27 = {t:t || Date.now(), who:acctName}; store.set('ch.gift', g); drawn = false; if (mode === 'skins') drawSkins(); if (mode === 'set') renderSettings(); tell(); }
let tellT = 0, acctName = null;
function tell(){ clearTimeout(tellT); tellT = setTimeout(() => {
  const g = giftOf(); if (!g.ny27 || g.ny27.seen || gdlg.open || !['home', 'skins', 'acct', 'news', 'info', 'rank', 'games', 'ach'].includes(mode)) return;   // never over a board
  if ($('ld') || document.querySelector('dialog[open]') || document.hidden) return tell();
  g.ny27.seen = 1; store.set('ch.gift', g);
  gdlg.innerHTML = `<img src="skins/s-ny27.webp" alt="" width="552" height="423"><h2 id="gdlg-h">New Year 2027</h2><p>A board and pieces for your account. They are yours to keep.</p><div><button type="button" class="btn primary" data-g="on">Use them now</button><button type="button" class="btn" data-g="no">Later</button></div>`;
  try { gdlg.showModal(); } catch(e){ gdlg.setAttribute('open', ''); }
  LX.emit('gift', {id:'ny27'});
}, 2600); }
gdlg.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b && e.target !== gdlg) return; if (b && b.dataset.g === 'on') { SET.board = SET.pieces = 'ny27'; setChanged(); if (mode === 'skins') markSkins(); } gdlg.close(); });
let acctOn = false;
const earn = () => { if (acctOn && nyNow()) give(); };
LX.on('acct', d => { acctOn = !!(d && d.on); acctName = d && d.name || null; earn(); }); LX.on('season', () => { earn(); drawn = false; if (mode === 'skins') drawSkins(); }); LX.on('mode', () => { earn(); if (hasGift('ny27')) tell(); });
/* after a log-in on another device: the account brings it along, or gets it from here */
LX.on('acct:gift', t => { if (t) return give(t); earn(); const g = giftOf().ny27; if (g && (nyNow() || g.who && g.who === acctName) && window.ACCT && ACCT.gift) ACCT.gift.set(g.t); });
function markSkins(){
  sk.querySelectorAll('.sk').forEach(c => { const b = c.dataset.b, p = c.dataset.p; c.setAttribute('aria-pressed', (!b || b === SET.board) && (!p || p === SET.pieces)); });
  const B = BOARDS.find(b => b[0] === SET.board), P = PSETS.find(p => p[0] === SET.pieces), n = $('sk-now'); if (n && B && P) n.textContent = B[6] && B[0] === P[0] ? `On your board: ${B[1]}` : `On your board: ${B[1]} board, ${P[1]} pieces`;
}
sk.addEventListener('click', e => { const c = e.target.closest('.sk'); if (!c) return; if (c.dataset.b === 'ny27' && !hasGift('ny27')) { if (window.ACCT) ACCT.open('new'); return; } if (c.dataset.b) SET.board = c.dataset.b; if (c.dataset.p) SET.pieces = c.dataset.p; setChanged(); markSkins(); });
/* pointing at a card: the lights come up, the render leans towards the cursor, light sweeps across its own outline and
   a copper line draws the frame. Mouse and trackpad only; with reduced motion only the light changes */
{
  const NS = 'http://www.w3.org/2000/svg', box = document.createElementNS(NS, 'svg'); box.setAttribute('width', 0); box.setAttribute('height', 0); box.setAttribute('aria-hidden', 'true'); box.style.position = 'absolute';
  box.innerHTML = '<defs><radialGradient id="sk-gl" gradientUnits="userSpaceOnUse" cx="200" cy="180" r="300"><stop offset="0" stop-color="#C98F5C" stop-opacity=".30"/><stop offset=".55" stop-color="#8A5A34" stop-opacity=".12"/><stop offset="1" stop-color="#8A5A34" stop-opacity="0"/></radialGradient></defs>';
  document.body.appendChild(box); const gl = box.querySelector('#sk-gl'), sheen = el('span', 'sk-sh'); let on = null, q = 0, px = 0, py = 0;
  /* the real board with the real pieces */
  const cells = pos => pos.split('/').flatMap(r => [...r].flatMap(c => /\d/.test(c) ? Array(+c).fill('') : [c])), pv = el('span', 'sk-pv'); let pvT = 0;
  const show = c => { const b = c.dataset.b || SET.board, p = c.dataset.p || SET.pieces, th = b === 'std' ? 'cinema' : b;
    pv.innerHTML = `<span class="frame nocoord${b === 'f1' ? ' f1' : ''}"${b === 'f1' ? '' : ` data-theme="${th}"`}><span class="bwrap"><span class="board">${cells(posFor(c.dataset.b, c.dataset.p, /^s-/.test(c.dataset.n) ? c.dataset.n : '')).map((x, i) => `<span class="sq${(i + (i >> 3)) % 2 ? ' d' : ''}">${x ? `<span class="pc">${svgFor(p, x === x.toUpperCase() ? 'w' : 'b', x.toLowerCase())}</span>` : ''}</span>`).join('')}</span></span></span>`;
    c.appendChild(pv); void pv.offsetWidth; c.classList.add('see'); };
  const unsee = () => { clearTimeout(pvT); sk.querySelectorAll('.see').forEach(c => c.classList.remove('see')); };
  sk.addEventListener('focusin', e => { const c = e.target.closest('.sk'); if (c && c.matches(':focus-visible')) { unsee(); show(c); } }); sk.addEventListener('focusout', unsee);
  let tap = false; sk.addEventListener('pointerdown', e => { tap = e.pointerType === 'touch'; }); sk.addEventListener('click', e => { const c = e.target.closest('.sk'); if (tap && c) { unsee(); show(c); } });
  const leave = () => { if (!on) return; unsee(); on.classList.remove('hot'); on.style.removeProperty('--rx'); on.style.removeProperty('--ry'); on = null; };
  const lean = () => { q = 0; if (!on) return; const r = on.getBoundingClientRect(), x = Math.max(0, Math.min(1, (px - r.left) / r.width)), y = Math.max(0, Math.min(1, (py - r.top) / r.height));
    gl.setAttribute('cx', (x * 400).toFixed(0)); gl.setAttribute('cy', (y * 430).toFixed(0)); if (!still()) { on.style.setProperty('--ry', ((x - .5) * 26).toFixed(1) + 'deg'); on.style.setProperty('--rx', ((.5 - y) * 20).toFixed(1) + 'deg'); } };
  sk.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return; const c = e.target.closest('.sk'); px = e.clientX; py = e.clientY;
    if (c !== on) { leave(); if (c) { on = c; c.classList.add('hot'); if (!still()) { const u = `url("${c.querySelector('img').currentSrc || c.querySelector('img').src}")`; sheen.style.webkitMaskImage = u; sheen.style.maskImage = u; c.querySelector('img').after(sheen); } pvT = setTimeout(() => { if (on === c) show(c); }, still() ? 0 : 420); } }
    if (on && !q) q = requestAnimationFrame(lean);
  });
  sk.addEventListener('pointerleave', leave); LX.on('mode', leave);
}
/* Settings: the board beside the pickers tries on whatever you point at, and goes back when you leave; each design brings its own position */
{
  let worn = '';
  const wear = (b, p) => { const k = (b || '') + '|' + (p || ''); if (k === worn || !B.G) return; worn = k; const b0 = SET.board, p0 = SET.pieces, G0 = B.G, l0 = B.last; if (b) SET.board = b; if (p) SET.pieces = p; if (b || p) { B.G = new Chess(posFor(b, p) + ' w - - 0 1'); B.last = null; }
    try { applyFrame(); renderBoard(); } finally { SET.board = b0; SET.pieces = p0; B.G = G0; B.last = l0; } };
  ['opt-board', 'opt-pieces'].forEach(id => { const g = $(id); if (!g) return;
    g.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const o = e.target.closest('.opt'); wear(o && o.dataset.board, o && o.dataset.pieces); });
    g.addEventListener('pointerleave', () => wear()); g.addEventListener('click', e => { worn = ''; const o = e.target.closest('.opt'), id = o && (o.dataset.board || o.dataset.pieces); if (id && matchMedia('(hover: hover)').matches && g.matches(':hover')) wear(o.dataset.board, o.dataset.pieces); }); });
}
/* columns drift at different speeds as the page scrolls */
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };
let dq = 0;
function drift(){ dq = 0; if (mode !== 'skins' || still()) return;
  sk.querySelectorAll('.sk-g').forEach(g => { const r = g.getBoundingClientRect(), n = getComputedStyle(g).gridTemplateColumns.split(' ').length; if (r.bottom < -200 || r.top > innerHeight + 200) return;
    const t = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; g.style.setProperty('--dr', n > 2 ? Math.max(-46, Math.min(46, t * 30)).toFixed(1) + 'px' : '0px'); }); }
addEventListener('scroll', () => { if (mode === 'skins' && !dq) dq = requestAnimationFrame(drift); }, {passive:true});
LX.page('skins', {el:'skins', stage:false, nav:{label:'Skins'}, enter(){ if (!drawn) drawSkins(); else markSkins(); drift(); }});

/* ---------- leaderboards: open, women, and players on this site ---------- */
const RL = {who:'open', tc:'c'};
const FED2 = {KAZ:'Kazakhstan', SUI:'Switzerland', GEO:'Georgia', EST:'Estonia', MGL:'Mongolia', SWE:'Sweden', PER:'Peru', BEL:'Belgium', CRO:'Croatia', CZE:'Czechia', ITA:'Italy', CAN:'Canada', BRA:'Brazil', HKG:'Hong Kong', TOG:'Togo', SVK:'Slovakia', MNC:'Monaco', KUW:'Kuwait', IRL:'Ireland', LAT:'Latvia', SGP:'Singapore', MLT:'Malta', LUX:'Luxembourg', CYP:'Cyprus', IOM:'Isle of Man', FIN:'Finland', TPE:'Chinese Taipei', COL:'Colombia', KGZ:'Kyrgyzstan', UAE:'United Arab Emirates', JOR:'Jordan', POR:'Portugal', JPN:'Japan',
  ARG:'Argentina', AUS:'Australia', NZL:'New Zealand', KOR:'South Korea', PHI:'Philippines', INA:'Indonesia', MAS:'Malaysia', THA:'Thailand', RSA:'South Africa', EGY:'Egypt', SCO:'Scotland', WLS:'Wales', ISL:'Iceland', LTU:'Lithuania', MDA:'Moldova', MNE:'Montenegro', BIH:'Bosnia and Herzegovina', MKD:'North Macedonia', ALB:'Albania', CHI:'Chile', ECU:'Ecuador', CUB:'Cuba', PAR:'Paraguay', URU:'Uruguay', SRI:'Sri Lanka', BAN:'Bangladesh', NEP:'Nepal', PAK:'Pakistan', TKM:'Turkmenistan', TJK:'Tajikistan', MAR:'Morocco', ALG:'Algeria', TUN:'Tunisia', NGR:'Nigeria', KEN:'Kenya', LBN:'Lebanon', KSA:'Saudi Arabia', QAT:'Qatar'};
for (const k in FED2) if (!FEDS[k]) FEDS[k] = FED2[k];
/* the other federations, so that anyone can enter their own country under Tournaments > Near you */
const FED3 = {AFG:'Afghanistan', AND:'Andorra', ANG:'Angola', ANT:'Antigua and Barbuda', ARU:'Aruba', BAH:'Bahamas', BRN:'Bahrain', BAR:'Barbados', BIZ:'Belize', BEN:'Benin', BER:'Bermuda', BHU:'Bhutan',
  BOL:'Bolivia', BOT:'Botswana', IVB:'British Virgin Islands', BRU:'Brunei', BUR:'Burkina Faso', BDI:'Burundi', CAM:'Cambodia', CMR:'Cameroon', CPV:'Cape Verde', CAY:'Cayman Islands', CAF:'Central African Republic',
  CHA:'Chad', COM:'Comoros', CGO:'Congo', CRC:'Costa Rica', CIV:"Côte d'Ivoire", COD:'DR Congo', DJI:'Djibouti', DMA:'Dominica', DOM:'Dominican Republic', ESA:'El Salvador', GEQ:'Equatorial Guinea', ERI:'Eritrea',
  SWZ:'Eswatini', ETH:'Ethiopia', FAI:'Faroe Islands', FIJ:'Fiji', GAB:'Gabon', GAM:'Gambia', GHA:'Ghana', GRN:'Grenada', GUM:'Guam', GUA:'Guatemala', GCI:'Guernsey', GUI:'Guinea', GUY:'Guyana', HAI:'Haiti',
  HON:'Honduras', IRQ:'Iraq', JAM:'Jamaica', JCI:'Jersey', KOS:'Kosovo', LAO:'Laos', LES:'Lesotho', LBR:'Liberia', LBA:'Libya', LIE:'Liechtenstein', MAC:'Macau', MAD:'Madagascar', MAW:'Malawi', MDV:'Maldives',
  MLI:'Mali', MTN:'Mauritania', MRI:'Mauritius', MOZ:'Mozambique', MYA:'Myanmar', NAM:'Namibia', NRU:'Nauru', NCA:'Nicaragua', NIG:'Niger', OMA:'Oman', PLW:'Palau', PLE:'Palestine', PAN:'Panama',
  PNG:'Papua New Guinea', PUR:'Puerto Rico', RWA:'Rwanda', SKN:'Saint Kitts and Nevis', LCA:'Saint Lucia', VIN:'Saint Vincent and the Grenadines', SMR:'San Marino', STP:'São Tomé and Príncipe', SEN:'Senegal',
  SEY:'Seychelles', SLE:'Sierra Leone', SOL:'Solomon Islands', SOM:'Somalia', SSD:'South Sudan', SUD:'Sudan', SUR:'Suriname', SYR:'Syria', TAN:'Tanzania', TLS:'Timor-Leste', TTO:'Trinidad and Tobago',
  UGA:'Uganda', ISV:'US Virgin Islands', VEN:'Venezuela', YEM:'Yemen', ZAM:'Zambia', ZIM:'Zimbabwe'};
for (const k in FED3) if (!FEDS[k]) FEDS[k] = FED3[k];
const rk = $('rank'), rbar = el('div', 'rk-tabs', `<div class="seg" role="group" aria-label="Leaderboard"><button type="button" data-rw="open">Open</button><button type="button" data-rw="women">Women</button><button type="button" data-rw="site">On this site</button></div>
  <div class="seg" id="rk-tc" role="group" aria-label="Time control"><button type="button" data-rt="c">Classical</button><button type="button" data-rt="r">Rapid</button><button type="button" data-rt="b">Blitz</button></div>`);
rk.querySelector('.ih').after(rbar);
const site = el('div', 'rk-site'); site.hidden = true; rbar.after(site);
const fideBase = () => { const f = FEED.fide; return Array.isArray(f) && f.length >= 50 ? f : FEED0.fide; };
async function ranks(){
  rbar.querySelectorAll('[data-rw]').forEach(b => b.setAttribute('aria-pressed', b.dataset.rw === RL.who)); rbar.querySelectorAll('[data-rt]').forEach(b => b.setAttribute('aria-pressed', b.dataset.rt === RL.tc));
  const S = RL.who === 'site'; site.hidden = !S; $('rk-tc').hidden = S;
  ['rk-stats', 'rk-feds'].forEach(i => { $(i).hidden = S; }); rk.querySelector('.rkgrid').hidden = S; $('rk-src').hidden = S;
  if (S) { $('rk-h').textContent = 'Players on this site'; site.innerHTML = window.ACCT && ACCT.lb ? ACCT.lb() : ''; return; }
  const key = RL.who + RL.tc;
  if (key !== 'openc') await world();
  if (key !== RL.who + RL.tc) return;
  const L = key === 'openc' ? fideBase() : WORLD && WORLD[{openr:'openRapid', openb:'openBlitz', womenc:'women', womenr:'womenRapid', womenb:'womenBlitz'}[key]];
  if (!L) { $('rk-src').textContent = 'This list could not be loaded. Check your connection and try again.'; return; }
  RK.list = L; RK.fed = 'All'; RK.q = ''; $('rk-q').value = ''; RK.sel = 1; RK.when = key === 'openc' ? null : WORLD.list; RK.kind = {c:'standard', r:'rapid', b:'blitz'}[RL.tc];
  $('rk-h').textContent = `FIDE top ${L.length}${RL.who === 'women' ? ' women' : ''}`;
  renderRank();
}
rbar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.rw) RL.who = b.dataset.rw; if (b.dataset.rt) RL.tc = b.dataset.rt; ranks(); });
window.RANKS = {base:() => RL.who === 'open' && RL.tc === 'c'};
LX.on('mode', d => { if (d && d.mode === 'rank') ranks(); });
LX.on('acct', () => { if (mode === 'rank' && RL.who === 'site') ranks(); });

/* ---------- facts: only in games against the computer and in analysis ---------- */
const dyk = $('dyk'); let factT = 0, factAt = 0;
function placeFact(){
  if (!dyk) return;
  let host = null, before = null;
  if ((mode === 'play' || mode === 'var') && PL && !PL.over && PL.G && PL.G.history().length) { host = $('play-panel'); before = $('play-nav'); }
  else if (mode === 'ana') { host = $('ana-play'); before = host && host.querySelector('.navbar'); }
  else if (mode === 'rev') { host = $('rev-panel'); before = $('rev-sum'); }
  dyk.hidden = !host; if (!host) return;
  if (dyk.parentNode !== host) { host.insertBefore(dyk, before && before.parentNode === host ? before : null); showFact(true); factAt = Date.now(); }
  if (Date.now() - factAt > 40000) { showFact(true); factAt = Date.now(); }
}
['mode', 'play:render', 'play:move', 'game:start', 'game:end'].forEach(n => LX.on(n, () => { clearTimeout(factT); factT = setTimeout(placeFact, 60); }));
setInterval(() => { if (!document.hidden && dyk && !dyk.hidden) placeFact(); }, 10000);

/* ---------- rating: what is at stake before a game, what changed after it ---------- */
const stake = el('p', 'stake'); stake.id = 'stake'; const xl = $('xpline'); if (xl) xl.after(stake);
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
function showStake(){
  try { const b = curBot(); if (b && b.group === 'coach') { stake.textContent = 'A lesson, not a rated game.'; return; } } catch(e){}
  const me = window.ACCT && ACCT.me && ACCT.me();
  if (!me) { stake.innerHTML = 'Your rating moves after every game once you have an account. <button type="button" class="linkbtn" data-go="acct">Create one</button>'; return; }
  let r = null; try { const b = curBot(); r = b ? b.rating : PL.elo; } catch(e){}
  const s = r && ACCT.stakes ? ACCT.stakes(r) : null; if (!s) { stake.textContent = ''; return; }
  stake.innerHTML = `<span>Your rating <b>${me.rating}</b></span><span>Win <b class="up">${sg(s[0])}</b></span><span>Draw <b>${sg(s[1])}</b></span><span>Loss <b class="dn">${sg(s[2])}</b></span>`;
}
LX.on('play:render', showStake); LX.on('acct', showStake); LX.on('mode', d => { if (d && (d.mode === 'play' || d.mode === 'var')) showStake(); });
let last = null, run = 0, runAt = 0;
LX.on('rating', r => { last = r; addRating(); });
LX.on('game:end', d => { if (!d || d.local) return; const now = Date.now(); run = now - runAt < 1200000 ? run + 1 : 1; runAt = now; });
function addRating(){
  const c = document.querySelector('.d2-end.in .d2e-card'); if (!c || c.querySelector('.rt')) return;
  const box = el('div', 'rt'), me = window.ACCT && ACCT.me && ACCT.me(), fresh = last && Date.now() - last.at < 8000 ? last : null;
  if (fresh) {
    box.innerHTML = `<span class="rt-l">Rating</span><b class="rt-n">${fresh.from}</b><i class="${fresh.delta > 0 ? 'up' : fresh.delta < 0 ? 'dn' : ''}">${sg(fresh.delta)}</i>`;
    c.querySelector('.d2e-top').after(box);
    const n = box.querySelector('.rt-n'), t0 = performance.now() + 350, D = still() ? 1 : 900;
    (function step(t){ const k = Math.max(0, Math.min(1, (t - t0) / D)), e = 1 - Math.pow(1 - k, 3); n.textContent = Math.round(fresh.from + fresh.delta * e); if (k < 1 && n.isConnected) requestAnimationFrame(step); })(performance.now());
  } else if (!me) box.innerHTML = '<span class="rt-l">Want a rating for games like this?</span> <button type="button" class="linkbtn" data-go="acct">Create an account</button>';
  else return;
  if (!box.isConnected) c.querySelector('.d2e-top').after(box);
  if (run >= 5) box.after(el('p', 'rest', `${run} games in a row. This is a good moment for a break.`));
}
new MutationObserver(ms => { for (const m of ms) if (m.target.classList && m.target.classList.contains('d2-end') && m.target.classList.contains('in')) addRating(); }).observe(document.querySelector('#stage') || document.body, {subtree:true, attributes:true, attributeFilter:['class'], childList:false});

/* ---------- tournaments ---------- */
const T = page('tour'); let tab = 'here', db = null, uid = null, entries = [], dbP = null, off = null;
const TT = {c:'Classical', r:'Rapid', b:'Blitz', o:'Other'};
/* arenas run on a fixed timetable (UTC), the same for everyone */
const DEF = [
  {k:'hb', n:'Bullet Hour', base:60, inc:0, min:30, at:d => d.getUTCHours() % 2 === 0},
  {k:'db', n:'Daily Blitz', base:180, inc:2, min:60, at:d => d.getUTCHours() === 11},
  {k:'dr', n:'Daily Rapid', base:600, inc:0, min:90, at:d => d.getUTCHours() === 3},
  {k:'wc', n:'Weekend Cup', base:300, inc:0, min:120, at:d => d.getUTCHours() === 7 && (d.getUTCDay() === 6 || d.getUTCDay() === 0)},
  {k:'fr', n:'Freestyle Sunday', base:180, inc:2, min:60, k960:true, at:d => d.getUTCHours() === 12 && d.getUTCDay() === 0}
];
function timetable(now, hours){
  const out = [], h0 = Math.floor(now / 3600000) - 2;
  for (let h = h0; h <= h0 + hours; h++) { const s = h * 3600000, d = new Date(s); for (const a of DEF) if (a.at(d) && s + a.min * 60000 > now) out.push({id:a.k + '-' + h, a, s, e:s + a.min * 60000}); }
  return out.sort((x, y) => x.s - y.s || x.a.min - y.a.min);
}
const arenaOf = id => { const m = /^([a-z]{2})-(\d{5,7})$/.exec(id || ''), a = m && DEF.find(x => x.k === m[1]); return a ? {id, a, s:m[2] * 3600000, e:m[2] * 3600000 + a.min * 60000} : null; };
const KEY = 'ch.arena'; let ME = store.get(KEY, null); if (!ME || typeof ME !== 'object' || !ME.e) ME = {e:{}};
const int = (v, m) => Number.isFinite(+v) ? Math.max(0, Math.min(m, Math.round(+v))) : 0;
const cleanE = (x, id) => { const o = x && x.e && x.e[id]; return o && typeof o === 'object' ? {p:int(o.p, 9999), g:int(o.g, 999), w:int(o.w, 999), s:int(o.s, 999)} : null; };
function connect(){
  return dbP || (dbP = (async () => {
    const use = n => { try { return window.claude && window.claude.use ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null); } catch(e){ return Promise.resolve(null); } };
    const [u, d] = await Promise.all([use('user'), use('db')]);
    try { const m = u && await u.me(); uid = m && typeof m.id === 'string' ? m.id : null; } catch(e){}
    db = uid ? d : null; if (!db) return;
    try { const s = await db.doc('arena/' + uid).get(); if (s.exists) { const x = s.data(); if (x && x.e) for (const k in x.e) { const c = cleanE(x, k), m = ME.e[k]; if (c && arenaOf(k) && (!m || c.g > m.g)) ME.e[k] = Object.assign({j:arenaOf(k).s}, c); } } } catch(e){}
    try { off = db.collection('arena').limit(200).onSnapshot(q => { entries = q.docs.map(x => { const v = x.exists ? x.data() : null; return v && typeof v.h === 'string' ? {id:x.id, h:v.h.replace(/[^A-Za-z0-9_]/g, '').slice(0, 20), av:v.av, r:int(v.r, 3400), e:v.e} : null; }).filter(x => x && x.h); if (mode === 'tour') here(); bar(); }, () => {}); } catch(e){}
  })());
}
function saveMe(){
  const keep = Object.keys(ME.e).filter(arenaOf).sort((a, b) => arenaOf(b).s - arenaOf(a).s).slice(0, 8); ME.e = Object.fromEntries(keep.map(k => [k, ME.e[k]])); store.set(KEY, ME);
  const m = window.ACCT && ACCT.me && ACCT.me(); if (!db || !uid || !m) return;
  db.doc('arena/' + uid).set({v:1, h:m.name, av:m.av || '', r:m.rating, e:Object.fromEntries(keep.map(k => { const {p, g, w, s} = ME.e[k]; return [k, {p, g, w, s}]; })), upd:Date.now()}).catch(() => {});
}
function table(id){
  const m = window.ACCT && ACCT.me && ACCT.me(), rows = entries.filter(x => x.id !== uid).map(x => { const c = cleanE(x, id); return c ? Object.assign({h:x.h, av:x.av, r:x.r}, c) : null; }).filter(Boolean);
  if (ME.e[id] && m) rows.push(Object.assign({h:m.name, av:m.av, r:m.rating, me:true}, cleanE(ME, id)));
  return rows.sort((a, b) => b.p - a.p || b.w - a.w || a.g - b.g || b.r - a.r);
}
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const tcn = a => `${a.base / 60}+${a.inc}${a.k960 ? ' Chess960' : ''}`;
const left = ms => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : m >= 10 ? `${m} min` : `${m}:${String(s % 60).padStart(2, '0')}`; };
const clockT = t => new Date(t).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}), dayT = t => { const d = new Date(t), n = new Date(), a = new Date(n.getFullYear(), n.getMonth(), n.getDate()), k = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - a) / 86400000); return k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : d.toLocaleDateString('en-GB', {weekday:'long'}); };
const liveMine = () => { const n = Date.now(); return Object.keys(ME.e).map(arenaOf).filter(x => x && x.s <= n && x.e > n)[0] || null; };
/* results: a finished online game counts when it fits the arena, started inside it and after you joined */
LX.on('game:end', d => {
  if (!d || d.mode !== 'online' || d.local || !d.tc) return; const t0 = +d.t0 || 0;
  for (const id in ME.e) { const x = arenaOf(id), m = ME.e[id]; if (!x || d.tc.base !== x.a.base || d.tc.inc !== x.a.inc || !!x.a.k960 !== (d.n960 != null) || t0 < Math.max(x.s, m.j || 0) - 3000 || t0 > x.e) continue;
    const hot = m.s >= 2, add = (d.result === 'win' ? 2 : d.result === 'draw' ? 1 : 0) * (hot ? 2 : 1);
    m.g++; m.p += add; if (d.result === 'win') { m.w++; m.s++; } else m.s = 0;
    saveMe(); const rows = table(id), k = rows.findIndex(r => r.me) + 1; setTimeout(() => toast(`${x.a.n}: +${add} points, ${nth(Math.max(1, k))} of ${rows.length}`), 1400);
  } bar(); if (mode === 'tour') here();
});
function here(){
  const box = $('t-here'); if (!box || tab !== 'here') return; const now = Date.now(), L = timetable(now, 50), m = window.ACCT && ACCT.me && ACCT.me(), live = L.filter(x => x.s <= now), next = L.filter(x => x.s > now).slice(0, 8), mine = liveMine();
  const btn = x => ME.e[x.id] ? (x.s <= now ? `<button class="btn primary" type="button" data-play="${x.id}">Play next game</button>` : `<span class="t-in">You're in</span><button class="btn" type="button" data-out="${x.id}">Leave</button>`) : `<button class="btn${x.s <= now ? ' primary' : ''}" type="button" data-join="${x.id}">Join</button>`;
  const rows = x => { const r = table(x.id); return r.length ? `<ol class="t-tb">${r.slice(0, 20).map((p, i) => `<li${p.me ? ' class="me"' : ''}><span>${i + 1}</span>${window.ACCT && ACCT.av ? ACCT.av(p.av, 28, p.h) : ''}<b>${esc(p.h)}</b><small>${p.r}</small><i>${p.g} ${p.g === 1 ? 'game' : 'games'}</i><strong>${p.p}</strong></li>`).join('')}</ol>` : '<p class="lbl2">Nobody has joined yet. Be the first.</p>'; };
  box.innerHTML = (m ? '' : '<p class="t-note">You need a free account to join, so your name can go on the table. <button class="linkbtn" type="button" data-go="acct">Create an account</button></p>')
    + live.map(x => `<article class="t-live"><div class="t-h"><div><h3>${x.a.n}</h3><p>${tcn(x.a)} · ends in <b data-left="${x.e}">${left(x.e - now)}</b></p></div><div class="t-b">${btn(x)}</div></div>${rows(x)}</article>`).join('')
    + (live.length ? '' : `<p class="t-note">No tournament is running right now. The next one starts in <b data-left="${next[0] ? next[0].s : now}">${next[0] ? left(next[0].s - now) : ''}</b>.</p>`)
    + `<h3 class="t-sub">Coming up</h3><ul class="t-ls">${next.map(x => { const op = EVO === x.id; return `<li class="t-ev"><div class="t-two"><button type="button" class="t-row" data-ev="${x.id}" aria-expanded="${op}" aria-controls="ev-${x.id}"><span class="t-d">${dayT(x.s)}<b>${clockT(x.s)}</b></span><span class="t-n"><b>${x.a.n}</b><small>${tcn(x.a)} · ${x.a.min} minutes${table(x.id).length ? ` · ${table(x.id).length} joined` : ''}</small></span><i class="fold-x" aria-hidden="true"></i></button><span class="t-b">${btn(x)}</span></div><div class="t-det" id="ev-${x.id}"${op ? '' : ' hidden'}>${op ? arCard(x) : ''}</div></li>`; }).join('')}</ul>
    <p class="lbl2 t-how">Play as many games as you like before the time runs out. A win is 2 points and a draw is 1. After two wins in a row, points double until you stop winning. When no other player is free you meet one of the site's bots, clearly marked BOT, and those games count too. Times are in your time zone.</p>`;
}
/* ---- world and local events ---- */
/* Near you asks for your country rather than guessing it. It is kept in this browser (ch.fed: {c, t}) and, when your
   account syncs, in the account's private settings (ACCT.fed: data/users/<id>/prefs). The newer of the two wins. */
const fedOf = v => { const c = typeof v === 'string' ? v : v && typeof v === 'object' ? v.c : null;
  return typeof c === 'string' && c !== 'FID' && FEDS[c] ? {c, t:v && typeof v === 'object' && +v.t > 0 ? +v.t : 0} : null; };
let FED = fedOf(store.get('ch.fed', null)), cnEd = false;
const F = {q:'', t:'', major:true, fed:FED ? FED.c : null};
const TZ = {'Asia/Tokyo':'JPN', 'Europe/London':'ENG', 'Europe/Paris':'FRA', 'Europe/Berlin':'GER', 'Europe/Madrid':'ESP', 'Europe/Rome':'ITA', 'Europe/Zurich':'SUI', 'Europe/Vienna':'AUT', 'Europe/Budapest':'HUN', 'Europe/Belgrade':'SRB', 'Europe/Prague':'CZE', 'Europe/Amsterdam':'NED', 'Europe/Brussels':'BEL', 'Europe/Warsaw':'POL', 'Europe/Athens':'GRE', 'Europe/Stockholm':'SWE', 'Europe/Oslo':'NOR', 'Europe/Istanbul':'TUR', 'Asia/Kolkata':'IND', 'Asia/Shanghai':'CHN', 'Asia/Singapore':'SGP', 'Asia/Hong_Kong':'HKG', 'Asia/Taipei':'TPE', 'Asia/Seoul':'KOR', 'Asia/Tashkent':'UZB', 'Australia/Sydney':'AUS', 'America/New_York':'USA', 'America/Chicago':'USA', 'America/Denver':'USA', 'America/Los_Angeles':'USA', 'America/Toronto':'CAN', 'America/Sao_Paulo':'BRA'};
let tzFed = null; try { tzFed = TZ[Intl.DateTimeFormat().resolvedOptions().timeZone] || null; } catch(e){}   // only for the example in the box
function setFed(c, t, fromAcct){
  FED = {c, t}; F.fed = c; store.set('ch.fed', FED);
  if (!fromAcct && window.ACCT && ACCT.fed) ACCT.fed.set(c, t);
}
/* read from the account after every log-in: take its country if it is newer, or give it this browser's */
LX.on('acct:fed', a => {
  const acc = fedOf(a);
  if (acc && (!FED || acc.t > FED.t)) { if (FED && FED.c === acc.c) { FED.t = acc.t; store.set('ch.fed', FED); return; }
    setFed(acc.c, acc.t, true); cnEd = false; if (mode === 'tour' && tab === 'near') events(); }
  else if (FED && (!acc || FED.t > acc.t) && window.ACCT && ACCT.fed) ACCT.fed.set(FED.c, FED.t);
});
/* what people type: a name, a FIDE code in capitals, or a common other name */
const nrm = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.'’`]/g, '').replace(/&/g, ' and ')
  .replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]+/g, ' ').trim().replace(/^the /, '');
const CN_ALIAS = {'us':'USA', 'usa':'USA', 'america':'USA', 'united states of america':'USA', 'turkey':'TUR', 'czech republic':'CZE', 'taiwan':'TPE', 'korea':'KOR', 'republic of korea':'KOR',
  'holland':'NED', 'viet nam':'VIE', 'russian federation':'RUS', 'ivory coast':'CIV', 'swaziland':'SWZ', 'burma':'MYA', 'macedonia':'MKD', 'macao':'MAC', 'bosnia':'BIH', 'trinidad':'TTO',
  'east timor':'TLS', 'cabo verde':'CPV', 'republic of ireland':'IRL', 'northern ireland':'IRL', 'eire':'IRL', 'democratic republic of the congo':'COD', 'drc':'COD', 'republic of the congo':'CGO',
  'emirates':'UAE', 'saudi':'KSA', 'hong kong china':'HKG', 'kyrgyz republic':'KGZ', 'deutschland':'GER', 'espana':'ESP', 'brasil':'BRA', 'italia':'ITA', 'schweiz':'SUI', 'suisse':'SUI',
  'osterreich':'AUT', 'nederland':'NED', 'polska':'POL', 'nippon':'JPN', 'nihon':'JPN', '日本':'JPN',
  'uk':'', 'united kingdom':'', 'great britain':'', 'britain':'', 'gb':''};   // '': England, Scotland and Wales are separate in chess
const cnNames = () => Object.keys(FEDS).filter(k => k !== 'FID').map(k => [k, FEDS[k], nrm(FEDS[k])]).sort((a, b) => a[1].localeCompare(b[1]));
function findFed(txt){
  const raw = String(txt || '').trim(), q = nrm(raw);
  if (!q) return {err:'Enter your country.'};
  if (/^[A-Z]{3}$/.test(raw) && raw !== 'FID' && FEDS[raw]) return {c:raw};
  if (CN_ALIAS[q] == null && CN_ALIAS[q.replace(/ /g, '')] != null) return findFed(q.replace(/ /g, ''));
  if (CN_ALIAS[q] === '') return {err:'England, Scotland and Wales each have their own chess federation, and Northern Ireland plays under Ireland. Enter one of those.'};
  if (CN_ALIAS[q]) return {c:CN_ALIAS[q]};
  const sq = q.replace(/ /g, ''), L = cnNames(), ex = L.find(n => n[2].replace(/ /g, '') === sq); if (ex) return {c:ex[0]};   // spaces do not count: "cote d ivoire"
  const pre = q.length >= 3 ? L.filter(n => n[2].replace(/ /g, '').startsWith(sq) || n[2].split(' ').some(w => w === q)) : [];
  if (pre.length === 1) return {c:pre[0][0]};
  return {err:pre.length ? `More than one country matches “${raw}”. Choose yours from the list.` : `“${raw}” is not in the list of chess federations. Check the spelling, or choose from the list.`};
}
function cnForm(){
  const st = window.ACCT && ACCT.state ? ACCT.state() : null, acct = !!(st && st.on), synced = acct && st.remote === 'db';
  const where = synced ? "It's kept in this browser and in your account, where only you can see it." : acct ? "It's kept in this browser, with your account." : "It's kept in this browser.";
  return `<form class="t-cn" id="t-cnf" novalidate><h3 class="t-sub">${cnEd ? 'Change your country' : 'Which country are you in?'}</h3>
    <p class="t-cnp">Enter your country to see the FIDE-rated tournaments held there, with links to local events.</p>
    <div class="t-cnr"><label class="sr" for="t-cn">Country</label><input id="t-cn" type="text" list="t-cnl" autocomplete="country-name" autocapitalize="words" spellcheck="false" enterkeyhint="done"
      placeholder="${tzFed ? 'For example, ' + esc(FEDS[tzFed]) : 'Your country'}" value="${cnEd && F.fed ? esc(FEDS[F.fed]) : ''}" aria-describedby="t-cne t-cnw">
      <datalist id="t-cnl">${cnNames().map(n => `<option value="${esc(n[1])}"></option>`).join('')}</datalist>
      <button class="btn primary" type="submit">Save</button>${cnEd ? '<button class="btn" type="button" data-cn="cancel">Cancel</button>' : ''}</div>
    <p class="t-cne" id="t-cne" role="alert"></p>
    <p class="lbl2 t-cnw" id="t-cnw"><span>${where}</span>${acct ? '' : '<button class="linkbtn" type="button" data-go="acct">Log in to keep it in your account too</button>'}</p></form>`;
}
const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const day = s => +s.slice(8), mon = s => MN[+s.slice(5, 7) - 1];
const when = e => e.s.length < 10 ? `<b>${mon(e.s).slice(0, 3)}</b>date to come` : e.s === e.e ? `<b>${day(e.s)}</b>${mon(e.s).slice(0, 3)}` : e.s.slice(0, 7) === e.e.slice(0, 7) ? `<b>${day(e.s)}–${day(e.e)}</b>${mon(e.s).slice(0, 3)}` : `<b>${day(e.s)} ${mon(e.s).slice(0, 3)}</b>to ${day(e.e)} ${mon(e.e).slice(0, 3)}`;
/* every tournament opens the same card: the same lines in the same order, and a line nobody has published says so */
let EVO = null;
const http = u => typeof u === 'string' && /^https?:\/\/[^\s"'<>]+$/.test(u) ? u : null;
const tBtn = (u, t, main) => `<a class="btn${main ? ' primary' : ''}" href="${esc(u)}" target="_blank" rel="noopener">${t} ↗</a>`;
const longD = s => s.length < 10 ? `${mon(s)} ${s.slice(0, 4)}, exact date to come` : `${day(s)} ${mon(s)} ${s.slice(0, 4)}`;
function tCard(rows, btns, foot){
  return `<dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd${v ? '' : ' class="na"'}>${v || (k === 'Additional info' ? 'Nothing extra published' : k === 'Contact' ? 'Through the event page' : 'Not announced yet')}</dd></div>`).join('')}</dl><div class="t-act">${btns}</div>${foot ? `<p class="lbl2">${foot}</p>` : ''}`;
}
function evCard(e){
  const T = v => typeof v === 'string' && v.trim() ? esc(v.trim()) : '', place = [e.ven && e.p && !e.ven.toLowerCase().includes(e.p.toLowerCase()) ? `${e.ven}, ${e.p}` : e.ven || e.p, e.ven && e.ven.includes(FEDS[e.f] || '~') ? '' : FEDS[e.f] || e.f].filter(Boolean).join(', ');
  const map = e.ven || e.p ? ` <a href="https://www.google.com/maps/search/${encodeURIComponent(place)}" target="_blank" rel="noopener">Map ↗</a>` : '';
  const form = [e.t !== 'o' ? TT[e.t] : '', e.rd ? `${T(e.rd)} rounds` : '', T(e.sy).replace('System', 'system'), T(e.tc), e.mx ? `up to ${T(e.mx)} players` : ''].filter(Boolean).join(' · ');
  const doc = (Array.isArray(e.doc) ? e.doc : []).filter(http), web = http(e.web), su = http(e.su), mail = /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(e.em || '') ? e.em : '';
  const more = [T(e.nt), e.org ? `Run by ${T(e.org)}.` : ''].filter(Boolean).join(' ');
  return tCard([['Dates', e.s === e.e ? longD(e.s) : e.s.length < 10 ? longD(e.s) : `${longD(e.s)} to ${longD(e.e)}`], ['Location', place ? esc(place) + map : ''], ['Requirements', T(e.rq)], ['Entry fee', T(e.fe)], ['Sign up by', T(e.dl)], ['Format', form], ['Prizes', T(e.pz)], ['Additional info', more], ['Contact', mail ? `<a href="mailto:${esc(mail)}">${esc(mail)}</a>` : '']],
    (su ? tBtn(su, e.st === 'full' ? 'Sign-up page (full)' : 'Sign up', e.st !== 'full') : '<span class="t-na">Sign-up page not announced yet</span>') + (web && web !== su ? tBtn(web, 'Official site') : '') + (doc[0] ? tBtn(doc[0], 'Rules') : '') + tBtn(e.u, /fide\.com/.test(e.u) ? 'FIDE page' : 'Event page'));
}
/* the site's own tournaments, on the same card */
function arCard(x){
  const a = x.a;
  return tCard([['Dates', `${dayT(x.s)}, ${clockT(x.s)} to ${clockT(x.e)}`], ['Location', 'Online, on this site'], ['Requirements', 'A free account. Any rating.'], ['Entry fee', 'Free'], ['Sign up by', `Any time until it ends at ${clockT(x.e)}`], ['Format', `${tcn(a)} · as many games as you can fit into ${a.min} minutes`], ['Prizes', 'A place on the table'], ['Additional info', 'A win is 2 points and a draw is 1. After two wins in a row, points double until you stop winning. If nobody is free you play a bot, marked BOT.'], ['Contact', 'None needed']], '');
}
function evList(list){
  const t = today(); let h = '', cur = '';
  for (const e of list) { const live = e.s.length === 10 && e.s <= t, k = live ? 'On now' : `${mon(e.s)} ${e.s.slice(0, 4)}`;
    if (k !== cur) { h += (cur ? '</ul>' : '') + `<h3 class="t-sub">${k}</h3><ul class="t-ls">`; cur = k; }
    const tag = [e.p || '', FEDS[e.f] || e.f].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(', ') || 'Host to be announced';
    const k2 = String(WORLD.events.indexOf(e)), op = EVO === k2;
    h += `<li class="t-ev"><button type="button" class="t-row" data-ev="${k2}" aria-expanded="${op}" aria-controls="ev-${k2}"><span class="t-d">${when(e)}</span><span class="t-n"><b>${esc(e.n)}</b><small>${esc(tag)}</small></span><span class="t-k">${e.st === 'full' ? '<em>Full</em>' : ''}${e.t === 'o' ? '' : TT[e.t]}</span><i class="fold-x" aria-hidden="true"></i></button><div class="t-det" id="ev-${k2}"${op ? '' : ' hidden'}>${op ? evCard(e) : ''}</div></li>`; }
  return h + (cur ? '</ul>' : '');
}
const fil = () => { const t = today(), q = F.q.trim().toLowerCase(); return WORLD.events.filter(e => (e.e.length < 10 ? e.e >= t.slice(0, 7) : e.e >= t) && (!F.t || e.t === F.t) && (!q || (e.n + ' ' + e.p + ' ' + (FEDS[e.f] || '')).toLowerCase().includes(q))); };
const tools = extra => `<div class="filters">${extra}<label class="sr" for="t-q">Search events</label><input id="t-q" type="search" placeholder="Search by name or place" value="${esc(F.q)}"><label class="sr" for="t-t">Time control</label><select id="t-t"><option value="">Any time control</option>${['c', 'r', 'b'].map(k => `<option value="${k}"${F.t === k ? ' selected' : ''}>${TT[k]}</option>`).join('')}</select></div>`;
const asOf = () => { const a = WORLD.evAsOf; return `<p class="lbl2 t-how">From the FIDE calendar, the organisers' own rules and the Japan Chess Federation. Last checked on ${+a.slice(8)} ${mon(a)} ${a.slice(0, 4)}, refreshed every two weeks. Details can change, so check the event's own page before you travel or pay.</p>`; };
async function events(){
  const box = $('t-' + tab); if (!box) return;
  if (tab === 'near' && (!F.fed || cnEd)) { box.innerHTML = cnForm(); return; }
  if (!WORLD) box.innerHTML = '<p class="lbl2">Loading events…</p>'; await world(); if ($('t-' + tab) !== box) return;
  if (!WORLD) { box.innerHTML = '<p class="t-note">The events could not be loaded. Check your connection and open this tab again.</p>'; return; }
  if (tab === 'world') box.innerHTML = tools(`<div class="seg" role="group" aria-label="Event category"><button type="button" data-maj="1" aria-pressed="${F.major}">Championships and elite tournaments</button><button type="button" data-maj="" aria-pressed="${!F.major}">All FIDE-rated tournaments</button></div>`) + '<div id="t-out"></div>' + asOf();
  else if (!F.fed || cnEd) { box.innerHTML = cnForm(); return; }   // the account's country may have arrived meanwhile
  else box.innerHTML = tools(`<p class="t-cnow">Country: <b>${esc(FEDS[F.fed])}</b><button class="linkbtn" type="button" data-cn="edit" aria-label="Change country (now ${esc(FEDS[F.fed])})">Change</button></p>`) + '<div id="t-out"></div>' + asOf();
  list();
}
function list(){
  const o = $('t-out'); if (!o) return; let L = fil();
  if (tab === 'world') { L = L.filter(e => !e.l && (!F.major || e.w)); o.innerHTML = evList(L) || '<p class="t-note">No events match. Try a different word or time control.</p>'; return; }
  L = L.filter(e => e.f === F.fed); const n = FEDS[F.fed];
  o.innerHTML = (L.length ? evList(L) : `<p class="t-note">No ${F.q || F.t ? 'matching ' : ''}events in ${esc(n)} on the FIDE calendar at the moment. Smaller club tournaments are usually listed on Chess-Results.</p>`)
    + `<div class="t-more"><a class="btn primary" href="https://chess-results.com/fed.aspx?lan=1&fed=${encodeURIComponent(F.fed)}" target="_blank" rel="noopener">Local tournaments in ${esc(n)} ↗</a>${F.fed === 'JPN' ? '<a class="btn" href="https://japanchess.org/en/tournament-information-2027-2/" target="_blank" rel="noopener">Japan Chess Federation calendar ↗</a>' : ''}<a class="btn" href="https://calendar.fide.com/calendar.php" target="_blank" rel="noopener">FIDE calendar ↗</a></div>`;
}
function draw(){
  T.innerHTML = `<div class="ih"><h2 id="tour-h">Tournaments</h2></div><div class="seg t-tabs" role="group" aria-label="Kind of tournament">${[['here', 'Play here'], ['world', 'Around the world'], ['near', 'Near you']].map(([k, l]) => `<button type="button" data-tt="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div><div id="t-${tab}"></div>`;
  if (tab === 'here') { here(); connect(); } else events();
}
T.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
  if (D.ev) {   // one card open at a time; the row you pressed stays where it is
    const y = b.getBoundingClientRect().top, was = EVO === D.ev; T.querySelectorAll('.t-row[aria-expanded="true"]').forEach(r => { r.setAttribute('aria-expanded', 'false'); const d = $('ev-' + r.dataset.ev); d.hidden = true; d.innerHTML = ''; }); EVO = null;
    if (!was) { EVO = D.ev; const d = $('ev-' + D.ev), a = arenaOf(D.ev); d.innerHTML = a ? arCard(a) : evCard(WORLD.events[+D.ev]); d.hidden = false; b.setAttribute('aria-expanded', 'true'); }
    scrollBy({top:b.getBoundingClientRect().top - y, behavior:'instant'}); return;
  }
  if (D.tt) { EVO = null; cnEd = false; tab = D.tt; draw(); T.querySelector(`[data-tt="${tab}"]`).focus(); }
  else if (D.cn === 'edit') { cnEd = true; EVO = null; events(); const i = $('t-cn'); if (i) { i.focus(); i.select(); } }
  else if (D.cn === 'cancel') { cnEd = false; events().then(() => { const c = T.querySelector('[data-cn="edit"]'); if (c) c.focus(); }); }
  else if (D.maj != null) { F.major = !!D.maj; T.querySelectorAll('[data-maj]').forEach(x => x.setAttribute('aria-pressed', !!x.dataset.maj === F.major)); list(); }
  else if (D.join) { const x = arenaOf(D.join); if (!x) return; if (!(window.ACCT && ACCT.me && ACCT.me())) { goTo('acct'); return; } ME.e[x.id] = {p:0, g:0, w:0, s:0, j:Date.now()}; saveMe(); here(); bar(); toast(x.s <= Date.now() ? `You joined ${x.a.n}` : `You're in ${x.a.n}, ${dayT(x.s).toLowerCase()} at ${clockT(x.s)}`); }
  else if (D.out) { delete ME.e[D.out]; saveMe(); here(); }
  else if (D.play) start(arenaOf(D.play));
});
T.addEventListener('input', e => { if (e.target.id === 't-q') { F.q = e.target.value; list(); } if (e.target.id === 't-cn' && e.target.hasAttribute('aria-invalid')) { e.target.removeAttribute('aria-invalid'); $('t-cne').textContent = ''; } });
T.addEventListener('change', e => { if (e.target.id === 't-t') { F.t = e.target.value; list(); } });
T.addEventListener('submit', e => {
  if (e.target.id !== 't-cnf') return; e.preventDefault();
  const inp = $('t-cn'), r = findFed(inp.value);
  if (!r.c) { $('t-cne').textContent = r.err; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
  setFed(r.c, Date.now()); cnEd = false; EVO = null; toast(`Country saved: ${FEDS[r.c]}`);
  events().then(() => { const c = T.querySelector('[data-cn="edit"]'); if (c) c.focus(); });
});
function start(x){ if (!x || x.e < Date.now() || !window.OL) return; setMode('online'); scrollTo(0, 0); OL.play({mode:x.a.k960 ? '960' : 'std', variant:null, tc:{base:x.a.base, inc:x.a.inc}, where:'online'}); }
/* a line on the Online page while you are in a running arena */
const ab = el('div', 'ab'); ab.hidden = true; ab.id = 'arena-bar'; { const p = $('online-panel'); if (p) p.prepend(ab); }
function bar(){ const x = liveMine(); ab.hidden = !x; if (!x) return; const r = table(x.id), k = r.findIndex(p => p.me) + 1, m = ME.e[x.id];
  ab.innerHTML = `<span><b>${x.a.n}</b> ${m.p} points${k ? `, ${nth(k)} of ${r.length}` : ''} · <span data-left="${x.e}">${left(x.e - Date.now())}</span> left</span><button class="btn" type="button" data-ab="play">Next game</button><button class="linkbtn" type="button" data-go="tour">Table</button>`; }
ab.addEventListener('click', e => { if (e.target.closest('[data-ab]')) start(liveMine()); });
setInterval(() => { if (document.hidden) return; let over = false; document.querySelectorAll('[data-left]').forEach(n => { const t = +n.dataset.left - Date.now(); if (t <= 0) over = true; n.textContent = left(t); }); if (over) { bar(); if (mode === 'tour') here(); } }, 1000);
LX.on('acct', () => { if (mode === 'tour' && tab === 'here') here(); });
LX.page('tour', {el:'tour', stage:false, nav:{label:'Tournaments'}, enter(){ draw(); }});
LX.boot(() => { bar(); });
window.TOUR = {timetable, arenaOf, me:() => ME, table, left, start};

/* ---------- the play screen: always as tall as the window. Classes say which of its three states it is in ---------- */
const H = document.documentElement, stg = $('stage'), PP = $('play-panel');
const FITS = ['play', 'var', 'online'];
function fit(){
  const on = !stg.hidden; H.classList.toggle('stg', on); H.classList.toggle('fit', on && FITS.includes(mode));
  if (on) H.style.setProperty('--top', Math.max(0, Math.round(stg.getBoundingClientRect().top + scrollY)) + 'px');
}
const pre = el('div', 'coach'); pre.id = 'pre-coach'; PP.appendChild(pre);
function drawPre(){
  const C = COACHES.cur, t = COACHES.trend(), go = COACHES.goto();
  pre.innerHTML = `${C.medal}<div class="bubble"><div class="who">${C.name} <i>${C.tag}</i><button type="button" class="linkbtn" data-coachpick>Change coach</button></div><p>${esc(COACHES.trendText())}</p>${go ? `<button type="button" class="linkbtn" data-go="${go}">${go === 'puz' ? 'Open puzzles' : 'Open lessons'}</button>` : !t ? `<p class="lbl2">${esc(C.lines.insights[new Date().getDate() % C.lines.insights.length])}</p>` : ''}</div>`;
}
function states(){
  if (!PL || !PL.G) return; const n = PL.G.history().length, s = PL.over ? 'over' : n ? 'live' : 'pre';
  for (const k of ['pre', 'live', 'over']) { PP.classList.toggle(k, k === s); stg.classList.toggle(k, FITS.slice(0, 2).includes(mode) && k === s); }
  $('new-game').textContent = s === 'pre' ? 'Start game' : 'New game'; pre.hidden = s !== 'pre'; if (s === 'pre') drawPre();
  if (s === 'pre' && mode === 'play' && (PP.scrollHeight > PP.clientHeight + 2 || document.documentElement.scrollHeight > innerHeight + 8)) pre.hidden = true;   // no room: the set-up comes first
  const m = $('play-moves'); if (!PLAYVIEW || PLAYVIEW.k == null) m.scrollLeft = m.scrollWidth;
}
const pick = $('opp-pick'); new MutationObserver(() => PP.classList.toggle('picking', !pick.hidden)).observe(pick, {attributes:true, attributeFilter:['hidden']});
$('new-game').addEventListener('click', () => { if (!PL.G.history().length && PL.user === 'w') playStatus('Your move.'); });
LX.on('play:render', () => { states(); });
LX.on('mode', () => { fit(); states(); requestAnimationFrame(states); if (!stg.hidden) scrollTo(0, 0); requestAnimationFrame(fit); });
LX.on('acct', () => setTimeout(fit, 60));
addEventListener('resize', () => { fit(); states(); }); LX.boot(() => { fit(); states(); setTimeout(fit, 400); });
/* start typing a move anywhere and the move box opens over your name bar */
addEventListener('keydown', e => {
  if (!H.classList.contains('fit') || e.ctrlKey || e.metaKey || e.altKey || !/^[a-hKQRBNO]$/.test(e.key) || e.target.closest('input,textarea,select,dialog,[contenteditable]') || document.querySelector('dialog[open]')) return;
  const i = $('mv'); if (!i || $('typed').hidden) return; e.preventDefault(); i.focus(); i.value = e.key;
});
/* ---------- the coach in Settings (the picker itself is ft/coachpick.js) ---------- */
const setc = el('div', 'ctl setco'); { const p = $('set-panel'); if (p) p.insertBefore(setc, p.children[1] || null); }
const drawSetc = () => { const C = COACHES.cur; setc.innerHTML = `${C.medal}<div style="flex:1"><b>${C.name}</b><div class="lbl2">${C.tag}</div></div><button class="btn" type="button" data-coachpick>Change coach</button>${window.VOICE ? `<label class="setco-v"><input type="checkbox" id="opt-cvoice"${VOICE.on ? ' checked' : ''}> Coach voice</label>` : ''}`; };
setc.addEventListener('change', e => { if (e.target.id === 'opt-cvoice') VOICE.setOn(e.target.checked); }); LX.on('cvoice', d => { const c = $('opt-cvoice'); if (c) c.checked = d.on; });
drawSetc();
LX.on('coach', () => { drawSetc(); if (isPlayMode()) { renderPlay(); if (PL.over) checkOver(); } else if (mode === 'rev' && RV.data) renderReview(true); else if (mode === 'open') { if (window.DUO2 && DUO2.view() !== 'lesson') DUO2.back(); else loadOpening(OP.i, true); } });
/* ---------- the logo does what the Home button does; on Home it goes back to the top ---------- */
{ const L = $('logo-home'), H1 = document.querySelector('nav.tabs [data-mode="home"]'); if (L) L.addEventListener('click', () => { if (mode === 'home') { scrollTo({top:0, behavior:still() ? 'auto' : 'smooth'}); return; } if (H1) H1.click(); else setMode('home'); scrollTo(0, 0); }); }
/* ---------- How to play folds as well: four rows, opened one at a time ---------- */
{
  const S = $('howto'), kids = S ? [...S.children] : [], subs = kids.filter(n => n.matches('.htsub')), grids = kids.filter(n => n.matches('.htgrid'));
  if (subs.length === 2 && grids.length === 2) {
    const upTo = (from, stop) => { const a = []; for (let n = from; n && n !== stop; n = n.nextElementSibling) a.push(n); return a; };
    const go = S.querySelector(':scope > .htgo'), parts = [['The goal and setting up', [grids[0]]], ['How the pieces move', upTo(subs[0], subs[1])], ['Special moves', upTo(subs[1], grids[1])], ['Check, draws, notation and tips', [grids[1]]]];
    const set = k => S.querySelectorAll('.fold').forEach((b, i) => { const on = i === k; b.setAttribute('aria-expanded', on); $(b.getAttribute('aria-controls')).classList.toggle('open', on); });
    parts.forEach(([t, nodes], i) => {
      const w = el('div', 'ht-f', `<h3 class="fold-h"><button type="button" class="fold" data-ht="${i}" aria-expanded="false" aria-controls="ht-f${i}"><span class="fold-n">${i + 1}</span><span class="fold-t">${t}</span><i class="fold-x" aria-hidden="true"></i></button></h3><div class="fold-b" id="ht-f${i}"><div class="fold-i"></div></div>`);
      S.insertBefore(w, nodes[0]); nodes.forEach(n => w.querySelector('.fold-i').appendChild(n));
    });
    S.addEventListener('click', e => { const b = e.target.closest('.fold[data-ht]'); if (!b) return; const was = b.getBoundingClientRect().top; set(b.getAttribute('aria-expanded') === 'true' ? -1 : +b.dataset.ht); scrollBy({top:b.getBoundingClientRect().top - was, behavior:'instant'}); });
    /* arriving from a "How to play" button opens the first row */
    document.addEventListener('click', e => { if (e.target.closest('[data-scroll="howto"]')) set(0); }, true); if (location.hash === '#howto') set(0);
  }
}
})();
