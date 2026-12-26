/* ================= accounts: Create account and Log in =================
   A Lucena account is a username, an avatar and a rating, tied to the viewer's Claude sign-in (the `user`
   capability), so there is no password to type. Where the `db` capability lets this viewer write, the public
   profile lives in players/<id> (everyone reads it, each person writes only their own), usernames are claimed in
   handles/<name>, and the games sync through the private data/users/<id>/sync (the country for Tournaments >
   Near you through data/users/<id>/prefs). Otherwise (view-only sharing,
   GitHub Pages, signed out) the account is kept in this browser (ch.acct, one profile per sign-in).
   - window.ACCT: me() -> {name, rating, av, provisional} or null when logged out; av(key, px) -> avatar markup;
     verify(by, name) -> false when that username belongs to another account, else true or null (unknown);
     open(view); ready() -> Promise; state(). LX event 'acct' {on, name, rating} after every change.
   - Rating: Elo over rated games (Stockfish at a set level, the celebrity and philosopher bots, people online),
     starting from the estimate of your past games (HUMAN.estimate). Not rated: take-backs, the human-like bot,
     variants and same-device games. The record (won, drawn, lost) counts every finished game since you joined. */
(() => {
const LKEY = 'ch.acct', HRE = /^[A-Za-z0-9_]{3,20}$/, AVRE = /^[kqrbnpm][0-7]$/, PHRE = /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+\/=]{40,14000}$/;
const RESERVED = new Set(['admin', 'administrator', 'lucena', 'lucenachess', 'stockfish', 'bot', 'guest', 'you', 'claude', 'anthropic',
  'mod', 'moderator', 'system', 'support', 'official', 'opponent', 'friend', 'anonymous', 'null', 'undefined']);
const COLS = [['#5E6B4E', '#4B563E', 'Moss'], ['#4F6474', '#3E505D', 'Slate'], ['#6C5D73', '#574A5D', 'Plum'], ['#A8743F', '#875B2F', 'Copper'],
  ['#8E3F33', '#722F25', 'Brick'], ['#B08A56', '#8F6E42', 'Brass'], ['#4E6B66', '#3D5551', 'Teal'], ['#8A5F63', '#6F4A4E', 'Rose']];
const PIECES = [['n', 'Knight'], ['k', 'King'], ['q', 'Queen'], ['r', 'Rook'], ['b', 'Bishop'], ['p', 'Pawn']];
const ICON = '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="17.5" r="12" fill="#A568CC"/><circle cx="16" cy="15.5" r="12" fill="#CE82FF"/><circle cx="16" cy="12" r="4.8" fill="#fff"/><path d="M7.9 23.6c1.5-3.9 4.6-5.9 8.1-5.9s6.6 2 8.1 5.9A11.6 11.6 0 0 1 16 27.1a11.6 11.6 0 0 1-8.1-3.5z" fill="#fff"/></svg>';
const RES = {win:'w', draw:'d', loss:'l'};
const num = (v, lo, hi, d) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d;
const hl = h => String(h).toLowerCase();
const fmtDate = t => { try { return new Date(t).toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric'}); } catch(e){ return ''; } };
function ago(t){
  const s = (Date.now() - t) / 1000; if (!(s >= 0)) return '';
  if (s < 90) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 7 * 86400) { const d = Math.round(s / 86400); return `${d} ${d === 1 ? 'day' : 'days'} ago`; }
  return fmtDate(t);
}

/* ---------- avatars: a white piece (or Ponder) on a colour ---------- */
const glyph = (k, s) => k === 'm' ? (window.MASCOT ? MASCOT('wave', s) : '') : (CBURNETT['w' + k.toUpperCase()] || '');
/* a photo, when that person has added one, takes the place of the piece; names look theirs up in the player list */
const photoOf = h => { if (typeof h !== 'string') return ''; if (P && hl(P.h) === hl(h)) return P.ph || ''; const p = players.find(x => x.hl === hl(h)); return p && p.ph || ''; };
function av(key, px, who, raw){
  const ph = raw != null ? raw : photoOf(who);
  if (ph && PHRE.test(ph)) { const s = Math.max(16, +px || 40); return `<span class="acav acav-p" style="width:${s}px;height:${s}px" aria-hidden="true"><img src="${ph}" alt=""></span>`; }
  const k = AVRE.test(key) ? key : 'n0', c = COLS[+k[1]], s = Math.max(16, +px || 40);
  return `<span class="acav${k[0] === 'm' ? ' acav-m' : ''}" style="--ac:${c[0]};--al:${c[1]};width:${s}px;height:${s}px" aria-hidden="true">${glyph(k[0], s)}</span>`;
}

/* ---------- state ---------- */
/* ch.acct: {v, p:{<sign-in id or 'local'>: profile}, on:{<id>: true when logged in}, last, dis}; other tabs and other
   sign-ins share it, so every write re-reads it and changes only this sign-in's entries */
let L = {v:1, p:{}, on:{}, dis:0};
function loadL(){
  const v = store.get(LKEY, null);
  L = v && typeof v === 'object' && v.v === 1 ? v : {v:1, p:{}, on:{}, dis:0};
  if (!L.p || typeof L.p !== 'object') L.p = {};
  if (!L.on || typeof L.on !== 'object') L.on = {};
}
function saveMine(){
  const dis = L.dis || 0; loadL();
  if (P) L.p[key] = Object.assign({}, P, {sync:remote}); else delete L.p[key];
  if (on && P) L.on[key] = true; else delete L.on[key];
  L.last = key; L.dis = Math.max(dis, +L.dis || 0);
  store.set(LKEY, L);
}
/* anything read back (this browser, the database, other players) goes through here */
function cleanP(x){
  if (!x || typeof x !== 'object' || typeof x.h !== 'string' || !HRE.test(x.h)) return null;
  const rc = x.rec && typeof x.rec === 'object' ? x.rec : {}, R = k => num(rc[k], 0, 1e7, 0), r = num(x.r, 100, 3400, 1200);
  const rh = (Array.isArray(x.rh) ? x.rh : []).filter(e => Array.isArray(e) && e.length === 2).slice(-60).map(e => [num(e[0], 0, 9e15, 0), num(e[1], 100, 3400, r)]);
  const b = x.best && typeof x.best === 'object' && typeof x.best.r === 'number' ? x.best : null;
  return {v:1, h:x.h, av:AVRE.test(x.av) ? x.av : 'n0', ph:typeof x.ph === 'string' && PHRE.test(x.ph) ? x.ph : '', since:num(x.since, 0, 9e15, 0), upd:num(x.upd, 0, 9e15, 0), r, pk:Math.max(r, num(x.pk, 100, 3400, r)),
    rc:num(x.rc, 0, 1e7, 0), rh, rec:{w:R('w'), d:R('d'), l:R('l'), pw:R('pw'), pd:R('pd'), pl:R('pl')},
    best:b ? {r:num(b.r, 100, 3400, 100), n:(typeof b.n === 'string' ? b.n : '').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 40) || 'Opponent', t:num(b.t, 0, 9e15, 0)} : null};
}
const pubOf = p => ({v:1, h:p.h, av:p.av, ph:p.ph || '', since:p.since, upd:p.upd, r:p.r, pk:p.pk, rc:p.rc, rh:p.rh, rec:p.rec, best:p.best});

let user = null, db = null, uid = null, cname = '', key = 'local', canW = null, ready = false, busy = false;
let P = null, on = false, remote = 'none', conflict = false;   // remote: 'db' synced, 'local' this browser only, 'none' no account
let players = [], lbState = 'off', lbOff = null;
let view = null, shown = '', note = '', noteKind = '', del = false;
const F = {pc:'n', co:String(Math.floor(Math.random() * COLS.length))};

/* until the sign-in is known, trust this browser: no flash of "Create account" for someone logged in */
function provisional(){
  const k = L.last, p = k && L.on[k] ? cleanP(L.p[k]) : null;
  if (p) { P = p; on = true; key = k; remote = L.p[k].sync === 'db' ? 'db' : 'local'; }
}
function persist(noPush){ if (!P) return; saveMine(); if (!noPush) pushSoon(); }
function changed(){
  renderHd(); renderBan();
  if (mode === 'acct') renderPage();
  LX.emit('acct', {on, name:on && P ? P.h : null, rating:on && P ? P.r : null});
}
const setNote = (t, k) => { note = t || ''; noteKind = k || ''; };

/* ---------- the database ---------- */
let initP = null;
function init(){
  return initP || (initP = (async () => {
    const use = n => { try { return window.claude && window.claude.use ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null); } catch(e){ return Promise.resolve(null); } };
    [user, db] = await Promise.all([use('user'), use('db')]);
    if (user) try { const me = await user.me(); uid = me && typeof me.id === 'string' && me.id ? me.id : null; cname = me && typeof me.name === 'string' ? me.name.slice(0, 60) : ''; } catch(e){}
    if (!uid) db = null;
    key = uid || 'local';
    if (db && user) try { canW = await user.can('data.write'); } catch(e){ canW = null; }
    loadL();
    const lp = cleanP(L.p[key]), lsync = L.p[key] && L.p[key].sync;
    P = lp; remote = lp ? (lsync === 'db' ? 'db' : 'local') : 'none'; on = !!lp && !!L.on[key];
    if (db) {
      lbWatch();
      let rp = null, got = false;
      try { const s = await db.doc('players/' + uid).get(); got = true; rp = s.exists ? cleanP(s.data()) : null; } catch(e){}
      if (got && rp) { if (!lp || rp.upd >= lp.upd) P = rp; remote = 'db'; persist(true); if (lp && lp.upd > rp.upd) pushSoon(); }
      else if (got && lp && lsync === 'db') {   // deleted on another device, or removed by the site's owner
        P = null; remote = 'none'; on = false; saveMine();
        setNote('Your account was deleted, so you are logged out. Your games are still in Your games.', 'bad');
      } else if (got && lp && canW !== false) await upload();
    }
    ready = true; changed();
    if (on && remote === 'db') { pullGames(); pullPrefs(); }
  })());
}
function writeFail(e){
  if (e && ['invalid_argument', 'not_granted', 'revoked', 'capability_disabled', 'capability_removed'].includes(e.code)) { canW = false; remote = 'local'; persist(true); changed(); }
}
/* claim a username: lease the handles/<name> slot, then write it only if nobody else holds it (db.d.ts: "claim a slot") */
async function claim(h){
  const ref = db.doc('handles/' + hl(h));
  let a; try { a = await ref.acquire({holder:uid, ttlMs:6000}); } catch(e){ return e && e.code === 'invalid_argument' ? 'noaccess' : 'error'; }
  if (!a || !a.acquired) return 'busy';
  try {
    const s = await ref.get(), d = s.exists ? s.data() : null;
    if (d && typeof d.by === 'string' && d.by && d.by !== uid) return 'taken';
    if (!d || d.by !== uid) await ref.set({by:uid, h, t:Date.now()});
    return 'ok';
  } catch(e){ return e && e.code === 'invalid_argument' ? 'noaccess' : 'error'; }
}
async function release(h){ try { const ref = db.doc('handles/' + hl(h)), s = await ref.get(); if (s.exists && s.data().by === uid) await ref.delete(); } catch(e){} }
/* an account made in this browser before it could sync goes up as soon as the database takes it */
async function upload(){
  if (!db || !P || canW === false) return;
  const c = await claim(P.h);
  if (c === 'ok') { try { await db.doc('players/' + uid).set(pubOf(P)); remote = 'db'; conflict = false; persist(true); pullPrefs(); } catch(e){ writeFail(e); } }
  else if (c === 'taken') conflict = true;
  else if (c === 'noaccess') canW = false;
}
let pushT = 0, wq = Promise.resolve();
function pushSoon(){ if (remote !== 'db' || !db) return; clearTimeout(pushT); pushT = setTimeout(() => { wq = wq.then(push, push); }, 1200); }
async function push(){ if (remote !== 'db' || !P || !db) return; try { await db.doc('players/' + uid).set(pubOf(P)); } catch(e){ writeFail(e); } }
function lbWatch(){
  if (!db || lbOff) return;
  lbState = 'wait';
  try {
    lbOff = db.collection('players').orderBy('r', 'desc').limit(100).onSnapshot(snap => {
      players = snap.docs.map(d => { const p = d.exists ? cleanP(d.data()) : null; return p ? Object.assign(p, {id:d.id, hl:hl(p.h)}) : null; }).filter(Boolean);
      lbState = 'on';
      const mine = players.find(p => p.id === uid);   // played on another device meanwhile
      if (mine && P && remote === 'db' && mine.upd > P.upd) { P = cleanP(mine); persist(true); changed(); } else renderLb();
    }, () => { lbState = 'err'; lbOff = null; renderLb(); });
  } catch(e){ lbState = 'err'; }
}

/* ---------- games sync (private: data/users/<id>/sync) ---------- */
const SYNC = () => `data/users/${uid}/sync`;
let gT = 0, gq = Promise.resolve();
function gamesSoon(){ if (!on || remote !== 'db' || !db) return; clearTimeout(gT); gT = setTimeout(() => { gq = gq.then(pushGames, pushGames); }, 2500); }
async function pushGames(){
  if (!window.HX || remote !== 'db' || !db) return;
  let list = HX.load().slice(0, 150), body = null;
  for (let i = 0; i < 12; i++) { body = {v:1, upd:Date.now(), games:list}; if (JSON.stringify(body).length < 220000 || list.length < 2) break; list = list.slice(0, Math.floor(list.length * .75)); }
  try { await db.doc(SYNC()).set(body); } catch(e){}
}
async function pullGames(){
  if (!window.HX || !HX.merge || !db || !uid) return;
  try {
    const s = await db.doc(SYNC()).get(), d = s.exists ? s.data() : null, n = d && Array.isArray(d.games) ? HX.merge(d.games) : 0;
    if (n) toast(`${n} ${n === 1 ? 'game' : 'games'} from your other devices added to Your games`);
  } catch(e){}
  gamesSoon();
}

/* ---------- private settings that follow the account: data/users/<id>/prefs ----------
   {fed:'JPN', ft:<when>} is the country for Tournaments > Near you, {coach:'cat', ct:<when>} the coach. ft/extra.js and
   ft/coachpick.js keep this browser's copies (ch.fed, ch.coach) and decide which is newer when 'acct:fed' and
   'acct:coach' arrive after a log-in. */
const PREFS = () => `data/users/${uid}/prefs`;
const synced = () => !!(db && uid && on && remote === 'db');
async function pullPrefs(){
  if (!synced()) return;
  let d; try { d = cleanPrefs(await db.doc(PREFS()).get()); } catch(e){ return; }
  LX.emit('acct:fed', d.fed ? {c:d.fed, t:d.ft} : null); LX.emit('acct:coach', d.coach ? {id:d.coach, t:d.ct} : null); LX.emit('acct:gift', d.ny || null);
}
function cleanPrefs(s){
  const d = s.exists && s.data() || {}, o = {v:1};
  if (typeof d.fed === 'string' && /^[A-Z]{3}$/.test(d.fed)) { o.fed = d.fed; o.ft = num(d.ft, 0, 9e15, 0); }
  if (typeof d.coach === 'string' && /^[a-z]{2,20}$/.test(d.coach)) { o.coach = d.coach; o.ct = num(d.ct, 0, 9e15, 0); }
  if (typeof d.ny === 'number' && d.ny > 0) o.ny = num(d.ny, 0, 9e15, 0);
  return o;
}
let pq = Promise.resolve();
/* one thing changes, the rest of the document stays. Never left rejected, so the next one still runs */
function pushPrefs(patch){
  if (!synced()) return Promise.resolve(false);
  const ref = db.doc(PREFS());
  return pq = pq.then(async () => { const old = cleanPrefs(await ref.get()); await ref.set(Object.assign(old, patch)); }).then(() => true, () => false);
}
const pushFed = (c, t) => typeof c === 'string' && /^[A-Z]{3}$/.test(c) ? pushPrefs({fed:c, ft:num(t, 0, 9e15, Date.now())}) : Promise.resolve(false);
const pushCoach = (id, t) => typeof id === 'string' && /^[a-z]{2,20}$/.test(id) ? pushPrefs({coach:id, ct:num(t, 0, 9e15, Date.now())}) : Promise.resolve(false);

/* ---------- rating and record ---------- */
const sameDevice = d => d.local === true || /same device/i.test(String(d.opponent || ''));
function oppRating(d){
  if ((+d.takebacks || 0) > 0) return null;
  if (d.mode === 'online') return d.bot === true || d.opponentType === 'bot' ? null : num(d.oppElo, 100, 3400, null);
  if (d.mode === 'play' || d.mode === 'var') { const b = d.bot && typeof d.bot === 'object' ? d.bot : null; if (b && b.group === 'coach') return null; return num(b ? b.rating : d.elo, 100, 3400, null); }
  return null;
}
function onEnd(d){
  if (!on || !P || !d || !RES[d.result] || sameDevice(d)) return;
  const k = RES[d.result], human = d.mode === 'online' && !(d.bot === true || d.opponentType === 'bot');
  P.rec[k]++; if (human) P.rec['p' + k]++;
  const or = oppRating(d);
  if (or != null) {
    const E = 1 / (1 + Math.pow(10, (or - P.r) / 400)), S = k === 'w' ? 1 : k === 'd' ? .5 : 0, K = P.rc < 10 ? 40 : P.rc < 30 ? 24 : 16;
    const nr = Math.max(100, Math.min(3400, Math.round(P.r + K * (S - E)))), dl = nr - P.r;
    P.r = nr; P.rc++; P.pk = Math.max(P.pk, nr); P.rh.push([Date.now(), nr]); if (P.rh.length > 60) P.rh.splice(0, P.rh.length - 60);
    if (k === 'w' && (!P.best || or > P.best.r)) P.best = {r:or, n:String(d.opponent || (d.bot && d.bot.name) || 'Opponent').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 40), t:Date.now()};
    LX.emit('rating', {from:nr - dl, to:nr, delta:dl, opp:or, gid:d.gid || null, at:Date.now()});   // ft/extra.js shows it on the result card
  }
  P.upd = Date.now(); persist(); changed();
}
function onVx(d){
  if (!on || !P || !d || d.opp === 'friend' || !RES[d.result]) return;
  const k = RES[d.result]; P.rec[k]++; if (d.opp === 'online' && !d.bot) P.rec['p' + k]++;
  P.upd = Date.now(); persist(); changed();
}

/* ---------- actions ---------- */
async function create(h, avk){
  const base = window.HUMAN && HUMAN.estimate ? (() => { try { return HUMAN.estimate(); } catch(e){ return 1200; } })() : 1200, now = Date.now();
  const np = {v:1, h, av:avk, ph:F.ph || '', since:now, upd:now, r:base, pk:base, rc:0, rh:[[now, base]], rec:{w:0, d:0, l:0, pw:0, pd:0, pl:0}, best:null};
  let where = 'local';
  if (db && canW !== false) {
    const c = await claim(h);
    if (c === 'taken' || c === 'busy') return c;
    if (c === 'ok') { try { await db.doc('players/' + uid).set(pubOf(np)); where = 'db'; } catch(e){ if (e && e.code === 'invalid_argument') canW = false; } }
    else if (c === 'noaccess') canW = false;
  }
  P = np; remote = where; on = true; conflict = false; view = null; setNote('', ''); persist(true);
  changed();
  toast(`Welcome to Lucena Chess, ${h}!`, true);
  try { if (window.DUO2 && DUO2.confetti) DUO2.confetti(true); } catch(e){}
  if (where === 'db') { pullGames(); await pullPrefs(); }
  LX.emit('acct:new', {name:h});   // ft/coachpick.js asks for a coach if they have not picked one
  return 'ok';
}
async function save(h, avk){
  const renamed = hl(h) !== hl(P.h), old = P.h;
  if (renamed && remote === 'db') {
    const c = await claim(h);
    if (c === 'taken' || c === 'busy') return c;
    if (c !== 'ok') return 'error';
    release(old);
  }
  P.h = h; P.av = avk; P.ph = F.ph || ''; P.upd = Date.now(); view = null;
  if (remote !== 'db' && db && canW !== false) await upload();
  persist(); changed(); toast('Profile saved');
  return 'ok';
}
async function login(){
  await init();
  if (!P && db) { try { const s = await db.doc('players/' + uid).get(); const p = s.exists ? cleanP(s.data()) : null; if (p) { P = p; remote = 'db'; } } catch(e){} }
  if (!P) {
    view = 'new';
    setNote(uid ? `There's no Lucena Chess account for ${cname || 'your Claude sign-in'} yet. Create one below.` : "There's no account in this browser yet. Create one below.", '');
    return openPage();
  }
  on = true; view = null; setNote('', ''); persist(true); changed();
  toast(`Welcome back, ${P.h}!`);
  if (remote === 'db') { pullGames(); pullPrefs(); }
}
function logout(){ on = false; saveMine(); view = null; del = false; changed(); toast('Logged out. Log in any time to pick up where you left off.'); }
async function remove(){
  if (!P || busy) return;
  busy = true;
  if (db && remote === 'db') { try { await db.doc('players/' + uid).delete(); } catch(e){} await release(P.h); try { await db.doc(SYNC()).delete(); } catch(e){} try { await db.doc(PREFS()).delete(); } catch(e){} }
  P = null; on = false; remote = 'none'; conflict = false; view = null; del = false; busy = false; saveMine();
  setNote('Your account is deleted. Your games are still in this browser, under Your games.', 'ok');
  changed();
}
function openPage(){
  if (mode !== 'acct') setMode('acct'); else renderPage(true);
  setTimeout(() => { const f = $('ac-h') || $('acct-h'); if (f) try { f.focus(); } catch(e){} }, 30);
}

/* ---------- header: Log in / Create account, or you ---------- */
function renderHd(){
  const hd = $('ac-hd'); if (!hd) return;
  let h;
  if (on && P) h = `<button type="button" class="ac-hme" data-go="acct" aria-label="Your profile: ${esc(P.h)}, rating ${P.r}">${av(P.av, 36, P.h)}<span class="ac-hn"><b>${esc(P.h)}</b><small>${P.r}${P.rc < 5 ? '?' : ''}</small></span></button>`;
  else if (P) h = `<button type="button" class="btn primary ac-hb" data-acct="login">Log in</button><button type="button" class="ac-hic" data-acct="login" aria-label="Log in as ${esc(P.h)}">${av(P.av, 36, P.h)}</button>`;
  else h = `<button type="button" class="btn ac-hb" data-acct="login">Log in</button><button type="button" class="btn primary ac-hb" data-acct="new">Create account</button>`
    + `<button type="button" class="ac-hic" data-acct="new" aria-label="Create an account or log in">${ICON}<span class="ac-plus" aria-hidden="true">+</span></button>`;
  if (hd.dataset.h !== h) { hd.dataset.h = h; hd.innerHTML = h; }
}
function mountHd(){
  if ($('ac-hd')) return renderHd();
  const box = $('statbar') || document.querySelector('header.top'); if (!box) return;
  const hd = document.createElement('div'); hd.className = 'ac-hd'; hd.id = 'ac-hd'; box.appendChild(hd); renderHd();
}

/* ---------- Home: a nudge for people without an account ---------- */
const ban = document.createElement('div');
ban.className = 'ac-ban'; ban.id = 'ac-ban'; ban.hidden = true; ban.setAttribute('role', 'region'); ban.setAttribute('aria-label', 'Your account');
{ const hero = document.querySelector('#home .hero'); if (hero) hero.insertAdjacentElement('afterend', ban); }
function renderBan(){
  const quiet = L.dis && Date.now() - L.dis < 14 * 864e5;
  ban.hidden = !!(on && P) || (!!quiet && !P) || !ban.isConnected;
  if (ban.hidden) return;
  const h = P
    ? `<span class="ac-ban-m">${av(P.av, 56, P.h)}</span><div class="ac-ban-t"><b>Welcome back, ${esc(P.h)}</b><span>Log in to keep your rating and record.</span></div>
       <div class="ac-ban-b"><button type="button" class="btn primary" data-acct="login">Log in</button></div>`
    : `<span class="ac-ban-m">${window.MASCOT ? MASCOT('cheer', 64) : ''}</span><div class="ac-ban-t"><b>Make it yours</b><span>Create a free account for a username, a rating and a record of every game.</span></div>
       <div class="ac-ban-b"><button type="button" class="btn primary" data-acct="new">Create account</button><button type="button" class="btn" data-acct="login">Log in</button></div>
       <button type="button" class="ac-close" data-acct="dismiss" aria-label="Hide this for now"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button>`;
  if (ban.dataset.h !== h) { ban.dataset.h = h; ban.innerHTML = h; }
}

/* ---------- the Profile page ---------- */
const page = document.createElement('section');
page.className = 'rank acct'; page.id = 'acct'; page.hidden = true; page.setAttribute('aria-labelledby', 'acct-h');
($('ach') || $('games') || $('rank')).insertAdjacentElement('afterend', page);

const noteHTML = () => note ? `<p class="ac-note ${noteKind}" id="ac-note" role="status">${esc(note)}</p>` : '<p class="ac-note" id="ac-note" role="status" hidden></p>';
function renderNote(){ const n = $('ac-note'); if (!n) return; n.hidden = !note; n.className = 'ac-note ' + noteKind; n.textContent = note; }
const syncTxt = () => remote === 'db' ? 'Synced with your Claude sign-in' : 'Saved in this browser';
function whoLine(){
  if (cname) return `You're signed in to Claude as <b>${esc(cname)}</b>, so that's your login: no password needed.`;
  if (uid) return "You're signed in through Claude, so there's no password to remember.";
  return 'Your account is kept in this browser, so there is no password.';
}
const whyHTML = () => `<ul class="ac-why">
  <li>${DUO.icon('online', 'ac-wi')}<span><b>A name opponents see</b>Your username and avatar show in online games.</span></li>
  <li>${DUO.icon('rank', 'ac-wi')}<span><b>A rating</b>It moves with every rated game, and the human-like bot plays near it.</span></li>
  <li>${DUO.icon('games', 'ac-wi')}<span><b>Your record</b>Wins, draws, losses and your best win${db && canW !== false ? ', synced across your devices' : ''}.</span></li></ul>`;
function delHTML(){
  return `<div class="ac-del" id="ac-del">${del
    ? `<p><b>Delete your account?</b> This removes your username, rating and record${remote === 'db' ? ', and the copies of your games, country and coach kept for your other devices' : ''}. Your games stay in this browser under Your games.</p>
       <div class="ac-row"><button type="button" class="btn danger" data-acct="del-yes">Delete account</button><button type="button" class="btn" data-acct="del-no">Keep it</button></div>`
    : '<button type="button" class="linkbtn ac-delb" data-acct="del">Delete account</button>'}</div>`;
}
function formHTML(edit){
  const sug = cname ? cname.split(/\s+/)[0].replace(/[^A-Za-z0-9_]/g, '').slice(0, 20) : '';
  return `<div class="ih"><h2 id="acct-h" tabindex="-1">${edit ? 'Edit profile' : 'Create your account'}</h2><span class="lbl2">${edit ? esc(syncTxt()) : 'Free, and no password'}</span></div>
  ${noteHTML()}
  <form class="ac-card ac-form" id="ac-f" novalidate>
    ${edit ? '' : `<div class="ac-hero"><span class="ac-hero-m">${window.MASCOT ? MASCOT('wave', 92) : ''}</span><p class="ac-say">Pick a username and an avatar. ${whoLine()}</p></div>`}
    <div class="ac-field"><label class="ac-lbl" for="ac-h">Username</label>
      <div class="ac-inrow"><span class="ac-at" aria-hidden="true">@</span><input id="ac-h" name="h" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="${esc(sug.length >= 3 && !RESERVED.has(hl(sug)) ? sug : 'knight_rider')}" aria-describedby="ac-hmsg ac-hhelp" required></div>
      <div class="ac-msg" id="ac-hmsg" aria-live="polite"></div>
      <div class="lbl2 ac-help" id="ac-hhelp">3 to 20 letters, numbers or underscores. Other players see it.</div></div>
    <fieldset class="ac-avf"><legend class="ac-lbl">Avatar</legend>
      <div class="ac-avrow"><div class="ac-avprev" id="ac-avprev"></div><div class="ac-picks">
      <div class="ac-pick ac-pcs" id="ac-pcs" role="radiogroup" aria-label="Piece">${PIECES.map(([k, n]) => `<label class="ac-pc" title="${n}"><input type="radio" name="pc" value="${k}"><span class="sr">${n}</span><span class="acav${k === 'm' ? ' acav-m' : ''}" aria-hidden="true">${glyph(k, 34)}</span></label>`).join('')}</div>
      <div class="ac-pick" role="radiogroup" aria-label="Colour">${COLS.map(([c, l, n], i) => `<label class="ac-pc" title="${n}"><input type="radio" name="co" value="${i}"><span class="sr">${n}</span><span class="ac-sw" style="--ac:${c};--al:${l}"></span></label>`).join('')}</div>
      </div></div>
      <div class="ph-row"><input type="file" id="ph-in" accept="image/*"><label class="btn" for="ph-in" id="ph-lb">Upload a photo</label><button type="button" class="linkbtn" id="ph-rm" hidden>Remove photo</button><span class="lbl2">Optional. Players who can open this site will see it.</span></div>
      <p class="ac-msg bad" id="ph-msg" role="status"></p><div class="ph-crop" id="ph-crop" hidden><canvas width="440" height="440" aria-label="Your photo. Drag to move it"></canvas><div><label class="lbl2" for="ph-z">Zoom</label><input type="range" id="ph-z" min="1" max="4" step="0.01" value="1"><button type="button" class="btn primary" id="ph-ok">Use this photo</button></div></div>
    </fieldset>
    <div class="ac-row"><button class="btn primary ac-cta" type="submit" id="ac-go">${edit ? 'Save changes' : 'Create account'}</button>${edit ? '<button type="button" class="btn" data-acct="cancel">Cancel</button>' : ''}</div>
    ${edit ? delHTML() : '<p class="ac-alt">Already have an account? <button type="button" class="linkbtn" data-acct="login">Log in</button></p>'}
  </form>
  ${edit ? '' : whyHTML()}`;
}
function loginHTML(){
  const n = P.rec.w + P.rec.d + P.rec.l;
  return `<div class="ih"><h2 id="acct-h" tabindex="-1">Log in</h2><span class="lbl2">${esc(syncTxt())}</span></div>${noteHTML()}
  <div class="ac-card ac-login">${av(P.av, 96, P.h)}
    <div class="ac-lid"><span class="ac-k">Welcome back</span><b class="ac-lh">${esc(P.h)}</b><span class="lbl2">Rating ${P.r}${P.rc < 5 ? '?' : ''} · ${n} ${n === 1 ? 'game' : 'games'} · joined ${esc(fmtDate(P.since))}</span></div>
    <button type="button" class="btn primary ac-cta" data-acct="login">Log in as ${esc(P.h)}</button>
    <p class="lbl2 ac-small">${uid ? `Your account is linked to your Claude sign-in${cname ? ` (${esc(cname)})` : ''}, so there's no password to type.` : 'Your account is kept in this browser, so there is no password to type.'}</p></div>`;
}
function spark(){
  const pts = P.rh.map(e => e[1]); if (pts.length < 2) return '';
  const W = 240, H = 56, lo = Math.min(...pts), hi = Math.max(...pts), span = Math.max(hi - lo, 40), mid = (hi + lo) / 2;
  const xy = pts.map((r, i) => [i / (pts.length - 1) * W, H / 2 - (r - mid) / span * (H - 10)]);
  const d = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  return `<svg class="ac-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Rating across your last ${pts.length - 1} rated games: from ${pts[0]} to ${pts[pts.length - 1]}"><path class="a" d="${d}L${W} ${H}L0 ${H}Z"/><path class="l" d="${d}" vector-effect="non-scaling-stroke"/></svg>`;
}
function wdl(w, d, l){
  const n = w + d + l, pc = x => (x / n * 100).toFixed(1);
  return `<div class="ac-wdl" role="img" aria-label="${w} won, ${d} drawn, ${l} lost">${n ? `<i class="w" style="width:${pc(w)}%"></i><i class="d" style="width:${pc(d)}%"></i><i class="l" style="width:${pc(l)}%"></i>` : ''}</div>
    <div class="ac-nums"><span class="w">${w} won</span><span class="d">${d} drawn</span><span class="l">${l} lost</span></div>`;
}
const kindOf = g => g.m === 'vx' ? (g.vx && g.vx.name) || 'Variant' : g.m === 'online' ? 'Online' : g.m === 'import' ? 'Imported' : g.n != null ? 'Chess960' : 'Standard';
function recentHTML(){
  let G = []; try { G = window.HX ? HX.load().slice(0, 5) : []; } catch(e){}
  if (!G.length) return '<p class="lbl2">No games yet. <button type="button" class="linkbtn" data-go="play">Play one</button></p>';
  return `<ul class="ac-recent">${G.map(g => `<li><span class="ac-res ${g.r || 'none'}">${g.r === 'win' ? 'Won' : g.r === 'loss' ? 'Lost' : g.r === 'draw' ? 'Draw' : 'Unfinished'}</span><span class="ac-opp"><b>${esc(String(g.on || 'Opponent'))}</b><small>${esc(kindOf(g))} · ${esc(ago(+g.t || 0))}</small></span></li>`).join('')}</ul>
    <button type="button" class="btn ac-all" data-go="games">All your games</button>`;
}
function lbHTML(){
  if (!db) return `<p class="lbl2">${uid ? 'The player list could not be reached.' : 'The player list needs the claude.ai version of Lucena Chess.'}</p>`;
  if (lbState === 'wait') return '<p class="lbl2">Loading players…</p>';
  if (lbState === 'err') return '<p class="lbl2">The player list could not be loaded.</p>';
  const rows = players.slice();
  if (on && P && !rows.some(p => p.id === uid)) rows.push(Object.assign({id:uid, here:true}, P));
  rows.sort((a, b) => b.r - a.r || a.since - b.since);
  if (!rows.length) return '<p class="lbl2">No accounts yet. Be the first!</p>';
  return `<ol class="ac-board">${rows.slice(0, 50).map((p, i) => {
    const me = on && P && p.id === uid, n = p.rec.w + p.rec.d + p.rec.l;
    return `<li class="ac-lbr${me ? ' me' : ''}"><span class="n">${i + 1}</span>${av(p.av, 36, p.h)}<span class="who"><b>${esc(p.h)}</b><small>${n} ${n === 1 ? 'game' : 'games'}${me ? ' · you' : ''}${p.here ? ' · in this browser' : ''}</small></span><span class="r">${p.r}${p.rc < 5 ? '<i>?</i>' : ''}</span></li>`;
  }).join('')}</ol>`;
}
function renderLb(){ const el = $('ac-lb'); if (!el) return; const h = lbHTML(); if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } }
function profileHTML(){
  const n = P.rec.w + P.rec.d + P.rec.l, pn = P.rec.pw + P.rec.pd + P.rec.pl, LV = levelInfo(XP.total);
  let D = null, B = null;
  try { D = window.DAILY ? DAILY.state() : null; } catch(e){}
  try { const A = window.ACH, U = A.state().unlocked; B = {on:A.defs.filter(x => U[x.id]).length, all:A.defs.length}; } catch(e){}
  const warn = conflict ? `<p class="ac-note bad">Someone else here already has the username ${esc(P.h)}, so your account is only in this browser. Change your username to sync it.</p>`
    : remote !== 'db' && uid && db && canW === false ? '<p class="ac-note">You can play and use your account, but this copy of the site only lets its owner and editors save accounts, so yours is kept in this browser.</p>' : '';
  return `<div class="ih"><h2 id="acct-h" tabindex="-1">Profile</h2><span class="lbl2">${esc(syncTxt())}</span></div>${noteHTML()}${warn}
  <div class="ac-card ac-top">${av(P.av, 88, P.h)}<div class="ac-id"><h3>${esc(P.h)}</h3><span class="lbl2">Joined ${esc(fmtDate(P.since))}${cname ? ` · signed in as ${esc(cname)}` : ''}</span></div>
    <div class="ac-acts"><button type="button" class="btn" data-acct="edit">Edit profile</button><button type="button" class="btn" data-acct="logout">Log out</button></div></div>
  <div class="ac-grid">
    <div class="ac-card ac-rt"><span class="ac-k">Rating</span><b class="ac-big">${P.r}${P.rc < 5 ? '<i title="Provisional">?</i>' : ''}</b>
      <span class="lbl2">${P.rc < 5 ? `Provisional until 5 rated games (${P.rc} so far)` : `Peak ${P.pk} · ${P.rc} rated games`}</span>${spark()}</div>
    <div class="ac-card"><span class="ac-k">Record since you joined</span><b class="ac-big">${n}<small> ${n === 1 ? 'game' : 'games'}</small></b>${wdl(P.rec.w, P.rec.d, P.rec.l)}
      <span class="lbl2">Against people online: ${pn ? `${P.rec.pw} won, ${P.rec.pd} drawn, ${P.rec.pl} lost` : 'none yet'}</span></div>
    <div class="ac-card"><span class="ac-k">Best win</span>${P.best ? `<b class="ac-mid">${esc(P.best.n)}</b><span class="lbl2">Rated ${P.best.r} · ${esc(fmtDate(P.best.t))}</span>` : '<b class="ac-mid">None yet</b><span class="lbl2">Beat a rated opponent and it shows here.</span>'}</div>
    <div class="ac-card"><span class="ac-k">Progress</span><b class="ac-mid">Level ${LV.lvl} · ${esc(rankOf(LV.lvl))}</b><span class="lbl2">${XP.total} XP${D ? ` · ${D.streak}-day streak` : ''}${B ? ` · ${B.on} of ${B.all} badges` : ''}</span></div>
  </div>
  <div class="hsec ac-sec"><h3>Recent games</h3>${recentHTML()}</div>
  <div class="hsec ac-sec"><h3>Players</h3><p class="sub">Everyone with a Lucena Chess account here, by rating.</p><div id="ac-lb">${lbHTML()}</div></div>
  <details class="ac-how"><summary>How your rating works</summary>
    <p>You started at an estimate from the games you had already played here. Each rated game moves your rating by how surprising the result was, so beating a stronger opponent gains more than beating a weaker one, and your first 10 rated games move it faster.</p>
    <p><b>Rated:</b> Stockfish at a set level, the celebrity and philosopher bots, and people online. <b>Not rated:</b> games with take-backs, the human-like bot, variants and games on one device. Your record counts every finished game.</p></details>`;
}
function renderPage(force){
  if (mode !== 'acct') return;
  const v = !P ? 'new' : !on ? 'login' : view === 'edit' ? 'edit' : 'profile';
  if (!force && v === shown && (v === 'new' || v === 'edit')) return renderNote();
  shown = v;
  page.innerHTML = v === 'new' ? formHTML(false) : v === 'edit' ? formHTML(true) : v === 'login' ? loginHTML() : profileHTML();
  if (v === 'new' || v === 'edit') initForm(v === 'edit');
}

/* ---------- the form ---------- */
function avPrev(){
  const p = $('ac-avprev'), c = COLS[+F.co] || COLS[0], g = $('ac-pcs');
  if (p) p.innerHTML = av(F.pc + F.co, 88, null, F.ph || ''); const rm = $('ph-rm'), lb = $('ph-lb'); if (rm) rm.hidden = !F.ph; if (lb) lb.textContent = F.ph ? 'Change photo' : 'Upload a photo';
  if (g) { g.style.setProperty('--pc', c[0]); g.style.setProperty('--pl', c[1]); }
}
const msg = (t, k) => { const m = $('ac-hmsg'); if (m) { m.textContent = t; m.className = 'ac-msg ' + (k || ''); } };
function invalid(v){
  if (!v) return 'empty';
  if (v.length < 3) return 'At least 3 characters.';
  if (!HRE.test(v)) return v.length > 20 ? 'At most 20 characters.' : 'Use letters, numbers and underscores only.';
  if (RESERVED.has(hl(v))) return 'That name is reserved. Try another.';
  return '';
}
const takenHere = v => players.some(p => p.hl === hl(v) && p.id !== uid);
let chkT = 0, chkN = 0;
function checkName(){
  const v = $('ac-h').value.trim(), n = ++chkN; clearTimeout(chkT);
  const bad = invalid(v); if (bad) return msg(bad === 'empty' ? '' : bad, 'bad');
  if (P && on && hl(v) === hl(P.h)) return msg('', '');
  if (takenHere(v)) return msg(`${v} is taken. Try another.`, 'bad');
  if (!db) return msg(`${v} looks good.`, 'ok');
  msg('Checking…', '');
  chkT = setTimeout(async () => {
    let taken = false;
    try { const s = await db.doc('handles/' + hl(v)).get(); const d = s.exists ? s.data() : null; taken = !!(d && d.by && d.by !== uid); } catch(e){}
    if (n === chkN) msg(taken ? `${v} is taken. Try another.` : `${v} is available.`, taken ? 'bad' : 'ok');
  }, 350);
}
function setGo(b){ const g = $('ac-go'); if (!g) return; g.disabled = b; g.textContent = b ? (shown === 'edit' ? 'Saving…' : 'Creating…') : (shown === 'edit' ? 'Save changes' : 'Create account'); }
async function submit(e){
  e.preventDefault(); if (busy) return;
  const inp = $('ac-h'), h = inp.value.trim(), bad = invalid(h), edit = shown === 'edit';
  if (bad) { msg(bad === 'empty' ? 'Pick a username first.' : bad, 'bad'); inp.focus(); return; }
  if (takenHere(h)) { msg(`${h} is taken. Try another.`, 'bad'); inp.focus(); return; }
  busy = true; setGo(true);
  let r = 'error';
  try { await init(); r = edit ? (on && P ? await save(h, F.pc + F.co) : 'error') : P ? 'exists' : await create(h, F.pc + F.co); } catch(err){ console.error(err); }
  busy = false;
  if (r === 'ok') return;
  setGo(false);
  if (r === 'exists') { view = null; setNote(`You already have an account, ${P.h}. Log in to use it.`, ''); return renderPage(true); }
  msg(r === 'taken' ? `${h} is taken. Try another.` : r === 'busy' ? 'Someone is taking that name right now. Try again in a moment.' : 'That did not work. Try again in a moment.', 'bad');
  inp.focus();
}
function initForm(edit){
  const f = $('ac-f'); if (!f) return;
  F.ph = edit && P ? P.ph || '' : F.ph || '';
  if (edit && P) { F.pc = P.av[0]; F.co = P.av[1]; $('ac-h').value = P.h; }
  const pc = f.querySelector(`input[name="pc"][value="${F.pc}"]`), co = f.querySelector(`input[name="co"][value="${F.co}"]`);
  if (pc) pc.checked = true; if (co) co.checked = true;
  avPrev();
  f.addEventListener('submit', submit);
  f.addEventListener('change', e => { const t = e.target; if (t.name === 'pc') F.pc = t.value; else if (t.name === 'co') F.co = t.value; else return; avPrev(); });
  $('ac-h').addEventListener('input', checkName);
  /* the photo: cropped here, redrawn at 160 pixels (which also drops its location data) and kept small enough to sync */
  const crop = $('ph-crop'), cv = crop.querySelector('canvas'), cx = cv.getContext('2d'), z = $('ph-z'), pm = $('ph-msg'); let im = null, ox = 0, oy = 0, drag = null;
  const draw = (c, S) => { const k = Math.max(S / im.width, S / im.height) * +z.value, w = im.width * k, h = im.height * k, mx = (w - S) / 2, my = (h - S) / 2; ox = Math.max(-mx / S, Math.min(mx / S, ox)); oy = Math.max(-my / S, Math.min(my / S, oy)); c.fillStyle = '#0c0a09'; c.fillRect(0, 0, S, S); c.imageSmoothingQuality = 'high'; c.drawImage(im, (S - w) / 2 + ox * S, (S - h) / 2 + oy * S, w, h); };
  $('ph-in').addEventListener('change', async e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; pm.textContent = ''; if (!f) return;
    if (f.size > 30e6) { pm.textContent = 'That photo is over 30 MB. Pick a smaller one.'; return; }
    try { im = await createImageBitmap(f, {imageOrientation:'from-image'}); if (Math.max(im.width, im.height) > 1600) { const k = 1600 / Math.max(im.width, im.height), t = document.createElement('canvas'); t.width = Math.round(im.width * k); t.height = Math.round(im.height * k); t.getContext('2d').drawImage(im, 0, 0, t.width, t.height); im = t; } } catch(err){ im = null; pm.textContent = 'This browser cannot open that picture. Try a JPG or PNG.'; crop.hidden = true; return; }
    ox = oy = 0; z.value = 1; crop.hidden = false; draw(cx, 440); crop.scrollIntoView({block:'nearest'});
  });
  z.addEventListener('input', () => im && draw(cx, 440));
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, ox, oy]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag || !im) return; const w = cv.clientWidth; ox = drag[2] + (e.clientX - drag[0]) / w; oy = drag[3] + (e.clientY - drag[1]) / w; draw(cx, 440); });
  ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => { drag = null; }));
  $('ph-ok').addEventListener('click', () => {
    if (!im) return; const t = document.createElement('canvas'); let out = '';
    for (const [S, q] of [[160, .86], [160, .7], [128, .7], [112, .6], [96, .5]]) { t.width = t.height = S; draw(t.getContext('2d'), S); out = t.toDataURL('image/webp', q); if (!out.startsWith('data:image/webp')) out = t.toDataURL('image/jpeg', q); if (PHRE.test(out)) break; }
    if (!PHRE.test(out)) { pm.textContent = 'That picture could not be made small enough. Try another one.'; return; }
    F.ph = out; crop.hidden = true; im = null; avPrev(); pm.textContent = '';
  });
  $('ph-rm').addEventListener('click', () => { F.ph = ''; avPrev(); $('ph-in').focus(); });
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-acct]'); if (!b || b.disabled) return;
  const a = b.dataset.acct;
  if (a === 'new') { view = 'new'; if (!P) setNote('', ''); else setNote(`You already have an account, ${P.h}. Log in to use it.`, ''); openPage(); }
  else if (a === 'login') login();
  else if (a === 'logout') logout();
  else if (a === 'edit') { view = 'edit'; del = false; setNote('', ''); renderPage(true); setTimeout(() => { const h = $('acct-h'); if (h) h.focus(); }, 0); }
  else if (a === 'cancel') { view = null; del = false; renderPage(true); setTimeout(() => { const h = $('acct-h'); if (h) h.focus(); }, 0); }
  else if (a === 'dismiss') { L.dis = Date.now(); saveMine(); renderBan(); }
  else if (a === 'del' || a === 'del-no') { del = a === 'del'; const d = $('ac-del'); if (d) d.outerHTML = delHTML(); const f = document.querySelector(del ? '[data-acct="del-no"]' : '[data-acct="del"]'); if (f) f.focus(); }
  else if (a === 'del-yes') remove();
});

/* ---------- styles ---------- */
const css = document.createElement('style'); css.id = 'ft-accounts-css';
css.textContent = `
.acav{--ac:#58CC02;--al:#58A700;position:relative;display:inline-grid;place-items:center;flex:none;border-radius:50%;background:var(--ac);box-shadow:none;overflow:hidden;vertical-align:middle}
.acav>svg{width:78%;height:78%;display:block}
.acav.acav-m>svg{width:100%;height:100%;margin-top:16%}
.ac-hd{display:flex;align-items:center;gap:8px;flex:none}
.ac-hd .btn{min-height:42px;padding:4px 14px;font-size:14px;border-radius:8px}
.ac-hic{display:none}
.ac-hme{display:inline-flex;align-items:center;gap:8px;min-height:46px;max-width:230px;padding:3px 14px 3px 4px;border:1px solid var(--line);border-radius:var(--rb,11px);background:var(--surface);color:var(--ink2);cursor:pointer;font:inherit;text-align:left}
.ac-hme:hover{background:var(--surface2)}
.ac-hn{display:flex;flex-direction:column;min-width:0;line-height:1.15}
.ac-hn b{font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ac-hn small{font-size:13px;font-weight:500;color:var(--muted);font-variant-numeric:tabular-nums}
@media (max-width:700px){
  .ac-hd .btn{display:none}
  .ac-hic{position:relative;display:inline-grid;place-items:center;width:44px;height:44px;padding:0;border:1px solid var(--line);border-radius:50%;background:var(--surface);cursor:pointer}
  .ac-hic>svg{width:30px;height:30px;display:block}
  .ac-hic .acav{width:36px!important;height:36px!important}
  .ac-plus{position:absolute;right:-4px;bottom:-4px;width:20px;height:20px;border-radius:50%;background:var(--green);color:var(--green-ink);border:1px solid var(--bg);font-size:15px;font-weight:600;line-height:16px;text-align:center}
  .ac-hme{padding:2px;border-radius:50%;min-height:44px}
  .ac-hn{display:none}
}
@media (min-width:1200px){header.top>div:first-child{flex-basis:0}}
/* the account button needs the room on the narrowest phones; Badges stays one tap away under More */
@media (max-width:374px){header.top .st-badges{display:none}}
@media (min-width:1200px) and (max-width:1439px){header.top .tagline{font-size:14px;line-height:1.35}}
.ac-ban{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;margin:0 0 18px;padding:14px 56px 14px 16px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
.ac-ban[hidden]{display:none}
.ac-ban-m{flex:none;display:grid;place-items:center;width:64px;height:64px}
.ac-ban-t{flex:1 1 240px;min-width:0;display:grid;gap:2px}
.ac-ban-t b{font-size:18px;font-weight:600;color:var(--ink2)}
.ac-ban-t span{color:var(--muted);font-weight:400;line-height:1.35}
.ac-ban-b{display:flex;flex-wrap:wrap;gap:10px}
.ac-close{position:absolute;right:6px;top:6px;width:44px;height:44px;display:grid;place-items:center;padding:0;border:0;border-radius:8px;background:none;color:var(--muted);cursor:pointer}
.ac-close svg{width:20px;height:20px}
.ac-close:hover{background:var(--surface2);color:var(--ink2)}
@media (max-width:600px){.ac-ban{padding:12px 52px 14px 12px}.ac-ban-m{width:52px;height:52px}.ac-ban-m svg{width:52px;height:52px}.ac-ban-b{flex:1 1 100%}.ac-ban-b .btn{flex:1 1 0;min-width:0;padding-inline:10px}}
section.acct{gap:16px}
.acct h2:focus{outline:none}
.ac-card{border:1px solid var(--line);border-radius:8px;background:var(--surface);padding:18px 20px}
.ac-k{display:block;margin-bottom:6px;font-size:13px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--muted)}
.ac-note{margin:0;padding:10px 14px;border:1px solid var(--blue-line);border-radius:8px;background:var(--blue-soft);color:var(--blue-tx);font-weight:500;line-height:1.4}
.ac-note.bad{border-color:var(--red);background:var(--red-soft);color:var(--red-tx)}
.ac-note.ok{border-color:var(--green);background:var(--green-soft);color:var(--green-tx)}
.ac-note[hidden]{display:none}
.ac-form{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;max-width:680px}
.ac-hero{display:flex;align-items:center;gap:14px}
.ac-hero-m{flex:none;display:grid;place-items:center}
.ac-say{position:relative;margin:0;padding:12px 16px;border:1px solid var(--line);border-radius:8px;background:var(--surface2);font-weight:400;line-height:1.45;color:var(--ink2)}
.ac-lbl{display:block;margin:0 0 8px;padding:0;font-size:16px;font-weight:600;color:var(--ink2)}
.ac-inrow{display:flex;align-items:center;min-height:52px;padding:0 14px;border:1px solid var(--line);border-radius:8px;background:var(--surface2)}
.ac-inrow:focus-within{border-color:var(--blue);box-shadow:0 0 0 3px color-mix(in srgb,var(--blue) 30%,transparent)}
.ac-inrow input:focus-visible{box-shadow:none}
.ac-at{color:var(--muted);font-size:19px;font-weight:600}
.ac-inrow input{flex:1;min-width:0;padding:10px 6px;border:0;background:none;color:var(--ink);font:inherit;font-size:19px;font-weight:500;outline:none}
.ac-inrow input::placeholder{color:var(--faint);font-weight:400}
.ac-msg{min-height:24px;margin-top:6px;font-size:15px;font-weight:500;color:var(--muted)}
.ac-msg.ok{color:var(--green-tx)}
.ac-msg.bad{color:var(--red-tx)}
.ac-help{font-size:14px}
fieldset.ac-avf{margin:0;padding:0;border:0;min-width:0}
.ac-avrow{display:flex;flex-wrap:wrap;align-items:center;gap:14px 22px}
.ac-avprev{flex:none;display:grid;place-items:center;width:96px;height:96px}
.ac-picks{flex:1 1 320px;min-width:0;display:grid;gap:10px}
.ac-pick{display:flex;flex-wrap:wrap;gap:8px}
.ac-pc{position:relative;display:inline-grid;place-items:center;width:48px;height:48px;border:1px solid var(--line);border-radius:8px;background:var(--surface);box-shadow:none;cursor:pointer}
.ac-pc:hover{background:var(--surface2)}
.ac-pc input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.ac-pc:has(input:checked){border-color:var(--blue-line);background:var(--blue-soft);box-shadow:none}
.ac-pc:has(input:focus-visible){outline:3px solid var(--focus);outline-offset:2px}
.ac-pc .acav{width:36px;height:36px;pointer-events:none}
.ac-pcs .acav{background:var(--pc,#58CC02);box-shadow:none}
.ac-sw{width:30px;height:30px;border-radius:50%;background:var(--ac);box-shadow:none;pointer-events:none}
.ac-row{display:flex;flex-wrap:wrap;gap:10px}
.ac-cta{min-width:220px}
.ac-alt{margin:0;color:var(--muted);font-weight:400}
.ac-del{border-top:1px solid var(--rule);padding-top:12px}
.ac-del p{margin:0 0 10px;line-height:1.45}
.ac-delb{color:var(--red-tx)}
.ac-why{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));gap:12px;margin:0;padding:0;list-style:none;max-width:980px}
.ac-why li{display:flex;align-items:flex-start;gap:12px;padding:14px 16px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
.ac-why .ac-wi{width:34px;height:34px;flex:none}
.ac-why b{display:block;font-weight:600;color:var(--ink2)}
.ac-why span{color:var(--muted);font-weight:400;line-height:1.4}
.ac-login{display:grid;justify-items:center;gap:14px;max-width:520px;text-align:center}
.ac-lid{display:grid;gap:4px}
.ac-lh{font-size:1.7rem;font-weight:600;color:var(--ink2);overflow-wrap:anywhere}
.ac-small{margin:0;font-size:14px}
.ac-top{display:flex;flex-wrap:wrap;align-items:center;gap:14px 18px}
.ac-id{flex:1 1 220px;min-width:0;display:grid;gap:4px}
.ac-id h3{margin:0;font-size:1.7rem;line-height:1.1;overflow-wrap:anywhere}
.ac-acts{display:flex;flex-wrap:wrap;gap:10px}
.ac-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:14px}
.ac-grid .ac-card{display:flex;flex-direction:column;gap:4px;min-width:0}
.ac-big{display:block;font-size:2.5rem;line-height:1.05;font-weight:600;color:var(--ink2);font-variant-numeric:tabular-nums}
.ac-big i{margin-left:2px;font-style:normal;font-size:.6em;color:var(--muted)}
.ac-big small{font-size:.45em;color:var(--muted)}
.ac-mid{display:block;font-size:1.3rem;line-height:1.2;font-weight:600;color:var(--ink2);overflow-wrap:anywhere}
.ac-spark{display:block;width:100%;height:56px;margin-top:10px;overflow:visible}
.ac-spark .a{fill:var(--blue-soft)}
.ac-spark .l{fill:none;stroke:var(--blue);stroke-width:3;stroke-linejoin:round;stroke-linecap:round}
.ac-wdl{display:flex;height:14px;margin:8px 0 6px;border-radius:999px;overflow:hidden;background:var(--line)}
.ac-wdl i{display:block;height:100%}
.ac-wdl .w{background:var(--green)}
.ac-wdl .d{background:var(--faint)}
.ac-wdl .l{background:var(--red)}
.ac-nums{display:flex;flex-wrap:wrap;gap:4px 14px;font-weight:500}
.ac-nums .w{color:var(--green-tx)}
.ac-nums .d{color:var(--muted)}
.ac-nums .l{color:var(--red-tx)}
.ac-sec{margin:6px 0 0}
.ac-recent{display:grid;gap:8px;margin:0 0 12px;padding:0;list-style:none}
.ac-recent li{display:flex;align-items:center;gap:12px;min-height:52px;padding:6px 14px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
.ac-res{flex:none;min-width:84px;padding:4px 10px;border-radius:5px;font-size:13px;font-weight:600;letter-spacing:0;text-align:center;text-transform:none;background:var(--surface3);color:var(--ink2)}
.ac-res.win{background:var(--green-soft);color:var(--green-tx)}
.ac-res.loss{background:var(--red-soft);color:var(--red-tx)}
.ac-opp{display:grid;min-width:0}
.ac-opp b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;color:var(--ink2)}
.ac-opp small{color:var(--muted);font-weight:400}
.ac-board{display:grid;gap:6px;margin:0;padding:0;list-style:none}
.ac-lbr{display:grid;grid-template-columns:2.2em 36px minmax(0,1fr) auto;align-items:center;gap:10px;min-height:52px;padding:6px 14px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
.ac-lbr.me{border-color:var(--blue-line);background:var(--blue-soft)}
.ac-lbr .n{font-weight:600;text-align:center;color:var(--muted);font-variant-numeric:tabular-nums}
.ac-lbr .who{display:grid;min-width:0}
.ac-lbr .who b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;color:var(--ink2)}
.ac-lbr .who small{color:var(--muted);font-weight:400}
.ac-lbr .r{font-size:18px;font-weight:600;color:var(--ink2);font-variant-numeric:tabular-nums}
.ac-lbr .r i{font-style:normal;color:var(--muted)}
.ac-how{max-width:760px;padding:12px 16px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
.ac-how summary{min-height:32px;font-weight:600;color:var(--ink2);cursor:pointer}
.ac-how p{margin:8px 0 0;line-height:1.5;color:var(--ink)}
.ol-av.ol-avac{border:0;background:none}
.ol-av.ol-avac .acav{width:100%!important;height:100%!important}
@media (max-width:600px){.ac-card{padding:16px}.ac-cta{flex:1 1 100%;min-width:0}.ac-acts{flex:1 1 100%}.ac-acts .btn{flex:1 1 0;min-width:0;padding-inline:10px}.ac-avrow{justify-content:center}.ac-picks{flex-basis:100%}.ac-hero-m svg{width:72px;height:72px}.ac-big{font-size:2.1rem}.ac-res{min-width:72px}}
@media (max-width:420px){.ac-hero{align-items:flex-start;gap:10px}.ac-hero-m svg{width:56px;height:56px}.ac-say{padding:10px 12px;font-size:15px}}
@media (max-width:360px){.ac-pc{width:44px;height:44px}.ac-pc .acav{width:32px;height:32px}.ac-lbr{grid-template-columns:1.6em 32px minmax(0,1fr) auto;gap:8px;padding:6px 10px}.ac-lbr .acav{width:32px!important;height:32px!important}}
`;
document.head.appendChild(css);

/* ---------- wiring ---------- */
LX.page('acct', {el:'acct', stage:false, nav:{label:'Profile', icon:ICON},
  enter(){ renderPage(true); }, leave(){ if (view === 'edit') view = null; del = false; setNote('', ''); shown = ''; }});
LX.on('game:end', d => { onEnd(d); gamesSoon(); });
LX.on('vx:end', d => { onVx(d); gamesSoon(); });
LX.on('mode', ({mode:m}) => { if (m === 'home') renderBan(); });
/* another tab logged in or out, played a game or changed the profile */
addEventListener('storage', e => {
  if (e.key !== LKEY && e.key !== null) return;
  loadL();
  const lp = cleanP(L.p[key]), lon = !!L.on[key] && !!lp;
  let ch = false;
  if (lp && (!P || lp.upd > P.upd || lp.h !== P.h || lp.av !== P.av || lp.ph !== P.ph)) { P = lp; remote = L.p[key].sync === 'db' ? 'db' : 'local'; ch = true; }
  else if (!lp && P && ready) { P = null; remote = 'none'; ch = true; }
  if (lon !== on) { on = lon; ch = true; }
  if (ch) changed();
});
loadL(); provisional();
LX.boot(() => {
  setTimeout(() => { mountHd(); renderBan(); }, 0);   // after ft/duo.js has built the stat bar
  init().catch(e => { console.error(e); ready = true; changed(); });
});
window.ACCT = {
  lb:() => lbHTML(),
  stakes:or => { if (!on || !P) return null; const E = 1 / (1 + Math.pow(10, (or - P.r) / 400)), K = P.rc < 10 ? 40 : P.rc < 30 ? 24 : 16; return [1, .5, 0].map(S => Math.max(100, Math.min(3400, Math.round(P.r + K * (S - E)))) - P.r); },
  me:() => on && P ? {name:P.h, rating:P.r, av:P.av, provisional:P.rc < 5} : null,
  av, ready:() => init(),
  verify(by, h){ if (typeof h !== 'string') return null; const p = players.find(x => x.hl === hl(h)); return p ? p.id === by : null; },
  open(v){ view = v === 'edit' ? 'edit' : v === 'new' ? 'new' : null; openPage(); },
  fed:{set:(c, t) => pushFed(c, t)},   // Tournaments > Near you (ft/extra.js); answers arrive as 'acct:fed'
  gift:{set:t => pushPrefs({ny:num(t, 0, 9e15, Date.now())})},   // the New Year set (ft/extra.js); answers arrive as 'acct:gift'
  coach:{set:(id, t) => pushCoach(id, t)},   // ft/coachpick.js; answers arrive as 'acct:coach'
  state:() => ({ready, on, key, uid, remote, canW, conflict, view, shown, P:P ? JSON.parse(JSON.stringify(P)) : null, players:players.length, lb:lbState, db:!!db})
};
})();
