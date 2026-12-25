/* ================= The coaches' voices =================
   Every line a coach or a bot can say was recorded once with an open voice model (see the Info page), one voice each, and is
   kept in voice/<coach>/p-<pack>.mp3 with its times and place in voice/<coach>.json (tools/import-voices.py):
     {"<group>": [{t:text, a:start, b:end, w:[start of each word]}], "moves": {"to:knight":[a, b], "f3":[a, b], ...}}
   When a coach's speech bubble changes ('coach:say'), the recorded lines in it are spoken, and "The best move was Nf3." is put
   together from the move pieces. Words that were never recorded stay on screen only. Nothing plays with sound off or with
   Coach voice off (ch.cvoice). Loads after ft/sound.js and ft/rook.js, before ft/coachpick.js. */
(() => {
'use strict';
if (!window.LX || !window.COACHES) return;
const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch(e){ return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
let on = get('ch.cvoice', true) !== false;
const sound = () => !!window.SND && SND.pack() !== 'off' && SND.vol() > 0;

/* ---------- recordings ---------- */
const IX = {}, BUF = new Map();
const REV = '?v=6cae53ef';   // filled in by tools/build-pages.py, so a browser never pairs an old recording with new times
const index = id => IX[id] || (IX[id] = fetch(`voice/${id}.json${REV}`).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => {
  const L = []; for (const g in j) if (Array.isArray(j[g])) j[g].forEach(x => L.push({g, t:x.t, a:x.a, b:x.b, w:x.w || []}));
  L.sort((p, q) => q.t.length - p.t.length); return {L, M:j.moves || {}, P:j.pack || {}};
}).catch(() => { delete IX[id]; return null; }));
/* the groups lie end to end in a few files (tools/import-voices.py); a file is fetched once and each group cut out of it */
const FILES = new Map();
function file(k){
  let p = FILES.get(k); if (p) return p;
  p = fetch(`voice/${k}.mp3${REV}`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }); p.catch(() => FILES.delete(k));
  FILES.set(k, p); if (FILES.size > 5) FILES.delete(FILES.keys().next().value);
  return p;
}
function sheet(c, id, g){
  const k = id + '/' + g; let p = BUF.get(k);
  if (p) { BUF.delete(k); BUF.set(k, p); return p; }
  p = index(id).then(ix => { const at = ix.P[g]; return file(`${id}/p-${at[0]}`).then(b => b.slice(at[1], at[1] + at[2])); }).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).catch(() => { BUF.delete(k); return null; });
  BUF.set(k, p); if (BUF.size > 14) BUF.delete(BUF.keys().next().value);
  return p;
}

/* ---------- what in a text can be said ---------- */
const PN = {N:'knight', B:'bishop', R:'rook', Q:'queen', K:'king'};
function moveParts(san){
  if (/^O-O-O/.test(san)) return ['castle:q'];
  if (/^O-O/.test(san)) return ['castle:k'];
  const m = san.match(/^([NBRQK]?)[a-h]?[1-8]?(x?)([a-h][1-8])(=[QRBN])?/); if (!m) return [];
  return [(m[2] ? 'takes:' : 'to:') + (PN[m[1]] || 'pawn'), m[3]].concat(m[4] === '=Q' ? ['promo'] : []);
}
function parts(ix, text){
  const hit = []; let rest = text;
  for (const l of ix.L) { let i; while ((i = rest.indexOf(l.t)) >= 0) { hit.push({at:i, g:l.g, a:l.a, b:l.b, w:l.w, t:l.t}); rest = rest.slice(0, i) + '\u0000'.repeat(l.t.length) + rest.slice(i + l.t.length); } }
  const m = /The best move was (\S+?)\.(?=\s|$)/.exec(rest);
  if (m) { const p = moveParts(m[1]); if (p.length && p.every(k => ix.M[k])) p.forEach((k, j) => hit.push({at:m.index + j / 10, g:'moves', a:ix.M[k][0], b:ix.M[k][1], w:[], join:j > 0})); }
  return hit.sort((p, q) => p.at - q.at);
}

/* ---------- playing ---------- */
let job = null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function stop(){ const J = job; job = null; if (!J) return; J.over = true; J.src.forEach(s => { try { s.stop(); } catch(e){} }); if (J.bus) try { J.bus.gain.value = 0; J.bus.disconnect(); } catch(e){} J.end(false); }
/* says what is recorded of a text; resolves true once it has been said to the end, false if none of it could be, or it was cut off.
   cb: {start(), word(i)} with i counted over the words of the whole text */
function say(id, text, cb = {}){
  stop();
  return new Promise(done => {
    const J = job = {id, over:false, src:[], tm:[], end:ok => { J.tm.forEach(clearTimeout); if (job === J) job = null; done(ok); }};
    const no = () => { if (!J.over) { J.over = true; J.end(false); } };
    (async () => {
      const a = sound() ? SND.ctx() : null; if (!a) return no();
      const ix = await index(id); if (J.over) return; if (!ix) return no();
      const P = parts(ix, text); if (!P.length) return no();
      const S = await Promise.all(P.map(p => sheet(a.c, id, p.g))); if (J.over) return;
      while ((window.ROOOK && ROOOK.busy && ROOOK.busy()) || (window.ANIME && ANIME.busy())) { await sleep(120); if (J.over) return; }        // the 3D moment has the stage
      for (let k = 0; a.c.state !== 'running' && k < 6; k++) { await sleep(50); if (J.over) return; }
      if (a.c.state !== 'running' || !sound() || S.some(b => !b)) return no();
      J.bus = a.c.createGain(); J.bus.gain.value = 1.5; J.bus.connect(a.out);
      let t = a.c.currentTime + .04; const t0 = a.c.currentTime;
      P.forEach((p, i) => { if (i) t += p.join ? 0 : .22; const s = a.c.createBufferSource(); s.buffer = S[i]; s.connect(J.bus); s.start(t, p.a, p.b - p.a); J.src.push(s);
        if (cb.word) { const n0 = (text.slice(0, p.at).match(/\S+/g) || []).length; p.w.forEach((w, j) => J.tm.push(setTimeout(() => { if (!J.over) cb.word(n0 + j); }, (t - t0 + w) * 1000))); }
        t += p.b - p.a; });
      J.len = t - t0; J.said = P.map(p => p.t || p.g); if (cb.start) cb.start(J.len);
      J.tm.push(setTimeout(() => { if (!J.over) { J.over = true; J.end(true); } }, J.len * 1000 + 60));
    })().catch(no);
  });
}

/* ---------- speech bubbles ---------- */
const ICON = {on:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>', off:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.8l4.4 4.4M20.4 9.8L16 14.2"/>'};
const live = () => on && sound();
const btn = () => `<button type="button" class="co-snd" data-cvoice aria-pressed="${live()}" aria-label="Coach voice" title="${live() ? 'Coach voice is on' : 'Coach voice is off'}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[live() ? 'on' : 'off']}</svg></button>`;
const heard = new WeakMap();
const plain = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' ').trim(); };
function bubble(d){
  const w = d.el.querySelector('.who'); if (w && !w.querySelector('.co-snd')) w.insertAdjacentHTML('beforeend', btn());
  if (/class="prog"/.test(d.extra || '')) return;                                // still working: no small talk
  const t = plain(d.text); if (heard.get(d.el) === t) return; heard.set(d.el, t);
  if (!d.el.getClientRects().length || document.hidden) return;
  speak(d.el, COACHES.cur.id, t);
}
function speak(el, id, t){
  if (!live()) { stop(); return; }
  const face = () => el && el.querySelector('.co-img, .cb img');
  say(id, t, {start:() => { const f = face(); if (f) f.classList.add('co-talk'); }}).then(() => { const f = face(); if (f) f.classList.remove('co-talk'); });
}
LX.on('coach:say', bubble);
/* a coach as your opponent */
LX.on('chat:say', d => { if (d && d.id && COACHES.list.some(c => c.id === d.id)) speak(document.getElementById('play-chat'), d.id, d.text); });
/* one line of theirs somewhere else on a page (the answer sheet of a puzzle) */
LX.on('coach:line', d => speak(d.el, d.id, d.text));
LX.on('mode', stop); LX.on('coach', stop);
addEventListener('pagehide', stop); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
function setOn(v){
  on = !!v; put('ch.cvoice', on);
  if (on && window.SND) { if (SND.pack() === 'off') SND.setPack('classic'); if (!SND.vol()) SND.setVol(60); }
  if (!on) stop();
  document.querySelectorAll('.co-snd').forEach(b => { b.outerHTML = btn(); }); LX.emit('cvoice', {on:live()});
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cvoice]'); if (!b) return;
  const el = b.closest('.coach'), had = document.activeElement === b; setOn(!live());
  if (el && had) { const n = el.querySelector('.co-snd'); if (n) n.focus(); }
  if (live() && el) { const p = el.querySelector('.bubble p'); if (p) speak(el, COACHES.cur.id, p.textContent.replace(/\s+/g, ' ').trim()); }
});
document.head.appendChild(Object.assign(document.createElement('style'), {textContent:`
.coach .who{padding-right:30px}
.co-snd{position:absolute;top:-6px;right:-8px;width:36px;height:36px;padding:8px;border:0;border-radius:50%;background:none;color:var(--muted);cursor:pointer}
.co-snd svg{display:block;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.co-snd svg path:first-child{fill:currentColor}
.co-snd[aria-pressed="true"]{color:var(--ink)}
.co-snd:hover{background:var(--line)}
@media (pointer:coarse){.co-snd{width:44px;height:44px;top:-10px;right:-12px;padding:12px}}
.co-talk{animation:cotalk .34s ease-in-out infinite alternate;transform-origin:50% 90%}
@keyframes cotalk{from{transform:none}to{transform:translateY(-1.5%) scale(1.035,1.05)}}
@media (prefers-reduced-motion:reduce){.co-talk{animation:none}}`}));
window.VOICE = {say, stop, index, parts, moveParts, setOn, get on(){ return live(); }, get job(){ return job; }};
})();
