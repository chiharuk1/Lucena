/* ================= 3D chess pieces =================
   A small WebGL renderer for the ROOOK moment (ft/rook.js). The board itself stays the page's own, tilted with a CSS
   transform, so every board skin works; this draws carved pieces and their shadows on a clear canvas above it, through
   exactly the same camera (perspective, translateY, rotateX, rotateZ, scale). All six pieces are made here from outlines:
   five turned on a lathe, the knight cut from its side view and rounded.
   Lengths are in squares: x to the right, y down the board, z up. window.ROOK3D.make(canvas) -> {draw(scene), size(w, h)} or null. */
(() => {
'use strict';
/* ---------- shapes ---------- */
const TAU = Math.PI * 2;
function Mesh(){ const v = []; return {v, tri(a, b, c){ v.push(...a, ...b, ...c); }, quad(a, b, c, d){ v.push(...a, ...b, ...c, ...a, ...c, ...d); }}; }   // a corner is [x, y, z, nx, ny, nz]
const nrm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
/* a smooth line through the given points */
function curve(P, n = 4){
  if (P.length < 3) return P; const o = [];
  for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c;
    for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push(b.map((_, j) => f(j))); } }
  o.push(P[P.length - 1]); return o;
}
/* turned parts: each part is a smooth [radius, height] line; edges stay sharp between parts */
function lathe(M, parts, seg = 30){
  for (const part of parts) {
    const P = curve(part), N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    for (let s = 0; s < seg; s++) { const c0 = Math.cos(s / seg * TAU), s0 = Math.sin(s / seg * TAU), c1 = Math.cos((s + 1) / seg * TAU), s1 = Math.sin((s + 1) / seg * TAU);
      const at = (i, c, n) => [P[i][0] * c, P[i][0] * n, P[i][1], N[i][0] * c, N[i][0] * n, N[i][1]];
      for (let i = 0; i < P.length - 1; i++) M.quad(at(i, c0, s0), at(i, c1, s1), at(i + 1, c1, s1), at(i + 1, c0, s0)); }
  }
}
const ball = (z, r, from = -1.2) => { const p = []; for (let i = 0; i <= 5; i++) { const a = from + (Math.PI / 2 - from) * i / 5; p.push([Math.max(0, Math.cos(a) * r), z + Math.sin(a) * r]); } return p; };
function sphere(M, x, y, z, r){ const T = Mesh(); lathe(T, [ball(0, r, -Math.PI / 2)], 10); for (let i = 0; i < T.v.length; i += 6) M.v.push(T.v[i] + x, T.v[i + 1] + y, T.v[i + 2] + z, T.v[i + 3], T.v[i + 4], T.v[i + 5]); }
function box(M, x, y, z, a, b, c){
  for (const [n, u, w] of [[[1,0,0],[0,1,0],[0,0,1]], [[0,1,0],[1,0,0],[0,0,1]], [[0,0,1],[1,0,0],[0,1,0]]]) for (const s of [-1, 1]) {
    const p = (i, j) => [x + (n[0] * s + u[0] * i + w[0] * j) * a, y + (n[1] * s + u[1] * i + w[1] * j) * b, z + (n[2] * s + u[2] * i + w[2] * j) * c, n[0] * s, n[1] * s, n[2] * s];
    M.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)); }
}
const foot = (r, w) => [[[r, 0], [r + .012, .03], [r + .012, .075], [r - .02, .11]], [[r - .02, .11], [r - .035, .125], [r - .035, .15], [r - .06, .165]], [[r - .06, .165], [(r - .06 + w) / 2 - .01, .235], [w, .36]]];
const ring = (r, z, k = 1) => [[r - .075 * k, z - .02], [r, z], [r + .004, z + .028], [r - .07 * k, z + .05]];

function pawn(){ const M = Mesh(); lathe(M, [...foot(.27, .125), [[.125, .36], [.1, .46], [.092, .54]], ring(.175, .56), ball(.735, .15, -1.05)]); return M; }
function rook(){
  const M = Mesh(), R = .245, r = .165, z = .82, top = .955;
  lathe(M, [...foot(.3, .19), [[.19, .36], [.172, .5], [.178, .62]], [[.178, .62], [.21, .655], [R + .008, .69], [R, .71]], [[R, .71], [R, z]], [[R, z], [0, z]]], 36);
  for (let k = 0; k < 6; k++) { const a0 = k / 6 * TAU + .15, a1 = a0 + TAU / 6 - .3, n = 6;
    for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      M.quad([R * ca, R * sa, z, ca, sa, 0], [R * cb, R * sb, z, cb, sb, 0], [R * cb, R * sb, top, cb, sb, 0], [R * ca, R * sa, top, ca, sa, 0]);
      M.quad([r * ca, r * sa, z, -ca, -sa, 0], [r * cb, r * sb, z, -cb, -sb, 0], [r * cb, r * sb, top, -cb, -sb, 0], [r * ca, r * sa, top, -ca, -sa, 0]);
      M.quad([R * ca, R * sa, top, 0, 0, 1], [R * cb, R * sb, top, 0, 0, 1], [r * cb, r * sb, top, 0, 0, 1], [r * ca, r * sa, top, 0, 0, 1]); }
    for (const [a, s] of [[a0, -1], [a1, 1]]) { const c = Math.cos(a), q = Math.sin(a), n = [-q * s, c * s, 0]; M.quad([R * c, R * q, z, ...n], [r * c, r * q, z, ...n], [r * c, r * q, top, ...n], [R * c, R * q, top, ...n]); } }
  return M;
}
function bishop(){ const M = Mesh(); lathe(M, [...foot(.29, .14), [[.14, .36], [.105, .5], [.092, .66]], ring(.18, .67), ring(.14, .73, .7), [[.085, .775], [.15, .84], [.166, .93], [.13, 1.05], [.05, 1.15]], ball(1.185, .046, -1)]); return M; }
function queen(){ const M = Mesh(); lathe(M, [...foot(.32, .165), [[.165, .36], [.12, .56], [.105, .83]], ring(.2, .85), ring(.155, .91, .7), [[.105, .955], [.13, 1.06], [.225, 1.25]], [[.225, 1.25], [.2, 1.262], [.17, 1.24]], [[.17, 1.24], [.12, 1.3], [.04, 1.33]], ball(1.365, .052, -.9)]);
  for (let k = 0; k < 9; k++) sphere(M, Math.cos(k / 9 * TAU) * .21, Math.sin(k / 9 * TAU) * .21, 1.265, .033); return M; }
function king(){ const M = Mesh(); lathe(M, [...foot(.33, .175), [[.175, .36], [.13, .58], [.115, .9]], ring(.21, .92), ring(.165, .98, .7), [[.115, 1.025], [.14, 1.13], [.215, 1.3]], [[.215, 1.3], [.205, 1.325]], [[.205, 1.325], [.13, 1.38], [.04, 1.405]]]);
  box(M, 0, 0, 1.49, .026, .024, .1); box(M, 0, 0, 1.505, .075, .024, .025); return M; }
/* the side view of a knight, nose to the left: [x, height, how far the rounding may cut in] */
const HORSE = [
  [[.2, .165, 1], [.24, .3, 1], [.245, .46, 1], [.22, .63, 1], [.165, .79, 1], [.095, .9, .9], [.05, .95, .5]],
  [[.05, .95, .5], [.045, 1.03, .15], [.025, 1.085, .05]], [[.025, 1.085, .05], [-.01, 1.02, .3], [-.045, .955, .6]],
  [[-.045, .955, .6], [-.1, .905, 1], [-.165, .825, 1], [-.235, .73, 1], [-.29, .655, .8], [-.305, .6, .6], [-.285, .553, .45], [-.24, .535, .3]],
  [[-.24, .535, .3], [-.19, .55, .5], [-.14, .582, .8], [-.085, .59, 1], [-.045, .56, .9]],
  [[-.045, .56, .9], [-.07, .48, 1], [-.125, .39, 1], [-.18, .29, 1], [-.19, .165, 1]]];
function knight(){
  const M = Mesh(); lathe(M, foot(.3, .22).slice(0, 2)); lathe(M, [[[.24, .165], [0, .168]]]);
  let L = []; HORSE.forEach(p => { const c = curve(p, 4); c.pop(); L.push(...c); }); L.push([-.19, .165, 1]);
  const n = L.length, N = L.map((p, i) => { const a = L[(i + n - 1) % n], b = L[(i + 1) % n]; const [x, y] = nrm(b[1] - a[1], -(b[0] - a[0]), 0); return [x, y]; });
  N[0] = N[1]; N[n - 1] = N[n - 2];
  let area = 0; L.forEach((p, i) => { const q = L[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }); const out = area > 0 ? 1 : -1;
  const half = h => .15 - .065 * Math.min(1, Math.max(0, (h - .165) / .6)), J = 6, B = .075;
  const at = (i, j, s) => { const th = j / J * 1.35, p = L[i], ins = B * p[2] * (1 - Math.cos(th)), z = half(p[1]) * Math.sin(th) / Math.sin(1.35) * (p[2] < .3 ? .55 : 1), k = Math.cos(th);
    return [p[0] - N[i][0] * out * ins, s * z, p[1] - N[i][1] * out * ins, ...nrm(N[i][0] * out * k, s * Math.sin(th), N[i][1] * out * k)]; };
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) for (let j = 0; j < J; j++) { const k = (i + 1) % n; M.quad(at(i, j, s), at(k, j, s), at(k, j + 1, s), at(i, j + 1, s)); }
    /* the flat of the cheek: cut the last outline into triangles */
    const C = L.map((_, i) => at(i, J, s)), id = C.map((_, i) => i), X = (a, b, c) => ((C[b][0] - C[a][0]) * (C[c][2] - C[a][2]) - (C[b][2] - C[a][2]) * (C[c][0] - C[a][0])) * out;
    let guard = 4000, i = 0;
    while (id.length > 2 && guard--) { const m = id.length, a = id[(i + m - 1) % m], b = id[i % m], c = id[(i + 1) % m];
      if (X(a, b, c) > 0 && !id.some(q => q !== a && q !== b && q !== c && X(a, b, q) >= 0 && X(b, c, q) >= 0 && X(c, a, q) >= 0)) { M.tri(...[a, b, c].map(q => [C[q][0], C[q][1], C[q][2], 0, s, .05])); id.splice(i % m, 1); i = 0; }
      else if (++i > m) break; }
    sphere(M, -.1, s * .07, .8, .024);
  }
  return M;
}

/* ---------- drawing ---------- */
const VS = `attribute vec3 p,n;uniform vec4 at,sz,cam,rot,vp;uniform vec3 L;uniform float shadow;varying vec3 N,W;varying float H;
void main(){float c=cos(at.w),s=sin(at.w);vec3 q=vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z*sz.y)*sz.x;q=vec3(q.xy*sz.z+at.xy,(q.z+at.z)*sz.z);
N=normalize(vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z));H=p.z;
if(shadow>.5){q.xy-=L.xy/L.z*q.z;q.z=.4;}W=q;
q*=cam.x;q=vec3(q.x*rot.x-q.y*rot.y,q.x*rot.y+q.y*rot.x,q.z);q=vec3(q.x,q.y*rot.z-q.z*rot.w+cam.y,q.y*rot.w+q.z*rot.z);
float w=1.-q.z/cam.z;gl_Position=vec4(q.x*vp.x+vp.z*w,-q.y*vp.y+vp.w*w,1.5714286*w-1.0285714,w);}`;   // depth: -1 at w=.4, +1 at w=1.8
const FS = `precision highp float;uniform vec4 col;uniform vec3 L,eye,glow;uniform float shadow,heat,gl,bis;varying vec3 N,W;varying float H;
void main(){if(shadow>.5){gl_FragColor=vec4(0.,0.,0.,col.a);return;}
vec3 n=normalize(N),v=normalize(eye-W),b=col.rgb;if(dot(n,v)<0.)n=-n;
if(bis>.5&&H>.86&&H<1.08){float d=abs((H-.975)*.8+n.x*.1-.02);if(n.x>.1&&d<.017)b*=.12;}
float k=max(dot(n,L),0.),sky=.5+.5*n.z;vec3 h=normalize(L+v),h2=normalize(normalize(vec3(.75,-.5,.45))+v);
vec3 c=b*(vec3(1.18,1.1,.98)*k+mix(vec3(.07,.05,.04),vec3(.3,.31,.34),sky))*(.55+.45*smoothstep(0.,.3,H));
float gloss=col.a;c+=vec3(1.,.95,.86)*pow(max(dot(n,h),0.),60.)*.55*gloss+vec3(.75,.82,1.)*pow(max(dot(n,h2),0.),18.)*.12*gloss;
c+=vec3(1.,.86,.66)*pow(1.-max(dot(n,v),0.),3.)*.22*gloss;
vec3 g=glow-W;float gd=length(g)/gl;c+=(b*1.5+.03)*vec3(1.,.62,.26)*max(dot(n,normalize(g))*.8+.2,0.)*heat/(1.+gd*gd*.55);
gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.4545)),1.);}`;
const SH = {p:pawn, r:rook, n:knight, b:bishop, q:queen, k:king};
const COL = {w:[.70, .59, .44, .7], b:[.030, .022, .018, 1.15]};
const LIGHT = nrm(-.5, .12, .84), SOFT = [[0, 0], [.09, 0], [-.045, .078], [-.045, -.078]];

function make(cv){
  let gl = null; try { gl = cv.getContext('webgl', {alpha:true, antialias:true, stencil:true, premultipliedAlpha:true, powerPreference:'high-performance'}); } catch(e){}
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn('rook3d', gl.getShaderInfoLog(o)); return null; } gl.attachShader(pr, o); }
  gl.bindAttribLocation(pr, 0, 'p'); gl.bindAttribLocation(pr, 1, 'n'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  const U = {}; for (const k of ['at', 'sz', 'cam', 'rot', 'vp', 'L', 'shadow', 'col', 'eye', 'glow', 'heat', 'gl', 'bis']) U[k] = gl.getUniformLocation(pr, k);
  const all = [], S = {}; for (const k in SH) { const v = SH[k]().v; S[k] = [all.length / 6, v.length / 6]; for (const x of v) all.push(x); }
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.useProgram(pr); gl.clearColor(0, 0, 0, 0);
  const me = {lost:false, tris:all.length / 18,
    size(w, h){ const d = Math.min(2, window.devicePixelRatio || 1); const W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } me.w = w; me.h = h; },
    /* s: {cam:{s, ty, P, cp, sp, ct, st}, cx, cy (the board's centre on the canvas), sq (px), men:[{t, c, x, y (px from the centre), lift, rot, grow, tall, hot}], shade, glow:{x, y, z}, heat} */
    draw(s){
      if (me.lost) return;
      const c = s.cam; gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.uniform4f(U.cam, c.s, c.ty, c.P, 0); gl.uniform4f(U.rot, c.cp, c.sp, c.ct, c.st);
      gl.uniform4f(U.vp, 2 / me.w, 2 / me.h, 2 * s.cx / me.w - 1, 1 - 2 * s.cy / me.h);
      const ey = -c.ty * c.ct + c.P * c.st, ez = c.ty * c.st + c.P * c.ct; gl.uniform3f(U.eye, ey * c.sp / c.s, ey * c.cp / c.s, ez / c.s);
      gl.uniform3f(U.glow, s.glow.x, s.glow.y, s.glow.z); gl.uniform1f(U.heat, s.heat); gl.uniform1f(U.gl, s.sq);
      const put = m => { gl.uniform4f(U.at, m.x, m.y, m.lift || 0, m.rot || 0); gl.uniform4f(U.sz, m.grow || 1, m.tall == null ? 1 : m.tall, s.sq, 0); gl.drawArrays(gl.TRIANGLES, S[m.t][0], S[m.t][1]); };
      /* shadows: the pieces pressed flat along the light, four times from a slightly different side for a soft edge;
         the stencil keeps overlapping shadows from adding up */
      gl.uniform1f(U.shadow, 1); gl.uniform4f(U.col, 0, 0, 0, s.shade / SOFT.length); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.STENCIL_TEST); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
      if (s.shade > .01) SOFT.forEach(([dx, dy], i) => { gl.stencilFunc(gl.NOTEQUAL, i + 1, 255); gl.uniform3f(U.L, LIGHT[0] + dx, LIGHT[1] + dy, LIGHT[2]); s.men.forEach(put); });
      gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      gl.uniform1f(U.shadow, 0); gl.uniform3f(U.L, ...LIGHT);
      for (const m of s.men) { const k = COL[m.c]; gl.uniform4f(U.col, k[0], k[1], k[2], k[3]); gl.uniform1f(U.bis, m.t === 'b' ? 1 : 0); put(m); }
    }};
  cv.addEventListener('webglcontextlost', () => { me.lost = true; });
  return me;
}
window.ROOK3D = {make, shapes:SH};   // shapes: the outlines, for anime mode (ft/anime.js)
})();
