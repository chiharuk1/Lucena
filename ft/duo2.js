/* ================= duo2: the lesson path, answer sheets and celebrations =================
   - Learn opens on a path: each course's lessons as big round nodes in units of about ten, each unit under a coloured
     banner. A node opens its lesson in the usual board view (loadOpening), whose top bar leads back to the path.
     The old searchable list (#open-index) is the path's "List" view. Entering Learn from a tab, a link or the
     #open/#howto hash shows the path (or list); a plain setMode('open') from code keeps the view it had.
   - Answer sheets: a green sheet with CONTINUE when a puzzle, the daily puzzle or a practised lesson is solved; a red
     "Not quite" sheet on a wrong move; a short "Good move" flash for a right move that is not the last.
   - Celebrations: confetti (canvas, about 1.2 s) on wins against the computer, clean puzzles, the daily puzzle, lessons,
     units (bigger) and badges; an end-of-game card over the board (Play, Chess960, Online, Variants); a lesson
     complete card over the lesson panel (full screen on phones); "+N XP" rising from the XP chip. Reduced motion:
     no confetti, bouncing or counting.
   Lessons now pay XP once each: 5 for watching one to the end, 15 for practising it (the difference after watching).
   Storage: ch.duo2 = {view:'path'|'list', lxp:{lessonId:xp}}.
   Hooks: 'lesson:load' {i, course, om} and 'lesson:end' {id, course, i, om, first} from the lessons code. */
(() => {
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };
const KEY = 'ch.duo2';
const ST = (() => { const v = store.get(KEY, null) || {}; return {view:v.view === 'list' ? 'list' : 'path', lxp:v.lxp && typeof v.lxp === 'object' ? v.lxp : {}}; })();
const persist = () => store.set(KEY, {view:ST.view, lxp:ST.lxp});
const mascot = (pose, size, cls) => window.MASCOT ? MASCOT(pose, size).replace('class="mascot', `class="${cls ? cls + ' ' : ''}mascot`) : '';
const use = (id, cls) => `<svg class="${cls || 'd2i'}" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><use href="#d2-${id}"/></svg>`;

/* ---------- the lesson path ---------- */
const V = {view:'lesson', hub:false, dirty:true, justDone:null};
const CC = {open:'green', mid:'blue', end:'purple'};
const CNAME = {open:'Openings', mid:'Middlegame', end:'Endgame'};
const UCOL = [['#201A16', '#0B0A0A', '#F4EFE8'], ['#2A2019', '#0B0A0A', '#F4EFE8'], ['#1D1C1F', '#0B0A0A', '#F4EFE8']];
const USTART = {open:0, mid:1, end:2};
const UC = {};
const catOf = (c, o) => (c === 'open' ? o.name : o.eco) || o.sub || '';
const plural = (c, k) => c === 'end' && /(ending|mate)$/.test(k) ? k + 's' : k;
const short = k => k.replace(/ (Defence|Opening|Game)$/, '');
/* units: cut the course (in its own order) into runs of about ten, preferring cuts between categories */
function unitsOf(c){
  if (UC[c]) return UC[c];
  const L = COURSES[c].list, n = L.length, edge = i => i === 0 || i === n || catOf(c, L[i]) !== catOf(c, L[i - 1]);
  const size = m => (m - 10) ** 2 + (m < 8 ? 6 * (8 - m) : 0) + (m > 12 ? 6 * (m - 12) : 0);
  const best = [0], from = [0];
  for (let j = 1; j <= n; j++) {
    best[j] = Infinity;
    for (let m = 6; m <= 14 && m <= j; m++) {
      const i = j - m, cost = best[i] + size(m) + (edge(i) ? 0 : 20) + (edge(j) ? 0 : 20);
      if (cost < best[j]) { best[j] = cost; from[j] = i; }
    }
    if (best[j] === Infinity && j < 6) { best[j] = size(j) + 40; from[j] = 0; }
  }
  const cuts = []; for (let j = n; j > 0; j = from[j]) cuts.unshift([from[j], j]);
  return UC[c] = cuts.map(([a, b], u) => { const ix = []; for (let i = a; i < b; i++) ix.push(i); return {u, ix, title:titleOf(c, ix)}; });
}
const HAND = {Attack:'attack', Tactics:'tactics', Pattern:'patterns'};
function titleOf(c, ix){
  const L = COURSES[c].list, n = new Map();
  const hand = c === 'mid' ? ix.filter(i => !/^pz-/.test(L[i].id)) : [];
  if (hand.length >= 3) { const hc = [...new Set(hand.map(i => HAND[L[i].eco] || L[i].eco.toLowerCase()))]; const t = hc.length > 1 ? hc.slice(0, -1).join(', ') + ' and ' + hc[hc.length - 1] : hc[0]; return t[0].toUpperCase() + t.slice(1); }
  ix.forEach(i => { const k = catOf(c, L[i]); n.set(k, (n.get(k) || 0) + 1); });
  const ks = [...n.keys()], by = ks.slice().sort((a, b) => n.get(b) - n.get(a) || ks.indexOf(a) - ks.indexOf(b));
  if (n.get(by[0]) * 2 >= ix.length || ks.length === 1) return plural(c, by[0]);
  if (ks.length === 2) return `${short(plural(c, ks[0]))} & ${short(plural(c, ks[1]))}`;
  const two = n.get(by[0]) >= 3 ? by.slice(0, 2) : ks.slice(0, 2);
  return `${short(plural(c, two[0]))}, ${short(plural(c, two[1]))} & more`;
}
const unitOfLesson = (c, i) => unitsOf(c).find(u => u.ix.includes(i));
const isDone = o => !!OP.done[o.id];
const firstOpen = c => COURSES[c].list.findIndex(o => !isDone(o));
const doneCount = c => COURSES[c].list.filter(isDone).length;
const unitDone = (c, U) => U.ix.every(i => isDone(COURSES[c].list[i]));
const snake = (k, u) => Math.sin((k + (u % 2 ? 4 : 0)) * Math.PI / 4);
const dir = (k, u) => Math.cos((k + (u % 2 ? 4 : 0)) * Math.PI / 4);

function nodeHTML(c, U, k, cur){
  const L = COURSES[c].list, i = U.ix[k], o = L[i], last = k === U.ix.length - 1;
  const s = snake(k, U.u), side = s > .01 ? 'r' : s < -.01 ? 'l' : dir(k, U.u) >= 0 ? 'r' : 'l';
  const st = isDone(o) ? 'done' : i === cur ? 'cur' : 'ahead';
  const ic = st === 'done' ? (last ? 'trophy' : 'check') : last ? 'trophy' : 'star';
  const what = `${last ? `Unit ${U.u + 1} review: ` : ''}${o.name}${o.sub ? ', ' + o.sub : ''}`;
  const say = st === 'done' ? 'done' : st === 'cur' ? 'up next' : 'not done yet';
  return `<li class="d2r${st === 'cur' ? ' cur' : ''}" style="--s:${s.toFixed(3)}">
    <button class="d2n ${st}${last ? ' rev' : ''}" type="button" data-li="${i}" aria-label="${esc(`Lesson ${i + 1}: ${what}. ${say}.`)}"${st === 'cur' ? ' aria-current="step"' : ''}>
      <span class="d2no" aria-hidden="true">${i + 1}</span><span class="d2b">${st === 'done' ? use('check') : ''}</span>
      <span class="d2c ${side}"><b>${esc(o.name)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span>
    </button><span class="d2-wp"><button type="button" data-lw="${i}" aria-label="${esc(`Watch ${what}`)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg><span>Watch</span></button><button type="button" data-lp="${i}" aria-label="${esc(`Practice ${what}`)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12V5.500a1.5 1.5 0 0 1 3 0V11m0-1.500V4a1.5 1.5 0 0 1 3 0v7m0-5a1.5 1.5 0 0 1 3 0v6m0-3.500a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.500a6 6 0 0 1-4.8-2.400L4.2 14a1.6 1.6 0 0 1 2.5-2L8 13.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Practice</span></button></span></li>`;
}
/* which unit is open: the one you last opened (null when you closed it), else the one with your next lesson */
const UOPEN = {};
const openUnit = c => { if (UOPEN[c] !== undefined) return UOPEN[c]; const i = firstOpen(c), U = unitOfLesson(c, i < 0 ? 0 : i); return U ? U.u : 0; };
function setUnit(u){
  const c = OP.course; UOPEN[c] = u;
  $('d2-units').querySelectorAll('.fold').forEach(b => { const on = +b.dataset.unit === u; b.setAttribute('aria-expanded', on); $(b.getAttribute('aria-controls')).classList.toggle('open', on); });
}
function unitHTML(c, U, cur){
  const L = COURSES[c].list, col = UCOL[(USTART[c] + U.u) % UCOL.length], n = U.ix.filter(i => isDone(L[i])).length, all = n === U.ix.length;
  const who = PERSONA[COURSES[c].who], rows = U.ix.map((_, k) => nodeHTML(c, U, k, cur)).join('');
  const dk = Math.min(U.ix.length - 1, Math.max(1, Math.round(U.ix.length * .55))), deco = U.u % 2 ? 'l' : 'r';
  const art = U.u % 2 ? `<span class="d2-dmed">${who.medal}</span>` : mascot(all ? 'cheer' : ['wave', 'think', 'cheer'][(U.u / 2) % 3], 120);
  return `<section class="d2u${all ? ' all' : ''}" style="--uc:${col[0]};--ul:${col[1]};--uk:${col[2]}" aria-labelledby="d2u-${c}-${U.u}" data-u="${U.u}">
    <h3 class="fold-h"><button type="button" class="fold" data-unit="${U.u}" id="d2u-${c}-${U.u}" aria-expanded="${openUnit(c) === U.u}" aria-controls="d2ul-${c}-${U.u}"><span class="fold-n">${U.u + 1}</span><span class="fold-t">${esc(U.title)}</span><span class="fold-c">${all ? 'Complete' : `${n} of ${U.ix.length} done`}</span><i class="fold-x" aria-hidden="true"></i><span class="fold-p" style="width:${(n / U.ix.length * 100).toFixed(1)}%"></span></button></h3>
    <div class="fold-b${openUnit(c) === U.u ? ' open' : ''}" id="d2ul-${c}-${U.u}"><ol class="d2ul" aria-label="Unit ${U.u + 1} lessons">${rows}</ol></div>
  </section>`;
}
function renderPath(){
  const box = $('d2-units'); if (!box) return;
  const c = OP.course, L = COURSES[c].list, cur = firstOpen(c), n = doneCount(c);
  $('d2-path').dataset.c = c; $('open-panel').dataset.c = c;
  box.innerHTML = unitsOf(c).map(U => unitHTML(c, U, cur)).join('');
  renderSide();
  V.dirty = false;
}
function renderSide(){
  const c = OP.course, L = COURSES[c].list, cur = firstOpen(c), n = doneCount(c);
  $('d2-crs').innerHTML = Object.keys(COURSES).map(k => `<button type="button" class="d2cb" data-d2c="${k}" aria-pressed="${k === c}">
      <span class="d2cb-m" aria-hidden="true">${PERSONA[COURSES[k].who].medal}</span><span class="d2cb-t"><b>${CNAME[k]}</b><small>${PERSONA[COURSES[k].who].name}<i> · </i><span>${doneCount(k)}/${COURSES[k].list.length}</span></small></span></button>`).join('');
  $('d2-sum').innerHTML = `<span class="d2-st"><b>${n}</b> / ${L.length} lessons</span>
    <span class="bar" role="progressbar" aria-label="${CNAME[c]} course progress" aria-valuemin="0" aria-valuemax="${L.length}" aria-valuenow="${n}"><i style="width:${(n / L.length * 100).toFixed(1)}%"></i></span>`;
  const go = $('d2-go'), o = L[cur >= 0 ? cur : OP.i];
  const at = cur >= 0 ? cur : OP.i, gp = $('d2-gp'); $('d2-nx').innerHTML = `${cur < 0 ? 'Practise again' : n ? 'Next lesson' : 'First lesson'}<b>${esc(o.name)}${o.sub ? ' · ' + esc(o.sub) : ''}</b>`;
  delete go.dataset.li; go.dataset.lw = at; gp.dataset.lp = at; go.setAttribute('aria-label', `Watch ${o.name}${o.sub ? ', ' + o.sub : ''}`); gp.setAttribute('aria-label', `Practice ${o.name}${o.sub ? ', ' + o.sub : ''}`);
  document.querySelectorAll('[data-d2v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.d2v === ST.view));
}
/* scroll a node to the middle of the screen, unless it (with its START bubble) is already in full view */
function scrollToNode(i, how){
  { const c = OP.course, k = i == null ? firstOpen(c) : i, U = unitOfLesson(c, k < 0 ? 0 : k); if (U && $('d2-units') && $('d2-units').firstChild) setUnit(U.u); }
  const n = $('d2-units') && $('d2-units').querySelector(i == null ? '.d2n.cur' : `.d2n[data-li="${i}"]`);
  if (!n) { if (i == null) window.scrollTo(0, 0); return null; }
  const r = (n.closest('.d2r') || n).getBoundingClientRect(), bar = document.querySelector('.appbar');
  const hdr = document.querySelector('header.top'), top = hdr && getComputedStyle(hdr).position === 'sticky' ? hdr.getBoundingClientRect().bottom : 0;
  const bottom = innerHeight - (bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().height : 0);
  if (r.top >= top + 8 && r.bottom <= bottom - 16) return n;
  try { n.scrollIntoView({block:'center', behavior:how || 'auto'}); } catch(e){}
  return n;
}

/* hub (path or list) and lesson views */
function apply(){
  const on = mode === 'open', v = V.view;
  $('d2-path').hidden = !on || v === 'lesson';
  if (!on) return;
  $('stage').hidden = v !== 'lesson';
  $('d2-units').hidden = v !== 'path';
  $('open-index').hidden = v !== 'list';
  $('d2-path').classList.toggle('list', v === 'list');
  document.documentElement.classList.toggle('d2-hub', v !== 'lesson');
  if (v === 'path' && V.dirty) renderPath(); else renderSide();
}
function showHub(scroll){
  V.view = ST.view; apply();
  clearTimers();   // no computer reply on the hidden lesson board
  if (scroll) requestAnimationFrame(() => { if (mode === 'open' && V.view === 'path') scrollToNode(null); });
}
function setHub(v){
  ST.view = v === 'list' ? 'list' : 'path'; persist();
  if (V.view !== 'lesson') { V.view = ST.view; apply(); }
}
function openLesson(i, om){
  if (om) OP.om = om;
  V.view = 'lesson'; apply();
  OP.hintSq = null; loadOpening(i, true);
  try { $('stage').scrollIntoView({block:'start'}); } catch(e){ window.scrollTo(0, 0); }
}
function backToPath(i){
  V.view = 'path'; ST.view = 'path'; persist(); V.dirty = true; apply(); clearTimers();
  requestAnimationFrame(() => {
    const n = scrollToNode(i);
    if (n && V.justDone === i && !reduced()) { n.classList.add('pop'); setTimeout(() => n.classList.remove('pop'), 900); }
    V.justDone = null;
  });
}
function switchCourse(c){
  if (!COURSES[c] || c === OP.course) return;
  const b = document.querySelector(`#open-panel [data-course="${c}"]`); if (b) b.click();
  if (mode === 'open' && V.view !== 'lesson') { clearTimers(); V.dirty = true; apply(); requestAnimationFrame(() => scrollToNode(null)); }
}

/* the lesson view's top bar: back to the path, and how far through the line you are */
function renderLbar(){
  const el = $('d2-lbar'); if (!el || mode !== 'open') return;
  const c = OP.course, o = CUR(), n = opLine().length, U = unitOfLesson(c, OP.i), k = U ? U.ix.indexOf(OP.i) : -1;
  const pct = Math.round(OP.idx / n * 100);
  $('d2-lmeta').textContent = U ? `Unit ${U.u + 1} · lesson ${k + 1} of ${U.ix.length}${isDone(o) ? ' · done ✓' : ''}` : '';
  const bar = $('d2-lpb'); bar.setAttribute('aria-valuenow', OP.idx); bar.setAttribute('aria-valuemax', n); bar.setAttribute('aria-valuetext', `Move ${OP.idx} of ${n}`);
  bar.firstElementChild.style.width = pct + '%';
}

/* ---------- answer sheets: green when solved, red on a wrong move ----------
   They slide up under the board column (the screen bottom on phones). CONTINUE runs the page's own next step once;
   the red one never stands in the way of the next try: it closes on the next touch of the board or the next move. */
const AS = {el:null, open:false, kind:null, go:null, used:false, back:null, t:0};
const GOOD = ['Nice!', 'Excellent!', 'Great find!', 'Well spotted!', 'Spot on!', 'Brilliant!'];
let xpRecent = [];
const xpSince = t => xpRecent.filter(x => x.at >= t).reduce((a, x) => a + x.n, 0);
function placeSheet(){
  const el = AS.el; if (!el || !AS.open) return;
  const phone = innerWidth <= 700, bar = document.querySelector('.appbar'), bh = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().height : 0;
  const col = document.querySelector('#stage .boardcol'), r = col && !phone ? col.getBoundingClientRect() : null;
  el.style.left = r && r.width ? Math.max(0, r.left) + 'px' : '0px';
  el.style.width = r && r.width ? r.width + 'px' : '100%';
  el.style.bottom = bh + 'px';
  el.classList.toggle('wide', !r);
  /* toasts sit above the sheet when it reaches under them */
  const sr = el.getBoundingClientRect(), H = document.documentElement;
  H.style.setProperty('--d2-sh', Math.ceil(sr.height + bh) + 'px');
  H.classList.toggle('d2-sheet-on', sr.right > innerWidth - 480);
}
function sheet(kind, title, text, label, go){
  const el = AS.el; if (!el) return;
  clearTimeout(AS.t);
  AS.back = AS.open ? AS.back : document.activeElement;
  AS.open = true; AS.kind = kind; AS.go = go; AS.used = false;
  el.className = 'd2-sheet ' + kind;
  el.querySelector('.d2s-m').innerHTML = mascot(kind === 'good' ? 'cheer' : 'think', 72);
  el.querySelector('.d2s-h').textContent = title;
  el.querySelector('.d2s-p').innerHTML = text;
  const b = el.querySelector('.d2s-go'); b.textContent = label; b.className = 'btn d2s-go ' + (kind === 'good' ? 'primary' : 'danger');
  el.hidden = false; placeSheet();
  void el.offsetWidth; el.classList.add('in');
  $('d2-live').textContent = ''; setTimeout(() => { $('d2-live').textContent = `${title} ${el.querySelector('.d2s-p').textContent}`; }, 30);
  /* after the click or tap that caused it has finished moving focus */
  setTimeout(() => { if (AS.open && AS.el.querySelector('.d2s-go') === b) try { b.focus({preventScroll:true}); } catch(e){} }, 0);
}
function closeSheet(keepFocus){
  if (!AS.open) return;
  const el = AS.el, back = AS.back;
  AS.open = false; AS.go = null; AS.back = null;
  el.classList.remove('in'); document.documentElement.classList.remove('d2-sheet-on');
  clearTimeout(AS.t); AS.t = setTimeout(() => { if (!AS.open) el.hidden = true; }, reduced() ? 0 : 260);
  if (!keepFocus && el.contains(document.activeElement)) { try { (back && back.isConnected && back.id === 'mv' ? back : document.body).focus({preventScroll:true}); } catch(e){} }
}
function sheetGo(){
  if (!AS.open || AS.used) return;
  AS.used = true;
  const go = AS.go; closeSheet(); if (go) go();
}
function goodFlash(){
  const fr = $('frame'); if (!fr) return;
  let el = $('d2-flash');
  if (!el) { el = document.createElement('div'); el.id = 'd2-flash'; el.className = 'd2-flash'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = `${use('check', 'd2f-i')}Good move`; }
  if (el.parentNode !== fr) fr.appendChild(el);
  /* at the board's top edge, or its bottom one when the move landed in the top half */
  const to = B.last && B.last.to, top = to && (B.orient === 'b' ? +to[1] <= 4 : +to[1] >= 5);
  el.classList.toggle('lo', !!top);
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(goodFlash.t); goodFlash.t = setTimeout(() => el.classList.remove('on'), 1100);
}

/* on puzzles your coach has the headline, and says it (ft/voice.js): the lines of theirs that suit a tactic, [solved, wrong] */
const PZL = {cat:[[1, 2, 3], [0, 1]], raccoon:[[0, 1, 2, 3], [0, 3]], monkey:[[0, 1, 3], [0, 3]], penguin:[[0, 1, 2], [2, 3]], crow:[[0, 1, 3], [0, 2, 3]]};
function coachSheet(bad, ...a){
  const C = COACHES.cur, k = PZL[C.id]; if (k) a[1] = C.lines[bad ? 'nudge' : 'praise'][pickOne(k[bad])];
  sheet(...a);
  if (k) { AS.el.classList.add('co'); AS.el.querySelector('.d2s-m').innerHTML = C.face(bad ? 'calm' : 'happy'); LX.emit('coach:line', {el:AS.el, id:C.id, text:a[1]}); }
}
function puzzleSolved(d){
  if (d.grade === 'shown') return;
  const id = d.id, t0 = Date.now() - 50;
  setTimeout(() => {
    if (mode !== 'puz' || !P || P.id !== id || phase !== 'done') return;
    let daily = null; try { const D = window.DAILY && DAILY.state(); if (D && D.id === id) daily = D; } catch(e){}
    const xp = xpSince(t0), who = P.missed ? `the move ${esc(userName())} missed` : `${esc(userName())}'s move`;
    const clean = d.grade === 'clean';
    const day = daily && daily.days[daily.date] === d.grade, title = clean ? pickOne(GOOD) : pickOne(['Solved!', 'Got there!', 'You found it!']);
    let text = (day ? 'Daily puzzle solved! ' : '') + (clean ? `You found ${who} on the first try.` : `You found ${who}.`);
    if (daily && daily.streak) text += ` <span class="d2s-fl">${daily.streak}-day streak</span>`;
    if (xp) text += ` <span class="d2s-xp">+${xp} XP</span>`;
    coachSheet(0, 'good', title, text, 'Continue', () => { if (mode === 'puz') $('next').click(); });
  }, 380);
}
function wrongMove(){
  if (mode === 'puz' && P) {
    let t = $('status').textContent.replace(/ Try again\.$/, '');
    if (hintLvl >= 1) t += ` Hint: ${P.hint || P.theme.toLowerCase() + '.'}`;
    coachSheet(1, 'bad', 'Not quite', esc(t), 'Try again', null);
  } else if (mode === 'open') {
    setTimeout(() => {   // the coach's nudge or hint is written right after the board flashes
      if (mode !== 'open' || V.view !== 'lesson') return;
      const p = document.querySelector('#op-coach .bubble p'), t = p ? p.textContent.replace(/\s*Try again\.?$/, '') : '';
      sheet('bad', 'Not quite', esc(t || 'That is not the move in this line.'), 'Try again', null);
    }, 0);
  }
}

/* a practised lesson ends on a green sheet too; its CONTINUE leads on to the lesson's end card */
const LS = {i:-1, wrong:0, t0:0, t1:0, end:false, xp:0, unit:null};
const LXP = {watch:5, practice:15};
const still = d => mode === 'open' && V.view === 'lesson' && OP.i === d.i && OP.course === d.course;
/* a lesson pays XP once: 5 for watching it to the end, 15 for practising it (the difference if you watched it first) */
function lessonXP(d){
  const want = LXP[d.om] || 0, had = +ST.lxp[d.id] || 0;
  if (want <= had) return 0;
  ST.lxp[d.id] = want; persist();
  addXP(want - had, d.om === 'practice' ? 'lesson practised' : 'lesson watched');
  return want - had;
}
function lessonEnd(d){
  if (LS.end || d.i !== LS.i) return;
  LS.end = true; LS.t1 = Date.now();
  if (d.first) V.justDone = d.i;
  const U = unitOfLesson(d.course, d.i);
  LS.unit = d.first && U && unitDone(d.course, U) ? U : null;
  LS.xp = lessonXP(d);
  setTimeout(() => {
    if (!still(d)) return;
    if (d.om !== 'practice') { lessonCard(d); return; }
    const n = LS.wrong;
    let text = n ? `You played the whole line, with ${n} slip${n > 1 ? 's' : ''} on the way.` : 'You played the whole line without a slip.';
    if (LS.xp) text += ` <span class="d2s-xp">+${LS.xp} XP</span>`;
    sheet('good', n ? pickOne(['Line complete!', 'You got there!', 'Well played!']) : pickOne(GOOD), text, 'Continue', () => lessonCard(d));
  }, d.om === 'practice' ? 420 : 650);
}

/* ---------- celebrations ---------- */
/* confetti: one canvas, about 1.2 s; a unit or a big moment sends more from three points. Never under reduced motion. */
const FX = {confetti:0, skipped:0, last:null, cv:null, parts:[], raf:0, t0:-1e9, prev:0};
const CONF = ['#F4EFE8', '#D8BD9C', '#C98F5C', '#83583A'];
function confetti(big, from){
  return false;   // cinema: no confetti; a win shows the falling king instead
  if (reduced()) { FX.skipped++; return false; }
  const now = performance.now();
  if (FX.raf && !big && now - FX.t0 < 600) return true;   // events that land together make one burst
  FX.confetti++; FX.t0 = now; FX.last = big ? 'big' : 'small';
  let cv = FX.cv;
  if (!cv) { cv = FX.cv = document.createElement('canvas'); cv.id = 'd2-confetti'; cv.className = 'd2-cf'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); }
  const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  cv.hidden = false;
  let ox = W / 2, oy = H * .38;
  const r = from && from.getBoundingClientRect && from.getBoundingClientRect();
  if (r && r.width && r.bottom > 0 && r.top < H) { ox = r.left + r.width / 2; oy = Math.max(40, Math.min(H - 40, r.top + r.height * .4)); }
  const src = big ? [[W * .12, H * .62, -62], [W * .88, H * .62, -118], [ox, oy, -90]] : [[ox, oy, -90]];
  const n = big ? 170 : 90, sp = Math.min(1.25, Math.max(.8, W / 900));
  for (let k = 0; k < n; k++) {
    const o = src[k % src.length], a = (o[2] + (Math.random() - .5) * (big ? 70 : 120)) * Math.PI / 180, v = (7 + Math.random() * 8) * sp;
    FX.parts.push({x:o[0], y:o[1], vx:Math.cos(a) * v, vy:Math.sin(a) * v - 2, r:Math.random() * 6.3, vr:(Math.random() - .5) * .4,
      w:7 + Math.random() * 6, h:4 + Math.random() * 5, c:CONF[k % CONF.length], dot:Math.random() < .22, age:0, ttl:900 + Math.random() * 350, ph:Math.random() * 6.3});
  }
  if (!FX.raf) { FX.prev = now; FX.raf = requestAnimationFrame(confettiFrame); }
  return true;
}
function confettiFrame(t){
  const cv = FX.cv, ctx = cv.getContext('2d'), dpr = cv.width / innerWidth, ms = Math.min(40, t - FX.prev), f = ms / 16.67;
  FX.prev = t;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  FX.parts = FX.parts.filter(p => (p.age += ms) < p.ttl && p.y < innerHeight + 30);
  for (const p of FX.parts) {
    p.vx *= Math.pow(.985, f); p.vy = p.vy * Math.pow(.985, f) + .34 * f; p.x += p.vx * f; p.y += p.vy * f; p.r += p.vr * f;
    ctx.globalAlpha = Math.min(1, (p.ttl - p.age) / 250);
    ctx.fillStyle = p.c;
    if (p.dot) { ctx.beginPath(); ctx.arc(p.x, p.y, p.h * .7, 0, 6.283); ctx.fill(); }
    else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.ph + p.age / 90)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore(); }
  }
  if (FX.parts.length) FX.raf = requestAnimationFrame(confettiFrame);
  else { FX.raf = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); cv.hidden = true; }
}
const sfx = k => { try { window.SND?.play?.(k); } catch(e){} };

/* numbers that count up (straight to the end under reduced motion) */
function countUp(root){
  root.querySelectorAll('[data-n]').forEach(el => {
    const n = +el.dataset.n, pre = el.dataset.pre || '';
    if (reduced() || !n) { el.textContent = pre + n; return; }
    const t0 = performance.now() + 250, dur = Math.min(1100, 500 + n * 12);
    el.textContent = pre + 0;
    const step = t => { const k = Math.max(0, Math.min(1, (t - t0) / dur)); el.textContent = pre + Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
const tile = (cls, k, v) => `<div class="d2t ${cls}"><span class="d2t-k">${k}</span><span class="d2t-v">${v}</span></div>`;
const clock = ms => { const s = Math.max(0, Math.round(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const BOLT = '<svg class="d2t-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4 13.6h6.6L9.4 22 20 9.8h-6.8z" fill="currentColor"/></svg>';

/* the end-of-game card: over the board, with the page's own buttons */
const EC = {el:null, open:false, gid:null, back:null, t:0};
const REASON = {checkmate:'Checkmate', resign:null, time:'On time', stalemate:'Stalemate', repetition:'Threefold repetition', material:'Insufficient material', fifty:'50-move rule', agreed:'Draw agreed', draw:'Draw agreed', abandon:'Opponent left'};
function endCard(o){
  const host = $(o.host); if (!host) return;
  let el = EC.el;
  if (!el) { el = EC.el = document.createElement('div'); el.className = 'd2-end'; el.id = 'd2-end'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'false'); el.setAttribute('aria-labelledby', 'd2e-h'); }
  if (el.parentNode !== host) host.appendChild(el);
  EC.back = EC.open ? EC.back : document.activeElement; EC.open = true; EC.gid = o.gid; EC.mode = mode;
  const kind = o.host === 'vx-frame' ? 'vx' : mode === 'online' ? 'online' : 'play';
  clearInterval(EC.iv); EC.iv = setInterval(() => { if (!EC.open || mode !== EC.mode || !overStill(kind, EC.gid)) closeEnd(true); }, 400);
  el.className = 'd2-end ' + (o.result === 'win' ? 'win' : o.result === 'loss' ? 'loss' : 'draw');
  el.innerHTML = `<div class="d2e-card">
    <button class="d2e-x" type="button" data-d2e="x" aria-label="Close and look at the board" title="Look at the board"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button>
    <div class="d2e-top"><span class="d2e-m" aria-hidden="true">${o.result === 'win' && window.CINE ? '<canvas class="cine-fall"></canvas>' : `<img src="film/pawn-s.jpg" alt="" style="display:block;width:100%">`}</span>
      <div class="d2e-tt"><h2 class="d2e-h" id="d2e-h">${esc(o.title)}</h2>${o.sub ? `<p class="d2e-s">${esc(o.sub)}</p>` : ''}</div></div>
    ${o.tiles && o.tiles.length ? `<div class="d2e-tiles">${o.tiles.join('')}</div>` : ''}
    <div class="d2e-b">${o.buttons.map((b, k) => `<button class="btn${k ? '' : ' primary'}" type="button" data-d2e="${k}">${esc(b.label)}</button>`).join('')}</div>
  </div>`;
  EC.buttons = o.buttons;
  el.hidden = false; void el.offsetWidth; el.classList.add('in');
  countUp(el);
  $('d2-live').textContent = `${o.title}. ${o.sub || ''}`;
  /* on a phone the board may be scrolled away (after Resign in the panel below it) */
  const fc = el.querySelector('.cine-fall'); if (fc && window.CINE) CINE.fall(fc);
  const r = el.querySelector('.d2e-card').getBoundingClientRect();
  if (r.bottom < 60 || r.top > innerHeight - 80) try { el.scrollIntoView({block:'center', behavior:reduced() ? 'auto' : 'smooth'}); } catch(e){}
  setTimeout(() => { if (EC.open) { const b = el.querySelector('[data-d2e="0"]') || el.querySelector('[data-d2e="x"]'); try { b.focus({preventScroll:true}); } catch(e){} } }, 0);
}
function closeEnd(keepFocus){
  if (!EC.open) return;
  EC.open = false; clearInterval(EC.iv);
  const el = EC.el, back = EC.back, inside = el.contains(document.activeElement);
  el.classList.remove('in'); el.hidden = true; EC.back = null;
  if (!keepFocus && inside) { try { (back && back.isConnected && back !== document.body ? back : document.body).focus({preventScroll:true}); } catch(e){} }
}
function endClick(e){
  const b = e.target.closest('[data-d2e]'); if (!b) return;
  const k = b.dataset.d2e;
  if (k === 'x') { closeEnd(); return; }
  const it = EC.buttons && EC.buttons[+k]; closeEnd(true);
  const t = it && document.querySelector(it.sel);
  if (t && !t.disabled) t.click();
}
function playEnd(d, t0){
  const xp = xpSince(t0), you = d.result === 'win' ? 'You won!' : d.result === 'loss' ? 'You lost' : 'Draw';
  const why = d.reason === 'resign' ? (d.result === 'win' ? `${d.opponent} resigned` : 'You resigned') : REASON[d.reason] || '';
  const vs = d.mode === 'online' ? `vs ${d.opponent || 'your friend'}` : `vs ${d.opponent || 'Stockfish'}${d.elo ? ' ' + d.elo : ''}`;
  const n = (d.moves || []).length, tiles = [];
  if (d.mode !== 'online') tiles.push(tile('gold', 'Total XP', `${BOLT}<b data-n="${xp}" data-pre="+">+${xp}</b>`));
  tiles.push(tile('blue', 'Moves', `<b>${Math.ceil(n / 2)}</b>`));
  if (d.t0 && d.t1 && d.t1 > d.t0) tiles.push(tile('green', 'Time', `<b>${clock(d.t1 - d.t0)}</b>`));
  const buttons = [];
  if (d.mode === 'online') buttons.push(...onlineButtons('#online-panel'));
  else {
    buttons.push({label:'New game', sel:'#new-game'});
    const rv = $('to-review'); if (rv && !rv.hidden && !rv.disabled) buttons.push({label:'Review game', sel:'#to-review'});
  }
  const local = d.mode === 'online' && d.local;
  endCard({host:'frame', gid:d.gid, result:local ? 'draw' : d.result,
    title:local ? d.msg || 'Game over' : you, sub:local ? why : [why, vs].filter(Boolean).join(' · '), tiles, buttons});
}
/* the online page's own buttons after a game: Rematch (or New game on one device), New opponent */
function onlineButtons(box){
  const out = [];
  for (const k of ['again', 'review', 'rematch', 'newopp']) {
    const a = document.querySelector(`${box} [data-oa="${k}"]:not([disabled])`);
    if (a && !a.closest('[hidden]')) out.push({label:a.textContent.trim(), sel:`${box} [data-oa="${k}"]`});
  }
  return out;
}
function vxEnd(d, t0){
  const xp = xpSince(t0), st = $('vx-status') ? $('vx-status').textContent.trim() : '';
  const cpu = d.opp === 'cpu' && d.result, net = d.opp === 'online' && d.result;
  const word = r => r === 'win' ? 'You won!' : r === 'loss' ? 'You lost' : 'Draw';
  const title = cpu || net ? word(d.result) : st || `${d.name}: game over`;
  const lvl = {easy:'Easy', med:'Medium', hard:'Hard'}[d.level] || '';
  const tiles = cpu ? [tile('gold', 'Total XP', `${BOLT}<b data-n="${xp}" data-pre="+">+${xp}</b>`), tile('purple', 'Level', `<b>${lvl || '–'}</b>`)] : [];
  const sub = cpu ? `${d.name} · ${d.reason || ''}`.replace(/ · $/, '') : net ? [d.name, d.opponent ? 'vs ' + d.opponent : ''].filter(Boolean).join(' · ') : d.name;
  endCard({host:'vx-frame', gid:'vx', result:cpu || net ? d.result : 'draw', title, sub, tiles,
    buttons:net ? onlineButtons('#ol-vxa') : [{label:'New game', sel:'#vx-new'}].concat($('vx-review') && !$('vx-review').hidden ? [{label:'Review game', sel:'#vx-review'}] : [])});
}

/* the lesson's end card: over the lesson panel (the whole screen on phones) */
function lessonCard(d){
  if (!still(d)) return;
  const el = $('d2-done'), o = COURSES[d.course].list[d.i], U = LS.unit, big = !!U;
  const line = opLine(), first = opStart().split(' ')[1] || 'w', mine = line.filter((_, k) => (k % 2 ? (first === 'w' ? 'b' : 'w') : first) === o.side).length;
  const acc = d.om === 'practice' ? Math.round(100 * mine / Math.max(1, mine + LS.wrong)) : null;
  el.querySelector('.d2d-m').innerHTML = '<img src="film/pawn.jpg" alt="">';
  el.querySelector('.d2d-h').textContent = big ? 'Unit complete' : 'Lesson complete';
  el.querySelector('.d2d-s').textContent = `${o.name}${o.sub ? ' · ' + o.sub : ''}`;
  const u = el.querySelector('.d2d-u');
  u.hidden = !big; if (big) u.innerHTML = `${use('trophy', 'd2d-ui')}Unit ${U.u + 1} · ${esc(U.title)}`;
  el.querySelector('.d2e-tiles').innerHTML = tile('gold', 'Total XP', `${BOLT}<b data-n="${LS.xp}" data-pre="+">+${LS.xp}</b>`)
    + (acc != null ? tile('green', 'Accuracy', `<b>${acc}%</b>`) : tile('green', 'Moves', `<b>${line.length}</b>`))
    + tile('blue', 'Time', `<b>${clock((LS.t1 || Date.now()) - LS.t0)}</b>`);
  el.hidden = false; void el.offsetWidth; el.classList.add('in');
  document.documentElement.classList.add('d2-done-on');
  countUp(el);
  $('d2-live').textContent = `${big ? 'Unit complete' : 'Lesson complete'} ${LS.xp ? `+${LS.xp} XP.` : ''}`;
  if (innerWidth > 700) { const r = el.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .6) try { el.scrollIntoView({block:'start'}); } catch(e){} }
  requestAnimationFrame(() => confetti(big, el.querySelector('.d2d-m')));
  sfx(big ? 'achieve' : 'solve');
  setTimeout(() => { if (!el.hidden) try { el.querySelector('.d2d-go').focus({preventScroll:true}); } catch(e){} }, 0);
}
function closeDone(){
  const el = $('d2-done'); if (!el || el.hidden) return false;
  el.classList.remove('in'); el.hidden = true; document.documentElement.classList.remove('d2-done-on');
  return true;
}

/* "+N XP" rises from the XP chip */
function xpPop(n){
  const chip = $('xp'); if (!chip) return;
  const r = chip.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
  let el = $('d2-xpop');
  if (el && el.classList.contains('on') && performance.now() - (+el.dataset.t || 0) < 700) { el.dataset.n = +el.dataset.n + n; el.lastChild.textContent = `+${el.dataset.n} XP`; return; }
  if (!el) { el = document.createElement('div'); el.id = 'd2-xpop'; el.className = 'd2-xpop'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
  el.innerHTML = `${BOLT}<span>+${n} XP</span>`; el.dataset.n = n; el.dataset.t = performance.now();
  el.style.left = (r.left + r.width / 2) + 'px'; el.style.top = (r.bottom + 6) + 'px';
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  chip.classList.remove('d2-bump'); void chip.offsetWidth; if (!reduced()) chip.classList.add('d2-bump');
  clearTimeout(xpPop.t); xpPop.t = setTimeout(() => { el.classList.remove('on'); chip.classList.remove('d2-bump'); }, 1400);
}

/* ---------- markup and wiring ---------- */
const CSS = `
.d2path{--amp:78px;--nd:72px;--rh:96px;display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:28px;align-items:start;margin-top:4px}
.d2path[data-c="open"],#open-panel[data-c="open"]{--cc:var(--green);--ccl:var(--green-lip);--cct:var(--green-tx);--ccs:var(--green-soft)}
.d2path[data-c="mid"],#open-panel[data-c="mid"]{--cc:var(--blue);--ccl:var(--blue-lip);--cct:var(--blue-tx);--ccs:var(--blue-soft)}
.d2path[data-c="end"],#open-panel[data-c="end"]{--cc:var(--purple);--ccl:var(--purple-lip);--cct:var(--purple-tx);--ccs:var(--purple-soft)}
:root{--d2-grey:#E3DCD1;--d2-grey-lip:#D3C9BC;--d2-grey-ic:#8F8478}
:root[data-theme="dark"]{--d2-grey:#26211E;--d2-grey-lip:#1A1715;--d2-grey-ic:#8A7F75}
@media (prefers-color-scheme:dark){:root[data-theme="auto"]{--d2-grey:#26211E;--d2-grey-lip:#1A1715;--d2-grey-ic:#8A7F75}}
.d2-main{min-width:0;grid-column:1;grid-row:1}
.d2-side{grid-column:2;grid-row:1;position:sticky;top:16px;display:flex;flex-direction:column;gap:14px;min-width:0}
.d2p-card{background:var(--surface);border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;padding:16px;display:flex;flex-direction:column;gap:14px}
.d2p-h{margin:0;font-size:1.6rem;line-height:1.1}
.d2-crs{display:flex;flex-direction:column;gap:8px}
.d2cb{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;padding:6px 12px 6px 6px;border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;background:var(--surface);color:var(--ink);text-align:left;cursor:pointer;font:inherit}
.d2cb:hover{background:var(--surface2)}
.d2cb[aria-pressed="true"]{background:var(--blue-soft);border-color:var(--blue-line)}
.d2cb-m{flex:none;width:42px;height:42px}.d2cb-m .medal{width:100%;height:100%;display:block}
.d2cb-t{display:flex;flex-direction:column;min-width:0;line-height:1.2}
.d2cb b{font-size:17px;font-weight:600;color:var(--ink2)}
.d2cb[aria-pressed="true"] b{color:var(--blue-tx)}
.d2cb small{font-size:14px;color:var(--muted);font-weight:500}
.d2cb small i{font-style:normal}
.d2-sum{display:flex;flex-direction:column;gap:8px}
.d2-st{font-size:16px;color:var(--muted);font-variant-numeric:tabular-nums}
.d2-st b{font-size:28px;font-weight:600;color:var(--ink2);line-height:1}
.d2-sum .bar i{background:var(--cc)}
.d2-go{width:100%;flex-direction:column;gap:0;min-height:56px;line-height:1.15}
.d2go-n{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;font-size:13px;letter-spacing:0;text-transform:none;opacity:.85}
.d2p-vw{align-self:flex-start}
.d2path.list .d2-main>.index{margin-top:0}
.d2u{position:relative;margin:0 0 34px;content-visibility:auto;contain-intrinsic-size:auto 1100px}
.d2ub{display:flex;align-items:center;gap:14px;padding:16px 16px 16px 22px;border-radius:8px;background:var(--uc);color:var(--uk);box-shadow:none;margin:0 0 30px}
.d2ub-t{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.d2ub-n{font-size:14px;font-weight:600;letter-spacing:0;text-transform:none}
.d2ub h3{margin:0;font-size:22px;line-height:1.15;font-weight:600;color:inherit}
.d2ub-av{flex:none;width:58px;height:58px;display:grid;place-items:center}
.d2ub-av .medal{width:100%;height:100%;display:block}
.d2ub-ok{width:50px;height:50px;border-radius:50%;background:var(--gold);box-shadow:none;display:grid;place-items:center;color:#fff}
.d2ub-ok svg{width:30px;height:30px}
.d2ul{list-style:none;margin:0;padding:0;container-type:inline-size;position:relative}
.d2r{position:relative;height:var(--rh)}
.d2r.cur{height:calc(var(--rh) + 40px)}
.d2n{--nf:var(--d2-grey);--nl:var(--d2-grey-lip);--ni:var(--d2-grey-ic);position:absolute;top:6px;left:calc(50% + var(--s) * var(--amp) - var(--nd) / 2);width:var(--nd);height:calc(var(--nd) - 6px);padding:0;border:0;border-radius:50%;background:none;color:var(--ink);cursor:pointer;font:inherit;-webkit-tap-highlight-color:transparent}
.d2r.cur .d2n{top:46px}
.d2b{position:absolute;inset:0;border-radius:50%;background:var(--nf);box-shadow:none;display:grid;place-items:center;color:var(--ni);transition:transform .1s ease,box-shadow .1s ease,filter .15s ease}
.d2b::after{content:"";position:absolute;left:22%;right:22%;top:9%;height:14%;border-radius:999px;background:rgba(255,255,255,.3)}
.d2i{width:46%;height:46%;fill:currentColor;display:block;position:relative}
.d2n.done{--nf:var(--gold);--nl:var(--gold-lip);--ni:#FFFFFF}
.d2n.done .d2i{filter:drop-shadow(0 2px 0 rgba(160,100,0,.35))}
.d2n.cur{--nf:var(--cc);--nl:var(--ccl);--ni:#FFFFFF}
.d2n.cur::before{content:"";position:absolute;inset:-11px -11px -18px;border-radius:50%;border:7px solid var(--ccs)}
.d2n:hover .d2b{filter:brightness(1.05)}
.d2n:active .d2b{transform:translateY(5px);box-shadow:none}
.d2n:focus-visible{outline:none}
.d2n:focus-visible .d2b{outline:3px solid var(--focus);outline-offset:5px}
.d2n.pop .d2b{animation:d2pop .8s cubic-bezier(.3,1.6,.5,1)}
@keyframes d2pop{0%{transform:scale(.6)}45%{transform:scale(1.18)}100%{transform:scale(1)}}
.d2c{position:absolute;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:1px;width:max-content;line-height:1.2;pointer-events:none}
.d2c.r{left:calc(100% + 16px);text-align:left;max-width:calc(50cqw - var(--s) * var(--amp) - var(--nd) / 2 - 24px)}
.d2c.l{right:calc(100% + 16px);text-align:right;max-width:calc(50cqw + var(--s) * var(--amp) - var(--nd) / 2 - 24px)}
.d2c b{font-size:16px;font-weight:600;color:var(--ink2);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.d2c small{font-size:14px;font-weight:500;color:var(--muted);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.d2n.cur .d2c b{color:var(--cct)}
.d2-start{position:absolute;top:0;left:calc(50% + var(--s) * var(--amp));transform:translateX(-50%);padding:6px 14px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--cct);font-size:15px;font-weight:600;letter-spacing:0;text-transform:none;line-height:1.2;white-space:nowrap;animation:d2bob 1.3s ease-in-out infinite;z-index:1;box-shadow:none}
.d2-start::after{content:"";position:absolute;left:50%;bottom:-8px;width:12px;height:12px;margin-left:-6px;background:var(--surface);border-right:1px solid var(--line);border-bottom:1px solid var(--line);transform:rotate(45deg);border-radius:0 0 3px 0}
@keyframes d2bob{50%{transform:translate(-50%,-6px)}}
.d2-deco{position:absolute;top:calc(var(--k) * var(--rh) + 80px + 30px);width:128px;height:128px;pointer-events:none;display:grid;place-items:center}
.d2-deco.r{right:max(0px,calc(50% - var(--amp) - 210px))}
.d2-deco.l{left:max(0px,calc(50% - var(--amp) - 210px))}
.d2-deco .mascot{width:120px;height:120px}
.d2-dmed{width:96px;height:96px;display:block;border-radius:50%;box-shadow:none}
.d2-dmed .medal{width:100%;height:100%;display:block}
.d2-crsrow{display:none}
#open-panel .ctl.d2-hide{display:none}
.d2-lbar{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--line)}
.d2-lback{flex:none;display:grid;place-items:center;width:46px;height:46px;border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;background:var(--surface);color:var(--muted);cursor:pointer;padding:0}
.d2-lback:hover{background:var(--surface2);color:var(--ink2)}
.d2-lback:active{transform:translateY(2px);border-bottom-width:1px}
.d2-lback svg{width:22px;height:22px}
.d2-lmid{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.d2-lmeta{font-size:14px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.d2-lmid .bar i{background:var(--cc)}
@media (max-width:1180px){.d2path{grid-template-columns:minmax(0,1fr) 290px;gap:22px}}
@media (max-width:900px){
  .d2path{grid-template-columns:minmax(0,1fr);gap:18px}
  .d2-side{grid-column:1;grid-row:1;position:static}
  .d2-main{grid-row:2}
  .d2p-card{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px 14px;align-items:center}
  .d2p-h{display:none}
  .d2-crs{grid-column:1/-1;flex-direction:row}
  .d2cb{flex:1 1 0;min-width:0;flex-direction:column;gap:2px;padding:8px 4px 6px;text-align:center}
  .d2cb-t{align-items:center}
  .d2cb small{font-size:13px;display:flex;flex-direction:column;align-items:center}
  .d2cb small i{display:none}
  .d2-sum{grid-column:1/-1}
  .d2-go{grid-column:1}
  .d2p-vw{grid-column:2;align-self:center}
}
@media (max-width:560px){
  .d2path{--amp:46px;--nd:64px;--rh:88px}
  .d2ub{padding:14px 14px 14px 18px}
  .d2ub h3{font-size:19px}
  .d2ub-av{width:48px;height:48px}
  .d2c b{font-size:14px}
  .d2c small{font-size:13px;-webkit-line-clamp:1}
  .d2c.r{left:auto;right:calc(100% + 12px);text-align:right;max-width:calc(50cqw + var(--s) * var(--amp) - var(--nd) / 2 - 18px)}
  .d2c.l{right:auto;left:calc(100% + 12px);text-align:left;max-width:calc(50cqw - var(--s) * var(--amp) - var(--nd) / 2 - 18px)}
  .d2-deco{width:84px;height:84px}
  .d2-deco .mascot{width:84px;height:84px}
  .d2-dmed{width:70px;height:70px}
  .d2-deco.r{right:auto;left:0}.d2-deco.l{left:auto;right:0}
  .d2cb b{font-size:15px}
  .d2cb-m{width:36px;height:36px}
}
@media (max-width:380px){
  .d2path{--amp:34px;--nd:60px}
  .d2c small{display:none}
  .d2c b{font-size:13px}
  .d2-deco{display:none}
  .d2-crs{flex-direction:column}
  .d2cb{flex-direction:row;gap:10px;padding:4px 10px 4px 6px;min-height:50px;text-align:left}
  .d2cb-t{align-items:flex-start}
  .d2cb small{flex-direction:row}
  .d2cb small i{display:inline}
  .d2cb-m{width:34px;height:34px}
  .d2p-card{grid-template-columns:minmax(0,1fr);padding:14px}
  .d2p-vw{grid-column:1;justify-self:start}
}
.d2-sheet{position:fixed;left:0;bottom:0;width:100%;z-index:44;padding:16px 22px calc(16px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--sb);border-radius:8px 22px 0 0;background:var(--sbg);transform:translateY(110%);transition:transform .26s cubic-bezier(.2,.9,.3,1.1);box-shadow:0 -8px 24px rgba(0,0,0,.08)}
.d2-sheet.in{transform:none}
.d2-sheet.good{--sb:var(--green);--sbg:var(--green-soft);--st:var(--green-tx)}
.d2-sheet.bad{--sb:var(--red);--sbg:var(--red-soft);--st:var(--red-tx);pointer-events:none}
.d2-sheet.bad .d2s-go{pointer-events:auto}
.d2s-in{display:flex;align-items:center;gap:14px;max-width:760px;margin:0 auto}
.d2s-m{flex:none;width:72px;height:72px}
.d2s-m .mascot{width:100%;height:100%;display:block}
.d2-sheet.co .d2s-m{display:block!important}.d2s-m .co-img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.d2s-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.d2s-h{font-size:24px;line-height:1.15;font-weight:600;color:var(--st)}
.d2s-p{font-size:16px;line-height:1.35;color:var(--ink)}
.d2s-xp{display:inline-block;margin-left:2px;padding:0 8px;border-radius:5px;background:var(--gold);color:var(--gold-ink);font-weight:600;font-size:14px;white-space:nowrap}
.d2s-fl{font-weight:600;color:var(--orange-tx);white-space:nowrap}
.d2s-go{flex:none;min-width:150px;min-height:50px}
.d2-sheet.wide .d2s-in{max-width:none}
@media (max-width:700px){
  .d2-sheet{padding:14px 16px 16px}
  .d2s-in{flex-wrap:wrap;gap:8px 12px}
  .d2s-m{width:56px;height:56px}
  .d2s-h{font-size:21px}
  .d2s-p{font-size:15px}
  .d2s-go{flex:1 1 100%;min-height:50px}
}
html.d2-sheet-on .toasts{bottom:calc(var(--d2-sh,120px) + 12px)}
.d2-flash{position:absolute;left:50%;top:10px;z-index:15;display:flex;align-items:center;gap:6px;padding:6px 14px 6px 10px;border-radius:var(--rb,11px);background:var(--green);color:var(--green-ink);font-size:16px;font-weight:600;box-shadow:none;pointer-events:none;opacity:0;transform:translate(-50%,-6px) scale(.85);transition:opacity .18s ease,transform .22s cubic-bezier(.3,1.6,.5,1)}
.d2-flash.on{opacity:1;transform:translate(-50%,0) scale(1)}
.d2-flash.lo{top:auto;bottom:12px}
.d2f-i{width:20px;height:20px}
.d2-cf{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:70}
.d2t{--tc:var(--gold);--tk:var(--gold-ink);flex:1 1 0;min-width:0;display:flex;flex-direction:column;border:1px solid var(--tc);border-radius:8px;background:var(--tc);overflow:hidden}
.d2t.green{--tc:var(--green);--tk:#fff}.d2t.blue{--tc:var(--blue);--tk:#fff}.d2t.purple{--tc:var(--purple);--tk:#fff}
.d2t-k{display:block;padding:3px 6px 2px;color:var(--tk);font-size:12px;font-weight:600;letter-spacing:0;text-transform:none;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.d2t-v{display:flex;align-items:center;justify-content:center;gap:4px;min-height:46px;padding:6px 6px;border-radius:8px;background:var(--surface);color:var(--tc);font-size:21px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1}
.d2t.gold .d2t-v{color:var(--gold-tx)}
.d2t-i{width:20px;height:20px;flex:none}
.d2e-tiles{display:flex;gap:10px;width:100%}
.d2-end{position:absolute;inset:0;z-index:30;display:grid;place-items:center;padding:12px;border-radius:8px;background:var(--scrim);opacity:0;transition:opacity .2s ease}
.d2-end.in{opacity:1}
.d2e-card{position:relative;width:min(380px,100%);max-height:100%;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:12px;padding:20px 18px 16px;border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;background:var(--surface);text-align:center;transform:translateY(14px) scale(.96);transition:transform .32s cubic-bezier(.2,1.3,.4,1)}
.d2-end.in .d2e-card{transform:none}
.d2e-x{position:absolute;top:8px;right:8px;width:40px;height:40px;display:grid;place-items:center;padding:0;border:0;border-radius:8px;background:none;color:var(--muted);cursor:pointer}
.d2e-x:hover{background:var(--surface2);color:var(--ink2)}
.d2e-x svg{width:20px;height:20px}
.d2e-top{display:flex;flex-direction:column;align-items:center;gap:6px}
.d2e-m{width:96px;height:96px}.d2e-m .mascot{width:100%;height:100%;display:block}
.d2e-tt{display:flex;flex-direction:column;gap:2px}
.d2e-h{margin:0;font-size:28px;line-height:1.1;font-weight:600;color:var(--ink2)}
.d2-end.win .d2e-h{color:var(--green-tx)}
.d2e-s{margin:0;font-size:15px;font-weight:500;color:var(--muted)}
.d2e-b{display:flex;flex-wrap:wrap;gap:10px;width:100%}
.d2e-b .btn{flex:1 1 140px;min-height:48px}
@media (max-width:560px){
  .d2-end{padding:8px}
  .d2e-card{gap:10px;padding:14px 12px 12px;border-radius:8px}
  .d2e-top{flex-direction:row;gap:10px;text-align:left;padding-right:30px}
  .d2e-m{width:60px;height:60px;flex:none}
  .d2e-h{font-size:22px}
  .d2e-s{font-size:14px}
  .d2e-tiles{gap:6px}
  .d2t-k{font-size:11px;letter-spacing:0}
  .d2t-v{min-height:38px;font-size:18px}
  .d2e-b{gap:8px}.d2e-b .btn{flex-basis:110px;min-height:44px;padding-left:10px;padding-right:10px}
}
#open-panel{position:relative}
.d2-done{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;padding:34px 22px 24px;background:var(--surface);text-align:center;overflow:auto;opacity:0;transition:opacity .2s ease}
.d2-done.in{opacity:1}
.d2d-in{width:100%;max-width:420px;display:flex;flex-direction:column;align-items:center;gap:12px}
.d2d-m{width:150px;height:150px;transform:scale(.6);transition:transform .5s cubic-bezier(.2,1.6,.4,1)}
.d2-done.in .d2d-m{transform:none}
.d2d-m .mascot{width:100%;height:100%;display:block}
.d2d-h{margin:4px 0 0;font-size:32px;line-height:1.1;font-weight:600;color:var(--gold-tx)}
.d2d-s{margin:0;font-size:16px;font-weight:500;color:var(--muted)}
.d2d-u{display:flex;align-items:center;gap:8px;margin:0;padding:6px 14px 6px 8px;border-radius:var(--rb,11px);background:var(--cc,var(--green));color:#fff;font-weight:600;font-size:15px;box-shadow:none}
.d2d-u[hidden]{display:none}
.d2d-ui{width:22px;height:22px;fill:currentColor}
.d2-done .d2e-tiles{margin:8px 0 4px}
.d2d-b{display:flex;flex-direction:column;gap:10px;width:100%;margin-top:8px}
.d2d-b .btn{width:100%;min-height:52px}
.d2d-go{font-size:18px}
@media (max-width:700px){
  .d2-done{position:fixed;z-index:50;padding:28px 16px calc(18px + env(safe-area-inset-bottom,0px));justify-content:center}
  html.d2-done-on{overflow:hidden}
  .d2d-m{width:130px;height:130px}
  .d2d-h{font-size:28px}
}
@media (max-width:380px){.d2d-m{width:110px;height:110px}.d2-done .d2e-tiles{gap:6px}.d2-done .d2t-k{font-size:11px;letter-spacing:0}.d2-done .d2t-v{font-size:18px}}
.d2-xpop{position:fixed;z-index:80;display:flex;align-items:center;gap:4px;padding:4px 10px 4px 6px;border-radius:5px;background:var(--gold);color:var(--gold-ink);font-size:15px;font-weight:600;white-space:nowrap;box-shadow:none;pointer-events:none;opacity:0;transform:translate(-50%,0)}
.d2-xpop svg{width:16px;height:16px}
.d2-xpop.on{animation:d2xp 1.4s ease-out forwards}
@keyframes d2xp{0%{opacity:0;transform:translate(-50%,8px) scale(.7)}15%{opacity:1;transform:translate(-50%,0) scale(1.08)}25%{transform:translate(-50%,0) scale(1)}75%{opacity:1;transform:translate(-50%,-6px)}100%{opacity:0;transform:translate(-50%,-18px)}}
#xp.d2-bump{animation:d2bump .45s cubic-bezier(.3,1.6,.5,1)}
@keyframes d2bump{40%{transform:scale(1.07)}}
@media (prefers-reduced-motion:reduce){.d2-end,.d2-done,.d2e-card,.d2d-m{transition:none}.d2e-card,.d2d-m{transform:none}.d2-xpop.on{animation:none;opacity:1;transform:translate(-50%,0)}#xp.d2-bump{animation:none}}
@media (prefers-reduced-motion:reduce){.d2-sheet{transition:none}.d2-flash{transition:none;transform:translate(-50%,0)}}
@media (prefers-reduced-motion:reduce){.d2-start{animation:none}.d2n.pop .d2b{animation:none}.d2n:active .d2b{transform:none}}`;

const SPRITE = `<svg class="sprite" aria-hidden="true" focusable="false"><defs>
<symbol id="d2-star" viewBox="0 0 32 32"><path d="M16 2.8c.7 0 1.3.4 1.6 1l3.2 6.6 7.2 1.1c1.5.2 2.1 2 1 3.1l-5.2 5.1 1.2 7.2c.3 1.5-1.3 2.6-2.6 1.9L16 25.4l-6.4 3.4c-1.3.7-2.9-.4-2.6-1.9l1.2-7.2-5.2-5.1c-1.1-1.1-.5-2.9 1-3.1l7.2-1.1 3.2-6.6c.3-.6.9-1 1.6-1z"/></symbol>
<symbol id="d2-check" viewBox="0 0 32 32"><path d="M6.5 16.8l6.3 6.2L25.8 9.8" fill="none" stroke="currentColor" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="d2-trophy" viewBox="0 0 32 32"><path d="M9 3.5h14a1 1 0 0 1 1 1V11a8 8 0 0 1-16 0V4.5a1 1 0 0 1 1-1z"/><path d="M8.6 6.5H4.8v1.8a5 5 0 0 0 4.6 5M23.4 6.5h3.8v1.8a5 5 0 0 1-4.6 5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M13.6 18.2h4.8v4.6h-4.8z"/><path d="M10 22.6h12a2 2 0 0 1 2 2v3.4H8v-3.4a2 2 0 0 1 2-2z"/></symbol>
<symbol id="d2-back" viewBox="0 0 32 32"><path d="M19.5 6.5 10 16l9.5 9.5" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></symbol>
</defs></svg>`;

function build(){
  if ($('d2-path')) return;
  document.head.insertAdjacentHTML('beforeend', `<style id="ft-duo2-css">${CSS}</style>`);
  document.body.insertAdjacentHTML('afterbegin', SPRITE);
  const sec = document.createElement('section');
  sec.className = 'd2path'; sec.id = 'd2-path'; sec.hidden = true; sec.setAttribute('aria-labelledby', 'd2p-h');
  sec.innerHTML = `<div class="d2-main"><div class="d2-units" id="d2-units"></div></div>
    <aside class="d2-side"><div class="d2p-card">
      <h2 class="d2p-h" id="d2p-h">Learn</h2>
      <div class="d2-crs" id="d2-crs" role="group" aria-label="Course"></div>
      <div class="d2-sum" id="d2-sum"></div>
      <p class="d2-nx" id="d2-nx"></p><div class="d2-2"><button class="btn primary" type="button" id="d2-go"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg><span>Watch</span></button><button class="btn" type="button" id="d2-gp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12V5.500a1.5 1.5 0 0 1 3 0V11m0-1.500V4a1.5 1.5 0 0 1 3 0v7m0-5a1.5 1.5 0 0 1 3 0v6m0-3.500a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.500a6 6 0 0 1-4.8-2.400L4.2 14a1.6 1.6 0 0 1 2.5-2L8 13.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Practice</span></button></div>
      <div class="seg d2p-vw" role="group" aria-label="Show the lessons as"><button type="button" data-d2v="path" aria-pressed="true">Contents</button><button type="button" data-d2v="list" aria-pressed="false">Search</button></div>
    </div></aside>`;
  const idx = $('open-index');
  idx.parentNode.insertBefore(sec, idx);
  sec.querySelector('.d2-main').appendChild(idx);
  const crs = document.querySelector('#open-panel .seg.course'); if (crs && crs.closest('.ctl')) crs.closest('.ctl').classList.add('d2-hide');
  const bar = document.createElement('div'); bar.className = 'd2-lbar'; bar.id = 'd2-lbar';
  bar.innerHTML = `<button class="d2-lback" type="button" data-d2="path" aria-label="Back to the contents" title="Back to the contents">${use('back', '')}</button>
    <div class="d2-lmid"><span class="d2-lmeta" id="d2-lmeta"></span><span class="bar" id="d2-lpb" role="progressbar" aria-label="Lesson progress" aria-valuemin="0"><i></i></span></div>`;
  $('open-panel').prepend(bar);
  new MutationObserver(renderLbar).observe($('op-moves'), {childList:true});
  const sh = document.createElement('div'); sh.className = 'd2-sheet'; sh.id = 'd2-sheet'; sh.hidden = true; sh.setAttribute('role', 'region'); sh.setAttribute('aria-label', 'Answer');
  sh.innerHTML = `<div class="d2s-in"><span class="d2s-m" aria-hidden="true"></span><div class="d2s-t"><b class="d2s-h"></b><span class="d2s-p"></span></div><button class="btn d2s-go" type="button"></button></div>`;
  document.body.appendChild(sh); AS.el = sh;
  sh.querySelector('.d2s-go').addEventListener('click', sheetGo);
  document.body.insertAdjacentHTML('beforeend', '<div class="sr" id="d2-live" aria-live="polite" aria-atomic="true"></div>');
  const dn = document.createElement('div'); dn.className = 'd2-done'; dn.id = 'd2-done'; dn.hidden = true;
  dn.setAttribute('role', 'dialog'); dn.setAttribute('aria-modal', 'false'); dn.setAttribute('aria-labelledby', 'd2d-h');
  dn.innerHTML = `<div class="d2d-in"><span class="d2d-m" aria-hidden="true"></span><h2 class="d2d-h" id="d2d-h">Lesson complete!</h2><p class="d2d-s"></p><p class="d2d-u" hidden></p>
    <div class="d2e-tiles"></div>
    <div class="d2d-b"><button class="btn primary d2d-go" type="button">Continue</button><button class="btn d2d-rv" type="button">Review the lesson</button></div></div>`;
  $('open-panel').appendChild(dn);
  dn.querySelector('.d2d-go').addEventListener('click', () => { if (closeDone()) backToPath(OP.i); });
  dn.querySelector('.d2d-rv').addEventListener('click', () => { closeDone(); try { $('d2-lbar').querySelector('.d2-lback').focus({preventScroll:true}); } catch(e){} });
  document.addEventListener('click', e => { if (EC.open && EC.el.contains(e.target)) endClick(e); });

  sec.addEventListener('click', e => {
    const wp = e.target.closest('[data-lw],[data-lp]'); if (wp) { openLesson(+(wp.dataset.lw ?? wp.dataset.lp), wp.dataset.lp != null ? 'practice' : 'watch'); return; }
    const f = e.target.closest('.fold[data-unit]');
    if (f) { const u = +f.dataset.unit, was = f.getBoundingClientRect().top; setUnit(openUnit(OP.course) === u ? null : u); scrollBy({top:f.getBoundingClientRect().top - was, behavior:'instant'}); return; }   // the row you pressed stays where it is
    const n = e.target.closest('[data-li]'); if (n) { openLesson(+n.dataset.li, 'watch'); return; }
    const c = e.target.closest('[data-d2c]'); if (c) { switchCourse(c.dataset.d2c); return; }
    const v = e.target.closest('[data-d2v]'); if (v) { setHub(v.dataset.d2v); if (ST.view === 'path') requestAnimationFrame(() => scrollToNode(null)); }
  });
  bar.addEventListener('click', e => { if (e.target.closest('[data-d2="path"]')) backToPath(OP.i); });
  /* the list's cards open the lesson view first, so the list's own handler can scroll to the board */
  idx.addEventListener('click', e => { if (e.target.closest('[data-oi]') && mode === 'open') { V.view = 'lesson'; apply(); } }, true);
}

/* entering Learn from a tab, a link or a hash shows the hub; code calling setMode('open') keeps the view */
document.addEventListener('click', e => { const b = e.target.closest('[data-mode="open"],[data-go="open"]'); if (b && !b.disabled) V.hub = true; }, true);
addEventListener('hashchange', () => { if (/^#(open|howto)$/.test(location.hash)) V.hub = true; });
addEventListener('popstate', () => { if (/^#(open|howto)$/.test(location.hash)) V.hub = true; });
/* arrow keys step a watched lesson; not while it is hidden behind the path */
document.addEventListener('keydown', e => {
  if (mode === 'open' && V.view !== 'lesson' && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) && !e.target.closest('input,textarea,select,dialog')) e.stopPropagation();
}, true);

/* sheet wiring */
document.addEventListener('keydown', e => {
  if (!AS.open || (e.key !== 'Enter' && e.key !== ' ')) return;
  if (AS.el.contains(e.target) || e.target.closest('input,textarea,select,button,a,[contenteditable],dialog')) return;
  e.preventDefault(); if (AS.kind === 'bad') closeSheet(); else sheetGo();
});
document.addEventListener('pointerdown', e => { if (AS.open && AS.kind === 'bad' && !AS.el.contains(e.target)) closeSheet(true); }, true);
addEventListener('resize', placeSheet);
LX.on('xp', d => { xpRecent = xpRecent.filter(x => Date.now() - x.at < 5000).concat({n:d.n, at:Date.now()}); xpPop(d.n); });
LX.on('game:end', d => {
  if (!d || !['play', 'var', 'online'].includes(d.mode)) return;
  if (d.result === 'win' && d.mode !== 'online') confetti(false, $('frame'));
  const t0 = Date.now() - 50, m = mode;
  EC.pmode = d.mode !== 'online';
  clearTimeout(EC.t); EC.t = setTimeout(() => {
    if (mode !== m || !overStill(d.mode === 'online' ? 'online' : 'play', d.gid)) return;
    playEnd(d, t0);
  }, 900);
});
/* is the game the card is about still the finished one on screen? (a new game, a take-back or a rematch closes it) */
function overStill(kind, gid){
  if (kind === 'vx') return vxOver();
  if (kind === 'online') { try { const o = window.OL && OL.state && OL.state(); return !o || !!o.result; } catch(e){ return true; } }
  return !!(PL.over && PL.gid === gid);
}
/* the variants page keeps its state inside vx/ui.js; VXUI._S says whether the game shown is still the finished one */
const vxOver = () => { try { const S = window.VXUI && VXUI._S; return !S || !!(S.over || (S.go && S.go.over)); } catch(e){ return true; } };
LX.on('vx:end', d => {
  if (d && d.result === 'win' && d.opp === 'cpu') confetti(false, $('vx-frame'));
  const t0 = Date.now() - 50;
  EC.pmode = false;
  clearTimeout(EC.t); EC.t = setTimeout(() => {
    if (mode !== 'vx' || !$('vx-frame') || $('vx-frame').closest('[hidden]') || !vxOver()) return;
    vxEnd(d || {}, t0);
  }, 900);
});
LX.on('game:start', () => { clearTimeout(EC.t); closeEnd(true); });
/* a game set up again on the Play board (new game, take-back, a position from code): no card for the old one */
LX.on('play:render', () => { if (PL.over) return; if (EC.pmode) clearTimeout(EC.t); if (EC.open && EC.mode !== 'online' && EC.mode !== 'vx') closeEnd(true); });
document.addEventListener('click', e => { if (e.target.closest('#vx-new,#vx-undo,#vx-back,#new-game,#undo,[data-oa="again"],[data-oa="rematch"],[data-oa="newopp"],[data-oa="leave"]')) { clearTimeout(EC.t); closeEnd(true); } }, true);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (EC.open && !e.target.closest('dialog')) { closeEnd(); e.preventDefault(); return; }
  const dn = $('d2-done'); if (dn && !dn.hidden && !e.target.closest('dialog')) { closeDone(); e.preventDefault(); }
});
LX.on('daily:solved', () => confetti(false, $('frame')));
LX.on('achievement', () => confetti(false));
LX.on('puzzle:done', d => { if (d && d.grade === 'clean') confetti(false, $('frame')); puzzleSolved(d); });
LX.on('board:bad', () => { if (mode === 'open') LS.wrong++; wrongMove(); });
LX.on('lesson:end', lessonEnd);
LX.on('puzzle:load', () => closeSheet());
LX.on('board:move', d => {
  if (AS.open && AS.kind === 'bad') closeSheet(true);
  if (EC.open && d && d.mode === EC.mode) closeEnd(true);
  if (!d || !d.mine || d.back) return;
  if (d.mode === 'puz' && phase === 'wait') goodFlash();
  else if (d.mode === 'open' && OP.om === 'practice' && OP.idx < opLine().length) goodFlash();
});
LX.on('mode', ({mode:m}) => {
  closeSheet(true); closeEnd(true); clearTimeout(EC.t); closeDone();
  if (m !== 'open') { if ($('d2-path')) $('d2-path').hidden = true; document.documentElement.classList.remove('d2-hub'); V.hub = false; return; }
  if (V.hub) { V.hub = false; showHub(true); } else apply();
  renderLbar();
});
LX.on('lesson:load', d => { closeSheet(true); closeDone(); Object.assign(LS, {i:d.i, wrong:0, t0:Date.now(), end:false}); V.dirty = true; renderLbar(); if (mode === 'open' && V.view === 'path') renderPath(); });
LX.on('lesson:done', () => { V.dirty = true; });
LX.boot(() => {
  build();
  if (/^#(open|howto)$/.test(location.hash)) V.hub = true;
});

window.DUO2 = {view:() => V.view, units:unitsOf, open:openLesson, back:backToPath, hub:setHub, state:() => JSON.parse(JSON.stringify(ST)),
  confetti, fx:() => ({confetti:FX.confetti, skipped:FX.skipped, last:FX.last, running:!!FX.raf})};
})();
