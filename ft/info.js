/* ================= Info page (#info): the rulebook, every source and credit, and the note about the AI voices =================
   [data-info] on any button that opens the page picks the part: rules (the default), credits, voices, bots. */
(() => {
'use strict';
const $ = id => document.getElementById(id), LAWS = 'https://handbook.fide.com/chapter/E012023';
const a = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;

/* Our own wording of the FIDE Laws of Chess in force from 1 January 2023; the second item names the article it comes from. */
const BOOK = [
  ['The game', [
    ['Two players move in turn on one board. White always makes the first move.', '1.1–1.2'],
    ['You win by checkmate: you attack the other king and no legal move can save it. A king is never actually captured.', '1.4'],
    ['You may never leave your own king under attack, or move it onto an attacked square.', '1.4.1, 3.9'],
    ['If neither player could ever give checkmate, the game is a draw at once.', '1.5, 5.2.2']]],
  ['Board and setup', [
    ['The board has 64 squares, eight by eight, light and dark in turn. Each player has a light square in the corner nearest their right hand.', '2.1'],
    ['Each side starts with a king, a queen, two rooks, two bishops, two knights and eight pawns.', '2.2'],
    ['On the row nearest you, from the outside in, stand rook, knight, bishop on both sides. The queen goes on the middle square of her own colour and the king beside her. The pawns fill the row in front.', '2.3'],
    ['The eight columns are called files, a to h. The eight rows are called ranks, 1 to 8, counted from White’s side.', '2.4']],
    [['The starting position', '', {pcs:Object.assign({}, ...[...'abcdefgh'].map((f, i) => ({[f + 1]:'w' + 'rnbqkbnr'[i], [f + 2]:'wp', [f + 7]:'bp', [f + 8]:'b' + 'rnbqkbnr'[i]})))}]]],
  ['How the pieces move', [
    ['No piece may land on a square that already holds one of its own colour. Landing on an enemy piece captures it, and it leaves the board.', '3.1'],
    ['The bishop moves any distance along a diagonal.', '3.2'], ['The rook moves any distance along a file or a rank.', '3.3'], ['The queen moves any distance along a file, a rank or a diagonal.', '3.4'],
    ['Bishops, rooks and queens may not jump over anything.', '3.5'],
    ['The knight goes two squares along a file or rank and one square to the side. Pieces in between don’t matter.', '3.6'],
    ['The king moves one square in any direction. He can also castle.', '3.8']]],
  ['Pawns', [
    ['A pawn moves one square straight ahead onto an empty square. On its first move it may go two, if both squares are empty.', '3.7.1–3.7.2'],
    ['It captures one square diagonally ahead, and only there.', '3.7.3'],
    ['En passant: when an enemy pawn has just moved two squares and stands beside yours, you may capture it as if it had moved only one. You can do this only on your very next move.', '3.7.3.1'],
    ['Promotion: a pawn that reaches the last rank is replaced, in the same move, by a queen, rook, bishop or knight of its colour. You may choose any of the four, even if you still have all your pieces, and the new piece works at once.', '3.7.3.3–3.7.3.5']],
    [['En passant', 'Black’s pawn went from d7 to d5. White takes it by moving from e5 to d6.', {pcs:{e5:'wp', d5:'bp'}, dots:['d6'], rings:['d5'], hl:['d7']}], ['Promotion', 'The pawn steps onto e8 and becomes a new piece.', {pcs:{e7:'wp'}, dots:['e8']}]]],
  ['Castling', [
    ['The king moves two squares towards one of his rooks, and that rook goes to the square he crossed. It counts as one king move.', '3.8.2'],
    ['You lose the right to castle for good once the king has moved, or with a rook that has moved.', '3.8.2.1'],
    ['You can’t castle right now while the king is in check, while the square he crosses or lands on is attacked, or while any piece stands between king and rook.', '3.8.2.2'],
    ['The rook itself may be attacked, and on the long side the rook may pass over an attacked square. Only the king’s squares count.', '3.8.2.2']],
    [['Castling', 'The king on e1 may go to g1 or c1.', {pcs:{e1:'wk', a1:'wr', h1:'wr'}, dots:['c1', 'g1'], hl:['e1']}]]],
  ['Check and checkmate', [
    ['A king is in check when an enemy piece attacks him. It’s still check if that piece could not move without exposing its own king.', '3.9.1'],
    ['You must get out of check at once: move the king, block the line, or capture the attacker.', '3.9.2'],
    ['If none of the three works, it’s checkmate and the game is over.', '5.1.1']],
    [['Checkmate', 'The rook attacks along the back rank, and Black’s own pawns shut the king in.', {pcs:{g8:'bk', f7:'bp', g7:'bp', h7:'bp', e8:'wr', g1:'wk'}, rings:['g8']}]]],
  ['Touching and moving', [
    ['Move each piece with one hand.', '4.1'],
    ['To straighten pieces on their squares, wait until it’s your turn and first say “I adjust” or “j’adoube”.', '4.2'],
    ['If you touch one of your pieces on purpose, you must move it. If you touch an enemy piece, you must capture it. This holds only when a legal move allows it.', '4.3, 4.5'],
    ['To castle, touch the king first. If you touch the rook first, you can’t castle on that move.', '4.4'],
    ['Once you let go of a piece on a legal square, the move stands.', '4.7'],
    ['If your opponent broke one of these rules, say so before you touch a piece yourself. After that it’s too late.', '4.8']]],
  ['Winning and losing', [
    ['Checkmate wins.', '5.1.1'], ['Giving up is called resigning, and it loses the game.', '5.1.2'],
    ['If your time runs out before you have made the moves you owe, you lose.', '6.9'],
    ['There’s one exception for resigning and for time: if the other side could not checkmate by any possible series of legal moves, the game is a draw.', '5.1.2, 6.9'],
    ['A win counts one point, a draw half a point and a loss nothing, unless the event says otherwise.', '10.1']]],
  ['Draws', [
    ['Stalemate: the player to move has no legal move and isn’t in check.', '5.2.1'],
    ['Dead position: no series of legal moves could lead to checkmate for either side, for example king against king.', '5.2.2'],
    ['Agreement: make your move, offer the draw, then press the clock. The offer stands until your opponent accepts it, says no or touches a piece to move it. An event may forbid draw offers.', '5.2.3, 9.1'],
    ['Three times: you may claim a draw when the same position is about to appear, or has just appeared, for at least the third time. The same player must be to move, with the same moves possible, including castling and en passant.', '9.2'],
    ['Fifty moves: you may claim a draw when each side has made 50 moves in a row without a capture or a pawn move.', '9.3'],
    ['You claim on your own move, before you touch a piece. A wrong claim gives your opponent two extra minutes.', '9.4–9.5'],
    ['Five times, or 75 moves each: the same situations end the game without a claim. If the last move gave checkmate, the checkmate counts.', '9.6']],
    [['Stalemate', 'Black to move. The king isn’t attacked, but every square around him is.', {pcs:{h8:'bk', g6:'wq', c1:'wk'}, dots:['g8', 'g7', 'h7']}]]],
  ['The clock', [
    ['You finish a move by pressing your clock, with the same hand you moved with.', '6.2.1, 6.2.3'],
    ['The time limit, and any extra seconds for each move, are fixed before the game.', '6.3'],
    ['White’s clock starts at the time set for the round.', '6.6'],
    ['The event decides how late you may arrive. If it says nothing, you have to be there at the start.', '6.7'],
    ['You may stop both clocks only to call the arbiter, the official who looks after the games.', '6.11']]],
  ['Mistakes', [
    ['An illegal move is taken back to the last correct position, and you must then make a legal move with the same piece if there is one.', '7.5.1'],
    ['Your first illegal move gives your opponent two extra minutes. Your second one loses the game, or draws it if your opponent could never checkmate.', '7.5.5'],
    ['Pressing the clock without moving, or using two hands for one move, counts as an illegal move.', '7.5.3–7.5.4'],
    ['If the pieces were set up wrongly at the start, the game is cancelled and played again.', '7.2.1'],
    ['If the colours were mixed up, you start again when fewer than ten moves have been made. After that the game goes on.', '7.3'],
    ['Knock a piece over and you put it back on your own time.', '7.4']]],
  ['Writing the moves down', [
    ['In a long game both players write down every move as they go, never in advance.', '8.1'],
    ['With less than five minutes left you may stop writing, unless you get at least 30 extra seconds for each move.', '8.4'],
    ['Write the piece’s letter and the square it goes to: Nf3, Be5. K is the king, Q the queen, R a rook, B a bishop and N a knight. Pawns have no letter: e4.', 'C.1–C.8'],
    ['An x shows a capture: Bxe5. A pawn capture starts with the file it came from: dxe5.', 'C.9'],
    ['When two pieces of a kind can reach the same square, add the file or rank one comes from: Rad1, N5f3.', 'C.10'],
    ['O-O is castling on the short side and O-O-O on the long side. Add + for check, # for checkmate and the new piece’s letter for a promotion: e8=Q. The Laws write zeros and no equals sign, which means the same.', 'C.11–C.13']]],
  ['At the board', [
    ['Nothing you do may distract or annoy your opponent, and that includes repeated draw offers.', '11.5'],
    ['No notes, no advice from anyone and no analysing on another board while you play.', '11.3.1'],
    ['Phones and other devices stay out of the playing area. If one is found on you, you lose, unless the event sets a milder penalty.', '11.3.2'],
    ['Spectators don’t speak about a game in progress. If they notice something, they tell only the arbiter.', '12.7'],
    ['You may ask the arbiter to explain a rule, and you may appeal a decision.', '11.9–11.10'],
    ['An arbiter can warn a player, change the clocks or the score, declare a game lost, or exclude a player.', '12.9']]],
  ['Rapid and blitz', [
    ['Rapid gives each player more than 10 and less than 60 minutes. Blitz gives 10 minutes or less. Extra seconds are counted as if the game lasted 60 moves.', 'A.1, B.1'],
    ['You don’t have to write the moves down.', 'A.2'],
    ['Where a long game gives two extra minutes as a penalty, rapid and blitz give one.', 'A.3, B.3'],
    ['Without enough arbiters, an illegal move has to be pointed out before the next move is made. Otherwise it stands.', 'A.5.2']]],
  ['Chess960', [
    ['The pawns start where they always do. The pieces behind them are placed at random, with the king somewhere between the rooks and the bishops on opposite colours. Black mirrors White.', 'Guidelines II.2'],
    ['After castling, king and rook stand where they would in normal chess: g1 and f1, or c1 and d1. The rest of the castling rules stay the same.', 'Guidelines II.3']]],
  ['On this site', [
    ['You can only make legal moves here, so there are no penalties for illegal ones, and touching a piece doesn’t bind you.', ''],
    ['A third repetition and the 50-move rule end the game by themselves. Over the board, a player has to claim them.', ''],
    ['The 130 variants have their own rules. Each one shows them before you start.', '']]]
];

const P = document.createElement('section'); P.id = 'info-pg'; P.className = 'infopg'; P.hidden = true; P.setAttribute('aria-labelledby', 'if-h'); $('about').after(P);
const PARTS = [['rules', 'Rulebook'], ['credits', 'Sources and credits'], ['voices', 'AI voices']];
let part = 'rules', built = {};
P.innerHTML = `<div class="ih"><h2 id="if-h">Info</h2><button class="btn" type="button" data-go="about">About Lucena Chess</button></div><div class="seg if-seg" role="group" aria-label="Parts of this page">${PARTS.map(([k, t]) => `<button type="button" data-ifp="${k}" aria-pressed="false">${t}</button>`).join('')}</div>${PARTS.map(([k]) => `<div id="if-${k}" hidden></div>`).join('')}`;

const rules = () => `<div class="if-book"><nav class="if-toc" aria-label="Rulebook contents"><ol>${BOOK.map((s, i) => `<li><button type="button" data-ifs="${i + 1}"><i>${i + 1}</i>${s[0]}</button></li>`).join('')}</ol></nav>
  <div class="if-main"><p class="if-lead">All the rules of chess, in our own words. The small numbers are the articles of the ${a(LAWS, 'FIDE Laws of Chess')} (in force from 1 January 2023) each rule comes from. If the two ever differ, the Laws are right.</p>
  ${BOOK.map(([t, r, d], i) => `<section id="rb-${i + 1}" tabindex="-1"><h3><i>${i + 1}</i>${t}</h3><ol>${r.map(([x, n], k) => `<li><span class="n">${i + 1}.${k + 1}</span><p>${x}${n ? ` <small>${n}</small>` : ''}</p></li>`).join('')}</ol>${d ? `<div class="if-d">${d.map(([n, c, b]) => `<figure>${htBoard(b, n + ' diagram')}<figcaption><b>${n}</b>${c ? ' ' + c : ''}</figcaption></figure>`).join('')}</div>` : ''}</section>`).join('')}
  <div class="if-go"><button class="btn primary" type="button" data-go="basics">Learn by playing</button></div></div></div>`;

const list = L => `<ul>${L.map(x => `<li>${x}</li>`).join('')}</ul>`, sec = (id, t, h) => `<section id="if-c-${id}" tabindex="-1"><h3>${t}</h3>${h}</section>`;
const fold = (t, n, h) => `<details><summary>${t} <span>${n}</span></summary>${h}</details>`;
function credits(){
  const f = FEED, out = {}; f.articles.forEach(x => { const k = x.outlet === 'ECU' ? 'European Chess Union' : x.outlet; (out[k] = out[k] || []).push(x); });
  const L = PARTS_VOICE();
  return `<div class="if-cr">`
  + sec('rules', 'Rules', `<p>${a(LAWS, 'FIDE Laws of Chess')}, International Chess Federation, in force from 1 January 2023. Our rulebook and How to play are summaries in our own words.</p>`)
  + sec('games', 'Games, puzzles and lessons', list([`Games in the Classics: ${a('https://www.chessgames.com', 'chessgames.com')}`, `Other puzzle games: the ${a('https://database.lichess.org/#broadcasts', 'Lichess broadcast archive')}, from classical games between players rated 2600 or more`, `Every position is replayed from the full game and every solution is checked with Stockfish. The solutions are the moves actually played, except one Classics puzzle that asks for the win both players missed.`, 'Opening names and codes follow the usual ECO classification. The lessons are written for this site.', 'Fun facts are well-known chess history, retold in our own words. They don’t have a source listed one by one.', 'The rules of the variants are described in our own words. Where one says “house rules”, we simplified it.']))
  + sec('news', 'News, videos, rankings and tournaments', `<p>Every story and video links to the original. Headlines and videos belong to the people who made them. Rankings come from the ${a('https://ratings.fide.com', 'FIDE rating lists')} (${esc(f.fideList)}) and tournaments from the ${a('https://calendar.fide.com', 'FIDE calendar')}.</p>`
    + fold('Stories on Home', NEWS.length, list(NEWS.map(n => `${esc(n.author)}, ${a(n.url, n.title)}, ${esc(n.outlet)}, ${esc(n.date)}`)))
    + Object.keys(out).sort((x, y) => out[y].length - out[x].length).map(k => fold('Articles from ' + esc(k), out[k].length, list(out[k].map(x => a(x.url, x.title))))).join('')
    + fold('Videos on YouTube', f.videos.length, list(f.videos.map(v => `${a('https://www.youtube.com/watch?v=' + v.id, v.title)}`))))
  + sec('about', 'About Lucena: the man and the position', list([...$('about').querySelectorAll('details li')].map(n => n.innerHTML)))
  + sec('bots', 'The bots', `<p>The celebrity bots are fan-made characters inspired by each person’s public personality. They are not affiliated with or endorsed by the people named, their teams, Formula 1 or the NBA, and everything they say is invented for fun. Each one plays at the rating shown.</p><p>The athletes are anime characters drawn and animated for this site. No photos of them are used, and their clothes carry only colours and numbers.</p><p>The philosophers’ lines are written for this site too. Only lines in quotation marks are things they really wrote.</p>`
    + `<p>Their faces and hair are drawn by code written for this site. Their bodies are posed from the ${a('https://github.com/makehumancommunity/mpfb2', 'MakeHuman')} body model by the MakeHuman community (${a('https://creativecommons.org/publicdomain/zero/1.0/', 'CC0')}).</p>`)
  + sec('art', 'Pieces, pictures and lettering', list([`Classic pieces by ${a('https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces', 'Colin M.L. Burnett')}, ${a('https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 3.0')}`, 'The racing team sets are unofficial fan designs in each team’s colours. Teams and their names belong to their owners.', 'The coaches, the athletes, the philosophers’ portraits, the skins, the 3D pieces and the other pictures were made for this site.', 'Sounds and the letter notes on Home are made by the page itself, with no recordings.', ...(window.NY && NY.on ? ['New Year: the scenes with fireworks light, party hats, kagami mochi and daruma were modelled for this site, and the fireworks and confetti are drawn by the page. The tune is Auld Lang Syne (traditional Scottish melody, public domain), played by the page.'] : []), `Logo lettering drawn from ${a('https://fonts.google.com/specimen/UnifrakturCook', 'UnifrakturCook')} by j. ‘mach’ wust and Peter Wiegel, ${a('https://openfontlicense.org', 'SIL Open Font License 1.1')}`, `Text in ${a('https://fonts.google.com/specimen/Hanken+Grotesk', 'Hanken Grotesk')} by Alfredo Marco Pradil, SIL Open Font License 1.1`]))
  + sec('code', 'Software', list([`${a('https://github.com/official-stockfish/Stockfish', 'Stockfish')}, the chess engine, by the Stockfish developers, ${a('https://www.gnu.org/licenses/gpl-3.0.html', 'GNU GPL version 3')}. It runs in your browser through ${a('https://github.com/nmrugg/stockfish.js', 'Stockfish.js')}.`, `${a('https://github.com/jhlywa/chess.js', 'chess.js')} by Jeff Hlywa, BSD licence`, ...L.map(x => x[1]), 'Move labels and accuracy in Game review follow the common win-percentage method and are estimates.'])) + '</div>';
}
/* one entry for each voice model in use: [name, HTML] */
const PARTS_VOICE = () => [['Chatterbox Turbo', `${a('https://huggingface.co/ResembleAI/chatterbox-turbo', 'Chatterbox Turbo')} by Resemble AI, MIT licence, which speaks for the coaches and the bots`], ['Chatterbox Multilingual', `${a('https://huggingface.co/ResembleAI/chatterbox', 'Chatterbox Multilingual')} by Resemble AI, MIT licence, which speaks for two of the racing drivers`], ['Parler-TTS', `${a('https://huggingface.co/parler-tts/parler-tts-mini-v1.1', 'Parler-TTS Mini')} and ${a('https://huggingface.co/parler-tts/parler-tts-mini-multilingual-v1.1', 'Parler-TTS Mini Multilingual')}, Apache License 2.0, which invented how they sound from a written description`], ['Kokoro-82M', `${a('https://huggingface.co/hexgrad/Kokoro-82M', 'Kokoro-82M')} by hexgrad, ${a('https://www.apache.org/licenses/LICENSE-2.0', 'Apache License 2.0')}, which speaks for the announcer and gave Rui Hachimura’s bot its starting voice`]];
const voices = () => `<div class="if-cr"><section><h3>The voices are made with AI</h3><p>Every voice you hear on this site is made by a computer. Nobody recorded these lines, and no real person’s voice was copied.</p>${list(['The five coaches are invented characters with invented voices.', 'The bots named after living athletes don’t use, copy or imitate their voices. Their voices were made up for this site from a written description, with an accent chosen to suit where each player comes from.', 'Nobody knows what Socrates, Aristotle and Nietzsche sounded like. Any voice they have here is a guess for fun.', 'The words are written for this site. The people named never said them.'])}<p>They were made with these voice models:</p>${list(PARTS_VOICE().map(x => x[1]))}<p>The coach and bot recordings also carry a mark you can’t hear, which lets software recognise them as AI-made.</p><p>You can turn the coach’s voice off with the speaker beside their name, and every sound in Settings.</p><div class="if-go"><button class="btn" type="button" data-go="set">Open Settings</button></div></section></div>`;

function open(k, id){
  part = k; PARTS.forEach(([p]) => { $('if-' + p).hidden = p !== k; });
  P.querySelectorAll('[data-ifp]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ifp === k));
  const look = SET.board + SET.pieces; if (k === 'rules' && built.look !== look) { built.rules = false; built.look = look; }
  if (!built[k]) { $('if-' + k).innerHTML = k === 'rules' ? rules() : k === 'credits' ? credits() : voices(); built[k] = true; if (k === 'rules') watch(); }
  if (id) requestAnimationFrame(() => { const n = $(id); if (n) { n.scrollIntoView({block:'start', behavior:'auto'}); n.focus({preventScroll:true}); } });
}
function watch(){   // the contents list follows the page
  if (!window.IntersectionObserver) return; const B = [...P.querySelectorAll('.if-toc button')], seen = new Set();
  const io = new IntersectionObserver(E => { E.forEach(e => { const i = +e.target.id.slice(3); e.isIntersecting ? seen.add(i) : seen.delete(i); }); if (seen.size) { const m = Math.min(...seen); B.forEach((b, i) => i + 1 === m ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); } }, {rootMargin:'-90px 0px -60% 0px'});
  P.querySelectorAll('.if-main>section').forEach(s => io.observe(s));
}
let want = null;
document.addEventListener('click', e => { const b = e.target.closest('[data-info]'); if (b) want = b.dataset.info; }, true);
P.addEventListener('click', e => {
  const p = e.target.closest('[data-ifp]'); if (p) { open(p.dataset.ifp); return; }
  const s = e.target.closest('[data-ifs]'); if (s) { const n = $('rb-' + s.dataset.ifs); n.scrollIntoView({block:'start', behavior:motionOff() ? 'auto' : 'smooth'}); n.focus({preventScroll:true}); }
});
LX.page('info', {el:'info-pg', stage:false, nav:{label:'Info'}, enter(){ const w = want; want = null; if (w === 'voices' || w === 'credits' || w === 'rules') open(w); else if (w) open('credits', 'if-c-' + w); else open(part); }});
window.INFO = {BOOK, open};
document.head.appendChild(Object.assign(document.createElement('style'), {textContent:`
.infopg{display:flex;flex-direction:column;gap:18px;max-width:1120px}.infopg[hidden]{display:none}.infopg .ih{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 16px}
.if-seg{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:640px}.if-seg button{min-height:48px;font-size:16px}
.if-book{display:grid;grid-template-columns:230px minmax(0,1fr);gap:36px;align-items:start;margin-top:8px}
.if-toc{position:sticky;top:24px}.if-toc ol{list-style:none;margin:0;padding:0}.if-toc button{display:flex;gap:10px;width:100%;min-height:36px;padding:6px 0;border:0;background:none;color:var(--muted);font-size:16px;text-align:left;cursor:pointer;transition:color .15s}.if-toc i,.if-main h3 i{font-style:normal;color:var(--faint);min-width:1.5em;font-variant-numeric:tabular-nums}.if-toc button:hover,.if-toc [aria-current]{color:var(--ink)}
.if-lead{margin:0 0 10px;color:var(--ink2);font-size:18px;line-height:1.55;max-width:46em}
.if-main section,.if-cr section{padding:26px 0 8px;scroll-margin-top:24px;outline:0}.if-main section+section,.if-cr section+section{border-top:1px solid var(--line);margin-top:18px}
.if-main h3,.if-cr h3{display:flex;gap:10px;margin:0 0 14px;font-size:1.6rem;font-weight:500;letter-spacing:-.03em;line-height:1.2}
.if-main section ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}.if-main section li{display:grid;grid-template-columns:3.1em minmax(0,1fr)}.if-main .n{color:var(--muted);font-size:15px;line-height:1.7;font-variant-numeric:tabular-nums}.if-main li p{margin:0;font-size:17px;line-height:1.55;max-width:44em}.if-main small{margin-left:6px;font-size:12.5px;color:var(--muted);white-space:nowrap}
.if-d{display:flex;flex-wrap:wrap;gap:16px 28px;margin:18px 0 6px 3.1em}.if-d figure{margin:0;width:200px}.if-d .hboard{width:200px;height:200px}.if-d figcaption{margin-top:8px;font-size:14px;line-height:1.45;color:var(--muted)}.if-d b{color:var(--ink);font-weight:500}.if-d figcaption b::after{content:"."}.if-d figcaption b:last-child::after{content:""}
.if-go{margin:22px 0 0}.if-go .btn{min-height:50px;font-size:17px}
.if-cr{max-width:800px}.if-cr p{margin:0 0 12px;font-size:17px;line-height:1.55}.if-cr ul{margin:0 0 12px;padding:0 0 0 20px;font-size:16px;line-height:1.55}.if-cr li{margin:0 0 6px;overflow-wrap:anywhere}.if-cr a,.if-lead a{color:inherit;text-underline-offset:3px}
.if-cr details{border-top:1px solid var(--rule)}.if-cr summary{min-height:46px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;font-size:16px;list-style:none}.if-cr summary::-webkit-details-marker{display:none}.if-cr summary span{color:var(--muted);font-variant-numeric:tabular-nums}.if-cr summary:hover{color:var(--blue-tx)}.if-cr details[open]>ul{padding-bottom:10px}
@media (max-width:900px){.if-book{grid-template-columns:minmax(0,1fr);gap:18px}.if-toc{position:static;border:1px solid var(--line);border-radius:8px;padding:8px 14px}.if-toc ol{columns:2;column-gap:14px}.if-toc li{break-inside:avoid}.if-toc button{min-height:44px;align-items:center;font-size:15px;line-height:1.25}.if-toc [aria-current]{color:var(--muted)}.if-main section,.if-cr section{scroll-margin-top:76px}}
@media (max-width:520px){.if-seg{grid-template-columns:1fr 1fr 1fr}.if-seg button{font-size:14px;padding:4px 6px;line-height:1.2}.if-main section li{grid-template-columns:2.7em minmax(0,1fr)}.if-d{margin-left:0;gap:16px}.if-d figure{width:calc(50% - 8px)}.if-d .hboard{width:100%;height:auto;aspect-ratio:1}}`}));
})();
