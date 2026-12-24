/* chess testing: computer player for the Variants tab, off the main thread */
importScripts('engine.js', 'vdefs1.js', 'vdefs2.js', 'vdefs3.js', 'go.js');
const cache = {};
function strip(m) { const o = {}; for (const k in m) if (k !== '_np') o[k] = m[k]; return o; }
onmessage = e => {
  const d = e.data;
  try {
    if (d.go) { postMessage({rid: d.rid, r: GO.think(d.g, d.opts)}); return; }
    if (d.goScore) { const f = GO.finalScore(d.g); postMessage({rid: d.rid, r: {score: f.score, dead: f.dead, own: Array.from(f.own)}}); return; }
    const G = cache[d.id] || (cache[d.id] = VX.compile(VX.VARIANTS[d.id]));
    let o = d.opts || {};
    if (d.exclude) {
      const ms = VX.legalMoves(G, d.pos).filter(m => !d.exclude.includes(m.f));
      if (!ms.length) { postMessage({rid: d.rid, r: null}); return; }
      o = Object.assign({}, o, {moves: ms});
    }
    const r = VX.think(G, d.pos, o);
    postMessage({rid: d.rid, r: r && r.move ? {move: strip(r.move), score: r.score, depth: r.depth} : null});
  } catch (err) { postMessage({rid: d.rid, err: String(err && err.stack || err)}); }
};
