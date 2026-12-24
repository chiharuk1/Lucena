/* ================= philosopher bots ================= */
/* Socrates, Aristotle and Nietzsche as opponents. Their data (lines, ratings, style) is in philbots.js.
   botMove asks Stockfish for four lines at the bot's strength, keeps the moves within a small margin of the
   engine's own choice, and lets the bot's style pick among them. */
(() => {
  const css = `
:where(.bav.phil){width:40px;height:40px}
.bav.phil{position:relative;display:inline-block;flex:none;border-radius:50%;box-shadow:0 0 0 2px var(--bc)}
.bav.phil>.medal{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.bav.phil>.bmark{position:absolute;right:-4%;bottom:-4%;width:40%;height:40%}
.oppg .phnote{margin:-2px 0 8px}`;
  const st = document.createElement('style'); st.id = 'ft-phil-css'; st.textContent = css; document.head.appendChild(st);
})();

/* a small scroll on a medal disc: the group badge, like the F1 flag and the basketball */
const PH_SCROLL = '<svg class="bmark" viewBox="-9 -9 18 18" aria-hidden="true"><circle r="8.3" fill="#1C1912" stroke="#E3B65A" stroke-width="1.2"/>'
  + '<rect x="-3.4" y="-3.6" width="6.8" height="7.2" fill="#EDE3CC"/><rect x="-4.9" y="-5.4" width="9.8" height="2.6" rx="1.3" fill="#C9B68E"/>'
  + '<rect x="-4.9" y="2.8" width="9.8" height="2.6" rx="1.3" fill="#C9B68E"/><path d="M-2 -1.3h4M-2 .7h4" stroke="#6E5E44" stroke-width=".8"/></svg>';
function philAvatar(b, cls){
  const p = typeof PERSONA !== 'undefined' && PERSONA[b.id];
  return p ? `<span class="bav phil ${cls || ''}" style="--bc:${esc(b.color)}" aria-hidden="true">${p.medal}${PH_SCROLL}</span>` : null;
}

/* Style scoring. Each style turns a few move features into points; the engine's verdict sets which moves may compete. */
const PHILBOT = (() => {
  const VAL = {p:1, n:3, b:3.2, r:5, q:9, k:0};
  const xy = s => [s.charCodeAt(0) - 97, +s[1] - 1];
  const dist = (a, b) => { const [x1, y1] = xy(a), [x2, y2] = xy(b); return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2)); };
  const flip = fen => { const f = fen.split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-'; return f.join(' '); };
  const at = fen => { const g = new Chess(); return g.load(fen) ? g : null; };
  const kingOf = (g, c) => { const bd = g.board(); for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const p = bd[r][f]; if (p && p.type === 'k' && p.color === c) return 'abcdefgh'[f] + (8 - r); } return null; };
  const caps = g => g ? g.moves({verbose:true}).filter(m => m.captured).length : 0;
  const into = (g, k) => g && k ? g.moves({verbose:true}).filter(m => dist(m.to, k) <= 1).length : 0;
  const clamp = (v, a) => Math.max(-a, Math.min(a, v));

  /* features of one move (uci) in the position fen, from the mover's side */
  function feats(fen, uci){
    const g = at(fen); if (!g) return null;
    const me = g.turn(), them = me === 'w' ? 'b' : 'w', full = +fen.split(' ')[5] || 1;
    const m = g.move({from:uci.slice(0, 2), to:uci.slice(2, 4), promotion:uci[4]});
    if (!m) return null;
    const fenAfter = g.fen(), after = g, mine = at(flip(fenAfter));
    const g0 = at(fen), theirs0 = at(flip(fen));
    let heavy = 0; g0.board().forEach(r => r.forEach(p => { if (p && p.type !== 'p' && p.type !== 'k') heavy += VAL[p.type]; }));
    const ek = kingOf(g0, them), ok = kingOf(g0, me);
    const home = me === 'w' ? '1' : '8', file = m.to[0], rank = +m.to[1];
    const hit = after.moves({verbose:true}).filter(x => x.to === m.to);
    return {
      san:m.san, piece:m.piece, from:m.from, to:m.to, full,
      check:/[+#]/.test(m.san), mate:m.san.includes('#'),
      cap:m.captured ? VAL[m.captured] : 0,
      castle:/[kq]/.test(m.flags), promo:!!m.promotion,
      endgame:heavy <= 26,
      dev:(m.piece === 'n' || m.piece === 'b') && m.from[1] === home && m.to[1] !== home,
      redev:(m.piece === 'n' || m.piece === 'b') && m.from[1] !== home && !m.captured,
      cpawn:m.piece === 'p' && 'de'.includes(file) && (me === 'w' ? rank >= 3 && rank <= 4 : rank >= 5 && rank <= 6),
      spawn:m.piece === 'p' && 'cf'.includes(file) && (me === 'w' ? rank >= 3 && rank <= 4 : rank >= 5 && rank <= 6),
      flank:m.piece === 'p' && 'abgh'.includes(file),
      centre:'de'.includes(file) && (rank === 4 || rank === 5) ? 2 : 'cdef'.includes(file) && rank >= 3 && rank <= 6 ? 1 : 0,
      edge:m.piece === 'n' && 'ah'.includes(file),
      approach:ek && m.piece !== 'k' ? dist(m.from, ek) - dist(m.to, ek) : 0,
      kdist:ek ? dist(m.to, ek) : 8,
      storm:m.piece === 'p' && !!ek && Math.abs(xy(m.to)[0] - xy(ek)[0]) <= 1 && (!ok || Math.abs(xy(m.to)[0] - xy(ok)[0]) >= 2),
      hangs:hit.length > 0 && VAL[m.piece] > (m.captured ? VAL[m.captured] : 0) + .5,
      trade:!!m.captured && hit.length > 0 && Math.abs(VAL[m.captured] - VAL[m.piece]) <= .5,
      pressure:into(mine, ek) - into(g0, ek),
      tension:(caps(after) + caps(mine)) - (caps(g0) + caps(theirs0)),
      kingWalk:m.piece === 'k' && !/[kq]/.test(m.flags),
      kcentre:m.piece === 'k' ? (dist(m.from, 'd4') + dist(m.from, 'e5')) - (dist(m.to, 'd4') + dist(m.to, 'e5')) : 0,
      rookLeaves:m.piece === 'r' && (m.from === 'a' + home || m.from === 'h' + home) && fen.split(' ')[2] !== '-'
    };
  }

  const STYLES = {
    /* Nietzsche: checks, captures, pieces closing in on the king, pawn storms and sacrifices */
    attacker:{margin:70, score(f){
      return (f.check ? 3 : 0) + (f.mate ? 10 : 0) + (f.cap ? .4 + .12 * f.cap : 0)
        + .45 * clamp(f.approach, 3) + .35 * clamp(f.pressure, 6) + (f.storm && f.full > 6 ? 1.1 : 0)
        + (f.hangs && f.kdist <= 3 ? 1.4 : f.hangs ? .5 : 0) + (f.kdist <= 2 && f.piece !== 'k' ? .4 : 0)
        + (f.approach <= -2 && !f.cap ? -.6 : 0) + (f.castle && f.full <= 12 ? .8 : 0);
    }},
    /* Aristotle: develop, take the centre, castle, keep the queen and king at home, quiet solid moves */
    classical:{margin:50, score(f){
      const open = f.full <= 12 && !f.endgame;
      return (f.castle ? 4 : 0) + (f.dev && !f.endgame ? 2.5 : 0) + (f.cpawn && f.full <= 15 ? 2 : 0) + (f.spawn && open ? .7 : 0)
        + (f.piece !== 'q' && f.piece !== 'k' ? .5 * f.centre : 0)
        + (f.piece === 'q' && open ? -2.5 : 0) + (f.kingWalk && !f.endgame ? -2.5 : 0) + (f.endgame && f.piece === 'k' ? .5 * f.kcentre : 0)
        + (f.rookLeaves && !f.endgame ? -1.2 : 0) + (f.edge ? -1 : 0) + (f.flank && open ? -.6 : 0) + (f.redev && f.full <= 8 ? -.6 : 0)
        + (!f.cap && !f.check ? .3 : 0) + (f.hangs ? -.8 : 0);
    }},
    /* Socrates: keep the tension, avoid trades, prefer quiet probing moves, with a little variety */
    questioner:{margin:60, jitter:1.2, score(f){
      return (f.cap ? -1.5 : 0) + (f.trade ? -1 : 0) + .4 * clamp(f.tension, 5) + (!f.cap && !f.check ? .5 : 0)
        + (f.castle ? .8 : 0) + (f.kingWalk && !f.endgame ? -1.2 : 0) + (f.piece === 'q' && f.full <= 8 ? -.8 : 0);
    }}
  };

  /* lines: {k:{uci, score, depth}} from search(); best: the engine's own (strength-limited) move.
     Candidates are the lines within the style's margin of the engine's choice, so the style never costs more
     than the margin. Returns {uci, cands} or null when there is nothing to choose. */
  function pick(fen, lines, best, style, rnd = Math.random){
    const S = STYLES[style]; if (!S || !best) return null;
    const seen = {}, L = Object.values(lines || {}).filter(l => l && l.uci && !seen[l.uci] && (seen[l.uci] = 1));
    const a = L.find(l => l.uci === best); if (!a) return null;
    if (Math.abs(a.score) >= 9000) return {uci:best, cands:[{uci:best, score:a.score, s:0, pts:0}]};
    const cands = L.filter(l => Math.abs(l.score - a.score) <= S.margin && Math.abs(l.score) < 9000 && l.depth >= a.depth - 1).map(l => {
      const f = feats(fen, l.uci); if (!f) return null;
      const s = S.score(f), pts = s + 1.5 * (l.score - a.score) / S.margin + (S.jitter ? rnd() * S.jitter : 0);
      return {uci:l.uci, san:f.san, score:l.score, s:Math.round(s * 100) / 100, pts};
    }).filter(Boolean);
    if (!cands.length) return null;
    cands.sort((x, y) => y.pts - x.pts);
    return {uci:cands[0].uci, cands};
  }
  return {STYLES, feats, pick, last:null, calls:0};
})();
window.PHILBOT = PHILBOT;

/* Called from engineTurn instead of engineMove when the bot has a style. Same strength settings as engineMove. */
async function botMove(fen, elo, style){
  const setup = ['setoption name MultiPV value 4'];
  let depth = 0;
  if (ENGINE.kind === 'sf17' && elo >= 1320) setup.push('setoption name Skill Level value 20', 'setoption name UCI_LimitStrength value true', `setoption name UCI_Elo value ${elo}`);
  else if (ENGINE.kind === 'sf10' && elo >= 1350) setup.push(`setoption name Skill Level value ${Math.max(0, Math.min(20, Math.round(Math.pow((elo - 1346.6) / 143.4, 1 / 0.806))))}`);
  else { if (ENGINE.kind === 'sf17') setup.push('setoption name UCI_LimitStrength value false'); setup.push('setoption name Skill Level value 0'); depth = elo < 900 ? 1 : elo < 1100 ? 2 : 3; }
  setup.push('ucinewgame');
  const r = await search(setup, fen, depth ? `go depth ${depth}` : `go movetime ${PL.moveTime || 700}`);
  let p = null;
  try { p = PHILBOT.pick(fen, r.lines, r.best, style); } catch(e){ console.error('[phil]', e); }
  PHILBOT.calls++;
  /* no pick: Stockfish's strength-limited choice is not among the four lines (its weakening chose a move outside them), so it stands */
  PHILBOT.last = {fen, style, best:r.best, uci:p ? p.uci : r.best, cands:p ? p.cands : [], why:p ? (p.uci === r.best ? 'style kept the engine move' : 'style') : 'engine move outside the lines'};
  return p ? p.uci : r.best;
}
