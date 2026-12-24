/* ================= online: play a friend =================
   Live games use the artifact runtime's `room` capability, and every bit of game state travels in presence
   (absolute state, so Viewers can play too): the lobby holds {lc} adverts for open games, and each game room
   'lc-<code>' holds one {lcg} per tab. The creator (host) seats the players by a per-tab pid and publishes the
   seat map; each player only ever appends moves of its own colour; everything received is validated (moves with
   chess.js) and shown as text only. Clock reports are the mover's remaining ms after the move (increment
   included). Without a room (GitHub Pages, signed out) the page is pass-and-play on this device.
   One-tap play: PLAY puts a seek {lq} in the lobby presence; every client pairs compatible seeks the same way (oldest
   first, ratings within 400 preferred), the two partners confirm by naming each other, then meet in a room named from
   both seek ids. When nobody answers, a human-like computer opponent (ft/human.js), always labelled BOT, plays instead.
   Chess960 uses the main board; the other variants play on the Variants board (vx/ui.js), moves sent as tokens. */
(() => {
const KEY = 'ch.online', TKEY = 'ch.online.tab', LKEY = 'ch.online.live', V = 1;
const MAXN = 24, MAXT = 140, MAXPLY = 700, GRACE = 3000, SEEK = 7000;
let AWAY = 60000;   /* a test hook (OL.tune) can shorten it */
const QCODE = /^(q|bot)-[a-z0-9]{6,16}$/, TOKRE = /^[A-Za-z0-9%._~!*'()-]{1,80}$/, VIDRE = /^[a-z0-9]{2,24}$/;
const QTC = [[1, 0], [3, 0], [3, 2], [5, 0], [10, 0], [15, 10]];
const TUNE = {bot:[8000, 15000], alone:4000, stale:9000, patience:7000, match:9000, speed:1};
const other = c => c === 'w' ? 'b' : 'w';
const CN = {w:'White', b:'Black'};
const HANDLE = /^[A-Za-z0-9_]{3,20}$/, AVK = /^[kqrbnpm][0-7]$/;
const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/, CODE = /^[a-z]{3,12}-\d{2,4}$/, PIDRE = /^[a-z0-9]{6,16}$/;
const WORDS = ('knight bishop rook queen king pawn castle gambit fork pin skewer tempo board clock opening endgame dragon najdorf '
  + 'london caro french slav dutch scotch vienna lucena philidor zugzwang outpost battery tactic blitz rapid bullet').split(' ');
const newPid = () => (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).replace(/[^a-z0-9]/g, '').slice(0, 12);
const turnAt = i => i % 2 ? 'b' : 'w';
const isPre = (a, b) => a.length <= b.length && a.every((x, i) => x === b[i]);
const snd = k => { try { if (window.SND && SND.play) SND.play(k); } catch(e){} };
const ses = {
  get(k, d){ try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch(e){ return d; } },
  set(k, v){ try { sessionStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
};
/* strings in presence must be free of control and invisible characters (emoji joiners stay) */
const clean = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f-\u009f­​‎‏‪-‮⁠-⁤⁦-⁩﻿]/g, '').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const validTc = t => t && typeof t === 'object' && +t.base > 0 && +t.base <= 10800 && +t.inc >= 0 && +t.inc <= 180 ? {base:+t.base, inc:+t.inc} : null;
const sameTc = (a, b) => (!a && !b) || (!!a && !!b && a.base === b.base && a.inc === b.inc);
const hasClk = () => !!(window.CLK && CLK.Clock);
const tcName = tc => tc ? (window.CLK ? CLK.nameOf(tc) : `${tc.base / 60}+${tc.inc}`) : 'No clock';
const tcLabel = tc => tc ? (window.CLK ? CLK.label(tc) : `${tc.base / 60}+${tc.inc}`) : 'No clock';
const canMate = (G, c) => { try { return CLK.play.canMate(G, c); } catch(e){ return true; } };
const winFor = c => c === 'w' ? '1-0' : '0-1';
const resOf = (r, c) => r === '1/2-1/2' ? 'draw' : r === winFor(c) ? 'win' : 'loss';
function parseCode(s){ const m = /([a-z]{3,12})[\s_-]*(\d{2,4})/i.exec(String(s || '')); return m ? (m[1] + '-' + m[2]).toLowerCase() : null; }
function endOf(G){
  if (G.in_checkmate()) return {r:winFor(other(G.turn())), why:'checkmate'};
  if (G.in_stalemate()) return {r:'1/2-1/2', why:'stalemate'};
  if (G.in_threefold_repetition()) return {r:'1/2-1/2', why:'repetition'};
  if (G.insufficient_material()) return {r:'1/2-1/2', why:'material'};
  if (G.in_draw()) return {r:'1/2-1/2', why:'fifty'};
  return null;
}
const lastOf = G => { const h = G.history({verbose:true}), l = h[h.length - 1]; return l ? {from:l.from, to:l.to} : null; };
function replay(list){ const G = new Chess(), ok = []; for (const u of list) { if (!UCI.test(u) || !G.move({from:u.slice(0, 2), to:u.slice(2, 4), promotion:u[4]})) break; ok.push(u); } return {G, moves:ok}; }
/* game kinds: 'std', '960' (G960 on the main board) and 'vx' (the Variants board holds the position; here only tokens) */
const isVx = x => !!x && x.kind === 'vx';
const vxOk = id => { try { if (typeof id !== 'string' || !VIDRE.test(id) || !window.VX || !Object.prototype.hasOwnProperty.call(VX.VARIANTS, id)) return false; const V = VX.VARIANTS[id], ui = V.ui || {}; return !V.external && (V.colors || 2) === 2 && !ui.realtime && !ui.bughouse; } catch(e){ return false; } };
const vxName = id => { try { return VX.VARIANTS[id].name; } catch(e){ return 'Variant'; } };
const modeName = (k, v) => k === 'vx' ? vxName(v) : k === '960' ? 'Chess960' : 'Standard';
const freshG = x => isVx(x) ? null : x.kind === '960' ? new G960(x.n960 || 0) : new Chess();
function replayK(x, list){
  if (isVx(x)) { const ok = []; for (const t of list) { if (typeof t !== 'string' || !TOKRE.test(t)) break; ok.push(t); } return {G:null, moves:ok}; }
  const G = freshG(x), ok = [];
  for (const u of list) { if (!UCI.test(u) || !G.move({from:u.slice(0, 2), to:u.slice(2, 4), promotion:u[4]})) break; ok.push(u); }
  return {G, moves:ok};
}
const moverAt = (x, i) => isVx(x) ? x.movers[i] || null : turnAt(i);
const turnsOf = x => isVx(x) ? x.turns : x.moves.length;
const hash32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const roundSeed = x => x.n > 1 ? hash32(x.seed + ':' + x.n) : x.seed;
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- state ---------- */
const PREF = {tc:{base:600, inc:0}, col:'w', flip:true, name:'', qtc:{base:300, inc:0}, qmode:'std', qvar:'crazyhouse'};
let room = null, user = null, cap = 'idle', capP = null, myId = null, myName = '', myAv = '';
let lobby = [], g = null, L = null, nr = null, offs = [], conn = true, connT = 0, discAt = 0, downAt = 0, backAt = 0, lostAt = 0, up = false, adv = undefined;
let joinMsg = '', pendingCode = null, pubQ = false, flipT = 0, bsig = '', armed = null;
const names = {}, avs = {}, asked = new Set(), leftCodes = new Set();
let Q = null, acct = null, navArm = null, lastQ = null;
const qSeen = {}, qBad = new Map();

function mkGame(o){
  return Object.assign({code:null, pid:null, host:false, n:0, role:null, seat:{w:null, b:null}, hostPid:null, hostPeer:null, peer:null,
    tc:null, moves:[], G:new Chess(), clk:null, rep:null, offer:null, oat:null, decl:null, result:null, chat:[], log:[], seen:{}, ended:{},
    names:{w:'', b:''}, t0:null, orient:'w', seq:0, joinedAt:0, gone:null, flagAt:null, oppSeen:false, confirmed:false, resync:false,
    seenOffer:null, lowSaid:false, tickSec:null, list:[], kind:'std', variant:null, seed:0, n960:null, bot:null, botC:null, q:false, expect:null, expectBy:null,
    movers:[], turns:0, started:false, why:null, vxWhy:null, vxEnd:null, vxNext:null, vxNeed:false, prevCp:null, hopeless:0, btok:0, bt:0, bdecl:null}, o);
}
function mkClock(x){
  if (x.clk) x.clk.stop();
  x.clk = x.tc && hasClk() ? new CLK.Clock({base:x.tc.base * 1000, inc:x.tc.inc * 1000, onFlag:side => flagged(x, side), onTick:() => tick(x)}) : null;
  x.lowSaid = false; x.tickSec = null;
}
const active = () => L || g;
const isPlayer = () => !!g && (g.role === 'w' || g.role === 'b');
const seatedBoth = () => !!g && !!g.seat.w && !!g.seat.b;
function viewOf(){
  if (L) return 'local';
  if ((!g && Q) || (g && g.q && !g.started && !g.result)) return 'search';
  if (!g || (cap === 'none' && !g.bot)) return 'lobby';
  if (isVx(g)) return 'vxgame';
  if (g.host && !g.seat[other(g.role)] && !g.result) return 'wait';
  return 'game';
}
const pname = () => (acct && acct.name) || clean(PREF.name, MAXN) || myName || '';
const oppC = () => isPlayer() ? other(g.role) : null;
const oppName = () => (g && g.names[oppC()]) || (g && g.q ? 'Your opponent' : 'Your friend');
const nameOf = c => L ? (c === L.user ? 'You' : 'Friend') : g.role === c ? 'You' : g.names[c] || (g.seat[c] ? 'Friend' : 'Waiting…');

/* ---------- room capability ---------- */
function caps(){
  if (capP) return capP;
  cap = 'wait'; render();
  const use = n => { try { return window.claude && window.claude.use ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null); } catch(e){ return Promise.resolve(null); } };
  return capP = (async () => {
    [room, user] = await Promise.all([use('room'), use('user')]);
    cap = room ? 'room' : 'none';
    if (user) try { const me = await user.me(); myId = me && me.id || null; myName = clean(me && me.name, MAXN); myAv = me && me.avatarUrl || ''; } catch(e){}
    await account();
    if (room) try { room.onPeers(ch => { lobby = ch.peers || []; seenLq(); renderGames(); advertise(); qTick(); }, () => {}); } catch(e){}
    if (g && room) { g.confirmed = false; g.resync = true; openRoom(); }
    if (pendingCode) { const c = pendingCode; pendingCode = null; if (room) joinCode(c); else { joinMsg = 'Live games work on the claude.ai version of Lucena Chess.'; } }
    render(); bind();
  })();
}
/* The live list drops people for a moment all the time: the platform refreshes connections, phones sleep, tabs reload, and when my
   own line blinks everyone else vanishes from it. So a missing opponent counts from the last time my side was up and awake, and
   nothing is said until HOLD has passed. */
let HOLD = 10000;
const goneFor = () => g && g.gone && nr && conn && !document.hidden ? Date.now() - Math.max(g.gone, backAt) : 0;
function goneTick(){
  if (!g || g.bot || !g.gone || g.goneSaid || !isPlayer() || goneFor() < (g.result ? Math.min(4000, HOLD) : HOLD)) return;
  g.goneSaid = true;
  if (g.oppSeen && !g.result) { toast(`${oppName()} disconnected.`); sysLog(`${oppName()} disconnected.`); }
  render(); renderVx();
}
async function openRoom(quiet){
  const me = g; if (!me || !room) return false;
  let r;
  try { r = await room.join('lc-' + me.code); }
  catch(e){ if (g === me && !quiet) roomFail(e); return false; }
  if (g !== me) { try { r.leave(); } catch(e){} return false; }
  closeRoom(); nr = r; backAt = me.joinedAt = Date.now(); lostAt = 0; if (me.resync) me.rejoinAt = me.joinedAt;
  offs = [r.onPeers(onPeers, e => lost(me, e)), r.onConnection(onConn, () => {})];
  if (!me.confirmed && me.host) setTimeout(() => { if (g === me && me.host && !me.confirmed) { me.confirmed = true; render(); } }, 1500);
  pub(); render();
  return true;
}
function closeRoom(){ conn = true; up = false; downAt = 0; clearTimeout(connT); offs.forEach(f => { try { f(); } catch(e){} }); offs = []; if (nr) try { nr.leave().catch(() => {}); } catch(e){} nr = null; }
function roomFail(e){
  const c = e && e.code;
  joinMsg = c === 'not_permitted' ? 'Online games are not available for you here.' : c === 'limit_reached' ? 'Too many rooms are open. Close other games and try again.' : 'Could not reach the game room. Try again in a moment.';
  if (g && !g.moves.length && !g.result && !g.n) quit(); else render();
}
function lost(me, e){
  if (g !== me) return;
  nr = null; offs = []; me.resync = true; lostAt = lostAt || Date.now(); conn = true; up = false; clearTimeout(connT);
  const c = e && e.code;
  if (c === 'not_permitted') { toast('Online games are not available for you here.'); return render(); }
  if (['revoked', 'not_granted', 'capability_disabled', 'capability_removed'].includes(c)) return render();
  const again = ms => setTimeout(async () => { if (g !== me || nr || !room) return; if (!(await openRoom(true)) && g === me && !nr) { renderStatus(); again(Math.min(ms * 1.5, 15000)); } }, ms);
  again(1000); setTimeout(() => { if (g === me && !nr) renderStatus(); }, 4100);
}
function onConn(c){
  const was = conn; conn = !!c; clearTimeout(connT);
  if (c) { up = true; downAt = 0; if (!was) backAt = Date.now(); }
  else { if (!downAt) downAt = Date.now(); if (up) discAt = downAt; connT = setTimeout(renderStatus, 4100); }
  renderStatus();
}

/* ---------- presence out ---------- */
function pub(){ if (pubQ) return; pubQ = true; queueMicrotask(() => { pubQ = false; doPub(); }); }
function doPub(drop){
  if (!nr || !g) return;
  const s = {v:V, pid:g.pid, role:g.role || 'spec', name:pname(), n:g.n, code:g.code, r:Math.round(myRating())};
  if (acct && acct.name) s.ac = {h:acct.name, av:acct.av};
  if (isPlayer() || g.host) Object.assign(s, {tc:g.tc, moves:g.moves.join(' '), clock:g.rep, offer:g.offer, oat:g.oat, decl:g.decl, result:g.result, chat:drop ? [] : g.chat, seq:++g.seq});
  if (g.host) Object.assign(s, {host:true, seat:g.seat});
  if (g.kind !== 'std') Object.assign(s, {kind:g.kind, variant:g.variant, seed:g.seed, n960:g.n960});
  try { nr.presence({lcg:s}).catch(e => { if (!drop && e && e.code === 'invalid_argument') doPub(true); }); } catch(e){}
}
function advertise(){
  if (!room) return;
  const want = g && g.host && !g.q && !g.bot && !g.result && !g.seat[other(g.role)] ? g.code : null;
  if (want === adv) return; adv = want;
  try { room.presence({lc:want ? {v:V, code:g.code, tc:g.tc, color:g.role, name:pname()} : null}).catch(() => {}); } catch(e){}
}

/* ---------- presence in ---------- */
function cleanSeat(x){
  const one = s => s && typeof s === 'object' && PIDRE.test(s.p) && typeof s.peer === 'string' && s.peer.length < 80 ? {p:s.p, peer:s.peer, by:typeof s.by === 'string' && s.by.length < 200 ? s.by : null} : null;
  return x && typeof x === 'object' ? {w:one(x.w), b:one(x.b)} : null;
}
function cleanRes(r){
  if (!r || typeof r !== 'object' || !['1-0', '0-1', '1/2-1/2', '*'].includes(r.r)) return null;
  if (!['checkmate', 'resign', 'time', 'abandon', 'agreement', 'stalemate', 'repetition', 'material', 'fifty', 'abort', 'variant'].includes(r.why)) return null;
  return {r:r.r, why:r.why, f:r.f === 'w' || r.f === 'b' ? r.f : null};
}
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi ? v : null;
function cleanLcg(x){
  if (!x || typeof x !== 'object' || x.v !== V || typeof x.pid !== 'string' || !PIDRE.test(x.pid)) return null;
  let moves = [], bad = false;
  const kind = x.kind === '960' || x.kind === 'vx' ? x.kind : 'std', re = kind === 'vx' ? TOKRE : UCI;
  if (typeof x.moves === 'string' && x.moves.length <= MAXPLY * (kind === 'vx' ? 24 : 6)) { moves = x.moves.split(' ').filter(Boolean); if (moves.length > MAXPLY || !moves.every(u => re.test(u))) { moves = []; bad = true; } }
  const ck = x.clock && typeof x.clock === 'object' && [x.clock.w, x.clock.b].every(v => Number.isFinite(v) && v >= 0 && v <= 4e7) && int(x.clock.at, 0, MAXPLY) != null
    ? {w:x.clock.w, b:x.clock.b, at:x.clock.at} : null;
  return {pid:x.pid, role:['w', 'b'].includes(x.role) ? x.role : 'spec', name:clean(x.name, MAXN), host:x.host === true, n:int(x.n, 0, 1e6) || 0,
    seat:x.host === true ? cleanSeat(x.seat) : null, tc:validTc(x.tc), moves, bad, clock:ck,
    offer:x.offer === 'draw' || x.offer === 'rematch' ? x.offer : null, oat:int(x.oat, 0, MAXPLY), decl:int(x.decl, 0, MAXPLY), result:cleanRes(x.result),
    chat:Array.isArray(x.chat) ? x.chat.slice(-5).filter(m => m && Number.isFinite(m.i) && m.i > 0 && typeof m.t === 'string').map(m => ({i:m.i, t:clean(m.t, MAXT)})).filter(m => m.t) : [],
    kind, variant:kind === 'vx' && vxOk(x.variant) ? x.variant : null, seed:int(x.seed, 0, 4294967295), n960:kind === '960' ? int(x.n960, 0, 959) : null,
    r:int(x.r, 100, 3500), ac:x.ac && typeof x.ac === 'object' && typeof x.ac.h === 'string' && HANDLE.test(x.ac.h) ? {h:x.ac.h, av:typeof x.ac.av === 'string' && AVK.test(x.ac.av) ? x.ac.av : null} : null};
}
const byPeer = (a, b) => a.peer < b.peer ? -1 : a.peer > b.peer ? 1 : 0;
function onPeers(ch){
  if (!g || !nr) return;
  g.here = new Set((ch.peers || []).map(p => p.peer));
  const me = (ch.peers || []).find(p => p.sameTab); if (me) g.peer = me.peer;
  const list = [];
  for (const p of ch.peers || []) { if (p.sameTab || p.kind === 'agent') continue; const s = cleanLcg(p.presence && p.presence.lcg); if (s) { list.push({peer:p.peer, by:p.by || null, s}); resolve(p.by); } }
  g.list = list;
  if (g.host) hostSync(list); else guestSync(list);
  if (g) seatInfo(list);
  if (g) playSync(list);
  if (g && isVx(g) && g.vxNeed && g.started && isPlayer()) { g.vxNeed = false; vxBegin(false); }
  persist(); render(); renderVx();
}
function resolve(by){
  if (!user || !by || asked.has(by)) return; asked.add(by);
  try { user.profiles([by]).then(r => { const p = r && r[by]; if (p) { names[by] = clean(p.name, 40); avs[by] = typeof p.avatarUrl === 'string' ? p.avatarUrl : ''; } if (g) { nameSync(g.list || []); render(); } }).catch(() => {}); } catch(e){}
}
const entryName = x => {
  const h = x.s.ac && x.s.ac.h;   /* a Lucena username, unless the player list says it belongs to another account */
  if (h && !(window.ACCT && ACCT.verify && ACCT.verify(x.by, h) === false)) return h;
  return (x.by && names[x.by]) || x.s.name || 'Friend';
};
/* the opponent's rating and account avatar, kept so they survive the opponent leaving */
function seatInfo(list){
  ['w', 'b'].forEach(c => { const s = g.seat[c]; if (!s || c === g.role) return; const x = list.find(y => y.peer === s.peer); if (!x) return;
    if (x.s.r) (g.rs = g.rs || {})[c] = x.s.r;
    if (x.s.ac) { (g.acs = g.acs || {})[c] = x.s.ac; g.names[c] = entryName(x); } });
}
function nameSync(list){
  ['w', 'b'].forEach(c => { const s = g.seat[c]; if (!s || c === g.role) return; const x = list.find(y => y.peer === s.peer); if (x) g.names[c] = entryName(x); });
}
const avOf = c => { if (!g || L) return ''; if (c === g.role) return myAv; const s = g.seat[c], x = s && (g.list || []).find(y => y.peer === s.peer); return x && x.by ? avs[x.by] || '' : ''; };

function hostSync(list){
  const early = Date.now() - g.joinedAt < 1500;
  /* another tab claims to host with my pid (a duplicated tab or a stale copy): the newcomer yields */
  if (list.some(x => x.s.host && x.s.pid === g.pid) && early) return demote('A copy of this game is open in another tab, so this tab watches.');
  /* someone else hosts under this fresh code: pick another one */
  if (!g.q && list.some(x => x.s.host && x.s.pid !== g.pid) && early && !g.moves.length && !seatedBoth()) { const old = g.code; quit(true); leftCodes.delete(old); create(); return; }
  let ch = false;
  const mc = g.role, oc = other(mc);
  if (g.peer && (!g.seat[mc] || g.seat[mc].peer !== g.peer || g.seat[mc].p !== g.pid)) { g.seat[mc] = {p:g.pid, peer:g.peer, by:myId}; ch = true; }
  if (!g.confirmed && !early) g.confirmed = true;
  const s = g.seat[oc], live = p => list.some(y => y.peer === p);
  if (!s) {
    if (!g.result) {
      const ok = x => !g.expect || (x.s.pid === g.expect && (!g.expectBy || !x.by || x.by === g.expectBy));
      const c = list.find(x => !x.s.host && x.s.pid !== g.pid && ok(x));
      if (c) { g.seat[oc] = {p:c.s.pid, peer:c.peer, by:c.by}; g.names[oc] = entryName(c); ch = true; g.t0 = Date.now(); g.oppSeen = true;
        toast(g.q ? `Matched with ${g.names[oc]}. You play ${CN[mc]}.` : `${g.names[oc]} joined. You play ${CN[mc]}.`); snd('start');
        if (g.q && !g.started) { g.started = true; qDone(); if (isVx(g)) vxBegin(true); } }
    }
  } else if (!live(s.peer)) {
    const c = list.filter(x => !x.s.host && x.s.pid === s.p).sort(byPeer)[0] || (s.by && list.find(x => !x.s.host && x.by === s.by && x.s.role !== 'spec'));
    if (c) { g.seat[oc] = {p:c.s.pid, peer:c.peer, by:c.by || s.by}; ch = true; }
  }
  if (ch) pub();
  advertise();
}
function guestSync(list){
  const same = x => x.s.kind === g.kind && (!isVx(g) || (x.s.variant === g.variant && x.s.seed === g.seed)) && (g.kind !== '960' || x.s.n960 === g.n960);
  const hosts = list.filter(x => x.s.host && x.s.seat && (!g.hostPid || x.s.pid === g.hostPid) && same(x)).sort(byPeer);
  const h = hosts.find(x => x.peer === g.hostPeer) || hosts[0];
  if (!h) return;
  g.hostPeer = h.peer; g.hostPid = h.s.pid;
  const hs = h.s, was = g.role;
  if (hs.n > g.n) newRound(hs.n, hs.tc);
  if (hs.n === g.n) g.tc = hs.tc;
  g.seat = hs.seat;
  const mine = ['w', 'b'].find(c => hs.seat[c] && hs.seat[c].peer === g.peer);
  if (mine) { g.role = mine; g.confirmed = true; }
  else {
    const held = ['w', 'b'].find(c => hs.seat[c] && hs.seat[c].p === g.pid);
    if (held && list.some(x => x.peer === hs.seat[held].peer)) return demote('A copy of this game is open in another tab, so this tab watches.');
    if (!held && g.peer && (hs.seat.w && hs.seat.b)) { g.role = 'spec'; g.confirmed = true; }
  }
  if (was !== g.role && g.role) {
    g.orient = g.role === 'b' ? 'b' : 'w';
    if (g.role === 'spec') { if (was !== 'spec') toast(`This game already has two players. You are watching.`); }
    else if (!was || was === 'spec') { const o = list.find(x => x.peer === (hs.seat[other(g.role)] || {}).peer); toast(g.q ? `Matched with ${o ? entryName(o) : 'an opponent'}. You play ${CN[g.role]}.` : `You play ${CN[g.role]} against ${o ? entryName(o) : 'your friend'}.`); snd('start'); g.oppSeen = true; }
    if (g.q && !g.started && g.role !== 'spec') { g.started = true; qDone(); if (isVx(g)) { g.vxNeed = false; vxBegin(true); } }
    bind(); pub();
  }
}
function demote(msg){
  g.host = false; g.hostPid = g.hostPid || g.pid; g.pid = newPid(); g.role = 'spec'; g.confirmed = true;
  toast(msg); bind(); pub(); persist();
}
function newRound(n, tc){
  const first = !g.n;
  Object.assign(g, {n, moves:[], result:null, offer:null, oat:null, decl:null, rep:null, flagAt:null, seenOffer:null, t0:Date.now(), tc:validTc(tc),
    movers:[], turns:0, vxEnd:null, vxWhy:null, vxNext:null, prevCp:null, hopeless:0, bdecl:null, vxNeed:isVx(g)});
  g.G = freshG(g);
  mkClock(g);
  if (!first) { const r = ['w', 'b'].find(c => g.seat[c] && g.seat[c].peer === g.peer); sysLog(`Rematch: game ${n}.`); snd('start'); toast(`Rematch! Game ${n} starts.`); if (r) g.orient = r; }
  bind();
}
function playSync(list){
  const at = c => g.seat[c] && list.find(x => x.peer === g.seat[c].peer);
  nameSync(list);
  if (isPlayer()) {
    const oc = other(g.role), o = at(oc);
    if (o) {
      if (g.goneSaid && g.oppSeen && !g.result) { toast(`${entryName(o)} is back.`); sysLog(`${entryName(o)} reconnected.`); }
      g.gone = null; g.goneSaid = false; g.oppSeen = true; g.lastOpp = {peer:o.peer, s:o.s}; fromOpp(o.s);
    } else if (g.seat[oc] && !g.gone && !g.here.has(g.seat[oc].peer)) g.gone = Date.now();   // goneTick says so if they stay away
  } else if (g.role === 'spec' && !isVx(g)) watchSync(at('w'), at('b'));
}
/* an offer made at ply `oat` by `by` stands until the other side moves */
function standing(oat, by){ if (oat == null) return false; for (let i = oat; i < g.moves.length; i++) if (moverAt(g, i) !== by) return false; return true; }
function fromOpp(o){
  if (o.n !== g.n || o.kind !== g.kind) return;
  const oc = other(g.role), Lm = g.moves, R = o.moves;
  if (!g.result && !o.bad && isVx(g)) fromOppVx(o);
  else if (!g.result && !o.bad) {
    if (R.length === Lm.length + 1 && isPre(Lm, R) && turnAt(Lm.length) === oc) applyRemote(R[Lm.length], o.clock, oc);
    else if (g.resync && R.length > Lm.length + 1 && isPre(Lm, R)) adoptAll(R, o.clock);
  }
  g.resync = false;
  if (g.offer === 'draw' && (o.decl === g.oat || !standing(g.oat, g.role))) { if (o.decl === g.oat && standing(g.oat, g.role)) toast(`${oppName()} declined the draw.`); g.offer = null; g.oat = null; pub(); }
  if (!g.result && o.offer === 'draw' && standing(o.oat, oc) && g.decl !== o.oat && g.seenOffer !== o.oat) { g.seenOffer = o.oat; toast(`${oppName()} offers a draw.`); snd('end'); sysLog(`${oppName()} offered a draw.`); }
  if (g.result && o.offer === 'rematch' && g.seenOffer !== 'r' + g.n) { g.seenOffer = 'r' + g.n; if (g.offer !== 'rematch') { toast(`${oppName()} wants a rematch.`); snd('end'); } }
  if (o.result && !g.result) acceptResult(o.result);
  if (g.host && g.result && g.offer === 'rematch' && o.offer === 'rematch') rematch();
  mergeChat(o, oc);
}
function applyRemote(u, rep, c){
  if (g.G.turn() !== c) return false;
  /* with a clock their move is yours to answer now, so a scene still playing ends; without one it gets its own scene */
  const an = window.ANIME && mode === 'online' && animeOn(g), tale = an && !g.tc ? peek(g.G, u.slice(0, 2), u.slice(2, 4), u[4]) : null;
  if (window.ANIME && ANIME.busy() && g.tc) ANIME.stop();
  if (tale) ANIME.after({G:g.G, m:tale, tc:g.tc});
  const m = g.G.move({from:u.slice(0, 2), to:u.slice(2, 4), promotion:u[4]});
  if (!m) return false;
  g.moves.push(u); g.flagAt = null;
  clockIn(g, rep, c);
  if (mode === 'online') B.last = {from:m.from, to:m.to};
  else if (!endOf(g.G)) toast(`${oppName()} played ${m.san}. Your move.`);
  const end = endOf(g.G); if (end) finish(end);
  return true;
}
function adoptAll(R, rep){
  const r = replayK(g, R); if (r.moves.length <= g.moves.length) return;
  g.G = r.G; g.moves = r.moves; boardJump();
  clockIn(g, rep && rep.at === g.moves.length ? rep : null, turnAt(g.moves.length - 1));
  bind();
  const end = endOf(g.G); if (end) finish(end);
}
/* the mover's report sets its own clock (capped at what it could have, plus the increment and 5 s of slack); mine stays mine */
function clockIn(x, rep, c, next){
  const k = x.clk; if (!k) return;
  next = next || other(c);
  const n = turnsOf(x), run = n >= 2 && !x.result;
  if (!rep || rep.at !== x.moves.length) { if (n >= 2 && next !== c) k.press(c); return; }
  const mine = x === g && isPlayer() ? other(c) : null;
  const theirs = mine ? Math.min(rep[c], k.remaining(c) + k.inc + 5000) : rep[c];
  const st = {w:c === 'w' ? theirs : mine ? k.remaining('w') : rep.w, b:c === 'b' ? theirs : mine ? k.remaining('b') : rep.b, side:run ? next : null, running:run, at:Date.now()};
  k.load(st, true);
}
function clockOut(x, c, next){
  const k = x.clk; if (!k) return;
  if (turnsOf(x) >= 2 && (next || other(c)) !== c) k.press(c);
  if (x === g) g.rep = {w:Math.round(k.remaining('w')), b:Math.round(k.remaining('b')), at:x.moves.length};
}
function watchSync(pw, pb){
  const lists = [pw, pb].filter(x => x && x.s.n === g.n && !x.s.bad);
  for (const x of lists.sort((a, b) => b.s.moves.length - a.s.moves.length)) {
    const R = x.s.moves;
    if (R.length > g.moves.length && isPre(g.moves, R)) {
      const step = R.length === g.moves.length + 1;
      for (let i = g.moves.length; i < R.length; i++) { const u = R[i], m = g.G.move({from:u.slice(0, 2), to:u.slice(2, 4), promotion:u[4]}); if (!m) break; g.moves.push(u); if (mode === 'online') B.last = {from:m.from, to:m.to}; }
      if (!step) boardJump();
      clockIn(g, x.s.clock, turnAt(g.moves.length - 1));
      break;
    }
  }
  if (!g.result) { const r = (pw && pw.s.n === g.n && pw.s.result) || (pb && pb.s.n === g.n && pb.s.result) || endOf(g.G); if (r) finish(r); }
  if (pw) mergeChat(pw.s, 'w'); if (pb) mergeChat(pb.s, 'b');
}
function acceptResult(r){
  const me = g.role, oc = other(me), away = (g.rejoinAt && Date.now() - g.rejoinAt < 30000) || (discAt && Date.now() - discAt < 120000);
  const myWin = r.r === winFor(me), myLoss = r.r === winFor(oc), draw = r.r === '1/2-1/2';
  let ok = false;
  if (r.why === 'resign') ok = myWin;
  else if (r.why === 'agreement') ok = draw && g.offer === 'draw' && standing(g.oat, me);
  else if (r.why === 'time') ok = r.f === oc ? myWin || draw : r.f === me && (myLoss || draw) && !!g.clk && g.clk.remaining(me) <= 1500;
  else if (r.why === 'abandon') ok = myWin || (myLoss && away);
  else if (r.why === 'abort') ok = r.r === '*' && (turnsOf(g) < 2 || away);
  else if (isVx(g)) ok = r.why === 'variant' && !!g.vxEnd && g.vxEnd.r === r.r;
  else { const e = endOf(g.G); ok = !!e && e.r === r.r; }
  if (ok) finish(r);
}

/* ---------- game end ---------- */
const WHY = {checkmate:'by checkmate', resign:'by resignation', time:'on time', abandon:'by abandonment', agreement:'by agreement',
  stalemate:'by stalemate', repetition:'by threefold repetition', material:'by insufficient material', fifty:'by the 50-move rule'};
function resultText(r, me, nm){
  if (r.r === '*') return 'Game aborted.';
  const w = r.r === '1-0' ? 'w' : r.r === '0-1' ? 'b' : null;
  if (r.why === 'variant') { const t = g && g.vxWhy ? ': ' + g.vxWhy.toLowerCase() : ''; return !w ? `Draw${t}.` : me === w ? `You win${t}!` : `${nm(w)} wins${t}.`; }
  if (!w) return r.why === 'time' ? `Draw: ${me === r.f ? 'your' : nm(r.f) + "'s"} time ran out, but the other side cannot mate.` : `Draw ${WHY[r.why] || ''}.`.replace(' .', '.');
  if (r.why === 'resign') return me === w ? `${nm(other(w))} resigned. You win!` : me === other(w) ? 'You resigned.' : `${nm(other(w))} resigned. ${nm(w)} wins.`;
  return me === w ? `You win ${WHY[r.why]}!` : `${nm(w)}${me ? '' : ` (${CN[w]})`} wins ${WHY[r.why]}.`;
}
const nmOnline = c => c === g.role ? 'You' : g.names[c] || CN[c];
const VXWHY = {resign:'Resignation', time:'Time ran out', abandon:'Abandoned', agreement:'Agreed', abort:'Aborted'};
function finish(r){
  if (!g || g.result) return;
  g.result = {r:r.r, why:r.why, f:r.f || null};
  if (g.offer === 'draw') { g.offer = null; g.oat = null; }
  if (g.clk) g.clk.stop();
  g.flagAt = null; disarm(); botStop();
  pub(); persist(); advertise();
  const me = isPlayer() ? g.role : null, msg = resultText(g.result, me, nmOnline);
  if (isVx(g) && r.why !== 'variant' && window.VXUI && VXUI._S.net === NET) VXUI.netEnd({winner:r.r === '1-0' ? 0 : r.r === '0-1' ? 1 : -1, reason:VXWHY[r.why] || 'Game over', text:msg});
  const gid = `on-${g.code}-${g.n}`;
  if (isPlayer() && r.r !== '*' && !g.ended[gid]) {
    g.ended[gid] = true; persist();
    const res = resOf(r.r, g.role), opp = g.names[other(g.role)] || (g.q ? 'Opponent' : 'Friend');
    /* a variant game is saved like the Variants page's own games; bot games say so, so badges and ratings count people only */
    if (isVx(g)) LX.emit('vx:end', {id:g.variant, name:vxName(g.variant), opp:'online', level:null, winner:r.r === '1-0' ? 0 : r.r === '0-1' ? 1 : -1,
      reason:g.vxWhy || VXWHY[r.why] || r.why, result:res, opponent:opp, bot:!!g.bot, opponentType:g.bot ? 'bot' : 'human', gid, tc:g.tc});
    else LX.emit('game:end', {gid, mode:'online', result:res, reason:r.why, msg, user:g.role, elo:null, bot:g.bot ? true : null,
      opponentType:g.bot ? 'bot' : 'human', oppElo:g.bot ? g.bot.elo : (g.rs && g.rs[other(g.role)]) || null,
      opponent:opp, tc:g.tc, moves:g.G.history(), startFen:g.kind === '960' ? g.G.startFen : null, n960:g.kind === '960' ? g.n960 : null, takebacks:0,
      resigned:r.why === 'resign' && res === 'loss', t0:g.t0, t1:Date.now(), code:g.code, game:g.n, local:false, msLeft:g.clk ? Math.round(g.clk.remaining(g.role)) : null});
  } else if (r.r === '*') snd('end');
  if (g.bot && r.r !== '*') botGG();
  render(); renderVx();
}
function flagged(x, side){
  if (x === L) { finishLocal({r:canMate(L.G, other(side)) ? winFor(other(side)) : '1/2-1/2', why:'time', f:side}); return; }
  if (x !== g || g.result) return;
  if (g.role === side || g.bot) finish({r:canMate(g.G, other(side)) ? winFor(other(side)) : '1/2-1/2', why:'time', f:side});
  else { g.flagAt = Date.now(); render(); }
}
function claimable(){
  if (!isPlayer() || g.result || !seatedBoth()) return null;
  const now = Date.now();
  if (g.flagAt && nr && conn && now - Math.max(g.flagAt, backAt) >= GRACE) return 'time';
  if (g.goneSaid && goneFor() >= AWAY) return 'abandon';
  return null;
}
function rematch(){
  g.seat = {w:g.seat.b, b:g.seat.w};
  const n = g.n + 1;
  g.role = other(g.role);
  if (g.bot) { g.botC = other(g.role); g.names = {w:'', b:''}; g.names[g.botC] = g.bot.name; g.offer = null; }
  const t = g.tc; newRound(n, t); g.orient = g.role; bind();
  if (isVx(g)) { g.vxNeed = false; vxBegin(false); }
  pub(); persist(); render(); renderVx();
  if (g.bot) { sysLog(`Rematch: game ${n}. You play ${CN[g.role]}.`); if (!isVx(g)) botSoon(); }
}

/* ---------- local (pass-and-play) ---------- */
function startLocal(user){
  clearTimeout(flipT);
  const u = user || (PREF.col === 'r' ? (Math.random() < .5 ? 'w' : 'b') : PREF.col);
  L = {G:new Chess(), moves:[], tc:validTc(PREF.tc), clk:null, user:u, flip:PREF.flip, orient:PREF.flip ? 'w' : u, result:null,
    gid:'on-local-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t0:Date.now()};
  mkClock(L); snd('start'); persist(); bind(); render();
}
function finishLocal(r){
  if (!L || L.result) return;
  L.result = {r:r.r, why:r.why, f:r.f || null};
  if (L.clk) L.clk.stop();
  clearTimeout(flipT); disarm(); persist(); render();
  if (r.r === '*') return snd('end');
  const res = resOf(r.r, L.user);
  LX.emit('game:end', {gid:L.gid, mode:'online', result:res, reason:r.why, msg:resultText(L.result, L.user, c => c === L.user ? 'You' : 'Your friend'), user:L.user,
    elo:null, bot:null, opponent:'Friend (same device)', tc:L.tc, moves:L.G.history(), startFen:null, n960:null, takebacks:0,
    resigned:r.why === 'resign' && res === 'loss', t0:L.t0, t1:Date.now(), local:true, msLeft:L.clk ? Math.round(L.clk.remaining(L.user)) : null});
}
/* two people at one screen: the review speaks to both (u: null), and it does not count towards one player's badges or trends */
const canReview = () => !!L && !!L.result && L.result.r !== '*' && L.moves.length > 1;
function reviewLocal(){
  if (!canReview()) return;
  const G = new Chess(), u = L.user; L.G.history().forEach(s => G.move(s));
  setMode('rev'); analyse(G, {white:u === 'w' ? 'You' : 'Friend', black:u === 'b' ? 'You' : 'Friend', orient:u, set:'classic', u:null});
}
function flipSoon(){
  clearTimeout(flipT);
  const me = L;
  flipT = setTimeout(() => { if (L !== me || !L.flip || L.result) return; const t = L.G.turn(); if (L.orient === t) return; L.orient = t; if (mode === 'online') { B.orient = t; renderBoard(); renderBars(); } persist(); }, 430);
}

/* ---------- moves on the board ---------- */
function canMoveNow(){
  if (mode !== 'online' || (window.ANIME && ANIME.busy())) return false;
  if (L) return !L.result && !(L.clk && L.clk.done);
  return isPlayer() && !isVx(g) && g.confirmed && seatedBoth() && !g.result && g.G.turn() === g.role && !(g.clk && g.clk.done);
}
const animeOn = x => !!(window.ANIME && x && x.kind !== 'vx' && ANIME.want(x.tc));
const peek = (G, from, to, promo) => G.moves({verbose:true}).find(q => q.from === from && q.to === to && (!q.promotion || q.promotion === (promo || 'q')));
async function onBoardMove(from, to, cands){
  if (!canMoveNow()) return;
  const x = active(), c = x.G.turn();
  let promo;
  if (cands.some(m => m.promotion)) {
    promo = cands.length === 1 ? cands[0].promotion : await choosePromotion(c, to);
    if (!promo || active() !== x || !canMoveNow() || x.G.turn() !== c) { renderBoard(); return; }
  }
  if (x.clk && x.clk.side === c && x.clk.remaining(c) <= 0) { x.clk.press(c); renderBoard(); return; }
  /* anime mode: on one device or against a bot the scene plays first and both clocks wait; against a person the move is sent at once */
  const tale = animeOn(x) && peek(x.G, from, to, promo), solo = x === L || !!(g && g.bot);
  if (tale && solo) {
    const ply = x.moves.length; await ANIME.before({G:x.G, m:tale, tc:x.tc, clk:x.clk});
    if (active() !== x || !canMoveNow() || x.moves.length !== ply) { if (mode === 'online') renderBoard(); return; }
  }
  if (tale && !solo) ANIME.after({G:x.G, m:tale, tc:x.tc});   // it reads the position before the move, then plays over the board
  const m = x.G.move({from, to, promotion:promo});
  if (!m) { renderBoard(); return; }

  x.moves.push(m.from + m.to + (m.promotion || ''));
  B.last = {from:m.from, to:m.to};
  clockOut(x, c);
  const end = endOf(x.G);
  if (x === L) { if (end) finishLocal(end); else if (L.flip) flipSoon(); persist(); render(); return; }
  g.flagAt = null;
  if (end) finish(end); else { pub(); persist(); render(); if (g.bot) botSoon(); }
}
function bind(){
  if (mode !== 'online') return;
  const v = viewOf(), x = v === 'lobby' || v === 'search' || v === 'vxgame' ? null : active();
  boardJump(); bsig = '';
  if (x) { B.G = x.G; B.orient = x.orient; B.last = lastOf(x.G); }
  else { B.G = new Chess(); B.orient = 'w'; B.last = null; }
  B.sel = null; B.hint = null; B.badge = null; B.set = 'classic';
  B.canMove = canMoveNow; B.onMove = onBoardMove;
  drawArrows([]); render();
}

/* ---------- chat ---------- */
function sysLog(t){ if (!g) return; g.log.push({s:1, t, i:Date.now()}); if (g.log.length > 80) g.log.splice(0, g.log.length - 80); }
const onScreen = el => { if (!el || mode !== 'online' || document.hidden) return false; const r = el.getBoundingClientRect(); return r.height > 0 && r.top < innerHeight - 20 && r.bottom > 20; };
function mergeChat(s, c){
  const last = g.seen[s.pid] || 0; let add = 0;
  for (const m of s.chat) if (m.i > last) {
    g.log.push({c, n:g.names[c] || CN[c], t:m.t, i:m.i}); g.seen[s.pid] = Math.max(g.seen[s.pid] || 0, m.i); add++;
    if (c !== g.role && !onScreen($('ol-log'))) toast(`${g.names[c] || CN[c]}: ${m.t.length > 60 ? m.t.slice(0, 58) + '…' : m.t}`);
  }
  if (add && g.log.length > 80) g.log.splice(0, g.log.length - 80);
}
function say(t){
  t = clean(t, MAXT); if (!t || !isPlayer()) return false;
  const lastI = g.chat.length ? g.chat[g.chat.length - 1].i : 0, i = Math.max(lastI + 1, Date.now());
  g.chat = g.chat.concat({i, t}).slice(-5); g.seen[g.pid] = i;
  g.log.push({c:g.role, me:1, t, i}); if (g.log.length > 80) g.log.splice(0, g.log.length - 80);
  pub(); persist(); renderChat(); return true;
}

/* ---------- actions ---------- */
function create(){
  if (cap !== 'room' || g) return;
  L = null;
  const col = PREF.col === 'r' ? (Math.random() < .5 ? 'w' : 'b') : PREF.col, pid = newPid();
  g = mkGame({code:freshCode(), pid, host:true, n:1, role:col, orient:col, tc:validTc(PREF.tc), hostPid:pid, confirmed:true, t0:Date.now()});
  g.seat[col] = {p:pid, peer:null, by:myId};
  mkClock(g); joinMsg = ''; persist(); setHash(); bind();
  openRoom().then(advertise);
}
function freshCode(){
  const used = new Set(lobby.map(p => p.presence && p.presence.lc && p.presence.lc.code).filter(Boolean));
  let hist = []; try { hist = window.HX ? HX.load().map(x => x.id) : []; } catch(e){}
  for (let i = 0; i < 60; i++) { const c = pickOne(WORDS) + '-' + (100 + Math.floor(Math.random() * 900)); if (!used.has(c) && !leftCodes.has(c) && !hist.some(id => id.startsWith('on-' + c + '-'))) return c; }
  return pickOne(WORDS) + '-' + (1000 + Math.floor(Math.random() * 9000));
}
function joinCode(raw){
  const code = parseCode(raw);
  if (!code || !CODE.test(code)) { joinMsg = 'Codes look like knight-427.'; return render(); }
  if (g && g.code === code) { joinMsg = ''; return render(); }
  if (cap === 'idle' || cap === 'wait') { pendingCode = code; caps(); return; }
  if (cap !== 'room') { joinMsg = 'Live games work on the claude.ai version of Lucena Chess.'; return render(); }
  if (L && !L.result && L.moves.length) { joinMsg = 'Finish or leave your game on this device first.'; return render(); }
  if (g && isPlayer() && !g.result && seatedBoth()) { joinMsg = `Finish or leave your game ${g.code} first.`; return render(); }
  if (g) quit(true);
  L = null; joinMsg = '';
  const me = g = mkGame({code, pid:newPid(), host:false, n:0, role:null, t0:Date.now()});
  persist(); setHash(); bind();
  openRoom().then(ok => { if (ok) setTimeout(() => { if (g === me && !me.hostPid) { joinMsg = `No game is waiting with the code ${code}. Check it with your friend.`; quit(true); } }, SEEK); });
}
function quit(silent, next){
  if (!g) return;
  leftCodes.add(g.code);
  if (g.clk) g.clk.stop();
  botStop();
  const was = g;
  if (was.q && !was.started) qBack(was);
  g = null; adv === undefined || advertise();
  if (isVx(was) && window.VXUI && VXUI._S.net === NET && next !== 'none') VXUI.netDetach(next || 'keep');
  renderVx();
  if (room && adv !== null) { adv = null; try { room.presence({lc:null}).catch(() => {}); } catch(e){} }
  closeRoom(); disarm(); persist(); setHash(); bind();
  if (!silent) render();
}
function leaveSoon(){ const me = g; setTimeout(() => { if (g === me) quit(); }, 700); }
function disarm(){ if (armed) { clearTimeout(armed.t); armed = null; } }
function arm(k, run){
  if (armed && armed.k === k) { disarm(); run(); return; }
  disarm(); armed = {k, t:setTimeout(() => { armed = null; renderActs(true); }, 4000)};
  renderActs(true);
}
function act(k){
  const x = active(); if (!x) return;
  if (k === 'flip') { clearTimeout(flipT); x.orient = other(x.orient); if (mode === 'online') { B.orient = x.orient; renderBoard(); renderBars(); } persist(); return; }
  if (L) {
    const t = L.G.turn();
    if (k === 'resign') arm(k, () => finishLocal({r:winFor(other(t)), why:'resign'}));
    else if (k === 'draw') arm(k, () => finishLocal({r:'1/2-1/2', why:'agreement'}));
    else if (k === 'abort') finishLocal({r:'*', why:'abort'});
    else if (k === 'again') startLocal(other(L.user));
    else if (k === 'review') reviewLocal();
    else if (k === 'leave') { if (!L.result && L.moves.length >= 2) arm(k, () => { L = null; persist(); bind(); }); else { L = null; persist(); bind(); } }
    return;
  }
  if (k === 'leave') {
    if (isPlayer() && !g.result && seatedBoth()) {
      if (turnsOf(g) < 2) { finish({r:'*', why:'abort'}); leaveSoon(); }
      else arm(k, () => { finish({r:winFor(other(g.role)), why:'resign'}); leaveSoon(); });
    } else quit();
    return;
  }
  if (k === 'gotovx') return goVx();
  if (k === 'newopp') { const q = lastQ; quit(true, 'none'); return play(q); }
  if (!isPlayer()) return;
  if (k === 'resign' && !g.result) arm(k, () => finish({r:winFor(other(g.role)), why:'resign'}));
  else if (k === 'abort' && !g.result && turnsOf(g) < 2) finish({r:'*', why:'abort'});
  else if (k === 'draw' && !g.result && g.offer !== 'draw' && !(g.bot && g.bdecl === g.moves.length)) { g.offer = 'draw'; g.oat = g.moves.length; sysLog('You offered a draw.'); pub(); persist(); render(); renderVx(); if (g.bot) botDraw(); }
  else if (k === 'accept') { const o = oppS(); if (o && o.offer === 'draw' && standing(o.oat, other(g.role)) && !g.result) finish({r:'1/2-1/2', why:'agreement'}); }
  else if (k === 'decline') { const o = oppS(); if (o && o.offer === 'draw') { g.decl = o.oat; sysLog('You declined the draw.'); pub(); persist(); render(); } }
  else if (k === 'rematch' && g.result && g.bot) rematch();
  else if (k === 'rematch' && g.result) { g.offer = 'rematch'; pub(); persist(); render(); renderVx(); const o = oppS(); if (g.host && o && o.n === g.n && o.offer === 'rematch') rematch(); }
  else if (k === 'claim') { const c = claimable(); if (c === 'time') finish({r:canMate(g.G, g.role) ? winFor(g.role) : '1/2-1/2', why:'time', f:other(g.role)}); else if (c === 'abandon') finish({r:winFor(g.role), why:'abandon'}); }
  else if (k === 'abort2' && claimable() === 'abandon') finish({r:'*', why:'abort'});
}
const oppS = () => { if (!isPlayer() || !g.seat[other(g.role)]) return null; const x = (g.list || []).find(y => y.peer === g.seat[other(g.role)].peer); if (x) return x.s.n === g.n ? x.s : null; const l = g.lastOpp; return l && !g.goneSaid && l.peer === g.seat[other(g.role)].peer && l.s.n === g.n ? l.s : null; };

/* ---------- one-tap matchmaking ---------- */
async function account(){
  try { const a = window.ACCT && typeof ACCT.me === 'function' ? await Promise.resolve(ACCT.me()) : null;
    acct = a && typeof a === 'object' ? {name:clean(a.name, MAXN), rating:Number.isFinite(+a.rating) && +a.rating > 0 ? Math.round(+a.rating) : null, av:typeof a.av === 'string' && AVK.test(a.av) ? a.av : null} : null; } catch(e){ acct = null; }
}
const myRating = () => acct && acct.rating ? acct.rating : window.HUMAN ? HUMAN.estimate() : 1200;
const qKey = s => `${s.tc.base}+${s.tc.inc}|${s.mode}|${s.variant || ''}`;
function cleanLq(x){
  if (!x || typeof x !== 'object' || x.v !== 1 || typeof x.id !== 'string' || !PIDRE.test(x.id)) return null;
  const tc = validTc(x.tc), m = ['std', '960', 'vx'].includes(x.mode) ? x.mode : null;
  if (!tc || !m || !Number.isFinite(x.since) || x.since <= 0) return null;
  const variant = m === 'vx' && vxOk(x.variant) ? x.variant : null; if (m === 'vx' && !variant) return null;
  return {id:x.id, tc, mode:m, variant, r:Number.isFinite(x.r) ? Math.max(100, Math.min(3500, Math.round(x.r))) : 1200, since:x.since, p:typeof x.p === 'string' && PIDRE.test(x.p) ? x.p : null};
}
/* when each peer's seek last changed, by this tab's clock: a seek that stops beating (every 3 s) goes stale */
function seenLq(){
  const now = Date.now(), live = new Set();
  for (const p of lobby) {
    const v = p.presence && p.presence.lq; if (!v) continue;
    let sig; try { sig = JSON.stringify(v).slice(0, 600); } catch(e){ continue; }
    live.add(p.peer); const o = qSeen[p.peer]; if (!o || o.sig !== sig) qSeen[p.peer] = {sig, t:now};
  }
  for (const k in qSeen) if (!live.has(k)) delete qSeen[k];
}
function seeks(){
  const out = [], ids = new Set(), now = Date.now();
  if (Q) { out.push({id:Q.id, tc:Q.tc, mode:Q.mode, variant:Q.variant, r:Q.r, since:Q.since, p:Q.p, me:true, by:myId}); ids.add(Q.id); }
  for (const p of lobby) {
    if (p.sameTab || p.kind === 'agent') continue;
    const s = cleanLq(p.presence && p.presence.lq), f = qSeen[p.peer];
    if (!s || !f || now - f.t > TUNE.stale || ids.has(s.id) || (qBad.get(s.id) || 0) > now) continue;
    ids.add(s.id); out.push(Object.assign(s, {peer:p.peer, by:p.by || null}));
  }
  return out;
}
/* every client runs the same pairing on the same seeks: oldest first, each with the next compatible seek within 400
   points, else simply the next one; pairs that already named each other are out of the pool */
function partnerOf(){
  if (!Q) return null;
  const all = seeks(), k = qKey(Q), byId = new Map(all.map(x => [x.id, x]));
  const done = x => x.p && byId.has(x.p) && byId.get(x.p).p === x.id && x.id !== Q.id && x.p !== Q.id;
  const pool = all.filter(x => qKey(x) === k && !done(x)).sort((a, b) => a.since - b.since || (a.id < b.id ? -1 : 1));
  const two = (a, b) => !(a.by && b.by && a.by === b.by);
  while (pool.length >= 2) {
    const a = pool.shift();
    let j = pool.findIndex(b => two(a, b) && Math.abs(a.r - b.r) <= 400);
    if (j < 0) j = pool.findIndex(b => two(a, b));
    if (j < 0) continue;
    const b = pool.splice(j, 1)[0];
    if (a.me) return b; if (b.me) return a;
  }
  return null;
}
const othersOnline = () => lobby.filter(p => !p.sameTab && p.kind !== 'agent').length;
function qPub(){
  if (Q) Q.pubAt = Date.now();
  if (!room) return;
  try { room.presence({lq:Q ? {v:1, id:Q.id, tc:Q.tc, mode:Q.mode, variant:Q.variant, r:Q.r, since:Q.since, p:Q.p, at:Date.now()} : null}).catch(() => {}); } catch(e){}
}
async function play(o){
  o = o || {mode:PREF.qmode, variant:PREF.qmode === 'vx' ? PREF.qvar : null, tc:validTc(PREF.qtc) || {base:300, inc:0}, where:'online'};
  if (o.mode === 'vx' && !vxOk(o.variant)) return;
  if (g && !g.result && isPlayer() && seatedBoth() && !(g.q && !g.started)) { joinMsg = 'Finish or leave your game first.'; return render(); }
  if (L && !L.result && L.moves.length) { joinMsg = 'Finish or leave your game on this device first.'; return render(); }
  if (Q) { Q = null; qPub(); }
  if (g) quit(true, 'none');
  L = null; joinMsg = '';
  const mine = lastQ = Object.assign({}, o);
  if (o.where === 'vx' && window.VXUI) VXUI.netWait(o.variant, NET);
  if (cap === 'idle' || cap === 'wait') await caps();
  if (lastQ !== mine || Q || g) return;
  if (window.HUMAN) HUMAN.warm();
  if (cap !== 'room') return startBot('nocap', o);
  const now = Date.now();
  Q = {id:newPid(), tc:o.tc, mode:o.mode, variant:o.variant || null, r:myRating(), since:now, t0:now, botAt:now + rnd(TUNE.bot[0], TUNE.bot[1]),
    p:null, pAt:now, state:'seek', pubAt:0, where:o.where || 'online', partner:null};
  qPub(); persist(); bind(); render(); renderVx(); qTick();
}
function qTick(){
  if (!Q || Q.state !== 'seek' || g) return renderSearch();
  const now = Date.now();
  if (now - Q.pubAt > 3000) qPub();
  const b = room ? partnerOf() : null, pid = b ? b.id : null;
  if (pid !== Q.p) { Q.p = pid; Q.pAt = now; qPub(); }
  if (b && b.p === Q.id) return startMatch(b);
  if (b && now - Q.pAt > TUNE.patience) { qBad.set(b.id, now + 30000); Q.p = null; Q.pAt = now; qPub(); }
  if (now >= Q.botAt || (othersOnline() === 0 && now - Q.t0 >= TUNE.alone)) return startBot('nobody', Q);
  renderSearch();
}
/* both partners get the same room, colours (hash parity; the older seek hosts) and, for variants, the same random seed */
function startMatch(b){
  const ids = [Q.id, b.id].sort(), h = hash32(ids.join(':') + '|' + qKey(Q));
  const host = Q.since < b.since || (Q.since === b.since && Q.id < b.id), hc = h & 1 ? 'b' : 'w', col = host ? hc : other(hc);
  const code = 'q-' + (h.toString(36) + hash32(ids.join(',')).toString(36)).slice(0, 14);
  Q.state = 'match'; Q.partner = b; Q.p = b.id; qPub();
  g = mkGame({code, pid:Q.id, host, n:host ? 1 : 0, role:host ? col : null, orient:col, tc:Q.tc, hostPid:host ? Q.id : b.id, expect:host ? b.id : null, expectBy:b.by || null,
    kind:Q.mode, variant:Q.variant, seed:h, n960:Q.mode === '960' ? h % 960 : null, q:true, confirmed:host, t0:Date.now()});
  g.G = freshG(g);
  if (host) g.seat[col] = {p:Q.id, peer:null, by:myId};
  mkClock(g); joinMsg = ''; persist(); bind(); render(); renderVx();
  openRoom();
}
function qDone(){ if (Q) { Q = null; qPub(); } }
/* a match whose partner never came: back to the queue, without that partner */
function qBack(){
  if (!Q || Q.state !== 'match') return;
  if (Q.partner) qBad.set(Q.partner.id, Date.now() + 30000);
  Q.state = 'seek'; Q.p = null; Q.pAt = Date.now(); Q.partner = null; Q.botAt = Math.max(Q.botAt, Date.now() + rnd(3000, 6000)); qPub();
}
function cancelSeek(next){
  Q = null; qPub();
  if (g && g.q && !g.started) quit(true, 'none');
  if (window.VXUI && VXUI._S.net && VXUI._S.net.wait) VXUI.netDetach(next || 'new');
  persist(); bind(); render(); renderVx();
}
const countText = () => { const n = othersOnline() + 1; return `${n} player${n === 1 ? '' : 's'} online`; };
const elapsed = () => { const s = Q ? Math.max(0, Math.floor((Date.now() - Q.t0) / 1000)) : 0; return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/* ---------- the human-like bot ---------- */
function startBot(why, o){
  const q = o || Q || lastQ; if (!q || !window.HUMAN) return;
  if (Q) { Q = null; qPub(); }
  if (g) quit(true, 'none');
  L = null;
  const elo = HUMAN.botElo(myRating()), P = HUMAN.persona(elo), col = Math.random() < .5 ? 'w' : 'b', pid = newPid();
  const kind = q.mode === '960' || q.mode === 'vx' ? q.mode : 'std';
  g = mkGame({code:'bot-' + newPid().slice(0, 10), pid, host:true, n:1, role:col, orient:col, tc:validTc(q.tc), hostPid:pid, confirmed:true, started:true, t0:Date.now(),
    kind, variant:kind === 'vx' ? q.variant : null, seed:Math.floor(Math.random() * 4294967296), n960:kind === '960' ? Math.floor(Math.random() * 960) : null,
    bot:{name:P.name, elo:P.elo, hue:P.hue}, botC:other(col), why:why === 'nocap' ? 'nocap' : 'nobody'});
  g.seat[col] = {p:pid, peer:'me', by:myId}; g.seat[other(col)] = {p:'bot' + pid.slice(0, 8), peer:'bot', by:null};
  g.names[other(col)] = P.name; g.G = freshG(g);
  mkClock(g);
  snd('start'); toast(`You play ${CN[col]} against ${P.name}, a bot.`);
  persist(); setHash();
  if (kind === 'vx') vxBegin(true); else { bind(); render(); botSoon(); }
}
const botNote = () => g && g.why === 'nocap' ? "Live players need the claude.ai version of Lucena Chess, so you're playing a human-like bot. We'll keep it close to your level."
  : "Nobody's online right now, so you're playing a human-like bot. We'll keep it close to your level.";
function botStop(){ if (g) { g.btok++; clearTimeout(g.bt); g.botBusy = false; } }
function botSoon(){
  const me = g;
  if (!me || !me.bot || me.result || isVx(me) || me.botBusy || me.G.turn() !== me.botC) return;
  const tok = ++me.btok, t0 = Date.now(), ply = me.moves.length, c = me.botC;
  me.botBusy = true;
  HUMAN.pick(me.G.fen(), {elo:me.bot.elo, tc:me.tc, myMs:me.clk ? me.clk.remaining(c) : null, oppMs:me.clk ? me.clk.remaining(other(c)) : null, ply, history:me.moves.slice(),
    c960:me.kind === '960', prevCp:me.prevCp, nLegal:me.G.moves().length}).then(r => {
    if (g !== me || me.btok !== tok || me.result) return;
    if (!r) { me.botBusy = false; return; }
    me.prevCp = r.cp;
    me.hopeless = r.cp != null && (r.cp <= -900 || (r.mate != null && r.mate < 0)) ? me.hopeless + 1 : 0;
    const wait = Math.max(0, r.thinkMs * TUNE.speed - (Date.now() - t0));
    me.lastThink = r.thinkMs;
    if (HUMAN.resigns(r.cp, r.mate, ply, me.bot.elo, me.hopeless)) {
      me.bt = setTimeout(() => { me.botBusy = false; if (g === me && me.btok === tok && !me.result) { sysLog(`${me.bot.name} resigned.`); finish({r:winFor(me.role), why:'resign'}); } }, wait + rnd(1500, 4000) * TUNE.speed);
      return;
    }
    me.bt = setTimeout(async () => {
      const ok = () => g === me && me.btok === tok && !me.result;
      if (ok() && mode === 'online' && animeOn(me)) await ANIME.before({G:me.G, m:peek(me.G, r.uci.slice(0, 2), r.uci.slice(2, 4), r.uci[4]), tc:me.tc, clk:me.clk});
      if (me.btok === tok) me.botBusy = false; if (ok()) botMove(r.uci);
    }, wait);
  }).catch(e => { me.botBusy = false; console.error('[online bot]', e); });
}
function botMove(u){
  const c = g.botC; if (g.G.turn() !== c) return;
  if (g.clk && g.clk.done) return;
  const m = g.G.move({from:u.slice(0, 2), to:u.slice(2, 4), promotion:u[4]}); if (!m) return;
  g.moves.push(u); clockOut(g, c);
  g.thinks = (g.thinks || []).concat(g.lastThink || 0).slice(-400);
  const end = endOf(g.G);
  if (mode === 'online') B.last = {from:m.from, to:m.to}; else if (!end) toast(`${g.bot.name} played ${m.san}. Your move.`);
  if (end) finish(end); else { persist(); render(); }
}
function botDraw(){
  const me = g, oat = g.oat;
  setTimeout(() => {
    if (g !== me || me.result || me.offer !== 'draw' || me.oat !== oat) return;
    if (HUMAN.acceptsDraw(me.prevCp, turnsOf(me))) { sysLog(`${me.bot.name} accepted the draw.`); finish({r:'1/2-1/2', why:'agreement'}); return; }
    me.offer = null; me.oat = null; me.bdecl = oat; sysLog(`${me.bot.name} declined the draw.`); toast(`${me.bot.name} declined the draw.`);
    persist(); render(); renderVx();
  }, rnd(1200, 3500) * TUNE.speed);
}
function botGG(){
  const me = g, won = me.result && resOf(me.result.r, me.role) === 'win';
  const said = won ? ['gg', 'gg wp', 'good game!', 'gg, well played'] : ['gg', 'gg!', 'good game', 'gg :)'];
  setTimeout(() => { if (g !== me) return; me.log.push({c:me.botC, n:me.bot.name, t:said[Math.floor(Math.random() * said.length)], i:Date.now()}); persist(); renderChat(); renderVx(); }, rnd(700, 2200) * TUNE.speed);
}

/* ---------- variants: the Variants board plays, this file carries the moves ---------- */
const NET = {
  moved:(t, vc) => vxMoved(t, vc),
  turn:() => { if (g && isVx(g) && g.bot && !g.result) botTurnVx(); },
  over:r => vxOver(r),
  leave:next => vxLeave(next),
  resign:() => { if (g && isVx(g)) act('resign'); },
  name:vc => (g && isVx(g) && g.names[vc === 1 ? 'b' : 'w']) || 'Opponent'
};
function vxBegin(nav){
  if (!g || !isVx(g) || !window.VXUI) return;
  let r;
  try { r = VXUI.netStart(g.variant, {seed:roundSeed(g), side:g.role === 'b' ? 1 : 0, net:NET, moves:g.moves.slice()}); } catch(e){ console.error('[online vx]', e); return; }
  if (r.n < g.moves.length) { g.moves.length = r.n; g.movers.length = Math.min(g.movers.length, r.n); }
  if (r.over && !g.result) vxOver(r.over);
  else if (g.result && g.result.why !== 'variant') VXUI.netEnd({winner:g.result.r === '1-0' ? 0 : g.result.r === '0-1' ? 1 : -1, reason:VXWHY[g.result.why] || 'Game over', text:resultText(g.result, g.role, nmOnline)});
  renderVx();
  if (nav) goVx();
}
function goVx(){
  if (!g || !isVx(g)) return;
  if (mode === 'vx') { try { history.replaceState(history.state, '', '#vx-' + g.variant); } catch(e){} renderVx(); return; }
  window.__vxSub = g.variant; setMode('vx');
  try { window.scrollTo({top:0}); } catch(e){}
}
function vxMoved(t, vc){
  if (!g || !isVx(g) || g.result) return;
  const c = vc === 1 ? 'b' : 'w', st = VXUI.netState(), next = st && st.turn === 1 ? 'b' : 'w';
  g.moves.push(t); g.movers.push(c);
  if (next !== c) g.turns++;
  g.vxNext = next;
  if (c === g.role || (g.bot && c === g.botC)) {
    clockOut(g, c, next);
    if (c === g.role) g.flagAt = null;
    pub(); persist(); queueMicrotask(renderVx);
  }
}
function fromOppVx(o){
  const Lm = g.moves, R = o.moves;
  if (R.length <= Lm.length || !isPre(Lm, R) || !window.VXUI || VXUI._S.net !== NET) return;
  let any = false;
  for (let i = Lm.length; i < R.length && !g.result; i++) { if (!VXUI.netMove(R[i])) break; any = true; }
  if (any && g && !g.result) { clockIn(g, o.clock, other(g.role), g.vxNext); if (mode !== 'vx' && g.vxNext === g.role) toast(`${oppName()} moved. Your move in ${vxName(g.variant)}.`); }
}
function vxOver(r){
  if (!g || !isVx(g) || g.result || !r) return;
  g.vxWhy = String(r.reason || '').slice(0, 80);
  g.vxEnd = {r:r.winner === 0 ? '1-0' : r.winner === 1 ? '0-1' : '1/2-1/2', why:'variant', f:null};
  finish(g.vxEnd);
}
/* leaving the variant board (back, another opponent, another variant) during an online game: a second press resigns */
function vxLeave(next){
  if (!g && Q && Q.mode === 'vx') return cancelSeek(next);
  if (!g || !isVx(g)) { if (window.VXUI) VXUI.netDetach(next); return; }
  if (g.q && !g.started) return cancelSeek(next);
  if (isPlayer() && !g.result && seatedBoth()) {
    const me = g;
    if (turnsOf(g) < 2) { finish({r:'*', why:'abort'}); VXUI.netDetach(next); setTimeout(() => { if (g === me) quit(true, 'none'); }, 700); return; }
    if (navArm && navArm.k === next && Date.now() - navArm.t < 4000) { navArm = null; finish({r:winFor(other(g.role)), why:'resign'}); VXUI.netDetach(next); setTimeout(() => { if (g === me) quit(true, 'none'); }, 700); return; }
    navArm = {k:next, t:Date.now()}; toast('Your online game is still on. Press again to resign and leave.');
    return;
  }
  quit(true, next);
}
function botTurnVx(){
  const me = g;
  if (!me || !me.bot || me.result || !isVx(me) || !window.VXUI) return;
  const st = VXUI.netState(); if (!st || st.over || (st.turn === 1 ? 'b' : 'w') !== me.botC) return;
  const tok = ++me.btok, t0 = Date.now(), part = !!st.pos.phase || st.pos.sub > 0;
  HUMAN.pickVx(me.variant, st.pos, {elo:me.bot.elo, tc:me.tc, myMs:me.clk ? me.clk.remaining(me.botC) : null, ply:me.turns * 2, legal:st.legal}).then(r => {
    if (g !== me || me.btok !== tok || me.result || !r) return;
    me.prevCp = r.score;
    me.hopeless = r.mated ? me.hopeless + 1 : 0;
    const think = (part ? r.thinkMs * .35 : r.thinkMs) * TUNE.speed, wait = Math.max(0, think - (Date.now() - t0));
    if (r.mated && me.turns > 16 && Math.random() < .5) { me.bt = setTimeout(() => { if (g === me && me.btok === tok && !me.result) { sysLog(`${me.bot.name} resigned.`); finish({r:winFor(me.role), why:'resign'}); } }, wait + rnd(1500, 3500) * TUNE.speed); return; }
    const t = VXUI._tok(r.move);
    me.bt = setTimeout(() => { if (g === me && me.btok === tok && !me.result) VXUI.netMove(t); }, wait);
  }).catch(e => console.error('[online vx bot]', e));
}

/* ---------- persistence ---------- */
function snap(x){
  return {code:x.code, pid:x.pid, host:x.host, n:x.n, role:x.role, seat:x.seat, hostPid:x.hostPid, tc:x.tc, moves:x.moves, clock:x.clk ? x.clk.state() : null,
    rep:x.rep, offer:x.offer, oat:x.oat, decl:x.decl, result:x.result, chat:x.chat, log:x.log.slice(-60), seen:x.seen, ended:x.ended, t0:x.t0, orient:x.orient, names:x.names, seq:x.seq,
    kind:x.kind, variant:x.variant, seed:x.seed, n960:x.n960, bot:x.bot, botC:x.botC, q:x.q, started:x.started, movers:x.movers, turns:x.turns, why:x.why,
    vxWhy:x.vxWhy, vxEnd:x.vxEnd, prevCp:x.prevCp, bdecl:x.bdecl, expect:x.expect, expectBy:x.expectBy};
}
const lsnap = x => ({moves:x.moves, tc:x.tc, user:x.user, flip:x.flip, orient:x.orient, result:x.result, gid:x.gid, t0:x.t0, clock:x.clk ? x.clk.state() : null});
/* sessionStorage holds this tab's game (survives a reload); localStorage keeps the newest game of any tab, for reopening
   after the tab was closed. A tab that has a game beats a heartbeat, so another tab never adopts a game that is still open. */
const TAB = newPid();
let beatAt = 0, closing = false;
const liveRec = () => { const v = store.get(LKEY, null); return v && typeof v === 'object' ? v : null; };
const ownedElsewhere = () => { const v = liveRec(); return !!v && v.tab !== TAB && Date.now() - (+v.at || 0) < 10000; };
function beat(on){ beatAt = Date.now(); if (on && !closing) store.set(LKEY, {tab:TAB, at:beatAt}); else if ((liveRec() || {}).tab === TAB) store.set(LKEY, null); }
function persist(){
  const s = {g:g ? snap(g) : null, local:L ? lsnap(L) : null};
  ses.set(TKEY, s);
  const cur = store.get(KEY, null), o = cur && typeof cur === 'object' ? cur : {};
  o.pref = PREF;
  if (g || L) { o.g = s.g; o.local = s.local; beat(true); }
  else if ((liveRec() || {}).tab === TAB || !ownedElsewhere()) { o.g = null; o.local = null; beat(false); }
  store.set(KEY, o);
}
function loadClock(x, s){ mkClock(x); if (x.clk && s && typeof s === 'object') { try { x.clk.load(s, !x.result); } catch(e){} if (x.result) x.clk.stop(); } }
function fromSnap(s){
  if (!s || typeof s !== 'object' || !(CODE.test(s.code) || QCODE.test(s.code)) || !PIDRE.test(s.pid)) return null;
  const kind = s.kind === '960' || s.kind === 'vx' ? s.kind : 'std', variant = kind === 'vx' ? s.variant : null;
  if (kind === 'vx' && !vxOk(variant)) return null;
  const K = {kind, variant, n960:kind === '960' ? int(s.n960, 0, 959) || 0 : null};
  const r = replayK(K, Array.isArray(s.moves) ? s.moves.slice(0, MAXPLY) : []);
  const bot = s.bot && typeof s.bot === 'object' ? {name:clean(s.bot.name, MAXN) || 'bot', elo:int(s.bot.elo, 100, 3500) || 1200, hue:int(s.bot.hue, 0, 359) || 0} : null;
  const x = mkGame({code:s.code, pid:s.pid, kind, variant, n960:K.n960, seed:int(s.seed, 0, 4294967295) || 0, bot, botC:bot ? (s.botC === 'w' ? 'w' : 'b') : null,
    q:!!s.q, started:!!s.started, movers:Array.isArray(s.movers) ? s.movers.slice(0, r.moves.length).map(c => c === 'b' ? 'b' : 'w') : [], turns:int(s.turns, 0, MAXPLY) || 0,
    why:s.why === 'nocap' ? 'nocap' : 'nobody', vxWhy:typeof s.vxWhy === 'string' ? s.vxWhy.slice(0, 80) : null, vxEnd:cleanRes(s.vxEnd), prevCp:Number.isFinite(s.prevCp) ? s.prevCp : null,
    bdecl:int(s.bdecl, 0, MAXPLY), expect:PIDRE.test(s.expect || '') ? s.expect : null, expectBy:typeof s.expectBy === 'string' ? s.expectBy.slice(0, 200) : null, host:!!s.host, n:int(s.n, 0, 1e6) || 0, role:['w', 'b', 'spec'].includes(s.role) ? s.role : null,
    seat:cleanSeat(s.seat) || {w:null, b:null}, hostPid:PIDRE.test(s.hostPid || '') ? s.hostPid : null, tc:validTc(s.tc), moves:r.moves, G:r.G, rep:s.rep || null,
    offer:s.offer === 'draw' || s.offer === 'rematch' ? s.offer : null, oat:int(s.oat, 0, MAXPLY), decl:int(s.decl, 0, MAXPLY), result:cleanRes(s.result),
    chat:Array.isArray(s.chat) ? s.chat.slice(-5) : [], log:Array.isArray(s.log) ? s.log.slice(-60) : [], seen:s.seen && typeof s.seen === 'object' ? s.seen : {},
    ended:s.ended && typeof s.ended === 'object' ? s.ended : {}, t0:s.t0 || Date.now(), orient:s.orient === 'b' ? 'b' : 'w', names:Object.assign({w:'', b:''}, s.names), seq:+s.seq || 0,
    confirmed:false, resync:true});
  loadClock(x, s.clock);
  return x;
}
function fromLsnap(s){
  if (!s || typeof s !== 'object') return null;
  const r = replay(Array.isArray(s.moves) ? s.moves.slice(0, MAXPLY) : []);
  const x = {G:r.G, moves:r.moves, tc:validTc(s.tc), clk:null, user:s.user === 'b' ? 'b' : 'w', flip:s.flip !== false, orient:s.orient === 'b' ? 'b' : 'w',
    result:cleanRes(s.result), gid:typeof s.gid === 'string' ? s.gid.slice(0, 40) : 'on-local-' + Date.now().toString(36), t0:s.t0 || Date.now()};
  loadClock(x, s.clock);
  if (x.clk && x.clk.running) x.clk.pause();   // a game on this device waits while nobody is looking
  return x;
}
function hashCode(){ const h = location.hash.slice(1); return h.startsWith('online-') ? parseCode(h.slice(7)) : null; }
function setHash(){
  if (mode !== 'online') return;
  const want = g && CODE.test(g.code) ? '#online-' + g.code : '#online';
  if (location.hash === want) return;
  const own = location.hash.startsWith('#online'), st = Object.assign({}, history.state, {lx:'online'});
  try { history[own ? 'replaceState' : 'pushState'](st, '', want); } catch(e){ try { history.replaceState(st, '', want); } catch(e2){} }
}

/* ---------- clocks on screen ---------- */
function tick(x){
  if (x !== active() || !(mode === 'online' || (mode === 'vx' && isVx(x)))) return;
  paint(x);
  const k = x.clk; if (!k || !k.running) return;
  const side = k.side, mine = L ? true : g.role === side; if (!mine) return;
  const ms = k.remaining(side);
  if (!x.lowSaid && ms < CLK.low(k.base)) { x.lowSaid = true; snd('low'); }
  if (ms < 10000) { const s = Math.ceil(ms / 1000); if (s !== x.tickSec) { x.tickSec = s; if (s > 0) snd('tick'); } } else x.tickSec = null;
}
function paint(x){
  const k = x && x.clk;
  (isVx(x) ? [...document.querySelectorAll('#ol-vx .ol-pl')] : BARS()).forEach(el => {
    const ck = el.querySelector('.pb-clk'); if (!k || ck.hidden) return;
    const side = el.dataset.side, ms = k.remaining(side), t = CLK.fmt(ms), tx = ck.lastChild;
    if (tx.textContent !== t) tx.textContent = t;
    ck.classList.toggle('on', k.running && k.side === side);
    ck.classList.toggle('low', ms < CLK.low(k.base));
    ck.classList.toggle('out', k.flagged === side || (ms <= 0 && k.side === side && !k.running && !!(x.result || x === g && g.flagAt)));
  });
}

/* ---------- markup ---------- */
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7" cy="11" r="2.2"/><path d="M4.4 20c0-2.8.9-4.8 2.6-5.9 1.7 1.1 2.6 3.1 2.6 5.9z"/><circle cx="17" cy="11" r="2.2"/><path d="M14.4 20c0-2.8.9-4.8 2.6-5.9 1.7 1.1 2.6 3.1 2.6 5.9z"/><path d="M9.6 6.2a3.8 3.8 0 0 1 4.8 0"/><path d="M7.7 3.9a6.8 6.8 0 0 1 8.6 0"/></svg>';
const I_INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>';
const PAWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="3.2" fill="currentColor"/><path d="M8.6 11.2h6.8l-1.3 2.4c2.2 1.6 3.3 3.9 3.3 6.4H6.6c0-2.5 1.1-4.8 3.3-6.4z" fill="currentColor"/></svg>';
const END_IC = {
  win:'<svg class="eic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5.5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3.2 4.2M16 6h3a3 3 0 0 1-3.2 4.2"/><path d="M12 13.5V17"/><path d="M8.5 20.5h7l-.6-3.5H9.1z"/></svg>',
  loss:'<svg class="eic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5v3M10.5 5h3"/><circle cx="12" cy="9.2" r="2.4"/><path d="M8.8 20.5c0-3.5 1-6.2 3.2-7.8 2.2 1.6 3.2 4.3 3.2 7.8z" transform="rotate(-28 12 15)"/><path d="M4 21h16"/></svg>',
  draw:'<svg class="eic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 9h14M5 15h14"/></svg>',
  abort:'<svg class="eic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m8.5 8.5 7 7M15.5 8.5l-7 7"/></svg>'
};
const mascot = (pose, n) => window.MASCOT ? MASCOT(pose, n) : PAWN;
const qtcLabel = ([m, i]) => `${m}+${i}`, qtcAria = ([m, i]) => `${m} minute${m === 1 ? '' : 's'}${i ? ` plus ${i} second${i > 1 ? 's' : ''} per move` : ''}`;
const panel = document.createElement('section');
panel.className = 'sheet'; panel.id = 'online-panel'; panel.hidden = true; panel.setAttribute('aria-labelledby', 'ol-h');
panel.innerHTML = `
  <div class="hd"><div class="eyebrow" id="ol-eye">Play a friend</div><h2 class="players" id="ol-h">Online</h2></div>
  <div id="ol-lobby">
    <p class="ol-note" id="ol-note" hidden>${I_INFO}<span>Live players need the claude.ai version of Lucena Chess. Here, Play gives you a human-like bot, or you can play a friend on this device.</span></p>
    <p class="status think" id="ol-conn" hidden>Connecting…</p>
    <div class="ol-playc" id="ol-playc">
      <div class="ol-ph"><h3 id="ol-play-h">Play online</h3><span class="ol-count" id="ol-count"></span></div>
      <p class="ol-psub">One tap and we find you an opponent near your level. No codes.</p>
      <div class="ol-qtc" role="group" aria-label="Time control">${QTC.map(t => `<button type="button" data-qtc="${t[0] * 60}+${t[1]}" aria-pressed="false" aria-label="${qtcAria(t)}">${qtcLabel(t)}</button>`).join('')}</div>
      <div class="seg ol-qmode" role="group" aria-label="Game type"><button type="button" data-qmode="std" aria-pressed="false">Standard</button><button type="button" data-qmode="960" aria-pressed="false">Chess960</button><button type="button" data-qmode="vx" aria-pressed="false" aria-controls="ol-vpick" aria-expanded="false">Variant…</button></div>
      <div class="ol-vpick" id="ol-vpick" hidden>
        <label class="sr" for="ol-vq">Search variants</label><input class="ol-in" id="ol-vq" type="search" placeholder="Search variants" autocomplete="off" spellcheck="false">
        <div class="ol-vlist" id="ol-vlist" role="group" aria-label="Variants"></div>
      </div>
      <button class="btn primary ol-play" type="button" id="ol-play">Play</button>
    </div>
    <div class="ol-sec ol-friend" id="ol-create">
      <h3 id="ol-create-h">Play a friend</h3>
      <label class="ol-field" id="ol-namef"><span class="lbl2">Your name (shown to your friend)</span><input class="ol-in" id="ol-name" maxlength="${MAXN}" autocomplete="nickname" spellcheck="false"></label>
      <div id="ol-tc"></div>
      <div class="row2"><span class="lbl2">You play</span><div class="seg" role="group" aria-label="Your colour">
        <button type="button" data-ocol="w" aria-pressed="false">White</button><button type="button" data-ocol="b" aria-pressed="false">Black</button><button type="button" data-ocol="r" aria-pressed="false">Random</button></div></div>
      <label class="tog" id="ol-flipf"><input type="checkbox" id="ol-flip"> Turn the board after each move</label>
      <div class="row2"><button class="btn primary" type="button" id="ol-go">Create a game</button><button class="btn" type="button" id="ol-local-go">Play on this device</button></div>
    </div>
    <div class="ol-sec" id="ol-joinbox">
      <h3><label for="ol-code">Join with a code</label></h3>
      <form class="ol-joinf" id="ol-joinf" autocomplete="off"><input class="ol-in" id="ol-code" placeholder="e.g. knight-427" spellcheck="false" autocapitalize="off" maxlength="80"><button class="btn primary" type="submit">Join</button></form>
      <p class="lbl2 bad ol-msg" id="ol-msg" role="status"></p>
    </div>
    <div class="ol-sec" id="ol-openbox">
      <h3 id="ol-open-h">Open games</h3>
      <ul class="ol-games" id="ol-games" aria-labelledby="ol-open-h"></ul>
    </div>
  </div>
  <div id="ol-search" hidden>
    <div class="ol-waitbox ol-searchbox">
      <div class="ol-ponder" aria-hidden="true">${mascot('think', 132)}</div>
      <p class="ol-wt" id="ol-qst" role="status">Finding an opponent…</p>
      <p class="ol-qmeta" id="ol-qmeta"></p>
      <p class="lbl2 ol-qlive"><span id="ol-qn"></span> · <span id="ol-qt" role="timer" aria-label="Time searching"></span></p>
      <button class="btn" type="button" id="ol-qcancel">Cancel</button>
    </div>
  </div>
  <div id="ol-vxstub" hidden>
    <div class="ol-waitbox">
      <div class="ol-ponder sm" aria-hidden="true">${mascot('wave', 96)}</div>
      <p class="ol-wt" id="ol-vxs-t"></p>
      <p class="ol-help" id="ol-vxs-s"></p>
      <div class="ol-row" id="ol-vxs-a"></div>
    </div>
  </div>
  <div id="ol-wait" hidden>
    <div class="ol-waitbox">
      <div class="ol-pulse" aria-hidden="true">${PAWN}</div>
      <p class="ol-wt" role="status">Waiting for your friend<span class="ol-dots" aria-hidden="true"></span></p>
      <div class="ol-codebox"><span class="lbl2">Game code</span><b class="ol-code" id="ol-wcode"></b><span class="lbl2" id="ol-wtc"></span></div>
      <p class="ol-help">Your friend needs Lucena Chess on claude.ai: share it with them first (Share, at the top of the page), then send them this code. They open the Online tab and join with it.</p>
      <div class="ol-row"><button class="btn primary" type="button" id="ol-copy">Copy invite</button><button class="btn" type="button" id="ol-copycode">Copy code</button></div>
      <p class="ol-help" id="ol-link" hidden></p>
      <button class="btn" type="button" id="ol-cancel">Cancel game</button>
    </div>
  </div>
  <div id="ol-game" hidden>
    <p class="status" id="ol-status" aria-live="polite"></p>
    <p class="ol-sub" id="ol-sub" hidden></p>
    <p class="ol-botnote" id="ol-botnote" hidden></p>
    <div class="ol-end" id="ol-end" hidden></div>
    <div class="ol-offer" id="ol-offer" hidden></div>
    <div class="moves" id="ol-moves"></div>
    <div class="chat ol-chat" id="ol-chat">
      <div class="chatlog" id="ol-log" aria-label="Chat"></div>
      <form class="ol-say" id="ol-say" autocomplete="off"><label class="sr" for="ol-msgin">Message</label><input class="ol-in" id="ol-msgin" maxlength="${MAXT}" placeholder="Say something nice" spellcheck="true"><button class="btn" type="submit">Send</button></form>
    </div>
    <label class="tog ol-ltog" id="ol-flipg"><input type="checkbox" id="ol-flip2"> Turn the board after each move</label>
    <div class="actions" id="ol-acts"></div>
  </div>`;
const barHTML = id => `<div class="pbar ol-bar" id="${id}" hidden><span class="pb-av"></span><div class="pb-who"><div class="pb-n"></div><div class="pb-cap" role="img"></div></div><div class="pb-clk" role="timer" hidden><span class="sr"></span><span class="t"></span></div></div>`;
/* the bars live in the page only while Online is open, so other pages (and their tests) never meet a second .pbar */
const BAR_EL = ['ol-top', 'ol-bot'].map(id => { const t = document.createElement('template'); t.innerHTML = barHTML(id); return t.content.firstElementChild; });
const BARS = () => BAR_EL;
function mountBars(on){
  const f = $('frame'); if (!f) return;
  if (on) { if (!BAR_EL[0].isConnected) f.before(BAR_EL[0]); if (!BAR_EL[1].isConnected) f.after(BAR_EL[1]); }
  else BAR_EL.forEach(el => { el.hidden = true; el.remove(); });
}
function build(){
  if ($('online-panel')) return;
  $('stage').appendChild(panel);
  const P = window.CLK ? CLK.PRESETS : [];
  const tb = (tc, g) => `<button type="button" class="ol-tcb" data-otc="${tc ? tc.base + '+' + tc.inc : 'none'}" aria-pressed="false" aria-label="${tc ? `${g} ${tc.base / 60} minute${tc.base === 60 ? '' : 's'}${tc.inc ? ` plus ${tc.inc} second${tc.inc > 1 ? 's' : ''} per move` : ''}` : 'No clock'}">${tcLabel(tc)}</button>`;
  $('ol-tc').innerHTML = P.length ? `<div class="ol-tcpick" role="group" aria-labelledby="ol-tc-l"><div class="ol-tc-hd"><span class="lbl2" id="ol-tc-l">Time control</span>${tb(null)}</div>
    <div class="ol-tc-grid">${P.map(({g, list}) => `<span class="ol-tc-g">${g}</span>${list.map(([m, i]) => tb({base:m * 60, inc:i}, g)).join('')}${'<span></span>'.repeat(3 - list.length)}`).join('')}</div></div>` : '';
  wire();
}

/* ---------- render ---------- */
function render(){
  if (!$('online-panel')) return;
  const v = viewOf(), pre = v === 'lobby' || v === 'wait' || v === 'search' || v === 'vxgame';
  $('ol-lobby').hidden = v !== 'lobby'; $('ol-wait').hidden = v !== 'wait'; $('ol-game').hidden = v !== 'game' && v !== 'local';
  $('ol-search').hidden = v !== 'search'; $('ol-vxstub').hidden = v !== 'vxgame';
  if (v === 'lobby') renderLobby(); else if (v === 'wait') renderWait(); else if (v === 'search') renderSearch(); else if (v === 'vxgame') renderStub(); else renderGame();
  if (mode === 'online') {
    $('stage').classList.toggle('ol-pre', pre);
    $('typed').hidden = !((v === 'local' && !L.result) || (v === 'game' && isPlayer() && !g.result));
    const x = pre ? null : active();
    if (!B.G || B.onMove !== onBoardMove || (x && B.G !== x.G)) return bind();
    const sig = [B.G.fen(), B.orient, JSON.stringify(B.last), canMoveNow()].join('|');
    if (sig !== bsig) { bsig = sig; renderBoard(); }
    renderBars();
  }
}
function renderLobby(){
  $('ol-eye').textContent = 'Play online';
  $('ol-h').textContent = 'Online';
  const none = cap === 'none', live = cap === 'room';
  $('ol-note').hidden = !none; $('ol-conn').hidden = cap !== 'wait';
  $('ol-create-h').textContent = none ? 'Play a friend on this device' : 'Play a friend';
  renderPlay();
  $('ol-namef').hidden = !live || !!myName || !!(acct && acct.name); $('ol-go').hidden = !live; $('ol-joinbox').hidden = none; $('ol-openbox').hidden = !live;
  $('ol-flipf').hidden = !none;
  const lg = $('ol-local-go'); lg.textContent = none ? 'Start' : 'Play on this device'; lg.classList.toggle('primary', none);
  $('ol-go').disabled = !live;
  if (document.activeElement !== $('ol-name')) { $('ol-name').value = PREF.name || ''; $('ol-name').placeholder = myName || 'Friend'; }
  $('ol-flip').checked = !!PREF.flip;
  panel.querySelectorAll('[data-ocol]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ocol === PREF.col));
  panel.querySelectorAll('[data-otc]').forEach(b => { const [x, y] = b.dataset.otc.split('+').map(Number); b.setAttribute('aria-pressed', sameTc(PREF.tc, b.dataset.otc === 'none' ? null : {base:x, inc:y})); });
  $('ol-msg').textContent = joinMsg;
  renderGames();
}
function adsOf(){
  const out = [];
  for (const p of lobby) {
    const a = p.presence && p.presence.lc; if (!a || typeof a !== 'object' || a.v !== V || p.sameTab) continue;
    const code = typeof a.code === 'string' && CODE.test(a.code) ? a.code : null; if (!code || (g && g.code === code)) continue;
    resolve(p.by);
    out.push({code, tc:validTc(a.tc), color:a.color === 'b' ? 'b' : 'w', name:(p.by && names[p.by]) || clean(a.name, MAXN) || 'Friend', mine:!!p.isMe, by:p.by});
  }
  return out;
}
function renderGames(){
  const ul = $('ol-games'); if (!ul || viewOf() !== 'lobby' || cap !== 'room') return;
  const ads = adsOf();
  const html = ads.length ? ads.map(a => `<li class="ol-gcard">${avHTML(a.name, a.by ? avs[a.by] : '')}<div class="ol-gi"><span class="nm">${esc(a.name)}${a.mine ? ' <span class="lbl2">(you, another tab)</span>' : ''}</span>
      <span class="mt">${esc(tcName(a.tc))} · you play ${CN[other(a.color)]} · <span class="ol-c">${esc(a.code)}</span></span></div>
      <button class="btn primary" type="button" data-join="${esc(a.code)}" aria-label="Join ${esc(a.name)}'s game, ${esc(tcName(a.tc))}, you play ${CN[other(a.color)]}">Join</button></li>`).join('')
    : `<li class="ol-empty">No open games right now. Create one, or ask your friend for their code.</li>`;
  if (ul.dataset.h !== html) { ul.dataset.h = html; ul.innerHTML = html; }
}
const botAv = b => `<span class="ol-av ol-avbot" aria-hidden="true">${window.HUMAN ? HUMAN.avatar(b.hue) : '<b>B</b>'}</span>`;
const acAv = c => {
  if (!window.ACCT || !ACCT.av || L || !g) return '';
  const a = c === g.role && isPlayer() ? acct : g.acs && g.acs[c];
  return a && a.av ? `<span class="ol-av ol-avac" aria-hidden="true">${ACCT.av(a.av, 40, a.name || a.h)}</span>` : '';
};
function avHTML(name, url){
  const i = esc((String(name || '?').trim()[0] || '?').toUpperCase());
  return `<span class="ol-av" aria-hidden="true">${url ? `<img src="${esc(url)}" alt="" onerror="this.remove()">` : ''}<b>${i}</b></span>`;
}
/* the page's own address when it is the top page; inside the claude.ai frame, the artifact address if the referrer carries it */
function shareBase(){
  let top = false; try { top = window.top === window; } catch(e){}
  if (top) return /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
  const r = String(document.referrer || '').split('#')[0];
  return /^https:\/\/claude\.ai\/[^?#]*artifact[^?#]*\/[\w-]{6,}$/i.test(r) && r.length < 300 ? r : '';
}
let vpOpen = false;
function renderPlay(){
  const tk = `${PREF.qtc.base}+${PREF.qtc.inc}`;
  panel.querySelectorAll('[data-qtc]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.qtc === tk)));
  panel.querySelectorAll('[data-qmode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.qmode === PREF.qmode)));
  const vb = panel.querySelector('[data-qmode="vx"]');
  vb.textContent = PREF.qmode === 'vx' ? `Variant: ${vxName(PREF.qvar)}` : 'Variant…'; vb.setAttribute('aria-expanded', String(vpOpen));
  $('ol-vpick').hidden = !vpOpen;
  $('ol-count').textContent = cap === 'room' ? countText() : '';
  $('ol-play').setAttribute('aria-label', `Play online: ${modeName(PREF.qmode, PREF.qvar)}, ${tcName(PREF.qtc)}`);
  if (vpOpen) renderVlist();
}
function renderVlist(){
  const q = $('ol-vq').value.trim().toLowerCase(), ids = (window.VX ? VX.ORDER : []).filter(id => vxOk(id) && (!q || vxName(id).toLowerCase().includes(q) || id.includes(q)));
  const h = ids.length ? ids.map(id => `<button type="button" data-ovar="${esc(id)}" aria-pressed="${PREF.qmode === 'vx' && PREF.qvar === id}">${esc(vxName(id))}</button>`).join('') : '<p class="lbl2">No variant matches that search.</p>';
  const el = $('ol-vlist'); if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
}
function renderSearch(){
  const q = Q || (g && g.q && !g.started ? lastQ : null);
  if ($('online-panel') && viewOf() === 'search' && q) {
    $('ol-eye').textContent = 'Play online'; $('ol-h').textContent = 'Online';
    const st = g && g.q ? 'Opponent found. Starting…' : 'Finding an opponent…';
    if ($('ol-qst').textContent !== st) $('ol-qst').textContent = st;
    $('ol-qmeta').textContent = `${modeName(q.mode, q.variant)} · ${tcName(q.tc)}`;
    $('ol-qn').textContent = countText(); $('ol-qt').textContent = elapsed();
  }
  STRIP.querySelectorAll('.ol-qt').forEach(el => { el.textContent = elapsed(); });
  STRIP.querySelectorAll('.ol-qn').forEach(el => { el.textContent = countText(); });
}
function renderStub(){
  const run = !g.result && isPlayer();
  $('ol-eye').textContent = `Online · ${tcName(g.tc)}`; $('ol-h').textContent = vxName(g.variant);
  $('ol-vxs-t').textContent = run ? `Your ${vxName(g.variant)} game is on the Variants page.` : `Your ${vxName(g.variant)} game is over.`;
  $('ol-vxs-s').textContent = `${g.bot ? `Against ${g.bot.name}, a human-like bot.` : `Against ${oppName()}.`}${g.result ? ' ' + resultText(g.result, isPlayer() ? g.role : null, nmOnline) : ''}`;
  const h = `<button class="btn primary" type="button" data-oa="gotovx">${run ? 'Go to the game' : 'See the board'}</button>${run ? '' : '<button class="btn" type="button" data-oa="leave">Leave</button>'}`;
  const a = $('ol-vxs-a'); if (a.dataset.h !== h) { a.dataset.h = h; a.innerHTML = h; }
}
function renderWait(){
  $('ol-eye').textContent = `Online · ${tcName(g.tc)}`; $('ol-h').textContent = 'New game';
  $('ol-wcode').textContent = g.code;
  $('ol-wtc').textContent = `${tcName(g.tc)} · you play ${CN[g.role]}`;
  const link = shareBase() ? `${shareBase()}#online-${g.code}` : '';
  $('ol-link').hidden = !link; $('ol-link').textContent = link ? `Or send this link: ${link}` : '';
}
function statusOf(){
  if (L) {
    const t = L.G.turn();
    if (L.result) return [resultText(L.result, L.user, c => c === L.user ? 'You' : 'Your friend'), L.result.r === '*' ? 'info' : resOf(L.result.r, L.user) === 'win' ? 'good' : resOf(L.result.r, L.user) === 'loss' ? 'bad' : 'info'];
    return [`${CN[t]} to move${L.G.in_check() ? ', in check' : ''}${t === L.user ? ' (you)' : ' (your friend)'}.`, 'info'];
  }
  if (g.result) return [resultText(g.result, isPlayer() ? g.role : null, nmOnline), g.result.r === '*' || !isPlayer() ? 'info' : resOf(g.result.r, g.role) === 'win' ? 'good' : resOf(g.result.r, g.role) === 'loss' ? 'bad' : 'info'];
  if (!nr && !g.bot && !(g.oppSeen && lostAt && Date.now() - lostAt < 4000)) return g.oppSeen ? ['Reconnecting…', 'alt'] : ['Connecting to the game…', 'think'];
  if (!g.bot && !conn && downAt && Date.now() - downAt > 4000) return ['Reconnecting…', 'alt'];
  if (!g.host && !g.hostPid) return [`Joining ${g.code}…`, 'think'];
  if (!g.role) return ['Waiting for a seat…', 'think'];
  const t = g.G.turn();
  if (g.role === 'spec') return [`You are watching. ${CN[t]} to move.`, 'info'];
  if (!g.confirmed) return ['Rejoining the game…', 'think'];
  if (g.flagAt) return [`${oppName()}'s time is up.`, 'alt'];
  if (g.goneSaid) return [`${oppName()} disconnected.`, 'alt'];
  if (t === g.role) return [g.G.in_check() ? 'Check! Your move.' : g.moves.length < 2 ? `Your move. You have ${CN[g.role]}.` : 'Your move.', 'good'];
  return [g.bot ? `${oppName()} is thinking…` : `Waiting for ${oppName()}…`, 'think'];
}
function subOf(){
  if (L || !g || g.result || !isPlayer()) return '';
  const now = Date.now();
  if (g.flagAt) return now - g.flagAt < GRACE ? 'Waiting for their clock to report…' : 'They have not reported it. You can claim the win.';
  if (g.goneSaid && nr && conn) { const s = Math.ceil((AWAY - goneFor()) / 1000); return s > 0 ? `If they do not come back in ${s} s, you can claim the win or abort.` : 'They have been away for a minute. Claim the win, abort, or keep waiting.'; }
  return '';
}
function renderStatus(){
  if (!$('online-panel') || !['game', 'local'].includes(viewOf())) return;
  const [t, k] = statusOf(), st = $('ol-status');
  if (st.textContent !== t) st.textContent = t;
  if (st.className !== 'status ' + k) st.className = 'status ' + k;
  const sub = subOf(), sb = $('ol-sub'); sb.hidden = !sub; if (sb.textContent !== sub) sb.textContent = sub;
  renderActs();
}
function renderGame(){
  const x = active(), G = x.G, me = L ? null : isPlayer() ? g.role : null;
  $('ol-eye').textContent = L ? `On this device · ${tcName(L.tc)}` : `Online · ${tcName(g.tc)}${g.kind === '960' ? ` · Chess960 #${g.n960}` : ''}${g.n > 1 ? ` · game ${g.n}` : ''}${g.bot ? ' · vs a bot' : g.q ? '' : ' · ' + g.code}${g.role === 'spec' ? ' · watching' : ''}`;
  const side = c => `<span class="side"><i class="chip ${c}"></i>${esc(L ? nameOf(c) : nameOf(c))}${!L && g.bot && c === g.botC ? ' <span class="ol-bot">BOT</span>' : ''}</span>`;
  const bn = $('ol-botnote'), bt = !L && g.bot ? botNote() : ''; bn.hidden = !bt; if (bn.textContent !== bt) bn.textContent = bt;
  const hh = `${side('w')}<span class="res">vs</span>${side('b')}`; if ($('ol-h').innerHTML !== hh) $('ol-h').innerHTML = hh;
  renderStatus();
  /* end card */
  const r = x.result, end = $('ol-end');
  if (r) {
    const pov = L ? L.user : me, res = r.r === '*' ? 'abort' : pov ? resOf(r.r, pov) : r.r === '1/2-1/2' ? 'draw' : 'win';
    const ttl = r.r === '*' ? 'Game aborted' : !pov ? (r.r === '1/2-1/2' ? 'Draw' : `${CN[r.r === '1-0' ? 'w' : 'b']} won`) : {win:'You won', loss:'You lost', draw:'Draw'}[res];
    const why = r.r === '*' ? 'No result is recorded.' : r.why === 'time' && r.r === '1/2-1/2' ? 'Time ran out, but the other side could not mate.' : (WHY[r.why] || '').replace(/^by /, 'By ').replace(/^on /, 'On ');
    const saved = pov && r.r !== '*' && window.HX ? '<button class="ol-link" type="button" data-go="games">Saved to Your games →</button>' : '';
    const h = `${END_IC[res === 'loss' ? 'loss' : res === 'draw' ? 'draw' : res === 'abort' ? 'abort' : 'win']}<div class="ol-et"><b>${ttl}</b><span>${esc(why)}</span>${saved}</div>`;
    end.className = 'ol-end ' + res; if (end.innerHTML !== h) end.innerHTML = h; end.hidden = false;
  } else end.hidden = true;
  /* offers */
  const off = $('ol-offer'), oh = L ? '' : offerHTML();
  off.hidden = !oh; if (off.dataset.h !== oh) { off.dataset.h = oh; off.innerHTML = oh; }
  /* moves */
  const ms = $('ol-moves'), lg = historyLog(G, me), mh = lg.length ? scoresheet(lg, {cur:lg.length - 1}) : `<div class="empty">${L ? 'White moves first. Pass the device after each move.' : me ? (me === 'w' ? 'You have White. Make the first move.' : `${esc(oppName())} has White and moves first.`) : 'No moves yet.'}</div>`;
  if (ms.dataset.h !== mh) { ms.dataset.h = mh; ms.innerHTML = mh; ms.scrollTop = ms.scrollHeight; }
  $('ol-chat').hidden = !!L;
  $('ol-flipg').hidden = !L; if (L) $('ol-flip2').checked = !!L.flip;
  renderChat(); renderActs();
}
function offerHTML(){
  let oh = '';
  if (g && isPlayer()) {
    const o = oppS(), r = g.result;
    if (!r && o && o.offer === 'draw' && standing(o.oat, other(g.role)) && g.decl !== o.oat) oh = `<span>${esc(oppName())} offers a draw.</span><button class="btn primary" type="button" data-oa="accept">Accept</button><button class="btn" type="button" data-oa="decline">Decline</button>`;
    else if (!r && g.offer === 'draw' && standing(g.oat, g.role)) oh = `<span>You offered a draw. Waiting for ${esc(oppName())}…</span>`;
    else if (r && o && o.offer === 'rematch' && g.offer !== 'rematch') oh = `<span>${esc(oppName())} wants a rematch, with colours swapped.</span><button class="btn primary" type="button" data-oa="rematch">Accept rematch</button>`;
    else if (r && g.offer === 'rematch' && !g.bot) oh = o ? `<span>Rematch offered. Waiting for ${esc(oppName())}…</span>` : `<span>${esc(oppName())} has left, so a rematch is not possible.</span>`;
  }
  return oh;
}
function renderChat(){
  if (!g || L) return;
  if (isVx(g)) return renderVx();
  $('ol-say').hidden = !isPlayer() || !!g.bot;
  const log = $('ol-log'), items = g.log.slice(-60);
  const h = items.length ? items.map(m => m.s ? `<div class="cmsg sys"><div class="cb">${esc(m.t)}</div></div>`
    : `<div class="cmsg${m.me ? ' me' : ''}">${avHTML(m.me ? 'You' : m.n, '')}<div class="cb"><span class="cm">${esc(m.me ? 'You' : m.n)}</span>${esc(m.t)}</div></div>`).join('')
    : `<p class="empty">${g.bot ? 'The bot does not chat, apart from a gg at the end.' : isPlayer() ? `Chat with ${g.q ? 'your opponent' : 'your friend'} here.` : 'The players have not chatted yet.'}</p>`;
  if (log.dataset.h !== h) { const end = log.scrollHeight - log.scrollTop - log.clientHeight < 30; log.dataset.h = h; log.innerHTML = h; if (end) log.scrollTop = log.scrollHeight; }
}
function actsHTML(vx){
  const b = (k, t, cls, dis, lbl) => `<button class="btn${cls ? ' ' + cls : ''}" type="button" data-oa="${k}"${dis ? ' disabled' : ''}${lbl ? ` aria-label="${esc(lbl)}"` : ''}>${t}</button>`;
  const A = armed && armed.k, hold = (k, t, sure) => A === k ? b(k, sure, 'warn') : b(k, t);
  let h = '';
  if (L) {
    const t = L.G.turn();
    if (!L.result) h = (L.moves.length < 2 ? b('abort', 'Abort') : hold('resign', `Resign (${CN[t]})`, `Confirm: ${CN[t]} resigns`) + hold('draw', 'Agree a draw', 'Confirm the draw'));
    else h = b('again', 'New game', 'primary', false, 'New game, colours swapped') + (canReview() ? b('review', 'Review game') : '');
    h += b('flip', 'Flip', '', false, 'Flip the board') + '<span class="sp"></span>' + (L.result || L.moves.length < 2 ? b('leave', 'Leave') : hold('leave', 'Leave', 'Leave this game?'));
  } else if (g) {
    if (isPlayer()) {
      const c = claimable(), o = oppS(), can = !!o || !!g.bot;
      if (c) h += b('claim', 'Claim win', 'primary') + (c === 'abandon' ? b('abort2', 'Abort') : '');
      if (!g.result && seatedBoth()) {
        if (turnsOf(g) < 2) h += b('abort', 'Abort');
        else h += hold('resign', 'Resign', 'Confirm resign') + (g.offer === 'draw' && standing(g.oat, g.role) ? b('draw', 'Draw offered', '', true) : g.bot && g.bdecl === g.moves.length ? b('draw', 'Draw declined', '', true) : b('draw', 'Offer draw'));
      }
      if (g.result) {
        h += g.offer === 'rematch' && !g.bot ? b('rematch', 'Rematch offered', '', true) : b('rematch', o && o.offer === 'rematch' ? 'Accept rematch' : 'Rematch', 'primary', !can, can ? 'Rematch with colours swapped' : `Rematch: ${g.q ? 'your opponent' : 'your friend'} has left`);
        if ((g.q || g.bot) && lastQ) h += b('newopp', 'New opponent');
      }
    }
    if (!vx) h += b('flip', 'Flip', '', false, 'Flip the board');
    h += '<span class="sp"></span>' + (isPlayer() && !g.result && seatedBoth() && turnsOf(g) >= 2 ? hold('leave', 'Leave', 'Resign and leave') : b('leave', 'Leave'));
  }
  return h;
}
function setActs(el, h, force){
  if (!el || (el.dataset.h === h && !force)) return;
  const f = document.activeElement && el.contains(document.activeElement) ? document.activeElement.dataset.oa : null;
  el.dataset.h = h; el.innerHTML = h;
  if (f) { const n = el.querySelector(`[data-oa="${f}"]`) || el.querySelector('[data-oa="flip"]') || el.querySelector('[data-oa]'); if (n && !n.disabled) n.focus({preventScroll:true}); }
}
function renderActs(force){
  setActs($('ol-acts'), actsHTML(false), force);
  if (g && isVx(g)) setActs($('ol-vxa'), actsHTML(true), force);
}
function renderBars(){
  const x = active(), v = viewOf(), show = mode === 'online' && !!x && v !== 'lobby';
  BARS().forEach(el => { el.hidden = !show; });
  if (!show) return;
  const G = x.G, top = B.orient === 'w' ? 'b' : 'w';
  let M = null; try { M = CLK.play.material(G); } catch(e){}
  BARS().forEach((el, i) => {
    const c = i ? other(top) : top, foe = other(c), me = L ? c === L.user : g.role === c;
    el.dataset.side = c; el.classList.toggle('me', me);
    const nm = L ? (me ? 'You' : 'Friend') : me ? (pname() || 'You') : (g.names[c] || (g.seat[c] ? 'Friend' : 'Waiting…'));
    const here = L || me ? null : !g.seat[c] ? null : g.role === 'spec' ? (g.list || []).some(y => y.peer === g.seat[c].peer) : !g.goneSaid;
    const isBot = !L && !!g.bot && c === g.botC;
    const tag = L ? (me ? '' : 'same device') : me ? (nm === 'You' ? '' : 'you') : isBot ? '' : here === false ? 'away' : here ? 'online' : '';
    const rt = L ? null : isBot ? g.bot.elo : me ? (acct && acct.rating) : g.rs && g.rs[c];
    const av = el.querySelector('.pb-av'), ah = isBot ? botAv(g.bot) : acAv(c) || avHTML(nm, avOf(c)); if (av.dataset.h !== ah) { av.dataset.h = ah; av.innerHTML = ah; }
    const nh = `<i class="chip ${c}"></i><b>${esc(nm)}</b>${isBot ? '<span class="ol-bot">BOT</span>' : here != null ? `<span class="ol-dot${here ? ' on' : ''}" aria-hidden="true"></span>` : ''}<span class="elo">${rt ? rt + (tag ? ' · ' : '') : ''}${tag}</span>`;
    const n = el.querySelector('.pb-n'); if (n.dataset.h !== nh) { n.dataset.h = nh; n.innerHTML = nh; }
    const cap = el.querySelector('.pb-cap');
    if (M) {
      const lost = M.lost[foe], d = c === 'w' ? M.diff : -M.diff;
      const ch = ['p', 'n', 'b', 'r', 'q'].filter(t => lost[t]).map(t => `<span class="cg">${pieceSVG(foe, t).repeat(lost[t])}</span>`).join('') + (d > 0 ? `<span class="pb-d">+${d}</span>` : '');
      if (cap.dataset.h !== ch) { cap.dataset.h = ch; cap.innerHTML = ch; cap.dataset.c = foe; }
      const names2 = ['q', 'r', 'b', 'n', 'p'].filter(t => lost[t]).map(t => `${lost[t]} ${NAMES[t]}${lost[t] > 1 ? 's' : ''}`).join(', ');
      cap.setAttribute('aria-label', `${nm} captured ${names2 || 'nothing'}${d > 0 ? `, up ${d}` : ''}`);
    }
    const ck = el.querySelector('.pb-clk'); ck.hidden = !x.clk; ck.firstChild.textContent = `${nm} clock `;
  });
  paint(x);
}

/* ---------- the online strip on the Variants page ---------- */
const STRIP = document.createElement('div');
STRIP.className = 'ol-vx'; STRIP.id = 'ol-vx'; STRIP.hidden = true;
STRIP.innerHTML = `<div class="ol-vxs" id="ol-vxs"><div class="ol-ponder sm" aria-hidden="true">${mascot('think', 64)}</div><div class="ol-vxst"><b id="ol-vxs-st" role="status"></b><span class="lbl2"><span id="ol-vxs-m"></span> · <span class="ol-qn"></span> · <span class="ol-qt" role="timer" aria-label="Time searching"></span></span></div><button class="btn" type="button" data-q="cancel">Cancel</button></div>
  <div class="ol-vxg" id="ol-vxg"><div class="ol-vxp" id="ol-vxp"></div><p class="ol-botnote" id="ol-vxnote" hidden></p><p class="ol-sub" id="ol-vxsub" hidden></p>
  <div class="ol-offer" id="ol-vxo" hidden></div><div class="ol-vxc" id="ol-vxc" aria-label="Chat" aria-live="polite"></div>
  <form class="ol-say" id="ol-vxsay" autocomplete="off"><label class="sr" for="ol-vxin">Message</label><input class="ol-in" id="ol-vxin" maxlength="${MAXT}" placeholder="Say something nice" spellcheck="true"><button class="btn" type="submit">Send</button></form>
  <div class="actions ol-vxa" id="ol-vxa"></div></div>`;
STRIP.addEventListener('click', e => {
  const a = e.target.closest('[data-oa]'); if (a && !a.disabled) return act(a.dataset.oa);
  if (e.target.closest('[data-q="cancel"]')) cancelSeek('new');
});
STRIP.querySelector('#ol-vxsay').addEventListener('submit', e => { e.preventDefault(); const i = STRIP.querySelector('#ol-vxin'); if (say(i.value)) i.value = ''; });
function ensureStrip(){
  const st = document.getElementById('vx-status'); if (!st) return false;
  if (STRIP.nextElementSibling !== st) st.before(STRIP);
  return true;
}
const vxSide = (x, c) => { try { const V = VX.VARIANTS[x.variant], i = c === 'b' ? 1 : 0; return (V.colorNames && V.colorNames[i]) || CN[c]; } catch(e){ return CN[c]; } };
function renderVx(){
  if (!window.VXUI || !ensureStrip()) return;
  const S = VXUI._S, wait = !!(Q && Q.mode === 'vx' && S.net && S.net.wait && S.id === Q.variant);
  const game = !wait && !!(g && isVx(g) && S.net === NET && S.id === g.variant && S.view === 'game');
  STRIP.hidden = !(wait || game);
  $('ol-vxs').hidden = !wait; $('ol-vxg').hidden = !game;
  if (wait) {
    const st = Q.state === 'match' ? 'Opponent found. Starting…' : 'Finding an opponent…';
    if ($('ol-vxs-st').textContent !== st) $('ol-vxs-st').textContent = st;
    $('ol-vxs-m').textContent = tcName(Q.tc); renderSearch();
  }
  if (!game) return;
  const me = isPlayer() ? g.role : 'w', op = other(me);
  const row = c => {
    const mine = c === me && isPlayer(), bot = g.bot && c === g.botC, nm = mine ? pname() || 'You' : g.names[c] || 'Opponent';
    return `<div class="ol-pl${mine ? ' me' : ''}" data-side="${c}">${bot ? botAv(g.bot) : acAv(c) || avHTML(nm, avOf(c))}<div class="ol-pn"><b>${esc(nm)}</b>${bot ? '<span class="ol-bot">BOT</span>' : ''}<span class="lbl2">${esc(vxSide(g, c))}${mine ? ' · you' : ''}</span></div>`
      + `<div class="pb-clk" role="timer"${g.clk ? '' : ' hidden'}><span class="sr">${esc(nm)} clock </span><span class="t"></span></div></div>`;
  };
  const ph = row(op) + row(me), pe = $('ol-vxp'); if (pe.dataset.h !== ph) { pe.dataset.h = ph; pe.innerHTML = ph; }
  const bt = g.bot ? botNote() : '', bn = $('ol-vxnote'); bn.hidden = !bt; if (bn.textContent !== bt) bn.textContent = bt;
  const sub = subOf(), sb = $('ol-vxsub'); sb.hidden = !sub; if (sb.textContent !== sub) sb.textContent = sub;
  const oh = offerHTML(), off = $('ol-vxo'); off.hidden = !oh; if (off.dataset.h !== oh) { off.dataset.h = oh; off.innerHTML = oh; }
  const items = g.log.slice(-4), ch = items.map(m => `<div class="${m.s ? 'sys' : ''}">${m.s ? '' : `<b>${esc(m.me ? 'You' : m.n)}</b> `}${esc(m.t)}</div>`).join(''), ce = $('ol-vxc');
  ce.hidden = !items.length; if (ce.dataset.h !== ch) { ce.dataset.h = ch; ce.innerHTML = ch; }
  $('ol-vxsay').hidden = !isPlayer() || !!g.bot;
  setActs($('ol-vxa'), actsHTML(true));
  paint(g);
}

/* ---------- wiring ---------- */
async function copyText(t){
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(t); return true; } } catch(e){}
  const back = document.activeElement;
  try { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0';
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); if (back && back.focus) back.focus({preventScroll:true}); return ok; } catch(e){ return false; }
}
const invite = () => `Play chess with me on Lucena Chess! Open the Online tab and join with the code ${g.code} (${tcName(g.tc)}).${$('ol-link').hidden ? '' : ' ' + $('ol-link').textContent.replace(/^Or send this link: /, '')}`;
function wire(){
  panel.addEventListener('click', e => {
    const t = e.target;
    const tq = t.closest('[data-qtc]'); if (tq) { const [x, y] = tq.dataset.qtc.split('+').map(Number); PREF.qtc = {base:x, inc:y}; persist(); return renderPlay(); }
    const qm = t.closest('[data-qmode]');
    if (qm) {
      const k = qm.dataset.qmode;
      if (k === 'vx') { vpOpen = !(vpOpen && PREF.qmode === 'vx'); PREF.qmode = 'vx'; if (!vxOk(PREF.qvar)) PREF.qvar = 'crazyhouse'; } else { PREF.qmode = k; vpOpen = false; }
      persist(); renderPlay(); if (vpOpen) $('ol-vq').focus(); return;
    }
    const ov = t.closest('[data-ovar]'); if (ov && vxOk(ov.dataset.ovar)) { PREF.qvar = ov.dataset.ovar; PREF.qmode = 'vx'; vpOpen = false; persist(); renderPlay(); panel.querySelector('[data-qmode="vx"]').focus(); return; }
    if (t.closest('#ol-play')) return play();
    if (t.closest('#ol-qcancel')) return cancelSeek();
    const tc = t.closest('[data-otc]'); if (tc) { const [x, y] = tc.dataset.otc.split('+').map(Number); PREF.tc = tc.dataset.otc === 'none' ? null : {base:x, inc:y}; persist(); return renderLobby(); }
    const c = t.closest('[data-ocol]'); if (c) { PREF.col = c.dataset.ocol; persist(); return renderLobby(); }
    const j = t.closest('[data-join]'); if (j) return joinCode(j.dataset.join);
    const a = t.closest('[data-oa]'); if (a && !a.disabled) return act(a.dataset.oa);
    if (t.closest('#ol-go')) return create();
    if (t.closest('#ol-local-go')) { if (g && !(isPlayer() && !g.result && seatedBoth())) quit(true); if (!g) startLocal(); else { joinMsg = `Finish or leave your game ${g.code} first.`; render(); } return; }
    if (t.closest('#ol-cancel')) return quit();
    if (t.closest('#ol-copy')) return copyText(invite()).then(ok => toast(ok ? 'Invite copied. Send it to your friend.' : `Copying is blocked here. Your code is ${g.code}.`));
    if (t.closest('#ol-copycode')) return copyText(g.code).then(ok => toast(ok ? `Code ${g.code} copied.` : `Copying is blocked here. Your code is ${g.code}.`));
  });
  $('ol-joinf').addEventListener('submit', e => { e.preventDefault(); joinCode($('ol-code').value); });
  $('ol-vq').addEventListener('input', renderVlist);
  $('ol-vpick').addEventListener('keydown', e => { if (e.key === 'Escape') { vpOpen = false; renderPlay(); panel.querySelector('[data-qmode="vx"]').focus(); } });
  $('ol-code').addEventListener('input', () => { if (joinMsg) { joinMsg = ''; $('ol-msg').textContent = ''; } });
  $('ol-name').addEventListener('input', e => { PREF.name = clean(e.target.value, MAXN); persist(); });
  $('ol-name').addEventListener('change', () => { if (g) pub(); adv = undefined; advertise(); });
  $('ol-flip').addEventListener('change', e => { PREF.flip = e.target.checked; persist(); });
  $('ol-flip2').addEventListener('change', e => { PREF.flip = e.target.checked; if (L) { L.flip = e.target.checked; if (L.flip && !L.result) flipSoon(); } persist(); });
  $('ol-say').addEventListener('submit', e => { e.preventDefault(); const i = $('ol-msgin'); if (say(i.value)) i.value = ''; });
  /* typed moves out of turn get this page's own message */
  document.addEventListener('submit', e => {
    if (mode !== 'online' || !e.target || e.target.id !== 'typed' || canMoveNow()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    toast(!g && !L ? 'Start or join a game first.' : (g && g.result) || (L && L.result) ? 'This game is over.' : g && !isPlayer() ? 'You are watching this game.' : `Wait for ${oppName()} to move.`);
  }, true);
  addEventListener('hashchange', () => { if (mode !== 'online') return; const c = hashCode(); if (c && (!g || g.code !== c) && !leftCodes.has(c)) joinCode(c); });
  const flush = () => { try { if (g || L) persist(); } catch(e){} };
  addEventListener('pagehide', () => { flush(); closing = true; beat(false); });
  addEventListener('pageshow', e => { if (e.persisted) { closing = false; if (g || L) beat(true); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else backAt = Date.now(); });
  setInterval(() => { if ((g || L) && Date.now() - beatAt > 3000) beat(true);
    goneTick();
    if (g && !g.result && isPlayer() && (g.gone || g.flagAt || !conn) && mode === 'online') renderStatus();
    if (g && isVx(g) && !g.result && (g.gone || g.flagAt) && mode === 'vx') renderVx();
    if (g && g.q && !g.started && !g.result && Date.now() - g.t0 > TUNE.match) { quit(true, 'none'); render(); renderVx(); }
    if (Q) qTick(); }, 1000);
  /* the searching timer ticks on the second, whenever the search began */
  setInterval(() => { if (!Q) return; const t = elapsed(); document.querySelectorAll('#ol-qt, #ol-vx .ol-qt').forEach(el => { if (el.textContent !== t) el.textContent = t; }); }, 250);
}

/* ---------- page ---------- */
LX.page('online', {el:'online-panel', stage:true, typed:true, game:true, nav:{label:'Online', icon:ICON},
  enter(){
    build(); mountBars(true); caps();
    const c = hashCode();
    if (c && (!g || g.code !== c) && !leftCodes.has(c)) joinCode(c);
    if (L && L.clk && !L.result && L.moves.length >= 2 && !L.clk.running && !L.clk.done) L.clk.resume();
    setHash(); bind();
  },
  leave(){
    disarm(); clearTimeout(flipT);
    if (L && L.flip && !L.result) L.orient = L.G.turn();
    if (L && L.clk && L.clk.running) { L.clk.pause(); persist(); }
    mountBars(false);
    $('stage').classList.remove('ol-pre');
    if (Q && Q.where === 'online') cancelSeek();
  }});
/* Create account, Log in and Log out (ft/accounts.js): the name, rating and avatar others see follow the account */
LX.on('acct', () => { account().then(() => { if (g && nr) pub(); render(); if (g && isVx(g)) renderVx(); }).catch(() => {}); });
LX.on('mode', d => {
  if (d && d.mode !== 'online') { $('stage').classList.remove('ol-pre'); mountBars(false); }
  if (d && d.mode !== 'vx' && Q && Q.where === 'vx') cancelSeek('new');
  if (d && d.mode === 'vx') renderVx();
});
LX.boot(d => {
  build();
  const s = ses.get(TKEY, null), ls = store.get(KEY, null) || {}, src = s || (ownedElsewhere() ? {} : ls);
  const p = ls.pref || {};
  PREF.tc = p.tc === null ? null : validTc(p.tc) || PREF.tc; PREF.col = ['w', 'b', 'r'].includes(p.col) ? p.col : 'w'; PREF.flip = p.flip !== false; PREF.name = clean(p.name, MAXN);
  const qt = validTc(p.qtc); if (qt && QTC.some(([m, i]) => qt.base === m * 60 && qt.inc === i)) PREF.qtc = qt;
  PREF.qmode = ['std', '960', 'vx'].includes(p.qmode) ? p.qmode : 'std'; PREF.qvar = vxOk(p.qvar) ? p.qvar : 'crazyhouse';
  try { g = fromSnap(src.g); } catch(e){ g = null; }
  if (g && g.q && !g.started) g = null;
  if (g && isVx(g)) try { vxBegin(false); } catch(e){ console.error('[online vx]', e); }
  if (g && g.bot && !g.result && !isVx(g)) setTimeout(botSoon, 400);
  try { L = fromLsnap(src.local); } catch(e){ L = null; }
  if (g && L) L = null;
  if (location.hash.startsWith('#online-') && d && typeof d === 'object' && !d.mode) try { d.mode = 'online'; } catch(e){}
  if (g && !g.bot) caps();
});

/* test and integration hooks */
window.OL = {
  state:() => ({view:viewOf(), cap, code:g && g.code, role:g && g.role, host:g && g.host, n:g && g.n, moves:(L || g) ? (L || g).moves.slice() : [], result:(L || g) && (L || g).result,
    offer:g && g.offer, seat:g && g.seat, gone:g && g.gone, flagAt:g && g.flagAt, confirmed:g && g.confirmed, clk:(L || g) && (L || g).clk ? (L || g).clk.state() : null,
    names:g && g.names, local:!!L, orient:(L || g) && (L || g).orient, log:g ? g.log.slice() : [],
    tc:(L || g) && (L || g).tc, kind:g && g.kind, variant:g && g.variant, n960:g && g.n960, bot:g && g.bot, q:g && g.q, started:g && g.started, why:g && g.why, turns:g && g.turns, thinks:g && g.thinks,
    seek:Q && {id:Q.id, state:Q.state, p:Q.p, mode:Q.mode, variant:Q.variant, tc:Q.tc, where:Q.where}, prevCp:g && g.prevCp}),
  setTime(side, ms){ const x = active(); if (!x || !x.clk) return false; x.clk.set(side, ms); paint(x); return true; },
  forge(patch){ if (!nr || !g) return false; const s = {v:V, pid:g.pid, role:g.role, name:pname(), n:g.n, code:g.code, tc:g.tc, moves:g.moves.join(' '), clock:g.rep, offer:g.offer, oat:g.oat, decl:g.decl, result:g.result, chat:g.chat, seq:++g.seq};
    if (g.host) Object.assign(s, {host:true, seat:g.seat}); if (g.kind !== 'std') Object.assign(s, {kind:g.kind, variant:g.variant, seed:g.seed, n960:g.n960});
    nr.presence({lcg:Object.assign(s, patch)}); return true; },
  join:joinCode, create, quit:() => quit(), parseCode, play, cancel:() => cancelSeek(), seeks:() => seeks(), partner:() => partnerOf(),
  tune(o){ if (!o) return; if (o.away > 0) AWAY = o.away; if (o.hold > 0) HOLD = o.hold; for (const k of ['bot', 'alone', 'stale', 'patience', 'match', 'speed']) if (o[k] != null) TUNE[k] = o[k]; if (o.bot && Q) Q.botAt = Q.t0 + rnd(TUNE.bot[0], TUNE.bot[1]); }
};
/* the Variants page asks for an online opponent through this */
window.OLNET = {canVx:vxOk, seekVx:id => play({mode:'vx', variant:id, tc:validTc(PREF.qtc) || {base:300, inc:0}, where:'vx'})};

/* ---------- styles ---------- */
document.head.insertAdjacentHTML('beforeend', `<style id="ft-online-css">
#online-panel .hd h2.players{margin:0;font-size:clamp(1.5rem,3.2vw,2.1rem)}
#online-panel .players .side{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:inline-block}
#online-panel .players .side .chip{margin-right:8px;vertical-align:1px}
@media (max-width:900px){#stage.ol-pre .boardcol{display:none}}
.ol-tcpick{display:flex;flex-direction:column;gap:8px;padding-top:4px}
.ol-tc-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ol-tc-grid{display:grid;grid-template-columns:auto repeat(3,minmax(0,1fr));gap:6px;align-items:center}
.ol-tc-g{padding-right:4px;font-size:13px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--muted)}
.ol-tcb{min-height:42px;padding:2px 6px;border-radius:8px;border:1px solid var(--line);border-bottom-width:1px;background:var(--surface);color:var(--ink2);font-size:17px;font-weight:600;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;transition:border-color .15s,background-color .15s,color .15s,transform .1s}
.ol-tc-hd .ol-tcb{padding:2px 14px}
.ol-tcb:hover{background:var(--surface2)}
.ol-tcb:active{transform:translateY(2px);border-bottom-width:1px}
.ol-tcb[aria-pressed="true"]{background:var(--blue-soft);border-color:var(--blue-line);color:var(--blue-tx)}
@media (max-width:900px){.ol-tcb{min-height:44px}}
@media (max-width:420px){.ol-tc-g{font-size:12px;letter-spacing:0}.ol-tcb{font-size:16px}}
@media (prefers-reduced-motion:reduce){.ol-tcb{transition:none}.ol-tcb:active{transform:none;border-bottom-width:1px;margin-bottom:0}}
.ol-sec{padding:14px 18px;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:10px;min-width:0}
.ol-sec h3{margin:0;font-size:20px;font-weight:600}
.ol-sec:last-child{border-bottom:0}
.ol-note{display:flex;gap:10px;align-items:flex-start;margin:0;padding:12px 18px;border-bottom:1px solid var(--line);font-size:16px;line-height:1.4;color:var(--ink);background:var(--blue-soft)}
.ol-note svg{flex:none;width:22px;height:22px;color:var(--blue-tx);margin-top:1px}
.ol-field{display:flex;flex-direction:column;gap:4px;max-width:360px}
.ol-in{font-size:17px;padding:6px 14px;border:1px solid var(--line);border-radius:8px;background:var(--surface2);min-width:0;width:100%;min-height:46px;box-sizing:border-box}
.ol-in:focus-visible{outline-offset:0}
.ol-joinf{display:flex;gap:8px;max-width:440px}
.ol-joinf .ol-in{flex:1}
.ol-msg{margin:0}.ol-msg:empty{display:none}
.ol-games{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.ol-gcard{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;background:var(--surface);transition:border-color .15s}
.ol-gcard:hover{border-color:var(--blue-line)}
.ol-gi{display:flex;flex-direction:column;min-width:0}
.ol-gi .nm{font-weight:600;font-size:18px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ol-gi .mt{font-size:15px;color:var(--muted);overflow-wrap:anywhere}
.ol-c{color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.ol-empty{color:var(--muted);font-size:17px;padding:2px 0}
.ol-av{position:relative;width:40px;height:40px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--blue-soft);border:1px solid var(--blue-line);color:var(--blue-tx);overflow:hidden;font-size:18px}
.ol-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ol-av b{font-weight:600}
.pbar.me .ol-av{border-color:var(--green);background:var(--green-soft);color:var(--green-tx)}
.cmsg .ol-av{width:30px;height:30px;font-size:14px}
.cmsg.me{flex-direction:row-reverse}
.cmsg.me .cb{border-radius:8px 4px 16px 16px;background:var(--blue-soft);border-color:var(--blue-line)}
.cmsg.sys{justify-content:center}
.cmsg.sys .cb{background:none;border:0;padding:0 6px;font-size:14px;color:var(--muted);text-align:center}
.ol-chat .chatlog{max-height:200px}
.ol-chat .empty{margin:0}
.ol-say{display:flex;gap:8px;margin-top:10px}
.ol-say .ol-in{flex:1;font-size:18px;background:var(--surface2)}
.ol-waitbox{padding:24px 18px 20px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center}
.ol-wt{margin:0;font-size:22px;font-weight:600}
.ol-codebox{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 22px;border:2px dashed var(--blue-line);border-radius:8px;background:var(--blue-soft);max-width:100%;box-sizing:border-box}
.ol-code{font-size:clamp(28px,8vw,42px);font-weight:600;letter-spacing:0;color:var(--blue-tx);-webkit-user-select:all;user-select:all;overflow-wrap:anywhere;line-height:1.15}
.ol-help{margin:0;font-size:17px;color:var(--muted);max-width:46ch;overflow-wrap:anywhere}
.ol-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.ol-pulse{position:relative;width:72px;height:72px;display:grid;place-items:center;color:var(--blue)}
.ol-pulse svg{width:40px;height:40px;position:relative}
.ol-pulse::before,.ol-pulse::after{content:"";position:absolute;inset:0;border-radius:50%;border:1px solid var(--blue);opacity:0;animation:olring 2.2s ease-out infinite}
.ol-pulse::after{animation-delay:1.1s}
@keyframes olring{0%{transform:scale(.5);opacity:.85}100%{transform:scale(1.3);opacity:0}}
.ol-dots::after{content:"";display:inline-block;width:1.1em;text-align:left;animation:oldots 1.6s steps(1,end) infinite}
@keyframes oldots{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}
.ol-sub{margin:-4px 0 0;padding:0 18px 10px 37px;border-bottom:1px solid var(--line);font-size:16px;color:var(--muted)}
#ol-status:has(+ .ol-sub:not([hidden])){border-bottom:0}
.ol-end{display:flex;align-items:center;gap:14px;padding:14px 18px;border-bottom:1px solid var(--line);background:var(--surface2);animation:olpop .25s ease-out}
.ol-end .eic{flex:none;width:44px;height:44px;padding:8px;box-sizing:border-box;border-radius:50%;background:var(--surface3);color:var(--ink)}
.ol-et{display:flex;flex-direction:column;gap:2px;min-width:0}
.ol-et b{font-size:23px;font-weight:600;line-height:1.15}
.ol-et span{color:var(--muted);font-size:17px}
.ol-end.win{background:var(--green-soft)}
.ol-end.win b{color:var(--green-tx)}
.ol-end.win .eic{background:var(--green);color:var(--green-ink)}
.ol-end.loss{background:var(--red-soft)}
.ol-end.loss b{color:var(--red-tx)}
.ol-end.loss .eic{background:var(--red-btn);color:#fff}
.ol-end.draw .eic{color:var(--gold-ink);background:var(--gold)}
@keyframes olpop{from{transform:translateY(-4px);opacity:.3}}
.ol-link{align-self:flex-start;background:none;border:0;padding:4px 0;color:var(--blue-tx);font-size:16px;font-weight:500;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.ol-offer{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;padding:10px 18px;border-bottom:1px solid var(--line);background:var(--gold-soft);font-size:17px}
.ol-offer span{flex:1 1 12em;min-width:0}
.ol-ltog{padding:10px 18px;border-bottom:1px solid var(--line);min-height:44px}
.ol-dot{width:10px;height:10px;border-radius:50%;flex:none;background:var(--faint)}
.ol-dot.on{background:var(--green);box-shadow:0 0 0 3px color-mix(in srgb,var(--green) 25%,transparent)}
#ol-acts .btn.warn{--bf:var(--surface);--bb:var(--red);--bl:var(--red);--bt:var(--red-tx);--lip:2px}
.ol-playc{margin:16px 18px 4px;padding:18px;border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;background:radial-gradient(130% 150% at 0% 0%,var(--green-soft),transparent 58%),var(--surface);display:flex;flex-direction:column;gap:14px;min-width:0}
.ol-ph{display:flex;align-items:center;justify-content:space-between;gap:6px 12px;flex-wrap:wrap}
.ol-ph h3{margin:0;font-size:clamp(25px,4vw,30px);font-weight:600;line-height:1.1}
.ol-count{display:inline-flex;align-items:center;gap:7px;font-size:15px;font-weight:500;color:var(--green-tx)}
.ol-count:empty{display:none}
.ol-count::before{content:"";width:10px;height:10px;border-radius:50%;background:var(--green);box-shadow:0 0 0 3px color-mix(in srgb,var(--green) 25%,transparent)}
.ol-psub{margin:-8px 0 0;font-size:16px;color:var(--muted)}
.ol-qtc{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.ol-qtc button{min-height:50px;padding:2px 4px;border-radius:8px;border:1px solid var(--line);border-bottom-width:1px;background:var(--surface);color:var(--ink2);font-size:19px;font-weight:600;font-variant-numeric:tabular-nums;cursor:pointer;transition:background-color .15s,border-color .15s,color .15s,transform .1s}
.ol-qtc button:hover{background:var(--surface2)}
.ol-qtc button:active{transform:translateY(2px)}
.ol-qtc button[aria-pressed="true"]{background:var(--blue-soft);border-color:var(--blue-line);color:var(--blue-tx)}
.ol-qmode button{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ol-vpick{display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--surface2)}
.ol-vlist{display:flex;flex-wrap:wrap;gap:6px;max-height:232px;overflow:auto;padding:2px}
.ol-vlist button{min-height:40px;padding:4px 12px;border-radius:var(--rb,11px);border:1px solid var(--line);background:var(--surface);color:var(--ink2);font-size:15px;font-weight:500;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ol-vlist button:hover{background:var(--surface3)}
.ol-vlist button[aria-pressed="true"]{background:var(--blue-soft);border-color:var(--blue-line);color:var(--blue-tx)}
.ol-vlist p{margin:4px}
.btn.ol-play{width:100%;min-height:62px;font-size:24px;font-weight:600;letter-spacing:.1em}
.ol-friend h3{font-size:19px}
.ol-ponder{display:grid;place-items:center;width:132px;height:132px;animation:olbob 2.8s ease-in-out infinite}
.ol-ponder svg{width:100%;height:100%;display:block;overflow:visible}
.ol-ponder.sm{width:64px;height:64px;flex:none}
@keyframes olbob{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-7px) rotate(2deg)}}
.ol-qmeta{margin:0;font-size:19px;font-weight:600;color:var(--ink2)}
.ol-qlive{margin:0;font-variant-numeric:tabular-nums}
.ol-bot{display:inline-block;flex:none;margin-left:6px;padding:0 7px;border-radius:8px;border:1px solid var(--purple);background:var(--purple-soft);color:var(--purple-tx);font-size:12px;font-weight:600;letter-spacing:0;line-height:1.5;vertical-align:3px}
.pb-n .ol-bot{margin-left:0;vertical-align:0}
.ol-av.ol-avbot{border-color:var(--purple);background:none}
.ol-av.ol-avbot svg{position:absolute;inset:0;width:100%;height:100%}
.ol-botnote{margin:0;padding:10px 18px;border-bottom:1px solid var(--line);background:var(--purple-soft);color:var(--ink);font-size:15px;line-height:1.45}
.ol-vx{border-bottom:1px solid var(--line)}
.ol-vxs{display:flex;align-items:center;flex-wrap:wrap;gap:10px 14px;padding:12px 18px}
.ol-vxst{display:flex;flex-direction:column;gap:2px;flex:1 1 12em;min-width:0}
.ol-vxst b{font-size:18px;font-weight:600}
.ol-vxst .lbl2{font-variant-numeric:tabular-nums}
.ol-pl{display:flex;align-items:center;gap:10px;padding:8px 18px;border-bottom:1px solid var(--line);min-width:0}
.ol-pl.me{background:color-mix(in srgb,var(--green-soft) 45%,transparent)}
.ol-pn{display:flex;flex-wrap:wrap;align-items:center;column-gap:6px;min-width:0;flex:1}
.ol-pn b{font-size:17px;font-weight:600;color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;max-width:100%}
.ol-pn .ol-bot{margin-left:0}
.ol-pn .lbl2{flex-basis:100%;font-size:14px}
.ol-vxc{padding:8px 18px;border-bottom:1px solid var(--line);font-size:15px;display:flex;flex-direction:column;gap:2px;overflow-wrap:anywhere}
.ol-vxc .sys{color:var(--muted)}
.ol-vxc[hidden]{display:none}
#ol-vxsay{margin:0;padding:10px 18px;border-bottom:1px solid var(--line)}
.ol-vxa{border-bottom:0}
#ol-vx .btn{min-height:44px}
#ol-vx .ol-sub{padding-left:18px}
@media (max-width:560px){.ol-qtc{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:420px){.ol-playc{margin:12px 12px 4px;padding:14px}.ol-pl,.ol-vxs,.ol-vxc,#ol-vxsay,.ol-botnote{padding-left:14px;padding-right:14px}.ol-qtc button{font-size:17px}}
@media (prefers-reduced-motion:reduce){.ol-ponder{animation:none}.ol-qtc button{transition:none}.ol-qtc button:active{transform:none}}
@media (max-width:900px){#online-panel .btn,#online-panel .ol-link{min-height:44px}#online-panel .seg button{min-height:44px}}
@media (max-width:420px){.ol-sec,.ol-note,.ol-offer,.ol-ltog{padding-left:14px;padding-right:14px}.ol-gcard{grid-template-columns:auto minmax(0,1fr);padding:10px}.ol-gcard .btn{grid-column:1/-1}.ol-codebox{padding:10px 14px}#online-panel .actions{padding-left:14px;padding-right:14px}.ol-sub{padding-left:33px}}
@media (prefers-reduced-motion:reduce){.ol-pulse::before,.ol-pulse::after,.ol-dots::after,.ol-end{animation:none}.ol-pulse::before{opacity:.5;transform:scale(.95)}.ol-gcard{transition:none}}
</style>`);
})();
