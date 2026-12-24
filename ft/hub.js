/* ================= the Play menu =================
   Everything you can play, in the middle of the screen, live games first. The rows only open what the site already has:
   the online queue, arenas, a friend's code, the bots, and your coach, who plays at your level and talks about your moves. */
(() => {
const $ = id => document.getElementById(id);
const box = document.createElement('section'); box.id = 'playhub'; box.hidden = true; box.setAttribute('aria-labelledby', 'hub-h');
document.querySelector('.wrap').insertBefore(box, $('rank'));
const TCS = [[1, 0], [3, 0], [3, 2], [5, 0], [10, 0], [15, 10]], kind = m => m < 3 ? 'Bullet' : m < 10 ? 'Blitz' : 'Rapid', tl = ([m, i]) => i ? `${m} | ${i}` : `${m} min`;
let tc = store.get('ch.hubtc', null); tc = TCS.find(t => tc && t[0] === tc[0] && t[1] === tc[1]) || TCS[3];
let tcOpen = false, moreOpen = false, sure = null;
const pic = (n, w, h) => `<img src="hub/${n}.webp" alt="" width="${w}" height="${h}" decoding="async">`;
const live = () => PS.G.history().length > 0 && !PS.over;
const onl = () => { try { const s = OL.state(); return s.view === 'game' && !s.result ? s : null; } catch(e){ return null; } };
const vs = () => { const b = PS.bot && BOT(PS.bot); return b ? b.name : 'Stockfish'; };
const row = (k, art, t, s) => `<button type="button" class="hb" data-hub="${k}"><span class="hb-a">${art}</span><span class="hb-t"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></button>`;
function draw(){
  const C = COACHES.cur, g = onl(), l = live(), cl = l && PS.bot === 'coach-' + C.id, mv = Math.ceil(PS.G.history().length / 2);
  box.innerHTML = `<div class="hub-top"><h2 id="hub-h">Play</h2>${pic('pawn', 165, 300)}</div>
  <div class="hub-l">
    <div class="hub-tc"><button type="button" class="hb hb-tc" data-hub="tc" aria-expanded="${tcOpen}" aria-controls="hub-tcs"><b>${tl(tc)}</b><small>${kind(tc[0])}</small><i aria-hidden="true"></i></button>
      <div class="hub-tcs" id="hub-tcs" role="group" aria-label="Time control"${tcOpen ? '' : ' hidden'}>${TCS.map((t, i) => `<button type="button" data-tci="${i}" aria-pressed="${t === tc}"><b>${tl(t)}</b><small>${kind(t[0])}</small></button>`).join('')}</div></div>
    <button type="button" class="hub-go" data-hub="online">${g ? 'Back to your game' : 'Start game'}</button>
    <p class="hub-n">${g ? 'Your online game is still running.' : 'Against a real player, or a bot if nobody is around.'}</p>
    ${row('tour', pic('tour', 125, 144), 'Tournaments')}
    ${row('friend', pic('friend', 142, 144), 'Play a friend')}
    ${row('bots', pic('bots', 77, 144), l && !cl ? 'Back to your bot game' : 'Play bots', l && !cl ? `Against ${esc(vs())}, move ${mv}` : '')}
    ${row('coach', COACHES.img(C, 'happy'), cl ? `Back to ${esc(C.name)}` : 'Play coach', sure ? `Tap again to end your game against ${esc(vs())}` : cl ? `Move ${mv}` : '')}
    <button type="button" class="hub-m" data-hub="more" aria-expanded="${moreOpen}" aria-controls="hub-more">More<i aria-hidden="true"></i></button>
    <div class="hub-more" id="hub-more"${moreOpen ? '' : ' hidden'}><button type="button" data-hub="960">Chess960 online</button><button type="button" data-hub="vx">Variants</button><button type="button" data-hub="local">Two players, one screen</button><button type="button" data-hub="games">Your games</button></div>
  </div>`;
}
const seek = mode => { setMode('online'); OL.play({mode, variant:null, tc:{base:tc[0] * 60, inc:tc[1]}, where:'online'}); scrollTo(0, 0); };
/* the coach plays near your own rating */
function level(){ let r = null; try { const m = window.ACCT && ACCT.me && ACCT.me(); r = m ? m.rating : HUMAN.estimate(); } catch(e){} r = Number.isFinite(+r) && r ? +r : 1000; return Math.max(600, Math.min(2400, Math.round(r / 50) * 50)); }
const coachBots = () => BOTS.filter(b => b.group === 'coach');
function tune(){ const r = level(); coachBots().forEach(b => { b.rating = PS.bot === b.id && live() ? PS.elo : r; }); }
function playCoach(){
  const id = 'coach-' + COACHES.cur.id;
  if (live() && PS.bot === id) return goTo('play');
  if (live() && !sure) { sure = setTimeout(() => { sure = null; if (mode === 'hub') draw(); }, 5000); draw(); return refocus('coach'); }
  clearTimeout(sure); sure = null; PS.token++; setMode('play'); tune();
  if (!PL.bot) PL.sfElo = PL.elo; PL.bot = id; PL.elo = BOT(id).rating; $('opp-pick').hidden = true; newGame(); scrollTo(0, 0);
}
const refocus = k => { const b = box.querySelector(`[data-hub="${k}"]`); if (b) b.focus({preventScroll:true}); };
box.addEventListener('click', e => {
  const t = e.target.closest('[data-tci]'); if (t) { tc = TCS[+t.dataset.tci]; tcOpen = false; store.set('ch.hubtc', tc); draw(); return refocus('tc'); }
  const b = e.target.closest('[data-hub]'); if (!b) return; const k = b.dataset.hub;
  if (k === 'tc') { tcOpen = !tcOpen; draw(); refocus('tc'); }
  else if (k === 'more') { moreOpen = !moreOpen; draw(); refocus('more'); if (moreOpen) $('hub-more').scrollIntoView({block:'nearest', behavior:'smooth'}); }
  else if (k === 'online') { if (onl()) goTo('online'); else seek('std'); }
  else if (k === '960') seek('960');
  else if (k === 'friend') { goTo('online', 'ol-create'); }
  else if (k === 'local') { setMode('online'); $('ol-local-go').click(); scrollTo(0, 0); }
  else if (k === 'bots') { goTo('play'); if (!(live() && PS.bot !== 'coach-' + COACHES.cur.id)) { tune(); if ($('opp-pick').hidden) $('opp-change').click(); } }
  else if (k === 'coach') playCoach();
  else goTo(k);
});
LX.page('hub', {el:'playhub', stage:false, enter(){ tune(); sure = null; draw(); }});
LX.on('coach', () => { if (mode === 'hub') draw(); });

/* ---------- a coach across the board: every move you make is checked against the engine, and the coach says what it thinks ---------- */
const EV = new Map(), used = {}; let last = '';
const evalOf = fen => { if (!EV.has(fen)) { if (EV.size > 40) EV.delete(EV.keys().next().value);
  EV.set(fen, ensureEngine().then(ok => ok ? search(['setoption name UCI_LimitStrength value false', 'setoption name Skill Level value 20', 'setoption name MultiPV value 1'], fen, 'go depth 10') : null).then(r => r && r.lines[1] ? {best:r.best, s:r.lines[1].score} : null)); } return EV.get(fen); };
const say = (c, cat) => { const L = c.lines.review[cat], k = c.id + cat, i = used[k] = ((used[k] ?? -1) + 1) % L.length; return L[i]; };
LX.on('play:move', async d => {
  if (!d || PL.variant || !curBot() || curBot().group !== 'coach') return;
  const me = PL, gid = PL.gid, c = COACHES.list.find(x => 'coach-' + x.id === PL.bot), fen = PL.G.fen(), n = PL.G.history().length; if (!c) return;
  if (d.by !== 'user') { if (!PL.G.game_over()) evalOf(fen); return; }      // while you think, the position is measured
  if (PL.G.game_over()) return;
  const num = Math.ceil(n / 2), san = d.m.san, uci = d.m.from + d.m.to + (d.m.promotion || ''), book = n <= 20 && BOOK.has(posKey(fen));
  const g0 = new Chess(); PL.G.history().slice(0, -1).forEach(s => g0.move(s));
  let cat = 'book';
  if (!book) {
    const [a, b] = await Promise.all([evalOf(g0.fen()), evalOf(fen)]); if (!a || !b) return;
    const loss = wp(a.s) - wp(-b.s); cat = a.best === uci ? 'best' : loss >= 20 ? 'blunder' : loss >= 10 ? 'mistake' : loss >= 5 ? 'inaccuracy' : loss >= 2 ? 'good' : 'excellent';
  }
  if (me !== PL || PL.gid !== gid || PL.over || PL.G.history().length < n || PL.G.history()[n - 1] !== san) return;
  const bad = cat === 'blunder' || cat === 'mistake';
  if (!bad && cat === last && n % 4 > 1) return;                             // no need to praise every single move
  if (bad) COACHES.bad = gid + ':' + n;
  last = cat; chatPush((bad ? pickOne(c.lines.ask) + ' ' : '') + say(c, cat), `You played ${num}${d.m.color === 'b' ? '...' : '.'} ${san}`);
});
})();
