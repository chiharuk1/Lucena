/* ================= wiggle: Settings > Piece wiggle (off by default) =================
   Like the livelier piece animations on Chess.com. A piece you drag swings from your fingers as you move it, rocks on
   its base when you let it go, and a piece that slides across the board leans into the move and settles.
   Nothing moves while the setting is off or the device asks for reduced motion.
   - WIGGLE.on() -> whether to wiggle now (SET.wiggle, from index.html)
   - WIGGLE.drag(ghost) -> null, or {move(x), end() -> the angle at release}; ghost is the dragged piece's element
   - WIGGLE.land(el, angle, elapsed) rocks a piece that has just been put down, starting from that angle
   - WIGGLE.lean(el, travel, slideMs, elapsed) for a sliding piece; travel is in squares (+ is to the right)
   el is the piece's own drawing (an <svg>, or an SVG <g> on the variant board); land and lean start `elapsed` ms in,
   so a board that is drawn again mid-move picks the motion up where it was. Both return how long they last. */
(() => {
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };
const on = () => { try { return !!(typeof SET === 'object' && SET && SET.wiggle) && !reduced(); } catch(e){ return false; } };
const css = document.createElement('style');
css.textContent = '.wig-d{transform-origin:50% 16%}.wig-b{transform-origin:50% 94%;transform-box:fill-box}';
document.head.appendChild(css);
const clamp = (v, a) => Math.max(-a, Math.min(a, v));
const LAND = 420, AFTER = 300;

/* while dragging: a damped spring pulls the angle towards a lean set by how fast the pointer moves sideways */
function drag(ghost){
  const el = on() && ghost && ghost.firstElementChild; if (!el) return null;
  el.classList.add('wig-d');
  const s = {x:null, t:0, vx:0, a:0, va:0, last:0, raf:0, done:false};
  const tick = now => {
    if (s.done || !el.isConnected) return;   // the drag ended some other way
    const dt = Math.min(.04, Math.max(.001, s.last ? (now - s.last) / 1000 : .016)); s.last = now;
    if (performance.now() - s.t > 45) s.vx *= Math.exp(-dt * 16);   // the pointer has stopped: let the piece swing back
    const goal = 20 * Math.tanh(s.vx / 700);
    s.va += (-170 * (s.a - goal) - 8 * s.va) * dt; s.a += s.va * dt; s.a = clamp(s.a, 32);
    el.style.transform = `rotate(${s.a.toFixed(2)}deg)`;
    s.raf = requestAnimationFrame(tick);
  };
  s.raf = requestAnimationFrame(tick);
  return {
    move(x){
      const now = performance.now();
      if (s.x != null && now - s.t > 4) s.vx = s.vx * .45 + clamp((x - s.x) / ((now - s.t) / 1000), 6000) * .55;
      if (s.x == null || now - s.t > 4) { s.x = x; s.t = now; }
    },
    end(){ s.done = true; cancelAnimationFrame(s.raf); return s.a; }
  };
}
const frames = list => list.map(([o, r]) => ({offset:o, transform:`rotate(${r.toFixed(2)}deg)`, easing:'ease-in-out'}));
function play(el, list, ms, elapsed){
  if (!el || !el.animate) return 0;
  el.classList.add('wig-b');
  try { el.animate(frames(list), {duration:ms, delay:-Math.max(0, elapsed || 0), fill:'backwards'}); } catch(e){ return 0; }
  return ms;
}
/* put down: a few smaller and smaller rocks on its base, starting from the angle it had in the air */
function land(el, angle, elapsed){
  if (!on()) return 0;
  let a = clamp(+angle || 0, 24); if (Math.abs(a) < 5) a = a < 0 ? -5 : 5;
  return play(el, [[0, a], [.26, -.48 * a], [.52, .24 * a], [.76, -.09 * a], [1, 0]], LAND, elapsed);
}
/* sliding: lean into the move, then rock to a stop on the new square */
function lean(el, travel, slideMs, elapsed){
  if (!on()) return 0;
  const tx = +travel || 0, a = tx ? Math.sign(tx) * Math.min(12, 5 + 2.5 * Math.abs(tx)) : 5, ms = (+slideMs || 180) + AFTER, f = (+slideMs || 180) / ms;
  return play(el, [[0, 0], [f * .5, a], [f, -.45 * a], [f + (1 - f) * .4, .22 * a], [f + (1 - f) * .72, -.07 * a], [1, 0]], ms, elapsed);
}
window.WIGGLE = {on, drag, land, lean, LAND, AFTER};
})();
