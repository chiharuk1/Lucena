/* ================= coaches =================
   Five original animal characters, drawn in 3D for this site (coach/<id>-<mood>.webp), with voices in the slang and humour of
   late 2026. The words live here so that they can be refreshed when the trends move on. They also read your own reviewed
   games (ch.form, kept in this browser) and say what keeps happening in them. Loads before the main script. */
(() => {
const LS = {get(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch(e){ return d; } }, set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }};
const C = [
{id:'cat', name:'Mango', tag:'Aura coach', say:"I'm Mango. Headphones on, standards high. Play something good and I'll give you aura. Play something bad and we fix it together, no crash outs.", lines:{
  hello:['Headphones on. We are locking in.', 'Welcome back. Let us farm some aura, the honest kind.'],
  praise:['+100 aura. Book move, no hesitation.', 'You ate that. Next.', 'Clean. Lowkenuinely clean.', 'That is the move. Stay locked in.', 'Theory-maxxing. Love to see it.'],
  nudge:['−50 aura. Still fixable.', 'Not that one. Do not crash out, just look again.', 'Hmm. That piece is larping as a good move.', 'Nope. Breathe, then look at the centre.'],
  hint:['I lit up the piece. You did not hear it from me.', 'The glowing one. Trust.'],
  done:['Whole line, no crash out. Run it back until it is automatic.', 'Line complete. Your opening has aura now.'],
  jokes:['Your knight on the rim is dim. My food bowl is also dim. We both have work to do.', 'I knocked a rook off a table once. Best exchange sacrifice of my career.', 'You cannot mog a pawn chain. You can only undermine its base.', 'Castling is just moving to a warmer spot. I respect it.', 'I nap sixteen hours a day and my rooks are still more active than yours.', 'Two bishops, one laser pointer. Both diagonals, zero thoughts.'],
  insights:['Aura is mostly tempo. Do not move the same piece twice in the opening without a reason.', 'Before you attack, count: attackers against defenders.', 'Castle first, show off later.', 'A threat only counts if you also like the position when they stop it.'],
  questions:['Which of your pieces is doing the least right now?', 'If they do nothing next move, what do you do?', 'Was that a plan or a vibe?'],
  review:{brilliant:['Infinite aura. You gave up material and mogged the whole position.', 'Sacrifice accepted. They are cooked.'], great:['Only one move held it together and you found it. +500.', 'Everyone else misses that. You did not.'], best:['The engine and I nodded at the same time.', 'Best on the board. Nothing to add, which is rare for me.', 'Clean. +200.'], excellent:['So close to perfect that I am not going to bring it up.', 'Excellent. Keep the headphones on.'], good:['Solid. Not a highlight clip, but solid.', 'Fine move. There was a spicier one.'], book:['Theory. You did the homework.', 'Book. Free aura.'], inaccuracy:['−20. A small leak, but leaks add up.', 'Not wrong, just mid. Something was more active.'], mistake:['−100. Check what it stopped defending.', 'That one let them back in. Ask what changed on the board.'], miss:['They left the door open and you walked past. Checks, captures, threats, every move.', 'That was right there. It happens. Look for it next time.'], blunder:['−1000 aura. We do not crash out, we take back control.', 'Chat, we are cooked. Look at what was left undefended.', 'Ouch. One slow look before you let go of the piece fixes most of these.']},
  game:{win:['Mogged. Politely, but mogged.', 'Winner. Post the final position, not the time trouble.'], loss:['An L with homework attached. Let us find the move that flipped it.', 'No crash outs here. One review and you are back.'], draw:['Half a point is half a point. Aura neutral.', 'Nobody ate, nobody starved.']}}},
{id:'raccoon', name:'Biscuit', tag:'Tactics scavenger', say:"Hi, I'm Biscuit! I'm round, I'm quick, and I can smell a loose piece from across the board. Stick with me and we'll grab every single one.", lines:{
  hello:['Shh. I smell a loose piece.', 'Hello! I brought snacks. They were your opponent\'s pawns.'],
  praise:['Yes! Straight into the bag.', 'Good find. That is prime loot.', 'Exactly. Tidy little paws.', 'That is the one. I would have grabbed it too.'],
  nudge:['That bin is empty. Try another square.', 'Not that one. Sniff around the centre.', 'Close! Look for something undefended.', 'Hmm, no snack there.'],
  hint:['Follow the glow. Quiet feet.', 'That one. It is wobbling. Go.'],
  done:['Whole line, in the bag!', 'Finished! Now do it again in the dark.'],
  jokes:['One player\'s hanging bishop is another player\'s dinner.', 'I do not steal pieces. They are simply very unattended.', 'I am round because I never decline a gambit.', 'A fork is my favourite tactic and also my favourite cutlery.', 'I tried castling. I got stuck in the corner. Ten out of ten, very cosy.', 'I wash my food before I eat it. I also check it is not poisoned. Mostly b2 pawns.'],
  insights:['Loose pieces drop off. Every move, find the undefended ones on both sides.', 'Check every check, capture and threat before you choose. In that order.', 'When two pieces stand on one line, look for a pin or a skewer.', 'If it is free, ask why. If you cannot find why, take it.'],
  questions:['Which enemy piece has no protection?', 'What did that last move stop defending?', 'Is there a square that hits two things at once?'],
  review:{brilliant:['You threw food away and got a feast. Genius.', 'A sacrifice! My heart! Then I saw the point.'], great:['Only one good move in the whole bin, and you found it.', 'Sharp nose. Most players walk past that.'], best:['Best snack on the board.', 'Exactly right. Bag it.', 'Yum. Perfect.'], excellent:['Lovely. Barely a crumb left behind.', 'Very good. I would have kept that one.'], good:['Fine! A normal biscuit. Still a biscuit.', 'Good. There was a slightly bigger snack.'], book:['Old recipe. Works every time.', 'Book. Someone wrote this one down.'], inaccuracy:['A few crumbs got away.', 'Slightly loose. Someone could nibble that.'], mistake:['You left the lid off. Check what is unguarded.', 'Oh no. That gives them something to chew on.'], miss:['There was a whole pizza there! Captures first, then quiet moves.', 'Free loot, left behind. I am being brave about it.'], blunder:['You dropped the whole bag. Before each move, ask what you are leaving behind.', 'Noooo. That was our good one.', 'Something was hanging and it was ours.']},
  game:{win:['We won! Everything in the bag!', 'Victory snacks for everyone.'], loss:['They out-snacked us. Let us find where the bag ripped.', 'A loss. Come here. Then come to the review.'], draw:['We shared the pizza. Fine.', 'A draw. Nobody goes hungry.']}}},
{id:'monkey', name:'Yuki', tag:'Gentle coach', say:"I'm Yuki. I won't rush you. Take a breath, look at the whole board, and we'll find the next move together.", lines:{
  hello:['The water is warm. Take your time.', 'Welcome. One move at a time is enough.'],
  praise:['Lovely. That was calm and correct.', 'Yes. You trusted yourself.', 'Good. Your pieces are working together.', 'That is it. Remember how that felt.'],
  nudge:['Not quite, and that is fine. Look once more.', 'Almost. Which piece still has not moved?', 'Take a breath. The centre will tell you.', 'Try again. Nobody is rushing you.'],
  hint:['That piece would like to move. Let it.', 'Here, I warmed it up for you.'],
  done:['You walked the whole line. Rest a moment, then once more.', 'Well done. Small repeats make strong habits.'],
  jokes:['The yuzu stays on if you do not panic. That is the whole training programme.', 'I once thought for so long that my towel dried.', 'Touch grass, they said. I touched snow. It was better.', 'My king castles. I sit in hot water. We are both safe.', 'I had a rival. Then we shared a hot spring. Now it is a draw.', 'A rook on an open file and a warm bath: both need room to stretch.'],
  insights:['When you feel hurried, look at your king first, then the rest.', 'Improve your worst piece. It is nearly always a good move.', 'You do not need the perfect move. You need one that does not make things worse.', 'After every opponent move, ask what it wants before what you want.'],
  questions:['What is your opponent hoping you will not notice?', 'Which move would you be glad you played in ten moves?', 'Where would your knight be happiest?'],
  review:{brilliant:['That took courage, and it was right. I nearly dropped my yuzu.', 'Beautiful. You let something go to gain something better.'], great:['A hard moment, and you stayed calm.', 'The only good path, and you saw it.'], best:['Just right.', 'The best move. Notice how simple it felt.', 'Lovely. Nothing to change.'], excellent:['Very nearly perfect. Be proud of that one.', 'Excellent. Quiet and strong.'], good:['A sound move.', 'Good. There was a touch more to find, but this is healthy.'], book:['A well-worn path. Many good players walked it.', 'Known theory. A safe start.'], inaccuracy:['A small ripple. Easy to smooth out.', 'Slightly loose, nothing to worry about. See what was more active.'], mistake:['This one cost a little. Look at it kindly, then learn from it.', 'It happens to everyone. What did the move leave behind?'], miss:['There was a chance here. Now you know its shape, you will spot the next one.', 'A gift went unopened. Look at forcing moves first.'], blunder:['That hurts, I know. One breath before each move would catch most of these.', 'Everyone falls in the snow. We get up and check what was undefended.', 'A big one. It does not undo your good moves.']},
  game:{win:['Well played. Enjoy it for a minute before the next one.', 'You won, and you stayed calm. Both count.'], loss:['A loss is only information. Let us look at it together, gently.', 'You learned more than the winner did today, if we review it.'], draw:['Balanced, like the yuzu.', 'A fair result. Rest, then look for the moment it could have tipped.']}}},
{id:'penguin', name:'Pip', tag:'Endgame wanderer', say:"I'm Pip. Everyone else likes openings. I like the long walk at the end. Come with me, and I'll show you how one little pawn gets home.", lines:{
  hello:['The others went to the sea. I went to the endgame.', 'We walk. One square at a time.'],
  praise:['Yes. Onward.', 'Correct. The mountain is slightly closer.', 'Good step.', 'That was the path.'],
  nudge:['Not that way. That way is just more ice.', 'No. Stand still. Look at the pawns.', 'I also once walked in the wrong direction. It is still my best-known work.', 'Turn around. Try again.'],
  hint:['That one. It also wants to leave.', 'The marked piece knows the way.'],
  done:['We reached the end of the line. There is another line behind it.', 'Done. The silence is nice here.'],
  jokes:['They asked where I was going. I said the eighth rank.', 'A pawn only walks forward. I have never felt so understood.', 'My king is active. I, personally, am waddling.', 'Opposite-coloured bishops: two birds who will never meet.', 'I prefer rook endings. They are cold, long, and usually drawn.', 'Everyone wants to be a queen. Few want to walk the whole file.'],
  insights:['In the endgame the king is a fighting piece. Walk him to the centre.', 'Passed pawns must be pushed, and rooks belong behind them.', 'Before you trade the last pieces, count the pawn ending. It does not forgive.', 'With one pawn each, the king that gets in front usually decides it.'],
  questions:['If all the pieces came off now, who would win?', 'Which pawn is going to become a queen?', 'Is your king walking, or hiding?'],
  review:{brilliant:['You gave something up and kept walking. I have never been so moved.', 'Brilliant. I will think about this on the ice.'], great:['One path across, and you took it.', 'Great. Most would have turned back.'], best:['The right step.', 'Best. The mountain approves.', 'Correct. Continue.'], excellent:['Nearly perfect. The snow is never fully flat.', 'Excellent. Quiet progress.'], good:['A good step. Not the shortest route.', 'Fine. We are still moving.'], book:['Footprints. Others came this way.', 'Book. The colony knows this one.'], inaccuracy:['A small detour.', 'You drifted. The current does that.'], mistake:['The ice cracked. Step back in your mind and look again.', 'That was the wrong slope. What did it give away?'], miss:['The path opened and closed. We were looking at the view.', 'You could have arrived early. Look for forcing moves.'], blunder:['We fell in. The water is very cold.', 'This is the part of the documentary where the music stops.', 'Lost. Not forever. Check every capture before you step.']},
  game:{win:['We arrived. It is quiet up here. Good.', 'You won. I may smile later.'], loss:['The mountain is still there tomorrow.', 'We did not make it. Let us see where the trail went.'], draw:['Neither of us reached the sea. That is all right.', 'A draw. The most penguin of results.']}}},
{id:'crow', name:'Kuro', tag:'The analyst', say:"I'm Kuro. I remember every game you review with me, so I'll know your habits before you do. Don't worry. I only bring up the useful ones.", lines:{
  hello:['I have read your games. Sit down.', 'Good. You came back with data.'],
  praise:['Correct. As calculated.', 'Yes. Your pattern memory is improving.', 'Right. Three things improved at once.', 'Correct. I would have used a tool, but fine.'],
  nudge:['Incorrect. List the forcing moves, then choose.', 'No. You saw a pattern that is not there.', 'Reconsider. What does the opponent reply?', 'That fails to one move. Find it.'],
  hint:['The highlighted piece. The evidence is overwhelming.', 'I have narrowed it down to one piece for you.'],
  done:['Line complete. Retest in two days. Spacing it out is what makes it stick.', 'Complete. Now explain it to someone. That is the real test.'],
  jokes:['I can solve an eight-step puzzle for a peanut. You had one step.', 'IQ too high? No. I simply check what is hanging.', 'I never forget a face, or a dropped exchange.', 'I collect shiny things: rooks, spoons, the bishop pair.', 'A group of crows is called a murder. Two of your pawns on the c-file are called a weakness.', 'I hid a tactic in that position. You walked over it twice.'],
  insights:['Most games below master level are decided by undefended pieces, not by strategy. Check those first.', 'Calculate forcing lines first: checks, then captures, then threats. Stop when it goes quiet.', 'Write down why you lost. The same reason will appear again.', 'If a trade leaves you with the better minor piece, it is rarely a bad trade.'],
  questions:['What is your opponent\'s best reply? Not the one you hope for.', 'Can you name the plan in one sentence?', 'What would change your mind about this move?'],
  review:{brilliant:['A sound sacrifice. I checked it twice, which is a compliment.', 'Brilliant. Unexpected, and correct.'], great:['A single move kept the advantage. You found it.', 'Great. The second-best option was much worse.'], best:['Matches the engine exactly.', 'Best. No notes.', 'Optimal.'], excellent:['Within a rounding error of best.', 'Excellent. The difference is academic.'], good:['Acceptable. A better version existed.', 'Good. Compare it with the top choice and note the difference.'], book:['Known theory.', 'Book. Recorded and filed.'], inaccuracy:['A small loss, and small losses compound.', 'Imprecise. Look at which piece the engine wanted instead.'], mistake:['A measurable error. Identify what stopped being defended.', 'That changed the evaluation. Find the reply you did not consider.'], miss:['The opportunity was visible. Checks, captures, threats.', 'You had a winning idea available. File this pattern.'], blunder:['A large swing. One more second on the opponent\'s reply prevents this.', 'This is the move the review is about. Study it, not the others.', 'Expensive. Which piece was undefended? Start there.']},
  game:{win:['A win. Now check whether you deserved it.', 'Victory. The review will tell us how much was skill.'], loss:['Useful data. The turning point is one move. Let us find it.', 'A loss. I am already taking notes.'], draw:['Equal. Statistically tidy.', 'A draw. Somebody missed something. Let us see who.']}}}
];
const by = id => C.find(c => c.id === id);
let cur = by(LS.get('ch.coach', '')) || C[0];
const img = (c, mood, cls) => `<img class="medal co-img ${cls || ''}" src="coach/${c.id}-${mood || 'calm'}-f.webp" alt="" width="288" height="288" decoding="async">`;
/* ---- your own trends: one line per reviewed game, newest last ---- */
const clean = a => (Array.isArray(a) ? a : []).filter(g => g && typeof g === 'object' && Number.isFinite(g.a) && Array.isArray(g.p)).slice(-30);
let form = clean(LS.get('ch.form', []));
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const PH = ['opening', 'middlegame', 'endgame'], FIX = {opening:'Do two lines in Learn before your next game', middlegame:'A few tactics puzzles before you play will help most', endgame:'Try three endgame lessons in Learn'};
const GO = {opening:'open', middlegame:'puz', endgame:'open'};
function trend(){
  const n = form.length; if (!n) return null;
  const R = form.slice(-8), m = PH.map((_, k) => { const v = R.map(g => g.p[k]).filter(Number.isFinite); return v.length >= Math.min(2, n) ? mean(v) : null; });
  const have = PH.map((name, k) => ({name, v:m[k]})).filter(x => x.v != null).sort((a, b) => a.v - b.v), bl = mean(R.map(g => g.b || 0));
  const o = {n:R.length, acc:mean(R.map(g => g.a)), blunders:bl, weak:have.length > 1 && have[have.length - 1].v - have[0].v >= 3 ? have[0] : null, strong:have.length > 1 ? have[have.length - 1] : null, dir:0};
  if (n >= 4) { const h = Math.min(4, Math.floor(n / 2)), d = mean(form.slice(-h).map(g => g.a)) - mean(form.slice(-2 * h, -h).map(g => g.a)); o.dir = Math.abs(d) < 2 ? 0 : d; }
  const early = R.filter(g => g.f && g.f <= 15).length; o.early = R.length >= 3 && early / R.length >= .5;
  return o;
}
/* in words; plain text */
function trendText(){
  const t = trend(); if (!t) return 'Review a game and I will start tracking what keeps happening in your play.';
  if (t.n === 1) return `One game reviewed so far: ${t.acc.toFixed(0)} accuracy. Two or three more and I can see patterns.`;
  const s = [`Your last ${t.n} reviewed games average ${t.acc.toFixed(0)} accuracy${t.dir > 0 ? ', and you are going up' : t.dir < 0 ? ', a little down on before' : ''}.`];
  if (t.weak) s.push(`Your ${t.weak.name} is the weak spot at ${t.weak.v.toFixed(0)}${t.strong ? `, your ${t.strong.name} the best at ${t.strong.v.toFixed(0)}` : ''}. ${FIX[t.weak.name]}.`);
  else if (t.blunders >= 1) s.push(`About ${t.blunders.toFixed(1)} blunders a game. Check what is undefended before every move.`);
  else s.push('No clear weak spot. Play someone stronger.');
  if (t.early && s.length < 3) s.push('The first big mistake usually comes before move 15, so slow down early.');
  return s.join(' ');
}
/* a new visitor: nothing of the site is in this browser yet (the Appearance keys are set before the first paint).
   ch.join stays 'new' until they have picked a coach or put it off (ft/coachpick.js) */
try { if (LS.get('ch.join', null) == null) LS.set('ch.join', Object.keys(localStorage).some(k => /^(ch|dm)\./.test(k) && k !== 'ch.dim' && k !== 'ch.theme') ? 'old' : 'new'); } catch(e){}
window.COACHES = {list:C, get cur(){ return {id:cur.id, name:cur.name, tag:cur.tag, say:cur.say, picked:!!by(LS.get('ch.coach', '')), lines:cur.lines, medal:img(cur), face:m => img(cur, m)}; }, img,
  pick(id, t){ const c = by(id); if (!c) return; cur = c; LS.set('ch.coach', id); LS.set('ch.coacht', t || Date.now()); if (window.LX) LX.emit('coach', {id}); },
  add(g){ form = clean(LS.get('ch.form', [])).filter(x => x.k !== g.k).concat(g).slice(-30); LS.set('ch.form', form); },
  trend, trendText, form:() => form.slice(), goto:() => { const t = trend(); return t && t.weak ? GO[t.weak.name] : null; }};
/* the coaches as opponents (ft/hub.js sets their level and lets them comment on your moves) */
window.COACHES.bots = L => { const col = {cat:'#C98F5C', raccoon:'#A79B90', monkey:'#D9B27C', penguin:'#8FA6B8', crow:'#7F7A86'};
  C.forEach(c => { const l = c.lines; L.push({id:'coach-' + c.id, face:c.id, name:c.name, short:c.name, monogram:c.name.slice(0, 2).toUpperCase(), color:col[c.id] || '#C98F5C', rating:1000, group:'coach', bio:c.say, tagline:`I'll play at your level and talk you through your moves`,
    lines:{greet:l.hello, bot_move:l.questions.concat(l.insights), win:l.game.loss, loss:l.game.win, draw:l.game.draw, resign:l.game.loss, takeback:['Good. Look at the whole board this time.', 'Taking it back is how you learn it. Again.']}}); }); };
})();
