/* ================= achievements (badges) =================
   Badges for things done across the site, shown on the Badges page, under the daily puzzle on Home, and as toasts.
   Storage: ch.ach = {v:1, unlocked:{id:time}, counters:{...}, seen:time}. Counters only ever grow (max / union), so
   deleting saved games never takes progress away, and a save merges with what another tab stored.
   Live: LX events (game:end, vx:end, puzzle:done, lesson:done, xp, daily:solved, history:export, mode, play:move,
   board:move). Boot: a scan of what is already saved (S.prog, OP.done, XP, ch.daily, ch.games) unlocks quietly, with one
   summary toast. Each shown unlock emits 'achievement' {id, name}; ft/sound.js plays its chime on that event. */
(() => {
const KEY = 'ch.ach', DUR = 3600, GAP = 180;
const BOT_GROUPS_ACH = [['f1', 'F1 drivers'], ['nba', 'basketball players'], ['phil', 'philosophers']];

/* ---------- categories and colours ---------- */
const CATS = [
  ['start', 'Getting started', '#D9B27C'],
  ['play', 'Play', '#6E9FE0'],
  ['mates', 'Mates', '#E5636B'],
  ['bots', 'Bots', '#F08A4B'],
  ['puz', 'Puzzles', '#6CC788'],
  ['learn', 'Learn', '#A98BEB'],
  ['vx', 'Variants', '#3FBFB5'],
  ['online', 'Online', '#E07FB5'],
  ['prog', 'Progress', '#B9C2CE']
];
const CAT = Object.fromEntries(CATS.map(([k, name, c]) => [k, {name, c}]));
const colOf = b => b.c || CAT[b.cat].c;   // a badge may carry its own colour
const fmtN = n => Number(n).toLocaleString('en-GB');
const hex = c => { const n = parseInt(String(c).slice(1), 16) || 0; return [n >> 16, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

/* ---------- glyphs: 24x24 drawings; C is the glyph colour, D the dark of the disc ---------- */
const GL = {
  trophy:(C) => `<path fill="${C}" d="M7 3.4h10v5.7a5 5 0 0 1-10 0z"/><path fill="none" stroke="${C}" stroke-width="1.8" stroke-linecap="round" d="M7 5.6H4.4v1.1a3.9 3.9 0 0 0 3.2 3.9M17 5.6h2.6v1.1a3.9 3.9 0 0 1-3.2 3.9"/><path fill="${C}" d="M10.8 13.6h2.4v3.6h-2.4zM7.6 17.4h8.8a1 1 0 0 1 1 1v2.6H6.6v-2.6a1 1 0 0 1 1-1z"/>`,
  puzzle:(C) => `<path fill="${C}" d="M4.5 6.5h3.7a2.6 2.6 0 1 1 5.2 0h3.7v3.7a2.6 2.6 0 1 1 0 5.2v3.7h-3.7a2.6 2.6 0 1 0-5.2 0H4.5v-3.7a2.6 2.6 0 1 0 0-5.2z"/>`,
  book:(C) => `<path fill="${C}" d="M2.4 5.2c3.3-1.4 6.4-1.1 9 .9v14.2c-2.6-2-5.7-2.3-9-.9z"/><path fill="${C}" opacity=".78" d="M21.6 5.2c-3.3-1.4-6.4-1.1-9 .9v14.2c2.6-2 5.7-2.3 9-.9z"/>`,
  compass:(C, D) => `<circle cx="12" cy="12" r="9.2" fill="none" stroke="${C}" stroke-width="1.9"/><path fill="${C}" d="M17 7 13.3 13.3 7 17 10.7 10.7z"/><circle cx="12" cy="12" r="1.4" fill="${D}"/><path d="M12 1.6v1.8M12 20.6v1.8M1.6 12h1.8M20.6 12h1.8" stroke="${C}" stroke-width="1.6" stroke-linecap="round"/>`,
  fish:(C, D) => `<path fill="${C}" d="M2 12c2.7-4 6.3-5.7 10.2-5.7 3.6 0 6.2 2.2 7.8 5.7-1.6 3.5-4.2 5.7-7.8 5.7C8.3 17.7 4.7 16 2 12z"/><path fill="${C}" d="M19.4 12 23 7.6v8.8z"/><circle cx="6.6" cy="11" r="1.2" fill="${D}"/><path d="M10 8.4c1.1 2.4 1.1 4.8 0 7.2" fill="none" stroke="${D}" stroke-width="1.2" stroke-linecap="round"/>`,
  bolt:(C) => `<path fill="${C}" d="M13.8 1.8 4.6 13.6h6.2L9.6 22.2 19.4 9.8h-6.3z"/>`,
  bullet:(C, D) => `<path fill="${C}" d="M5 8.6h9.4c3.6 0 6.4 1.4 7.8 3.4-1.4 2-4.2 3.4-7.8 3.4H5z"/><path d="M8.4 8.6v6.8" stroke="${D}" stroke-width="1.4"/><path d="M1.6 10h2M1 12h2.6M1.6 14h2" stroke="${C}" stroke-width="1.4" stroke-linecap="round"/>`,
  clock:(C, D) => `<circle cx="12" cy="13.6" r="8" fill="${C}"/><path d="M12 9.2v4.6l3 1.9" fill="none" stroke="${D}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path fill="${C}" d="M9.8 2.4h4.4v2.6H9.8z"/><path d="m18.4 6.4 1.7-1.7" stroke="${C}" stroke-width="1.9" stroke-linecap="round"/>`,
  flag:(C) => `<path d="M5.8 21.6V3" stroke="${C}" stroke-width="2" stroke-linecap="round"/><path fill="${C}" d="M6.8 3.6h12.4l-3.2 4.5 3.2 4.6H6.8z"/>`,
  camera:(C, D) => `<path fill="${C}" d="M8.6 5.2h6.8l1.5 2.3h3.2a1.6 1.6 0 0 1 1.6 1.6v9.5a1.6 1.6 0 0 1-1.6 1.6H3.9a1.6 1.6 0 0 1-1.6-1.6V9.1a1.6 1.6 0 0 1 1.6-1.6h3.2z"/><circle cx="12" cy="13.6" r="4.4" fill="${D}"/><circle cx="12" cy="13.6" r="2.5" fill="${C}"/>`,
  paw:(C) => `<ellipse cx="6.4" cy="9.4" rx="2" ry="2.6" fill="${C}"/><ellipse cx="10" cy="5.6" rx="2" ry="2.6" fill="${C}"/><ellipse cx="14" cy="5.6" rx="2" ry="2.6" fill="${C}"/><ellipse cx="17.6" cy="9.4" rx="2" ry="2.6" fill="${C}"/><path fill="${C}" d="M12 11.2c2.7 0 6.1 4.4 6.1 7 0 1.9-1.6 2.7-3 2.7-1.2 0-2-.6-3.1-.6s-1.9.6-3.1.6c-1.4 0-3-.8-3-2.7 0-2.6 3.4-7 6.1-7z"/>`,
  chequer:(C, D) => `<path d="M4.8 21.8V2.6" stroke="${C}" stroke-width="2" stroke-linecap="round"/><path fill="${C}" d="M5.8 3.2h14.4v10.2H5.8z"/><path fill="${D}" d="M5.8 3.2h3.6v3.4H5.8zM13 3.2h3.6v3.4H13zM9.4 6.6H13V10H9.4zM16.6 6.6h3.6V10h-3.6zM5.8 10h3.6v3.4H5.8zM13 10h3.6v3.4H13z"/>`,
  ball:(C, D) => `<circle cx="12" cy="12" r="9.2" fill="${C}"/><g fill="none" stroke="${D}" stroke-width="1.35"><path d="M2.8 12h18.4M12 2.8v18.4"/><path d="M5.6 5.4c2.8 2.8 2.8 10.4 0 13.2M18.4 5.4c-2.8 2.8-2.8 10.4 0 13.2"/></g>`,
  scroll:(C, D) => `<path fill="${C}" d="M6 4.2h11.6a2.2 2.2 0 0 1 2.2 2.2v.6h-3v10.6a2.6 2.6 0 0 1-2.6 2.6H5.6a2.4 2.4 0 0 1-2.4-2.4v-.8h3V6.4A2.2 2.2 0 0 1 8.4 4.2"/><path d="M9.2 8.6h5M9.2 11.4h5M9.2 14.2h3.4" stroke="${D}" stroke-width="1.3" stroke-linecap="round"/>`,
  crown:(C, D) => `<path fill="${C}" d="M2.8 7.6 7.4 11.4 12 4.2l4.6 7.2 4.6-3.8-2 10.4H4.8z"/><rect x="4.8" y="19" width="14.4" height="2.2" rx=".8" fill="${C}"/><circle cx="12" cy="14.6" r="1.6" fill="${D}"/>`,
  eye:(C, D) => `<path fill="${C}" d="M1.6 12C4.3 7.5 7.9 5.3 12 5.3s7.7 2.2 10.4 6.7c-2.7 4.5-6.3 6.7-10.4 6.7S4.3 16.5 1.6 12z"/><circle cx="12" cy="12" r="3.9" fill="${D}"/><circle cx="12" cy="12" r="1.8" fill="${C}"/>`,
  flame:(C, D) => `<path fill="${C}" d="M12.4 1.6c.7 3.3-1.2 5.2-2.9 6.9-1.9 1.9-4.1 4.1-4.1 7.3a6.6 6.6 0 0 0 13.2 0c0-3-1.4-5.1-2.9-6.6-.3 1.7-1 2.8-2.3 3.5.6-4.2-.5-8.1-1-11.1z"/><path fill="${D}" opacity=".5" d="M12 13c-.5 1.7-2.7 2.7-2.7 4.8a2.7 2.7 0 0 0 5.4 0c0-1.8-1.7-2.9-2.7-4.8z"/>`,
  cap:(C) => `<path fill="${C}" d="M12 3.8 1.2 9 12 14.2 22.8 9z"/><path fill="${C}" d="M5.8 11.8v4.4c1.7 1.7 3.7 2.5 6.2 2.5s4.5-.8 6.2-2.5v-4.4L12 14.8z"/><path d="M21.2 9.6v5.6" stroke="${C}" stroke-width="1.4" stroke-linecap="round"/><circle cx="21.2" cy="16.2" r="1.2" fill="${C}"/>`,
  dice:(C, D) => `<rect x="3.4" y="3.4" width="17.2" height="17.2" rx="4" fill="${C}"/><circle cx="8.3" cy="8.3" r="1.7" fill="${D}"/><circle cx="12" cy="12" r="1.7" fill="${D}"/><circle cx="15.7" cy="15.7" r="1.7" fill="${D}"/>`,
  stones:(C) => `<path d="M2.5 7h19M2.5 17h19M7 2.5v19M17 2.5v19" stroke="${C}" stroke-opacity=".55" stroke-width="1.1"/><circle cx="9.2" cy="9.6" r="5.4" fill="#0B0D10" stroke="${C}" stroke-width="1.5"/><circle cx="15.2" cy="15" r="5.4" fill="#F3EFE6"/><circle cx="7.6" cy="8" r="1.4" fill="#fff" opacity=".25"/>`,
  duo:(C) => `<circle cx="8.4" cy="7.8" r="3.4" fill="${C}"/><path fill="${C}" d="M2 20.2c0-3.9 2.9-6.6 6.4-6.6s6.4 2.7 6.4 6.6z"/><circle cx="16.6" cy="8.8" r="3" fill="${C}" opacity=".72"/><path fill="${C}" opacity=".72" d="M14.4 14.2c.7-.4 1.4-.6 2.2-.6 3.1 0 5.4 2.4 5.4 5.8v.8h-5.6c0-2.4-.7-4.4-2-6z"/>`,
  globe:(C) => `<circle cx="12" cy="12" r="9.2" fill="none" stroke="${C}" stroke-width="1.9"/><path d="M2.8 12h18.4M12 2.8c2.6 2.5 3.9 5.6 3.9 9.2s-1.3 6.7-3.9 9.2c-2.6-2.5-3.9-5.6-3.9-9.2S9.4 5.3 12 2.8z" fill="none" stroke="${C}" stroke-width="1.6"/>`,
  laurel:(C) => {
    const lf = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="1.25" ry="2.6" transform="rotate(${r} ${x} ${y})" fill="${C}"/>`;
    const side = [[5.4, 17.2, -48], [3.9, 13.4, -22], [4, 9.4, 4], [5.4, 5.8, 28]];
    return `<path d="M11 21C6.4 20 3.6 16 3.9 10.6M13 21c4.6-1 7.4-5 7.1-10.4" fill="none" stroke="${C}" stroke-width="1.3" stroke-linecap="round"/>`
      + side.map(([x, y, r]) => lf(x, y, r) + lf(24 - x, y, -r)).join('')
      + `<path fill="${C}" d="m12 6.4 1.5 3.1 3.4.5-2.5 2.4.6 3.4-3-1.6-3 1.6.6-3.4-2.5-2.4 3.4-.5z"/>`;
  },
  chevrons:(C) => `<path d="M4.6 9.4 12 4.6l7.4 4.8M4.6 14.4 12 9.6l7.4 4.8M4.6 19.4 12 14.6l7.4 4.8" fill="none" stroke="${C}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
  archive:(C, D) => `<rect x="2.8" y="3.6" width="18.4" height="4.8" rx="1.1" fill="${C}"/><path fill="${C}" d="M4.4 9.8h15.2v9.3a1.6 1.6 0 0 1-1.6 1.6H6a1.6 1.6 0 0 1-1.6-1.6z"/><rect x="9.3" y="12.1" width="5.4" height="2" rx="1" fill="${D}"/>`,
  quill:(C) => `<path fill="${C}" d="M21 2.6C14.6 3.3 9.4 7.7 7.6 14.6l-1 3.9 1.6.4 1-3.7c1.6.2 3.1-.2 4.4-1.2l-1.9-.4 3.1-1c1.3-1.2 2.1-2.7 2.7-4.4l-2.1.1 2.7-1.3c1-1.4 1.7-2.8 2.9-4.4z"/><path d="M3.4 21.2h10" stroke="${C}" stroke-width="1.7" stroke-linecap="round"/>`,
  rooook:(C, D) => `<path fill="${C}" d="M7.2 6.2h2v1.7H11V6.2h2v1.7h1.8V6.2h2V10l-1.6 1.4.9 7.6h1.4v2.2h-11V19h1.4l.9-7.6L7.2 10z"/><path fill="${D}" opacity=".55" d="M9.6 12.6h4.8v1.2H9.6z"/>`
    + `<path fill="${C}" d="m3.6 3.2.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6zM20.4 3.2l.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6z"/>`
    + `<path d="M1.8 12h2.4M19.8 12h2.4M2.8 17.4l2-1.1M21.2 17.4l-2-1.1" stroke="${C}" stroke-width="1.5" stroke-linecap="round"/>`
};
const MARK = {f1:'chequer', nba:'ball', phil:'scroll'};

/* ---------- the badges ---------- */
const TOP_TABS = ['home', 'play', 'puz', 'vx', 'open', 'rev', 'ana', 'rank', 'set'];
const TABS = () => TOP_TABS.concat(Object.keys(LX.pages).filter(k => { const n = LX.pages[k].nav; return n && n.label && !TOP_TABS.includes(k); }));
const BOTS_ = () => (window.LUCENA_BOTS || []).filter(b => b && b.id && MARK[b.group]);
const groupBots = g => BOTS_().filter(b => b.group === g);
const beatAll = (F, g) => { const L = groupBots(g); return L.length > 0 && L.every(b => F.bots.includes(b.id)); };
const DEFS = [];
const def = (cat, id, name, desc, g, o = {}) => DEFS.push(Object.assign({cat, id, name, desc, g}, o));
const cnt = (cat, id, name, desc, g, need, val, o = {}) => def(cat, id, name, desc, g, Object.assign({need, val, n:need > 1 ? need : null}, o));

def('start', 'first-move', 'First Move', 'Make your first move in a game.', {piece:'p'}, {test:F => F.moved});
def('start', 'first-win', 'First Win', 'Win a game of any kind.', 'trophy', {test:F => F.anyWin});
cnt('start', 'first-puzzle', 'First Puzzle', 'Solve a puzzle.', 'puzzle', 1, F => F.solved);
cnt('start', 'first-lesson', 'First Lesson', 'Complete a lesson.', 'book', 1, F => F.lessons);
cnt('start', 'explorer', 'Explorer', 'Open every tab on the site.', 'compass', () => TABS().length, F => TABS().filter(t => F.tabs.includes(t)).length);

[[1000, 'Club Player'], [1400, 'Rising Star'], [1800, 'Expert'], [2200, 'Master Class'], [2600, 'Super-GM']].forEach(([e, name]) =>
  def('play', 'sf-' + e, name, `Beat Stockfish at level ${e} or higher.`, 'fish', {n:e, test:F => F.sfBest >= e}));
cnt('play', 'wins-10', 'Winning Habit', 'Win 10 chess games.', 'trophy', 10, F => F.wins);
cnt('play', 'wins-50', 'Half Century', 'Win 50 chess games.', 'trophy', 50, F => F.wins);
cnt('play', 'wins-100', 'Centurion', 'Win 100 chess games.', 'trophy', 100, F => F.wins);
def('play', 'quick-20', 'Short and Sweet', 'Win a game in 20 moves or fewer.', 'bolt');
def('play', 'tc-win', 'On the Clock', 'Win a game with a time control.', 'clock');
def('play', 'bullet', 'Bulletproof', 'Win a bullet game (under 3 minutes each).', 'bullet');
def('play', 'flag', 'Flag Fall', 'Win on time.', 'flag');
def('play', 'photo', 'Photo Finish', 'Win a timed game with under 5 seconds on your clock.', 'camera');
/* the ROOOOOOOOK: one badge with tiers, counting brilliant rook sacrifices Game Review finds in your own games
   (each game and move once, however often it is reviewed); the 3D moment itself is ft/rook.js */
const ROOK_TIERS = [1, 10, 25, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
def('play', 'rooook', 'The ROOOOOOOOK', 'Play brilliant rook sacrifices in your own games, as Game Review marks them. Tiers at 1, 10, 25, 50 and 100, then every 100 up to 1,000.', 'rooook',
  {tiers:ROOK_TIERS, val:F => F.rooks, test:F => F.rooks >= 1, c:'#26C2A3', toast:'Game Review found your first brilliant rook sacrifice.',
   tierLine:n => `${fmtN(n)} brilliant rook sacrifices found with Game Review.`});

def('mates', 'mate1', 'First Mate in 1', 'Deliver checkmate in a game, or solve a puzzle that ends in mate.', {piece:'k'});
def('mates', 'smothered', 'Smothered', 'Mate with a knight while the king is walled in by its own pieces.', {piece:'n'});
def('mates', 'promo-mate', 'Promotion Mate', 'Checkmate with a pawn promotion.', {piece:'q'});
def('mates', 'castle-mate', 'Castle and Mate', 'Checkmate by castling.', {piece:'r'});
def('mates', 'underdog', 'Underdog', 'Beat an opponent rated 300+ above your previous best win.', 'paw');

const VERB = {f1:'Overtook', nba:'Posterized', phil:'Refuted'};
BOT_GROUPS_ACH.forEach(([g]) => groupBots(g).slice().sort((a, b) => b.rating - a.rating).forEach(b =>
  def('bots', 'bot-' + b.id, `${VERB[g]} ${b.short || b.name}`, `Beat ${b.name} (${b.rating}).`, {bot:b}, {test:F => F.bots.includes(b.id)})));
const allOf = (g, label) => { const n = groupBots(g).length; return n > 1 ? `Beat all ${n} ${label}.` : `Beat every one of the ${label}.`; };
cnt('bots', 'all-f1', "Constructors' Champion", allOf('f1', 'F1 drivers'), 'chequer', groupBots('f1').length, F => groupBots('f1').filter(b => F.bots.includes(b.id)).length, {test:F => beatAll(F, 'f1'), n:null});
cnt('bots', 'all-nba', 'MVP', allOf('nba', 'basketball players'), 'ball', groupBots('nba').length, F => groupBots('nba').filter(b => F.bots.includes(b.id)).length, {test:F => beatAll(F, 'nba'), n:null});
cnt('bots', 'all-phil', 'Philosopher-King', allOf('phil', 'philosophers'), 'crown', groupBots('phil').length, F => groupBots('phil').filter(b => F.bots.includes(b.id)).length, {test:F => beatAll(F, 'phil'), n:null});

cnt('puz', 'puz-10', 'Puzzler', 'Solve 10 puzzles.', 'puzzle', 10, F => F.solved);
cnt('puz', 'puz-50', 'Tactician', 'Solve 50 puzzles.', 'puzzle', 50, F => F.solved);
cnt('puz', 'puz-100', 'Calculator', 'Solve 100 puzzles.', 'puzzle', 100, F => F.solved);
cnt('puz', 'puz-200', 'Puzzle Master', 'Solve 200 puzzles.', 'puzzle', 200, F => F.solved);
cnt('puz', 'clean-10', 'Sharp Eye', 'Solve 10 puzzles on the first try, with no hints.', 'eye', 10, F => F.clean);
[[3, 'On Fire'], [7, 'Full Week'], [10, '10-Day Streak'], [30, 'Month of Fire'], [100, 'Eternal Flame']].forEach(([d, name]) =>
  cnt('puz', 'streak-' + d, name, `Solve the daily puzzle ${d} days in a row.`, 'flame', d, F => F.streak));

cnt('learn', 'lessons-10', 'Diligent Student', 'Complete 10 lessons.', 'book', 10, F => F.lessons);
cnt('learn', 'lessons-50', 'Bookworm', 'Complete 50 lessons.', 'book', 50, F => F.lessons);
cnt('learn', 'course', 'Graduate', 'Finish a whole course: the openings, the middlegame or the endgame.', 'cap', F => F.course.of, F => F.course.n, {n:null, sub:F => F.course.title});

cnt('vx', 'vx-1', 'Off the Beaten Path', 'Win a variant against the computer.', 'dice', 1, F => F.vx.length);
cnt('vx', 'vx-5', 'Variety Show', 'Win 5 different variants against the computer.', 'dice', 5, F => F.vx.length);
cnt('vx', 'vx-20', 'Rule Bender', 'Win 20 different variants against the computer.', 'dice', 20, F => F.vx.length);
def('vx', 'go', 'Go Getter', 'Finish a game of Go.', 'stones', {test:F => F.go});
def('vx', 'vx-friend', 'Couch Rivals', 'Play a variant with a friend on one device.', 'duo', {test:F => F.vxFriend});

cnt('online', 'on-1', 'Online Debut', 'Play your first online game.', 'globe', 1, F => F.onPlayed);
cnt('online', 'on-win', 'Net Gain', 'Win an online game.', 'laurel', 1, F => F.onWon);
cnt('online', 'on-10', 'Online Ace', 'Win 10 online games.', 'laurel', 10, F => F.onWon);

cnt('prog', 'lvl-5', 'Climber', 'Reach level 5.', 'chevrons', 5, F => F.lvl, {bar:false});
cnt('prog', 'lvl-10', 'High Ground', 'Reach level 10.', 'chevrons', 10, F => F.lvl, {bar:false});
cnt('prog', 'lvl-20', 'Summit', 'Reach level 20.', 'chevrons', 20, F => F.lvl, {bar:false});
cnt('prog', 'saved-25', 'Archivist', 'Save 25 games to Your games.', 'archive', 25, F => F.saved);
def('prog', 'export', 'Scribe', 'Download a game as PGN from Your games.', 'quill', {test:F => F.exported});

const DEF = Object.fromEntries(DEFS.map(b => [b.id, b]));
const needOf = (b, F) => typeof b.need === 'function' ? b.need(F) : b.need;
DEFS.forEach(b => { if (!b.test && b.val) b.test = F => { const n = needOf(b, F); return n > 0 && b.val(F) >= n; }; });
const tierOf = (b, v) => { let t = 0; for (const x of b.tiers || []) if (v >= x) t = x; return t; };
/* an unlocked tiered badge shows its tier on the medal from the second tier up */
const tierView = (b, F) => { if (!b.tiers || !U[b.id]) return b; const t = tierOf(b, b.val(F)); return t > b.tiers[0] ? Object.assign({}, b, {n:t}) : b; };

/* ---------- state ---------- */
const C0 = () => ({moved:false, anyWin:false, wins:0, winGids:[], sfBest:0, best:0, bots:[], vx:[], go:false, vxFriend:false,
  onPlayed:0, onWon:0, onGids:[], tabs:[], saved:0, exported:false, solved:0, clean:0, lessons:0, lvl:1, streak:0, rooks:0, rookKeys:[]});
const CAP = k => k.endsWith('Gids') ? 60 : k === 'rookKeys' ? 1500 : 400;
const A = {unlocked:{}, counters:C0(), seen:0};
let U = A.unlocked, C = A.counters;
const num = v => Number.isFinite(+v) && +v > 0 ? +v : 0;
const strs = (a, cap) => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && x.length < 80))].slice(0, cap) : [];
function mergeC(dst, src){
  if (!src || typeof src !== 'object') return dst;
  for (const k in dst) {
    const a = dst[k], b = src[k];
    if (typeof a === 'boolean') dst[k] = a || b === true;
    else if (typeof a === 'number') dst[k] = Math.max(a, num(b));
    else if (Array.isArray(a)) dst[k] = strs([...a, ...strs(b, CAP(k))], CAP(k));
  }
  if (Array.isArray(dst.rookKeys)) dst.rooks = Math.max(dst.rooks || 0, dst.rookKeys.length);
  return dst;
}
function mergeU(dst, src){
  if (src && typeof src === 'object') for (const k in src) if (DEF[k] && num(src[k]) && (!dst[k] || num(src[k]) < dst[k])) dst[k] = num(src[k]);
  return dst;
}
function load(){
  const s = store.get(KEY, null) || {};
  A.unlocked = mergeU({}, s.unlocked); A.counters = mergeC(C0(), s.counters); A.seen = num(s.seen);
  U = A.unlocked; C = A.counters;
}
/* merges with what is stored (another tab may have unlocked something) before writing */
function persist(){
  const s = store.get(KEY, null);
  if (s && typeof s === 'object') { mergeU(U, s.unlocked); mergeC(C, s.counters); A.seen = Math.max(A.seen, num(s.seen)); }
  store.set(KEY, {v:1, unlocked:U, counters:C, seen:A.seen});
}
const addTo = (k, v) => { if (v && !C[k].includes(v)) C[k].push(String(v)); };

/* ---------- facts from the rest of the site ---------- */
const solvedG = g => g === 'clean' || g === 'helped';
const puzById = id => PUZ.find(p => p.id === id);
const mateEnd = p => !!p && Array.isArray(p.sol) && p.sol.length > 0 && /#$/.test(p.sol[p.sol.length - 1]);   // a mate in 1 (sol.length 1) or any puzzle that ends in mate
function gamesList(){
  try { if (window.HX && HX.load) return HX.load(); } catch(e){}
  const v = store.get('ch.games', []); return Array.isArray(v) ? v.filter(g => g && typeof g === 'object') : [];
}
const isLocal = (mode, opp) => mode === 'online' && /same device/i.test(String(opp || ''));
function course(done){
  let best = {n:0, of:1, title:'', f:-1};
  for (const k in COURSES) {
    const L = COURSES[k].list || [], n = L.filter(l => done[l.id]).length, f = L.length ? n / L.length : 0;
    if (f > best.f) best = {n, of:L.length, title:COURSES[k].title, f};
  }
  return best;
}
function facts(){
  const prog = (typeof S === 'object' && S && S.prog) || {};
  let solved = 0, clean = 0;
  for (const k in prog) { if (solvedG(prog[k])) solved++; if (prog[k] === 'clean') clean++; }
  const done = (typeof OP === 'object' && OP && OP.done) || {};
  C.solved = Math.max(C.solved, solved); C.clean = Math.max(C.clean, clean);
  C.lessons = Math.max(C.lessons, Object.keys(done).filter(k => done[k]).length);
  try { C.lvl = Math.max(C.lvl, levelInfo(XP.total).lvl); } catch(e){}
  let dd = null; try { dd = window.DAILY && DAILY.state ? DAILY.state() : null; } catch(e){}
  const ds = store.get('ch.daily', null);
  C.streak = Math.max(C.streak, num(dd && dd.best), num(dd && dd.streak), num(ds && ds.best));
  C.saved = Math.max(C.saved, gamesList().filter(g => g.m !== 'import').length);
  return Object.assign({}, C, {course:course(done)});
}

/* ---------- one finished game: n is normalised from a live game:end or a saved ch.games record ---------- */
function replay(n){
  try {
    const is960 = n.n960 != null, g = is960 ? new G960(+n.n960) : new Chess(n.startFen || undefined);
    for (const s of n.moves) if (!(is960 ? g.move(s) : g.move(s, {sloppy:true}))) return null;
    return g;
  } catch(e){ return null; }
}
/* a knight's mate where every square next to the mated king holds one of its own pieces */
function smothered(n){
  const last = n.moves[n.moves.length - 1] || '';
  if (!/#$/.test(last) || !(/^N/.test(last) || /=N/.test(last))) return false;
  const g = replay(n) || n.live;
  try {
    if (!g || !g.in_checkmate()) return false;
    const h = g.history({verbose:true}), m = h[h.length - 1];
    if (!m || !(m.piece === 'n' || m.promotion === 'n')) return false;
    const side = g.turn(), F = 'abcdefgh';
    let ks = null;
    for (let f = 0; f < 8 && !ks; f++) for (let r = 1; r <= 8; r++) { const p = g.get(F[f] + r); if (p && p.type === 'k' && p.color === side) { ks = [f, r]; break; } }
    if (!ks) return false;
    for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
      const f = ks[0] + df, r = ks[1] + dr;
      if ((!df && !dr) || f < 0 || f > 7 || r < 1 || r > 8) continue;
      const p = g.get(F[f] + r); if (!p || p.color !== side) return false;
    }
    return true;
  } catch(e){ return false; }
}
function game(n, st){
  const out = [];
  if (!n || !['win', 'loss', 'draw'].includes(n.result)) return out;
  if (n.moves.length) C.moved = true;
  if (n.local || n.result !== 'win') return out;
  C.anyWin = true;
  const pv = n.mode === 'play' || n.mode === 'var';
  if (!pv && n.mode !== 'online') return out;
  const mine = n.user === 'b' ? Math.floor(n.moves.length / 2) : Math.ceil(n.moves.length / 2);
  if (mine >= 1 && mine <= 20) out.push('quick-20');
  if (n.tc) { out.push('tc-win'); if (+n.tc.base < 180) out.push('bullet'); if (n.msLeft != null && n.msLeft < 5000) out.push('photo'); }
  if (n.reason === 'time') out.push('flag');
  if (pv && !n.bot && n.elo) C.sfBest = Math.max(C.sfBest, n.elo);
  if (n.bot && n.bot.id) addTo('bots', n.bot.id);
  const r = n.bot ? n.bot.rating : pv ? n.elo : null;
  if (r) { if (st.best && r >= st.best + 300) out.push('underdog'); st.best = Math.max(st.best || 0, r); }
  if (n.reason === 'checkmate') {
    const last = n.moves[n.moves.length - 1] || '';
    out.push('mate1');
    if (/=[QRBN]/.test(last)) out.push('promo-mate');
    if (/^O-O/.test(last)) out.push('castle-mate');
    if (smothered(n)) out.push('smothered');
  }
  return out;
}
function vxGame(v, r){
  if (!v || typeof v !== 'object') return;
  C.moved = true;
  if (v.id === 'go') C.go = true;
  if (v.opp === 'friend') C.vxFriend = true;
  if (r === 'win') { C.anyWin = true; if (v.opp === 'cpu' && v.id) addTo('vx', String(v.id)); }
}
const tcOk = tc => tc && +tc.base > 0 ? {base:+tc.base, inc:+tc.inc || 0} : null;
function fromEvent(d){
  const m = d.mode || 'play', pv = m === 'play' || m === 'var', mineNow = pv && typeof PL === 'object' && PL && d.gid && PL.gid === d.gid;
  let msLeft = typeof d.msLeft === 'number' ? d.msLeft : null;
  try { if (msLeft == null && mineNow && d.tc && PL.clk) msLeft = PL.clk.remaining(PL.user); } catch(e){}
  return {gid:String(d.gid || ''), mode:m, result:d.result, reason:d.reason || '', user:d.user === 'b' ? 'b' : 'w', elo:num(d.elo),
    bot:d.bot && d.bot.id ? {id:String(d.bot.id), group:d.bot.group, rating:num(d.bot.rating)} : null, tc:tcOk(d.tc),
    moves:(Array.isArray(d.moves) ? d.moves : []).slice(0, 1200).map(String), n960:d.n960 != null ? d.n960 : null, startFen:d.startFen || null,
    local:d.local === true || isLocal(m, d.opponent), vsBot:d.bot === true || d.opponentType === 'bot', msLeft, live:mineNow ? PL.G : null};
}
function fromRecord(g){
  return {gid:g.id, mode:g.m, result:g.r, reason:g.why || '', user:g.u === 'b' ? 'b' : 'w', elo:num(g.oe),
    bot:g.bot && g.bot.id ? {id:String(g.bot.id), group:g.bot.g, rating:num(g.oe)} : null, tc:tcOk(g.tc),
    moves:typeof g.mv === 'string' && g.mv ? g.mv.split(' ') : [], n960:g.n != null ? g.n : null, startFen:g.sf || null,
    local:isLocal(g.m, g.on), vsBot:g.ot === 'bot', msLeft:null, live:null};
}
/* everything already saved, oldest game first; returns ids earned by single games and puzzles */
function scan(){
  const ids = [], st = {best:0}, L = gamesList();
  let wins = 0, onP = 0, onW = 0;
  for (let i = L.length - 1; i >= 0; i--) {
    const g = L[i]; if (!g || g.m === 'import') continue;
    if (g.m === 'vx') { vxGame(g.vx, g.r); continue; }
    const n = fromRecord(g); ids.push(...game(n, st));
    if (n.local || !['win', 'loss', 'draw'].includes(n.result)) continue;
    if (n.result === 'win' && ['play', 'var', 'online'].includes(n.mode)) wins++;
    if (n.mode === 'online' && !n.vsBot) { onP++; if (n.result === 'win') onW++; }
  }
  C.wins = Math.max(C.wins, wins); C.onPlayed = Math.max(C.onPlayed, onP); C.onWon = Math.max(C.onWon, onW); C.best = Math.max(C.best, st.best);
  const prog = (typeof S === 'object' && S && S.prog) || {};
  if (Object.keys(prog).some(id => solvedG(prog[id]) && mateEnd(puzById(id)))) ids.push('mate1');
  const pl = store.get('dm.play', null);
  if (pl && Array.isArray(pl.moves) && pl.moves.length > (pl.user === 'b' ? 1 : 0)) C.moved = true;
  return ids;
}

/* ---------- unlocking ---------- */
let booted = false;
function grant(ids, how){
  const now = Date.now(), fresh = [];
  [...new Set(ids)].filter(id => DEF[id] && !U[id]).sort((x, y) => DEFS.indexOf(DEF[x]) - DEFS.indexOf(DEF[y])).forEach(id => { U[id] = now; fresh.push(id); });
  persist();
  if (fresh.length) {
    if (how === 'live') fresh.forEach(id => Q.push({id}));
    pump(); renderAll();
  }
  return fresh;
}
function check(how = 'live', extra = []){
  const F = facts();
  return grant(extra.concat(DEFS.filter(b => !U[b.id] && b.test && b.test(F)).map(b => b.id)), how);
}

/* ---------- medallions: a ring in the category colour, a glyph inside; unique gradient ids per drawing ---------- */
let uid = 0;
const pieceAt = (t, x, y, s) => svgFor('classic', 'w', t).replace(/^<svg\s/, `<svg x="${x}" y="${y}" width="${s}" height="${s}" `);
function medal(b, cls = ''){
  const c = colOf(b), p = 'achg' + (++uid), lt = mix(c, '#FFFFFF', .42), dk = mix(c, '#000000', .5), G = mix(c, '#FFFFFF', .22), D = '#0E1116';
  const pill = b.n != null, k = pill ? 1.5 : 1.75, o = pill ? [30, 20] : [27, 27];
  let inner = '';
  if (b.g && b.g.bot) {
    const bt = b.g.bot, mono = String(bt.monogram || bt.name.slice(0, 2)).slice(0, 3), ink = lightHex(bt.color) ? '#0B0D10' : '#FFFFFF';
    inner = `<circle cx="48" cy="40" r="21.5" fill="${esc(bt.color)}" stroke="${lt}" stroke-width="1.6"/>`
      + `<text x="48" y="${mono.length > 2 ? 46.8 : 48.5}" text-anchor="middle" font-size="${mono.length > 2 ? 18 : 23}" font-weight="700" fill="${ink}">${esc(mono)}</text>`
      + `<circle cx="48" cy="73.5" r="13" fill="${dk}" stroke="${lt}" stroke-width="1.5"/><g transform="translate(38.4 63.9) scale(.8)">${GL[MARK[bt.group]](G, dk)}</g>`;
  } else if (b.g && b.g.piece) {
    const s = pill ? 40 : 50;
    inner = pieceAt(b.g.piece, 48 - s / 2, pill ? 19 : 22, s);
  } else inner = `<g transform="translate(${o[0]} ${o[1]}) scale(${k})">${GL[b.g](G, D)}</g>`;
  if (pill) {
    const t = String(b.n), w = 16 + 8.6 * t.length;
    inner += `<rect x="${48 - w / 2}" y="63" width="${w}" height="21" rx="10.5" fill="${dk}" stroke="${lt}" stroke-width="1.5"/><text x="48" y="78.6" text-anchor="middle" font-size="15" font-weight="700" fill="#FFFFFF">${t}</text>`;
  }
  return `<svg class="achm ${cls}" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><defs>`
    + `<linearGradient id="${p}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lt}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${dk}"/></linearGradient>`
    + `<radialGradient id="${p}f" cx=".5" cy=".32" r=".78"><stop offset="0" stop-color="#28303A"/><stop offset="1" stop-color="#0C0F13"/></radialGradient></defs>`
    + `<circle cx="48" cy="48" r="45" fill="url(#${p}r)"/><circle cx="48" cy="48" r="38.5" fill="url(#${p}f)"/>`
    + `<circle cx="48" cy="48" r="35" fill="none" stroke="${c}" stroke-opacity=".38" stroke-width="1.2"/>`
    + `<path d="M8.8 33.7A41.8 41.8 0 0 1 87.2 33.7" fill="none" stroke="#FFFFFF" stroke-opacity=".28" stroke-width="2.4" stroke-linecap="round"/>`
    + inner + `</svg>`;
}

/* ---------- toasts: one at a time; a burst of 4+ shows the first, then the rest in one card ---------- */
const Q = [];
let cur = null, burst = 0;
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };
function pump(){
  if (cur || !Q.length || !booted) return;
  let it = Q.shift();
  if (!it.sum && burst >= 1 && Q.length >= 2) it = {sum:[it.id, ...Q.splice(0).flatMap(x => x.sum || [x.id])], more:true};
  burst++;
  const el = document.createElement('div');
  el.className = 'toast big ach-toast';
  if (it.sum) {
    const ids = it.sum.filter(id => DEF[id]), n = ids.length;
    const stack = ids.slice(0, 3).map(id => `<span class="ach-st">${medal(DEF[id])}</span>`).join('');
    const names = ids.map(id => DEF[id].name);
    el.innerHTML = it.more
      ? `<span class="ach-tm ach-stack">${stack}</span><span class="ach-tx"><small>Badges unlocked</small><b>${n} more badges</b><span>${esc(names.join(', '))}</span></span>`
      : `<span class="ach-tm ach-stack">${stack}</span><span class="ach-tx"><small>Badges</small><b>${n === 1 ? "You've already earned a badge!" : `You've already earned ${n} badges!`}</b><span>${n === 1 ? esc(names[0]) + '. ' : ''}See them all under Badges.</span></span>`;
    el.style.setProperty('--ac', 'var(--accent)');
    if (it.more) ids.forEach(id => LX.emit('achievement', {id, name:DEF[id].name}));
  } else {
    const b = DEF[it.id], t = it.tier;
    el.style.setProperty('--ac', colOf(b));
    el.innerHTML = t ? `<span class="ach-tm">${medal(Object.assign({}, b, {n:t}))}</span><span class="ach-tx"><small>New badge tier</small><b>${esc(b.name)} · ${fmtN(t)}</b><span>${esc(b.tierLine ? b.tierLine(t) : b.desc)}</span></span>`
      : `<span class="ach-tm">${medal(b)}</span><span class="ach-tx"><small>Badge unlocked</small><b>${esc(b.name)}</b><span>${esc(b.toast || b.desc)}</span></span>`;
    LX.emit('achievement', {id:b.id, name:b.name, tier:t || null});
  }
  el.dataset.ach = it.sum ? it.sum.join(' ') : it.id;
  cur = el; $('toasts').appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => { el.remove(); cur = null; if (!Q.length) burst = 0; setTimeout(pump, Q.length ? GAP : 0); }, still() ? 0 : 320);
  }, it.sum ? DUR + 900 : DUR);
}

/* ---------- the Badges page ---------- */
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="14.6" r="5.6"/><path d="M8.6 10.3 6.2 3h4l1.8 3.6L13.8 3h4l-2.4 7.3"/><path d="m12 12.2.8 1.6 1.7.3-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.3z" fill="currentColor" stroke-width="1"/></svg>';
const FILT = [['all', 'All'], ['on', 'Unlocked'], ['off', 'Locked']];
let filt = 'all', seenAt = 0;
const page = document.createElement('section');
page.className = 'rank ach'; page.id = 'ach'; page.hidden = true; page.setAttribute('aria-labelledby', 'ach-h');
page.innerHTML = `<div class="ih"><h2 id="ach-h">Badges</h2><span class="lbl2">Saved in this browser</span></div>
  <div class="ach-sum" id="ach-sum"></div>
  <div class="chips ach-filt" role="group" aria-label="Show badges" id="ach-filt"></div>
  <div id="ach-cats"></div>`;
($('games') || $('rank')).insertAdjacentElement('afterend', page);

const fmtDate = t => { try { return new Date(t).toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric'}); } catch(e){ return ''; } };
const isoDate = t => { try { return new Date(t).toISOString().slice(0, 10); } catch(e){ return ''; } };
function prog(b, F){
  if (!b.val) return null;
  const need = needOf(b, F); if (!(need > 1) || b.bar === false) return null;
  return {n:Math.min(b.val(F), need), need};
}
function tierCard(b, F){
  const on = !!U[b.id], fresh = on && U[b.id] > seenAt, v = b.val(F), t = tierOf(b, v), i = b.tiers.indexOf(t), next = b.tiers[i + 1];
  let st = `<span class="sr">Locked</span>`;
  if (on) st = `<span class="achc-s">Tier ${i + 1} of ${b.tiers.length}<span class="sr">, first unlocked</span> · <time datetime="${isoDate(U[b.id])}">${fmtDate(U[b.id])}</time></span>`
    + (next ? `<span class="achc-p"><span class="bar" role="progressbar" aria-label="${esc(b.name)}: progress to the next tier" aria-valuemin="0" aria-valuemax="${next}" aria-valuenow="${v}"><i style="width:${Math.round(v / next * 100)}%"></i></span><span class="achc-pn">${fmtN(v)} / ${fmtN(next)} for the next tier</span></span>`
      : `<span class="achc-pn">Top tier, ${fmtN(v)} found</span>`);
  return `<li class="achc ${on ? 'on' : 'off'}${fresh ? ' fresh' : ''}" data-ach="${b.id}" style="--c:${colOf(b)}">
    <span class="achc-m">${medal(tierView(b, F))}${fresh ? '<span class="achc-new">New</span>' : ''}</span>
    <span class="achc-t"><span class="achc-n">${esc(b.name)}</span><span class="achc-d">${esc(b.desc)}</span>${st}</span></li>`;
}
function card(b, F){
  if (b.tiers) return tierCard(b, F);
  const on = !!U[b.id], fresh = on && U[b.id] > seenAt, pr = on ? null : prog(b, F), sub = b.sub && !on ? b.sub(F) : '';
  const st = on ? `<span class="achc-s"><span class="sr">Unlocked </span><time datetime="${isoDate(U[b.id])}">${fmtDate(U[b.id])}</time></span>`
    : pr ? `<span class="achc-p"><span class="bar" role="progressbar" aria-label="${esc(b.name)} progress" aria-valuemin="0" aria-valuemax="${pr.need}" aria-valuenow="${pr.n}"><i style="width:${Math.round(pr.n / pr.need * 100)}%"></i></span><span class="achc-pn">${pr.n} / ${pr.need}${sub ? ` · ${esc(sub)}` : ''}</span></span>`
    : `<span class="sr">Locked</span>`;
  return `<li class="achc ${on ? 'on' : 'off'}${fresh ? ' fresh' : ''}" data-ach="${b.id}" style="--c:${colOf(b)}">
    <span class="achc-m">${medal(b)}${fresh ? '<span class="achc-new">New</span>' : ''}</span>
    <span class="achc-t"><span class="achc-n">${esc(b.name)}</span><span class="achc-d">${esc(b.desc)}</span>${st}</span></li>`;
}
function ring(n, of){
  const r = 50, L = 2 * Math.PI * r, f = of ? n / of : 0;
  return `<svg class="ach-ring" viewBox="0 0 120 120" role="img" aria-label="${n} of ${of} badges unlocked">
    <circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--line)" stroke-width="10"/>
    <circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(L * f).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 60 60)"${f ? '' : ' opacity="0"'}/>
    <text x="60" y="62" text-anchor="middle" font-size="34" font-weight="700" fill="var(--ink)">${n}</text>
    <text x="60" y="84" text-anchor="middle" font-size="15" fill="var(--muted)">of ${of}</text></svg>`;
}
const latest = k => Object.keys(U).filter(id => DEF[id]).sort((a, b) => U[b] - U[a] || DEFS.indexOf(DEF[b]) - DEFS.indexOf(DEF[a])).slice(0, k).map(id => DEF[id]);
function closest(F){
  let best = null, bf = 0;
  DEFS.forEach(b => { if (U[b.id]) return; const p = prog(b, F); if (p && p.n > 0 && p.n / p.need > bf) { bf = p.n / p.need; best = {b, p}; } });
  return best;
}
function renderPage(){
  if (page.hidden && mode !== 'ach') return;
  const F = facts(), on = DEFS.filter(b => U[b.id]).length, all = DEFS.length, last = latest(1)[0], near = closest(F);
  $('ach-sum').innerHTML = `<div class="ach-sum-l">${ring(on, all)}<div class="ach-sum-t"><b>${on} of ${all} badges</b>
      <span>${on ? (on === all ? 'Every badge earned. Remarkable.' : `${Math.round(on / all * 100)}% of the collection, in ${CATS.length} categories.`) : 'Play, solve and learn to start your collection.'}</span>
      ${near ? `<span class="ach-near">Closest: <b>${esc(near.b.name)}</b> <span class="nw">${near.p.n} / ${near.p.need}</span></span>` : ''}</div></div>
    ${last ? `<div class="ach-last"><span class="ach-lm">${medal(tierView(last, F), 'big')}</span><span class="ach-lt"><small>Latest</small><b>${esc(last.name)}</b><span>${fmtDate(U[last.id])}</span></span></div>` : ''}`;
  const count = k => k === 'all' ? all : k === 'on' ? on : all - on;
  $('ach-filt').innerHTML = FILT.map(([k, l]) => `<button type="button" data-af="${k}" aria-pressed="${filt === k}">${l} <i>${count(k)}</i></button>`).join('');
  const keep = b => filt === 'all' || (filt === 'on') === !!U[b.id];
  const html = CATS.map(([k, name]) => {
    const L = DEFS.filter(b => b.cat === k), shown = L.filter(keep); if (!shown.length) return '';
    return `<section class="ach-cat" aria-labelledby="ach-c-${k}"><div class="ach-ch"><h3 id="ach-c-${k}"><i style="--c:${CAT[k].c}" aria-hidden="true"></i>${esc(name)}</h3>
      <span class="lbl2">${L.filter(b => U[b.id]).length} / ${L.length}</span></div><ul class="ach-grid">${shown.map(b => card(b, F)).join('')}</ul></section>`;
  }).join('');
  $('ach-cats').innerHTML = html || `<p class="ach-empty lbl2">${filt === 'on' ? 'No badges yet. Win a game, solve a puzzle or finish a lesson to earn your first.' : 'Every badge is unlocked.'}</p>`;
}
$('ach-filt').addEventListener('click', e => {
  const b = e.target.closest('[data-af]'); if (!b) return;
  filt = b.dataset.af; renderPage();
  const nb = $('ach-filt').querySelector(`[data-af="${filt}"]`); if (nb) nb.focus();
});

/* ---------- Home: the latest three, under the daily puzzle ---------- */
const home = document.createElement('div');
home.className = 'achh'; home.id = 'ach-home'; home.setAttribute('role', 'region'); home.setAttribute('aria-labelledby', 'ach-home-h');
function placeHome(){
  const d = $('daily'), side = document.querySelector('#home .hsec.side');
  if (d && d.parentNode) { if (d.nextElementSibling !== home) d.after(home); }
  else if (side && side.firstElementChild !== home) side.prepend(home);
}
function renderRow(){
  const L = latest(3), on = DEFS.filter(b => U[b.id]).length;
  home.innerHTML = `<div class="achh-h"><h3 id="ach-home-h">Badges</h3><span class="lbl2">${on} / ${DEFS.length}</span></div>
    <div class="achh-card">${L.length ? `<ul class="achh-row">${L.map(b => `<li style="--c:${colOf(b)}"><span class="achh-m">${medal(tierView(b, C))}</span><span class="achh-n">${esc(b.name)}</span></li>`).join('')}</ul>`
      : '<p class="achh-none">Win a game, solve a puzzle or finish a lesson to earn your first badge.</p>'}
    <button class="achh-all" type="button" data-go="ach">See all badges <span aria-hidden="true">→</span></button></div>`;
}
function renderAll(){ renderRow(); if (mode === 'ach') renderPage(); }

/* ---------- events ---------- */
const live = fn => d => { if (!booted) return; try { fn(d || {}); } catch(e){ console.error('[ach]', e); } };
LX.on('game:end', live(d => {
  const n = fromEvent(d), ids = game(n, C);
  if (!n.local && n.result === 'win' && ['play', 'var', 'online'].includes(n.mode) && n.gid && !C.winGids.includes(n.gid)) { C.wins++; C.winGids = [n.gid, ...C.winGids].slice(0, 60); }
  if (n.mode === 'online' && !n.local && !n.vsBot && n.gid && ['win', 'loss', 'draw'].includes(n.result) && !C.onGids.includes(n.gid)) {
    C.onPlayed++; if (n.result === 'win') C.onWon++; C.onGids = [n.gid, ...C.onGids].slice(0, 60);
  }
  check('live', ids);
}));
LX.on('vx:end', live(d => { vxGame(d, d.result); check(); }));
LX.on('puzzle:done', live(d => { check('live', solvedG(d.grade) && mateEnd(puzById(d.id)) ? ['mate1'] : []); }));
LX.on('play:move', live(d => { if (d.by === 'user' && !C.moved) { C.moved = true; check(); } }));
LX.on('board:move', live(d => { if (d.mine && !d.back && (d.mode === 'vx' || d.mode === 'online') && !C.moved) { C.moved = true; check(); } }));
LX.on('lesson:done', live(() => check()));
LX.on('xp', live(() => check()));
LX.on('daily:solved', live(d => { C.streak = Math.max(C.streak, num(d.streak), num(d.best)); check(); }));
LX.on('history:export', live(() => { C.exported = true; check(); }));
/* Game Review finished: count brilliant rook sacrifices by your side, keyed by the moves that led to each one */
const rkey = s => { let a = 2166136261, h = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); h = (Math.imul(h, 31) + c) | 0; } return (a >>> 0).toString(36) + '.' + (h >>> 0).toString(36); };
LX.on('review:done', live(d => {
  const u = d.u, R = DEF.rooook; if ((u !== 'w' && u !== 'b') || !Array.isArray(d.moves) || !R) return;
  const before = C.rooks; let path = String(d.fen0 || '');
  for (const m of d.moves) {
    if (!m || typeof m !== 'object') continue;
    path += ' ' + String(m.san || '');
    if (m.color === u && m.cls === 'brilliant' && m.piece === 'r') { const k = rkey(path); if (!C.rookKeys.includes(k) && C.rookKeys.length < CAP('rookKeys')) { C.rookKeys.push(k); C.rooks++; } }
  }
  if (C.rooks === before) return;
  const had = !!U.rooook, t0 = tierOf(R, before), t1 = tierOf(R, C.rooks);
  check('live');
  if (had && t1 > t0) { Q.push({id:'rooook', tier:t1}); pump(); }
  renderAll();
}));
LX.on('mode', live(({mode:m}) => {
  addTo('tabs', m === 'var' ? 'vx' : m);
  if (m === 'home') { placeHome(); renderRow(); }
  check();
}));
(() => { try { const q = matchMedia('(max-width:900px)'); q.addEventListener('change', placeHome); } catch(e){} })();

LX.page('ach', {el:'ach', stage:false, nav:{label:'Badges', icon:ICON}, enter(){ seenAt = A.seen; addTo('tabs', 'ach'); renderPage(); }, leave(){ A.seen = Date.now(); persist(); }});

LX.boot(() => {
  load();
  const before = new Set(Object.keys(U));
  const fresh = check('quiet', scan()).filter(id => !before.has(id));
  booted = true;
  placeHome(); renderRow();
  if (fresh.length) setTimeout(() => { Q.unshift({sum:fresh}); pump(); }, 700);
});

/* test and integration hooks */
window.ACH = {defs:DEFS, cats:CATS, state:() => JSON.parse(JSON.stringify(A)), facts, medal, check, queue:() => Q.length + (cur ? 1 : 0), rooks:() => C.rooks, tiers:ROOK_TIERS,
  smothered:moves => smothered({moves, n960:null, startFen:null, live:null})};

/* ---------- styles ---------- */
const css = `
.achm{display:block;width:100%;height:100%;overflow:visible}
.achm text{font-family:var(--hand)}
.ach-toast{display:flex;align-items:center;gap:12px;padding:10px 16px 10px 10px;max-width:min(430px,calc(100vw - 32px));border-color:var(--ac,var(--gold));box-shadow:0 12px 28px rgba(0,0,0,.14)}
.ach-tm{position:relative;flex:none;width:64px;height:64px;border-radius:50%;overflow:hidden}
.ach-tm>.achm{animation:ach-pop .65s cubic-bezier(.2,1.5,.4,1) both}
.ach-tm::after{content:'';position:absolute;inset:0;border-radius:50%;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.6) 48%,transparent 62%);transform:translateX(-130%);animation:ach-shine 1s .5s ease-out both;pointer-events:none}
.ach-tm.ach-stack{width:auto;min-width:64px;display:flex;overflow:visible;border-radius:0}
.ach-tm.ach-stack::after{display:none}
.ach-st{width:52px;height:52px;flex:none;border-radius:50%;box-shadow:0 0 0 3px var(--surface)}
.ach-st+.ach-st{margin-left:-22px}
.ach-tx{display:flex;flex-direction:column;min-width:0;line-height:1.2}
.ach-tx small{font-size:13px;font-weight:600;letter-spacing:0;text-transform:none;color:color-mix(in srgb,var(--ac,var(--gold)) 45%,var(--ink))}
.ach-tx b{font-size:20px;font-weight:600;line-height:1.15;color:var(--ink2)}
.ach-tx span{font-size:16px;color:var(--muted);line-height:1.3;margin-top:2px}
.toast.ach-toast.out{opacity:0;transform:translateY(12px);transition:opacity .3s ease,transform .3s ease}
@keyframes ach-pop{0%{transform:scale(.3) rotate(-30deg);opacity:0}55%{transform:scale(1.14) rotate(5deg);opacity:1}100%{transform:none;opacity:1}}
@keyframes ach-shine{to{transform:translateX(130%)}}
.ach .ih .lbl2{white-space:nowrap}
.ach-sum{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px 24px;padding:16px 18px;border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;background:radial-gradient(120% 160% at 0% 0%,var(--gold-soft),transparent 55%),var(--surface)}
.ach-sum-l{display:flex;align-items:center;gap:16px;min-width:0;flex:1 1 300px}
.ach-ring{width:112px;height:112px;flex:none}
.ach-ring text{font-family:var(--hand)}
.ach-sum-t{display:flex;flex-direction:column;gap:4px;min-width:0}
.ach-sum-t>b{font-size:26px;font-weight:600;line-height:1.1;color:var(--ink2)}
.ach-sum-t>span{font-size:17px;color:var(--muted);line-height:1.3}
.ach-near b{color:var(--ink);font-weight:600}
.ach-near .nw{white-space:nowrap;font-variant-numeric:tabular-nums}
.ach-last{display:flex;align-items:center;gap:14px;min-width:0}
.ach-lm{width:96px;height:96px;flex:none;filter:drop-shadow(0 4px 0 rgba(0,0,0,.12))}
.ach-lt{display:flex;flex-direction:column;line-height:1.2;min-width:0}
.ach-lt small{font-size:13px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--gold-tx)}
.ach-lt b{font-size:21px;font-weight:600}
.ach-lt span{font-size:16px;color:var(--muted)}
.ach-filt{margin:2px 0 0}
.ach-cat{margin-top:14px}
.ach-ch{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 12px;padding-bottom:8px;border-bottom:1px solid var(--line)}
.ach-ch h3{margin:0;font-size:1.6rem;line-height:1.1;display:flex;align-items:center;gap:10px}
.ach-ch h3 i{width:12px;height:12px;border-radius:50%;background:var(--c);box-shadow:0 0 0 3px color-mix(in srgb,var(--c) 25%,transparent)}
.ach-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
.achc{display:flex;align-items:center;gap:14px;min-width:0;padding:12px 14px;border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;background:var(--surface)}
.achc.on{border-color:color-mix(in srgb,var(--c) 55%,var(--line));background:linear-gradient(135deg,color-mix(in srgb,var(--c) 16%,transparent),transparent 62%),var(--surface)}
.achc-m{position:relative;width:64px;height:64px;flex:none}
.achc.off .achc-m{filter:grayscale(1);opacity:.42}
.achc-t{display:flex;flex-direction:column;gap:3px;min-width:0;line-height:1.25}
.achc-n{font-size:18px;font-weight:600;color:var(--ink2);display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;overflow-wrap:anywhere}
.achc.off .achc-n{color:color-mix(in srgb,var(--ink) 78%,var(--muted))}
.achc-d{font-size:16px;color:var(--muted)}
.achc-s{font-size:15px;color:color-mix(in srgb,var(--c) 45%,var(--ink))}
.achc-new{position:absolute;left:50%;top:-8px;transform:translateX(-50%);font-size:11px;font-weight:600;line-height:17px;letter-spacing:0;text-transform:none;padding:0 7px;border-radius:5px;background:var(--green);color:var(--green-ink);box-shadow:0 0 0 2px var(--surface)}
.achc-p{display:flex;align-items:center;gap:8px;margin-top:2px;min-width:0}
.achc-p .bar{flex:1 1 auto;min-width:40px;max-width:150px;height:10px;border-radius:999px;background:var(--line);overflow:hidden}
.achc-p .bar i{display:block;height:100%;border-radius:999px;background:var(--c)}
.achc-p .bar i::after{display:none}
.achc-pn{font-size:14px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.achc.fresh .achc-m>.achm{animation:ach-pop .6s cubic-bezier(.2,1.5,.4,1) both}
.ach-empty{margin:8px 0}
#home .hsec.side>#ach-home{margin-bottom:22px}
@media (min-width:901px) and (max-height:860px){#home .hsec.side{position:static}}
.achh{display:flex;flex-direction:column}
.achh-h{display:flex;align-items:baseline;justify-content:space-between;gap:0 12px}
.achh-h h3{margin:0 0 10px;font-size:1.7rem;line-height:1.1}
.achh-card{background:var(--surface);border:1px solid var(--line);border-bottom-width:1px;border-radius:8px;padding:14px 16px 8px;display:flex;flex-direction:column;gap:8px}
.achh-row{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.achh-row li{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;text-align:center}
.achh-m{width:56px;height:56px}
.achh-n{font-size:14px;font-weight:500;line-height:1.2;max-width:100%;overflow-wrap:anywhere}
.achh-none{margin:0;font-size:16px;color:var(--muted)}
.achh-all{align-self:flex-start;min-height:44px;padding:4px 2px;border:0;background:none;color:var(--blue-tx);font-size:16px;font-weight:500;cursor:pointer;border-radius:8px}
.achh-all:hover{text-decoration:underline}
@media (max-width:700px){.ach-filt button{min-height:44px;padding:4px 14px}}
@media (max-width:520px){.ach-sum{padding:14px}.ach-ring{width:88px;height:88px}.ach-sum-t>b{font-size:22px}.ach-grid{grid-template-columns:minmax(0,1fr)}.ach-last{flex:1 1 100%}.ach-lm{width:72px;height:72px}}
@media (max-width:360px){.ach-sum-l{flex-basis:100%}.ach-ring{width:76px;height:76px}.ach-sum-t>b{font-size:20px}.ach-sum-t>span{font-size:15px}.ach-filt button{padding:4px 10px;font-size:15px}.achc{gap:10px;padding:10px}.achc-m{width:52px;height:52px}.achc-n{font-size:18px}.ach-sum-l{gap:12px}.achh-card{padding:12px 12px 6px}.ach-tm{width:52px;height:52px}.ach-tx b{font-size:20px}}
@media (prefers-reduced-motion:reduce){.ach-tm>.achm,.achc.fresh .achc-m>.achm{animation:none}.ach-tm::after{display:none}.toast.ach-toast{animation:none}.toast.ach-toast.out{transition:none}}`;
if (!$('ft-achievements-css')) document.head.insertAdjacentHTML('beforeend', `<style id="ft-achievements-css">${css}</style>`);
})();
