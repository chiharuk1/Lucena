/* ================= Pick your coach =================
   A new visitor is asked once, when the site has opened, and anyone can change their mind from Home, Play or Settings.
   Click a coach and they introduce themselves out loud, each in a voice of their own, with the words lighting up below.
   The choice is kept in this browser (ch.coach, ch.coacht) and, with an account, in data/users/<id>/prefs (ACCT.coach).

   The voices are recordings (ft/voice.js). Where one cannot be loaded, the device's own (speechSynthesis) step in: each coach has
   a list of voices that suit them, and no two coaches share one while the device has enough. Where there are none either, or one
   does not start, the coach talks in short synthesized syllables instead. Volume follows Settings > Sound, and with sound off only the words show.
   Loads after ft/coaches.js, ft/sound.js, ft/extra.js and ft/accounts.js. window.COACHPICK is for the tests. */
(() => {
'use strict';
if (!window.COACHES || !window.LX) return;
const L = COACHES.list, by = id => L.find(c => c.id === id);
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
const picked = () => !!by(get('ch.coach')), when = () => { const t = +get('ch.coacht'); return t > 0 ? t : 0; };

/* ---------- voices ---------- */
/* names: the voices that suit them best, first to last (macOS and iOS, then Windows and Edge, then Chrome's own). lang: the
   accent to look for when none of those is there. syl: the shape of the synthesized voice {pitch in Hz, wave, syllables a second} */
const VO = {
  cat:    {names:['Ava', 'Samantha', 'Jenny', 'Aria', 'Zira', 'Google US English'], lang:['en-US'], pitch:.95, rate:1.02, syl:{hz:215, wave:'triangle', sps:6.2, swing:.16}},
  raccoon:{names:['Karen', 'Ana', 'Natasha', 'Catherine', 'Google UK English Female', 'Zira'], lang:['en-AU', 'en-CA', 'en-GB'], pitch:1.45, rate:1.12, syl:{hz:400, wave:'square', sps:7.6, swing:.3}},
  monkey: {names:['Rishi', 'Tom', 'Guy', 'Prabhat', 'Ravi', 'Mark'], lang:['en-IN', 'en-ZA', 'en-US'], pitch:1, rate:.86, syl:{hz:150, wave:'sine', sps:4.4, swing:.08}},
  penguin:{names:['Moira', 'Libby', 'Emily', 'Sonia', 'Hazel', 'Tessa', 'Zira'], lang:['en-IE', 'en-NZ', 'en-ZA', 'en-GB'], pitch:1.2, rate:.9, syl:{hz:285, wave:'triangle', sps:4.8, swing:.1}},
  crow:   {names:['Daniel', 'Ryan', 'George', 'David', 'Google UK English Male'], lang:['en-GB', 'en-US'], pitch:.7, rate:1, syl:{hz:98, wave:'sawtooth', sps:5.6, swing:.07}}
};
/* macOS lists joke voices and very robotic ones next to the real ones: the first are never used, the second only when nothing else is left */
const JOKE = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Organ|Pipe Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/i;
const ROBOT = /^(Eddy|Flo|Fred|Grandma|Grandpa|Junior|Kathy|Ralph|Reed|Rocko|Sandy|Shelley)\b/i;
const syn = window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function' ? window.speechSynthesis : null;
const langOf = v => String(v.lang || '').replace('_', '-');
const grade = v => (/premium|natural|enhanced/i.test(v.name) ? 0 : /compact|eSpeak/i.test(v.name + v.voiceURI) ? 2 : 1) + (ROBOT.test(v.name) ? 4 : 0);
let cast = null, castN = -1;
function voices(){
  let all = []; try { all = syn ? [...syn.getVoices()] : []; } catch(e){}
  const en = all.filter(v => v && /^en\b/i.test(langOf(v)) && !JOKE.test(v.name));
  if (cast && castN === en.length) return cast;
  castN = en.length; cast = {};
  if (!en.length) return cast;
  const pool = en.map((v, i) => ({v, i})).sort((a, b) => grade(a.v) - grade(b.v) || a.i - b.i).map(x => x.v), used = new Set();
  const take = (id, v) => { if (v) { cast[id] = v; used.add(v); } };
  const free = f => pool.find(v => !used.has(v) && f(v));
  /* first choices first: everyone's best name, then everyone's second, and so on; then by accent; then whatever nobody has */
  const named = n => x => new RegExp('(^|\\s)' + n + '\\b', 'i').test(x.name), rounds = (key, test) => { for (let k = 0; k < 8; k++) L.forEach(c => { const w = VO[c.id][key][k]; if (w && !cast[c.id]) take(c.id, free(test(w))); }); };
  rounds('names', named);
  rounds('lang', l => x => langOf(x).toLowerCase() === l.toLowerCase() && !ROBOT.test(x.name));
  L.forEach(c => { if (!cast[c.id]) take(c.id, free(v => !ROBOT.test(v.name))); });
  /* fewer than five voices: share one that suits them, told apart by pitch and pace */
  L.forEach((c, i) => { if (!cast[c.id]) take(c.id, VO[c.id].names.map(n => pool.find(named(n))).find(Boolean) || free(() => true) || pool[i % pool.length]); });
  return cast;
}
if (syn) { voices(); try { syn.addEventListener('voiceschanged', voices); } catch(e){} }   // most browsers fill the list a moment later

/* ---------- speaking ---------- */
let job = null;   // {id, words, stop(), done}
const soundOn = () => !window.SND || (SND.pack() !== 'off' && SND.vol() > 0);
/* when each word is due, in seconds, for a voice that reads cps letters a second: a comma is a short breath, a full stop a longer one */
function plan(text, cps){
  const W = []; let t = 0;
  text.replace(/\S+/g, (w, at) => { W.push({w, at, t}); t += (w.length + 1) / cps + (/[.!?]$/.test(w) ? .32 : /,$/.test(w) ? .14 : 0); W[W.length - 1].end = t; return w; });
  return {W, len:t};
}
/* on: {word(i), mouth(bool), end()}. Every way of speaking ends in exactly one end(), unless it is stopped */
function speak(id, text, on = {}){
  stop();
  const o = VO[id] || VO.cat, J = job = {id, how:'', over:false, tm:[], utter:null, bus:null};
  const live = () => job === J && !J.over;
  const later = (f, ms) => { const h = setTimeout(() => { if (live()) f(); }, ms); J.tm.push(h); return h; };
  const clear = () => { J.tm.forEach(clearTimeout); J.tm = []; };
  const end = () => { if (!live()) return; J.over = true; clear(); if (job === J) job = null; on.mouth && on.mouth(false); on.end && on.end(); };
  J.stop = () => { J.over = true; clear(); if (J.bus) try { J.bus.gain.cancelScheduledValues(0); J.bus.gain.value = 0; J.bus.disconnect(); } catch(e){} if (J.utter) try { syn.cancel(); } catch(e){} on.mouth && on.mouth(false); };
  /* the words and the mouth by the clock, from a given word on */
  const timed = (cps, from = 0) => { const p = plan(text, cps), t0 = p.W[from] ? p.W[from].t : 0;
    p.W.forEach((w, i) => { if (i < from) return; later(() => { on.word && on.word(i); chew(w.w); }, (w.t - t0) * 1000); }); return p.len - t0; };
  const chew = w => { if (!on.mouth) return; const n = Math.max(1, Math.round(w.replace(/[^a-z0-9]/gi, '').length / 3)); for (let k = 0; k < n; k++) { later(() => on.mouth(true), k * 170); later(() => on.mouth(false), k * 170 + 95); } };

  if (!soundOn()) { J.how = 'words'; later(end, timed(15 * o.rate) * 1000 + 150); return J; }

  const syllables = () => {
    J.how = 'syllables';
    const cps = o.syl.sps * 2.6, len = timed(cps);
    const a = window.SND && SND.ctx ? SND.ctx() : null;
    if (a) try { J.bus = a.c.createGain(); J.bus.gain.value = 1; J.bus.connect(a.out); babble(a.c, J.bus, plan(text, cps).W, o.syl); } catch(e){}
    later(end, len * 1000 + 150);
  };
  const own = () => {
  const v = voices()[id];
  if (!syn || !v) { syllables(); return J; }

  J.how = 'voice'; J.voice = v.name;
  const u = J.utter = new SpeechSynthesisUtterance(text);   // kept on J: Chrome drops the events of an utterance nobody holds
  u.voice = v; u.lang = langOf(v); u.pitch = o.pitch; u.rate = o.rate;
  u.volume = window.SND && SND.vol ? Math.min(1, .25 + SND.vol()) : 1;
  const words = plan(text, 15 * o.rate).W; let started = false, exact = false;
  const quit = () => { J.utter = null; try { syn.cancel(); } catch(e){} };
  u.onstart = () => { if (!live() || started) return; started = true; clear(); timed(15 * o.rate); later(() => { quit(); end(); }, (plan(text, 15 * o.rate).len * 2 + 6) * 1000); };
  /* some voices say which word they are on: then the clock is only used until the first of those */
  u.onboundary = e => { if (!live() || !started || (e.name && e.name !== 'word')) return;
    if (!exact) { exact = true; clear(); later(() => { quit(); end(); }, 45000); }
    let i = 0; while (i + 1 < words.length && words[i + 1].at <= e.charIndex) i++;
    on.word && on.word(i); chew(words[i].w); };
  u.onend = () => { if (live() && J.how === 'voice') { J.utter = null; end(); } };
  u.onerror = () => { if (live() && J.how === 'voice') { J.utter = null; if (started) end(); else { clear(); syllables(); } } };
  const say = () => { if (!live()) return; try { syn.resume(); syn.speak(u); } catch(e){ J.utter = null; clear(); return syllables(); }
    later(() => { if (!started) { quit(); clear(); syllables(); } }, 2600); };
  /* a voice that was just cut off needs a moment before the next one, but the first has to start inside the click (Safari) */
  let busy = false; try { busy = syn.speaking || syn.pending || performance.now() - cutAt < 80; } catch(e){}
  if (busy) { try { syn.cancel(); } catch(e){} later(say, 90); } else say();
  return J;
  };
  if (!window.VOICE) return own();
  /* the recorded voice (ft/voice.js); the device's own only where that cannot be loaded */
  J.how = 'recorded'; const W = plan(text, 15).W; let going = false;
  VOICE.say(id, text, {start:() => { going = true; }, word:i => { if (!live()) return; on.word && on.word(i); if (W[i]) chew(W[i].w); }})
    .then(ok => { if (!live()) return; if (ok || going) end(); else { clear(); own(); } });
  const cut = J.stop; J.stop = () => { cut(); VOICE.stop(); };
  return J;
}
let cutAt = -1e9;
function stop(){ const J = job; job = null; if (J) { if (J.utter) cutAt = performance.now(); J.stop(); } }
/* short vowel-like notes, one for every three letters, that rise and fall over a sentence and fall at its end */
function babble(c, out, W, s){
  const F = [[700, 1150], [480, 1850], [340, 2150], [520, 950], [360, 800]], t0 = c.currentTime + .03;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.connect(out);
  let k = 0;
  W.forEach(w => {
    const raw = w.w.replace(/[^a-z0-9]/gi, '').toLowerCase(), n = Math.max(1, Math.round(raw.length / 3)), last = /[.!?]$/.test(w.w), d = 1 / s.sps;
    for (let i = 0; i < n; i++, k++) {
      const t = t0 + w.t + i * d * .92, f = F[(raw.charCodeAt(i * 3 % raw.length || 0) || 97) % F.length], lift = Math.sin(k * 1.7) * s.swing + (last && i === n - 1 ? -s.swing : 0), hz = s.hz * (1 + lift);
      const o = c.createOscillator(), g = c.createGain(); o.type = s.wave; o.frequency.setValueAtTime(hz * 1.04, t); o.frequency.linearRampToValueAtTime(hz * (last ? .88 : .97), t + d * .8);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(s.wave === 'square' || s.wave === 'sawtooth' ? .16 : .3, t + .018); g.gain.setTargetAtTime(0, t + d * .5, d * .14);
      f.forEach((hzf, j) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = hzf; b.Q.value = 4; const bg = c.createGain(); bg.gain.value = j ? .8 : 1.4; o.connect(b); b.connect(bg); bg.connect(g); });
      const dry = c.createGain(); dry.gain.value = .35; o.connect(dry); dry.connect(g); g.connect(lp); o.start(t); o.stop(t + d * 1.6);
    }
  });
}
addEventListener('pagehide', stop); document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });

/* ---------- the dialog ---------- */
const dlg = document.createElement('dialog'); dlg.className = 'cdlg'; dlg.id = 'coach-dlg'; dlg.setAttribute('aria-labelledby', 'cdlg-h');
document.body.appendChild(dlg);
let join = false, sel = null, from = null;
const pic = (c, m, cls) => `<img class="${cls}" src="coach/${c.id}-${m}-f.webp" alt="" width="288" height="288" decoding="async" draggable="false">`;
function open(first){
  if (dlg.open) return;
  join = !!first; sel = !join || picked() ? COACHES.cur.id : null; if (join && !picked()) sel = null; from = document.activeElement;
  dlg.innerHTML = `<div class="cdlg-h"><h2 id="cdlg-h" tabindex="-1" autofocus>Pick your coach</h2>${join ? '' : '<button class="btn icon" type="button" data-cx="close" aria-label="Close">✕</button>'}</div>
    <div class="cdlg-g" role="group" aria-label="Coaches">${L.map(c => `<button type="button" class="cc" data-co="${c.id}" aria-pressed="false"><i>${pic(c, 'calm', 'cc-a')}${pic(c, 'wow', 'cc-m')}</i><b>${esc(c.name)}</b></button>`).join('')}</div>
    <p class="cdlg-q" id="cdlg-q"></p>
    <div class="cdlg-f" id="cdlg-f"></div>`;
  ask(); mark(); foot();
  try { dlg.showModal(); } catch(e){ dlg.setAttribute('open', ''); }
  dlg.scrollTop = 0;
}
const q = () => dlg.querySelector('#cdlg-q');
const ask = () => { const e = q(); if (e) { e.className = 'cdlg-q ask'; e.removeAttribute('aria-live'); e.textContent = matchMedia('(hover:none)').matches ? 'Tap a coach to hear from them.' : 'Click a coach to hear from them.'; } };
const mark = () => { dlg.classList.toggle('has', !!sel); dlg.querySelectorAll('.cc').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.co === sel))); };
function foot(){
  const c = by(sel), same = !join && c && c.id === COACHES.cur.id, f = dlg.querySelector('#cdlg-f'), had = f.contains(document.activeElement) ? document.activeElement.dataset.cx : '';
  f.innerHTML = `<button class="btn primary" type="button" data-cx="ok"${c ? '' : ' disabled'}>${!c ? 'Choose a coach' : same ? `Keep ${esc(c.name)}` : `Choose ${esc(c.name)}`}</button>`
    + (join ? `<button class="linkbtn" type="button" data-cx="later">Decide later</button>${window.ACCT && !ACCT.state().on ? '<button class="linkbtn cdlg-in" type="button" data-cx="login">Already have an account? Log in</button>' : ''}` : '')
    + (soundOn() ? '' : '<button class="linkbtn" type="button" data-cx="sound">Turn sound on</button>');
  if (had) { const b = f.querySelector(`[data-cx="${had}"]`); if (b) b.focus(); }
}
function hush(){
  if (!job) return; stop();
  dlg.querySelectorAll('.cc.talk,.cc.open').forEach(b => b.classList.remove('talk', 'open')); const e = q(); if (e) e.classList.add('all');
}
function introduce(id){
  const c = by(id); if (!c) return;
  hush(); sel = id; mark(); foot();
  const b = dlg.querySelector(`.cc[data-co="${id}"]`), e = q();
  /* a screen reader reads the words itself only when the coach is not already saying them */
  if (soundOn()) e.removeAttribute('aria-live'); else e.setAttribute('aria-live', 'polite');
  e.className = 'cdlg-q'; e.innerHTML = c.say.split(/\s+/).map(w => `<span>${esc(w)}</span>`).join(' ');
  const S = e.children, still = motionOff();
  if (still) e.classList.add('all');
  b.classList.toggle('talk', !still);
  speak(id, c.say, {
    word:i => { for (let k = 0; k < S.length; k++) S[k].classList.toggle('on', k <= i); },
    mouth:o => b.classList.toggle('open', o && !still),
    end:() => { b.classList.remove('talk', 'open'); e.classList.add('all'); }
  });
}
function shut(){ hush(); stop(); if (dlg.open) dlg.close(); }
function done(){ set('ch.join', 'done'); }
dlg.addEventListener('click', e => {
  if (e.target === dlg) { if (!join) shut(); return; }   // the backdrop; a new visitor has two clear buttons instead
  const co = e.target.closest('[data-co]'); if (co) return introduce(co.dataset.co);
  const x = e.target.closest('[data-cx]'); if (!x) return;
  const a = x.dataset.cx;
  if (a === 'close') shut();
  else if (a === 'ok' && sel) { const t = Date.now(), id = sel, c = by(id), news = join || id !== COACHES.cur.id; COACHES.pick(id, t); if (window.ACCT && ACCT.coach) ACCT.coach.set(id, t); done(); shut(); if (news) toast(`${c.name} is your coach now.`); }
  else if (a === 'later') { done(); shut(); }
  else if (a === 'login') { done(); shut(); if (window.ACCT) ACCT.open('login'); }
  else if (a === 'sound') { if (SND.pack() === 'off') SND.setPack('classic'); if (!SND.vol()) SND.setVol(60); foot(); if (sel) introduce(sel); }
});
dlg.addEventListener('cancel', () => { if (join) done(); });
dlg.addEventListener('close', () => { hush(); stop(); if (join) done(); if (from && from.isConnected && from !== document.body) try { from.focus({preventScroll:true}); } catch(e){} from = null; });
document.addEventListener('click', e => { if (e.target.closest('[data-coachpick], .coach .co-img')) open(false); });

/* ---------- a new visitor ---------- */
/* never over the loading effect: the question comes when it has ended and the opening word has risen */
const early = () => document.getElementById('ld') || window.LD_END && performance.now() - LD_END < 1500;
const canAsk = () => typeof mode === 'string' && mode !== 'online' && mode !== 'acct' && !document.querySelector('dialog[open]') && !document.hidden;
function offer(){ if (early()) return void setTimeout(offer, 120); if (get('ch.join') === 'new' && !picked() && canAsk()) open(true); }
LX.boot(() => {
  if (get('ch.join') !== 'new') return;
  if (picked()) return done();
  const acct = window.ACCT ? Promise.race([ACCT.ready().catch(() => {}), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
  acct.then(() => setTimeout(offer, 350));
  LX.on('mode', d => { if (d.mode === 'home') setTimeout(offer, 350); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(offer, 350); });
});
/* somebody who was here before coaches were asked about gets the question with their new account */
LX.on('acct:new', () => { if (!picked()) setTimeout(() => { if (!picked() && !document.querySelector('dialog[open]')) open(true); }, 500); });
/* after a log-in: the newer choice wins, and an account without one is given this browser's */
LX.on('acct:coach', a => {
  const t = a && +a.t > 0 ? +a.t : 0, c = a && by(a.id);
  if (c && (!picked() || t > when())) { COACHES.pick(c.id, t); if (get('ch.join') === 'new') done(); if (dlg.open && join && !sel) shut(); }
  else if (picked() && (!c || when() > t) && window.ACCT && ACCT.coach) { const m = when() || Date.now(); set('ch.coacht', m); ACCT.coach.set(get('ch.coach'), m); }
});
window.COACHPICK = {open, speak, stop, voices, VO, plan, get sel(){ return sel; }, get job(){ return job; }};
})();
