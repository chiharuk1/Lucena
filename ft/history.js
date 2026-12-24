/* ================= game history (Your games, replay, PGN) ================= */
(() => {
const KEY = 'ch.games', NKEY = 'ch.games.name', CAP = 500, PAGE = 50;
const RES_TOK = /^(1-0|0-1|1\/2-1\/2|\*)$/;
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>';
const p2 = n => String(n).padStart(2, '0');
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const inPlay = () => mode === 'play' || mode === 'var';

/* ---------- store ---------- */
let list = null;
function load(){
  if (!list) { const v = store.get(KEY, []); list = Array.isArray(v) ? v.filter(g => g && typeof g === 'object' && typeof g.id === 'string') : []; }
  return list;
}
function persist(){
  const L = load(); if (L.length > CAP) L.length = CAP;
  for (let i = 0; i < 8; i++) {
    try { localStorage.setItem(KEY, JSON.stringify(L)); return true; }
    catch(e){ if (!(e && (e.name === 'QuotaExceededError' || e.code === 22)) || L.length <= 1) return false; L.length = Math.max(1, Math.floor(L.length * .8)); }
  }
  return false;
}
function upsert(g){ const L = load(), i = L.findIndex(x => x.id === g.id); if (i >= 0) L.splice(i, 1); L.unshift(g); persist(); refresh(); }
addEventListener('storage', e => { if (e.key === KEY || e.key === null) { list = null; refresh(); } });
const myName = () => { const a = window.ACCT && ACCT.me ? ACCT.me() : null; if (a && a.name) return a.name; const v = store.get(NKEY, ''); return (typeof v === 'string' && v.trim()) || 'You'; };
const clean = s => String(s == null ? '' : s).replace(/["\\\r\n]/g, '').trim();

/* ---------- records ---------- */
const typeOf = g => g.m === 'vx' ? 'vx' : g.m === 'online' ? 'online' : g.n != null ? '960' : 'std';
const canReplay = g => g.m !== 'vx' && typeof g.mv === 'string' && g.mv.length > 0;
const sansOf = g => g.mv ? g.mv.split(' ') : [];
const resStr = (r, u) => r === 'draw' ? '1/2-1/2' : !r ? '*' : (r === 'win') === (u === 'w') ? '1-0' : '0-1';
const tcSec = tc => tc && +tc.base > 0 ? {base:Math.round(+tc.base), inc:Math.round(+tc.inc || 0)} : null;
/* Replays a record: positions as chess.js FENs (960 castling rights dropped, which the board does not need). */
function walk(g){
  const is960 = g.n != null, x = is960 ? new G960(g.n) : new Chess(g.sf || undefined);
  const fenOf = () => is960 ? x.c.fen() : x.fen();
  const fens = [fenOf()], last = [], log = [];
  let n = +fens[0].split(' ')[5] || 1;
  for (const s of sansOf(g)) {
    const m = is960 ? x.move(s) : x.move(s, {sloppy:true});
    if (!m) break;
    fens.push(fenOf()); last.push({from:m.from, to:m.to});
    log.push({c:m.color, n, san:m.san, kind: g.u ? (m.color === g.u ? 'you' : 'opp') : 'opp'});
    if (m.color === 'b') n++;
  }
  return {fens, last, log, sans:log.map(e => e.san), x};
}
function record(d){
  if (!d || !d.gid) return;
  const r = ['win', 'loss', 'draw'].includes(d.result) ? d.result : null, u = d.user === 'b' ? 'b' : 'w';
  /* online games against the human-like bot carry bot:true / opponentType:'bot' (ft/online.js): kept apart from games against people */
  const hb = d.bot === true || d.opponentType === 'bot', bo = d.bot && typeof d.bot === 'object' ? d.bot : null;
  const g = {id:String(d.gid), t:d.t1 || Date.now(), t0:d.t0 || null, m:d.mode || 'play', r, u, why:d.reason || '',
    on:d.opponent || (bo && bo.name) || 'Opponent',
    oe:bo ? bo.rating : (d.mode === 'play' || d.mode === 'var') ? d.elo : (d.oppElo || d.opponentElo || null),
    bot:bo ? {id:bo.id, g:bo.group} : null, tc:tcSec(d.tc), mv:(Array.isArray(d.moves) ? d.moves : []).join(' '), tb:d.takebacks || 0};
  g.res = resStr(r, u);
  if (hb) g.ot = 'bot';
  if (d.n960 != null) g.n = d.n960; else if (d.startFen && d.startFen !== START_FEN) g.sf = d.startFen;
  try { g.ff = walk(g).x.fen(); } catch(e){ g.ff = null; }
  upsert(g);
}
function recordVx(d){
  if (!d) return;
  const lvl = {easy:'Easy', med:'Medium', hard:'Hard'}[d.level] || d.level || '';
  upsert({id:newId('v'), t:Date.now(), m:'vx', r:['win', 'loss', 'draw'].includes(d.result) ? d.result : null, why:d.reason || '',
    on:d.opp === 'friend' ? 'Friend on this device' : d.opp === 'online' ? `${String(d.opponent || 'Online opponent').slice(0, 40)}${d.bot ? ' (bot)' : ''}` : `Computer${lvl ? ' · ' + lvl : ''}`,
    vx:{id:d.id || null, name:d.name || 'Variant', opp:d.opp || null, level:d.level || null, winner:d.winner == null ? null : d.winner}});
}
LX.on('game:end', d => { record(d); syncSaved(); });
/* games from the player's other devices (ft/accounts.js sync): added by id, never replacing one already here */
const str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n) : null;
const fin = v => typeof v === 'number' && Number.isFinite(v) ? v : null;
function cleanRec(x){
  if (!x || typeof x !== 'object' || typeof x.id !== 'string' || !/^[\w.:-]{1,80}$/.test(x.id)) return null;
  const R = ['win', 'loss', 'draw'];
  const g = {id:x.id, t:fin(x.t) || 0, m:['play', 'var', 'online', 'vx', 'import'].includes(x.m) ? x.m : 'play', r:R.includes(x.r) ? x.r : null,
    why:str(x.why, 40) || '', on:str(x.on, 60) || 'Opponent'};
  if (fin(x.t0) != null) g.t0 = x.t0;
  if (x.u === 'w' || x.u === 'b') g.u = x.u;
  if (fin(x.oe) != null) g.oe = x.oe;
  if (fin(x.tb) != null) g.tb = x.tb;
  if (x.ot === 'bot') g.ot = 'bot';
  if (typeof x.res === 'string' && RES_TOK.test(x.res)) g.res = x.res;
  if (typeof x.mv === 'string' && x.mv.length < 8000) g.mv = str(x.mv, 8000);
  for (const k of ['sf', 'ff']) if (typeof x[k] === 'string' && x[k].length < 120) g[k] = x[k];
  if (Number.isInteger(x.n) && x.n >= 0 && x.n < 960) g.n = x.n;
  if (x.tc && typeof x.tc === 'object' && fin(x.tc.base) != null) g.tc = {base:x.tc.base, inc:fin(x.tc.inc) || 0};
  if (x.bot && typeof x.bot === 'object') g.bot = {id:str(x.bot.id, 40), g:str(x.bot.g, 40)};
  if (x.vx && typeof x.vx === 'object') g.vx = {id:str(x.vx.id, 40), name:str(x.vx.name, 60) || 'Variant', opp:str(x.vx.opp, 20), level:str(x.vx.level, 20), winner:fin(x.vx.winner)};
  if (g.m === 'import') { g.W = str(x.W, 60) || 'White'; g.B = str(x.B, 60) || 'Black'; if (fin(x.we) != null) g.we = x.we; if (fin(x.be) != null) g.be = x.be;
    if (x.h && typeof x.h === 'object') { g.h = {}; for (const k of Object.keys(x.h).slice(0, 30)) if (/^[A-Za-z0-9_]{1,40}$/.test(k) && typeof x.h[k] === 'string') g.h[k] = x.h[k].slice(0, 200); } }
  return g;
}
function merge(arr){
  if (!Array.isArray(arr)) return 0;
  const L = load(), have = new Set(L.map(g => g.id)); let n = 0;
  for (const x of arr.slice(0, CAP)) { const g = cleanRec(x); if (g && !have.has(g.id)) { L.push(g); have.add(g.id); n++; } }
  if (n) { L.sort((a, b) => (+b.t || 0) - (+a.t || 0)); persist(); refresh(); }
  return n;
}
LX.on('vx:end', recordVx);

/* ---------- PGN ---------- */
const pgnDate = t => { const d = new Date(t); return `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())}`; };
const xfen = n => { const b = pos960(n); return `${b}/pppppppp/8/8/8/8/PPPPPPPP/${b.toUpperCase()} w KQkq - 0 1`; };
function namesOf(g){
  if (g.m === 'import') return {w:g.W || '?', b:g.B || '?', we:g.we || null, be:g.be || null};
  const me = myName(), opp = g.on || 'Opponent';
  return g.u === 'b' ? {w:opp, b:me, we:g.oe || null, be:null} : {w:me, b:opp, we:null, be:g.oe || null};
}
const WON = {checkmate:'by checkmate', resign:'by resignation', time:'on time', abandon:'by abandonment'};
const DRAWN = {stalemate:'by stalemate', repetition:'by repetition', material:'by insufficient material', fifty:'by the 50-move rule', agreement:'by agreement', time:'by timeout vs insufficient material'};
function termOf(g, nm){
  if (g.res === '1/2-1/2') return ('Game drawn ' + (DRAWN[g.why] || '')).trim();
  const w = g.res === '1-0' ? nm.w : g.res === '0-1' ? nm.b : null;
  return w ? `${w} won ${WON[g.why] || ''}`.trim() : 'Unterminated';
}
function moveText(sans, fen, res){
  const f = (fen || 'x w - - 0 1').split(' '); let n = +f[5] || 1, cur = '';
  const toks = [], off = f[1] === 'b' ? 1 : 0;
  sans.forEach((s, i) => {
    if ((i + off) % 2 === 0) { if (cur) toks.push(cur); cur = `${n}. ${s}`; }
    else { toks.push(cur ? `${cur} ${s}` : `${n}... ${s}`); cur = ''; n++; }
  });
  if (cur) toks.push(cur); toks.push(res || '*');
  const lines = [''];
  toks.forEach(t => { const l = lines.length - 1; if (lines[l] && lines[l].length + 1 + t.length > 80) lines.push(t); else lines[l] += (lines[l] ? ' ' : '') + t; });
  return lines.join('\n');
}
const SKIP = new Set(['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result', 'WhiteElo', 'BlackElo', 'SetUp', 'FEN', 'Variant']);
function pgnOf(g){
  const nm = namesOf(g), imp = g.m === 'import', h = g.h || {}, H = [];
  H.push(['Event', imp ? h.Event || '?' : 'Lucena Chess game'], ['Site', imp ? h.Site || '?' : 'Lucena Chess'],
    ['Date', imp ? h.Date || '????.??.??' : pgnDate(g.t)], ['Round', imp ? h.Round || '-' : '-'],
    ['White', nm.w], ['Black', nm.b], ['Result', g.res || '*']);
  if (nm.we) H.push(['WhiteElo', String(nm.we)]);
  if (nm.be) H.push(['BlackElo', String(nm.be)]);
  if (imp) { for (const k in h) if (!SKIP.has(k)) H.push([k, h[k]]); }
  else H.push(['TimeControl', g.tc ? `${g.tc.base}+${g.tc.inc}` : '-'], ['Termination', termOf(g, nm)]);
  const w = walk(g), head = () => H.map(([k, v]) => `[${k} "${clean(v)}"]`).join('\n');
  if (g.n != null) { H.push(['Variant', 'Chess960'], ['SetUp', '1'], ['FEN', xfen(g.n)]); return `${head()}\n\n${moveText(w.sans, null, g.res)}\n`; }
  if (g.sf) H.push(['SetUp', '1'], ['FEN', g.sf]);
  if (!w.sans.length) return `${head()}\n\n${g.res || '*'}\n`;
  const c = new Chess();
  c.header(...H.flatMap(([k, v]) => [k, clean(v)]));
  if (g.sf) c.load(g.sf, true);
  w.sans.forEach(s => c.move(s));
  return c.pgn({max_width:80, newline_char:'\n'}) + '\n';
}
const allPgn = () => load().filter(canReplay).map(pgnOf).join('\n');
function fileBase(g){
  const nm = namesOf(g), o = g.m === 'import' ? `${nm.w}-vs-${nm.b}` : `vs-${g.on || 'opponent'}`;
  return `lucena-${pgnDate(g.t).replace(/\./g, '-')}-${o}`.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/-$/, '').slice(0, 80);
}

/* ---------- import ---------- */
function splitPgn(txt){
  const games = []; let cur = null, inMoves = false;
  String(txt).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n').forEach(raw => {
    const l = raw.trim();
    if (!l || l[0] === '%') return;
    if (/^\[[A-Za-z0-9_]+\s+".*"\s*\]$/.test(l)) {
      if (!cur || inMoves) { cur = {h:[], m:[]}; games.push(cur); inMoves = false; }
      cur.h.push(l);
    } else {
      if (!cur) { cur = {h:[], m:[]}; games.push(cur); }
      cur.m.push(l); inMoves = true;
      if (/(^|\s)(1-0|0-1|1\/2-1\/2|\*)$/.test(l)) { cur = null; inMoves = false; }
    }
  });
  return games;
}
function tokens(body){
  let s = body.replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' '), prev;
  do { prev = s; s = s.replace(/\([^()]*\)/g, ' '); } while (s !== prev);
  return s.replace(/\$\d+/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').replace(/\.\.\./g, ' ').trim().split(/\s+/).filter(t => t && !RES_TOK.test(t));
}
function n960From(fen){
  if (!fen) return 518;
  const f = fen.trim().split(/\s+/), rows = f[0].split('/');
  if (rows.length !== 8 || rows[1] !== 'pppppppp' || rows[6] !== 'PPPPPPPP' || rows[0].toUpperCase() !== rows[7] || !rows.slice(2, 6).every(r => r === '8') || (f[1] && f[1] !== 'w')) return null;
  for (let n = 0; n < 960; n++) if (pos960(n) === rows[0]) return n;
  return null;
}
const eloOf = s => /^\d{3,4}$/.test(String(s || '').trim()) ? +s : null;
function whyOf(term, x){
  if (x.in_checkmate()) return 'checkmate';
  if (x.in_stalemate()) return 'stalemate';
  const t = String(term || '').toLowerCase();
  for (const [re, w] of [[/checkmate/, 'checkmate'], [/resign/, 'resign'], [/stalemate/, 'stalemate'], [/repetition/, 'repetition'], [/insufficient/, 'material'], [/50|fifty/, 'fifty'], [/agree/, 'agreement'], [/abandon/, 'abandon'], [/time/, 'time']]) if (re.test(t)) return w;
  return '';
}
function importOne(chunk){
  const h = {};
  chunk.h.forEach(l => { const m = /^\[([A-Za-z0-9_]+)\s+"(.*)"\s*\]$/.exec(l); if (m) h[m[1]] = m[2].replace(/\\(["\\])/g, '$1'); });
  const body = chunk.m.join('\n'), v = String(h.Variant || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const is960 = ['chess960', 'fischerandom', 'fischerrandom', '960'].includes(v);
  if (v && !is960 && v !== 'standard' && v !== 'fromposition') return null;
  let x, n = null, sf = null;
  if (is960) {
    n = n960From(h.FEN); if (n == null) return null;
    x = new G960(n);
    for (const t of tokens(body)) if (!x.move(t)) return null;
  } else {
    x = new Chess();
    if (!x.load_pgn((chunk.h.length ? chunk.h.join('\n') + '\n\n' : '') + body, {sloppy:true})) return null;
    if (h.SetUp === '1' && h.FEN) sf = x.header().FEN || null;
  }
  const sans = x.history(); if (!sans.length) return null;
  const tail = /(1-0|0-1|1\/2-1\/2|\*)\s*$/.exec(body.trim());
  const res = RES_TOK.test(h.Result || '') ? h.Result : tail ? tail[1] : '*';
  const W = clean(h.White) || 'White', Bn = clean(h.Black) || 'Black', me = [myName().toLowerCase(), 'you'];
  const u = me.includes(W.toLowerCase()) ? 'w' : me.includes(Bn.toLowerCase()) ? 'b' : null;
  const r = !u || res === '*' ? null : res === '1/2-1/2' ? 'draw' : (res === '1-0') === (u === 'w') ? 'win' : 'loss';
  const dm = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(h.Date || ''), tm = /^(\d+)(?:\+(\d+))?$/.exec(h.TimeControl || '');
  const rest = {}; for (const k in h) if (!SKIP.has(k)) rest[k] = h[k];
  ['Event', 'Site', 'Date', 'Round'].forEach(k => { if (h[k]) rest[k] = h[k]; });
  const g = {id:newId('i'), t:dm ? new Date(+dm[1], +dm[2] - 1, +dm[3], 12).getTime() : Date.now(), m:'import', r, res, u, why:whyOf(h.Termination, x),
    W, B:Bn, we:eloOf(h.WhiteElo), be:eloOf(h.BlackElo), tc:tm ? {base:+tm[1], inc:+(tm[2] || 0)} : null, mv:sans.join(' '), ff:x.fen(), h:rest};
  if (u) { g.on = u === 'w' ? Bn : W; g.oe = u === 'w' ? g.be : g.we; }
  if (n != null) g.n = n; else if (sf) g.sf = sf;
  return g;
}
function importText(txt){
  const out = {ok:0, bad:0, dup:0}, L = load(), add = [];
  splitPgn(txt).forEach(chunk => {
    let g = null; try { g = importOne(chunk); } catch(e){ g = null; }
    if (!g) { out.bad++; return; }
    const same = x => x.m === 'import' && x.mv === g.mv && x.res === g.res && x.W === g.W && x.B === g.B && (x.sf || '') === (g.sf || '') && x.n === g.n;
    if (L.some(same) || add.some(same)) { out.dup++; return; }
    add.push(g); out.ok++;
  });
  if (add.length) { L.unshift(...add); persist(); }
  return out;
}

/* ---------- copy & download ---------- */
async function copyText(text){
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch(e){}
  const back = document.activeElement;
  try {
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0';
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove();
    if (back && back.focus) back.focus({preventScroll:true});
    return ok;
  } catch(e){ return false; }
}
async function copyPgn(text, what){ toast(await copyText(text) ? `${what} copied` : 'Copying is blocked here. Use Download PGN instead.'); }
async function saveFile(base, text){
  let dl = null;
  try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch(e){ dl = null; }
  if (dl && dl.save) {
    try { await dl.save({filename:base + '.pgn.txt', data:text}); toast('PGN saved'); LX.emit('history:export', {how:'download'}); }
    catch(e){ const c = e && e.code; if (c !== 'declined') toast(c === 'rate_limited' ? 'A download is already waiting for your answer.' : 'Downloads are not available here. Use Copy PGN instead.'); }
    return;
  }
  try {
    const url = URL.createObjectURL(new Blob([text], {type:'application/x-chess-pgn'})), a = document.createElement('a');
    a.href = url; a.download = base + '.pgn'; a.hidden = true; document.body.appendChild(a); a.click(); LX.emit('history:export', {how:'download'});
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
  } catch(e){ toast('Download failed. Use Copy PGN instead.'); }
}

/* ---------- review & analysis ---------- */
function reviewGame(g){
  if (g.n != null) { toast('Game review is for standard chess only.'); return; }
  const w = walk(g); if (w.sans.length < 2) { toast('This game is too short to review.'); return; }
  const c = new Chess(g.sf || undefined); w.sans.forEach(s => c.move(s));
  const nm = namesOf(g);
  setMode('rev');
  analyse(c, {white:nm.w, black:nm.b, orient:g.u || 'w', set:'classic', u:/same device/i.test(String(g.on || '')) ? null : g.u || null});   // a game on one screen belongs to both players
}
function analyseGame(g){
  const w = walk(g);
  if (AN.edit) { $('ana-play').hidden = false; $('ana-edit').hidden = true; }
  AN.orient = g.u || 'w';
  if (g.n != null) { analyseFen(w.fens[w.fens.length - 1], []); toast('Chess960 castling is not on the analysis board, so it shows the final position.'); }
  else analyseFen(g.sf || START_FEN, w.sans);
  setMode('ana');
}

/* ---------- small renderers ---------- */
const RES_TXT = {win:'Won', loss:'Lost', draw:'Draw'};
function resChip(g){
  if (g.r) return `<span class="hx-res ${g.r}">${RES_TXT[g.r]}</span>`;
  const t = g.res === '1-0' ? 'White won' : g.res === '0-1' ? 'Black won' : g.res === '1/2-1/2' ? 'Draw' : 'Finished';
  return `<span class="hx-res">${t}</span>`;
}
const WHY_TXT = {checkmate:'Checkmate', resign:'Resignation', time:'Time', stalemate:'Stalemate', repetition:'Repetition', material:'Insufficient material', fifty:'50-move rule', agreement:'Agreement', abandon:'Abandoned'};
const whyTxt = g => WHY_TXT[g.why] || (g.why ? String(g.why).charAt(0).toUpperCase() + String(g.why).slice(1) : '');
function tcTxt(tc){
  if (!tc) return '';
  const b = tc.base, m = b % 60 === 0 ? b / 60 : b < 60 ? b + 's' : +(b / 60).toFixed(1), est = b + 40 * tc.inc;
  return `${est < 180 ? 'Bullet' : est < 480 ? 'Blitz' : est < 1500 ? 'Rapid' : 'Classical'} ${m}+${tc.inc}`;
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function rel(t){
  const s = (Date.now() - t) / 1000, d = new Date(t);
  if (s < 0 || s > 7 * 86400) return `${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() === new Date().getFullYear() ? '' : ' ' + d.getFullYear()}`;
  return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : `${Math.floor(s / 86400)} d ago`;
}
const fullDate = t => { try { return new Date(t).toLocaleString(undefined, {dateStyle:'full', timeStyle:'short'}); } catch(e){ return new Date(t).toString(); } };
const neutralAv = name => `<svg class="bav sm" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22.5" style="fill:var(--surface2);stroke:var(--line)" stroke-width="2.5"/><text x="24" y="29.5" text-anchor="middle" font-size="16" font-weight="900" style="fill:var(--muted)" font-family="Nunito,ui-rounded,system-ui,sans-serif">${esc((String(name || '?').trim()[0] || '?').toUpperCase())}</text></svg>`;
function oppOf(g){
  if (g.m === 'vx') return {name:g.vx ? g.vx.name : 'Variant', elo:null, av:neutralAv(g.vx ? g.vx.name : 'V')};
  if (g.m === 'import' && !g.u) return {name:`${g.W} vs ${g.B}`, elo:null, av:neutralAv(g.W)};
  const b = g.bot && BOT(g.bot.id);
  return {name:g.on || 'Opponent', elo:g.oe || null,
    av:b ? botAvatar(b, 'sm') : g.on === 'Stockfish' && (g.m === 'play' || g.m === 'var') ? SF_AV.replace('class="bav"', 'class="bav sm"') : neutralAv(g.on)};
}
/* Final-position thumbnail: one cheap SVG per row, pieces drawn with <use> from one shared sprite. */
const DARK = (() => { let d = ''; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) d += `M${c} ${r}h1v1h-1z`; return d; })();
let spriteSet = null;
function ensureSprite(){
  const ts = effSet() === 'f1' ? 'classic' : effSet();
  if (spriteSet === ts && $('hx-sprite')) return;
  spriteSet = ts;
  let el = $('hx-sprite');
  if (!el) { el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.id = 'hx-sprite'; el.setAttribute('class', 'sprite'); el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
  el.innerHTML = '<defs>' + ['w', 'b'].map(c => ['k', 'q', 'r', 'b', 'n', 'p'].map(t =>
    `<symbol id="hx-${c}${t}" viewBox="0 0 1 1">${svgFor(ts, c, t).replace('<svg ', '<svg width="1" height="1" ')}</symbol>`).join('')).join('') + '</defs>';
}
function thumb(g){
  let pcs = '';
  if (g.ff) {
    const flip = g.u === 'b';
    g.ff.split(' ')[0].split('/').forEach((row, r) => { let c = 0; for (const ch of row) {
      if (ch >= '1' && ch <= '8') { c += +ch; continue; }
      const x = flip ? 7 - c : c, y = flip ? 7 - r : r;
      pcs += `<use href="#hx-${ch === ch.toUpperCase() ? 'w' : 'b'}${ch.toLowerCase()}" x="${x}" y="${y}" width="1" height="1"/>`; c++;
    } });
  }
  return `<svg class="hx-mini${g.ff ? '' : ' none'}" viewBox="0 0 8 8" aria-hidden="true"><rect class="l" width="8" height="8"/><path class="d" d="${DARK}"/>${pcs}</svg>`;
}

/* ---------- the "Your games" page ---------- */
const F = {res:'all', type:'all', q:'', shown:PAGE};
const page = document.createElement('section');
page.className = 'rank hx'; page.id = 'games'; page.hidden = true; page.setAttribute('aria-labelledby', 'hx-h');
page.innerHTML = `
  <div class="ih"><h2 id="hx-h">Your games</h2><span class="lbl2" id="hx-src">Saved in this browser</span></div>
  <div class="rkstats" id="hx-stats"></div>
  <div class="sheet">
    <div class="hx-tools">
      <label class="hx-me"><span class="lbl2">Your name in PGN files</span><input id="hx-name" type="text" maxlength="40" placeholder="You" autocomplete="nickname" spellcheck="false"></label>
      <span class="sp"></span>
      <button class="btn" type="button" id="hx-imp-t" aria-expanded="false" aria-controls="hx-imp">Import PGN</button>
      <button class="btn" type="button" id="hx-exp">Export all</button>
    </div>
    <div class="hx-imp" id="hx-imp" hidden>
      <label class="lbl2" for="hx-pgn">Paste one or more games, or choose a .pgn file</label>
      <textarea id="hx-pgn" spellcheck="false" placeholder="[White &quot;...&quot;]&#10;1. e4 e5 2. Nf3 Nc6 ..."></textarea>
      <div class="row2"><button class="btn primary" type="button" id="hx-imp-go">Import</button><button class="btn" type="button" id="hx-file-b">Choose file…</button><input type="file" id="hx-file" accept=".pgn,.txt,text/plain,application/x-chess-pgn" hidden></div>
      <p class="lbl2 hx-msg" id="hx-imp-msg" role="status"></p>
    </div>
    <p class="lbl2 hx-note" id="hx-dlnote" hidden>Inside Claude, PGN downloads are saved as .pgn.txt because .pgn files are not allowed there. Rename the file to .pgn if your chess app asks for it.</p>
    <div class="hx-filt" id="hx-filt">
      <div class="chips" role="group" aria-label="Result" id="hx-fr"></div>
      <div class="chips" role="group" aria-label="Game type" id="hx-ft"></div>
      <label class="sr" for="hx-q">Search by opponent</label><input id="hx-q" type="search" placeholder="Search by opponent" autocomplete="off">
    </div>
    <div class="hx-undo" id="hx-undo" role="status" hidden></div>
    <ul class="hx-list" id="hx-list" aria-label="Saved games"></ul>
    <div class="more hx-more" id="hx-morebox" hidden><button class="btn" type="button" id="hx-more">Show more</button></div>
  </div>`;
$('rank').insertAdjacentElement('afterend', page);

function filtered(){
  const q = F.q.trim().toLowerCase();
  return load().filter(g => (F.res === 'all' || g.r === F.res) && (F.type === 'all' || typeOf(g) === F.type)
    && (!q || [g.on, g.W, g.B, g.vx && g.vx.name].some(s => s && String(s).toLowerCase().includes(q))));
}
function rowHTML(g){
  const o = oppOf(g), n = sansOf(g).length, rp = canReplay(g), vs = `vs ${o.name}`;
  const meta = [`<time datetime="${new Date(g.t).toISOString()}" title="${esc(fullDate(g.t))}">${rel(g.t)}</time>`, g.m === 'vx' ? esc(g.on) : '', esc(whyTxt(g)),
    g.m === 'vx' || g.m === 'import' && !g.tc ? '' : tcTxt(g.tc) || 'No clock', rp ? `${Math.ceil(n / 2)} move${n > 2 ? 's' : ''}` : '',
    g.n != null ? `Chess960 #${g.n}` : '', g.m === 'import' ? 'Imported' : g.m === 'online' ? 'Online' : ''].filter(Boolean);
  const b = (act, txt, label, cls, dis) => `<button class="btn${cls ? ' ' + cls : ''}" type="button" data-act="${act}" aria-label="${esc(label + ' ' + vs)}"${dis ? ` disabled title="${esc(dis)}"` : ''}>${txt}</button>`;
  const acts = rp ? [b('replay', 'Replay', 'Replay game', 'go'),
      g.n == null ? b('review', 'Review', 'Review game', '', n < 2 ? 'Too short to review' : '') : '',
      b('analyse', 'Analyse', 'Analyse game'), b('copy', 'Copy PGN', 'Copy PGN of game'), b('dl', 'Download PGN', 'Download PGN of game'), b('del', 'Delete', 'Delete game', 'del')].join('')
    : b('del', 'Delete', 'Delete game', 'del');
  return `<li class="hxrow" data-id="${esc(g.id)}">${thumb(g)}<div class="hx-body"><div class="hx-top">${o.av}<span class="hx-name">${esc(o.name)}</span>${o.elo ? `<span class="hx-elo">${esc(o.elo)}</span>` : ''}${resChip(g)}</div>
    <div class="hx-meta">${meta.map(x => `<span>${x}</span>`).join('')}</div></div><div class="hx-acts">${acts}</div></li>`;
}
function renderList(){
  const L = load(), rows = filtered(), box = $('hx-list');
  if (!L.length) {
    box.innerHTML = `<li class="hx-empty"><p><b>No games yet.</b> Every game you finish against Stockfish, the bots, in Chess960 or in the variants is saved here, ready to replay, review or export as PGN.</p><button class="btn primary" type="button" data-go="play">Play a game</button></li>`;
  } else if (!rows.length) {
    box.innerHTML = `<li class="hx-empty"><p>No games match these filters.</p><button class="btn" type="button" id="hx-clear">Clear filters</button></li>`;
  } else { ensureSprite(); box.innerHTML = rows.slice(0, F.shown).map(rowHTML).join(''); }
  $('hx-morebox').hidden = rows.length <= F.shown;
  $('hx-more').textContent = `Show more (${rows.length - Math.min(F.shown, rows.length)} left)`;
}
function render(){
  const L = load(), c = {win:0, draw:0, loss:0}; L.forEach(g => { if (c[g.r] != null) c[g.r]++; });
  const dec = c.win + c.draw + c.loss;
  $('hx-src').textContent = L.length ? `Saved in this browser · newest first` : 'Saved in this browser';
  $('hx-stats').innerHTML = [[L.length, 'Games'], [c.win, 'Wins'], [c.draw, 'Draws'], [c.loss, 'Losses'], [dec ? Math.round(c.win / dec * 100) + '%' : '–', 'Win %']]
    .map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  const ty = {std:0, '960':0, vx:0, online:0}; L.forEach(g => ty[typeOf(g)]++);
  const chip = (attr, v, txt, n, cur) => `<button type="button" data-${attr}="${v}" aria-pressed="${cur === v}">${txt}${n == null ? '' : ` <i>${n}</i>`}</button>`;
  $('hx-fr').innerHTML = chip('fr', 'all', 'All', L.length, F.res) + chip('fr', 'win', 'Wins', c.win, F.res) + chip('fr', 'draw', 'Draws', c.draw, F.res) + chip('fr', 'loss', 'Losses', c.loss, F.res);
  $('hx-ft').innerHTML = chip('ft', 'all', 'All types', null, F.type) + chip('ft', 'std', 'Standard', ty.std, F.type) + chip('ft', '960', 'Chess960', ty['960'], F.type)
    + chip('ft', 'vx', 'Variants', ty.vx, F.type) + chip('ft', 'online', 'Online', ty.online, F.type);
  $('hx-filt').hidden = !L.length;
  $('hx-exp').disabled = !L.some(canReplay);
  $('hx-dlnote').hidden = !(window.claude && window.claude.use);
  if (document.activeElement !== $('hx-name')) $('hx-name').value = store.get(NKEY, '') || '';
  renderList();
}
function refresh(){ if (mode === 'games') render(); }
const byId = id => load().find(g => g.id === id);

/* delete with undo */
let undo = null;
function hideUndo(){ if (undo) clearTimeout(undo.timer); undo = null; $('hx-undo').hidden = true; $('hx-undo').innerHTML = ''; }
function del(id){
  const L = load(), i = L.findIndex(g => g.id === id); if (i < 0) return;
  const [g] = L.splice(i, 1); persist();
  if (undo) clearTimeout(undo.timer);
  undo = {g, i, timer:setTimeout(hideUndo, 12000)};
  render();
  const u = $('hx-undo'); u.hidden = false;
  u.innerHTML = `<span>Deleted the game ${esc(g.m === 'vx' ? 'of ' + (g.vx ? g.vx.name : 'a variant') : 'vs ' + oppOf(g).name)}.</span><button class="btn" type="button" id="hx-undo-b">Undo</button>`;
  $('hx-undo-b').focus({preventScroll:true});
}
function restore(){
  if (!undo) return;
  const {g, i} = undo, L = load(); hideUndo();
  if (!L.some(x => x.id === g.id)) { L.splice(Math.min(i, L.length), 0, g); persist(); }
  render(); toast('Game restored');
  const row = document.querySelector(`#hx-list [data-id="${CSS.escape(g.id)}"] [data-act]`); if (row) row.focus({preventScroll:true});
}

function act(a, g){
  if (!g) return;
  if (a === 'replay') openReplay(g.id);
  else if (a === 'review') reviewGame(g);
  else if (a === 'analyse') analyseGame(g);
  else if (a === 'copy') copyPgn(pgnOf(g), 'PGN');
  else if (a === 'dl') saveFile(fileBase(g), pgnOf(g));
  else if (a === 'del') del(g.id);
}
page.addEventListener('click', e => {
  const t = e.target;
  const b = t.closest('[data-act]'); if (b) { const row = b.closest('[data-id]'); act(b.dataset.act, row && byId(row.dataset.id)); return; }
  const fr = t.closest('[data-fr]'); if (fr) { F.res = fr.dataset.fr; F.shown = PAGE; render(); $('hx-fr').querySelector(`[data-fr="${F.res}"]`).focus(); return; }
  const ft = t.closest('[data-ft]'); if (ft) { F.type = ft.dataset.ft; F.shown = PAGE; render(); $('hx-ft').querySelector(`[data-ft="${F.type}"]`).focus(); return; }
  if (t.closest('#hx-clear')) { F.res = F.type = 'all'; F.q = ''; $('hx-q').value = ''; F.shown = PAGE; render(); return; }
  if (t.closest('#hx-undo-b')) restore();
});
$('hx-more').addEventListener('click', () => { F.shown += PAGE; renderList(); });
$('hx-q').addEventListener('input', e => { F.q = e.target.value; F.shown = PAGE; renderList(); });
$('hx-name').addEventListener('input', e => store.set(NKEY, clean(e.target.value).replace(/[\[\]]/g, '').slice(0, 40)));
$('hx-name').addEventListener('change', () => { $('hx-name').value = store.get(NKEY, '') || ''; });
$('hx-imp-t').addEventListener('click', () => {
  const box = $('hx-imp'), open = box.hidden; box.hidden = !open; $('hx-imp-t').setAttribute('aria-expanded', open);
  if (open) $('hx-pgn').focus();
});
$('hx-exp').addEventListener('click', () => { const t = allPgn(); if (t) saveFile('lucena-games', t); });
function reportImport(o){
  const parts = [`Imported ${o.ok} game${o.ok === 1 ? '' : 's'}.`];
  if (o.bad) parts.push(`${o.bad} could not be read.`);
  if (o.dup) parts.push(`${o.dup} already in your list.`);
  const msg = o.ok + o.bad + o.dup ? parts.join(' ') : 'No games found in that text.';
  $('hx-imp-msg').textContent = msg; $('hx-imp-msg').classList.toggle('bad', !o.ok);
  toast(msg);
  if (o.ok) { F.res = F.type = 'all'; F.q = ''; $('hx-q').value = ''; F.shown = PAGE; }
  render();
}
$('hx-imp-go').addEventListener('click', () => { const t = $('hx-pgn').value; if (!t.trim()) { $('hx-pgn').focus(); return; } const o = importText(t); if (o.ok) $('hx-pgn').value = ''; reportImport(o); });
$('hx-file-b').addEventListener('click', () => $('hx-file').click());
$('hx-file').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  let t = ''; try { t = await f.text(); } catch(err){ toast('Could not read that file.'); return; }
  e.target.value = '';
  reportImport(importText(t));
});

/* ---------- replay ---------- */
const RP = {g:null, w:null, idx:0, orient:'w', timer:null};
const panel = document.createElement('section');
panel.className = 'sheet'; panel.id = 'replay-panel'; panel.hidden = true; panel.setAttribute('aria-labelledby', 'rp-h');
panel.innerHTML = `
  <div class="hd"><div class="eyebrow" id="rp-eye">Replay</div><div class="players" id="rp-h">Replay</div></div>
  <p class="status" id="rp-status" aria-live="polite"></p>
  <div class="navbar" id="rp-nav">
    <button class="btn icon" type="button" data-rp="start" aria-label="Start position"><svg class="stp" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.5v13M19 5.8v12.4L9.5 12z"/></svg></button>
    <button class="btn icon" type="button" data-rp="prev" aria-label="Previous move"><svg class="stp" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5.8v12.4L7.5 12z"/></svg></button>
    <button class="btn rp-play" type="button" data-rp="play" aria-pressed="false" aria-label="Play through the game">Play</button>
    <button class="btn icon" type="button" data-rp="next" aria-label="Next move"><svg class="stp" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.8v12.4l9.5-6.2z"/></svg></button>
    <button class="btn icon" type="button" data-rp="end" aria-label="Final position"><svg class="stp" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5.5v13M5 5.8v12.4l9.5-6.2z"/></svg></button>
    <span class="rp-r"><span class="lbl2 rp-pos" id="rp-pos"></span><button class="btn" type="button" data-rp="flip" aria-label="Flip board">Flip</button></span>
  </div>
  <div class="moves" id="rp-moves"></div>
  <div class="actions">
    <button class="btn" type="button" data-go="games">← Your games</button>
    <span class="sp"></span>
    <button class="btn" type="button" data-ra="review">Review</button>
    <button class="btn" type="button" data-ra="analyse">Analyse</button>
    <button class="btn" type="button" data-ra="copy">Copy PGN</button>
    <button class="btn" type="button" data-ra="dl">Download PGN</button>
  </div>`;
$('stage').appendChild(panel);

function stopPlay(){ if (RP.timer) clearInterval(RP.timer); RP.timer = null; const b = panel.querySelector('[data-rp="play"]'); b.setAttribute('aria-pressed', 'false'); b.textContent = 'Play'; b.setAttribute('aria-label', 'Play through the game'); }
function startPlay(){
  if (!RP.w) return;
  if (RP.idx >= RP.w.fens.length - 1) rpGo(0);
  const b = panel.querySelector('[data-rp="play"]'); b.setAttribute('aria-pressed', 'true'); b.textContent = 'Pause'; b.setAttribute('aria-label', 'Pause');
  RP.timer = setInterval(() => { if (mode !== 'replay' || !RP.w) return stopPlay(); rpGo(RP.idx + 1); if (RP.idx >= RP.w.fens.length - 1) stopPlay(); }, 900);
}
function rpBoard(){
  const W = RP.w;
  B.G = new Chess(W ? W.fens[RP.idx] : undefined); B.orient = RP.orient; B.last = W && RP.idx ? W.last[RP.idx - 1] : null;
  B.sel = null; B.hint = null; B.badge = null; B.set = 'classic'; B.canMove = () => false; B.onMove = () => {};
  drawArrows([]); renderBoard();
}
function rpGo(i){
  if (!RP.w) return;
  i = Math.max(0, Math.min(RP.w.fens.length - 1, i));
  if (Math.abs(i - RP.idx) > 1) boardJump();
  RP.idx = i;
  rpBoard();
  const n = RP.w.fens.length - 1, box = $('rp-moves');
  $('rp-pos').textContent = `${RP.idx} / ${n}`;
  box.innerHTML = RP.w.log.length ? scoresheet(RP.w.log, {cur:RP.idx - 1, click:true}) : '<div class="empty">No moves.</div>';
  const cur = box.querySelector('.mv.cur');
  if (cur) box.scrollTop += cur.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2;
  else box.scrollTop = 0;
  panel.querySelector('[data-rp="start"]').disabled = panel.querySelector('[data-rp="prev"]').disabled = RP.idx === 0;
  panel.querySelector('[data-rp="end"]').disabled = panel.querySelector('[data-rp="next"]').disabled = RP.idx === n;
}
function rpRender(){
  const g = RP.g, act = panel.querySelector('.actions');
  act.querySelectorAll('[data-ra]').forEach(b => { b.hidden = !g; });
  if (!g) {
    RP.w = null; $('rp-eye').textContent = 'Replay'; $('rp-h').textContent = 'No game to replay';
    $('rp-status').textContent = 'Finish a game, or import a PGN on the Your games page, and it will be ready to replay here.'; $('rp-status').className = 'status info';
    $('rp-moves').innerHTML = ''; $('rp-pos').textContent = '';
    panel.querySelectorAll('[data-rp]').forEach(b => { if (b.dataset.rp !== 'flip') b.disabled = true; });
    rpBoard(); return;
  }
  panel.querySelectorAll('[data-rp]').forEach(b => { b.disabled = false; });
  const nm = namesOf(g), side = (c, n, e) => `<span class="side"><i class="chip ${c}"></i>${esc(n)}${e ? ` <span class="elo">${esc(e)}</span>` : ''}</span>`;
  $('rp-h').innerHTML = `${side('w', nm.w, nm.we)}<span class="res">${g.res === '1/2-1/2' ? '½–½' : esc(g.res || '*')}</span>${side('b', nm.b, nm.be)}`;
  $('rp-eye').textContent = ['Replay', g.n != null ? `Chess960 #${g.n}` : g.m === 'import' ? 'Imported game' : g.m === 'online' ? 'Online game' : '', g.m === 'import' && g.h && g.h.Event && g.h.Event !== '?' ? g.h.Event : '',
    new Date(g.t).toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'}), tcTxt(g.tc)].filter(Boolean).join(' · ');
  const t = g.res === '*' ? 'Game unfinished.' : termOf(g, nm).replace(/^Unterminated$/, 'Game over') + '.';
  $('rp-status').textContent = t; $('rp-status').className = 'status ' + (g.r === 'win' ? 'good' : g.r === 'loss' ? 'bad' : 'info');
  const rv = act.querySelector('[data-ra="review"]'); rv.hidden = g.n != null; rv.disabled = RP.w.sans.length < 2;
  rpGo(RP.idx);
}
function rpLoad(g){
  stopPlay(); boardJump();
  RP.g = g || null; RP.w = g ? walk(g) : null; RP.idx = 0; RP.orient = g && g.u === 'b' ? 'b' : 'w';
}
function openReplay(id){ const g = byId(id); if (!g || !canReplay(g)) return; rpLoad(g); setMode('replay'); try { window.scrollTo({top:0, behavior:'smooth'}); } catch(e){} }
panel.addEventListener('click', e => {
  const r = e.target.closest('[data-rp]');
  if (r && !r.disabled) {
    const k = r.dataset.rp;
    if (k === 'flip') { RP.orient = RP.orient === 'w' ? 'b' : 'w'; rpBoard(); return; }
    if (k === 'play') { if (RP.timer) stopPlay(); else startPlay(); return; }
    stopPlay();
    if (RP.w) rpGo(k === 'start' ? 0 : k === 'end' ? RP.w.fens.length - 1 : RP.idx + (k === 'next' ? 1 : -1));
    return;
  }
  const mv = e.target.closest('#rp-moves [data-k]'); if (mv) { stopPlay(); rpGo(+mv.dataset.k + 1); return; }
  const a = e.target.closest('[data-ra]'); if (a && RP.g) { stopPlay(); act(a.dataset.ra, RP.g); }
});
document.addEventListener('keydown', e => {
  if (mode !== 'replay' || !RP.w || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,select,[contenteditable]')) return;
  const k = e.key, n = RP.w.fens.length - 1;
  if (k === 'ArrowLeft') rpGo(RP.idx - 1); else if (k === 'ArrowRight') rpGo(RP.idx + 1); else if (k === 'Home') rpGo(0); else if (k === 'End') rpGo(n);
  else if (k === 'f' || k === 'F') { RP.orient = RP.orient === 'w' ? 'b' : 'w'; rpBoard(); }
  else return;
  if (k !== 'f' && k !== 'F') stopPlay();
  e.preventDefault();
});

/* ---------- pages and entry points ---------- */
LX.page('games', {el:'games', stage:false, nav:{label:'Games', icon:ICON}, enter(){ render(); }, leave(){ hideUndo(); }});
LX.page('replay', {el:'replay-panel', stage:true, typed:false,
  enter(){ if (!RP.g || !byId(RP.g.id)) { const g = load().find(canReplay); rpLoad(g || null); } else RP.w = walk(RP.g); rpRender(); },
  leave(){ stopPlay(); }});

const saved = document.createElement('p');
saved.className = 'hx-saved'; saved.id = 'hx-saved'; saved.hidden = true;
saved.innerHTML = '<button type="button" class="hx-link" data-go="games">Saved to Your games →</button>';
$('play-status').insertAdjacentElement('afterend', saved);
function syncSaved(){ saved.hidden = !(inPlay() && PL.over && PL.gid && load().some(g => g.id === PL.gid)); }
try { new MutationObserver(syncSaved).observe($('play-status'), {childList:true, characterData:true, subtree:true}); } catch(e){}
LX.on('mode', syncSaved);
LX.on('game:start', syncSaved);
{
  const yg = document.createElement('button'); yg.className = 'btn'; yg.type = 'button'; yg.dataset.go = 'games'; yg.textContent = 'Your games';
  $('to-review').insertAdjacentElement('afterend', yg);
  const q = document.querySelector('#home .quick');
  if (q) { const h = document.createElement('button'); h.type = 'button'; h.dataset.go = 'games'; h.textContent = 'Your games'; q.appendChild(h); }
}

/* test and integration hooks */
window.HX = {load:() => load().slice(), record, recordVx, merge, pgnOf, allPgn, importText, splitPgn, openReplay, RP, xfen, n960From};

const css = document.createElement('style'); css.id = 'ft-history-css';
css.textContent = `
.hx-tools{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;padding:12px 16px;border-bottom:1px solid var(--line)}
.hx-tools .sp{flex:1 1 0}
.hx-me{display:flex;flex-direction:column;gap:2px;flex:1 1 220px;max-width:340px;min-width:0}
.hx-me input,.hx-filt input[type=search]{font-size:17px;padding:6px 14px;min-height:46px;border:1px solid var(--line);border-radius:8px;background:var(--surface2);min-width:0;width:100%}
.hx-imp{padding:12px 16px;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:8px}
.hx-imp textarea{width:100%;min-height:130px;font-size:16px;border:1px solid var(--line);border-radius:8px;background:var(--surface2);padding:10px 12px;resize:vertical;font-family:var(--hand)}
.hx-msg{margin:0}.hx-msg:empty{display:none}
.hx-note{margin:0;padding:8px 16px;border-bottom:1px solid var(--line);font-size:15px}
.hx-filt{padding:12px 16px;border-bottom:1px solid var(--line)}
.hx-filt .chips{margin-bottom:8px}

.hx-undo{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:8px 16px;background:var(--gold-soft);border-bottom:1px solid var(--line);font-size:17px}
.hx-list{list-style:none;margin:0;padding:0}
.hxrow{display:grid;grid-template-columns:72px minmax(0,1fr) auto;gap:8px 14px;align-items:center;padding:12px 16px;border-bottom:1px solid var(--rule)}
.hxrow:last-child{border-bottom:0}
.hx-mini{width:72px;height:72px;display:block;border-radius:10px}
.hx-mini .l{fill:var(--sq-l)}.hx-mini .d{fill:var(--sq-d)}.hx-mini.none{opacity:.3}
.hx-body{min-width:0;display:flex;flex-direction:column;gap:4px}
.hx-top{display:flex;align-items:center;gap:8px 10px;min-width:0}
.hx-name{font-weight:600;font-size:19px;color:var(--ink2);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hx-elo{font-size:16px;color:var(--muted);font-variant-numeric:tabular-nums;flex:none}
.hx-res{flex:none;font-size:14px;font-weight:600;line-height:1.6;padding:0 10px;border-radius:5px;border:1px solid var(--line);color:var(--muted);white-space:nowrap}
.hx-res.win{color:var(--green-tx);border-color:color-mix(in srgb,var(--green) 55%,var(--line));background:var(--green-soft)}
.hx-res.loss{color:var(--red-tx);border-color:color-mix(in srgb,var(--red) 50%,var(--line));background:var(--red-soft)}
.hx-res.draw{color:var(--ink2);border-color:var(--line);background:var(--surface2)}
.hx-meta{display:flex;flex-wrap:wrap;gap:0 12px;font-size:16px;color:var(--muted)}
.hx-meta time{color:var(--ink)}
.hx-acts{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;max-width:590px}
.hx-acts .btn{font-size:13px;padding:3px 12px;min-height:40px}
.hx-acts .btn.go{--bt:var(--green-tx);--bb:color-mix(in srgb,var(--green) 55%,var(--line));--bl:color-mix(in srgb,var(--green) 55%,var(--line))}
.hx-acts .btn.del{--bt:var(--muted)}
.hx-acts .btn.del:hover{--bt:var(--red-tx);--bb:var(--red);--bl:var(--red)}
.hx-empty{padding:26px 18px;display:flex;flex-direction:column;align-items:flex-start;gap:12px}
.hx-empty p{margin:0;max-width:56ch;color:var(--muted)}
.hx-empty b{color:var(--ink)}
.hx-more{margin:0;padding:12px 16px;border-top:1px solid var(--rule)}
.hx-saved{margin:0;padding:6px 18px;border-bottom:1px solid var(--line)}
.hx-link{background:none;border:0;padding:4px 0;color:var(--blue-tx);font-size:16px;font-weight:500;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.rp-r{margin-left:auto;display:inline-flex;align-items:center;gap:6px}
.rp-pos{font-variant-numeric:tabular-nums;min-width:4.5em;text-align:center}
#replay-panel .navbar .rp-play{min-width:5.2em}
@media (max-width:900px){.hxrow{grid-template-columns:64px minmax(0,1fr)}.hx-mini{width:64px;height:64px}.hx-acts{grid-column:1/-1;justify-content:flex-start;max-width:none}}
@media (max-width:700px){.hx .btn,.hx .chips button,#replay-panel .btn,.hx-link{min-height:44px}.hx-me input,.hx-filt input[type=search]{min-height:46px}.hx-tools .sp{display:none}}
@media (max-width:520px){.hx .rkstats{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.hx .rkstats div{padding:6px 4px;align-items:center;text-align:center;min-width:0}.hx .rkstats b{font-size:clamp(17px,5.4vw,24px)}.hx .rkstats span{font-size:12px;white-space:nowrap}#replay-panel .navbar{padding-inline:14px}#replay-panel .navbar .rp-play{min-width:4em}}
@media (max-width:420px){.hxrow{grid-template-columns:52px minmax(0,1fr);gap:8px 10px;padding:10px}.hx-mini{width:52px;height:52px}.hx-top{gap:6px 8px}.hx-top .bav{width:24px;height:24px}.hx-acts .btn{padding:3px 9px}}
`;
document.head.appendChild(css);
})();
