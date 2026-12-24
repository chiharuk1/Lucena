/* ================= daily puzzle and streak =================
   One puzzle per local calendar date, the same for everyone, plus a streak.
   Pick: every puzzle id (sorted, so PUZ order never matters) gets a score from a hash of the date string and the id;
   the highest score wins, skipping ids picked in the previous 60 days. The chain of picks runs from DL_EPOCH, so it is
   deterministic, and adding a puzzle only changes the days where the new id scores highest.
   Storage: ch.daily = {days:{'YYYY-MM-DD': 'clean'|'helped'|'shown'}, best}. A day's first finish of its daily is final.
   Hooks: 'puzzle:load' and 'puzzle:done' from the puzzles code; emits 'daily:solved' {date, streak, best, grade}. */
(() => {
  const DL_EPOCH = '2026-01-01', DL_GAP = 60, DL_XP = 20;
  const D = {date:'', id:null, idx:-1, days:{}, best:0, armed:false, back:null};
  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MO = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /* ---- dates (local calendar; arithmetic on UTC day numbers, so DST never matters) ---- */
  const pad = n => String(n).padStart(2, '0');
  const ymd = t => `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
  const today = () => ymd(new Date());
  const dayNum = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const numDay = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const addDays = (s, k) => numDay(dayNum(s) + k);
  const weekday = s => new Date(dayNum(s) * 864e5).getUTCDay();
  const longDate = s => { const [, m, d] = s.split('-').map(Number); return `${WD[weekday(s)]} ${d} ${MO[m - 1]}`; };
  function msLeft(){ const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1) - t; }
  function fmtLeft(ms){
    const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return h ? `${h}h ${m}m` : m ? `${m}m ${pad(s % 60)}s` : `${s % 60}s`;
  }

  /* ---- the pick ---- */
  const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const mix = (a, b) => { let h = Math.imul(a ^ b, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };
  const ids = [...new Set(PUZ.map(p => p.id))].sort(), hid = ids.map(fnv), chain = [];
  function winner(n, skip){
    const hd = fnv(numDay(n)); let bi = -1, bs = -1;
    for (let i = 0; i < ids.length; i++) { if (skip && skip.has(i)) continue; const s = mix(hd, hid[i]); if (s > bs) { bs = s; bi = i; } }
    return bi;
  }
  function idxOn(n){
    const n0 = dayNum(DL_EPOCH), gap = Math.min(DL_GAP, ids.length - 1);
    if (n < n0 || n - n0 > 40000) return winner(n, null);
    while (chain.length <= n - n0) { const k = chain.length; chain.push(winner(n0 + k, new Set(chain.slice(Math.max(0, k - gap))))); }
    return chain[n - n0];
  }
  const idFor = date => ids[idxOn(dayNum(date))];

  /* ---- state ---- */
  const GRADES = ['clean', 'helped', 'shown'];
  const solved = g => g === 'clean' || g === 'helped';
  function load(){
    const v = store.get('ch.daily', null), days = {};
    if (v && v.days && typeof v.days === 'object') for (const k in v.days) if (/^\d{4}-\d\d-\d\d$/.test(k) && GRADES.includes(v.days[k])) days[k] = v.days[k];
    D.days = days; D.best = Math.max(v && +v.best > 0 ? Math.floor(+v.best) : 0, longest());
  }
  const persist = () => store.set('ch.daily', {days:D.days, best:D.best});
  function streak(date = D.date){
    let d = solved(D.days[date]) ? date : addDays(date, -1), n = 0;
    while (solved(D.days[d])) { n++; d = addDays(d, -1); }
    return n;
  }
  function longest(){
    let best = 0, run = 0, prev = null;
    Object.keys(D.days).filter(k => solved(D.days[k])).sort().forEach(k => { run = prev !== null && dayNum(k) - prev === 1 ? run + 1 : 1; prev = dayNum(k); best = Math.max(best, run); });
    return best;
  }
  const puz = () => D.idx >= 0 ? PUZ[D.idx] : null;
  const isOn = () => mode === 'puz' && !!P && P.id === D.id;
  const days = n => `${n} ${n === 1 ? 'day' : 'days'}`;

  /* ---- markup bits ---- */
  const flame = (cls = '') => `<svg class="dl-flame ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="o" d="M12.2 1.6c.5 3-1 4.7-2.6 6.3C7.8 9.7 5.4 12 5.4 15.4a6.6 6.6 0 0 0 13.2 0c0-2.9-1.4-5-2.8-6.4-.2 1.5-.9 2.7-2.1 3.3.6-4-.3-7.7-1.5-10.7z"/><path class="i" d="M12 12.5c-1.7 1.4-2.9 2.8-2.9 4.5a2.9 2.9 0 0 0 5.8 0c0-1.6-1.1-3-2.9-4.5z"/></svg>`;
  function boardSVG(p){
    const th = BOARDS.find(b => b[0] === SET.board) || BOARDS[0];
    const set = SET.pieces === 'f1' ? 'classic' : SET.pieces, flip = p.fen.split(' ')[1] === 'b', G = new Chess(p.fen);
    let sq = '', pcs = '';
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const file = flip ? 7 - f : f, rank = flip ? r + 1 : 8 - r, at = FILES[file] + rank, dark = (file + rank) % 2 === 1;
      sq += `<rect x="${f}" y="${r}" width="1" height="1" fill="${dark ? th[3] : th[2]}"/>`;
      if (p.last && p.last.includes(at)) sq += `<rect x="${f}" y="${r}" width="1" height="1" fill="rgba(255,214,0,.5)"/>`;
      const pc = G.get(at);
      if (pc) pcs += svgFor(set, pc.color, pc.type).replace('<svg ', `<svg x="${f}" y="${r}" width="1" height="1" `);
    }
    return `<svg viewBox="0 0 8 8" aria-hidden="true" focusable="false"><g shape-rendering="crispEdges">${sq}</g>${pcs}</svg>`;
  }
  function week(){
    let h = '';
    for (let k = 6; k >= 0; k--) {
      const d = addDays(D.date, -k), g = D.days[d], wd = weekday(d), now = k === 0;
      const st = solved(g) ? 'ok' : now ? 'todo' : 'miss';
      const say = solved(g) ? 'solved' : g === 'shown' ? 'solution shown' : now ? 'not solved yet' : 'missed';
      h += `<li class="${st}${now ? ' today' : ''}"><span class="d"></span><span aria-hidden="true">${WD[wd][0]}</span><span class="sr">${now ? 'Today' : WD[wd]}: ${say}</span></li>`;
    }
    return `<ol class="dl-week" aria-label="Daily puzzles, last 7 days">${h}</ol>`;
  }
  const left = () => `<span data-dl-left>${fmtLeft(msLeft())}</span>`;

  /* ---- home card ---- */
  function renderCard(){
    const el = $('daily'), p = puz(); if (!el || !p) return;
    const g = D.days[D.date], done = solved(g), shown = g === 'shown', s = streak(), side = p.fen.split(' ')[1];
    const who = side === 'w' ? p.W : p.B;
    const stk = s ? `${flame()}<span><b>${s}</b>-day streak${D.best > s ? ` · best ${D.best}` : ''}</span>`
      : `${flame('off')}<span>${D.best ? `Best streak ${D.best}. Start a new one today.` : 'Solve today to start a streak.'}</span>`;
    el.innerHTML = `<div class="dl-h"><h3>Daily puzzle</h3><span class="dl-date">${longDate(D.date)}</span></div>
      <div class="dl-card${done ? ' done' : ''}${shown ? ' shown' : ''}">
        <div class="dl-top">
          <div class="dl-board" role="img" aria-label="Today's puzzle position, ${side === 'w' ? 'White' : 'Black'} to play">${boardSVG(p)}</div>
          <div class="dl-info">
            <span class="dl-side"><i class="chip ${side}" aria-hidden="true"></i>${side === 'w' ? 'White' : 'Black'} to play</span>
            <span class="dl-who">${done || shown ? `${esc(p.W)} – ${esc(p.B)}` : `Find the move ${esc(who)} ${p.missed ? 'missed' : 'played'}.`}</span>
            <span class="dl-ev">${esc(p.short || p.ev)}</span>
            ${done || shown ? `<span class="tag dl-theme">${esc(p.theme)}</span>` : ''}
          </div>
        </div>
        <div class="dl-row"><span class="dl-streak">${stk}</span>${week()}</div>
        ${done ? `<p class="dl-msg"><b>Solved ✓</b> · next puzzle in ${left()}</p>`
          : shown ? `<p class="dl-msg">Solution shown, so today doesn't count · next puzzle in ${left()}</p>` : ''}
        ${done || shown ? `<button class="dl-more" type="button" data-dl="more">Practise more puzzles <span aria-hidden="true">→</span></button>`
          : `<button class="btn primary dl-solve" type="button" data-dl="open">Solve today's puzzle</button>`}
      </div>`;
  }

  /* ---- puzzles page banner ---- */
  function renderBanner(){
    const el = $('daily-banner'); if (!el || !puz()) return;
    const on = !!P && P.id === D.id, g = D.days[D.date], done = solved(g), shown = g === 'shown', s = streak();
    let sub;
    if (done) sub = `<b class="ok">Solved ✓</b> · next puzzle in ${left()}`;
    else if (shown) sub = `Solution shown, so today doesn't count · next in ${left()}`;
    else if (s) sub = on ? `Solve it to make your streak ${days(s + 1)}.` : `Keep your ${s}-day streak going.`;
    else sub = on ? 'Solve it to start a streak.' : 'A new position every day. Start a streak.';
    el.classList.toggle('on', on);
    el.innerHTML = `<span class="dl-fl" title="${s ? `Current streak: ${days(s)}` : 'No streak yet'}">${flame(s ? '' : 'off')}${s ? `<b>${s}</b><span class="sr"> day streak</span>` : ''}</span>
      <div class="dl-bt"><strong>${on ? "Today's daily puzzle" : 'Daily puzzle'}</strong><span>${sub}</span></div>
      ${on ? '' : `<button class="btn${done || shown ? '' : ' primary'}" type="button" data-dl="open">${done || shown ? 'Replay' : 'Play'}<span class="sr"> today's daily puzzle</span></button>`}`;
  }

  /* ---- header chip ---- */
  function renderChip(){
    const el = $('xp-streak'); if (!el) return;
    const s = streak(), done = solved(D.days[D.date]);
    el.hidden = s < 1;
    el.innerHTML = `${flame()}<b>${s}</b>`;
    el.setAttribute('aria-label', `Daily puzzle streak: ${days(s)}${done ? ', today solved' : ''}. Open today's daily puzzle.`);
    el.title = `Daily streak: ${days(s)}${D.best > s ? ` (best ${D.best})` : ''}`;
    el.classList.toggle('done', done);
  }

  /* ---- tile index ---- */
  function markTiles(){
    const t = $('tiles'); if (!t) return;
    t.querySelectorAll('.tile.dl-tile').forEach(x => { if (+x.dataset.i !== D.idx) { x.classList.remove('dl-tile'); x.setAttribute('aria-label', x.getAttribute('aria-label').replace(", today's daily puzzle", '')); } });
    const el = t.querySelector(`.tile[data-i="${D.idx}"]`);
    if (el && !el.classList.contains('dl-tile')) { el.classList.add('dl-tile'); el.setAttribute('aria-label', el.getAttribute('aria-label') + ", today's daily puzzle"); }
  }

  function render(){ renderCard(); renderBanner(); renderChip(); markTiles(); }
  function refresh(){
    D.date = today(); D.id = idFor(D.date); D.idx = PUZ.findIndex(p => p.id === D.id); D.armed = false;
    render();
  }
  function tick(){
    if (today() !== D.date) { refresh(); return; }
    const txt = fmtLeft(msLeft());
    document.querySelectorAll('[data-dl-left]').forEach(x => { if (x.textContent !== txt) x.textContent = txt; });
  }

  /* ---- actions ---- */
  function openDaily(){
    if (today() !== D.date) refresh();
    if (D.idx < 0) return;
    if (P && P.id !== D.id && S.i !== D.idx) D.back = S.i;
    if (mode === 'puz') { if (!P || P.id !== D.id) pick(D.idx); else try { $('stage').scrollIntoView({block:'start', behavior:'smooth'}); } catch(e){} }
    else { S.i = D.idx; goTo('puz'); }
  }
  function practise(){
    const b = D.back;
    S.i = b != null && PUZ[b] && PUZ[b].id !== D.id ? b : S.i;
    goTo('puz');
    if (P && P.id === D.id) $('next').click();
  }
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };
  function celebrate(){
    $('xp-streak').classList.remove('pop'); void $('xp-streak').offsetWidth;
    if (still()) return;
    $('xp-streak').classList.add('pop');
    const host = $('daily-banner'); if (!host || host.closest('[hidden]')) return;
    const fl = host.querySelector('.dl-fl'); if (fl) fl.classList.add('pop');
    const box = document.createElement('div'); box.className = 'dl-burst'; box.setAttribute('aria-hidden', 'true');
    const cols = ['var(--green)', 'var(--orange)', 'var(--blue)', 'var(--gold)', 'var(--purple)', 'var(--red)'];
    box.innerHTML = Array.from({length:18}, (_, k) => {
      const a = (k / 18) * Math.PI * 2 + Math.random() * .3, r = 34 + Math.random() * 46;
      return `<i style="--x:${(Math.cos(a) * r * 1.8).toFixed(1)}px;--y:${(Math.sin(a) * r * .55).toFixed(1)}px;--r:${Math.round(Math.random() * 360)}deg;--c:${cols[k % cols.length]};--d:${(Math.random() * .12).toFixed(2)}s"></i>`;
    }).join('');
    host.appendChild(box);
    setTimeout(() => box.remove(), 1400);
  }

  /* ---- DOM ---- */
  const css = `
#daily{display:flex;flex-direction:column}
#home .hsec.side>#daily{margin-bottom:22px}
@media (min-width:901px) and (max-height:700px){#home .hsec.side{position:static}}
.dl-h{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:0 12px}
.dl-h h3{margin:0 0 10px;font-size:1.7rem;line-height:1.1}
.dl-date{font-size:15px;color:var(--muted);margin-bottom:10px}
.dl-card{position:relative;background:var(--surface);border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;padding:16px;display:flex;flex-direction:column;gap:12px;min-width:0}
.dl-card.done{border-color:color-mix(in srgb,var(--green) 55%,var(--line));background:linear-gradient(170deg,var(--green-soft),var(--surface) 46%)}
.dl-top{display:grid;grid-template-columns:clamp(96px,32%,136px) minmax(0,1fr);gap:14px;align-items:start}
.dl-board{aspect-ratio:1;border-radius:10px;overflow:hidden;box-shadow:0 0 0 2px var(--line),0 4px 0 2px var(--line)}
.dl-board>svg{display:block;width:100%;height:100%}
.dl-info{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0}
.dl-side{display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:20px;line-height:1.15;color:var(--ink2)}
.dl-who{font-size:17px;line-height:1.3}
.dl-ev{font-size:15px;color:var(--muted);line-height:1.3}
.dl-theme{margin:4px 0 0;max-width:100%;white-space:normal}
.dl-row{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 12px}
.dl-streak{display:inline-flex;align-items:center;gap:6px;font-size:16px;line-height:1.25;min-width:0}
.dl-streak b{color:var(--orange-tx);font-size:20px;font-weight:600;font-variant-numeric:tabular-nums}
.dl-flame{width:24px;height:24px;flex:none;display:block}
.dl-flame .o{fill:var(--orange)} .dl-flame .i{fill:var(--gold)}
.dl-flame.off .o{fill:var(--faint)} .dl-flame.off .i{fill:var(--surface3)}
.dl-week{display:flex;gap:6px;list-style:none;margin:0;padding:0}
.dl-week li{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;font-weight:500;line-height:1;color:var(--muted)}
.dl-week .d{width:18px;height:18px;border-radius:50%;border:1px solid var(--line);background:var(--surface2)}
.dl-week .ok .d{background:var(--orange);border-color:var(--orange-lip);box-shadow:none}
.dl-week .todo .d{border-color:var(--orange);background:var(--surface);box-shadow:0 0 0 3px var(--orange-soft)}
.dl-week .today{color:var(--ink);font-weight:600}
.dl-msg{margin:0;font-size:16px;color:var(--muted);font-variant-numeric:tabular-nums}
.dl-msg b{color:var(--green-tx)}
[data-dl-left]{white-space:nowrap}
.dl-solve{width:100%;min-height:48px}
.dl-more{align-self:flex-start;min-height:40px;padding:4px 2px;border:0;background:none;color:var(--blue-tx);font-size:16px;font-weight:500;cursor:pointer;border-radius:8px}
.dl-more:hover{text-decoration:underline}
.dl-banner{position:relative;display:flex;align-items:center;gap:12px;padding:10px 18px;min-height:66px;border-bottom:1px solid var(--line);overflow:hidden}
.dl-banner.on{background:var(--orange-soft);box-shadow:inset 4px 0 0 var(--orange)}
.dl-fl{display:inline-flex;align-items:center;gap:2px;flex:none;font-weight:600;font-size:22px;color:var(--orange-tx);font-variant-numeric:tabular-nums}
.dl-fl .dl-flame{width:30px;height:30px}
.dl-bt{display:flex;flex-direction:column;flex:1;min-width:0;line-height:1.25}
.dl-bt strong{font-size:19px;font-weight:600}
.dl-banner.on .dl-bt strong{color:var(--orange-tx)}
.dl-bt>span{font-size:15px;color:var(--muted);font-variant-numeric:tabular-nums}
.dl-bt .ok{color:var(--green-tx)}
.dl-banner .btn{flex:none;min-height:44px}
.dl-chip{display:inline-flex;align-items:center;gap:4px;align-self:center;min-height:40px;padding:0 10px 0 6px;border-radius:8px;border:1px solid transparent;background:none;color:var(--orange-tx);font-size:18px;font-weight:600;line-height:1;cursor:pointer;font-variant-numeric:tabular-nums;flex:none}
.dl-chip:hover{background:var(--surface2)}
.dl-chip .dl-flame{width:28px;height:28px}
.tile.dl-tile{position:relative;border-color:var(--orange)}
.tile.dl-tile::after{content:'Daily';position:absolute;top:-11px;right:10px;padding:0 8px;border-radius:5px;background:var(--orange);color:var(--gold-ink);font-size:12px;font-weight:600;line-height:20px;letter-spacing:0;text-transform:none}
.dl-burst{position:absolute;left:34px;top:50%;width:0;height:0;pointer-events:none}
.dl-burst i{position:absolute;left:-3px;top:-4px;width:6px;height:9px;border-radius:2px;background:var(--c);opacity:0;animation:dl-fly .95s cubic-bezier(.2,.7,.3,1) var(--d) forwards}
@keyframes dl-fly{0%{opacity:1;transform:translate(0,0) rotate(0) scale(.6)}70%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1)}}
.dl-fl.pop .dl-flame,.dl-chip.pop .dl-flame{animation:dl-pop .7s ease-out}
@keyframes dl-pop{0%{transform:scale(1)}35%{transform:scale(1.45) rotate(-8deg)}65%{transform:scale(.92)}100%{transform:scale(1)}}
@media (max-width:900px){.dl-chip{min-height:44px}.dl-banner .btn{min-height:44px}}
@media (max-width:360px){.dl-card{padding:14px 12px}.dl-top{grid-template-columns:84px minmax(0,1fr);gap:10px}.dl-week{gap:4px}.dl-side{font-size:18px;gap:6px}.dl-who{font-size:16px}}
@media (prefers-reduced-motion:reduce){.dl-burst{display:none}.dl-fl.pop .dl-flame,.dl-chip.pop .dl-flame{animation:none}}`;
  if (!$('ft-daily-css')) document.head.insertAdjacentHTML('beforeend', `<style id="ft-daily-css">${css}</style>`);

  const card = document.createElement('div'); card.id = 'daily';
  const side = document.querySelector('#home .hsec.side'), hero = document.querySelector('#home .hero');
  const mq = (() => { try { return matchMedia('(max-width:900px)'); } catch(e){ return null; } })();
  const place = () => { if (mq && mq.matches && hero) { if (card.previousElementSibling !== hero) hero.after(card); } else if (side && side.firstElementChild !== card) side.prepend(card); };
  place();
  if (mq) try { mq.addEventListener('change', place); } catch(e){ mq.addListener && mq.addListener(place); }

  const banner = document.createElement('div'); banner.id = 'daily-banner'; banner.className = 'dl-banner'; banner.setAttribute('role', 'region'); banner.setAttribute('aria-label', 'Daily puzzle');
  const pp = $('puz-panel'); if (pp) pp.prepend(banner);

  const chip = document.createElement('button'); chip.type = 'button'; chip.id = 'xp-streak'; chip.className = 'dl-chip'; chip.hidden = true;
  const lvl = $('xp-lvl'); if (lvl) lvl.after(chip);

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-dl], #xp-streak'); if (!b) return;
    if (b.dataset.dl === 'more') practise(); else openDaily();
  });
  /* Show solution on an unsolved daily asks once, since it ends the day without counting. */
  document.addEventListener('click', e => {
    if (!e.target.closest('#show') || e.target.closest('#show').disabled) return;
    if (!isOn() || D.days[D.date] || (phase !== 'solve' && phase !== 'wait') || D.armed) return;
    D.armed = true; e.stopPropagation(); e.preventDefault();
    const s = streak();
    setStatus(`Showing the solution means today's daily won't count${s ? `, and your ${s}-day streak ends` : ''}. Press Show solution again to see it.`, 'alt');
  }, true);
  if ($('tiles')) try { new MutationObserver(markTiles).observe($('tiles'), {childList:true}); } catch(e){}

  LX.on('puzzle:load', () => { D.armed = false; if (today() !== D.date) refresh(); else renderBanner(); });
  LX.on('puzzle:done', d => {
    if (today() !== D.date) refresh();
    const date = D.date;
    if (d.id !== D.id || D.days[date]) { renderBanner(); return; }
    D.days[date] = d.grade;
    if (!solved(d.grade)) { persist(); render(); return; }
    const s = streak(date); D.best = Math.max(D.best, s); persist();
    addXP(DL_XP, 'daily puzzle');
    render();
    LX.emit('daily:solved', {date, streak:s, best:D.best, grade:d.grade});
    celebrate();
    setTimeout(() => toast(`Daily puzzle solved! Streak: ${days(s)}. Best: ${D.best}.`, true), 350);
  });
  LX.on('mode', ({mode:m}) => { if (today() !== D.date) refresh(); else if (m === 'home') { place(); renderCard(); } else if (m === 'puz') renderBanner(); });
  LX.boot(() => { load(); refresh(); });

  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  addEventListener('focus', tick);

  window.DAILY = {idFor, today, open:openDaily, refresh, streak:() => streak(), state:() => ({date:D.date, id:D.id, idx:D.idx, days:Object.assign({}, D.days), best:D.best, streak:streak()})};
})();
