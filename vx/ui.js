/* chess testing: the Variants tab. Hub (most popular first, More, Other Games), a generic board for every variant, and Go.
   Uses page helpers defined later by the main script (svgFor, effSet, SET, store, toast, addXP, setMode); they are only touched at run time. */
(function () {
'use strict';
const VX = window.VX, GO = window.GO;
const $i = id => document.getElementById(id);
const escH = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const LEVELS = {easy: {time: 250, noise: 160, go: 300, gnoise: 0.15, kf: 3000}, med: {time: 900, noise: 35, go: 1200, gnoise: 0.04, kf: 1800}, hard: {time: 2200, noise: 0, go: 3000, gnoise: 0, kf: 1000}};
const S = {inited: false, view: 'hub', id: null, V: null, G: null, pos: null, hist: [], legal: [], sel: null, arm: null, over: null, token: 0, busy: false,
  opp: 'cpu', level: 'med', side: 0, peek: false, kf: null, bug: null, go: null, showAll: false, showOther: false, onlyNew: false, q: '', gsize: 9, flip: false, note: '',
  drag: null, anim: null, rpos: null, dropped: null, vis: new Set(), kc: null, kfoc: false, pkSkip: 0, popT: 0, lastSel: '', net: null, rng: null};
const gcache = {};
const gameOf = id => gcache[id] || (gcache[id] = VX.compile(VX.VARIANTS[id]));
const store_ = () => (typeof store !== 'undefined' ? store : {get: (k, d) => d, set() {}});
const toast_ = (t, big) => { try { toast(t, big); } catch (e) {} };

/* ---------- computer player (web worker, with an in-page fallback) ---------- */
let worker = null, wfail = false, rid = 0;
const pending = new Map();
function getWorker() {
  if (worker || wfail) return worker;
  try {
    worker = new Worker('vx/worker.js');
    worker.onmessage = e => { const d = e.data, p = pending.get(d.rid); if (p) { pending.delete(d.rid); p.cb(d.err ? local(p.msg) : d); } };
    worker.onerror = ev => { if (ev && ev.preventDefault) ev.preventDefault(); wfail = true; worker = null; const ps = [...pending.values()]; pending.clear(); ps.forEach(p => setTimeout(() => p.cb(local(p.msg)), 0)); };
  } catch (e) { wfail = true; worker = null; }
  return worker;
}
function strip(m) { const o = {}; for (const k in m) if (k !== '_np') o[k] = m[k]; return o; }
function sendPos(p) { const o = {}; for (const k in p) if (k[0] !== '_') o[k] = p[k]; o.last = p.last ? strip(p.last) : null; o.removed = null; return o; }
function local(msg) {
  try {
    if (msg.go) return {r: GO.think(msg.g, msg.opts)};
    if (msg.goScore) { const f = GO.finalScore(msg.g); return {r: {score: f.score, dead: f.dead, own: Array.from(f.own)}}; }
    const G = gameOf(msg.id); let o = msg.opts;
    if (msg.exclude) { const ms = VX.legalMoves(G, msg.pos).filter(m => !msg.exclude.includes(m.f)); if (!ms.length) return {r: null}; o = Object.assign({}, o, {moves: ms}); }
    const r = VX.think(G, msg.pos, o);
    return {r: r && r.move ? {move: strip(r.move), score: r.score, depth: r.depth} : null};
  } catch (e) { return {err: String(e)}; }
}
function ask(msg, cb) {
  const w = getWorker(), id = ++rid; msg.rid = id;
  if (!w) { setTimeout(() => cb(local(msg)), 20); return; }
  pending.set(id, {msg, cb});
  try { w.postMessage(msg); } catch (e) { pending.delete(id); setTimeout(() => cb(local(msg)), 20); }
}
const mkey = m => [m.f, m.t, m.promo || '', m.drop || '', m.special || '', m.gate || '', m.as || '', m.r || '', m.give || '', m.take || '', m.into || '', m.phase ? 1 : 0].join('|');
/* online play: a move as a short token with no spaces (ft/online.js sends these) */
const tok = m => { const a = [m.f, m.t, m.promo, m.drop, m.special, m.gate, m.as, m.r, m.give, m.take, m.into, m.phase ? 1 : ''].map(v => v == null ? '' : encodeURIComponent(String(v))); while (a.length > 2 && a[a.length - 1] === '') a.pop(); return a.join('.'); };

/* ---------- names ---------- */
function colorName(c) { const V = S.V; return (V.colorNames && V.colorNames[c]) || (V.ui && V.ui.martian ? ['South', 'North'][c] : ['White', 'Black'][c]) || ('Player ' + (c + 1)); }
function colorHex(c) { const V = S.V; return (V.colorHex && V.colorHex[c]) || ['#F2EEE4', '#22262C'][c] || '#888'; }
function teamName(w) {
  const V = S.V;
  if (V.id === 'fourplayer') return ['Red & Yellow', 'Blue & Green'][w];
  return colorName(w);
}
function isHuman(c) {
  if (S.net) return !S.net.wait && c === S.side;
  if (S.opp === 'friend') return true;
  return S.G.np > 2 ? c === 0 : c === S.side;
}
function humanTeam() { return S.G.np > 2 && !S.V.ffa ? S.G.team(0) : S.side; }
function symOf(t) {
  const d = S.G.defs[t]; if (!d) return t;
  if (d.kanji) return Array.isArray(d.kanji) ? d.kanji[0] : d.kanji;
  if (d.txt) return d.txt[0];
  if (d.sym) return d.sym;
  return t === 'P' || (d.pawn && d.img === 'P') ? '' : t;
}
function sqName(i) {
  const G = S.G, f = 'abcdefghijklmnopqrstuvwxyz'[G.X[i]] || '?';
  return (G.D > 1 ? 'ABCDE'[G.Z[i]] : '') + f + (G.Y[i] + 1);
}
function moveLabel(pos, m) {
  const G = S.G, nm = sqName, sy = symOf;
  if (m.special === 'pass') return 'pass';
  if (m.phase) { if (m.place) return `${sy(m.p) || 'P'}@${nm(m.t)}`; if (m.push) return `push ${nm(m.f)}–${nm(m.t)}`; return `duck ${nm(m.t)}`; }
  if (m.special === 'tile') return `tile ${nm(m.t)}`;
  if (m.special === 'hostage') return `${sy(m.give) || 'P'}⇄${sy(m.take) || 'P'}@${nm(m.t)}`;
  if (m.drop) return `${sy(m.drop) || 'P'}@${nm(m.t)}`;
  if (m.special === 'rot') return `${sy(m.p)}${nm(m.f)} ${m.r === 1 ? '↻' : '↺'}`;
  if (m.special === 'swap') return `${sy(m.p)}${nm(m.f)}⇄${nm(m.t)}`;
  if (m.special === 'merge') return `${sy(m.p)}${nm(m.f)}+${nm(m.t)}`;
  if (m.castle) return G.X[m.t] > G.X[m.f] ? 'O-O' : 'O-O-O';
  let s = sy(m.p) + nm(m.f) + (m.cap || (m.eats && m.eats.length) ? '×' : '–') + nm(m.t);
  if (m.promo) s += '=' + (sy(m.promo) || m.promo);
  if (m.gate) s += '/' + sy(m.gate);
  if (m.as) s += ' as ' + sy(m.as);
  return s;
}
function choiceLabel(m, all) {
  const G = S.G, nm = t => (G.defs[t] && G.defs[t].n) || t;
  if (m.promo) return 'Promote to ' + nm(m.promo);
  if (all.some(x => x.promo)) return m.p === 'P' || (G.defs[m.p] && G.defs[m.p].pawn) ? 'Stay a pawn' : "Don't promote";
  if (m.gate) return 'Bring in the ' + nm(m.gate);
  if (all.some(x => x.gate)) return 'No gating';
  if (m.as) return 'Move as a ' + nm(m.as);
  if (all.some(x => x.as)) return 'Move as a ' + nm(m.p);
  if (m.special === 'merge') return 'Combine the pieces';
  if (m.special === 'swap') return 'Swap places';
  if (m.special === 'rot') return m.r === 1 ? 'Rotate clockwise' : 'Rotate anticlockwise';
  if (m.cap) return 'Capture';
  return 'Move';
}

/* ---------- hub ---------- */
function tagsOf(V) {
  if (V.go) return ['9×9 to 19×19', 'vs computer'];
  if (V.external) return ['8×8', 'vs Stockfish'];
  const t = [], ui = V.ui || {}, W = V.W || 8, H = V.H || 8;
  t.push(ui.hex ? '91 hexagons' : ui.polar ? 'round board' : V.D > 1 ? `${V.D} boards` : `${W}×${H}`);
  if ((V.players || V.colors || 2) > 2) t.push(`${V.colors} players`);
  if (ui.realtime) t.push('real time');
  if (ui.bughouse) t.push('2 boards');
  if (V.house) t.push('house rules');
  return t;
}
function cardHTML(id, extra) {
  const V = id === 'go' ? {name: 'Go', go: true, blurb: 'The ancient game of territory: surround more of the board than your opponent. Play on 9×9, 13×13 or 19×19.'} : VX.VARIANTS[id];
  return `<button type="button" class="vxcard${extra ? ' ' + extra : ''}" data-vx="${id}"><b>${escH(V.name)}</b><span class="vxblurb">${escH(V.blurb || '')}</span><span class="vxtags">${V.isNew ? '<i class="vxnew">New</i>' : ''}${tagsOf(V).map(x => `<i>${escH(x)}</i>`).join('')}</span></button>`;
}
function hubHTML() {
  const n = VX.ORDER.length;
  return `<div class="vxhub" id="vx-hub">
  <div class="vxhead"><h2>Variants</h2><p class="sub">${n} ways to play chess, most popular first. Each one runs right here against the computer or a friend on the same device.</p></div>
  <div class="vxgrid" id="vx-top"></div>
  <div class="morebar"><button class="btn" type="button" id="vx-more" aria-controls="vx-all" aria-expanded="false">More (${n - 6})</button><button class="btn" type="button" id="vx-newf" aria-controls="vx-all" aria-pressed="false">New</button><button class="btn" type="button" id="vx-other" aria-controls="vx-other-box" aria-expanded="false">Other Games</button></div>
  <div class="catbox" id="vx-other-box" hidden><div class="vxgrid vxother">${cardHTML('shogi', 'big')}${cardHTML('go', 'big')}</div></div>
  <div class="catbox" id="vx-all" hidden>
    <div class="filters"><label class="sr" for="vx-q">Search variants</label><input id="vx-q" type="search" placeholder="Search ${n} variants"></div>
    <div class="vxgrid" id="vx-list"></div>
  </div>
</div>
<div class="vxgame" id="vx-game" hidden>
  <div class="vxbar"><button class="btn" type="button" id="vx-back">← All variants</button></div>
  <div class="stage vxstage">
    <div class="boardcol">
      <div class="vxpk" id="vx-pk1"></div>
      <div class="frame vxframe" id="vx-frame"><div class="vxboard" id="vx-board" tabindex="0" role="group" aria-roledescription="board" aria-label="Board"></div><span class="sr" id="vx-kbd" aria-live="polite"></span><div class="promo" id="vx-choice" hidden><div class="box vxchoice" id="vx-choice-box"></div></div></div>
      <div class="vxpk" id="vx-pk0"></div>
      <div class="vxsel" id="vx-selact"></div>
      <div class="vxb2" id="vx-b2wrap" hidden>
        <div class="lbl2" id="vx-b2lbl"></div>
        <div class="vxpk" id="vx-pkB1"></div>
        <div class="frame vxframe" id="vx-frame2"><div class="vxboard" id="vx-board2"></div></div>
        <div class="vxpk" id="vx-pkB0"></div>
      </div>
    </div>
    <section class="sheet vxpanel" aria-labelledby="vx-title">
      <div class="hd"><div class="eyebrow" id="vx-eyebrow">Variant</div><h2 class="vxtitle" id="vx-title"></h2><div class="vxtags" id="vx-tags"></div></div>
      <p class="status" id="vx-status" aria-live="polite"></p>
      <div class="vxinfo" id="vx-info"></div>
      <div class="actions">
        <button class="btn primary" id="vx-new" type="button">New game</button>
        <button class="btn" id="vx-review" type="button" hidden>Review game</button>
        <button class="btn" id="vx-undo" type="button">Take back</button>
        <button class="btn" id="vx-pass" type="button" hidden>Pass</button>
        <button class="btn" id="vx-peek" type="button" hidden>Peek</button>
        <button class="btn" id="vx-resign" type="button">Resign</button>
      </div>
      <div class="ctl vxctl">
        <div class="row2"><span class="lbl2">Opponent</span><div class="seg" role="group" aria-label="Opponent" id="vx-opp"><button type="button" data-v="cpu">Computer</button><button type="button" data-v="online" id="vx-online">Online</button><button type="button" data-v="friend">Friend on this device</button></div></div>
        <div class="row2" id="vx-lvlrow"><span class="lbl2">Computer level</span><div class="seg" role="group" aria-label="Computer level" id="vx-lvl"><button type="button" data-v="easy">Easy</button><button type="button" data-v="med">Medium</button><button type="button" data-v="hard">Hard</button></div></div>
        <div class="row2" id="vx-siderow"><span class="lbl2">You play</span><div class="seg" role="group" aria-label="Your side" id="vx-side"></div></div>
        <div class="row2" id="vx-sizerow" hidden><span class="lbl2">Board</span><div class="seg" role="group" aria-label="Board size" id="vx-size"><button type="button" data-v="9">9×9</button><button type="button" data-v="13">13×13</button><button type="button" data-v="19">19×19</button></div></div>
      </div>
      <details class="vxrules" id="vx-rules-d" open><summary>How to play</summary><p id="vx-blurb"></p><ul id="vx-rules"></ul><p class="vxhouse" id="vx-house" hidden></p></details>
      <div class="moves vxmoves" id="vx-moves"></div>
    </section>
  </div>
</div>`;
}
function renderHub() {
  const top = VX.ORDER.slice(0, 6), rest = VX.ORDER.slice(6), fresh = VX.ORDER.filter(id => VX.VARIANTS[id].isNew);
  $i('vx-top').innerHTML = top.map(id => cardHTML(id)).join('');
  const q = S.q.trim().toLowerCase(), only = S.showAll && S.onlyNew && !q;
  const list = q ? VX.ORDER.filter(id => { const V = VX.VARIANTS[id]; return (V.name + ' ' + (V.blurb || '') + (V.isNew ? ' new' : '')).toLowerCase().includes(q); }) : only ? fresh : rest;
  $i('vx-list').innerHTML = list.length ? list.map(id => cardHTML(id)).join('') : '<p class="sub">No variant matches that search.</p>';
  $i('vx-all').hidden = !S.showAll; $i('vx-more').setAttribute('aria-expanded', S.showAll && !S.onlyNew);
  $i('vx-more').textContent = S.showAll && !S.onlyNew ? 'Show fewer' : `More (${rest.length})`;
  const nb = $i('vx-newf'); nb.hidden = !fresh.length; nb.textContent = `New (${fresh.length})`; nb.setAttribute('aria-pressed', String(S.showAll && S.onlyNew));
  $i('vx-other-box').hidden = !S.showOther; $i('vx-other').setAttribute('aria-expanded', S.showOther);
}
function init() {
  if (S.inited) return;
  S.inited = true;
  injectCSS();
  const pref = store_().get('vx.pref', {});
  if (pref.opp === 'cpu' || pref.opp === 'friend') S.opp = pref.opp; if (LEVELS[pref.level]) S.level = pref.level; if ([9, 13, 19].includes(pref.gsize)) S.gsize = pref.gsize;
  $i('vx').innerHTML = hubHTML();
  $i('vx').addEventListener('click', e => { const c = e.target.closest('[data-vx]'); if (c) open(c.dataset.vx); });
  $i('vx-more').addEventListener('click', () => { S.showAll = !(S.showAll && !S.onlyNew); S.onlyNew = false; renderHub(); });
  $i('vx-newf').addEventListener('click', () => { const on = S.showAll && S.onlyNew; S.showAll = !on; S.onlyNew = !on; renderHub(); });
  $i('vx-other').addEventListener('click', () => { S.showOther = !S.showOther; renderHub(); });
  $i('vx-q').addEventListener('input', e => { S.q = e.target.value; renderHub(); });
  $i('vx-back').addEventListener('click', () => { if (S.net) { S.net.leave('back'); return; } leaveGame(); S.view = 'hub'; show(); try { location.hash = 'vx'; } catch (e) {} });
  $i('vx-new').addEventListener('click', () => S.view === 'go' ? goNew() : newGame());
  $i('vx-undo').addEventListener('click', () => S.view === 'go' ? goUndo() : undo());
  $i('vx-review').addEventListener('click', review);
  $i('vx-resign').addEventListener('click', () => S.view === 'go' ? goResign() : resign());
  $i('vx-pass').addEventListener('click', () => {
    if (S.view === 'go') return goHuman(-1);
    const m = S.legal.find(x => x.special === 'pass'); if (m && isHuman(S.pos.turn) && !S.busy) applyMove(m);
  });
  const peek = on => { S.peek = on; render(); };
  $i('vx-peek').addEventListener('pointerdown', () => peek(true));
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => $i('vx-peek').addEventListener(ev, () => S.peek && peek(false)));
  $i('vx-opp').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b || b.dataset.v === S.opp) return;
    if (S.net) { S.net.leave(b.dataset.v); return; }
    if (b.dataset.v === 'online') { if (window.OLNET && S.view === 'game') OLNET.seekVx(S.id); return; }
    S.opp = b.dataset.v; savePref(); S.view === 'go' ? goNew() : newGame(); });
  $i('vx-lvl').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; S.level = b.dataset.v; savePref(); syncControls(); });
  $i('vx-side').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b || +b.dataset.v === S.side) return; S.side = +b.dataset.v; S.view === 'go' ? goNew() : newGame(); });
  $i('vx-size').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; S.gsize = +b.dataset.v; savePref(); goNew(); });
  const bd = $i('vx-board');
  /* on the variant board a real press is handled at pointerdown (boardDown); its click (detail > 0) is ignored, even when a phone sends it late */
  bd.addEventListener('click', e => { if (S.view === 'game' && e.detail > 0) return; const c = e.target.closest('[data-i]'); if (c) S.view === 'go' ? goHuman(+c.dataset.i) : clickSq(+c.dataset.i); });
  bd.addEventListener('pointerdown', boardDown);
  bd.addEventListener('keydown', boardKey);
  bd.addEventListener('focus', () => { let v = true; try { v = bd.matches(':focus-visible'); } catch (e) {} if (v) kbdFocus(); });
  bd.addEventListener('blur', () => { if (S.kfoc) { S.kfoc = false; kbdDraw(); } });
  document.addEventListener('pointermove', dragMove);
  document.addEventListener('pointerup', e => dragEnd(e, false));
  document.addEventListener('pointercancel', e => dragEnd(e, true));
  ['vx-pk0', 'vx-pk1'].forEach(id => { $i(id).addEventListener('click', pocketClick); $i(id).addEventListener('pointerdown', pocketDown); });
  $i('vx-selact').addEventListener('click', e => {
    const b = e.target.closest('[data-arm],[data-mk]'); if (!b) return;
    if (b.dataset.arm) { S.arm = S.arm === b.dataset.arm ? null : b.dataset.arm; S.sel = null; render(); return; }
    const m = curLegal().find(x => mkey(x) === b.dataset.mk); if (m) playHuman(m);
  });
  $i('vx-choice').addEventListener('click', e => {
    const b = e.target.closest('[data-ci]'); if (!b) { $i('vx-choice').hidden = true; return; }
    const m = S.choice && S.choice[+b.dataset.ci]; $i('vx-choice').hidden = true; S.choice = null; if (m) playHuman(m);
  });
  $i('vx-choice').addEventListener('keydown', e => { if (e.key === 'Escape') { $i('vx-choice').hidden = true; S.choice = null; try { bd.focus({preventScroll: true}); } catch (x) {} } });
}
function savePref() { store_().set('vx.pref', {opp: S.opp === 'online' ? 'cpu' : S.opp, level: S.level, gsize: S.gsize}); }
function show() {
  $i('vx-hub').hidden = S.view !== 'hub';
  $i('vx-game').hidden = S.view === 'hub';
  if (S.view === 'hub') renderHub();
}
function open(id) {
  if (S.net) { if (id === S.id && S.view === 'game') return; S.net.leave('open'); if (S.net) return; }
  if (id === 'chess960') { try { setMode('var'); window.scrollTo({top: 0, behavior: 'smooth'}); } catch (e) {} return; }
  leaveGame();
  if (id === 'go') { S.view = 'go'; S.kc = null; show(); goNew(); }
  else { S.id = id; S.V = VX.VARIANTS[id]; S.G = gameOf(id); S.view = 'game'; S.side = 0; S.kc = null; show(); newGame(); }
  try { history[location.hash === '#vx' ? 'pushState' : 'replaceState'](null, '', '#vx-' + id); } catch (e) { try { history.replaceState(null, '', '#vx-' + id); } catch (e2) {} }
  try { window.scrollTo({top: 0, behavior: 'smooth'}); } catch (e) {}
}
function leaveGame() {
  S.token++; S.busy = false; dragStop(); S.anim = null; S.rpos = null;
  if (S.kf && S.kf.timer) clearInterval(S.kf.timer);
  if (S.bug && S.bug.timer) clearInterval(S.bug.timer);
  S.kf = null; S.bug = null;
  if (S.aiTimer) { clearTimeout(S.aiTimer); S.aiTimer = null; }
}

/* ---------- a game ---------- */
function newGame() {
  leaveGame();
  const V = S.V, G = S.G;
  if (S.side >= G.np) S.side = 0;
  $i('vx-choice').hidden = true; S.choice = null;
  S.pos = VX.newPos(G, {}); S.hist = []; S.over = null; S.sel = null; S.arm = null; S.peek = false; S.note = '';
  S.flip = S.opp === 'cpu' && G.np === 2 && S.side === 1 && !(V.ui && V.ui.polar);
  syncControls(); panelStatic();
  if (V.ui && V.ui.realtime) { kfStart(); return; }
  if (V.ui && V.ui.bughouse) bugStart();
  startTurn();
}
function syncControls() {
  const V = S.V, isGo = S.view === 'go';
  const seg = (id, v) => $i(id).querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
  seg('vx-opp', S.opp); seg('vx-lvl', S.level); seg('vx-size', S.gsize);
  $i('vx-lvlrow').hidden = S.opp !== 'cpu';
  $i('vx-sizerow').hidden = !isGo;
  const two = isGo || (S.G && S.G.np === 2 && !(V.ui && (V.ui.realtime || V.ui.bughouse)));
  $i('vx-siderow').hidden = !(two && S.opp === 'cpu');
  if (two) {
    const names = isGo ? ['Black', 'White'] : [colorName(0), colorName(1)];
    $i('vx-side').innerHTML = names.map((n, k) => `<button type="button" data-v="${k}" aria-pressed="${k === S.side}">${escH(n)}</button>`).join('');
  }
  const rt = !isGo && V && V.ui && (V.ui.realtime || V.ui.bughouse);
  $i('vx-undo').hidden = !!rt;
  $i('vx-peek').hidden = isGo || !(V && V.ui && V.ui.blind);
  $i('vx-online').hidden = isGo || !(window.OLNET && OLNET.canVx(S.id));
  if (S.net) { $i('vx-siderow').hidden = $i('vx-lvlrow').hidden = $i('vx-new').hidden = $i('vx-undo').hidden = $i('vx-resign').hidden = true; } else $i('vx-new').hidden = $i('vx-resign').hidden = false;
}
function panelStatic() {
  const V = S.V;
  $i('vx-eyebrow').textContent = V.id === 'shogi' ? 'Other games' : 'Variant';
  $i('vx-title').textContent = V.name;
  $i('vx-tags').innerHTML = tagsOf(V).map(x => `<i>${escH(x)}</i>`).join('');
  $i('vx-blurb').textContent = V.blurb || '';
  $i('vx-rules').innerHTML = (V.rules || []).map(r => `<li>${escH(r)}</li>`).join('');
  const h = $i('vx-house'); h.hidden = !V.house;
  h.textContent = 'House rules: this game has no single standard rule set, or the original is too large for one screen, so this is a simplified version with the rules above.';
  const fr = $i('vx-frame');
  let t = 'cinema'; try { t = SET.board === 'std' ? 'cinema' : SET.board === 'f1' ? '' : SET.board; } catch (e) {}
  [fr, $i('vx-frame2')].forEach(f => { if (t) f.dataset.theme = t; else delete f.dataset.theme; });
  S.geom = buildGeom(S.G, S.flip);
}
function curLegal() {
  if (S.kf) return S.kfLegal || [];
  return S.legal;
}
function startTurn(depth) {
  depth = depth || 0;
  const G = S.G, V = S.V;
  S.sel = null; S.arm = null;
  const dice = V.ui && V.ui.dice;
  let legal = VX.legalMoves(G, S.pos);
  const r = VX.result(G, S.pos, legal);
  if (r) { finish(r); return; }
  if (dice && !S.pos.phase && S.pos.x.die == null) {
    const T = ['P', 'N', 'B', 'R', 'Q', 'K'], die = T[Math.floor((S.rng || Math.random)() * 6)];
    const p = VX.clone(S.pos); p.x.die = die; p.removed = null; S.pos = p;
    legal = VX.legalMoves(G, S.pos);
    if (!legal.length) S.note = `${colorName(S.pos.turn)} rolled ${G.defs[die].n.toLowerCase()} but no ${G.defs[die].n.toLowerCase()} can move, so the turn is skipped.`;
  }
  if (G.np === 2 && !dice && !S.kf) {
    const k = VX.key(G, S.pos); let n = 1;
    for (const h of S.hist) if (h.key === k) n++;
    S.curKey = k;
    if (n >= 3) { finish(repResult(k)); return; }
  }
  if (!legal.length) {
    if (depth > 8) { finish({winner: -1, reason: 'Nobody can move'}); return; }
    if (!dice) S.note = `${colorName(S.pos.turn)} has no legal move and skips the turn.`;
    const n = VX.clone(S.pos); n.turn = VX.nextColor(G, S.pos, S.pos.turn); n.sub = 0; n.tn = S.pos.tn + 1; n.x.die = null; n.phase = null; n.removed = null;
    S.pos = n; startTurn(depth + 1); return;
  }
  S.legal = legal;
  render();
  if (!isHuman(S.pos.turn)) { if (S.net) { if (!S.net.wait) S.net.turn(S.pos.turn); } else aiTurn(); }
}
/* threefold repetition: a draw, unless the variant says perpetual check or repeating loses */
function repResult(k) {
  const V = S.V, G = S.G, H = S.hist;
  if (V.perpetual) {
    const all = [true, true], any = [false, false];
    for (let j = Math.max(0, H.findIndex(h => h.key === k)); j < H.length; j++) {
      const c = H[j].c, after = j + 1 < H.length ? H[j + 1].pos : S.pos;
      let chk = false; try { chk = VX.inCheck(G, after, 1 - c); } catch (e) {}
      any[c] = true; if (!chk) all[c] = false;
    }
    for (const c of [0, 1]) if (any[c] && all[c] && !(any[1 - c] && all[1 - c])) return {winner: 1 - c, reason: 'Perpetual check'};
  }
  if (V.repetition === 'loss') return {winner: S.pos.turn, reason: 'Third repetition of a position'};
  return {winner: -1, reason: 'Threefold repetition'};
}
function finish(r) {
  S.over = r; S.legal = []; S.busy = false; S.sel = null; S.arm = null;
  if (S.net) { render(); S.net.over(r); return; }
  try {
    const mine = S.opp === 'cpu' && r.winner >= 0 ? r.winner === (S.bug ? 0 : humanTeam()) : null;
    window.LX && LX.emit('vx:end', {id: S.id || S.V.id || null, name: S.V.name, opp: S.opp, level: S.level, winner: r.winner, reason: r.reason,
      result: r.winner < 0 ? 'draw' : mine === null ? null : mine ? 'win' : 'loss'});
  } catch (e) {}
  if (S.kf && S.kf.timer) { clearInterval(S.kf.timer); }
  if (S.bug && S.bug.timer) { clearInterval(S.bug.timer); }
  render();
  if (S.opp === 'cpu' && r.winner >= 0 && r.winner === (S.bug ? 0 : humanTeam()) && r.reason !== 'Resigned') {
    try { addXP(30, `Won at ${S.V.name}`); } catch (e) {}
    toast_(`You win at ${S.V.name}!`, true);
  }
}
/* Game review runs on Stockfish, which only knows the normal rules. These variants keep every one of them and change only the
   starting position or what you can see. The game is replayed move by move first, so a review never opens on a game that differs */
const REVIEWABLE = {blindfold:1, stealth:1, transcendental:1, peasant:1};
function reviewable() {
  if (!S.over || S.net || S.view !== 'game' || !REVIEWABLE[S.id] || S.hist.length < 2 || !window.Chess || typeof analyse !== 'function') return null;
  if (S.rvFor === S.over) return S.rvG;
  S.rvFor = S.over; S.rvG = null;
  try {
    const sq = i => 'abcdefgh'[S.G.X[i]] + (S.G.Y[i] + 1);
    const men = pos => { const g = Array.from({length: 8}, () => Array(8).fill('')); pos.b.forEach((p, i) => { if (p) g[7 - S.G.Y[i]][S.G.X[i]] = p.c ? p.t.toLowerCase() : p.t; }); return g.map(r => { let s = '', n = 0; for (const x of r) if (x) { s += (n || '') + x; n = 0; } else n++; return s + (n || ''); }).join('/'); };
    const p0 = S.hist[0].pos, G = new Chess(`${men(p0)} ${p0.turn ? 'b' : 'w'} ${S.V.castle && S.V.castle.length ? 'KQkq' : '-'} - 0 1`);
    for (let i = 0; i < S.hist.length; i++) {
      const m = S.hist[i].m, after = i + 1 < S.hist.length ? S.hist[i + 1].pos : S.pos;
      if (!G.move({from: sq(m.f), to: sq(m.t), promotion: m.promo ? m.promo.toLowerCase() : undefined}) || G.fen().split(' ')[0] !== men(after)) return null;
    }
    S.rvG = G;
  } catch (e) { S.rvG = null; }
  return S.rvG;
}
function review() {
  const G = reviewable(); if (!G) return;
  const cpu = S.opp === 'cpu', me = humanTeam(), nm = c => cpu ? (c === me ? 'You' : 'Computer') : c ? 'Black' : 'White', u = cpu ? (me ? 'b' : 'w') : null;
  setMode('rev'); analyse(G, {white: nm(0), black: nm(1), orient: u || 'w', set: 'classic', u});
}
function resultText(r) {
  if (r.text) return r.text;
  if (r.winner < 0) return `Draw: ${r.reason.toLowerCase()}.`;
  if (S.opp === 'cpu' || S.net) {
    const mine = S.bug ? r.winner === 0 : r.winner === humanTeam();
    return `${mine ? 'You win' : 'You lose'}: ${r.reason.toLowerCase()}.`;
  }
  return `${S.bug ? ['Your team', 'The other team'][r.winner] : teamName(r.winner)} wins: ${r.reason.toLowerCase()}.`;
}
/* 'board:move' for sounds and haptics, like the main board's (see renderBoard in index.html) */
function emitMove(o) { if (S.quiet) return; try { window.LX && LX.emit('board:move', Object.assign({check: false, mate: false, over: !!S.over, mode: 'vx'}, o)); } catch (e) {} }
function applyMove(m) {
  const G = S.G, c = S.pos.turn;
  const np = m._np || VX.makeMove(G, S.pos, m);
  S.hist.push({pos: S.pos, m, label: moveLabel(S.pos, m), c: S.pos.turn, key: S.curKey});
  if (S.bug && m.cap) bugTransfer(0, S.pos.turn, m.cap);
  S.pos = np; S.note = '';
  if (S.net) S.net.moved(tok(m), c);
  if (S.bug && S.bug.pendingA) { bugMergeA(); }
  let check = false; try { check = !!(S.V.check && VX.inCheck(G, np, np.turn)); } catch (e) {}
  startTurn();
  emitMove({kind: m.cap || (m.eats && m.eats.length) ? 'capture' : 'move', check, mate: check && !!S.over, over: !!S.over, mine: isHuman(c)});
}
function playHuman(m) {
  if (S.kf) { kfApply(m, S.kfColor); return; }
  if (S.over || S.busy || !isHuman(S.pos.turn)) return;
  applyMove(m);
}
function aiTurn() {
  const G = S.G, V = S.V, c = S.pos.turn, tok = S.token, t0 = Date.now();
  S.busy = true; render();
  const lv = LEVELS[S.level];
  let p = S.pos; if (V.hideForAI) p = V.hideForAI(p, G, c);
  ask({id: S.id, pos: sendPos(p), opts: {time: lv.time, noise: lv.noise}}, d => {
    if (tok !== S.token) return;
    let m = null;
    if (d && d.r && d.r.move) { const k = mkey(d.r.move); m = S.legal.find(x => mkey(x) === k); }
    if (!m) m = S.legal[Math.floor(Math.random() * S.legal.length)];
    const wait = Math.max(0, 350 - (Date.now() - t0));
    S.aiTimer = setTimeout(() => { if (tok !== S.token) return; S.busy = false; if (m) applyMove(m); }, wait);
  });
}
function undo() {
  if (!S.hist.length || S.kf || S.bug || S.net) return;
  S.token++; S.busy = false;
  let h = S.hist.pop();
  while (S.hist.length && !(isHuman(h.c) && !h.pos.phase)) h = S.hist.pop();
  S.pos = h.pos; S.over = null; S.note = '';
  startTurn();
}
function resign() {
  if (S.net) { S.net.resign(); return; }
  if (S.over) return;
  if (S.view === 'game' && !S.hist.length && !S.kf) return;
  const c = S.kf ? 0 : S.opp === 'cpu' ? (S.G.np > 2 ? 0 : S.side) : S.pos.turn;
  let w = S.bug ? 1 : S.V.ffa ? -1 : 1 - S.G.team(c, S.pos);
  if (S.V.ffa) { finish({winner: (c + 1) % S.G.np, reason: 'Resigned'}); return; }
  finish({winner: w, reason: 'Resigned'});
}

/* ---------- clicks ---------- */
function targetsNow() {
  const L = curLegal();
  if (S.over) return [];
  if (S.pos.phase && !S.kf) return L.filter(m => m.phase);
  if (S.arm) return L.filter(m => armKey(m) === S.arm);
  if (S.sel != null) return L.filter(m => m.f === S.sel && m.t !== S.sel && m.t >= 0);
  return [];
}
function armKey(m) {
  if (m.f >= 0 || m.t < 0 || m.phase) return null;
  if (m.drop) return 'drop:' + m.drop;
  if (m.special === 'hostage') return 'hx:' + m.give + '>' + m.take;
  if (m.special) return 'sp:' + m.special;
  return null;
}
function canAct() {
  if (S.over) return false;
  if (S.kf) return true;
  return !S.busy && isHuman(S.pos.turn);
}
function clickSq(i) {
  if (!canAct()) return;
  const G = S.G, p = S.pos.b[i];
  if (S.kf) {
    /* real time: pick any of your pieces that is rested */
    const tg = targetsNow().filter(m => m.t === i);
    if (S.sel != null && tg.length) { choose(tg); return; }
    if (p && (S.opp === 'friend' ? p.c >= 0 : p.c === 0)) {
      S.kfColor = p.c; S.kfLegal = kfLegal(p.c); S.sel = S.kfLegal.some(m => m.f === i) ? i : null;
      if (S.sel == null && S.kf.cool[i] > Date.now()) toast_('That piece is still resting.');
    } else S.sel = null;
    render(); return;
  }
  const tg = targetsNow().filter(m => m.t === i);
  if (tg.length) { choose(tg); return; }
  if (S.pos.phase) return;
  if (S.legal.some(m => m.f === i)) { S.sel = S.sel === i ? null : i; S.arm = null; }
  else { S.sel = null; }
  render();
}
function choose(list) {
  /* several moves share this square: promotions, gating, quantum identities... */
  const seen = new Map();
  for (const m of list) { const k = choiceLabel(m, list); if (!seen.has(k)) seen.set(k, m); }
  const opts = [...seen.entries()];
  if (opts.length === 1) { playHuman(opts[0][1]); return; }
  S.choice = opts.map(o => o[1]);
  const G = S.G;
  $i('vx-choice-box').innerHTML = opts.map(([lab, m], k) => {
    const t = m.promo || m.gate || m.as || null;
    const icon = t ? `<svg viewBox="0 0 1 1" class="vxci">${pieceSVG({t, c: S.pos.turn, m: 1}, 0.5, 0.5, 1, {up: true})}</svg>` : '';
    return `<button type="button" class="vxcbtn" data-ci="${k}">${icon}<span>${escH(lab)}</span></button>`;
  }).join('');
  $i('vx-choice').hidden = false;
  setTimeout(() => { const b = !$i('vx-choice').hidden && $i('vx-choice-box').querySelector('button'); if (b) try { b.focus({preventScroll: true}); } catch (e) {} }, 0);
}
function pocketClick(e) {
  if (performance.now() - S.pkSkip < 400) return;
  const b = e.target.closest('[data-pk]'); if (!b || !canAct()) return;
  const k = 'drop:' + b.dataset.pk;
  if (!S.legal.some(m => armKey(m) === k)) { toast_('That piece cannot be dropped anywhere right now.'); return; }
  S.arm = S.arm === k ? null : k; S.sel = null; render();
}

/* ---------- geometry ---------- */
function buildGeom(G, flip) {
  const V = G.V, ui = V.ui || {}, cells = new Array(G.N).fill(null);
  let vb, deco = '';
  if (ui.hex) {
    const s = 0.58, h3 = Math.sqrt(3);
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    for (let i = 0; i < G.N; i++) {
      if (!G.mask[i]) continue;
      const q = G.X[i] - 5, r = G.Y[i] - 5;
      let px = 1.5 * s * q, py = -h3 * s * (r + q / 2);
      if (flip) { px = -px; py = -py; }
      const pts = []; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k; pts.push([px + s * Math.cos(a), py + s * Math.sin(a)]); }
      pts.forEach(([x, y]) => { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); });
      const col = ((q - r) % 3 + 3) % 3;
      cells[i] = {cx: px, cy: py, sz: 0.95, poly: pts.map(p => p.map(v => v.toFixed(3)).join(',')).join(' '), shade: col};
    }
    vb = [minx - 0.1, miny - 0.1, maxx - minx + 0.2, maxy - miny + 0.2];
  } else if (ui.polar) {
    const R0 = 1.6, RW = 1.05, n = G.W;
    const P = (r, a) => [(r * Math.cos(a)).toFixed(3), (r * Math.sin(a)).toFixed(3)];
    for (let i = 0; i < G.N; i++) {
      const x = G.X[i], y = G.Y[i];
      const r0 = R0 + y * RW, r1 = r0 + RW, a0 = -Math.PI / 2 + (x / n) * 2 * Math.PI, a1 = a0 + 2 * Math.PI / n;
      const [x0, y0] = P(r0, a0), [x1, y1] = P(r1, a0), [x2, y2] = P(r1, a1), [x3, y3] = P(r0, a1);
      const rm = (r0 + r1) / 2, am = (a0 + a1) / 2;
      cells[i] = {cx: rm * Math.cos(am), cy: rm * Math.sin(am), sz: 0.9, path: `M${x0} ${y0}L${x1} ${y1}A${r1} ${r1} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r0} ${r0} 0 0 0 ${x0} ${y0}Z`, shade: (x + y) % 2};
    }
    const R = R0 + 4 * RW + 0.2; vb = [-R, -R, 2 * R, 2 * R];
    deco = `<circle cx="0" cy="0" r="${R0}" fill="#14181D"/>`;
  } else {
    const D = G.D, W = G.W, H = G.H, cols = D === 1 ? 1 : D === 2 ? 2 : D === 3 ? 2 : 3;
    const gap = D > 1 ? 0.7 : 0, lab = D > 1 ? 0.75 : 0, zs = []; for (let z = D - 1; z >= 0; z--) zs.push(z);
    const rows = Math.ceil(D / cols);
    const names = ui.layerNames || ['Board A (bottom)', 'Board B', 'Board C', 'Board D', 'Board E (top)'].slice(0, D);
    zs.forEach((z, k) => {
      const ox = (k % cols) * (W + gap), oy = Math.floor(k / cols) * (H + gap + lab) + lab;
      if (D > 1) deco += `<text x="${ox + 0.05}" y="${oy - 0.2}" class="vxlbl">${escH(names[z] || 'Board ' + (z + 1))}</text>`;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = G.idx(x, y, z); if (!G.mask[i]) continue;
        const sx = flip ? W - 1 - x : x, sy = flip ? y : H - 1 - y;
        cells[i] = {x: ox + sx, y: oy + sy, cx: ox + sx + 0.5, cy: oy + sy + 0.5, sz: 1, shade: (x + y) % 2 === 0 ? 1 : 0, ox, oy};
      }
    });
    vb = [0, 0, cols * W + (cols - 1) * gap, rows * (H + lab) + (rows - 1) * gap];
  }
  return {cells, vb, deco};
}

/* ---------- pieces ---------- */
function nestSVG(svg, x, y, w) { return svg.replace('<svg ', `<svg x="${x.toFixed(3)}" y="${y.toFixed(3)}" width="${w.toFixed(3)}" height="${w.toFixed(3)}" `); }
const tintCache = {};
function chessSVG(c, T) {
  const V = S.V || {};
  const t = (T || 'P').toLowerCase();
  if (c === 0 || c === 1) {
    if (!(V.colors > 2) || !V.colorHex) { try { return svgFor(effSet(), c === 0 ? 'w' : 'b', t); } catch (e) {} }
  }
  const hex = colorHex(c), key = hex + T;
  if (!tintCache[key]) {
    let src = ''; try { src = CBURNETT['w' + T.toUpperCase()]; } catch (e) {}
    tintCache[key] = (src || '<svg viewBox="0 0 45 45"><circle cx="22.5" cy="22.5" r="15" fill="#fff" stroke="#000"/></svg>').replace(/fill="#fff"/g, `fill="${hex}"`).replace(/stroke="#000"/g, 'stroke="#111"');
  }
  return tintCache[key];
}
function pieceSVG(p, cx, cy, sz, opt) {
  opt = opt || {};
  const G = S.G, V = S.V, ui = V.ui || {}, d = G.defs[p.t] || {}, s = sz * 0.92, x = cx - s / 2, y = cy - s / 2;
  const fs = n => (n * sz).toFixed(3);
  if (ui.style === 'shogi' && d.kanji) {
    const k = Array.isArray(d.kanji) ? d.kanji[p.c === 0 ? 1 : 0] : d.kanji;
    const up = opt.up != null ? opt.up : p.c === (S.flip ? 1 : 0);
    const w = s * 0.82, h = s * 0.92, hx = w / 2, hy = h / 2;
    const pts = [[0, -hy], [hx * 0.78, -hy * 0.62], [hx, hy], [-hx, hy], [-hx * 0.78, -hy * 0.62]].map(([a, b]) => `${a.toFixed(3)},${b.toFixed(3)}`).join(' ');
    return `<g transform="translate(${cx.toFixed(3)} ${cy.toFixed(3)}) rotate(${up ? 0 : 180})"><polygon points="${pts}" fill="#F1D9A6" stroke="#6B4A1E" stroke-width="${(0.03 * sz).toFixed(3)}"/><text x="0" y="${(0.06 * sz).toFixed(3)}" text-anchor="middle" dominant-baseline="middle" font-size="${fs(0.44)}" fill="${d.red ? '#B3261E' : '#1B1410'}" font-weight="700">${k}</text></g>`;
  }
  if (d.txt) {
    const ch = d.txt[p.c] || d.txt[0], jg = ui.style === 'janggi';
    const ink = jg ? (p.c === 0 ? '#1F5FAF' : '#B3261E') : (p.c === 0 ? '#B3261E' : '#1B1B1B');
    const r = s * 0.46;
    return `<g><circle cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" r="${r.toFixed(3)}" fill="#F3E2BD" stroke="${ink}" stroke-width="${(0.04 * sz).toFixed(3)}"/><circle cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" r="${(r * 0.8).toFixed(3)}" fill="none" stroke="${ink}" stroke-width="${(0.015 * sz).toFixed(3)}"/><text x="${cx.toFixed(3)}" y="${(cy + 0.03 * sz).toFixed(3)}" text-anchor="middle" dominant-baseline="middle" font-size="${fs(0.46)}" fill="${ink}" font-weight="700">${ch}</text></g>`;
  }
  const img = d.img || 'P';
  const rot = o => ((o + (S.flip ? 2 : 0)) % 4) * 90;
  const body = p.c === 0 ? '#E9E6DE' : '#B8473D';
  let out = '';
  if (img === 'duck') out = `<g transform="translate(${cx} ${cy}) scale(${sz})"><ellipse cx="0.02" cy="0.12" rx="0.32" ry="0.22" fill="#F7D046" stroke="#7A5A00" stroke-width="0.025"/><circle cx="-0.14" cy="-0.14" r="0.16" fill="#F7D046" stroke="#7A5A00" stroke-width="0.025"/><path d="M-0.30 -0.14 L-0.44 -0.09 L-0.29 -0.06Z" fill="#F08C1A"/><circle cx="-0.17" cy="-0.18" r="0.025" fill="#111"/></g>`;
  else if (img === 'ice') out = `<g><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${0.08 * sz}" fill="#CFE9F7" stroke="#7FB4D6" stroke-width="${0.03 * sz}"/><path d="M${x + s * 0.2} ${y + s * 0.75} L${x + s * 0.75} ${y + s * 0.2}" stroke="#fff" stroke-width="${0.06 * sz}" stroke-linecap="round" opacity=".8"/></g>`;
  else if (img === 'hole') out = `<rect x="${cx - sz / 2}" y="${cy - sz / 2}" width="${sz}" height="${sz}" fill="#07080A"/><circle cx="${cx}" cy="${cy}" r="${0.3 * sz}" fill="none" stroke="#1E232A" stroke-width="${0.04 * sz}"/>`;
  else if (img === 'checker') out = `<g><circle cx="${cx}" cy="${cy}" r="${0.36 * sz}" fill="${p.c === 0 ? '#EFE9DC' : '#2A2D33'}" stroke="${p.c === 0 ? '#5A5245' : '#0B0C0E'}" stroke-width="${0.04 * sz}"/><circle cx="${cx}" cy="${cy}" r="${0.22 * sz}" fill="none" stroke="${p.c === 0 ? '#9C9282' : '#5B6069'}" stroke-width="${0.03 * sz}"/></g>`;
  else if (img === 'pyr1' || img === 'pyr2' || img === 'pyr3') {
    const n = +img[3], colr = ['#7FC4E8', '#F2B544', '#E7685E'][n - 1];
    for (let k = n; k >= 1; k--) { const w = s * (0.32 + 0.2 * k) / 0.92, b = cy + s * 0.4; out += `<polygon points="${cx - w / 2},${b} ${cx + w / 2},${b} ${cx},${b - w * 0.95}" fill="${colr}" stroke="#2A2F36" stroke-width="${0.025 * sz}" opacity="${0.55 + 0.15 * k}"/>`; }
  } else if (img === 'pyramid') out = `<g transform="translate(${cx} ${cy}) rotate(${rot(p.o || 0)}) scale(${s})"><polygon points="-0.5,-0.5 -0.5,0.5 0.5,0.5" fill="${body}" stroke="#222" stroke-width="0.03"/><line x1="-0.5" y1="-0.5" x2="0.5" y2="0.5" stroke="#9FE7FF" stroke-width="0.09"/></g>`;
  else if (img === 'scarab') out = `<g transform="translate(${cx} ${cy}) rotate(${(p.o % 2 === 0 ? 0 : 90) + (S.flip ? 0 : 0)}) scale(${s})"><rect x="-0.32" y="-0.32" width="0.64" height="0.64" rx="0.12" fill="${body}" stroke="#222" stroke-width="0.03"/><line x1="-0.46" y1="0.46" x2="0.46" y2="-0.46" stroke="#9FE7FF" stroke-width="0.11"/></g>`;
  else if (img === 'anubis') out = `<g transform="translate(${cx} ${cy}) rotate(${rot(p.o || 0)}) scale(${s})"><circle cx="0" cy="0.06" r="0.3" fill="${body}" stroke="#222" stroke-width="0.03"/><rect x="-0.38" y="-0.46" width="0.76" height="0.13" rx="0.05" fill="#E3B65A" stroke="#222" stroke-width="0.02"/></g>`;
  else if (img === 'cannon') {
    const b = p.c === 0 ? '#F4F1EA' : '#2A2D33', k = p.c === 0 ? '#1B1B1B' : '#050607', h = p.c === 0 ? '#1B1B1B' : '#9BA3AE';
    out = `<g transform="translate(${cx} ${cy}) scale(${s})" stroke="${k}" stroke-width=".045" stroke-linejoin="round"><g transform="rotate(-28)"><rect x="-.38" y="-.11" width=".72" height=".22" rx=".08" fill="${b}"/><rect x=".28" y="-.15" width=".11" height=".3" rx=".04" fill="${b}"/></g><rect x="-.4" y=".3" width=".8" height=".09" rx=".045" fill="${b}"/><circle cx="-.05" cy=".15" r=".17" fill="${b}"/><circle cx="-.05" cy=".15" r=".05" fill="${h}" stroke="none"/></g>`;
  }
  else if (img === 'laser') out = `<g transform="translate(${cx} ${cy}) rotate(${rot(p.o || 0)}) scale(${s})"><rect x="-0.34" y="-0.2" width="0.68" height="0.56" rx="0.08" fill="${body}" stroke="#222" stroke-width="0.03"/><rect x="-0.08" y="-0.48" width="0.16" height="0.3" fill="#E5484D"/></g>`;
  else out = nestSVG(chessSVG(p.c, img), x, y, s);
  /* extra marks: type symbol, absorbed powers, quantum identity */
  const sym = d.sym && !opt.plain ? d.sym : null;
  if (sym) out += `<g><rect x="${(cx + sz * 0.12).toFixed(3)}" y="${(cy - sz * 0.48).toFixed(3)}" width="${(sz * 0.36).toFixed(3)}" height="${(sz * 0.26).toFixed(3)}" rx="${(sz * 0.06).toFixed(3)}" fill="#11151A" opacity=".85"/><text x="${(cx + sz * 0.30).toFixed(3)}" y="${(cy - sz * 0.35).toFixed(3)}" text-anchor="middle" dominant-baseline="middle" font-size="${fs(0.19)}" fill="#E3B65A" font-weight="700">${escH(sym)}</text></g>`;
  if (p.abs && p.abs.length) out += `<text x="${cx.toFixed(3)}" y="${(cy + sz * 0.46).toFixed(3)}" text-anchor="middle" font-size="${fs(0.2)}" fill="#E3B65A" stroke="#11151A" stroke-width="${(sz * 0.04).toFixed(3)}" paint-order="stroke" font-weight="700">+${p.abs.map(t => (G.defs[t] && G.defs[t].sym) || t).join('')}</text>`;
  if (p.qp) out += `<g><circle cx="${(cx - sz * 0.32).toFixed(3)}" cy="${(cy - sz * 0.32).toFixed(3)}" r="${(sz * 0.15).toFixed(3)}" fill="#5B8BD9" opacity=".9"/><text x="${(cx - sz * 0.32).toFixed(3)}" y="${(cy - sz * 0.31).toFixed(3)}" text-anchor="middle" dominant-baseline="middle" font-size="${fs(0.19)}" fill="#fff" font-weight="700">${p.qp}</text></g>`;
  return out;
}

/* ---------- drawing ---------- */
function viewerColor() {
  if (S.opp === 'friend') return S.kf ? 0 : S.pos ? S.pos.turn : 0;
  return S.G && S.G.np > 2 ? 0 : S.side;
}
function hiddenSet(pos) {
  /* squares whose contents the viewer cannot see */
  const G = S.G, V = S.V, ui = V.ui || {};
  if (S.over) return null;
  const me = viewerColor();
  if (ui.fog) { const vis = VX.visible(G, pos, me), h = new Set(); for (let i = 0; i < G.N; i++) if (G.mask[i] && !vis.has(i)) h.add(i); return h; }
  return null;
}
function boardSVG(pos, geom, opts) {
  opts = opts || {};
  const G = S.G, V = S.V, ui = V.ui || {}, cells = geom.cells;
  const hide = opts.mini ? null : hiddenSet(pos);
  const me = viewerColor();
  const live = !opts.mini;
  const tg = live ? targetsNow() : [];
  const tset = new Map(); tg.forEach(m => tset.set(m.t, m));
  /* the site's "show legal moves" setting hides the dots of a picked piece or piece in hand */
  const dots = !live || setOn('dots') || !(S.sel != null || (S.arm && S.arm.startsWith('drop:')));
  const A = live && S.anim && S.anim.pos === pos && performance.now() - S.anim.t0 < S.anim.dur ? S.anim : null;
  const onTop = new Set(A ? A.moves.map(m => m.i) : []), pt = performance.now() - S.popT;
  const pop = live && pt < 140 ? ` class="vxpop" style="animation-delay:-${pt | 0}ms"` : '';
  const mov = live ? movable() : new Set(), dr = live && S.drag && S.drag.lifted && S.drag.f != null ? S.drag.f : -1, wz = live && !!window.WIGGLE && WIGGLE.on();
  if (live) S.vis = new Set();
  let hov = '', top = '', fades = '';
  if (A) A.fades.forEach((f, k) => { const c = cells[f.i]; if (c) fades += `<g data-fd="${k}">${pieceSVG(f.p, c.cx, c.cy, c.sz)}</g>`; });
  const last = pos.last, lastSq = new Set();
  if (last) { if (last.f >= 0) lastSq.add(last.f); if (last.t >= 0) lastSq.add(last.t); }
  const checkSq = new Set();
  if (V.check && !S.over && !S.kf) { try { if (VX.inCheck(G, pos, pos.turn)) VX.royalSquares(G, pos, pos.turn).forEach(i => checkSq.add(i)); } catch (e) {} }
  const marks = new Map(); (V.marks || []).forEach(([x, y, c]) => marks.set(G.idx(x, y), c));
  const ice = new Set((pos.x && pos.x.ice) || []);
  const boom = new Set((pos.x && pos.x.boom) || []);
  const pts = ui.points, wood = ui.points || ui.style === 'shogi';
  let base = '', over = '', pcs = '', lines = '';
  const cs = getComputedStyle($i(opts.frame || 'vx-frame'));
  const L = (cs.getPropertyValue('--sq-l') || '#EEEED2').trim(), Dk = (cs.getPropertyValue('--sq-d') || '#769656').trim();
  const hexShade = [L, mix(L, Dk, 0.5), Dk];
  const markFill = {hill: 'rgba(255,200,0,.55)', portalA: 'rgba(91,139,217,.6)', portalB: 'rgba(196,108,217,.6)'};
  for (let i = 0; i < G.N; i++) {
    const c = cells[i]; if (!c) continue;
    let fill = wood ? 'rgba(0,0,0,0)' : c.poly ? hexShade[c.shade] : c.shade ? Dk : L;
    if (ui.sea && !wood) fill = c.shade ? '#3E6E8E' : '#9CC7DE';
    const attrs = `data-i="${i}" class="vxc${mov.has(i) ? ' mov' : ''}"`;
    if (c.poly) base += `<polygon ${attrs} points="${c.poly}" fill="${fill}" stroke="#0B0D10" stroke-width=".02"/>`;
    else if (c.path) base += `<path ${attrs} d="${c.path}" fill="${fill}" stroke="#0B0D10" stroke-width=".03"/>`;
    else base += `<rect ${attrs} x="${c.x}" y="${c.y}" width="1" height="1" fill="${fill}"/>`;
    const shape = col => c.poly ? `<polygon points="${c.poly}" fill="${col}"/>` : c.path ? `<path d="${c.path}" fill="${col}"/>` : `<rect x="${c.x}" y="${c.y}" width="1" height="1" fill="${col}"/>`;
    const mk = marks.get(i);
    if (mk) over += shape(markFill[mk] || (mk.startsWith('sov') ? hexA(V.colorHex[+mk.slice(3)], 0.55) : 'rgba(255,200,0,.4)'));
    if (ice.has(i)) over += shape('rgba(160,215,245,.55)');
    if (lastSq.has(i)) over += shape('rgba(255,214,0,.5)');
    if (live && S.sel === i) over += shape('rgba(255,196,0,.68)');
    if (checkSq.has(i)) over += `<circle cx="${c.cx}" cy="${c.cy}" r="${0.48 * c.sz}" fill="rgba(229,40,40,.55)"/>`;
    if (S.kf && S.kf.cool[i] > Date.now() && pos.b[i]) {
      const f = (S.kf.cool[i] - Date.now()) / 2000;
      over += `<circle cx="${c.cx}" cy="${c.cy}" r="${0.44 * c.sz}" fill="none" stroke="rgba(10,12,15,.55)" stroke-width="${0.08 * c.sz}" stroke-dasharray="${(f * 2.77 * c.sz).toFixed(3)} 9"/>`;
    }
    const hid = hide && hide.has(i);
    const p = pos.b[i];
    let showP = p && !hid;
    if (showP && ui.blind && !S.peek && !S.over && !opts.mini && p.c >= 0) showP = false;
    if (showP && ui.stealth && !S.over && p.t === 'N' && p.c !== me && !VX.nearEnemy(G, pos, i, p.c)) showP = false;
    if (showP) {
      const pg = `<g data-p="${i}"${i === dr ? ' opacity=".25"' : ''}>${wz ? `<g class="vxw">${pieceSVG(p, c.cx, c.cy, c.sz)}</g>` : pieceSVG(p, c.cx, c.cy, c.sz)}</g>`;
      if (onTop.has(i)) top += pg; else pcs += pg;
      if (live) S.vis.add(i);
    }
    if (boom.has(i)) pcs += `<text x="${c.cx}" y="${c.cy + 0.05}" text-anchor="middle" dominant-baseline="middle" font-size="${0.6 * c.sz}">💥</text>`;
    if (hid) pcs += shape('rgba(9,11,14,.86)');
    const t = tset.get(i);
    if (t && dots) {
      const occ = p && !hid && !(ui.blind && !S.peek);
      pcs += occ ? `<circle${pop} cx="${c.cx}" cy="${c.cy}" r="${0.42 * c.sz}" fill="none" stroke="rgba(20,40,10,.38)" stroke-width="${0.07 * c.sz}"/>` : `<circle${pop} cx="${c.cx}" cy="${c.cy}" r="${0.14 * c.sz}" fill="rgba(20,40,10,.3)"/>`;
      if (live) hov += shapeOf(c, `data-i="${i}" class="vxt"`);
    }
  }
  /* coordinates on plain square boards */
  if (!ui.hex && !ui.polar && !pts && G.D === 1 && G.W <= 16 && !opts.mini && setOn('coords')) {
    for (let x = 0; x < G.W; x++) { const i = G.idx(x, S.flip ? G.H - 1 : 0); const c = cells[i]; if (c) lines += `<text x="${c.x + 0.96}" y="${c.y + 0.95}" text-anchor="end" class="vxco" fill="${c.shade ? L : Dk}">${'abcdefghijklmnop'[x]}</text>`; }
    for (let y = 0; y < G.H; y++) { const i = G.idx(S.flip ? G.W - 1 : 0, y); const c = cells[i]; if (c) lines += `<text x="${c.x + 0.05}" y="${c.y + 0.22}" class="vxco" fill="${c.shade ? L : Dk}">${y + 1}</text>`; }
  }
  if (ui.grid) for (let k = 2; k < 8; k += 2) lines += `<line x1="${k}" y1="0" x2="${k}" y2="8" stroke="#0B0D10" stroke-width=".06"/><line x1="0" y1="${k}" x2="8" y2="${k}" stroke="#0B0D10" stroke-width=".06"/>`;
  if (ui.martian) lines += `<line x1="0" y1="4" x2="4" y2="4" stroke="#E5484D" stroke-width=".07" stroke-dasharray=".2 .12"/>`;
  if (ui.wrap) lines += `<text x="${geom.vb[2] / 2}" y="${geom.vb[3] - 0.04}" text-anchor="middle" class="vxwrap">⟷ edges wrap ${ui.wrap === 'xy' ? '⟷ ↕' : ''}</text>`;
  let bg = '';
  if (wood) {
    const W = G.W, H = G.H;
    bg = `<rect x="0" y="0" width="${W}" height="${H}" fill="#DDB574"/>`;
    const st = 'stroke="#5B3B14" stroke-width=".035"';
    if (pts) {
      for (let x = 0; x < W; x++) {
        if (ui.river && x > 0 && x < W - 1) { lines += `<line x1="${x + .5}" y1=".5" x2="${x + .5}" y2="4.5" ${st}/><line x1="${x + .5}" y1="5.5" x2="${x + .5}" y2="${H - .5}" ${st}/>`; }
        else lines += `<line x1="${x + .5}" y1=".5" x2="${x + .5}" y2="${H - .5}" ${st}/>`;
      }
      for (let y = 0; y < H; y++) lines += `<line x1=".5" y1="${y + .5}" x2="${W - .5}" y2="${y + .5}" ${st}/>`;
      for (const [y0, y1] of [[0.5, 2.5], [H - 2.5, H - 0.5]]) lines += `<line x1="3.5" y1="${y0}" x2="5.5" y2="${y1}" ${st}/><line x1="5.5" y1="${y0}" x2="3.5" y2="${y1}" ${st}/>`;
      if (ui.river) lines += `<text x="${W / 2}" y="5.08" text-anchor="middle" dominant-baseline="middle" font-size=".5" fill="#5B3B14" letter-spacing=".5">楚 河　　漢 界</text>`;
    } else {
      for (let x = 0; x <= W; x++) lines += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" ${st}/>`;
      for (let y = 0; y <= H; y++) lines += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" ${st}/>`;
      for (const [x, y] of [[3, 3], [6, 3], [3, 6], [6, 6]]) lines += `<circle cx="${x}" cy="${y}" r=".07" fill="#5B3B14"/>`;
    }
  }
  /* laser beam */
  if (pos.x && pos.x.beam && pos.x.beam.length > 1) {
    const ptsL = pos.x.beam.map(i => cells[i]).filter(Boolean).map(c => `${c.cx},${c.cy}`).join(' ');
    pcs += `<polyline points="${ptsL}" fill="none" stroke="#FF3B30" stroke-width=".09" stroke-linejoin="round" opacity=".85"/>`;
  }
  const vb = geom.vb.map(v => v.toFixed(3)).join(' ');
  const drag = live && S.view === 'game' && canAct() ? ' vxlive' : '';
  return `<svg class="vxsvg${drag}" viewBox="${vb}" role="grid" aria-label="${escH(V.name)} board">${geom.deco}${bg}<g>${base}</g>${hov ? `<g>${hov}</g>` : ''}<g class="vxnp">${lines}${over}${fades}${pcs}${top}</g>${live ? `<g class="vxnp vxovl">${overHTML()}</g>` : ''}</svg>`;
}
function shapeOf(c, attrs, k) {
  k = k || 0;
  return c.poly ? `<polygon ${attrs} points="${c.poly}"/>` : c.path ? `<path ${attrs} d="${c.path}"/>` : `<rect ${attrs} x="${c.x + k}" y="${c.y + k}" width="${1 - 2 * k}" height="${1 - 2 * k}"/>`;
}
function setOn(k) { try { return SET[k] !== false; } catch (e) { return true; } }
function mix(a, b, t) {
  const pa = hexRGB(a), pb = hexRGB(b); if (!pa || !pb) return a;
  return '#' + pa.map((v, k) => Math.round(v + (pb[k] - v) * t).toString(16).padStart(2, '0')).join('');
}
function hexRGB(h) { const m = /^#?([0-9a-f]{6})$/i.exec((h || '').trim()); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function hexA(h, a) { const c = hexRGB(h) || [200, 200, 200]; return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

function pocketHTML(pos, c, clickable) {
  const G = S.G, pk = pos.pk && pos.pk[c];
  if (!pk) return '';
  const items = Object.keys(pk).filter(t => pk[t] > 0);
  const nm = `<span class="lbl2">${escH(colorName(c))} in hand</span>`;
  if (!items.length) return `${nm}<span class="vxpkempty">empty</span>`;
  return nm + items.map(t => {
    const armed = S.arm === 'drop:' + t && clickable;
    return `<button type="button" class="vxpki" ${clickable ? `data-pk="${t}"` : 'disabled'} aria-pressed="${armed}" title="${escH((G.defs[t] && G.defs[t].n) || t)}"><svg viewBox="0 0 1 1">${pieceSVG({t, c, m: 1}, 0.5, 0.5, 1, {plain: false})}</svg><b>${pk[t]}</b></button>`;
  }).join('');
}
function render() {
  if (S.view === 'go') { goRender(); return; }
  if (S.view !== 'game' || !S.pos) return;
  const G = S.G, V = S.V, pos = S.pos, bd = $i('vx-board');
  const sk = S.sel + '|' + S.arm;
  if (sk !== S.lastSel) { S.lastSel = sk; if (S.sel != null || S.arm) S.popT = performance.now(); }
  planAnim(pos);
  bd.innerHTML = boardSVG(pos, S.geom);
  runAnim(bd); S.rpos = pos;
  bd.setAttribute('aria-label', `${V.name} board. Arrow keys move around the board; Enter or Space picks a piece or a square.`);
  /* pockets: yours below the board; with a friend, each side's pocket stays on its own side */
  const me = viewerColor(), low = S.opp === 'friend' && G.np === 2 ? (S.flip ? 1 : 0) : me;
  if (pos.pk) {
    const live = c => canAct() && pos.turn === c && isHuman(c) && !V.noDrops;
    $i('vx-pk0').innerHTML = pocketHTML(pos, low, live(low));
    $i('vx-pk1').innerHTML = pocketHTML(pos, 1 - low, live(1 - low));
  } else { $i('vx-pk0').innerHTML = ''; $i('vx-pk1').innerHTML = ''; }
  /* off-board actions and rotations */
  let act = '';
  if (canAct()) {
    const L = curLegal(), groups = new Map();
    for (const m of L) { const k = armKey(m); if (k && !k.startsWith('drop:') && !groups.has(k)) groups.set(k, m); }
    for (const [k, m] of groups) {
      const lab = m.special === 'tile' ? `Lift a tile (${3 - ((pos.x['t' + pos.turn]) || 0)} left)` : m.special === 'hostage' ? `Exchange: free a ${G.defs[m.give].n.toLowerCase()}, rescue a ${G.defs[m.take].n.toLowerCase()}` : m.special;
      act += `<button type="button" class="btn" data-arm="${escH(k)}" aria-pressed="${S.arm === k}">${escH(lab)}</button>`;
    }
    if (S.sel != null) for (const m of L) if (m.f === S.sel && m.t === S.sel) act += `<button type="button" class="btn" data-mk="${escH(mkey(m))}">${escH(choiceLabel(m, []))}</button>`;
  }
  $i('vx-selact').innerHTML = act;
  $i('vx-pass').hidden = !(canAct() && curLegal().some(m => m.special === 'pass'));
  /* bughouse second board */
  if (S.bug) {
    $i('vx-b2wrap').hidden = false;
    $i('vx-b2lbl').textContent = 'Board 2: your partner (Black, computer) against White (computer). Their captures come to you.';
    $i('vx-board2').innerHTML = boardSVG(S.bug.pos, S.bug.geom, {mini: true, frame: 'vx-frame2'});
    $i('vx-pkB0').innerHTML = pocketHTML(S.bug.pos, 1, false).replace(/<span class="lbl2">[^<]*<\/span>/, '<span class="lbl2">Partner in hand</span>');
    $i('vx-pkB1').innerHTML = pocketHTML(S.bug.pos, 0, false).replace(/<span class="lbl2">[^<]*<\/span>/, '<span class="lbl2">Opponent in hand</span>');
  } else $i('vx-b2wrap').hidden = true;
  /* status */
  const st = $i('vx-status');
  st.classList.toggle('think', !!S.busy);
  let msg;
  if (S.over) msg = resultText(S.over);
  else if (S.kf) msg = 'Real time: move any rested piece whenever you like.';
  else {
    const c = pos.turn, who = isHuman(c) ? (S.opp === 'cpu' || S.net ? 'Your' : `${colorName(c)}'s`) : S.net && S.net.name ? `${S.net.name(c)}'s` : `${colorName(c)}'s`;
    if (S.net && S.net.wait) msg = 'Waiting for an opponent.';
    else if (S.busy) msg = `${colorName(c)} is thinking…`;
    else if (pos.phase) msg = pos.phase.k === 'duck' ? `${who} turn: now move the duck.` : pos.phase.k === 'push' ? `${who} turn: push one of the opponent's pawns.` : `${who} turn: place the captured ${G.defs[pos.phase.piece.t].n.toLowerCase()} on any empty square.`;
    else msg = `${who} move.`;
    if (V.movesPerTurn && !S.over) { const need = V.movesPerTurn(G, pos, pos.turn); if (need > 1) msg += ` Move ${pos.sub + 1} of ${need}.`; }
    if (!S.busy && isHuman(c) && V.check && VX.inCheck(G, pos, c)) msg += ' Check!';
  }
  if (S.note) msg = S.note + ' ' + msg;
  st.textContent = msg;
  /* info */
  const info = [];
  if (V.countChecks) info.push(`Checks given: ${colorName(0)} ${pos.checks[0]}, ${colorName(1)} ${pos.checks[1]} (3 wins)`);
  if (pos.x && pos.x.score) info.push(`Points: ${colorName(0)} ${pos.x.score[0]}, ${colorName(1)} ${pos.x.score[1]}`);
  if (V.ui && V.ui.dice && pos.x.die) info.push(`<span class="vxdie">${'⚀⚁⚂⚃⚄⚅'['PNBRQK'.indexOf(pos.x.die)]}</span> ${colorName(pos.turn)} rolled: ${G.defs[pos.x.die].n}`);
  if (pos.x && pos.x.pr) info.push(`Prisons: ${colorName(0)} holds ${prisonText(pos.x.pr[0])}; ${colorName(1)} holds ${prisonText(pos.x.pr[1])}`);
  if (V.ui && V.ui.ice) { const left = 20 - ((pos.tn - 1) % 20); if ((pos.x.age || 0) < 3) info.push(`The ice spreads in ${Math.ceil(left / 2)} more moves each.`); }
  if (V.ui && V.ui.mines) info.push(`Hidden mines left: ${(pos.x.mines || []).length}`);
  if (V.ui && V.ui.realtime) info.push('A dark ring around a piece means it is still resting.');
  if (S.V.colors > 2) info.push(Array.from({length: S.G.np}, (_, c) => `<span class="vxdot" style="background:${colorHex(c)}"></span>${escH(colorName(c))}${pos.out[c] ? ' (out)' : ''}${isHuman(c) && S.opp === 'cpu' ? ' (you)' : ''}`).join(' &nbsp; '));
  $i('vx-info').innerHTML = info.map(x => `<div>${x}</div>`).join('');
  $i('vx-info').hidden = !info.length;
  /* moves */
  $i('vx-moves').innerHTML = S.hist.length ? S.hist.map((h, k) => `<span class="vxmv"><i style="background:${colorHex(h.c)}"></i>${k + 1}. ${escH(h.label)}</span>`).join('') : '<span class="sub">Moves appear here.</span>';
  const mv = $i('vx-moves'); mv.scrollTop = mv.scrollHeight;
  $i('vx-undo').disabled = !S.hist.length;
  $i('vx-review').hidden = !reviewable();
}
function prisonText(o) { const k = Object.keys(o || {}).filter(t => o[t] > 0); return k.length ? k.map(t => `${o[t]}× ${S.G.defs[t].n.toLowerCase()}`).join(', ') : 'nobody'; }

/* ---------- board feel: slide, drag and drop, keyboard ---------- */
const EASE = 'cubic-bezier(.25,.8,.3,1)';
const noMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
function injectCSS() {
  if (document.getElementById('ft-variants-css')) return;
  const st = document.createElement('style'); st.id = 'ft-variants-css';
  st.textContent = `.vxtags i.vxnew{background:var(--green);color:var(--green-ink);border-color:var(--green);font-weight:600}
.vxhub .morebar .btn{min-height:44px}
.vxboard svg.vxlive{touch-action:none}
.vxsvg .vxc.mov{cursor:grab}
.vxsvg .vxt{fill:transparent;cursor:pointer}
@media (hover:hover){.vxsvg .vxt:hover{fill:rgba(20,40,10,.14)}}
.vxsvg .vxpop{transform-box:fill-box;transform-origin:center;animation:vxpop .14s ease-out backwards}
@keyframes vxpop{from{transform:scale(.3);opacity:0}}
.vxsvg .vxover{fill:none;stroke:rgba(255,255,255,.88);stroke-width:.07}
.vxsvg .vxkey{fill:none;stroke:var(--blue);stroke-width:.09}
.vxghost{position:fixed;z-index:50;pointer-events:none;transform:translate(-50%,-50%);animation:gin .1s ease-out}
.vxghost>svg{width:100%;height:100%;display:block;overflow:visible;filter:drop-shadow(0 6px 9px rgba(0,0,0,.3))}
.vxpki[data-pk]{touch-action:none}
@media (prefers-reduced-motion:reduce){.vxsvg .vxpop,.vxghost{animation:none}}`;
  (document.head || document.documentElement).appendChild(st);
}
/* one-ply slides, worked out by comparing the board before and after the last move */
function planAnim(pos) {
  if (pos === S.rpos) return;
  const prev = S.rpos, h = S.hist[S.hist.length - 1], drop = S.dropped, G = S.G, cells = S.geom.cells, seen = S.vis;
  S.anim = null;
  if (!prev || !h || h.pos !== prev || S.view !== 'game' || noMotion()) return;
  const same = (a, b) => a === b || (!!a && !!b && a.t === b.t && a.c === b.c && a.pr === b.pr && a.o === b.o);
  const left = [], came = [], pairs = [];
  for (let i = 0; i < G.N; i++) { if (!cells[i] || same(prev.b[i], pos.b[i])) continue; if (prev.b[i]) left.push({i, p: prev.b[i]}); if (pos.b[i]) came.push({i, p: pos.b[i]}); }
  const take = (l, c) => { pairs.push([l.i, c.i]); left.splice(left.indexOf(l), 1); came.splice(came.indexOf(c), 1); };
  const m = h.m;
  if (m && m.f >= 0 && m.t >= 0 && m.f !== m.t) { const l = left.find(x => x.i === m.f), c = came.find(x => x.i === m.t); if (l && c) take(l, c); }
  const cand = [];
  came.forEach(c => left.forEach(l => { if (l.p.t === c.p.t && l.p.c === c.p.c) cand.push([Math.hypot(cells[l.i].cx - cells[c.i].cx, cells[l.i].cy - cells[c.i].cy), l, c]); }));
  cand.sort((a, b) => a[0] - b[0]).forEach(([, l, c]) => { if (left.includes(l) && came.includes(c)) take(l, c); });
  const A = {pos, t0: performance.now(), dur: 180, moves: [], fades: [], births: [], lands: [], wdur: 0}, wrap = S.V.ui && S.V.ui.wrap;
  const wig = !!window.WIGGLE && WIGGLE.on();   // Settings > Piece wiggle
  for (const [f, t] of pairs) {
    if (drop && drop.f === f && drop.t === t) { if (wig) A.lands.push({i: t, a: drop.a}); continue; }
    if (!seen.has(f)) continue;
    const dx = cells[f].cx - cells[t].cx, dy = cells[f].cy - cells[t].cy;
    if (wrap && (Math.abs(dx) > G.W / 2 || Math.abs(dy) > G.H / 2)) continue;
    A.moves.push({i: t, dx, dy, w: wig});
  }
  left.forEach(l => { if (seen.has(l.i)) A.fades.push(l); });
  came.forEach(c => { if (!(drop && drop.t === c.i)) A.births.push(c.i); else if (wig && drop.f < 0) A.lands.push({i: c.i, a: drop.a}); });
  if (wig) A.wdur = Math.max(A.moves.length ? A.dur + WIGGLE.AFTER : 0, A.lands.length ? WIGGLE.LAND : 0);
  if (A.moves.length || A.fades.length || A.births.length || A.lands.length) S.anim = A;
}
/* (re)start the current slide on freshly drawn elements, picking up where it was: re-renders never restart it */
function runAnim(el) {
  const A = S.anim; if (!A || A.pos !== S.pos) return;
  const t = performance.now() - A.t0; if (t >= Math.max(A.dur, A.wdur || 0)) return;
  const o = {duration: A.dur, easing: EASE, delay: -t, fill: 'backwards'}, q = s => el.querySelector(s);
  if (A.wdur && window.WIGGLE) try {
    const cells = S.geom ? S.geom.cells : [];
    A.moves.forEach(m => { const g = m.w && q(`[data-p="${m.i}"] .vxw`), c = cells[m.i]; if (g && c) WIGGLE.lean(g, -m.dx / (c.sz || 1), A.dur, t); });
    (A.lands || []).forEach(l => { const g = q(`[data-p="${l.i}"] .vxw`); if (g) WIGGLE.land(g, l.a, t); });
  } catch (e) {}
  if (t >= A.dur) return;
  try {
    A.moves.forEach(m => { const g = q(`[data-p="${m.i}"]`); if (g) g.animate([{transform: `translate(${m.dx}px,${m.dy}px)`}, {transform: 'translate(0px,0px)'}], o); });
    A.fades.forEach((f, k) => { const g = q(`[data-fd="${k}"]`); if (g) g.animate([{opacity: 1}, {opacity: 0}], Object.assign({}, o, {fill: 'forwards'})).onfinish = () => g.remove(); });
    A.births.forEach(i => { const g = q(`[data-p="${i}"]`); if (g) g.animate([{opacity: 0}, {opacity: 1}], o); });
  } catch (e) {}
}
function movable() {
  const s = new Set();
  if (!canAct() || (S.pos.phase && !S.kf)) return s;
  if (S.kf) { const now = Date.now(); S.pos.b.forEach((p, i) => { if (p && (S.opp === 'friend' ? p.c >= 0 : p.c === 0) && !(S.kf.cool[i] > now)) s.add(i); }); return s; }
  for (const m of S.legal) if (m.f >= 0 && m.t >= 0 && m.t !== m.f) s.add(m.f);
  return s;
}
function overHTML() {
  const d = S.drag, cells = S.geom ? S.geom.cells : [];
  let s = '';
  if (d && d.lifted && d.over != null && cells[d.over]) s += shapeOf(cells[d.over], 'class="vxover"', 0.035);
  if (S.kfoc && S.view === 'game' && S.kc != null && cells[S.kc]) s += shapeOf(cells[S.kc], 'class="vxkey"', 0.05);
  return s;
}
function drawOver() { const g = $i('vx-board').querySelector('.vxovl'); if (g) g.innerHTML = overHTML(); }
function svgBox() {
  const sv = $i('vx-board').querySelector('svg'); if (!sv || !S.geom) return null;
  const r = sv.getBoundingClientRect(), vb = S.geom.vb, k = Math.min(r.width / vb[2], r.height / vb[3]);
  return {k, x: r.left + (r.width - vb[2] * k) / 2 - vb[0] * k, y: r.top + (r.height - vb[3] * k) / 2 - vb[1] * k};
}
function cellAt(x, y) {
  const el = document.elementFromPoint(x, y), c = el && el.closest && el.closest('#vx-board [data-i]');
  return c ? +c.dataset.i : null;
}
function canDrag(i) {
  const p = S.pos.b[i];
  if (!p || !S.vis.has(i) || !canAct() || (S.pos.phase && !S.kf)) return false;
  if (S.kf) return (S.opp === 'friend' ? p.c >= 0 : p.c === 0);
  return S.legal.some(m => m.f === i && m.t !== i && m.t >= 0);
}
function boardDown(e) {
  if (e.button !== 0 || !e.isPrimary || S.view !== 'game' || !S.pos) return;
  const c = e.target.closest('[data-i]'); if (!c) return;
  const i = +c.dataset.i;
  if (!canAct() || targetsNow().some(m => m.t === i) || !canDrag(i)) { clickSq(i); return; }
  const was = S.sel === i;
  if (!was) clickSq(i);
  if (S.sel !== i) return;
  S.drag = {f: i, x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType === 'touch', lifted: false, was, over: null, ghost: null, lift: 0};
}
function pocketDown(e) {
  if (e.button !== 0 || !e.isPrimary || S.view !== 'game') return;
  const b = e.target.closest('[data-pk]'); if (!b || !canAct()) return;
  const t = b.dataset.pk;
  if (!S.legal.some(m => armKey(m) === 'drop:' + t)) return;
  S.drag = {pk: t, f: null, x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType === 'touch', lifted: false, arm0: S.arm, over: null, ghost: null, lift: 0};
}
function dragMove(e) {
  const d = S.drag; if (!d || e.pointerId !== d.id) return;
  if (!d.lifted) {
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) <= (d.touch ? 8 : 4)) return;
    const p = d.pk ? {t: d.pk, c: S.pos.turn, m: 1} : S.pos.b[d.f], bx = svgBox();
    if (!p || !bx) { S.drag = null; return; }
    d.lifted = true;
    if (d.pk) { S.arm = 'drop:' + d.pk; S.sel = null; }
    /* a ghost a little larger than a square; on touch 1.5x and lifted above the finger */
    const cell = d.pk ? S.geom.cells.find(Boolean) : S.geom.cells[d.f], sz = cell.sz * bx.k;
    const g = document.createElement('div'); g.className = 'vxghost';
    g.style.width = g.style.height = sz * (d.touch ? 1.5 : 1.12) + 'px'; d.lift = d.touch ? sz * 0.8 : 0;
    g.innerHTML = `<svg viewBox="0 0 1 1" aria-hidden="true">${pieceSVG(p, 0.5, 0.5, 1)}</svg>`;
    document.body.appendChild(g); d.ghost = g; d.sw = window.WIGGLE ? WIGGLE.drag(g) : null;   // Settings > Piece wiggle
    document.documentElement.classList.add('dragging');
    render();
  }
  d.ghost.style.left = e.clientX + 'px'; d.ghost.style.top = e.clientY - d.lift + 'px'; if (d.sw) d.sw.move(e.clientX);
  const o = cellAt(e.clientX, e.clientY);
  if (o !== d.over) { d.over = o; drawOver(); }
}
function dragStop() {
  const d = S.drag; S.drag = null;
  if (d && d.sw) d.wa = d.sw.end();
  if (d && d.ghost) d.ghost.remove();
  document.documentElement.classList.remove('dragging');
  return d;
}
function dragEnd(e, cancel) {
  if (!S.drag || e.pointerId !== S.drag.id) return;
  const d = dragStop();
  if (!d.lifted) { if (!d.pk && d.was && !cancel) { S.sel = null; render(); } return; }
  if (d.pk) S.pkSkip = performance.now();
  const to = cancel ? null : cellAt(e.clientX, e.clientY), gx = e.clientX, gy = e.clientY - d.lift;
  if (to != null && to !== d.f && canAct() && targetsNow().some(m => m.t === to)) {
    /* a drop lands in place (no slide); a choice menu keeps the piece on its square until answered */
    const p0 = S.pos, n0 = S.hist.length;
    S.dropped = {f: d.pk ? -1 : d.f, t: to, a: d.wa}; clickSq(to); S.dropped = null;
    if (S.pos === p0 && S.hist.length === n0) render();
    return;
  }
  if (d.pk) { S.arm = d.arm0; render(); return; }
  render(); snapBack(d.f, gx, gy, d.wa);
}
function snapBack(i, x, y, wa) {
  const c = S.geom.cells[i], bx = svgBox(); if (!c || !bx || noMotion()) return;
  const dx = (x - bx.x) / bx.k - c.cx, dy = (y - bx.y) / bx.k - c.cy, wig = wa != null && !!window.WIGGLE && WIGGLE.on();
  if (Math.hypot(dx, dy) * bx.k < 2 && !wig) return;
  S.anim = {pos: S.pos, t0: performance.now(), dur: 140, moves: [{i, dx, dy}], fades: [], births: [], lands: wig ? [{i, a: wa}] : [], wdur: wig ? WIGGLE.LAND : 0};
  runAnim($i('vx-board'));
}
/* keyboard: arrows move a cursor between squares, Enter or Space acts on it */
function kbdCells() {
  if (S.view !== 'go') return S.geom ? S.geom.cells : null;
  const g = S.go && S.go.g; if (!g) return null;
  const n = g.n, out = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out[GO.pt(g, x, y)] = {cx: x, cy: n - 1 - y};
  return out;
}
function kbdStart(cs) {
  if (S.view === 'game' && S.sel != null && cs[S.sel]) return S.sel;
  let best = null, bd = 1e9, mx = 0, my = 0, n = 0;
  cs.forEach(c => { if (c) { mx += c.cx; my = Math.max(my, c.cy); n++; } }); mx /= n || 1;
  const mine = S.view === 'game' ? movable() : null;
  cs.forEach((c, i) => { if (!c) return; const d = Math.hypot(c.cx - mx, c.cy - my) - (mine && mine.has(i) ? 100 : 0); if (d < bd) { bd = d; best = i; } });
  return best;
}
function kbdFocus() {
  const cs = kbdCells(); if (!cs) return;
  S.kfoc = true;
  if (S.kc == null || !cs[S.kc]) S.kc = kbdStart(cs);
  kbdDraw(); kbdSay();
}
function kbdDraw() { if (S.view === 'go') goRender(); else drawOver(); }
function kbdSay() {
  const i = S.kc, el = $i('vx-kbd'); if (!el || i == null) return;
  let t;
  if (S.view === 'go') {
    const g = S.go.g, [x, y] = GO.xy(g, i), v = g.b[i];
    t = `${'ABCDEFGHJKLMNOPQRST'[x]}${y + 1}: ${v ? (v === GO.BLACK ? 'black stone' : 'white stone') : 'empty'}`;
  } else {
    const p = S.pos.b[i], d = p && S.G.defs[p.t];
    t = `${sqName(i)}: ${p && S.vis.has(i) ? `${colorName(p.c)} ${(d && d.n) || p.t}`.toLowerCase() : 'empty'}`;
    if (S.sel === i) t += ', picked';
    if (targetsNow().some(m => m.t === i)) t += ', you can move here';
  }
  el.textContent = t;
}
function boardKey(e) {
  const k = e.key, dirs = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const cs = kbdCells(); if (!cs) return;
  if (dirs[k]) {
    e.preventDefault(); S.kfoc = true;
    if (S.kc == null || !cs[S.kc]) S.kc = kbdStart(cs);
    else {
      const a = cs[S.kc], [dx, dy] = dirs[k]; let best = null, bd = 1e9;
      cs.forEach((c, j) => { if (!c || j === S.kc) return; const vx = c.cx - a.cx, vy = c.cy - a.cy, al = vx * dx + vy * dy; if (al < 0.3) return; const d = al + 2 * Math.abs(vx * dy - vy * dx); if (d < bd) { bd = d; best = j; } });
      if (best != null) S.kc = best;
    }
    kbdDraw(); kbdSay(); return;
  }
  if ((k === 'Enter' || k === ' ') && S.kc != null && cs[S.kc]) {
    e.preventDefault(); S.kfoc = true;
    if (S.view === 'go') goHuman(S.kc); else clickSq(S.kc);
    kbdDraw(); kbdSay(); return;
  }
  if (k === 'Escape' && S.view === 'game' && (S.sel != null || S.arm)) { S.sel = null; S.arm = null; render(); }
}

/* ---------- Kung-Fu chess (real time) ---------- */
function withTurn(p, c) { const n = VX.clone(p); n.turn = c; n.sub = 0; n.removed = null; return n; }
function kfLegal(c) { const now = Date.now(); return VX.legalMoves(S.G, withTurn(S.pos, c)).filter(m => !(S.kf.cool[m.f] > now)); }
function kfStart() {
  S.kf = {cool: {}, next: Date.now() + 2500, busy: false, timer: null};
  S.kfLegal = []; S.legal = [];
  render();
  S.kf.timer = setInterval(kfTick, 160);
}
function kfApply(m, c) {
  if (S.over || !S.kf) return;
  const legal = kfLegal(c), k = mkey(m), mm = legal.find(x => mkey(x) === k);
  if (!mm) { S.sel = null; render(); return; }
  const np = VX.makeMove(S.G, withTurn(S.pos, c), mm);
  S.hist.push({pos: S.pos, m: mm, label: moveLabel(S.pos, mm), c});
  const now = Date.now(); delete S.kf.cool[mm.f]; S.kf.cool[mm.t] = now + 2000;
  if (mm.castle) S.kf.cool[mm.castle.rt] = now + 2000;
  S.pos = np; S.sel = null; S.kfLegal = [];
  const r = VX.result(S.G, np, [1]);
  if (r) finish(r); else render();
  emitMove({kind: mm.cap ? 'capture' : 'move', mine: S.opp === 'friend' || c !== 1});
}
function kfTick() {
  if (!S.kf || S.over) return;
  const now = Date.now();
  if (S.sel != null && S.kfLegal) S.kfLegal = kfLegal(S.kfColor);
  render();
  if (S.opp !== 'cpu' || S.kf.busy || now < S.kf.next) return;
  const ms = kfLegal(1); if (!ms.length) { S.kf.next = now + 400; return; }
  S.kf.busy = true; const tok = S.token;
  const exclude = Object.keys(S.kf.cool).filter(k => S.kf.cool[k] > now).map(Number);
  ask({id: S.id, pos: sendPos(withTurn(S.pos, 1)), exclude, opts: {time: 160, noise: LEVELS[S.level].noise}}, d => {
    if (tok !== S.token || !S.kf) return;
    S.kf.busy = false; S.kf.next = Date.now() + LEVELS[S.level].kf * (0.7 + Math.random() * 0.6);
    let m = d && d.r && d.r.move; if (!m) return;
    const legal = kfLegal(1), mm = legal.find(x => mkey(x) === mkey(m)) || legal.find(x => x.cap && x.cap.t === 'K');
    if (mm) kfApply(mm.promo || !legal.some(x => x.f === mm.f && x.t === mm.t && x.promo) ? mm : legal.find(x => x.f === mm.f && x.t === mm.t && x.promo === 'Q') || mm, 1);
  });
}

/* ---------- Bughouse: a second board played by computers ---------- */
function bugStart() {
  S.bug = {pos: VX.newPos(S.G, {}), geom: buildGeom(S.G, true), busy: false, next: Date.now() + 1800, timer: null, pendingA: null};
  S.bug.timer = setInterval(bugTick, 300);
}
function bugTransfer(board, c, q) {
  /* a capture by colour c on one board feeds c's partner (the other colour) on the other board */
  const t = q.pr ? 'P' : q.t;
  if (board === 0) { const p = VX.clone(S.bug.pos); p.pk[1 - c] = Object.assign({}, p.pk[1 - c]); p.pk[1 - c][t] = (p.pk[1 - c][t] || 0) + 1; p.removed = null; S.bug.pos = p; }
  else { (S.bug.pendingA || (S.bug.pendingA = [])).push([1 - c, t]); if (!S.busy) bugMergeA(); }
}
function bugMergeA() {
  const list = S.bug.pendingA; if (!list) return; S.bug.pendingA = null;
  const p = VX.clone(S.pos); p.removed = null;
  for (const [c, t] of list) { p.pk[c] = Object.assign({}, p.pk[c]); p.pk[c][t] = (p.pk[c][t] || 0) + 1; }
  S.pos = p;
  if (!S.over) { S.legal = VX.legalMoves(S.G, S.pos); render(); }
}
function bugTick() {
  const B = S.bug; if (!B || S.over || B.busy || Date.now() < B.next) return;
  const legal = VX.legalMoves(S.G, B.pos), r = VX.result(S.G, B.pos, legal);
  if (r) { finish({winner: r.winner < 0 ? -1 : r.winner === 1 ? 0 : 1, reason: 'Board 2: ' + r.reason.toLowerCase()}); return; }
  B.busy = true; const tok = S.token;
  ask({id: S.id, pos: sendPos(B.pos), opts: {time: 300, noise: 20}}, d => {
    if (tok !== S.token || !S.bug) return;
    B.busy = false; B.next = Date.now() + 1400 + Math.random() * 1800;
    const lg = VX.legalMoves(S.G, B.pos);
    let m = d && d.r && d.r.move ? lg.find(x => mkey(x) === mkey(d.r.move)) : null;
    if (!m) m = lg[Math.floor(Math.random() * lg.length)];
    if (!m) return;
    const c = B.pos.turn;
    B.pos = m._np || VX.makeMove(S.G, B.pos, m);
    if (m.cap) bugTransfer(1, c, m.cap);
    const r2 = VX.result(S.G, B.pos);
    if (r2) { finish({winner: r2.winner < 0 ? -1 : r2.winner === 1 ? 0 : 1, reason: 'Board 2: ' + r2.reason.toLowerCase()}); return; }
    render();
  });
}

/* ---------- Go ---------- */
function goNew() {
  leaveGame();
  const n = S.gsize;
  S.V = {name: 'Go', id: 'go', blurb: 'Take turns placing stones on the points. Surround empty points to make territory and surround enemy stones to capture them.',
    rules: ['Black plays first. Stones never move once placed.', 'A stone or group with no empty points next to it (no liberties) is captured and removed.', 'You may not play a move that repeats the previous position (ko) or leaves your own group with no liberties, unless it captures.', 'Pass when there is nothing useful left to do. After two passes in a row the game ends.', 'Score = your stones on the board plus the empty points you surround (area scoring). White gets 7.5 points of komi for moving second. Dead stones are worked out automatically.']};
  S.G = null; S.view = 'go'; $i('vx-choice').hidden = true;
  S.go = {g: GO.create(n, 7.5), hist: [], over: null, final: null, busy: false};
  if (S.side > 1) S.side = 0;
  syncControls(); goPanel();
  goNext();
}
function goPanel() {
  $i('vx-eyebrow').textContent = 'Other games';
  $i('vx-title').textContent = 'Go';
  $i('vx-tags').innerHTML = `<i>${S.gsize}×${S.gsize}</i><i>komi 7.5</i>`;
  $i('vx-blurb').textContent = S.V.blurb;
  $i('vx-rules').innerHTML = S.V.rules.map(r => `<li>${escH(r)}</li>`).join('');
  $i('vx-house').hidden = true;
  $i('vx-pk0').innerHTML = ''; $i('vx-pk1').innerHTML = ''; $i('vx-selact').innerHTML = ''; $i('vx-b2wrap').hidden = true; $i('vx-review').hidden = true; $i('vx-peek').hidden = true;
}
const goHumanColor = () => S.side === 0 ? GO.BLACK : GO.WHITE;
function goIsHuman() { return S.opp === 'friend' || S.go.g.toPlay === goHumanColor(); }
function goNext() {
  const Z = S.go, g = Z.g;
  if (g.passes >= 2 && !Z.over) { goScore(); return; }
  goRender();
  if (Z.over || goIsHuman()) return;
  Z.busy = true; goRender();
  const tok = S.token, lv = LEVELS[S.level], t0 = Date.now();
  const time = lv.go * (g.n === 19 ? 1.6 : g.n === 13 ? 1.3 : 1);
  ask({go: true, g: GO.copy(g), opts: {time, noise: lv.gnoise}}, d => {
    if (tok !== S.token) return;
    const r = d && d.r; let mv = r ? r.move : -1;
    setTimeout(() => {
      if (tok !== S.token) return;
      Z.busy = false;
      if (mv === -2) { Z.over = {text: `${g.toPlay === GO.BLACK ? 'Black' : 'White'} resigns. ${g.toPlay === GO.BLACK ? 'White' : 'Black'} wins.`, winner: 3 - g.toPlay}; goEnd(); return; }
      if (mv >= 0 && !GO.isLegal(g, mv)) mv = -1;
      const caps = g.caps[1] + g.caps[2];
      Z.hist.push(GO.copy(g)); GO.play(g, mv);
      if (mv < 0) toast_(`${3 - g.toPlay === GO.BLACK ? 'Black' : 'White'} passes.`);
      goNext();
      if (mv >= 0) emitMove({kind: g.caps[1] + g.caps[2] > caps ? 'capture' : 'move', over: false, mine: false});
    }, Math.max(0, 300 - (Date.now() - t0)));
  });
}
function goHuman(p) {
  const Z = S.go; if (!Z || Z.over || Z.busy || !goIsHuman()) return;
  if (p >= 0 && !GO.isLegal(Z.g, p)) { toast_(Z.g.b[p] ? 'That point is taken.' : p === Z.g.ko ? 'Ko: you must play elsewhere first.' : 'That move would leave your stones with no liberties.'); return; }
  const caps = Z.g.caps[1] + Z.g.caps[2];
  Z.hist.push(GO.copy(Z.g)); GO.play(Z.g, p);
  goNext();
  if (p >= 0) emitMove({kind: Z.g.caps[1] + Z.g.caps[2] > caps ? 'capture' : 'move', over: false, mine: true});
}
function goUndo() {
  const Z = S.go; if (!Z || !Z.hist.length) return;
  S.token++; Z.busy = false; Z.over = null; Z.final = null;
  let g = Z.hist.pop();
  if (S.opp === 'cpu') while (Z.hist.length && g.toPlay !== goHumanColor()) g = Z.hist.pop();
  Z.g = g; goNext();
}
function goResign() {
  const Z = S.go; if (!Z || Z.over || !Z.g.moves.length) return;
  const loser = S.opp === 'cpu' ? goHumanColor() : Z.g.toPlay;
  Z.over = {text: `${loser === GO.BLACK ? 'Black' : 'White'} resigns. ${loser === GO.BLACK ? 'White' : 'Black'} wins.`, winner: 3 - loser}; goEnd();
}
function goScore() {
  const Z = S.go, tok = S.token; Z.busy = true; goRender();
  ask({goScore: true, g: GO.copy(Z.g)}, d => {
    if (tok !== S.token) return;
    Z.busy = false;
    const r = d && d.r || {score: GO.area(Z.g).score, dead: [], own: []};
    const s = r.score, w = s > 0 ? GO.BLACK : GO.WHITE;
    Z.final = r; Z.over = {text: `${w === GO.BLACK ? 'Black' : 'White'} wins by ${Math.abs(s)} points (area scoring, komi 7.5).`, winner: w};
    goEnd();
  });
}
function goEnd() {
  const Z = S.go; goRender();
  try { window.LX && LX.emit('vx:end', {id: 'go', name: 'Go', opp: S.opp, level: S.level, winner: Z.over.winner, reason: Z.over.text,
    result: S.opp === 'cpu' ? (Z.over.winner === goHumanColor() ? 'win' : 'loss') : null}); } catch (e) {}
  if (S.opp === 'cpu' && Z.over.winner === goHumanColor()) { try { addXP(30, 'Won at Go'); } catch (e) {} toast_('You win at Go!', true); }
}
function goRender() {
  const Z = S.go; if (!Z) return;
  const g = Z.g, n = g.n, pad = 0.9, sz = n - 1 + 2 * pad;
  let s = `<rect x="0" y="0" width="${sz}" height="${sz}" rx=".2" fill="#DCB35C"/>`;
  const P = v => (pad + v).toFixed(3), flip = false;
  for (let k = 0; k < n; k++) s += `<line x1="${P(0)}" y1="${P(k)}" x2="${P(n - 1)}" y2="${P(k)}" stroke="#3B2A10" stroke-width=".04"/><line x1="${P(k)}" y1="${P(0)}" x2="${P(k)}" y2="${P(n - 1)}" stroke="#3B2A10" stroke-width=".04"/>`;
  const stars = n === 19 ? [3, 9, 15] : n === 13 ? [3, 6, 9] : [2, 4, 6];
  for (const a of stars) for (const b of stars) if (n !== 9 || (a === 4) === (b === 4)) s += `<circle cx="${P(a)}" cy="${P(b)}" r=".11" fill="#3B2A10"/>`;
  const L = 'ABCDEFGHJKLMNOPQRST';
  for (let k = 0; k < n; k++) { s += `<text x="${P(k)}" y="${(sz - 0.25).toFixed(2)}" text-anchor="middle" class="vxgo-co">${L[k]}</text><text x=".3" y="${P(n - 1 - k)}" dominant-baseline="middle" text-anchor="middle" class="vxgo-co">${k + 1}</text>`; }
  const dead = new Set(Z.final ? Z.final.dead : []), own = Z.final ? Z.final.own : null;
  let hits = '', stones = '';
  const last = g.moves.length ? g.moves[g.moves.length - 1] : -1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const p = GO.pt(g, x, y), cx = P(x), cy = P(n - 1 - y), v = g.b[p];
    hits += `<rect data-i="${p}" x="${(pad + x - 0.5).toFixed(3)}" y="${(pad + n - 1 - y - 0.5).toFixed(3)}" width="1" height="1" fill="rgba(0,0,0,0)"/>`;
    if (v) {
      const blk = v === GO.BLACK;
      stones += `<circle cx="${cx}" cy="${cy}" r=".46" fill="${blk ? 'url(#vxgB)' : 'url(#vxgW)'}" stroke="${blk ? '#000' : '#8D8676'}" stroke-width=".03" opacity="${dead.has(p) ? 0.45 : 1}"/>`;
      if (dead.has(p)) stones += `<path d="M${+cx - .18} ${+cy - .18}L${+cx + .18} ${+cy + .18}M${+cx + .18} ${+cy - .18}L${+cx - .18} ${+cy + .18}" stroke="#E5484D" stroke-width=".07"/>`;
      if (p === last) stones += `<circle cx="${cx}" cy="${cy}" r=".16" fill="none" stroke="${blk ? '#fff' : '#000'}" stroke-width=".06"/>`;
    }
    if (own && (!v || dead.has(p)) && own[p]) stones += `<rect x="${+cx - .14}" y="${+cy - .14}" width=".28" height=".28" fill="${own[p] === GO.BLACK ? '#111' : '#F4F1EA'}" opacity=".85"/>`;
  }
  if (S.kfoc && S.kc != null && S.kc >= 0) { try { const [x, y] = GO.xy(g, S.kc); stones += `<rect class="vxkey" x="${(pad + x - 0.45).toFixed(3)}" y="${(pad + n - 1 - y - 0.45).toFixed(3)}" width=".9" height=".9" rx=".12"/>`; } catch (e) {} }
  const defs = `<defs><radialGradient id="vxgB" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#5A5F66"/><stop offset="1" stop-color="#0A0B0D"/></radialGradient><radialGradient id="vxgW" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#CFC8B8"/></radialGradient></defs>`;
  $i('vx-board').innerHTML = `<svg class="vxsvg" viewBox="0 0 ${sz} ${sz}" role="grid" aria-label="Go board">${defs}${s}<g>${hits}</g><g class="vxnp">${stones}</g></svg>`;
  $i('vx-board').setAttribute('aria-label', 'Go board. Arrow keys move around the board; Enter or Space places a stone.');
  const st = $i('vx-status'); st.classList.toggle('think', !!Z.busy);
  const tp = g.toPlay === GO.BLACK ? 'Black' : 'White';
  st.textContent = Z.over ? Z.over.text : Z.busy ? (g.passes >= 2 ? 'Counting the score…' : `${tp} is thinking…`) : goIsHuman() ? (S.opp === 'cpu' ? `Your move (${tp}).` : `${tp} to play.`) + (g.passes === 1 ? ' Your opponent passed: pass too to end the game.' : '') : `${tp} to play.`;
  $i('vx-info').hidden = false;
  $i('vx-info').innerHTML = `<div>Captured stones: Black ${g.caps[GO.BLACK]}, White ${g.caps[GO.WHITE]}</div>`;
  $i('vx-pass').hidden = !!(Z.over || Z.busy || !goIsHuman());
  $i('vx-moves').innerHTML = g.moves.length ? g.moves.map((p, k) => { const [x, y] = p >= 0 ? GO.xy(g, p) : [0, 0]; return `<span class="vxmv"><i style="background:${k % 2 ? '#F4F1EA' : '#111'}"></i>${k + 1}. ${p >= 0 ? L[x] + (y + 1) : 'pass'}</span>`; }).join('') : '<span class="sub">Moves appear here.</span>';
  const mv = $i('vx-moves'); mv.scrollTop = mv.scrollHeight;
  $i('vx-undo').disabled = !Z.hist.length;
}

/* ---------- entry points used by the page ---------- */
window.VXUI = {
  enter(sub) {
    init();
    if (sub && sub !== S.id && (VX.VARIANTS[sub] || sub === 'go') && !(VX.VARIANTS[sub] && VX.VARIANTS[sub].external)) { open(sub); return; }
    show();
    if (S.view === 'game' && S.pos) { panelStatic(); render(); if (!S.over && !S.busy && !S.kf && !S.net && !isHuman(S.pos.turn)) aiTurn(); if (S.V.ui && S.V.ui.realtime && !S.over) { if (!S.kf) kfStart(); else if (!S.kf.timer) { S.kf.next = Date.now() + 1500; S.kf.timer = setInterval(kfTick, 160); } }
      if (S.V.ui && S.V.ui.bughouse && !S.over) { if (!S.bug) bugStart(); else if (!S.bug.timer) { S.bug.next = Date.now() + 1200; S.bug.timer = setInterval(bugTick, 300); } render(); } }
    else if (S.view === 'go' && S.go) { goPanel(); syncControls(); goNext(); }
  },
  leave() {
    /* pause timers and pending computer moves; the game itself is kept */
    S.token++; S.busy = false; dragStop();
    if (S.aiTimer) { clearTimeout(S.aiTimer); S.aiTimer = null; }
    if (S.kf && S.kf.timer) { clearInterval(S.kf.timer); S.kf.timer = null; S.kf.busy = false; }
    if (S.bug && S.bug.timer) { clearInterval(S.bug.timer); S.bug.timer = null; S.bug.busy = false; }
    if (S.go) S.go.busy = false;
  },
  open, _S: S, _play: m => playHuman(m), _click: i => clickSq(i), _tok: tok,
  /* online play (ft/online.js): a frozen board while it looks for an opponent, then a seeded game whose moves travel as tokens */
  netWait(id, net) {
    init(); leaveGame(); $i('vx-choice').hidden = true; S.choice = null;
    S.id = id; S.V = VX.VARIANTS[id]; S.G = gameOf(id); S.view = 'game'; S.kc = null; show();
    S.net = Object.assign({}, net, {wait: true}); S.rng = null; S.opp = 'online'; S.side = 0; S.flip = false;
    S.pos = VX.newPos(S.G, {}); S.hist = []; S.over = null; S.sel = null; S.arm = null; S.legal = []; S.note = '';
    syncControls(); panelStatic(); render();
  },
  netStart(id, o) {
    init(); leaveGame(); $i('vx-choice').hidden = true; S.choice = null;
    S.id = id; S.V = VX.VARIANTS[id]; S.G = gameOf(id); S.view = 'game'; S.kc = null; show();
    let a = (o.seed >>> 0) || 1;
    S.rng = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const real = o.net; let end = null;
    S.net = {moved() {}, turn() {}, over(r) { end = r; }, leave() {}, resign() {}, name: real.name}; S.quiet = true;
    S.opp = 'online'; S.side = o.side === 1 ? 1 : 0; S.note = '';
    S.pos = VX.newPos(S.G, {rng: S.rng}); S.hist = []; S.over = null; S.sel = null; S.arm = null;
    S.flip = S.side === 1 && S.G.np === 2 && !(S.V.ui && S.V.ui.polar);
    syncControls(); panelStatic();
    let n = 0;
    try {
      startTurn();
      for (const t of o.moves || []) { if (S.over) break; const m = S.legal.find(x => tok(x) === t); if (!m) break; applyMove(m); n++; }
    } finally { S.net = real; S.quiet = false; }
    syncControls(); render();
    if (!S.over && !isHuman(S.pos.turn)) real.turn(S.pos.turn);
    return {n, over: end};
  },
  netMove(t) {
    if (!S.net || S.net.wait || S.over || !S.pos || isHuman(S.pos.turn)) return false;
    const m = S.legal.find(x => tok(x) === t); if (!m) return false;
    applyMove(m); return true;
  },
  netEnd(r) { if (!S.net || S.net.wait) return; S.over = r; S.legal = []; S.busy = false; S.sel = null; S.arm = null; render(); },
  netDetach(next) {
    if (!S.net) return;
    S.net = null; S.rng = null; if (S.opp === 'online') S.opp = 'cpu';
    if (next === 'cpu' || next === 'friend') { S.opp = next; savePref(); if (S.view === 'game') newGame(); }
    else if (next === 'back') { leaveGame(); S.view = 'hub'; show(); try { location.hash = 'vx'; } catch (e) {} }
    else if (next === 'new' && S.view === 'game') newGame();
    else if (S.view === 'game') { syncControls(); render(); }
  },
  netState() { return S.view === 'game' && S.pos ? {id: S.id, turn: S.pos.turn, over: S.over, n: S.hist.length, side: S.side, net: !!S.net, pos: S.pos, legal: S.legal} : null; },
  netRender() { if (S.view === 'game' && S.pos) render(); },
  /* tests: start the open variant from a set position (start string as in the definitions, side to move, pieces in hand) */
  _setup(start, turn, pk) {
    if (S.view !== 'game') return;
    leaveGame(); $i('vx-choice').hidden = true; S.choice = null;
    const p = VX.newPos(S.G, {}); if (start) p.b = VX.parseStart(S.G, start); p.turn = turn || 0; if (pk) p.pk = pk;
    S.pos = p; S.hist = []; S.over = null; S.sel = null; S.arm = null; S.note = '';
    startTurn();
  }
};
})();
