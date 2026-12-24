/* ================= clock: time controls and player bars ================= */
/* CLK.Clock is a generic two-sided chess clock (times in ms, performance.now() deltas, no drift).
   The rest wires it into Play / Chess960 vs Stockfish: the picker, the player bars, flag fall and the engine's budget.
   tc objects are {base, inc} in SECONDS (3+2 is {base:180, inc:2}); a Clock takes ms. */
(() => {
const now = () => performance.now();
class Clock {
  constructor({base = 0, inc = 0, onFlag = null, onTick = null} = {}){
    this.base = base; this.inc = inc; this.onFlag = onFlag; this.onTick = onTick;
    this.ms = {w:base, b:base}; this.side = null; this.flagged = null; this.done = false;
    this._run = false; this._t0 = 0; this._raf = 0; this._to = 0;
  }
  get running(){ return this._run; }
  remaining(side){ return Math.max(0, this.ms[side] - (this._run && side === this.side ? now() - this._t0 : 0)); }
  /* starts (or restarts) `side`'s clock, no increment */
  start(side){ if (this.done) return; this._settle(); this.side = side; this._go(); }
  /* `side` finished a move: charge its time, add the increment, run the other clock. The first press before
     any start just starts the other clock. Returns false if `side` had already run out (it flags instead). */
  press(side){
    if (this.done) return false;
    if (this.side && side !== this.side) return true;
    this._settle();
    if (this.side) { if (this.ms[side] <= 0) { this._flag(side); return false; } this.ms[side] += this.inc; }
    this.side = side === 'w' ? 'b' : 'w'; this._go(); return true;
  }
  /* hold(): both clocks stand still (an anime scene) and starts or pauses are only remembered; release() carries on */
  hold(){ if (this.held) return; this._want = this._run; this.pause(); this.held = true; }
  release(){ if (!this.held) return; this.held = false; if (this._want) this.resume(); this._want = false; }
  pause(){ if (this.held) this._want = false; if (!this._run) return; this._settle(); this._run = false; this._disarm(); this._tick(); }
  resume(){ if (this._run || this.done || !this.side) return; if (this.held) { this._want = true; return; } this._go(); }
  stop(){ this.pause(); this.done = true; }
  set(side, ms){ this._settle(); this.ms[side] = Math.max(0, ms); if (this._run) this._go(); else this._tick(); }
  state(){ return {base:this.base, inc:this.inc, w:Math.round(this.remaining('w')), b:Math.round(this.remaining('b')), side:this.side, running:this._run || !!(this.held && this._want), flagged:this.flagged, done:this.done, at:Date.now()}; }
  /* restores a state() paused; with live=true a clock that was running keeps running, minus the wall time since `at` */
  load(s, live){
    this._disarm(); this._run = false;
    if (s.base != null) this.base = +s.base; if (s.inc != null) this.inc = +s.inc;
    this.ms = {w:+s.w || 0, b:+s.b || 0}; this.side = s.side || null; this.flagged = s.flagged || null; this.done = !!s.done || !!this.flagged;
    if (live && s.running && this.side && !this.done) { this.ms[this.side] -= Math.max(0, Date.now() - (s.at || Date.now())); this._go(); }
    else this._tick();
    return this;
  }
  _settle(){ if (this._run) { const t = now(); this.ms[this.side] -= t - this._t0; this._t0 = t; } }
  _go(){
    if (this.held) { this._want = true; this._tick(); return; }
    this._disarm(); this._t0 = now(); this._run = true;
    const loop = () => { this._raf = 0; if (!this._run) return; if (this.remaining(this.side) <= 0) return this._flag(this.side); this._tick(); this._raf = requestAnimationFrame(loop); };
    this._raf = requestAnimationFrame(loop);
    this._arm(); this._tick();
  }
  /* a timer as well as the frame loop, so a flag still falls when frames stop (hidden tab) */
  _arm(){ clearTimeout(this._to); this._to = setTimeout(() => { this._to = 0; if (!this._run) return; if (this.remaining(this.side) <= 0) this._flag(this.side); else this._arm(); }, this.remaining(this.side) + 15); }
  _disarm(){ if (this._raf) cancelAnimationFrame(this._raf); clearTimeout(this._to); this._raf = this._to = 0; }
  _flag(side){
    if (this.done) return;
    this._settle(); this.ms[side] = 0; this._run = false; this._disarm(); this.flagged = side; this.done = true;
    this._tick(); if (this.onFlag) this.onFlag(side);
  }
  _tick(){ if (this.onTick) try { this.onTick(this); } catch(e){ console.error('[clock]', e); } }
}
/* m:ss (h:mm:ss from an hour), and s.t under 10 s */
function fmt(ms){
  ms = Math.max(0, ms || 0);
  if (ms < 10000) return (Math.floor(ms / 100) / 10).toFixed(1);
  const s = Math.floor(ms / 1000), m = Math.floor(s / 60), p = n => String(n).padStart(2, '0');
  return m >= 60 ? `${Math.floor(m / 60)}:${p(m % 60)}:${p(s % 60)}` : `${m}:${p(s % 60)}`;
}
const PRESETS = [
  {g:'Bullet', list:[[1, 0], [2, 1]]},
  {g:'Blitz', list:[[3, 0], [3, 2], [5, 0]]},
  {g:'Rapid', list:[[10, 0], [15, 10], [30, 0]]}
];
const tcOf = (min, inc) => ({base:min * 60, inc});
const label = tc => tc ? `${+(tc.base / 60).toFixed(2)}+${tc.inc}` : 'No clock';
const group = tc => !tc ? '' : tc.base < 180 ? 'Bullet' : tc.base < 600 ? 'Blitz' : 'Rapid';
const nameOf = tc => tc ? `${group(tc)} ${label(tc)}` : 'No clock';
const low = baseMs => Math.max(10000, baseMs * 0.1);
const validTc = t => t && t.base > 0 && t.base <= 10800 && t.inc >= 0 && t.inc <= 180 ? {base:+t.base, inc:+t.inc} : null;
const CLK = window.CLK = {Clock, fmt, PRESETS, label, group, nameOf, low};

/* ---------- rules ---------- */
const other = c => c === 'w' ? 'b' : 'w';
/* FIDE 6.9: can `side` still mate by any series of legal moves? Used to turn a flag into a draw. */
function canMate(G, side){
  const own = {p:0, n:0, b:0, r:0, q:0}, opp = {p:0, n:0, b:0, r:0, q:0}, ownB = new Set(), oppB = new Set();
  for (let f = 0; f < 8; f++) for (let r = 1; r <= 8; r++) {
    const p = G.get(FILES[f] + r); if (!p || p.type === 'k') continue;
    const mine = p.color === side; (mine ? own : opp)[p.type]++;
    if (p.type === 'b') (mine ? ownB : oppB).add((f + r) % 2);
  }
  if (own.p || own.r || own.q) return true;
  if (!own.n && !own.b) return false;
  if (own.n && own.n + own.b >= 2) return true;
  if (own.b) return ownB.size > 1 || !!(opp.p || opp.n || [...oppB].some(c => !ownB.has(c)));
  return !!(opp.p || opp.n || opp.b || opp.r);
}
const START = {p:8, n:2, b:2, r:2, q:1};
/* pieces each colour has lost (promotions counted from the history) and the material balance, white minus black */
function material(G){
  const cnt = {w:{p:0, n:0, b:0, r:0, q:0}, b:{p:0, n:0, b:0, r:0, q:0}}, pro = {w:{n:0, b:0, r:0, q:0, all:0}, b:{n:0, b:0, r:0, q:0, all:0}};
  for (const f of FILES) for (let r = 1; r <= 8; r++) { const p = G.get(f + r); if (p && p.type !== 'k') cnt[p.color][p.type]++; }
  G.history({verbose:true}).forEach(m => { if (m.promotion) { pro[m.color][m.promotion]++; pro[m.color].all++; } });
  const lost = c => ({p:Math.max(0, 8 - pro[c].all - cnt[c].p), ...Object.fromEntries(['n', 'b', 'r', 'q'].map(t => [t, Math.max(0, START[t] + pro[c][t] - cnt[c][t])]))});
  const val = c => Object.keys(cnt[c]).reduce((s, t) => s + MAT[t] * cnt[c][t], 0);
  return {lost:{w:lost('w'), b:lost('b')}, diff:val('w') - val('b')};
}

/* ---------- play state: tcPref (picker), tc (this game), clk, flagged {side, draw}, clkWait (paused until the user resumes) ---------- */
const GAMES = [PS, PV];
const engSide = P => other(P.user);
const live = P => !!(P.clk && !P.clk.done && !P.flagged && !P.resigned && !P.G.game_over());
function budget(P){
  if (!P.tc || !P.clk || P.clk.done) return null;
  const rem = P.clk.remaining(engSide(P)), inc = P.tc.inc * 1000;
  return Math.round(Math.max(20, Math.min(Math.min(1500, Math.max(80, rem / 30 + inc * 0.8)), rem * 0.4)));
}
function pad(P){
  if (!P.tc || !P.clk) return null;
  if (P.tc.base < 180) return 0;
  const full = curBot(P) ? 900 : 450;
  return Math.round(Math.min(P.tc.base >= 600 ? full : full / 3, P.clk.remaining(engSide(P)) / 40));
}
GAMES.forEach(P => {
  Object.assign(P, {tc:null, tcPref:null, clk:null, flagged:null, clkWait:false, lowSaid:false, tickSec:null});
  /* PL.moveTime: the engine's think time (ms) for this move in a timed game, null when untimed. PL.movePad: minimum reply time. */
  Object.defineProperty(P, 'moveTime', {configurable:true, get(){ return this._mt != null ? this._mt : budget(this); }, set(v){ this._mt = v; }});
  Object.defineProperty(P, 'movePad', {configurable:true, get(){ return pad(this); }, set(){}});
});
function makeClock(P, s){
  if (P.clk) P.clk.stop();
  const c = new Clock({base:P.tc.base * 1000, inc:P.tc.inc * 1000, onFlag:side => flagFell(P, side), onTick:() => tick(P)});
  P.clk = s ? c.load(s) : c;
  P.lowSaid = P.clk.remaining(P.user) < low(c.base); P.tickSec = null;
  return P.clk;
}
function saveClock(P){
  if (P === PL) return savePlay();
  const s = store.get(P.key, null); if (s) { s.clock = P.clk ? P.clk.state() : null; s.flagged = P.flagged || null; store.set(P.key, s); }
}
let inMove = false;
function flagFell(P, side){
  P.flagged = {side, draw:!canMate(P.G, other(side))};
  P.clkWait = false;
  if (P !== PL) return saveClock(P);
  P.token++; P.thinking = false; P.pre = null;
  const pr = $('promo'); if (pr && !pr.hidden) pr.click();
  if (inMove) return;
  savePlay(); checkOver(); renderPlay();
}
function resumeClock(P){
  if (!P.clkWait) return;
  P.clkWait = false;
  if (live(P)) P.clk.resume();
  renderBars();
}
/* The engine's clock starts once the engine is free: a Review or Analysis search still queued on ENGINE.chain
   would otherwise eat its time. With an idle engine this is one microtask later. */
function engineClock(P){
  const c = P.clk, h = P.clkHold = (P.clkHold || 0) + 1;
  if (c.running) c.pause();
  ENGINE.chain.then(() => { if (h === P.clkHold && P === PL && isPlayMode() && P.clk === c && live(P) && c.side === engSide(P) && !c.running) c.resume(); });
}
function enter(P){
  const c = P.clk; if (!c) return;
  if (P.flagged && !P.over) { checkOver(); renderPlay(); }
  if (!live(P)) { if (!c.done) { c.stop(); saveClock(P); } return; }
  if (!c.side || c.running) return;
  if (c.side !== P.G.turn()) c.load(Object.assign(c.state(), {side:P.G.turn()}));
  if (P.G.turn() !== P.user) engineClock(P);
  else P.clkWait = true;
}

/* ---------- player bars ---------- */
const YOU_AV = c => `<svg class="bav" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22.5" style="fill:var(--blue-soft);stroke:var(--blue-line)" stroke-width="2.5"/><circle cx="24" cy="19" r="7" fill="${c === 'w' ? '#FFFFFF' : '#3C3C3C'}" style="stroke:var(--ink)" stroke-width="1.5"/><path d="M11 38.5c1.6-7 6.7-10.5 13-10.5s11.4 3.5 13 10.5" fill="${c === 'w' ? '#FFFFFF' : '#3C3C3C'}" style="stroke:var(--ink)" stroke-width="1.5"/></svg>`;
const PAUSE_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="3" width="3" height="10" rx="1" fill="currentColor"/><rect x="9.5" y="3" width="3" height="10" rx="1" fill="currentColor"/></svg>';
const bar = id => `<div class="pbar" id="${id}" hidden>
  <span class="pb-av"></span>
  <div class="pb-who"><div class="pb-n"></div><div class="pb-cap" role="img"></div></div>
  <button class="pb-pause" type="button" hidden aria-label="Clock paused. Resume the clock" title="Your clock resumes when you touch the board">${PAUSE_SVG}<span class="lg">Clock paused</span><span class="sm">Paused</span></button>
  <div class="pb-clk" role="timer" hidden><span class="sr"></span><span class="t"></span></div>
</div>`;
$('frame').insertAdjacentHTML('beforebegin', bar('pbar-top'));
$('frame').insertAdjacentHTML('afterend', bar('pbar-bot'));
const BARS = [$('pbar-top'), $('pbar-bot')];
let lastMat = {key:null, m:null};
function renderBars(){
  const P = PL, pm = isPlayMode();
  BARS.forEach(el => { el.hidden = !pm; });
  if (!pm) return;
  const G = P.G, key = G.fen() + G.history().length;
  if (lastMat.key !== key) lastMat = {key, m:material(G)};
  const M = lastMat.m, b = curBot(P), top = B.orient === 'w' ? 'b' : 'w';
  BARS.forEach((el, i) => {
    const side = i ? other(top) : top, me = side === P.user, foe = other(side);
    el.dataset.side = side; el.classList.toggle('me', me);
    el.querySelector('.pb-av').innerHTML = me ? (window.ACCT && ACCT.me && ACCT.me() ? ACCT.av(ACCT.me().av, 40, ACCT.me().name) : YOU_AV(side)) : b ? botAvatar(b) : SF_AV;
    const rating = me ? `Lv ${levelInfo(XP.total).lvl}` : b ? b.rating : P.elo;
    el.querySelector('.pb-n').innerHTML = `<i class="chip ${side}"></i><b>${me ? 'You' : esc(b ? b.name : 'Stockfish')}</b><span class="elo">${rating}</span>`;
    const lost = M.lost[foe], d = side === 'w' ? M.diff : -M.diff;
    const groups = ['p', 'n', 'b', 'r', 'q'].filter(t => lost[t]).map(t => `<span class="cg">${pieceSVG(foe, t).repeat(lost[t])}</span>`).join('');
    const names = ['q', 'r', 'b', 'n', 'p'].filter(t => lost[t]).map(t => `${lost[t]} ${NAMES[t]}${lost[t] > 1 ? 's' : ''}`).join(', ');
    const cap = el.querySelector('.pb-cap');
    cap.dataset.c = foe; cap.innerHTML = groups + (d > 0 ? `<span class="pb-d">+${d}</span>` : '');
    cap.setAttribute('aria-label', `${me ? 'You' : 'Opponent'} captured ${names || 'nothing'}${d > 0 ? `, up ${d}` : ''}`);
    const pz = el.querySelector('.pb-pause'); pz.hidden = !(me && P.clkWait && live(P)); el.classList.toggle('paused', !pz.hidden);
    const ck = el.querySelector('.pb-clk'); ck.hidden = !P.tc;
    ck.firstChild.textContent = `${me ? 'Your' : 'Opponent'} clock `;
  });
  paint(P);
}
function paint(P){
  const c = P.clk;
  BARS.forEach(el => {
    const ck = el.querySelector('.pb-clk'); if (!c || ck.hidden) return;
    const side = el.dataset.side, ms = c.remaining(side), t = fmt(ms), tx = ck.lastChild;
    if (tx.textContent !== t) tx.textContent = t;
    ck.classList.toggle('on', c.running && c.side === side);
    ck.classList.toggle('low', ms < low(c.base));
    ck.classList.toggle('out', c.flagged === side);
    ck.classList.toggle('wait', !!P.clkWait && c.side === side && !c.running);
  });
}
function tick(P){
  if (P !== PL || !isPlayMode()) return;
  paint(P);
  const c = P.clk; if (!c.running || c.side !== P.user) return;
  const ms = c.remaining(P.user);
  if (!P.lowSaid && ms < low(c.base)) { P.lowSaid = true; LX.emit('clock:low', {side:'user', ms}); }
  if (ms < 10000) { const s = Math.ceil(ms / 1000); if (s !== P.tickSec) { P.tickSec = s; if (s > 0) LX.emit('clock:tick', {side:'user', ms}); } }
  else P.tickSec = null;
}
BARS.forEach(el => el.querySelector('.pb-pause').addEventListener('click', () => resumeClock(PL)));
$('board').addEventListener('pointerdown', () => { if (isPlayMode() && PL.clkWait) resumeClock(PL); }, true);
$('mv').addEventListener('focus', () => { if (isPlayMode() && PL.clkWait) resumeClock(PL); });

/* ---------- picker ---------- */
const ICON = {
  Bullet:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 11.5 9.6 4.9a2.6 2.6 0 0 1 3.7 3.7L6.7 15.2 3 11.5Z" style="fill:var(--alt)"/><path d="m1.5 13 2 2" style="stroke:var(--alt)" stroke-width="1.6" stroke-linecap="round"/></svg>',
  Blitz:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 1 3 9.2h4.3L6.4 15 13 6.6H8.6L9.5 1Z" style="fill:var(--accent)"/></svg>',
  Rapid:'<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="9" r="5.6" fill="none" style="stroke:var(--good)" stroke-width="1.6"/><path d="M8 9V5.8M6.3 1.5h3.4M8 1.5v2" style="stroke:var(--good)" stroke-width="1.6" stroke-linecap="round"/></svg>'
};
const sameTc = (a, b) => (!a && !b) || (!!a && !!b && a.base === b.base && a.inc === b.inc);
const btn = (tc, g) => `<button type="button" class="tcb" data-tc="${tc ? tc.base + '+' + tc.inc : 'none'}" aria-pressed="false" aria-label="${tc ? `${g} ${tc.base / 60} minute${tc.base === 60 ? '' : 's'}${tc.inc ? ` plus ${tc.inc} second${tc.inc > 1 ? 's' : ''} per move` : ''}` : 'No clock'}">${label(tc)}</button>`;
const ctl = $('play-panel').querySelector('.ctl');
ctl.insertAdjacentHTML('beforeend', `<div class="tcpick" role="group" aria-labelledby="tc-lbl">
  <div class="tc-hd"><span class="lbl2" id="tc-lbl">Time control</span>${btn(null)}</div>
  <div class="tc-grid">${PRESETS.map(({g, list}) => `<span class="tc-g">${ICON[g]}${g}</span>${list.map(([m, i]) => btn(tcOf(m, i), g)).join('')}${'<span></span>'.repeat(3 - list.length)}`).join('')}</div>
  <p class="tc-note" id="tc-note"></p>
</div>`);
function renderPicker(){
  const P = PL;
  ctl.querySelectorAll('.tcb').forEach(x => { const [b, i] = x.dataset.tc.split('+').map(Number); x.setAttribute('aria-pressed', sameTc(P.tcPref, x.dataset.tc === 'none' ? null : {base:b, inc:i})); });
  $('tc-note').textContent = P.tc ? `This game: ${nameOf(P.tc)}. Each side's first move is untimed; take-backs are off.${sameTc(P.tc, P.tcPref) ? '' : ` Next game: ${nameOf(P.tcPref)}.`}`
    : P.tcPref ? `Next game: ${nameOf(P.tcPref)}. Press New game to start the clock.` : 'Untimed: think as long as you like.';
}
ctl.querySelector('.tcpick').addEventListener('click', e => {
  const x = e.target.closest('.tcb'); if (!x) return;
  const [b, i] = x.dataset.tc.split('+').map(Number);
  PL.tcPref = x.dataset.tc === 'none' ? null : {base:b, inc:i};
  savePlay(); renderPicker();
  playStatus(PL.tcPref ? `Time control: ${nameOf(PL.tcPref)}. Press New game to start with it.` : 'No clock. Press New game to start an untimed game.');
});

/* ---------- hooks ---------- */
LX.on('play:render', P => {
  renderBars(); renderPicker();
  const u = $('undo');
  if (P.tc) { u.disabled = true; u.title = 'Take-backs are off in timed games'; u.dataset.clk = '1'; }
  else if (u.dataset.clk) { u.title = ''; delete u.dataset.clk; }
});
LX.on('game:start', () => {
  const P = PL;
  P.tc = P.tcPref || null; P.flagged = null; P.clkWait = false; P._mt = null;
  if (P.clk) P.clk.stop();
  P.clk = P.tc ? makeClock(P) : null;
  savePlay(); renderPlay();
});
LX.on('play:move', ({m, by}) => {
  const P = PL, c = P.clk; if (!c) return;
  if (P.flagged) return;
  if (P.clkWait) { P.clkWait = false; c.resume(); }
  if (c.done || P.G.history().length < 2) return;
  inMove = true; try { c.press(m.color); } finally { inMove = false; }
  if (by === 'user' && live(P) && c.side === engSide(P)) engineClock(P);
});
LX.on('game:end', d => { if (d && d.mode && d.mode !== 'play' && d.mode !== 'var') return; const P = PL; if (P.clk && !P.clk.done) { P.clk.stop(); saveClock(P); } P.clkWait = false; renderBars(); });
LX.on('mode', ({mode:m, prev}) => {
  const pm = x => x === 'play' || x === 'var';
  if (pm(prev) && prev !== m) { const P = prev === 'var' ? PV : PS; P.clkWait = false; P.clkHold = (P.clkHold || 0) + 1; if (P.clk && P.clk.running) { P.clk.pause(); saveClock(P); } }
  if (pm(m) && prev !== m) enter(PL);
  renderBars(); if (pm(m)) renderPicker();
});
LX.boot(() => {
  GAMES.forEach(P => {
    const s = store.get(P.key, null) || {};
    P.tcPref = validTc(s.tcPref); P.tc = validTc(s.tc);
    P.flagged = s.flagged && (s.flagged.side === 'w' || s.flagged.side === 'b') ? {side:s.flagged.side, draw:!!s.flagged.draw} : null;
    P.clk = null;
    if (P.tc) makeClock(P, s.clock && typeof s.clock === 'object' ? s.clock : null);
  });
});
const flush = () => { try { if (isPlayMode() && PL.clk) savePlay(); } catch(e){} };
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

/* test and integration hooks: CLK.play.setTime('user'|'opp'|'w'|'b', ms) */
CLK.play = {
  canMate, material, budget,
  setTime(who, ms){ const P = PL, c = P.clk; if (!c) return false; c.set(who === 'user' ? P.user : who === 'opp' ? engSide(P) : who, ms); paint(P); return true; }
};

/* ---------- styles ---------- */
document.head.insertAdjacentHTML('beforeend', `<style id="ft-clock-css">
.pbar{display:flex;align-items:center;gap:10px;min-height:48px;min-width:0}
.pbar .pb-av{flex:none;width:40px;height:40px;display:grid;place-items:center}
.pbar .bav{width:40px;height:40px;flex:none}
.pb-who{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.pb-n{display:flex;align-items:center;gap:7px;font-size:18px;line-height:1.2;min-width:0}
.pb-n b{font-weight:600;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.pb-n .elo{font-size:15px;color:var(--muted);flex:none;white-space:nowrap}
.pb-n .chip{width:11px;height:11px}
.pb-cap{display:flex;align-items:center;gap:5px;height:20px;min-width:0;overflow:hidden;white-space:nowrap}
.pb-cap .cg{display:inline-flex;flex:none}
.pb-cap svg{width:20px;height:20px;flex:none;display:block}
.pb-cap .cg svg+svg{margin-left:-12px}
.pb-cap[data-c="b"] svg{filter:drop-shadow(0 0 .7px var(--ink))}
.pb-d{font-size:14px;font-weight:500;color:var(--muted);flex:none;margin-left:2px}
.pb-pause{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:2px 12px;border-radius:var(--rb,11px);border:1px solid var(--blue-line);border-bottom-width:1px;background:var(--blue-soft);color:var(--blue-tx);font-size:14px;font-weight:600;letter-spacing:0;text-transform:none;cursor:pointer;white-space:nowrap}
.pb-pause svg{width:14px;height:14px;flex:none}
.pb-pause .sm{display:none}
.pb-pause:hover{border-color:var(--blue)}
.pb-clk{flex:none;box-sizing:border-box;min-width:104px;height:46px;padding:0 12px;border-radius:8px;border:1px solid var(--line);border-bottom-width:1px;background:var(--surface2);color:var(--muted);font-size:26px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:0;display:flex;align-items:center;justify-content:flex-end;transition:background-color .15s,color .15s,border-color .15s}
.pb-clk.on{background:var(--blue);border-color:var(--blue-lip);color:var(--blue-ink)}
.pb-clk.wait{border-style:dashed;color:var(--ink)}
.pb-clk.low{color:var(--red-tx)}
.pb-clk.on.low{background:var(--red-btn);border-color:var(--red-btn-lip);color:#fff;animation:clkpulse 1s ease-in-out infinite}
.pb-clk.out{background:var(--red-soft);border-color:var(--red);color:var(--red-tx)}
@keyframes clkpulse{50%{box-shadow:0 0 0 5px rgba(255,75,75,.3)}}
.tcpick{display:flex;flex-direction:column;gap:8px;padding-top:4px}
.tc-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}
.tc-hd .tcb{padding:2px 14px}
.tc-grid{display:grid;grid-template-columns:auto repeat(3,minmax(0,1fr));gap:6px;align-items:center}
.tc-g{display:flex;align-items:center;gap:6px;padding-right:4px;font-size:13px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--muted)}
.tc-g svg{width:16px;height:16px;flex:none}
.tcb{min-height:42px;padding:2px 6px;border-radius:8px;border:1px solid var(--line);border-bottom-width:1px;background:var(--surface);color:var(--ink2);font-size:17px;font-weight:600;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;transition:border-color .15s,background-color .15s,color .15s,transform .1s}
.tcb:hover{background:var(--surface2)}
.tcb:active{transform:translateY(2px);border-bottom-width:1px}
.tcb[aria-pressed="true"]{background:var(--blue-soft);border-color:var(--blue-line);color:var(--blue-tx)}
.tc-note{margin:0;font-size:15px;color:var(--muted);line-height:1.35}
@media (max-width:900px){.tcb,.pb-pause{min-height:44px}}
@media (max-width:520px){
  .pbar{gap:8px;min-height:44px}
  .pbar .pb-av,.pbar .bav{width:34px;height:34px}
  .pb-n{font-size:16px;gap:5px}
  .pb-n .elo{font-size:13px}
  .pb-cap{height:18px}
  .pb-cap svg{width:18px;height:18px}
  .pb-cap .cg svg+svg{margin-left:-11px}
  .pb-clk{min-width:84px;height:42px;font-size:24px;padding:0 9px}
  .pb-pause{padding:2px 9px;font-size:14px;gap:4px}
  .pb-pause .lg,.pbar.paused .pb-n .elo{display:none}
  .pb-pause .sm{display:inline}
  .tc-g{font-size:12px;letter-spacing:0}
  .tc-g svg{display:none}
  .tcb{font-size:16px}
}
@media (max-width:360px){
  .pbar{gap:6px}
  .pb-clk{min-width:76px;font-size:22px;padding:0 8px}
  .pb-pause{padding:2px 7px;font-size:13px}
  .pb-pause svg{width:12px;height:12px}
}
@media (prefers-reduced-motion:reduce){.pb-clk,.tcb{transition:none}.pb-clk.on.low{animation:none}.tcb:active{transform:none;border-bottom-width:1px;margin-bottom:0}}
</style>`);
})();
