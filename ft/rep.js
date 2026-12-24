/* ================= Repertoire =================
   The openings you have chosen, as White and as Black. Take lines from Learn or play your own on the board, then train them:
   the page plays the other side, and a line you know well comes back later than one you got wrong. Kept in this browser. */
(() => {
const $ = id => document.getElementById(id), KEY = 'ch.rep', DAY = 864e5, GAP = [0, 1, 3, 7, 16, 35, 70], START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const LIB = () => COURSES.open.list.filter(o => !o.fen);
const okLine = m => { const g = new Chess(), out = []; for (const s of String(m || '').split(' ').filter(Boolean).slice(0, 60)) { const r = g.move(s); if (!r) break; out.push(r.san); } return out; };
const load = () => { const r = store.get(KEY, null), one = a => (Array.isArray(a) ? a : []).filter(x => x && typeof x === 'object').slice(0, 300).map(x => ({id:String(x.id || Math.random()), n:String(x.n || 'My line').slice(0, 70), m:okLine(x.m).join(' '), box:Math.max(0, Math.min(6, x.box | 0)), due:+x.due || 0, t:x.t | 0, src:x.src ? String(x.src) : null})).filter(x => x.m); return {w:one(r && r.w), b:one(r && r.b)}; };
const R = load(), V = {side:'w', view:'list', id:null, k:0, add:[], q:'', nm:null, T:null};
const save = () => store.set(KEY, R), list = () => R[V.side], cur = () => list().find(x => x.id === V.id), sans = () => V.view === 'add' ? V.add : (V.T ? V.T.x : cur() || {m:''}).m.split(' ').filter(Boolean);
const P = document.createElement('section'); P.className = 'sheet'; P.id = 'rep-panel'; P.hidden = true; P.setAttribute('aria-labelledby', 'rx-t'); $('stage').appendChild(P);
const num = a => a.map((s, i) => (i % 2 ? '' : `${i / 2 + 1}. `) + s).join(' ');
const mine = i => (i % 2 === 0) === (V.side === 'w');
const dueN = c => R[c].filter(x => x.due <= Date.now()).length;
const state = x => x.due <= Date.now() ? (x.t ? 'Review now' : 'New') : (d => d <= 1 ? 'Tomorrow' : `In ${d} days`)(Math.ceil((x.due - Date.now()) / DAY));
const at = k => { const g = new Chess(); sans().slice(0, k).forEach(s => g.move(s)); return g; };
/* the longest library line these moves follow gives them their name */
function nameOf(m){ let best = null, len = 0; for (const o of LIB()) { const a = o.moves.split(' '); let i = 0; while (i < a.length && i < m.length && a[i] === m[i]) i++; if (i > len && (i >= 4 || i === m.length)) { len = i; best = o; } } return best ? best.name + (best.sub && len >= Math.min(8, best.moves.split(' ').length) ? ': ' + best.sub : '') : 'My line'; }
/* two lines that answer the same position in two ways */
function clashes(){ const seen = new Map(), bad = new Map(); for (const x of list()) { const g = new Chess(); x.m.split(' ').forEach((s, i) => { if (mine(i) && i > 0) { const k = posKey(g.fen()), o = seen.get(k); if (!o) seen.set(k, {s, x}); else if (o.s !== s && !bad.has(x.id)) bad.set(x.id, `Move ${Math.floor(i / 2) + 1}: ${s} here, but ${o.s} in ${o.x.n}`); } g.move(s); }); } return bad; }
function group(x){ const a = x.m.split(' '); if (V.side === 'b') return `Against 1. ${a[0]}`; return a[1] ? `1. ${a[0]} ${a[1]}` : `1. ${a[0]}`; }

function board(){
  if (mode !== 'rep') return; const g = at(V.k), h = g.history({verbose:true}), l = h[h.length - 1], T = V.T;
  V.G = g; B.G = g; B.orient = V.side; B.sel = null; B.hint = T && T.hint || null; B.badge = null; B.set = 'classic'; B.last = l ? {from:l.from, to:l.to} : null;
  B.canMove = () => mode === 'rep' && (V.view === 'add' || (V.view === 'train' && T && !T.done && V.k < sans().length && g.turn() === V.side));
  B.onMove = moved; drawArrows([]); renderBoard();
}
const arrows = n => `<div class="op-nv" role="group" aria-label="Step through the line">${[['start', '<svg class="stp" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.5v13M19 5.8v12.4L9.5 12z"/></svg>', 'Start'], ['prev', '<svg class="stp" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5.8v12.4L7.5 12z"/></svg>', 'Back'], ['next', '<svg class="stp" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.8v12.4l9.5-6.2z"/></svg>', 'Forward'], ['end', '<svg class="stp" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5.5v13M5 5.8v12.4l9.5-6.2z"/></svg>', 'End']].map(([k, t, l]) => `<button class="btn icon" type="button" data-rk="${k}" aria-label="${l}"${(k === 'start' || k === 'prev' ? V.k === 0 : V.k >= n) ? ' disabled' : ''}>${t}</button>`).join('')}</div>`;
const movesHTML = (a, k) => `<div class="rx-m">${a.map((s, i) => `${i % 2 ? '' : `<i>${i / 2 + 1}.</i> `}${i === k - 1 ? `<b>${esc(s)}</b>` : esc(s)}`).join(' ') || '<i>No moves yet</i>'}</div>`;
const sideSeg = () => `<div class="seg" role="group" aria-label="Which side">${[['w', 'As White'], ['b', 'As Black']].map(([k, l]) => `<button type="button" data-rs="${k}" aria-pressed="${V.side === k}">${l} · ${R[k].length}</button>`).join('')}</div>`;
function draw(){
  if (mode !== 'rep') return; const st = $('stage'); st.classList.toggle('rx-list', V.view === 'list'); st.classList.add('rx-on'); let h = '';
  if (V.view === 'list') {
    const L = list(), d = dueN(V.side), bad = clashes(), G = new Map(); L.slice().sort((a, b) => a.m < b.m ? -1 : 1).forEach(x => { const k = group(x); if (!G.has(k)) G.set(k, []); G.get(k).push(x); });
    const learned = LIB().filter(o => o.side === V.side && OP.done[o.id] && !L.some(x => x.src === o.id));
    h = `<div class="rx-h"><h2 id="rx-t">Repertoire</h2></div><div class="rx-c">${sideSeg()}${L.length ? `<div class="rx-b"><button class="btn${d ? ' primary' : ''}" type="button" data-ra="train">${d ? `Train ${d} ${d === 1 ? 'line' : 'lines'}` : 'Train again'}</button><button class="btn" type="button" data-ra="add">Add a line</button></div>` : ''}</div>`
      + (L.length ? [...G].map(([k, a]) => `<div class="rx-g">${esc(k)}</div><ul class="rx-l">${a.map(x => `<li><button type="button" class="rx-r" data-ri="${esc(x.id)}" aria-current="${x.id === V.id}"><b>${esc(x.n)}</b><em${x.due <= Date.now() ? ' class="due"' : ''}>${state(x)}</em><span>${esc(num(x.m.split(' ')))}</span>${bad.has(x.id) ? `<span class="cl">${esc(bad.get(x.id))}</span>` : ''}</button></li>`).join('')}</ul>`).join('')
        : `<div class="rx-e"><p>${V.side === 'w' ? 'Pick what you play as White: one first move, and an answer to each reply.' : 'Pick what you play as Black: one answer to 1. e4, one to 1. d4, and something against the rest.'} Add your lines here, then train them until they come without thinking.</p><div class="rx-b"><button class="btn primary" type="button" data-ra="add">Add your first line</button></div></div>`)
      + (learned.length ? `<div class="rx-c" style="padding-top:12px"><button class="btn" type="button" data-ra="learned">Add ${learned.length} ${learned.length === 1 ? 'opening' : 'openings'} you learned</button></div>` : '');
  } else if (V.view === 'line') {
    const x = cur(); if (!x) { V.view = 'list'; return draw(); } const a = sans();
    h = `<div class="rx-h"><h2 id="rx-t">${esc(x.n)}</h2></div><div class="rx-n">${arrows(a.length)}${movesHTML(a, V.k)}<div class="rx-b"><button class="btn primary" type="button" data-ra="one">Train this line</button><button class="btn" type="button" data-ra="list">All lines</button>${x.src ? '<button class="btn" type="button" data-ra="lesson">Open the lesson</button>' : ''}<button class="btn" type="button" data-ra="del">${V.sure ? 'Tap again to remove' : 'Remove'}</button></div><p class="lbl2" style="margin:0">${x.t ? `Trained ${x.t} ${x.t === 1 ? 'time' : 'times'}. Next: ${state(x).toLowerCase()}.` : 'Not trained yet.'}</p></div>`;
  } else if (V.view === 'add') {
    const a = V.add, q = V.q.trim().toLowerCase(), have = new Set(list().map(x => x.src)), lib = LIB().filter(o => o.side === V.side && !have.has(o.id) && (q ? (o.name + ' ' + o.sub + ' ' + o.eco).toLowerCase().includes(q) : !a.length || o.moves.split(' ').slice(0, a.length).join(' ') === a.join(' '))).slice(0, 40);
    h = `<div class="rx-h"><h2 id="rx-t">Add a line</h2><button class="btn" type="button" data-ra="list">Cancel</button></div><div class="rx-c">${sideSeg()}</div>
      <div class="rx-n"><p class="lbl2" style="margin:0">Play the moves for both sides on the board, or pick an opening below.</p>${movesHTML(a, a.length)}${a.length ? `<label class="rx-f">Name<input id="rx-nm" maxlength="60" value="${esc(V.nm ?? nameOf(a))}"></label><div class="rx-b"><button class="btn primary" type="button" data-ra="save"${a.length < 2 ? ' disabled' : ''}>Save line</button><button class="btn" type="button" data-ra="undo">Undo move</button></div>` : ''}</div>
      <div class="rx-g">${a.length && !q ? 'Openings that start this way' : 'From Learn'}</div><div class="rx-n" style="padding-top:8px"><label class="rx-f"><span class="sr">Search openings</span><input id="rx-q" type="search" placeholder="Search openings" value="${esc(V.q)}"></label></div>
      <ul class="rx-l" id="rx-lib">${libHTML(lib)}</ul>`;
  } else {
    const T = V.T, a = sans(), tot = a.filter((_, i) => mine(i)).length, did = a.slice(0, V.k).filter((_, i) => mine(i)).length;
    h = `<div class="rx-h"><h2 id="rx-t">${esc(T.x.n)}</h2><button class="btn" type="button" data-ra="list">Stop</button></div><div class="rx-p"><i style="width:${(100 * (T.i + (T.done ? 1 : did / Math.max(1, tot))) / T.q.length).toFixed(1)}%"></i></div>
      <div class="coach" id="rx-co"></div><div class="rx-n"><p class="lbl2" style="margin:0" aria-live="polite">${T.done ? (T.bad ? `${T.bad} ${T.bad === 1 ? 'slip' : 'slips'}. This line comes back soon.` : `No mistakes. Back ${state(T.x).toLowerCase()}.`) : `Line ${T.i + 1} of ${T.q.length} · your move ${Math.min(tot, did + 1)} of ${tot}`}</p>${movesHTML(a.slice(0, V.k), V.k)}<div class="rx-b">${T.done ? `<button class="btn primary" type="button" data-ra="next">${T.i + 1 < T.q.length ? 'Next line' : 'Finish'}</button><button class="btn" type="button" data-ra="again">Repeat it</button>` : '<button class="btn" type="button" data-ra="hint">Hint</button><button class="btn" type="button" data-ra="again">Start over</button>'}</div></div>`;
  }
  const f = document.activeElement && P.contains(document.activeElement) ? document.activeElement : null, fk = f && (f.id ? '#' + f.id : ['ra', 'rk', 'rs'].filter(k => f.dataset[k]).map(k => `[data-${k}="${f.dataset[k]}"]`)[0]), y = P.scrollTop;
  P.innerHTML = h; if (V.view === 'add' || V.view === 'line') P.scrollTop = y; if (fk) { const n = P.querySelector(fk); if (n && !n.disabled) n.focus({preventScroll:true}); }
  if (V.view === 'train') say(V.T.say || '', V.T.mood);
}
const libHTML = L => L.map(o => `<li><button type="button" class="rx-r" data-rl="${esc(o.id)}"><b>${esc(o.name)}</b><em>${OP.done[o.id] ? 'Learned' : ''}</em><span>${esc(o.sub ? o.sub + ' · ' : '')}${esc(num(o.moves.split(' ').slice(0, 8)))}</span></button></li>`).join('') || '<li><p class="lbl2">Nothing in Learn starts like this. Save it as your own line.</p></li>';
const say = (t, mood) => { const c = $('rx-co'); if (c) coach(c, t, '', null, mood); };
const LN = () => COACHES.cur.lines;
function put(side, o){ const m = okLine(o.moves || o.m).join(' '), a = R[side]; if (!m || a.some(x => x.m === m)) return false; a.push({id:'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n:(o.n || o.name + (o.sub ? ': ' + o.sub : '')).slice(0, 70), m, box:0, due:0, t:0, src:o.src || (o.moves ? o.id : null)}); save(); return true; }
/* ---- training ---- */
function train(q){ if (!q.length) return; V.T = {q, i:0}; begin(); }
function begin(){ const T = V.T; clearTimers(); T.x = T.q[T.i]; T.bad = 0; T.wrong = 0; T.done = false; T.hint = null; T.mood = 'calm'; T.say = pickOne(LN().hello); V.view = 'train'; V.k = 0; boardJump(); board(); draw(); if (V.G.turn() !== V.side) later(reply, 600); if (innerWidth <= 900) scrollTo(0, 0); }
function reply(){ const T = V.T, a = sans(); if (mode !== 'rep' || V.view !== 'train' || T.done || V.k >= a.length || mine(V.k)) return; V.k++; board(); if (V.k >= a.length) end(); else draw(); }
function end(){ const T = V.T, x = T.x; T.done = true; x.t++; x.box = T.bad ? 0 : Math.min(6, x.box + 1); x.due = Date.now() + (T.bad ? 6e5 : GAP[x.box] * DAY); save(); T.say = pickOne(LN().done); T.mood = 'happy'; if (window.SND && SND.play) try { SND.play('solve'); } catch(e){} draw(); }
function moved(from, to, cands){
  const pro = cands.some(m => m.promotion) ? 'q' : undefined;
  if (V.view === 'add') { const g = at(V.add.length), r = g.move({from, to, promotion:pro}); if (r && V.add.length < 60) { V.add.push(r.san); V.k = V.add.length; V.q = ''; } board(); draw(); return; }
  const T = V.T, exp = sans()[V.k], r = new Chess(V.G.fen()).move({from, to, promotion:pro});
  if (r && r.san === exp) { T.hint = null; T.wrong = 0; V.k++; T.say = pickOne(LN().praise); T.mood = 'happy'; board(); if (V.k >= sans().length) return end(); draw(); later(reply, 550); }
  else { T.bad++; T.wrong++; if (T.wrong >= 2) T.hint = new Chess(V.G.fen()).move(exp).from; B.hint = T.hint; renderBoard(); flashBad(to); T.say = pickOne(T.wrong >= 2 ? LN().hint : LN().nudge); T.mood = 'wow'; draw(); }
}
function show(v){ clearTimers(); V.view = v; V.sure = false; if (v !== 'train') V.T = null; if (v === 'list') { V.k = 0; if (!cur()) V.id = null; if (V.id) V.k = sans().length; } boardJump(); board(); draw(); P.scrollTop = 0; if (innerWidth <= 900) scrollTo(0, 0); }
P.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
  if (D.rs) { V.side = D.rs; V.id = null; V.k = 0; if (V.view === 'add') { V.q = ''; board(); draw(); } else show('list'); return; }
  if (D.ri) { V.id = D.ri; show('line'); V.k = 0; board(); draw(); return; }
  if (D.rk) { const n = sans().length; V.k = D.rk === 'start' ? 0 : D.rk === 'end' ? n : Math.max(0, Math.min(n, V.k + (D.rk === 'next' ? 1 : -1))); board(); draw(); return; }
  if (D.rl) { const o = LIB().find(x => x.id === D.rl); if (o && put(V.side, o)) { toast(`${o.name} added`); V.add = []; V.nm = null; V.q = ''; show('list'); } else toast('You already have this line'); return; }
  const a = D.ra; if (!a) return;
  if (a === 'list') show('list');
  else if (a === 'add') { V.add = []; V.nm = null; V.q = ''; V.k = 0; show('add'); }
  else if (a === 'undo') { V.add.pop(); V.k = V.add.length; board(); draw(); }
  else if (a === 'save') { const n = ($('rx-nm').value || '').trim() || nameOf(V.add); if (put(V.side, {n, m:V.add.join(' ')})) { toast(`${n} saved`); V.add = []; show('list'); } else toast('You already have this line'); }
  else if (a === 'learned') { const n = LIB().filter(o => o.side === V.side && OP.done[o.id] && put(V.side, o)).length; toast(`${n} ${n === 1 ? 'line' : 'lines'} added`); show('list'); }
  else if (a === 'train') { const L = list(), d = L.filter(x => x.due <= Date.now()); train((d.length ? d : L.slice()).sort((x, y) => x.due - y.due).slice(0, 20)); }
  else if (a === 'one') train([cur()]);
  else if (a === 'again') begin();
  else if (a === 'next') { const T = V.T; if (T.i + 1 < T.q.length) { T.i++; begin(); } else { toast(`${T.q.length} ${T.q.length === 1 ? 'line' : 'lines'} trained`); show('list'); } }
  else if (a === 'hint') { const T = V.T; if (!mine(V.k)) return; T.hint = B.hint = new Chess(V.G.fen()).move(sans()[V.k]).from; T.bad++; renderBoard(); T.say = pickOne(LN().hint); T.mood = 'calm'; draw(); }
  else if (a === 'del') { if (!V.sure) { V.sure = true; draw(); setTimeout(() => { if (V.sure && V.view === 'line') { V.sure = false; draw(); } }, 4000); return; } R[V.side] = list().filter(x => x.id !== V.id); V.id = null; save(); toast('Line removed'); show('list'); }
  else if (a === 'lesson') { const o = cur(), i = COURSES.open.list.findIndex(x => x.id === o.src); if (i < 0) return; if (OP.course !== 'open') { const c = document.querySelector('#open-panel [data-course="open"]'); if (c) c.click(); } setMode('open'); const w = document.querySelector(`#d2-units [data-lw="${i}"]`); if (w) w.click(); }
});
P.addEventListener('input', e => {
  if (e.target.id === 'rx-nm') V.nm = e.target.value;
  if (e.target.id === 'rx-q') { V.q = e.target.value; const q = V.q.trim().toLowerCase(), have = new Set(list().map(x => x.src)); $('rx-lib').innerHTML = libHTML(LIB().filter(o => o.side === V.side && !have.has(o.id) && (!q || (o.name + ' ' + o.sub + ' ' + o.eco).toLowerCase().includes(q))).slice(0, 40)); }
});
LX.page('rep', {el:'rep-panel', stage:true, typed:false, nav:{label:'Repertoire'}, enter(){ show('list'); }, leave(){ clearTimers(); V.T = null; $('stage').classList.remove('rx-list', 'rx-on'); }});
/* a lesson can put its opening straight into the repertoire */
const btn = $('op-rep');
const sync = () => { const o = CUR(), can = OP.course === 'open' && !o.fen; btn.hidden = !can; if (can) { const has = R[o.side].some(x => x.src === o.id); btn.textContent = has ? 'In your repertoire' : 'Add to repertoire'; btn.disabled = has; } };
LX.on('lesson:load', sync); btn.addEventListener('click', () => { const o = CUR(); if (put(o.side, o)) toast(`${o.name} is in your repertoire as ${o.side === 'w' ? 'White' : 'Black'}`); sync(); });
})();
