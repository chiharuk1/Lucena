/* ================= anime mode: the pieces =================
   Draws the site's own carved pieces (outlines from ft/rook3d.js) as cel-shaded cartoon figures: three flat tones, an ink
   outline, a coloured rim light. A piece can be drawn whole or as pieces of itself (cells) so it can be cut or shattered.
   World: x = file a..h as -3.5..3.5, y = rank 1..8 as -3.5..3.5, z up, one unit = one square.
   ANIME3D.make(canvas) -> {size(w, h), draw({cam, men, E}), lost} or null; ANIME3D.camera(...) is shared with the 2D effects. */
(() => {
'use strict';
const V = {
  add:(a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub:(a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot:(a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross:(a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len:a => Math.hypot(a[0], a[1], a[2]), unit:a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix:(a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
};
const NEAR = .06, FAR = 60;
/* eye, target: points; fov: radians, up and down; roll: radians. p(point) -> {x, y (px), s (px per unit there), z} or null behind the camera */
function camera(eye, target, fov, roll, w, h){
  const f = V.unit(V.sub(target, eye)), r0 = V.unit(V.cross(f, [0, 0, 1])), u0 = V.cross(r0, f), c = Math.cos(roll), s = Math.sin(roll);
  const r = [0, 1, 2].map(i => r0[i] * c + u0[i] * s), u = [0, 1, 2].map(i => u0[i] * c - r0[i] * s), F = 1 / Math.tan(fov / 2), K = F * h / 2;
  const A = (FAR + NEAR) / (FAR - NEAR), B = -2 * FAR * NEAR / (FAR - NEAR), a = w / h, e = v => -V.dot(v, eye);
  const rows = [r.map(x => x * F / a).concat(e(r) * F / a), u.map(x => x * F).concat(e(u) * F), f.map(x => x * A).concat(e(f) * A + B), f.concat(e(f))];
  const vp = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) vp[j * 4 + i] = rows[i][j];
  const view = p => { const d = V.sub(p, eye); return [V.dot(d, r), V.dot(d, u), V.dot(d, f)]; };
  return {eye, target, f, r, u, vp, K, w, h, roll, fov, view, px:v => [w / 2 + v[0] * K / v[2], h / 2 - v[1] * K / v[2]],
    p(q){ const v = view(q); return v[2] < NEAR ? null : {x:w / 2 + v[0] * K / v[2], y:h / 2 - v[1] * K / v[2], s:K / v[2], z:v[2]}; },
    /* a flat shape in the world, cut off at the camera, as screen points */
    poly(P){ const Q = P.map(view), o = [];
      for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], ia = a[2] > NEAR, ib = b[2] > NEAR;
        if (ia) o.push(a); if (ia !== ib) { const k = (NEAR + 1e-4 - a[2]) / (b[2] - a[2]); o.push(V.mix(a, b, k)); } }
      return o.length < 3 ? null : o.map(v => [w / 2 + v[0] * K / v[2], h / 2 - v[1] * K / v[2]]); }};
}
/* where a piece stands: m = {pos, yaw, ax, ang, piv (height it tips around), g (size), tall} -> column matrix */
function model(m){
  const g = m.g == null ? 1 : m.g, t = g * (m.tall == null ? 1 : m.tall), wide = m.tall == null ? g : g / Math.sqrt(Math.max(.2, m.tall)), cy = Math.cos(m.yaw || 0), sy = Math.sin(m.yaw || 0);
  let R = [[cy * wide, -sy * wide, 0], [sy * wide, cy * wide, 0], [0, 0, t]];
  const c0 = m.c0 || [0, 0, m.piv || 0];
  if (m.ang) { const [x, y, z] = V.unit(m.ax || [1, 0, 0]), c = Math.cos(m.ang), s = Math.sin(m.ang), k = 1 - c;
    const Q = [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]];
    const O = R; R = Q.map(q => [0, 1, 2].map(j => q[0] * O[0][j] + q[1] * O[1][j] + q[2] * O[2][j])); }
  const base = [cy * wide * c0[0] - sy * wide * c0[1], sy * wide * c0[0] + cy * wide * c0[1], t * c0[2]];   // the turning point, before tipping
  const at = [0, 1, 2].map(i => m.pos[i] + base[i] - (R[i][0] * c0[0] + R[i][1] * c0[1] + R[i][2] * c0[2]));
  return new Float32Array([R[0][0], R[1][0], R[2][0], 0, R[0][1], R[1][1], R[2][1], 0, R[0][2], R[1][2], R[2][2], 0, at[0], at[1], at[2], 1]);
}
const VS = `attribute vec3 p,n;uniform mat4 VP,M;uniform float hull;varying vec3 N,W,Q;
void main(){Q=p;N=normalize(mat3(M[0].xyz,M[1].xyz,M[2].xyz)*n);vec4 w=M*vec4(p,1.);float d=(VP*w).w;w.xyz+=N*hull*min(d,6.);W=w.xyz;gl_Position=VP*w;}`;
const FS = `precision highp float;uniform vec3 hi,mid,lo,rim,hot,ink,L,B,eye;uniform vec4 flatc;uniform float hull,fade,bis,nc,ci,gloss;uniform vec3 cs[12];varying vec3 N,W,Q;
void main(){
if(fract(dot(floor(gl_FragCoord.xy),vec2(.7548777,.5698403)))>fade)discard;
float edge=1.;
if(nc>.5){float a=1e9,b=1e9,k=-1.;for(int i=0;i<12;i++){if(float(i)>=nc)break;float d=distance(Q,cs[i]);if(d<a){b=a;a=d;k=float(i);}else if(d<b)b=d;}
if(abs(k-ci)>.5)discard;edge=b-a;}
if(hull>0.){gl_FragColor=vec4(mix(ink,flatc.rgb*.0,flatc.a),1.);return;}
vec3 n=normalize(N),v=normalize(eye-W);if(dot(n,v)<0.)n=-n;
float k=dot(n,L)+.12*(smoothstep(.0,.5,Q.z)-1.);
vec3 c=mix(lo,mid,smoothstep(-.08,-.04,k));c=mix(c,hi,smoothstep(.42,.46,k));
if(bis>.5&&Q.z>.86&&Q.z<1.08){vec3 q=Q;float d=abs((q.z-.975)*.8+q.x*.6-.06);if(q.x>.02&&d<.02)c=lo*.25;}
float s=dot(n,normalize(L+v));c=mix(c,vec3(1.),step(.965,s)*gloss);
float r=1.-max(dot(n,v),0.);c=mix(c,rim,smoothstep(.56,.6,r)*step(.05,dot(n,B)));
if(edge<.035)c=hot;
c=mix(c,flatc.rgb,flatc.a);gl_FragColor=vec4(c,1.);}`;
const TONE = {w:[[1, .965, .89], [.80, .71, .62], [.42, .34, .36]], b:[[.33, .29, .37], [.17, .145, .20], [.075, .06, .10]]};
function make(cv){
  let gl = null; try { gl = cv.getContext('webgl', {alpha:true, antialias:true, premultipliedAlpha:true, preserveDrawingBuffer:false, powerPreference:'high-performance'}); } catch(e){}
  if (!gl || !window.ROOK3D) return null;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn('anime3d', gl.getShaderInfoLog(o)); return null; } gl.attachShader(pr, o); }
  gl.bindAttribLocation(pr, 0, 'p'); gl.bindAttribLocation(pr, 1, 'n'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  const U = {}; for (const k of ['VP', 'M', 'hull', 'hi', 'mid', 'lo', 'rim', 'hot', 'ink', 'L', 'B', 'eye', 'flatc', 'fade', 'bis', 'nc', 'ci', 'gloss', 'cs']) U[k] = gl.getUniformLocation(pr, k);
  const all = [], G = {}; for (const k in ROOK3D.shapes) { const v = ROOK3D.shapes[k]().v; G[k] = [all.length / 6, v.length / 6]; for (const x of v) all.push(x); }
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.useProgram(pr); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST);
  const me = {lost:false,
    size(W, H){ if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } },
    draw({cam, men, E}){
      if (me.lost) return;
      gl.viewport(0, 0, cv.width, cv.height); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!cam || !men.length) return;
      gl.uniformMatrix4fv(U.VP, false, cam.vp); gl.uniform3f(U.eye, ...cam.eye);
      const mixv = (a, b, c) => V.unit([0, 1, 2].map(i => cam.r[i] * a + cam.u[i] * b + cam.f[i] * c));
      gl.uniform3f(U.L, ...mixv(-.62, .66, -.42)); gl.uniform3f(U.B, ...mixv(.8, .25, .5));
      gl.uniform3f(U.hot, ...E.hotv); gl.uniform3f(U.ink, .02, .012, .03);
      const L = men.filter(m => m.fade == null || m.fade > .02).map(m => [V.len(V.sub(m.pos, cam.eye)), m]).sort((a, b) => b[0] - a[0]);
      for (const [d, m] of L) {
        const T = TONE[m.c], dim = m.dim || 0, sh = (v, k) => v.map((x, i) => (x * (1 - .16 * k) + E.mainv[i] * .16 * k) * (1 - dim));
        gl.uniform3f(U.hi, ...sh(T[0], 0)); gl.uniform3f(U.mid, ...sh(T[1], .6)); gl.uniform3f(U.lo, ...sh(T[2], 1));
        gl.uniform3f(U.rim, ...E.mainv.map(x => x * (1 - dim * .55))); gl.uniform1f(U.gloss, dim ? 0 : m.c === 'b' ? .85 : .9);
        const f = m.flat || [0, 0, 0, 0]; gl.uniform4f(U.flatc, f[0], f[1], f[2], f[3]); gl.uniform1f(U.fade, m.fade == null ? 2 : m.fade); gl.uniform1f(U.bis, m.t === 'b' ? 1 : 0);
        gl.uniform1f(U.nc, m.cells ? m.cells.length : 0); gl.uniform1f(U.ci, m.cell || 0);
        if (m.cells) { const a = new Float32Array(36); m.cells.forEach((c, i) => a.set(c, i * 3)); gl.uniform3fv(U.cs, a); }
        gl.uniformMatrix4fv(U.M, false, model(m));
        if (d < 7 && !(f[3] >= 1)) { gl.depthMask(false); gl.uniform1f(U.hull, .0062 * cam.fov / .8); gl.drawArrays(gl.TRIANGLES, G[m.t][0], G[m.t][1]); gl.depthMask(true); }
        gl.uniform1f(U.hull, 0); gl.drawArrays(gl.TRIANGLES, G[m.t][0], G[m.t][1]);
      }
    }};
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); me.lost = true; });
  return me;
}
window.ANIME3D = {make, camera, model, V};
})();
