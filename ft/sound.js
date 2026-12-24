/* ================= sound packs =================
   Every sound is synthesized with Web Audio (no files). Packs: classic, soft, arcade, f1, off.
   SND.play(kind, {mine, helped, pack}) is the one entry point; LX events map onto it below.
   Settings live in ch.sound and are edited from a block injected into #set-panel. */
(() => {
  const KEY = 'ch.sound', DEF = {pack:'classic', vol:60, f1:true, vib:false};
  const PACKS = [['classic', 'Classic', 'Wooden thock'], ['soft', 'Soft', 'Muted felt'], ['arcade', 'Arcade', '8-bit blips'], ['f1', 'F1', 'Engine and pit lane'], ['off', 'Off', 'No sound']];
  const S = {...DEF};
  const load = () => {
    let v = {}; try { v = store.get(KEY, {}) || {}; } catch(e){}
    Object.assign(S, DEF);
    if (PACKS.some(p => p[0] === v.pack)) S.pack = v.pack;
    if (typeof v.vol === 'number' && isFinite(v.vol)) S.vol = Math.max(0, Math.min(100, Math.round(v.vol)));
    if (typeof v.f1 === 'boolean') S.f1 = v.f1;
    if (typeof v.vib === 'boolean') S.vib = v.vib;
  };
  const save = () => { try { store.set(KEY, S); } catch(e){} };
  load();

  /* ---- synth helpers: A = {c: context, out: node}; each returns the time its sound ends ---- */
  const AC = window.AudioContext || window.webkitAudioContext;
  const hz = m => 440 * 2 ** ((m - 69) / 12), max = Math.max;
  const NB = new WeakMap();
  function nbuf(c, crush){
    let m = NB.get(c); if (!m) NB.set(c, m = {});
    const k = crush ? 'c' : 'w'; if (m[k]) return m[k];
    const n = c.sampleRate, b = c.createBuffer(1, n, n), d = b.getChannelData(0);
    let h = 0;
    for (let i = 0; i < n; i++) { if (!crush || i % 6 === 0) h = Math.random() * 2 - 1; d[i] = crush ? Math.round(h * 4) / 4 : h; }
    return m[k] = b;
  }
  const span = o => (o.a ?? .003) + (o.h || 0) + (o.d ?? .08);
  function env(p, t, o, g){
    const a = o.a ?? .003, h = o.h || 0, e = t + span(o);
    p.setValueAtTime(0, t); p.linearRampToValueAtTime(g, t + a);
    if (h) p.setValueAtTime(g, t + a + h);
    p.exponentialRampToValueAtTime(1e-4, e); p.setValueAtTime(0, e + .002);
    return e;
  }
  function filt(c, n, type, f, q, t, f2, T){
    const b = c.createBiquadFilter(); b.type = type; b.Q.value = q ?? .7;
    b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, T);
    n.connect(b); return b;
  }
  // o: w wave, f/f2 pitch glide over s, st [[dt,f]] pitch steps, a/h/d attack-hold-decay, g gain, lp/lp2 low-pass sweep, bp band-pass
  function tone(A, t, o){
    const c = A.c, x = c.createOscillator(), e = c.createGain(), T = t + span(o);
    x.type = o.w || 'sine'; x.frequency.setValueAtTime(o.f, t);
    if (o.f2) x.frequency.exponentialRampToValueAtTime(o.f2, t + (o.s || span(o)));
    if (o.st) o.st.forEach(([dt, f]) => x.frequency.setValueAtTime(f, t + dt));
    let n = x;
    if (o.lp) n = filt(c, n, 'lowpass', o.lp, o.q, t, o.lp2, T);
    if (o.bp) n = filt(c, n, 'bandpass', o.bp, o.bq ?? 1, t);
    n.connect(e); e.connect(A.out);
    const end = env(e.gain, t, o, o.g ?? .2);
    x.start(t); x.stop(end + .02); return end;
  }
  function noise(A, t, o){
    const c = A.c, x = c.createBufferSource(), e = c.createGain(), T = t + span(o);
    x.buffer = nbuf(c, o.crush); x.loop = true;
    const n = filt(c, x, o.type || 'bandpass', o.f || 1000, o.q ?? 1, t, o.f2, T);
    n.connect(e); e.connect(A.out);
    const end = env(e.gain, t, o, o.g ?? .2);
    x.start(t, Math.random() * .5); x.stop(end + .02); return end;
  }
  const P = (o, k = 1) => (o && o.mine === false ? .93 : 1.04) * k;   // own moves a touch higher than the opponent's

  /* ---- jingles shared by classic, soft and arcade: [midi, start, length] ---- */
  const MEL = {
    start:[[67, 0, .4], [72, .13, .7]],
    win:[[72, 0, .4], [76, .1, .4], [79, .2, .45], [84, .3, 1]],
    loss:[[67, 0, .5], [63, .22, .5], [60, .44, .9]],
    draw:[[72, 0, .5], [67, .22, .8]],
    end:[[74, 0, .7]],
    solve:[[76, 0, .4], [83, .1, .75]],
    daily:[[79, 0, .35], [84, .08, .4], [88, .16, .85]],
    level:[[72, 0, .3], [76, .06, .3], [79, .12, .3], [84, .18, .3], [88, .24, .35], [91, .3, .85]],
    achieve:[[72, 0, .9], [76, 0, .9], [79, 0, .9], [84, .16, .8], [91, .32, .9]],
    low:[[81, 0, .25], [81, .16, .3]]
  };
  const HELPED = [[76, 0, .35], [79, .1, .5]];
  const mel = (v, k = 1, tr = 0) => Object.fromEntries(Object.keys(MEL).map(n => [n, (A, t, o) =>
    max(...(n === 'solve' && o && o.helped ? HELPED : MEL[n]).map(([m, dt, d]) => v(A, t + dt, hz(m + tr), d, (n === 'achieve' && dt === 0 ? .07 : .13) * k)))]));

  /* classic: wooden thock */
  const thock = (A, t, p = 1, g = 1) => max(
    noise(A, t, {f:2400 * p, q:1.5, d:.03, g:.3 * g}),
    tone(A, t, {f:900 * p, f2:820 * p, s:.05, d:.06, g:.12 * g}),
    tone(A, t, {f:380 * p, f2:260 * p, s:.05, d:.12, g:.26 * g}),
    tone(A, t, {f:140 * p, f2:100 * p, s:.08, d:.12, g:.12 * g}));
  const bell = (A, t, f, d = .5, g = .1) => max(tone(A, t, {f, d, g}), tone(A, t, {f:f * 2, d:d * .5, g:g * .3}), tone(A, t, {f:f * 3.01, d:d * .25, g:g * .1}));
  /* soft: felt thud and marimba */
  const thud = (A, t, p = 1, g = 1) => max(
    noise(A, t, {type:'lowpass', f:650 * p, q:.6, a:.004, d:.08, g:.34 * g}),
    tone(A, t, {f:180 * p, f2:125 * p, s:.07, a:.006, d:.14, g:.3 * g}));
  const mar = (A, t, f, d = .4, g = .1) => max(tone(A, t, {f, a:.006, d, g, lp:2000}), tone(A, t, {f:f * 4, a:.003, d:d * .12, g:g * .18}));
  /* arcade: square-wave blips */
  const chip = (A, t, f, d = .3, g = .1) => tone(A, t, {w:'square', f, a:.002, h:d * .35, d:d * .3, g:g * .5, lp:3600});
  const blip = (A, t, f, h = .03, g = .08) => tone(A, t, {w:'square', f, a:.002, h, d:.03, g, lp:3600});
  /* f1: engine revs, team radio, brass */
  const rev = (A, t, f0, f1, h, d, g = .1, lp = [500, 2200]) => max(
    tone(A, t, {w:'sawtooth', f:f0, f2:f1, s:h + d * .5, a:.008, h, d, g, lp:lp[0], lp2:lp[1], q:5}),
    tone(A, t, {w:'sawtooth', f:f0 * 1.013, f2:f1 * 1.013, s:h + d * .5, a:.008, h, d, g:g * .7, lp:lp[0], lp2:lp[1], q:5}),
    tone(A, t, {w:'square', f:f0 / 2, f2:f1 / 2, s:h + d * .5, a:.008, h, d, g:g * .45, lp:lp[0] * .7, lp2:lp[1] * .45}));
  const beep = (A, t, f = 1250, h = .04, g = .09) => tone(A, t, {w:'square', f, a:.003, h, d:.02, g, bp:1500, bq:1.1});
  const radio = (A, t, f = 1250, n = 1, gap = .09) => max(noise(A, t, {f:1800, q:.7, d:.03, g:.1}), ...Array.from({length:n}, (_, i) => beep(A, t + .025 + i * gap, f)));
  const brass = (A, t, f, d = .3, g = .09) => max(
    tone(A, t, {w:'sawtooth', f, a:.025, h:d * .55, d:d * .45, g, lp:700, lp2:2800, q:1.5}),
    tone(A, t, {w:'sawtooth', f:f * 1.006, a:.025, h:d * .55, d:d * .45, g:g * .7, lp:700, lp2:2800, q:1.5}));
  const gear = (A, t) => noise(A, t, {type:'highpass', f:3000, a:.001, d:.012, g:.18});

  const V = {
    classic:{
      move:(A, t, o) => thock(A, t, P(o)),
      capture:(A, t, o) => max(noise(A, t, {f:3400, q:1.4, d:.03, g:.32}), tone(A, t, {f:640 * P(o), f2:420 * P(o), s:.03, d:.07, g:.26}), thock(A, t + .05, P(o, .96), .9)),
      castle:(A, t, o) => max(thock(A, t, P(o, .9), .85), thock(A, t + .055, P(o, 1.1), .85)),
      promote:(A, t, o) => max(thock(A, t, P(o)), bell(A, t + .04, hz(84), .3, .07), bell(A, t + .1, hz(91), .35, .06)),
      check:(A, t, o) => max(thock(A, t, P(o)), bell(A, t + .02, hz(88), .32, .08)),
      bad:(A, t) => max(tone(A, t, {w:'triangle', f:200, f2:180, d:.1, g:.22, lp:900}), tone(A, t + .08, {w:'triangle', f:160, f2:145, d:.13, g:.22, lp:800})),
      tick:(A, t) => max(noise(A, t, {f:2600, q:3, d:.025, g:.18}), tone(A, t, {f:1800, d:.025, g:.04})),
      ...mel(bell)
    },
    soft:{
      move:(A, t, o) => thud(A, t, P(o)),
      capture:(A, t, o) => max(thud(A, t, P(o, 1.15), .8), thud(A, t + .045, P(o, .92))),
      castle:(A, t, o) => max(thud(A, t, P(o, .9), .85), thud(A, t + .055, P(o, 1.12), .85)),
      promote:(A, t, o) => max(thud(A, t, P(o)), mar(A, t + .04, hz(72), .25, .08), mar(A, t + .1, hz(79), .3, .08)),
      check:(A, t, o) => max(thud(A, t, P(o)), mar(A, t + .02, hz(81), .3, .09)),
      bad:(A, t) => tone(A, t, {f:200, f2:150, a:.01, d:.16, g:.24, lp:700}),
      tick:(A, t) => noise(A, t, {type:'lowpass', f:1400, d:.03, g:.2}),
      ...mel(mar, .95, -12)
    },
    arcade:{
      move:(A, t, o) => tone(A, t, {w:'square', f:520 * P(o), st:[[.028, 780 * P(o)]], a:.002, h:.03, d:.035, g:.07, lp:3600}),
      capture:(A, t, o) => max(noise(A, t, {type:'lowpass', f:3000, crush:1, d:.07, g:.22}), tone(A, t, {w:'square', f:900 * P(o), f2:260 * P(o), s:.08, a:.002, h:.02, d:.06, g:.07, lp:3600})),
      castle:(A, t, o) => max(blip(A, t, 440 * P(o)), blip(A, t + .055, 660 * P(o))),
      promote:(A, t) => max(...[72, 76, 79, 84].map((m, i) => blip(A, t + i * .035, hz(m), .02, .07))),
      check:(A, t) => max(blip(A, t, hz(83), .025, .075), blip(A, t + .045, hz(88), .025, .075)),
      bad:(A, t) => tone(A, t, {w:'square', f:120, f2:85, s:.12, a:.003, h:.07, d:.05, g:.08, lp:1100}),
      tick:(A, t) => tone(A, t, {w:'square', f:1800, a:.001, d:.018, g:.04, lp:4000}),
      ...mel(chip)
    },
    f1:{
      move:(A, t, o) => rev(A, t, 92 * P(o), 175 * P(o), .05, .05),
      capture:(A, t, o) => max(
        rev(A, t, 200 * P(o), 120 * P(o), .03, .02, .1, [1600, 700]),
        noise(A, t + .045, {type:'lowpass', f:900, d:.03, g:.25}),
        rev(A, t + .05, 120 * P(o), 215 * P(o), .03, .04, .1),
        noise(A, t, {f:2700, f2:2300, q:12, a:.01, h:.03, d:.05, g:.7})),
      castle:(A, t) => max(
        ...Array.from({length:6}, (_, i) => noise(A, t + i * .017, {f:3200, q:2.5, a:.001, d:.014, g:.4})),
        tone(A, t, {f:900, f2:1300, a:.01, h:.06, d:.04, g:.04})),
      promote:(A, t, o) => max(rev(A, t, 100 * P(o), 300 * P(o), .1, .03), gear(A, t + .13), rev(A, t + .13, 210 * P(o), 290 * P(o), .04, .05)),
      check:(A, t) => radio(A, t, 1250, 2, .08),
      bad:(A, t) => max(...[0, .045, .09].map(dt => tone(A, t + dt, {w:'sawtooth', f:235, a:.004, h:.02, d:.015, g:.1, lp:1300, q:2}))),
      tick:(A, t) => tone(A, t, {w:'square', f:2000, a:.001, d:.016, g:.04, bp:2000, bq:2}),
      low:(A, t) => max(...[0, .07, .14].map(dt => beep(A, t + dt, 1500, .03, .06))),
      start:(A, t) => max(...[0, .15, .3, .45, .6].map(dt => tone(A, t + dt, {w:'triangle', f:1000, a:.003, h:.06, d:.03, g:.12})), rev(A, t + .95, 90, 300, .25, .15, .11)),
      win:(A, t) => max(brass(A, t, hz(67), .12), brass(A, t + .12, hz(72), .12), brass(A, t + .24, hz(76), .12),
        brass(A, t + .36, hz(79), .6), brass(A, t + .36, hz(72), .6, .05), brass(A, t + .36, hz(76), .6, .05)),
      loss:(A, t) => max(rev(A, t, 170, 45, .4, .25, .1, [1600, 250]), ...[.3, .45, .62].map(dt => noise(A, t + dt, {type:'lowpass', f:700, d:.04, g:.2}))),
      draw:(A, t) => max(radio(A, t, 1250, 2, .14), rev(A, t + .1, 70, 62, .3, .12, .06, [350, 300])),
      end:(A, t) => radio(A, t, 1250, 1),
      solve:(A, t, o) => o && o.helped ? radio(A, t, 1250, 1) : max(radio(A, t, 1250, 1), beep(A, t + .12, 1660, .05)),
      daily:(A, t) => max(radio(A, t, 1250, 1), beep(A, t + .12, 1660, .05), rev(A, t + .26, 110, 260, .14, .08)),
      level:(A, t) => max(rev(A, t, 100, 250, .14, .03), gear(A, t + .18), rev(A, t + .19, 150, 320, .14, .03), gear(A, t + .37), rev(A, t + .38, 190, 420, .18, .12)),
      achieve:(A, t) => max(brass(A, t, hz(72), .1), brass(A, t + .11, hz(79), .5), brass(A, t + .11, hz(76), .5, .05), radio(A, t + .66, 1660, 1))
    }
  };

  /* ---- the ROOOK moment (Game Review, a brilliant rook sacrifice): a brass hit, then a "roooook!" shout made here from
     buzzing tones through vowel filters (synthesized, no recording and nobody's voice) over a riser, then a big chord,
     a crash and a boom. Same in every pack except Off. ---- */
  const VOW = {r:[[430, 4], [1150, 8], [1500, 10], [3100, 12]], u:[[380, 5], [950, 9], [2300, 12], [3300, 14]]}, VG = [1, .7, .32, .14];
  function shout(A, t, L = 1, f0 = 150, lvl = 1){
    const c = A.c, out = c.createGain(), mix = c.createGain(), end = t + L, g = out.gain;
    out.connect(A.out);
    g.setValueAtTime(0, t); g.linearRampToValueAtTime(.8 * lvl, t + .07); g.linearRampToValueAtTime(lvl, t + L * .65);
    g.setValueAtTime(lvl, end - .06); g.linearRampToValueAtTime(0, end);
    const lfo = c.createOscillator(), dep = c.createGain();   // vibrato that grows through the vowel
    lfo.frequency.value = 5.3; dep.gain.setValueAtTime(0, t); dep.gain.linearRampToValueAtTime(38, t + L * .75); lfo.connect(dep);
    lfo.start(t); lfo.stop(end + .05);
    [[1, 0, .5], [1.011, .02, .32], [.99, .035, .32], [.5, 0, .22]].forEach(([k, dt, v]) => {   // a few throats, slightly apart
      const x = c.createOscillator(), xg = c.createGain(), s = t + dt, p = x.frequency;
      x.type = 'sawtooth'; xg.gain.value = v;
      p.setValueAtTime(f0 * k * .8, s); p.exponentialRampToValueAtTime(f0 * k * 1.3, s + .2);   // the r slides up into the vowel
      p.exponentialRampToValueAtTime(f0 * k * 1.42, s + L * .7); p.exponentialRampToValueAtTime(f0 * k * 1.08, end);
      dep.connect(x.detune); x.connect(xg); xg.connect(mix); x.start(s); x.stop(end + .05);
    });
    const br = c.createBufferSource(), bg = c.createGain();   // a little breath under the voice
    br.buffer = nbuf(c); br.loop = true; bg.gain.value = .05; br.connect(bg); bg.connect(mix); br.start(t, Math.random() * .5); br.stop(end + .05);
    VG.forEach((v, j) => {   // vowel filters: from an r into a long oo
      const b = c.createBiquadFilter(), bgn = c.createGain(), [fr, qr] = VOW.r[j], [fu, qu] = VOW.u[j];
      b.type = 'bandpass';
      b.frequency.setValueAtTime(fr, t); b.frequency.setValueAtTime(fr, t + .05); b.frequency.exponentialRampToValueAtTime(fu, t + .24);
      b.Q.setValueAtTime(qr, t); b.Q.linearRampToValueAtTime(qu, t + .24);
      bgn.gain.value = v * 2.4; mix.connect(b); b.connect(bgn); bgn.connect(out);
    });
    const body = c.createBiquadFilter(), bdg = c.createGain();
    body.type = 'lowpass'; body.frequency.value = 520; bdg.gain.value = .22; mix.connect(body); body.connect(bdg); bdg.connect(out);
    const k = end + .05;   // k: the voice stops, then a short burst and a breath
    return max(end, noise(A, k, {f:1900, q:2.2, a:.001, d:.035, g:.6}), noise(A, k + .012, {f:3000, q:1, a:.004, h:.02, d:.09, g:.16}));
  }
  const ROOK_AT = {shout:.3, hit:1.4};
  const clip = (A, t, b, g) => { const s = A.c.createBufferSource(), k = A.c.createGain(); s.buffer = b; k.gain.value = g; s.connect(k); k.connect(A.out); s.start(t); return t + b.duration; };
  /* o.word: the announcer's recorded ROOOOK (ft/rook.js); without it the shout is synthesized */
  const rookFx = (A0, t, o) => {
    const bus = A0.c.createGain(), A = {c:A0.c, out:bus};   // the whole moment sits about twice as loud as a win jingle
    bus.gain.value = .42; bus.connect(A0.out);
    return max(
      tone(A, t, {f:120, f2:40, s:.4, a:.004, d:.55, g:.34}),
      noise(A, t, {type:'lowpass', f:900, q:.7, a:.002, d:.18, g:.28}),
      ...[62, 69, 74].map(m => brass(A, t + .02, hz(m), .26, .06)),
      noise(A, t + ROOK_AT.shout, {f:500, f2:4200, q:2.5, a:.95, d:.1, g:.06}),
      o && o.word ? clip(A, t + ROOK_AT.shout, o.word, 2.2) : shout(A, t + ROOK_AT.shout, 1, 150, .75),
      ...[50, 57, 62, 66, 69, 74].map(m => brass(A, t + ROOK_AT.hit, hz(m), .9, .055)),
      noise(A, t + ROOK_AT.hit, {type:'highpass', f:4500, q:.5, a:.003, d:1.4, g:.15}),
      noise(A, t + ROOK_AT.hit, {f:7000, q:.6, a:.002, d:.5, g:.07}),
      tone(A, t + ROOK_AT.hit, {f:96, f2:38, s:.55, a:.004, d:.85, g:.38}));
  };
  for (const k in V) V[k].rook = rookFx;

  /* ---- playback: lazy context, unlock on gesture, throttling ---- */
  const GRP = {move:'m', capture:'m', castle:'m', promote:'m', check:'m', bad:'m', tick:'t'};   // everything else is a jingle ('j')
  const PRI = {move:1, castle:2, capture:2, bad:2, promote:3, check:3};
  let ctx = null, master = null, dead = !AC, primed = false, gest = 0, voices = [];
  let lastM = {t:-1, p:0}, mEnd = 0, lastT = -1, jEnd = 0, lastJ = {};
  const canVib = typeof navigator.vibrate === 'function' && !!window.matchMedia && matchMedia('(pointer:coarse)').matches;
  const activated = () => { const u = navigator.userActivation; return u ? u.hasBeenActive : gest > 0; };
  function getCtx(){
    if (ctx || dead) return ctx;
    try { ctx = new AC({latencyHint:'interactive'}); } catch(e){ try { ctx = new AC(); } catch(e2){ dead = true; return null; } }
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch(e){}   // mix with the user's music, respect the silent switch
    try {
      master = ctx.createGain();
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 6; lim.attack.value = .003; lim.release.value = .12;
      master.gain.value = gain(); master.connect(lim); lim.connect(ctx.destination);
    } catch(e){ dead = true; ctx = null; }
    return ctx;
  }
  const gain = () => (S.vol / 100) ** 2 * 1.5;   // 60% gives about 0.54
  function setVol(){ if (master) try { master.gain.setTargetAtTime(gain(), ctx.currentTime, .02); } catch(e){} }
  function unlock(){
    gest = performance.now();
    if (S.pack === 'off' || dead) return;
    const u = navigator.userActivation; if (!ctx && u && !u.isActive) return;   // a touch pointerdown is not a gesture yet; pointerup is
    const c = getCtx(); if (!c) return;
    if (c.state !== 'running') try { Promise.resolve(c.resume()).catch(() => {}); } catch(e){}
    if (!primed) { primed = true; try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start(0); } catch(e){} }
  }
  ['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, unlock, {capture:true, passive:true}));
  function voice(pk, kind, t, o, grp){
    const fn = V[pk] && V[pk][kind]; if (!fn) return 0;
    const bus = ctx.createGain(); bus.connect(master);
    const end = fn({c:ctx, out:bus}, t, o || {}), v = {bus, grp, end};
    voices.push(v);
    setTimeout(() => { try { bus.disconnect(); } catch(e){} const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); }, Math.max(0, end - ctx.currentTime) * 1000 + 400);
    return end;
  }
  function choke(grp, t){
    for (const v of voices) if ((!grp || v.grp === grp) && v.end > t) {
      try { v.bus.gain.cancelScheduledValues(t); v.bus.gain.setTargetAtTime(0, t, .008); } catch(e){}
      v.end = t + .05;
    }
  }
  function stop(){
    if (ctx) choke(null, ctx.currentTime);
    lastM = {t:-1, p:0}; mEnd = 0; lastT = -1; jEnd = 0; lastJ = {};
  }
  const f1On = () => { try { return boardTheme() === 'f1' || effSet() === 'f1'; } catch(e){ return false; } };
  const active = () => S.pack === 'off' ? 'off' : S.f1 && f1On() ? 'f1' : S.pack;

  function play(kind, o = {}){
    try {
      const pk = o.pack || active();
      if (pk === 'off' || !V[pk] || !V[pk][kind] || document.hidden || dead) return false;
      if (!ctx && !activated()) return false;
      const c = getCtx(); if (!c) return false;
      if (c.state !== 'running') {   // suspended, interrupted or not yet unlocked: only play inside a gesture, never queue stale sounds
        try { Promise.resolve(c.resume()).catch(() => {}); } catch(e){}
        const u = navigator.userActivation;
        if (!(u ? u.isActive : performance.now() - gest < 1000)) return false;
      }
      const now = c.currentTime + .01, g = GRP[kind] || 'j';
      let t = now;
      if (g === 'm') {
        const p = PRI[kind] || 1;
        if (now - lastM.t < .05 && p <= lastM.p) return false;
        choke('m', now); lastM = {t:now, p};
      } else if (g === 't') {
        if (now - lastT < .3) return false;
        lastT = now;
      } else {
        if (lastJ[kind] != null && now - lastJ[kind] < .6) return false;
        if (kind === 'daily' && lastJ.solve != null && now - lastJ.solve < 1.2) { choke('j', now); jEnd = 0; }
        t = max(now, jEnd - .04, mEnd - .02);
        if (t - now > 2.5) return false;
        lastJ[kind] = now;
      }
      const end = voice(pk, kind, t, o, g);
      if (g === 'm') mEnd = end; else if (g === 'j') jEnd = end;
      SND.count++; SND.last = {kind, pack:pk, mine:o.mine !== false, at:Date.now()};
      return true;
    } catch(e){ return false; }
  }
  let lastBuzz = 0;
  function buzz(ms){
    if (!S.vib || !canVib || document.hidden || performance.now() - lastBuzz < 60) return;
    lastBuzz = performance.now(); try { navigator.vibrate(ms); } catch(e){}
  }
  function demo(pk, btn){
    unlock(); const c = getCtx(); if (!c || !V[pk]) return;
    stop();
    const t = c.currentTime + .03;
    const end = max(...[['move', 0, {mine:true}], ['move', .26, {mine:false}], ['capture', .52], ['check', .82]].map(([k, dt, o]) => voice(pk, k, t + dt, o || {}, 'd')));
    SND.count++; SND.last = {kind:'demo', pack:pk, mine:true, at:Date.now()};
    if (btn) { btn.classList.add('on'); setTimeout(() => btn.classList.remove('on'), (end - c.currentTime) * 1000); }
  }
  /* the ROOOK moment plays at once (over any move sound); hush() cuts it when the moment is skipped */
  function rook(o){
    try {
      const pk = active();
      if (pk === 'off' || !V[pk] || document.hidden || dead) return false;
      if (!ctx && !activated()) return false;
      const c = getCtx(); if (!c) return false;
      if (c.state !== 'running') {
        try { Promise.resolve(c.resume()).catch(() => {}); } catch(e){}
        const u = navigator.userActivation;
        if (!(u ? u.isActive : performance.now() - gest < 1000)) return false;
      }
      choke('r', c.currentTime);
      voice(pk, 'rook', c.currentTime + .02, o || {}, 'r');
      SND.count++; SND.last = {kind:'rook', pack:pk, mine:true, at:Date.now()};
      return true;
    } catch(e){ return false; }
  }
  const hush = () => { if (ctx) choke('r', ctx.currentTime); };
  const setPack = p => { if (!PACKS.some(x => x[0] === p)) return false; S.pack = p; save(); render(); return true; };

  const SND = window.SND = {play, rook, hush, ROOK_AT, pack:() => S.pack, vol:() => S.vol / 100, setVol:v => { S.vol = Math.max(0, Math.min(100, Math.round(+v) || 0)); setVol(); save(); render(); }, ctx:() => { unlock(); const c = S.pack === 'off' ? null : getCtx(); return c ? {c, out:master} : null; }, setPack, active, stop, demo, packs:PACKS.map(p => p[0]), count:0, last:null,
    _voice:(A, pk, kind, t, o) => V[pk][kind](A, t, o || {})};

  /* ---- events ---- */
  LX.on('board:move', d => {
    if (!d) return;
    const k = d.check || d.mate ? 'check' : d.kind === 'capture' || d.kind === 'castle' || d.kind === 'promote' ? d.kind : 'move';
    buzz(d.check || d.mate || d.kind === 'capture' ? 35 : 12);
    play(k, {mine:d.mine !== false});
  });
  LX.on('board:bad', () => play('bad'));
  LX.on('game:start', () => play('start'));
  const endKind = r => r === 'win' || r === 'loss' || r === 'draw' ? r : 'end';
  LX.on('game:end', d => play(endKind(d && d.result)));
  LX.on('vx:end', d => play(endKind(d && d.result)));
  LX.on('puzzle:done', d => { if (d && (d.grade === 'clean' || d.grade === 'helped')) play('solve', {helped:d.grade === 'helped'}); });
  LX.on('daily:solved', () => play('daily'));
  LX.on('clock:low', d => { if (!d || d.side !== 'opp') play('low'); });
  LX.on('clock:tick', d => { if (!d || d.side !== 'opp') play('tick'); });
  // addXP emits 'level' before the event that earned it, so let that event's sound go first
  LX.on('level', () => setTimeout(() => play('level'), 30));
  LX.on('achievement', () => setTimeout(() => play('achieve'), 30));
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

  /* ---- settings block ---- */
  const WAVE = {
    classic:x => 12 - 9 * Math.exp(-x / 13) * Math.sin(x * .95),
    soft:x => 12 - 8 * Math.exp(-(((x - 15) / 7) ** 2)) + 3 * Math.exp(-(((x - 31) / 8) ** 2)),
    f1:x => { const ph = (x / 48) ** 1.5 * 5; return 19 - 14 * (ph - Math.floor(ph)); }
  };
  const wpath = k => k === 'arcade' ? 'M1 12H4V5H12V19H20V5H28V19H36V5H44V12H47' : k === 'off' ? 'M1 12H47' :
    'M' + Array.from({length:93}, (_, i) => { const x = 1 + i / 2; return x.toFixed(1) + ' ' + WAVE[k](x - 1).toFixed(2); }).join('L');
  const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.5v11l9-5.5z" fill="currentColor"/></svg>';
  function css(){
    if ($('ft-sound-css')) return;
    const st = document.createElement('style'); st.id = 'ft-sound-css';
    st.textContent = `
.snd-packs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(210px,100%),1fr));gap:10px}
.snd-p{display:flex;align-items:stretch;min-width:0;border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;background:var(--surface);transition:border-color .15s,background-color .15s}
.snd-p:hover{background:var(--surface2)}
.snd-p.on{border-color:var(--blue-line);background:var(--blue-soft)}
.snd-pick{flex:1;min-width:0;min-height:52px;display:flex;align-items:center;gap:10px;padding:6px 10px;border:0;border-radius:8px;background:none;cursor:pointer;text-align:left;color:var(--ink);font-size:17px;line-height:1.2}
.snd-pick:focus-visible{outline-offset:-2px}
.snd-pick svg{flex:none;width:48px;height:24px;color:var(--muted)}
.snd-pick svg path{fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.snd-p.on .snd-pick svg{color:var(--blue-tx)}
.snd-p.on .snd-pick b{color:var(--blue-tx)}
.snd-pick b{display:block;font-weight:600}
.snd-pick small{display:block;font-size:14px;color:var(--muted)}
.snd-try{flex:none;width:44px;min-height:44px;margin:6px 6px 6px 0;display:grid;place-items:center;border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;background:var(--surface);color:var(--ink);cursor:pointer;transition:border-color .15s,color .15s}
.snd-try:hover,.snd-try.on{border-color:var(--blue-line);color:var(--blue-tx)}
.snd-try svg{width:16px;height:16px}
.snd-vol{display:flex;align-items:center;gap:12px;font-size:17px}
.snd-vol input{flex:1;min-width:0;height:40px;margin:0}
.snd-vol output{min-width:3.4em;text-align:right;font-size:17px;color:var(--muted);font-variant-numeric:tabular-nums}
#snd-ctl .tog{min-height:44px}
#snd-ctl .tog input{flex:none}
.snd-note{margin:0}
@media (prefers-reduced-motion:reduce){.snd-p,.snd-try{transition:none}}`;
    document.head.appendChild(st);
  }
  function ui(){
    const panel = $('set-panel'); if (!panel || $('snd-ctl')) return;
    css();
    const d = document.createElement('div'); d.className = 'ctl'; d.id = 'snd-ctl';
    d.innerHTML = `<span class="lbl2" id="snd-h">Sound</span>
<div class="snd-packs" id="snd-packs" role="group" aria-labelledby="snd-h">${PACKS.map(([k, name, sub]) => `<div class="snd-p" data-p="${k}"><button type="button" class="snd-pick" data-pack="${k}" aria-pressed="false" aria-label="${name} sounds: ${sub}${k === DEF.pack ? ' (default)' : ''}"><svg viewBox="0 0 48 24" aria-hidden="true"><path d="${wpath(k)}"/></svg><span><b>${name}</b><small>${sub}${k === DEF.pack ? ' · Default' : ''}</small></span></button>${k === 'off' ? '' : `<button type="button" class="snd-try" data-try="${k}" aria-label="Preview the ${name} sounds" title="Preview">${PLAY}</button>`}</div>`).join('')}</div>
<label class="snd-vol"><span>Volume</span><input type="range" id="snd-vol" min="0" max="100" step="5" aria-label="Sound volume"><output id="snd-vol-o" for="snd-vol"></output></label>
<label class="tog"><input type="checkbox" id="snd-f1"> Use F1 sounds with the F1 board</label>
${canVib ? '<label class="tog"><input type="checkbox" id="snd-vib"> Vibrate on moves</label>' : ''}
<p class="lbl2 snd-note" id="snd-note" aria-live="polite" hidden></p>`;
    panel.insertBefore(d, panel.querySelector('.actions'));
    $('snd-packs').addEventListener('click', e => {
      const t = e.target.closest('[data-try]'); if (t) return demo(t.dataset.try, t);
      const b = e.target.closest('[data-pack]'); if (b && setPack(b.dataset.pack) && S.pack !== 'off') { unlock(); stop(); play('move', {pack:S.pack}); }
    });
    const vol = $('snd-vol');
    vol.addEventListener('input', () => { S.vol = +vol.value; setVol(); render(); });
    vol.addEventListener('change', () => { save(); play('move'); });
    $('snd-f1').addEventListener('change', e => { S.f1 = e.target.checked; save(); render(); });
    if ($('snd-vib')) $('snd-vib').addEventListener('change', e => { S.vib = e.target.checked; save(); if (S.vib) buzz(30); });
    panel.addEventListener('click', note);   // the board and piece pickers may have switched the F1 look on or off
    if ($('opt-reset')) $('opt-reset').addEventListener('click', () => { Object.assign(S, DEF); save(); setVol(); render(); });
    render();
  }
  function render(){
    if (!$('snd-ctl')) return;
    document.querySelectorAll('#snd-packs .snd-p').forEach(el => { const on = el.dataset.p === S.pack; el.classList.toggle('on', on); el.querySelector('.snd-pick').setAttribute('aria-pressed', on); });
    $('snd-vol').value = S.vol; $('snd-vol-o').textContent = S.vol + '%';
    $('snd-f1').checked = S.f1; if ($('snd-vib')) $('snd-vib').checked = S.vib;
    note();
  }
  function note(){
    const n = $('snd-note'); if (!n) return;
    n.textContent = dead ? 'Sound is not available in this browser.' : S.pack !== 'off' && S.pack !== 'f1' && active() === 'f1' ? 'The F1 board or pieces are on, so you will hear the F1 sounds.' : '';
    n.hidden = !n.textContent;
  }
  LX.on('mode', d => { if (d && d.mode === 'set') render(); });
  LX.boot(() => { load(); ui(); });
})();
