/* Méridien — the renderer. Plain WebGL 2, no library: the sea, the air and the space around come from one full-screen shader
   that intersects each pixel's ray with the sphere; land, borders and the raised country are drawn over it.
   Everything is lit by where the Sun really is (sun.js). */

const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform vec3 uEye, uRight, uUp, uFwd; uniform vec4 uLens;   /* f, cx, cy, height — in device pixels */
uniform vec2 uSize; uniform vec2 uZ;`;
const CLIP = `
vec4 clip(vec3 p){ vec3 e=p-uEye; float z=dot(e,uFwd); vec2 s=vec2(dot(e,uRight),dot(e,uUp));
  return vec4((2.*uLens.x*s.x+z*(2.*uLens.y-uSize.x))/uSize.x, (2.*uLens.x*s.y+z*(uSize.y-2.*uLens.z))/uSize.y, (z*(uZ.y+uZ.x)-2.*uZ.y*uZ.x)/(uZ.y-uZ.x), z); }`;
const SHADE = `
uniform sampler2D uRelief, uLights; uniform vec3 uSun; uniform float uLod, uNight, uRel, uHasRelief, uHasLights;
vec2 geo(vec3 n){ return vec2(atan(n.y,n.x)*.15915494+.5, .5-asin(clamp(n.z,-1.,1.))*.31830989); }
float daylight(vec3 n){ return smoothstep(-.12,.17,dot(n,uSun)); }
vec3 air(vec3 n, vec3 v, vec3 c){               /* the thin blue veil that thickens towards the limb */
  float s=dot(n,uSun), rim=pow(1.-clamp(dot(n,v),0.,1.),3.2);
  vec3 tint=mix(vec3(.95,.45,.22),vec3(.36,.68,1.),smoothstep(-.08,.28,s));
  return mix(c,tint*(.25+.75*smoothstep(-.2,.3,s)),rim*(.12+.62*smoothstep(-.22,.25,s))); }`;

const SKY_V = `#version 300 es
in vec2 q; void main(){ gl_Position=vec4(q,1.,1.); }`;
const SKY_F = COMMON + SHADE + `
uniform float uGrid; out vec4 o;
float hash(vec3 p){ p=fract(p*.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float grid(float x,float w){ float d=fwidth(x); return 1.-smoothstep(0.,1.,abs(fract(x-.5)-.5)/max(d,1e-6)/w); }
void main(){
  vec2 px=vec2(gl_FragCoord.x,uLens.w-gl_FragCoord.y);
  vec3 r=normalize(uFwd+uRight*(px.x-uLens.y)/uLens.x+uUp*(uLens.z-px.y)/uLens.x);
  float B=dot(uEye,r), C=dot(uEye,uEye)-1., D=B*B-C, far=smoothstep(.02,.7,uEye.x*uEye.x+uEye.y*uEye.y+uEye.z*uEye.z-1.);
  /* how close the ray passes to the Earth, for the glow outside the limb */
  vec3 m=uEye-B*r; float h=max(length(m)-1.,0.); vec3 mn=normalize(m); float ms=dot(mn,uSun);
  vec3 c=vec3(.016,.024,.044);
  if(D<0.||B>0.){
    vec3 g=r*190., i=floor(g); float k=hash(i); if(k>.9965){ vec3 f=fract(g)-.5; c+=vec3(.75,.82,1.)*(.10+.42*fract(k*913.))*smoothstep(.34,.0,length(f)); }
    float a=exp(-h*34.)*.50+exp(-h*10.)*.13; vec3 t=mix(vec3(.98,.42,.18),vec3(.30,.62,1.),smoothstep(-.12,.26,ms));
    c+=t*a*(.045+.95*smoothstep(-.30,.30,ms));
    o=vec4(c+(hash(vec3(px,1.))-.5)/255.,1.); return;
  }
  vec3 n=normalize(uEye+(-B-sqrt(D))*r); vec2 uv=geo(n);
  float rel=mix(.55,textureLod(uRelief,uv,uLod).r,uHasRelief), day=mix(1.,daylight(n),uNight), s=dot(n,uSun);
  vec3 sea=mix(vec3(.050,.142,.220),vec3(.118,.300,.395),smoothstep(.30,.78,rel)); sea*=.86+.14*smoothstep(0.,.8,s);
  vec3 dark=vec3(.020,.040,.078)*(.75+.6*rel);
  float deg=mix(15.,5.,step(uEye.x*uEye.x+uEye.y*uEye.y+uEye.z*uEye.z,2.6)); vec2 ll=vec2(uv.x*360.,uv.y*180.)/deg;
  float line=max(grid(ll.x,1.1)*smoothstep(.02,.06,uv.y)*smoothstep(.98,.94,uv.y),grid(ll.y,1.1)); float zero=1.-smoothstep(0.,1.6,abs(uv.x-.5)/max(fwidth(uv.x),1e-7));
  vec3 col=mix(dark,sea,day); col+=vec3(.62,.80,.90)*(line*.060+zero*.12)*uGrid*(.45+.55*day);
  vec3 v=-r, hv=normalize(uSun+v); col+=vec3(1.,.90,.72)*pow(max(dot(n,hv),0.),110.)*.17*day*smoothstep(1.2,4.,dot(uEye,uEye)-1.);
  col=mix(col,air(n,v,col),far);
  o=vec4(col+(hash(vec3(px,2.))-.5)/255.,1.);
}`;

const LAND_V = COMMON + CLIP + `
layout(location=0) in vec3 p; layout(location=1) in uint id;
uniform mat3 uM; uniform float uLift; uniform sampler2D uTint; uniform vec4 uFlat; out vec3 vP; flat out vec4 vC;
void main(){ vec3 w=uM*p; vP=w; vC=uFlat.a>=0.?uFlat:texelFetch(uTint,ivec2(int(id)&255,int(id)>>8),0); gl_Position=clip(normalize(w)*(1.+uLift)); }`;
const LAND_F = COMMON + SHADE + `
in vec3 vP; flat in vec4 vC; uniform float uAlpha, uLift, uPlain, uCity; out vec4 o;
void main(){
  vec3 n=normalize(vP); if(dot(n,uEye)*(1.+uLift)<1.) discard;
  if(uPlain>.5){ o=vec4(vC.rgb*uAlpha,uAlpha); return; }
  vec2 uv=geo(n); float s=dot(n,uSun), rel=mix(.86,textureLod(uRelief,uv,uLod).r,uHasRelief), day=mix(1.,daylight(n),uNight);
  float r=mix(1.,.38+.70*rel,uRel); vec3 d=vC.rgb*r*(.80+.22*smoothstep(-.05,.75,mix(.6,s,uNight)));
  d*=mix(vec3(1.10,.86,.70),vec3(1.),smoothstep(.0,.24,mix(1.,s,uNight)));
  float lum=textureLod(uLights,uv,uLod).r*uHasLights*mix(uCity,.9,vC.a);
  vec3 dark=vec3(.062,.092,.150)*(.62+.62*rel)+vC.rgb*.055;
  dark+=vec3(1.,.70,.34)*pow(lum,1.25)*1.35+vec3(1.,.42,.12)*lum*.18;
  dark=mix(dark,d*.90+vec3(1.,.66,.26)*lum*.22,vC.a);           /* the chosen country carries its own lamp */
  vec3 col=mix(dark,d,day), v=normalize(uEye-n);
  float far=smoothstep(.02,.7,dot(uEye,uEye)-1.); col=mix(col,air(n,v,col),far);
  o=vec4(col*uAlpha,uAlpha);
}`;

const LINE_V = COMMON + CLIP + `
layout(location=0) in vec2 q; layout(location=2) in vec3 a; layout(location=3) in vec3 b;
uniform mat3 uM; uniform float uLift, uW, uNight; uniform vec3 uSun; uniform vec4 uC, uN; out vec2 vP; flat out vec2 vB; out float vF; flat out vec4 vC;
vec2 scr(vec3 e,float z){ return vec2(uLens.y+uLens.x*dot(e,uRight)/z, uLens.z-uLens.x*dot(e,uUp)/z); }
void main(){
  float k=1.+uLift; vec3 wa=uM*a*k, wb=uM*b*k, ea=wa-uEye, eb=wb-uEye; float za=dot(ea,uFwd), zb=dot(eb,uFwd), va=dot(wa,uEye)-1., vb=dot(wb,uEye)-1.;
  if(za<1e-5||zb<1e-5||max(va,vb)<0.){ gl_Position=vec4(3.,3.,3.,1.); return; }
  vec2 sa=scr(ea,za), sb=scr(eb,zb), d=sb-sa; float L=length(d); d=L>1e-3?d/L:vec2(1.,0.); float r=uW*.5+.8;
  vec2 p=mix(sa-d*r,sb+d*r,q.x)+vec2(-d.y,d.x)*q.y*r; vP=p-sa; vB=sb-sa;
  vC=mix(uC,uN,uNight*(1.-smoothstep(-.10,.12,dot(wa,uSun)))); float R=dot(uEye,uEye)-1.; vF=smoothstep(0.,.10*R,mix(va,vb,q.x));
  float z=mix(za,zb,q.x); gl_Position=vec4((p.x/uSize.x*2.-1.)*z,(1.-p.y/uSize.y*2.)*z,((z*(uZ.y+uZ.x)-2.*uZ.y*uZ.x)/(uZ.y-uZ.x))-.0004*z,z);
}`;
const LINE_F = `#version 300 es
precision highp float; in vec2 vP; flat in vec2 vB; in float vF; flat in vec4 vC; uniform float uW, uGlow; out vec4 o;
void main(){
  float L=dot(vB,vB), t=L>0.?clamp(dot(vP,vB)/L,0.,1.):0., d=length(vP-vB*t), r=uW*.5, a;
  if(uGlow>.5){ float x=clamp(1.-d/r,0.,1.); a=x*x*(.35+.65*x); } else a=clamp(r+.5-d,0.,1.);
  a*=vC.a*vF; if(a<.003) discard; o=vec4(vC.rgb*a,a);
}`;
const WALL_V = COMMON + CLIP + `
layout(location=0) in vec2 q; layout(location=2) in vec3 a; layout(location=3) in vec3 b; uniform mat3 uM; uniform vec2 uH; out float vH; out vec3 vP; flat out float vS;
void main(){ vec3 A=uM*a,B=uM*b,p=q.x<.5?A:B; float h=q.y*.5+.5; vH=h; vP=p; vec3 out_=normalize(cross(B-A,A)); vS=.5+.5*dot(out_,normalize(uRight*-.6+uUp*.8)); gl_Position=clip(p*(1.+mix(uH.x,uH.y,h))); }`;
const WALL_F = COMMON + `
in float vH; in vec3 vP; flat in float vS; uniform vec4 uC; out vec4 o;
void main(){ if(dot(vP,uEye)<1.) discard; vec3 c=uC.rgb*(.22+.62*vH*vH)*(.62+.5*vS); o=vec4(c*uC.a,uC.a); }`;
const DOT_V = COMMON + CLIP + `
layout(location=2) in vec4 a; layout(location=3) in vec4 c; uniform float uDpr, uLift; out vec4 vC; out float vR;
void main(){ gl_Position=clip(a.xyz*(1.+uLift)); float s=dot(a.xyz,uEye)-1.; float R=dot(uEye,uEye)-1.; vC=c; vC.a*=smoothstep(0.,.12*R,s); if(s<0.) gl_Position=vec4(3.,3.,3.,1.); vR=a.w*uDpr; gl_PointSize=2.*vR+3.; }`;
const DOT_F = `#version 300 es
precision highp float; in vec4 vC; in float vR; out vec4 o;
void main(){ float d=length((gl_PointCoord-.5)*(2.*vR+3.)); float a=clamp(vR+.5-d,0.,1.), i=clamp(vR-1.6-d,0.,1.); vec3 c=mix(vec3(.05,.07,.12),vC.rgb,i); o=vec4(c*a*vC.a,a*vC.a); }`;

const I3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);

export class Globe {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, stencil: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    this.canvas = canvas; this.meshes = {}; this.tex = {}; this.init();
  }
  init() {
    const gl = this.gl;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = (v, f, pin) => {
      const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); (pin || []).forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + [gl.getProgramInfoLog(p), gl.getShaderInfoLog(a), gl.getShaderInfoLog(b)].join(' '));
      const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u };
    };
    this.P = { sky: prog(SKY_V, SKY_F, ['q']), land: prog(LAND_V, LAND_F), line: prog(LINE_V, LINE_F), wall: prog(WALL_V, WALL_F), dot: prog(DOT_V, DOT_F) };
    this.buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
    this.quad = this.buf(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1])); this.full = this.buf(new Float32Array([-1, -1, 3, -1, -1, 3])); this.dotSets = {};
    this.skyVao = gl.createVertexArray(); gl.bindVertexArray(this.skyVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.full); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.segVao = gl.createVertexArray(); gl.bindVertexArray(this.segVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const i of [2, 3]) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
    this.dotVao = gl.createVertexArray(); gl.bindVertexArray(this.dotVao); gl.enableVertexAttribArray(2); gl.enableVertexAttribArray(3); gl.bindVertexArray(null);
    this.blank = this.texture(1, 1, new Uint8Array([140])); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
  }
  texture(w, h, data) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); return t;
  }
  setImage(name, img) {
    const gl = this.gl, t = gl.createTexture(), max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    if (img.width > max) { const c = document.createElement('canvas'); c.width = max; c.height = max / 2; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); img = c; }
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.tex[name] = t;
  }
  /* a mesh from mesh.js → buffers on the card, and a small texture holding each feature's colour */
  setMesh(key, m) {
    const gl = this.gl; this.drop(key); const vao = gl.createVertexArray(), bufs = []; const B = d => { const b = this.buf(d); bufs.push(b); return b; };
    gl.bindVertexArray(vao); B(m.pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); B(m.fid); gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_SHORT, 0, 0);
    const ib = gl.createBuffer(); bufs.push(ib); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    const rows = Math.ceil(m.ids.length / 256), tint = gl.createTexture(), px = new Uint8Array(1024 * rows);
    gl.bindTexture(gl.TEXTURE_2D, tint); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.meshes[key] = { m, vao, line: B(m.line), out: B(m.out), tint, px, rows, bufs };
  }
  drop(key) { const gl = this.gl, x = this.meshes[key]; if (!x) return; x.bufs.forEach(b => gl.deleteBuffer(b)); gl.deleteVertexArray(x.vao); gl.deleteTexture(x.tint); delete this.meshes[key]; }
  /* colours: Float32Array [r, g, b, lamp] per feature, 0–1 */
  setTints(key, c) { const x = this.meshes[key], gl = this.gl; if (!x) return; for (let i = 0; i < c.length; i++) x.px[i] = Math.max(0, Math.min(255, c[i] * 255 + .5)); gl.bindTexture(gl.TEXTURE_2D, x.tint); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, x.rows, gl.RGBA, gl.UNSIGNED_BYTE, x.px); }
  /* a named list of { v: [x, y, z], r (px), c: [r, g, b, a] } */
  setDots(name, list) { const gl = this.gl, f = new Float32Array(list.length * 8), D = this.dotSets[name] = this.dotSets[name] || { b: gl.createBuffer() }; list.forEach((d, i) => f.set([...d.v, d.r, ...d.c], i * 8)); gl.bindBuffer(gl.ARRAY_BUFFER, D.b); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW); D.n = list.length; }

  begin(v, S) {                                                     // v from view.js look(), in CSS pixels
    const gl = this.gl, k = this.dpr, W = this.canvas.width, H = this.canvas.height;
    this.v = v; this.S = S; gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1);
    this.lens = [v.f * k, v.cx * k, v.cy * k, H]; const r = Math.hypot(...v.eye); this.z = [Math.max(1e-4, (r - 1) * .2), r + 1]; this.lim = Math.acos(Math.min(1, 1 / r));
    this.lod = Math.max(0, Math.log2(Math.max(1e-6, v.d / this.lens[0]) * 4096 / 6.2832)) - .4;
  }
  use(P) {
    const gl = this.gl, u = P.u, v = this.v; gl.useProgram(P.p); gl.uniform3fv(u.uEye, v.eye); if (u.uRight) gl.uniform3fv(u.uRight, v.right); if (u.uUp) gl.uniform3fv(u.uUp, v.up); if (u.uFwd) gl.uniform3fv(u.uFwd, v.fwd);
    if (u.uLens) gl.uniform4fv(u.uLens, this.lens); if (u.uSize) gl.uniform2f(u.uSize, this.canvas.width, this.canvas.height); if (u.uZ) gl.uniform2fv(u.uZ, this.z); if (u.uM) gl.uniformMatrix3fv(u.uM, false, I3); return u;
  }
  light(u) {
    const gl = this.gl, S = this.S; gl.uniform3fv(u.uSun, S.sun); gl.uniform1f(u.uLod, this.lod); gl.uniform1f(u.uNight, S.night); if (u.uRel) gl.uniform1f(u.uRel, S.relief ?? 1);
    gl.uniform1f(u.uHasRelief, this.tex.relief ? 1 : 0); if (u.uHasLights) gl.uniform1f(u.uHasLights, this.tex.lights ? 1 : 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex.relief || this.blank); gl.uniform1i(u.uRelief, 1);
    if (u.uLights) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tex.lights || this.blank); gl.uniform1i(u.uLights, 2); } gl.activeTexture(gl.TEXTURE0);
  }
  sky(grid) { const gl = this.gl; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); const u = this.use(this.P.sky); this.light(u); gl.uniform1f(u.uGrid, grid); gl.bindVertexArray(this.skyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); }
  /* is a cone (centre, angle) possibly on screen? the horizon, then a loose cone around the view */
  seen(c, i, r) {
    const e = this.v.eye, n = Math.hypot(...e), d = (c[i] * e[0] + c[i + 1] * e[1] + c[i + 2] * e[2]) / n; if (r > 2) return true;
    if (Math.acos(Math.max(-1, Math.min(1, d))) > this.lim + r + .02) return false;
    if (this.v.d > .6) return true;
    if (!this.ground || this.ground.v !== this.v) { const v = this.v; this.ground = { v, c: [0, 1, 2].map(k => v.eye[k] + v.fwd[k] * v.d), r: v.d * Math.hypot(v.cx + Math.abs(v.W / 2 - v.cx), v.cy + Math.abs(v.H / 2 - v.cy)) / v.f * 1.9 + v.d * .2 }; }
    const g = this.ground; return Math.acos(Math.max(-1, Math.min(1, c[i] * g.c[0] + c[i + 1] * g.c[1] + c[i + 2] * g.c[2]))) < g.r + r;
  }
  /* one = only this feature; o: { lift, alpha, M, flat: [r, g, b, lamp], plain } */
  land(key, one = -1, o = {}) {
    const gl = this.gl, x = this.meshes[key]; if (!x) return; const u = this.use(this.P.land), m = x.m; this.light(u); gl.disable(gl.DEPTH_TEST);
    gl.bindTexture(gl.TEXTURE_2D, x.tint); gl.uniform1i(u.uTint, 0); gl.uniform1f(u.uLift, o.lift || 0); gl.uniform1f(u.uAlpha, o.alpha ?? 1); gl.uniform1f(u.uPlain, o.plain ? 1 : 0); gl.uniform1f(u.uCity, this.S.city ?? 1); gl.uniform4fv(u.uFlat, o.flat || [0, 0, 0, -1]); if (o.M) gl.uniformMatrix3fv(u.uM, false, o.M);
    /* a see-through shape paints each pixel once: needle-thin triangles may overlap by a hair, which would show as a bright scratch */
    const once = (o.alpha ?? 1) < 1; if (once) { gl.enable(gl.STENCIL_TEST); gl.clear(gl.STENCIL_BUFFER_BIT); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); }
    gl.bindVertexArray(x.vao); let s = 0, n = 0; const go = () => { if (n) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, s * 4); n = 0; };
    if (one >= 0) { s = m.tri[2 * one]; n = m.tri[2 * one + 1]; }
    else for (let f = 0; f < m.ids.length; f++) { if ((o.skip && o.skip.has(f)) || !this.seen(m.caps, 4 * f, m.caps[4 * f + 3])) { go(); continue; } const a = m.tri[2 * f]; if (!n) s = a; n += m.tri[2 * f + 1]; }
    go(); if (once) gl.disable(gl.STENCIL_TEST);
  }
  segs(buffer, start, n) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 24, start * 24); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 24, start * 24 + 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
  lineSet(c, w, o) { const gl = this.gl, u = this.use(this.P.line); gl.disable(gl.DEPTH_TEST); gl.uniform4fv(u.uC, c); gl.uniform4fv(u.uN, o.night || c); gl.uniform3fv(u.uSun, this.S.sun); gl.uniform1f(u.uNight, this.S.night); gl.uniform1f(u.uW, w * this.dpr); gl.uniform1f(u.uLift, o.lift || 0); gl.uniform1f(u.uGlow, o.glow ? 1 : 0); if (o.M) gl.uniformMatrix3fv(u.uM, false, o.M); if (o.glow) gl.blendEquation(gl.MAX); gl.bindVertexArray(this.segVao); }
  /* kind 0: coasts and outer edges; kind 1: borders between two features */
  borders(key, kind, c, w, o = {}) { const x = this.meshes[key]; if (!x) return; this.lineSet(c, w, o); for (const k of x.m.chunks) if (k.kind === kind && this.seen(k.c, 0, k.r)) this.segs(x.line, k.s, k.n); }
  outline(key, f, c, w, o = {}) { const gl = this.gl, x = this.meshes[key]; if (!x) return; this.lineSet(c, w, o); this.segs(x.out, x.m.outr[2 * f], x.m.outr[2 * f + 1]); gl.blendEquation(gl.FUNC_ADD); }
  walls(key, f, c, h0, h1, o = {}) {
    const gl = this.gl, x = this.meshes[key]; if (!x) return; const u = this.use(this.P.wall); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform4fv(u.uC, c); gl.uniform2f(u.uH, h0, h1); if (o.M) gl.uniformMatrix3fv(u.uM, false, o.M);
    gl.bindVertexArray(this.segVao); this.segs(x.out, x.m.outr[2 * f], x.m.outr[2 * f + 1]); gl.disable(gl.DEPTH_TEST);
  }
  /* a line through the given points of the sphere (the measuring arc of the quiz) */
  setPath(points) { const gl = this.gl, f = new Float32Array(Math.max(0, points.length - 1) * 6); for (let i = 0; i + 1 < points.length; i++) f.set([...points[i], ...points[i + 1]], 6 * i); this.path = this.path || { b: gl.createBuffer(), n: 0 }; gl.bindBuffer(gl.ARRAY_BUFFER, this.path.b); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW); this.path.n = f.length / 6; }
  drawPath(c, w, o = {}) { if (!this.path?.n) return; this.lineSet(c, w, o); this.segs(this.path.b, 0, this.path.n); }
  points(name, lift = 0) { const gl = this.gl, D = this.dotSets[name]; if (!D?.n) return; const u = this.use(this.P.dot); gl.disable(gl.DEPTH_TEST); gl.uniform1f(u.uDpr, this.dpr); gl.uniform1f(u.uLift, lift); gl.bindVertexArray(this.dotVao); gl.bindBuffer(gl.ARRAY_BUFFER, D.b); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 32, 16); gl.drawArrays(gl.POINTS, 0, D.n); }
  resize(w, h, dpr) { this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; return true; } return false; }
}
