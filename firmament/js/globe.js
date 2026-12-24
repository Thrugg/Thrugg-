/* Firmament — the renderer. Plain WebGL 2, no library, adapted from Méridien's. One full-screen shader paints the red field and
   the black sea by crossing each pixel's ray with the sphere; land, coasts, rivers, paths and stars are drawn over it. Light
   falls where this atlas has something to tell: a small picture (glow) for everything, up to 16 lamps for what is chosen. */

import { angle, smooth } from './math.js';

const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform vec3 uEye, uRight, uUp, uFwd; uniform vec4 uLens;   /* f, cx, cy, height — in device pixels */
uniform vec2 uSize; uniform vec2 uZ;`;
const CLIP = `
vec4 clip(vec3 p){ vec3 e=p-uEye; float z=dot(e,uFwd); vec2 s=vec2(dot(e,uRight),dot(e,uUp));
  return vec4((2.*uLens.x*s.x+z*(2.*uLens.y-uSize.x))/uSize.x, (2.*uLens.x*s.y+z*(uSize.y-2.*uLens.z))/uSize.y, (z*(uZ.y+uZ.x)-2.*uZ.y*uZ.x)/(uZ.y-uZ.x), z); }`;
const SHADE = `
uniform sampler2D uRelief, uGlow; uniform float uLod, uHasRelief, uHasGlow, uDim; uniform vec4 uLamp[16]; uniform float uLampA[16]; uniform int uLamps;
vec2 geo(vec3 n){ return vec2(atan(n.y,n.x)*.15915494+.5, .5-asin(clamp(n.z,-1.,1.))*.31830989); }
/* the chosen region: 1 at the heart of a lamp, gone at its edge */
float lamps(vec3 n){ float s=0.; for(int i=0;i<uLamps;i++){ float a=length(n-uLamp[i].xyz)/uLamp[i].w; s=max(s,uLampA[i]*(1.-smoothstep(.25,1.35,a))); } return s; }
float glow(vec2 uv){ return textureLod(uGlow,uv,0.).r*uHasGlow; }
/* towards the limb everything turns to ink, so the globe keeps its black edge on the red */
vec3 limb(vec3 n, vec3 v, vec3 c){ float k=1.-clamp(dot(n,v),0.,1.); return mix(c,vec3(.050,.032,.028),smoothstep(.55,1.,k)*.92); }`;

const SKY_V = `#version 300 es
in vec2 q; void main(){ gl_Position=vec4(q,1.,1.); }`;
const SKY_F = COMMON + SHADE + `
uniform float uGrid; out vec4 o;
float hash(vec3 p){ p=fract(p*.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float grid(float x,float w){ float d=fwidth(x); return 1.-smoothstep(0.,1.,abs(fract(x-.5)-.5)/max(d,1e-6)/w); }
void main(){
  vec2 px=vec2(gl_FragCoord.x,uLens.w-gl_FragCoord.y);
  vec3 r=normalize(uFwd+uRight*(px.x-uLens.y)/uLens.x+uUp*(uLens.z-px.y)/uLens.x);
  float B=dot(uEye,r), C=dot(uEye,uEye)-1., D=B*B-C, R=length(uEye)-1.;
  if(D<0.||B>0.){
    /* the field: one flat red, with the stars of an old endpaper printed in a darker one */
    vec3 c=vec3(.557,.157,.098); vec3 m=uEye-B*r; float h=max(length(m)-1.,0.);
    vec3 g=r*62., i=floor(g); float k=hash(i);
    if(k>.955){ vec3 f=abs(fract(g)-.5); vec3 u=uRight, w=uUp; vec2 s=abs(vec2(dot(fract(g)-.5,u),dot(fract(g)-.5,w))); float t=pow(s.x,.62)+pow(s.y,.62), e=fwidth(t); c=mix(c,vec3(.455,.108,.068),(1.-smoothstep(.40-e,.40+e,t))*.95); }
    /* the double ring of a brass meridian, drawn in ink */
    float w=fwidth(h)*1.1; c=mix(c,vec3(.078,.050,.043),(1.-smoothstep(w,2.*w,abs(h-.030)))*.9*smoothstep(.6,2.,R)); c=mix(c,vec3(.078,.050,.043),(1.-smoothstep(w*.5,w*1.4,abs(h-.044)))*.55*smoothstep(.6,2.,R));
    c+=(hash(vec3(px,1.))-.5)*.018; o=vec4(c,1.); return;
  }
  vec3 n=normalize(uEye+(-B-sqrt(D))*r); vec2 uv=geo(n);
  float rel=mix(.55,textureLod(uRelief,uv,uLod).r,uHasRelief), L=lamps(n), G=glow(uv)*(1.-uDim*.8);
  vec3 sea=mix(vec3(.050,.032,.028),vec3(.112,.074,.060),smoothstep(.32,.80,rel)); sea+=vec3(.150,.062,.022)*G*.55+vec3(.330,.170,.055)*L*L*.70;
  float deg=mix(15.,5.,step(R,.55)); vec2 ll=vec2(uv.x*360.,uv.y*180.)/deg;
  float line=max(grid(ll.x,1.)*smoothstep(.02,.06,uv.y)*smoothstep(.98,.94,uv.y),grid(ll.y,1.));
  sea+=vec3(.95,.80,.62)*line*.060*uGrid;
  o=vec4(limb(n,-r,sea)+(hash(vec3(px,2.))-.5)*.012,1.);
}`;

const LAND_V = COMMON + CLIP + `
layout(location=0) in vec3 p; out vec3 vP; void main(){ vP=p; gl_Position=clip(normalize(p)); }`;
const LAND_F = COMMON + SHADE + `
in vec3 vP; out vec4 o;
void main(){
  vec3 n=normalize(vP); if(dot(n,uEye)<1.) discard; vec2 uv=geo(n);
  float rel=mix(.86,textureLod(uRelief,uv,uLod).r,uHasRelief), L=lamps(n), G=glow(uv);
  vec3 bare=vec3(.400,.140,.085), told=vec3(.735,.300,.175), lit=vec3(.975,.700,.360);
  vec3 c=mix(mix(bare,told,G),bare*.92,uDim*.72); c=mix(c,lit,L*.94);
  c*=.42+.68*smoothstep(.30,.98,rel);
  o=vec4(limb(n,normalize(uEye-n),c),1.);
}`;

const LINE_V = COMMON + CLIP + `
layout(location=0) in vec2 q; layout(location=2) in vec3 a; layout(location=3) in vec3 b; layout(location=4) in vec2 u;   /* u: how far along the path, in radians */
uniform float uLift, uW; uniform vec4 uC; out vec2 vP; flat out vec2 vB; out float vF, vU; flat out vec4 vC;
vec2 scr(vec3 e,float z){ return vec2(uLens.y+uLens.x*dot(e,uRight)/z, uLens.z-uLens.x*dot(e,uUp)/z); }
void main(){
  float k=1.+uLift; vec3 wa=a*k, wb=b*k, ea=wa-uEye, eb=wb-uEye; float za=dot(ea,uFwd), zb=dot(eb,uFwd), va=dot(wa,uEye)-1., vb=dot(wb,uEye)-1.;
  if(max(za,zb)<uZ.x||max(va,vb)<0.){ gl_Position=vec4(3.,3.,3.,1.); return; }
  /* a piece that passes beside the camera is cut there: its end would be thrown far across the screen */
  float t0=za<uZ.x?(uZ.x-za)/(zb-za):0., t1=zb<uZ.x?(uZ.x-za)/(zb-za):1.; vec3 e0=mix(ea,eb,t0), e1=mix(ea,eb,t1); float z0=mix(za,zb,t0), z1=mix(za,zb,t1), h0=mix(va,vb,t0), h1=mix(va,vb,t1); vec2 w=mix(u.xx,u.yy,vec2(t0,t1));
  vec2 sa=scr(e0,z0), sb=scr(e1,z1), d=sb-sa; float L=length(d); d=L>1e-3?d/L:vec2(1.,0.); float r=uW*.5+.8, x=r/max(L,1e-3)*(w.y-w.x); vU=mix(w.x-x,w.y+x,q.x);
  vec2 p=mix(sa-d*r,sb+d*r,q.x)+vec2(-d.y,d.x)*q.y*r; vP=p-sa; vB=sb-sa; vC=uC; float R=dot(uEye,uEye)-1.; vF=smoothstep(0.,.10*R,mix(h0,h1,q.x));
  float z=mix(z0,z1,q.x); gl_Position=vec4((p.x/uSize.x*2.-1.)*z,(1.-p.y/uSize.y*2.)*z,((z*(uZ.y+uZ.x)-2.*uZ.y*uZ.x)/(uZ.y-uZ.x))-.0004*z,z);
}`;
const LINE_F = `#version 300 es
precision highp float; in vec2 vP; flat in vec2 vB; in float vF, vU; flat in vec4 vC; uniform float uW, uGlowing; uniform vec2 uDash; out vec4 o;
/* dashes as long on the screen at every height. uDash.x is the step between two of them on the ground, always a power of two;
   uDash.y goes from 0 to 1 on the way to the next one, while every other dash shrinks away and the rest grow to twice the length */
float dash(float x,float w){ float P=uDash.x, f=uDash.y, a=P*(1.+f)*.25, b=P*(1.-f)*.25; float p=abs(mod(x-a+P,2.*P)-P), q=abs(mod(x-P-b+P,2.*P)-P); return clamp(max(a-p,b-q-w*f)/w+.5,0.,1.); }
void main(){
  float du=max(fwidth(vU),1e-7);
  float L=dot(vB,vB), t=L>0.?clamp(dot(vP,vB)/L,0.,1.):0., d=length(vP-vB*t), r=uW*.5, a;
  if(uGlowing>.5){ float x=clamp(1.-d/r,0.,1.); a=x*x*(.35+.65*x); } else a=clamp(r+.5-d,0.,1.);
  if(uDash.x>0.){ float s=L>0.?dot(vP,vB)/L:0.; if(s<0.||s>=1.) discard; a*=dash(vU,du); }
  a*=vC.a*vF; if(a<.003) discard; o=vec4(vC.rgb*a,a);
}`;
/* stars: a.w = radius in px; c = colour; s = shape (0 eight points, 1 four points, 2 diamond, 3 disc, 4 ring), t = 1 when chosen */
const DOT_V = COMMON + CLIP + `
layout(location=2) in vec4 a; layout(location=3) in vec4 c; layout(location=4) in vec2 s; uniform float uDpr; out vec4 vC; out float vR; flat out vec2 vS;
void main(){ gl_Position=clip(a.xyz*1.002); float h=dot(a.xyz,uEye)-1., R=dot(uEye,uEye)-1.; vC=c; vC.a*=smoothstep(.02*R,.16*R,h); if(h<0.) gl_Position=vec4(3.,3.,3.,1.); vR=a.w*uDpr; vS=s; gl_PointSize=2.*vR*1.5+4.; }`;
const DOT_F = `#version 300 es
precision highp float; in vec4 vC; in float vR; flat in vec2 vS; uniform float uDpr; out vec4 o;
/* how far inside a star, in pixels: the curve |x|^p + |y|^p = 1 draws the four long points */
float arm(vec2 q,float r,float p){ q=abs(q)/r; return (1.-pow(pow(q.x,p)+pow(q.y,p),1./p))*r; }
float shape(vec2 q,float r){
  if(vS.x<.5){ vec2 t=vec2(q.x+q.y,q.y-q.x)*.70710678; return max(arm(q,r,.62),arm(t,r*.80,.58)); }
  if(vS.x<1.5) return arm(q,r,.64); if(vS.x<2.5) return (r-abs(q.x)-abs(q.y))*.8; return r-length(q); }
void main(){
  vec2 q=(gl_PointCoord-.5)*(2.*vR*1.5+4.); float d=shape(q,vR), e=shape(q,vR+1.7*uDpr), in_=clamp(d+.5,0.,1.), out_=clamp(e+.5,0.,1.);
  vec3 ink=vec3(.060,.036,.030), c=mix(ink,vC.rgb,in_); if(vS.x>3.5){ float hole=clamp(d-1.7*uDpr+.5,0.,1.); c=mix(c,ink,hole); }
  if(vS.y>.5){ float x=clamp(1.-length(q)/(vR*1.5+1.5),0.,1.); vec3 halo=vC.rgb; float ha=x*x*.55; float a=max(out_,ha*(1.-out_)); o=vec4(mix(halo,c,out_)*a*vC.a,a*vC.a); return; }
  o=vec4(c*out_*vC.a,out_*vC.a);
}`;

/* the step between two dashes that shows as about `want` radians: [the power of two below it, how far on the way to the next].
   Even dashes most of the time, and a short passage where they pair up */
export const dashOf = want => { const l = Math.log2(want), k = Math.floor(l); return [2 ** k, smooth(.7, 1, l - k)]; };

export class Globe {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    this.canvas = canvas; this.meshes = {}; this.lines = {}; this.tex = {}; this.lamps = []; this.init();
  }
  init() {
    const gl = this.gl;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = (v, f, pin) => {
      const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); (pin || []).forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + [gl.getProgramInfoLog(p), gl.getShaderInfoLog(a), gl.getShaderInfoLog(b)].join(' '));
      const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = gl.getUniformLocation(p, k); } return { p, u };
    };
    this.P = { sky: prog(SKY_V, SKY_F, ['q']), land: prog(LAND_V, LAND_F), line: prog(LINE_V, LINE_F), dot: prog(DOT_V, DOT_F) };
    this.buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
    this.quad = this.buf(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1])); this.full = this.buf(new Float32Array([-1, -1, 3, -1, -1, 3])); this.dotSets = {};
    this.skyVao = gl.createVertexArray(); gl.bindVertexArray(this.skyVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.full); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.segVao = gl.createVertexArray(); gl.bindVertexArray(this.segVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const i of [2, 3]) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
    this.dotVao = gl.createVertexArray(); gl.bindVertexArray(this.dotVao); for (const i of [2, 3, 4]) gl.enableVertexAttribArray(i); gl.bindVertexArray(null);
    this.blank = this.texture(1, 1, new Uint8Array([140])); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
  }
  texture(w, h, data, soft) {
    const gl = this.gl, t = gl.createTexture(), f = soft ? gl.LINEAR : gl.NEAREST; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  setGlow(w, h, data) { if (this.tex.glow) this.gl.deleteTexture(this.tex.glow); this.tex.glow = this.texture(w, h, data, true); }
  setImage(name, img) {
    const gl = this.gl, t = gl.createTexture(), max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    if (img.width > max) { const c = document.createElement('canvas'); c.width = max; c.height = max / 2; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); img = c; }
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.tex[name] = t;
  }
  setMesh(key, m) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao); this.buf(m.pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW); gl.bindVertexArray(null); this.meshes[key] = { m, vao, line: this.buf(m.line) };
  }
  setLines(key, l) { this.lines[key] = { l, b: this.buf(l.line) }; }
  /* a named list of { v: [x, y, z], r (px), c: [r, g, b, a], s: shape, hot } */
  setDots(name, list) { const gl = this.gl, f = new Float32Array(list.length * 10), D = this.dotSets[name] = this.dotSets[name] || { b: gl.createBuffer() }; list.forEach((d, i) => f.set([...d.v, d.r, ...d.c, d.s, d.hot ? 1 : 0], i * 10)); gl.bindBuffer(gl.ARRAY_BUFFER, D.b); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW); D.n = list.length; }

  begin(v, S) {                                                     // v from view.js look(), in CSS pixels; S: { dim, lamps: [{ v, r, a }] }
    const gl = this.gl, k = this.dpr, W = this.canvas.width, H = this.canvas.height; this.v = v; this.S = S; gl.viewport(0, 0, W, H);
    this.lens = [v.f * k, v.cx * k, v.cy * k, H]; const r = Math.hypot(...v.eye); this.z = [Math.max(1e-4, (r - 1) * .2), r + 1]; this.lim = Math.acos(Math.min(1, 1 / r));
    this.lod = Math.max(0, Math.log2(Math.max(1e-6, v.d / this.lens[0]) * 4096 / 6.2832)) - .4;
    /* close up the picture of the mountains has no more detail to give: it steps back rather than turn to mist */
    const px = this.lens[0] / this.dpr / Math.max(1e-6, v.d) * 6.2832 / 4096; this.plain = 1 - .62 * Math.min(1, Math.max(0, (px - 4.5) / 9));
    this.lampV = new Float32Array(64); this.lampA = new Float32Array(16); S.lamps.slice(0, 16).forEach((l, i) => { this.lampV.set([...l.v, l.r], 4 * i); this.lampA[i] = l.a; }); this.lampN = Math.min(16, S.lamps.length);
  }
  use(P) {
    const gl = this.gl, u = P.u, v = this.v; gl.useProgram(P.p); gl.uniform3fv(u.uEye, v.eye); if (u.uRight) gl.uniform3fv(u.uRight, v.right); if (u.uUp) gl.uniform3fv(u.uUp, v.up); if (u.uFwd) gl.uniform3fv(u.uFwd, v.fwd);
    if (u.uLens) gl.uniform4fv(u.uLens, this.lens); if (u.uSize) gl.uniform2f(u.uSize, this.canvas.width, this.canvas.height); if (u.uZ) gl.uniform2fv(u.uZ, this.z); return u;
  }
  light(u) {
    const gl = this.gl; gl.uniform1f(u.uLod, this.lod); gl.uniform1f(u.uDim, this.S.dim); gl.uniform1f(u.uHasRelief, this.tex.relief ? this.plain : 0); gl.uniform1f(u.uHasGlow, this.tex.glow ? 1 : 0);
    gl.uniform4fv(u.uLamp, this.lampV); gl.uniform1fv(u.uLampA, this.lampA); gl.uniform1i(u.uLamps, this.lampN);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex.relief || this.blank); gl.uniform1i(u.uRelief, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tex.glow || this.blank); gl.uniform1i(u.uGlow, 2); gl.activeTexture(gl.TEXTURE0);
  }
  sky(grid) { const gl = this.gl; gl.disable(gl.BLEND); const u = this.use(this.P.sky); this.light(u); gl.uniform1f(u.uGrid, grid); gl.bindVertexArray(this.skyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); }
  /* is a cone (centre, angle) possibly on screen? the horizon, then a loose cone around the view */
  seen(c, i, r) {
    const e = this.v.eye, n = Math.hypot(...e), d = (c[i] * e[0] + c[i + 1] * e[1] + c[i + 2] * e[2]) / n; if (r > 2) return true;
    if (Math.acos(Math.max(-1, Math.min(1, d))) > this.lim + r + .02) return false;
    if (this.v.d > .6) return true;
    if (!this.ground || this.ground.v !== this.v) { const v = this.v; this.ground = { v, c: [0, 1, 2].map(k => v.eye[k] + v.fwd[k] * v.d), r: v.d * Math.hypot(v.cx + Math.abs(v.W / 2 - v.cx), v.cy + Math.abs(v.H / 2 - v.cy)) / v.f * 1.9 + v.d * .2 }; }
    const g = this.ground; return Math.acos(Math.max(-1, Math.min(1, c[i] * g.c[0] + c[i + 1] * g.c[1] + c[i + 2] * g.c[2]))) < g.r + r;
  }
  land(key) {
    const gl = this.gl, x = this.meshes[key]; if (!x) return; const u = this.use(this.P.land), m = x.m; this.light(u); gl.bindVertexArray(x.vao);
    let s = 0, n = 0; const go = () => { if (n) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, s * 4); n = 0; };
    for (let f = 0; f < m.ids.length; f++) { if (!this.seen(m.caps, 4 * f, m.caps[4 * f + 3])) { go(); continue; } const a = m.tri[2 * f]; if (!n) s = a; n += m.tri[2 * f + 1]; } go();
  }
  segs(buffer, start, n) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 24, start * 24); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 24, start * 24 + 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
  lineSet(c, w, o = {}) { const gl = this.gl, u = this.use(this.P.line); gl.uniform2fv(u.uDash, o.dash ? dashOf(o.dash * this.v.d / this.v.f) : [0, 0]); gl.uniform4fv(u.uC, c); gl.uniform1f(u.uW, w * this.dpr); gl.uniform1f(u.uLift, o.lift || 0); gl.uniform1f(u.uGlowing, o.glow ? 1 : 0); if (o.glow) gl.blendEquation(gl.MAX); gl.bindVertexArray(this.segVao); }
  chunks(b, list, c, w) { this.lineSet(c, w); for (const k of list) if (this.seen(k.c, 0, k.r)) this.segs(b, k.s, k.n); }
  coast(key, c, w) { const x = this.meshes[key]; if (x) this.chunks(x.line, x.m.chunks, c, w); }
  river(key, c, w) { const x = this.lines[key]; if (x) this.chunks(x.b, x.l.chunks, c, w); }
  /* a named path over the sphere: points are unit vectors, null lifts the pen */
  setPath(name, points) { const gl = this.gl, f = [], u = []; let far = 0; for (let i = 0; i + 1 < points.length; i++) if (points[i] && points[i + 1]) { const w = angle(points[i], points[i + 1]); f.push(...points[i], ...points[i + 1]); u.push(far, far += w); } const p = (this.paths = this.paths || {})[name] = this.paths[name] || { b: gl.createBuffer(), u: gl.createBuffer() }; for (const [b, d] of [[p.b, f], [p.u, u]]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW); } p.n = f.length / 6; }
  path(name, c, w, o) { const p = this.paths?.[name]; if (!p?.n) return; const gl = this.gl; this.lineSet(c, w, o); if (o?.dash) { gl.bindBuffer(gl.ARRAY_BUFFER, p.u); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(4, 1); } this.segs(p.b, 0, p.n); if (o?.dash) gl.disableVertexAttribArray(4); gl.blendEquation(gl.FUNC_ADD); }
  points(name) { const gl = this.gl, D = this.dotSets[name]; if (!D?.n) return; const u = this.use(this.P.dot); gl.uniform1f(u.uDpr, this.dpr); gl.bindVertexArray(this.dotVao); gl.bindBuffer(gl.ARRAY_BUFFER, D.b); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 40, 16); gl.vertexAttribPointer(4, 2, gl.FLOAT, false, 40, 32); gl.drawArrays(gl.POINTS, 0, D.n); }
  resize(w, h, dpr) { this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; return true; } return false; }
}
