/* ================= Review highlights =================
   After a review, the coach walks you through the moves that decided the game: a chip for each, Next for the next one, and Show
   best move, which plays the engine's choice on the board. There is no separate mode: Next always means the next highlight after
   the move on the board, so it works together with the arrows and the move list. */
(() => {
'use strict';
if (!window.LX || !document.getElementById('rev-coach')) return;
const GOOD = ['brilliant', 'great'], BAD = ['miss', 'mistake', 'blunder'], MAX = 10;
const box = document.createElement('div'); box.className = 'rev-hl'; box.id = 'rev-hl'; box.hidden = true; $('rev-coach').after(box);
let best = false, memo = null;
/* yours in full, and of the other side only what changed the game; the ten that mattered most, in the order they were played */
function list(D){
  if (memo && memo.D === D) return memo.H;
  const big = (m, all) => all ? GOOD.includes(m.cls) || BAD.includes(m.cls) : m.cls === 'brilliant' || m.cls === 'blunder';
  const W = {brilliant:100, great:60, blunder:55, miss:42, mistake:32};
  let H = D.moves.map((m, i) => ({m, i:i + 1})).filter(x => big(x.m, !D.u || x.m.color === D.u));
  if (H.length > MAX) H = H.sort((a, b) => W[b.m.cls] + b.m.loss - W[a.m.cls] - a.m.loss).slice(0, MAX);
  if (!H.length) H = D.moves.map((m, i) => ({m, i:i + 1})).filter(x => x.m.cls === 'inaccuracy' && (!D.u || x.m.color === D.u)).slice(0, 3);
  H.sort((a, b) => a.i - b.i); memo = {D, H}; return H;
}
const canShow = m => !!(m && m.bestSan && m.bestUci);
function draw(){
  const D = RV.data; box.hidden = !D || RV.busy || mode !== 'rev' || !list(D).length; if (box.hidden) return;
  const H = list(D), at = H.findIndex(x => x.i === RV.idx), left = H.filter(x => x.i > RV.idx).length, m = RV.idx ? D.moves[RV.idx - 1] : null, had = box.contains(document.activeElement) ? document.activeElement.dataset.hl : null;
  const n = H.length, title = RV.idx === 0 ? `${n} highlight${n > 1 ? 's' : ''}` : at >= 0 ? `Highlight ${at + 1} of ${n}` : left ? `${left} highlight${left > 1 ? 's' : ''} ahead` : 'No more highlights';
  box.innerHTML = `<div class="hl-t">${title}</div>
    <div class="hl-c" role="group" aria-label="Highlights">${H.map((x, k) => { const no = `${Math.ceil(x.i / 2)}${x.m.color === 'w' ? '.' : '...'} ${x.m.san}`; return `<button type="button" data-hl="c${k}" data-i="${x.i}" aria-current="${x.i === RV.idx}" style="--c:var(--c-${x.m.cls})" aria-label="${esc(no)}, ${CLS[x.m.cls].name}" title="${esc(no)}"><i>${CLS[x.m.cls].sym}</i></button>`; }).join('')}</div>
    <div class="hl-b">${canShow(m) ? `<button type="button" class="btn" data-hl="best" aria-pressed="${best}">${best ? (!D.u ? 'Back to the game' : m.color === D.u ? 'Show my move' : 'Show their move') : 'Show best move'}</button>` : ''}<button type="button" class="btn primary" data-hl="next">${RV.idx === 0 ? 'Start highlights' : left ? 'Next' : 'Finish'}</button></div>`;
  if (had) { const b = box.querySelector(`[data-hl="${had}"]`); if (b) b.focus({preventScroll:true}); }
}
function showBest(){
  const D = RV.data, m = D.moves[RV.idx - 1], g = new Chess(D.fens[RV.idx - 1]), u = m.bestUci;
  best = true;
  boardJump(); B.G = g; B.last = null; B.badge = null; renderBoard();          // back to the position, then the better move is played
  const mv = g.move({from:u.slice(0, 2), to:u.slice(2, 4), promotion:u[4]}); if (!mv) { best = false; revGo(RV.idx); return; }
  B.last = {from:mv.from, to:mv.to}; B.badge = {sq:mv.to, cls:'best'};
  requestAnimationFrame(() => { if (!best || mode !== 'rev' || RV.data !== D) return; renderBoard(); drawArrows([{from:mv.from, to:mv.to, color:'#8FC24A'}]); });
  const who = D.u ? (m.color === D.u ? 'your' : 'their') : m.color === 'w' ? "White's" : "Black's", a = Math.round(m.before), b = Math.round(m.after);
  coach($('rev-coach'), `The best move was <b>${esc(m.bestSan)}</b>. ${a > b ? `That keeps ${who} winning chances at ${a}%. After ${esc(m.san)} they're down to ${b}%.` : `It's just a little more exact than ${esc(m.san)}.`}`, '', null, 'happy');
  draw();
}
function next(){
  const D = RV.data, H = list(D), h = H.find(x => x.i > RV.idx);
  if (h) return revGo(h.i);
  revGo(0); coach($('rev-coach'), `${esc(pickOne(COACHES.cur.lines.tour.last))}${D.mine ? ' ' + esc(COACHES.trendText()) : ''}`, '', null, 'happy');
}
box.addEventListener('click', e => {
  const b = e.target.closest('[data-hl]'); if (!b || !RV.data) return; const k = b.dataset.hl;
  if (k === 'next') next(); else if (k === 'best') { if (best) revGo(RV.idx); else showBest(); } else revGo(+b.dataset.i);
});
LX.on('review:step', () => { best = false; draw(); });
LX.on('mode', d => { if (d.mode !== 'rev') best = false; draw(); });
document.head.appendChild(Object.assign(document.createElement('style'), {textContent:`
.rev-hl{padding:14px 20px 16px;border-bottom:1px solid var(--line);display:grid;gap:12px}
.rev-hl[hidden]{display:none}
.hl-t{font-size:15px;font-weight:600}
.hl-c{display:flex;flex-wrap:wrap;gap:4px;margin:-4px}
.hl-c button{width:44px;height:44px;padding:0;border:0;background:none;display:grid;place-items:center;cursor:pointer;border-radius:50%}
.hl-c i{font-style:normal;font-weight:700;font-size:13px;line-height:1;color:#0B0A0A;background:var(--c);width:28px;height:28px;border-radius:50%;display:grid;place-items:center;box-shadow:0 0 0 0 var(--ink);transition:box-shadow .15s}
.hl-c button[aria-current="true"] i{box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--ink)}
#rev-panel .rev-hl{order:1}
.hl-b{display:flex;flex-wrap:wrap;gap:10px}
.hl-b .btn{flex:1 1 auto;padding-inline:14px}`}));
window.HL = {list, next, showBest, get best(){ return best; }, draw};
})();
