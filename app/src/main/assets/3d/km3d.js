// KM3D: small WebGL2 renderer for Khel Mela: lit low-poly meshes, sunset sky, fog, water, neon glow (bloom).
(function () {
  'use strict';
  const M = {};
  // ---------- math ----------
  function persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), nf = 1 / (n - f); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]; }
  function lookAt(e, c, u) {
    let z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
  }
  function mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  M.norm = norm;
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  M.hex = hex;
  function rot(v, r) { // euler x, y, z
    let [x, y, z] = v;
    if (r[0]) { const c = Math.cos(r[0]), s = Math.sin(r[0]); [y, z] = [y * c - z * s, y * s + z * c]; }
    if (r[2]) { const c = Math.cos(r[2]), s = Math.sin(r[2]); [x, y] = [x * c - y * s, x * s + y * c]; }
    if (r[1]) { const c = Math.cos(r[1]), s = Math.sin(r[1]); [x, z] = [x * c + z * s, -x * s + z * c]; }
    return [x, y, z];
  }

  // ---------- mesh builder: pos3 nrm3 col3 mat1 ----------
  M.Mesh = function () { this.d = []; };
  M.Mesh.prototype.tri = function (a, b, c, n, col, mat) { const d = this.d; [a, b, c].forEach((p) => d.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], mat)); };
  M.Mesh.prototype.quad = function (a, b, c, e, col, mat) { const n = norm(cross(sub(b, a), sub(c, a))); this.tri(a, b, c, n, col, mat); this.tri(a, c, e, n, col, mat); };
  // box centred at (x, y-bottom, z); r = euler rotation around its base centre
  M.Mesh.prototype.box = function (x, y, z, w, h, dd, color, mat, r, shadeTop) {
    const col = typeof color === 'string' ? hex(color) : color; mat = mat || 0; r = r || [0, 0, 0];
    const hw = w / 2, hd = dd / 2;
    const P = (px, py, pz) => { const q = rot([px, py, pz], r); return [q[0] + x, q[1] + y, q[2] + z]; };
    const v = [P(-hw, 0, -hd), P(hw, 0, -hd), P(hw, h, -hd), P(-hw, h, -hd), P(-hw, 0, hd), P(hw, 0, hd), P(hw, h, hd), P(-hw, h, hd)];
    const top = shadeTop ? hex(shadeTop) : col;
    this.quad(v[4], v[5], v[6], v[7], col, mat); this.quad(v[1], v[0], v[3], v[2], col, mat);
    this.quad(v[0], v[4], v[7], v[3], col, mat); this.quad(v[5], v[1], v[2], v[6], col, mat);
    this.quad(v[7], v[6], v[2], v[3], top, mat); this.quad(v[0], v[1], v[5], v[4], col, mat);
    return this;
  };
  // flat plane on y
  M.Mesh.prototype.plane = function (x0, z0, x1, z1, y, color, mat) { const col = typeof color === 'string' ? hex(color) : color; this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col, mat || 0); return this; };
  // cylinder-ish (n sides) standing at x,y,z
  M.Mesh.prototype.cyl = function (x, y, z, r0, r1, h, n, color, mat, r) {
    const col = typeof color === 'string' ? hex(color) : color; r = r || [0, 0, 0];
    const P = (px, py, pz) => { const q = rot([px, py, pz], r); return [q[0] + x, q[1] + y, q[2] + z]; };
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2;
      this.quad(P(Math.cos(a) * r0, 0, Math.sin(a) * r0), P(Math.cos(a) * r1, h, Math.sin(a) * r1), P(Math.cos(b) * r1, h, Math.sin(b) * r1), P(Math.cos(b) * r0, 0, Math.sin(b) * r0), col, mat || 0);
      this.tri(P(0, h, 0), P(Math.cos(b) * r1, h, Math.sin(b) * r1), P(Math.cos(a) * r1, h, Math.sin(a) * r1), rot([0, 1, 0], r), col, mat || 0);
    }
    return this;
  };
  // sphere (low poly)
  M.Mesh.prototype.ball = function (x, y, z, rad, color, mat, sy, res) {
    const col = typeof color === 'string' ? hex(color) : color, N = res ? res * 2 : 10, S = res || 7; sy = sy || 1;
    const p = (i, j) => { const th = i / N * Math.PI * 2, ph = j / S * Math.PI; return [x + Math.cos(th) * Math.sin(ph) * rad, y + Math.cos(ph) * rad * sy, z + Math.sin(th) * Math.sin(ph) * rad]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); const cn = norm(sub([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], [x, y, z])); this.tri(a, c, b, cn, col, mat || 0); this.tri(a, d, c, cn, col, mat || 0); }
    return this;
  };

  // ---------- shaders ----------
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in float m;
  uniform mat4 vp, model; out vec3 vN; out vec3 vC; out vec3 vW; out float vM;
  void main(){ vec4 w=model*vec4(p,1.); vN=mat3(model)*n; vC=c; vW=w.xyz; vM=m; gl_Position=vp*w; }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vN; in vec3 vC; in vec3 vW; in float vM; out vec4 o;
  uniform vec3 sunDir, sunCol, skyCol, gndCol, fogCol, camPos, horizon; uniform float fogD, time;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){
    vec3 nn=normalize(vN); float dist=length(camPos-vW); vec3 v=normalize(camPos-vW);
    float diff=max(dot(nn,sunDir),0.); vec3 hemi=mix(gndCol,skyCol,nn.y*.5+.5);
    float rim=pow(1.-max(dot(nn,v),0.),3.)*.35;
    vec3 col=vC*(hemi*.78+sunCol*diff*1.0)+sunCol*rim*.25;
    if(vM>1.5){ // water
      vec2 q=vW.xz*.35+vec2(time*.3,time*.1); vec3 wn=normalize(vec3((nz(q)-.5)*.35,1.,(nz(q+7.)-.5)*.35));
      vec3 r=reflect(-v,wn); float fr=pow(1.-max(dot(wn,v),0.),4.);
      float s=pow(max(dot(r,sunDir),0.),60.)*2.5+pow(max(dot(r,sunDir),0.),8.)*.35;
      vec3 refl=mix(vec3(.32,.2,.58),horizon,.35); col=mix(vec3(.04,.06,.22),refl,.18+fr*.5)+sunCol*s; col+=vec3(.6,.7,1.)*smoothstep(.93,1.,nz(q*3.))*.12;
    } else if(vM>2.5){ // building facade with windows
      vec2 q = abs(nn.x)>.5 ? vec2(vW.z,vW.y) : vec2(vW.x,vW.y); vec2 cell=vec2(2.6,3.1); vec2 f=fract(q/cell); vec2 id=floor(q/cell);
      bool win = abs(nn.y)<.5 && vW.y>3.2 && f.x>.18 && f.x<.82 && f.y>.22 && f.y<.78;
      if(win){ float lit=step(.62,h(id+floor(vW.xz/37.)*1.7)); vec3 r=reflect(-v,nn); vec3 glass=mix(vec3(.06,.07,.2),horizon*.8,clamp(r.y*.5+.5,0.,1.)*.6)+sunCol*pow(max(dot(r,sunDir),0.),30.)*.8;
        col = mix(glass, vec3(1.,.82,.55)*1.25, lit); }
    } else if(vM>.05){ col+=vC*vM*2.2; }
    if(vM<=.05 && nn.y>.9 && vW.y<.08){ col*=.85+.3*nz(vW.xz*2.); }
    float f=1.-exp(-dist*fogD); col=mix(col,fogCol,clamp(f,0.,1.));
    o=vec4(col,1.);
  }`;
  const QV = `#version 300 es
  layout(location=0) in vec2 p; out vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  const SKY = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform vec3 fw, rt, up, sunDir, sunCol; uniform float tanF, asp, time;
  uniform vec3 top, mid, low, horizon;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*nz(p);p*=2.03;a*=.5;}return s;}
  void main(){
    vec2 s=uv*2.-1.; vec3 d=normalize(fw+s.x*asp*tanF*rt+s.y*tanF*up);
    float y=d.y; vec3 c = y>.25? mix(mid,top,smoothstep(.25,.75,y)) : y>.04? mix(low,mid,smoothstep(.04,.25,y)) : mix(horizon,low,smoothstep(-.02,.04,y));
    float sd=max(dot(d,sunDir),0.);
    c+=sunCol*(pow(sd,600.)*4.+pow(sd,24.)*.4+pow(sd,4.)*.12);
    if(y>0.){ vec2 cp=d.xz/(y+.08)*1.6+vec2(time*.02,0.); float cl=smoothstep(.55,.85,fbm(cp*vec2(.6,2.2)));
      vec3 cc=mix(vec3(.35,.12,.42),sunCol*1.1,pow(sd,3.)); c=mix(c,cc,cl*.75*smoothstep(0.,.18,y)*(1.-smoothstep(.45,.8,y))); }
    o=vec4(c,1.);
  }`;
  const BRIGHT = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; void main(){ vec3 c=texture(t,uv).rgb; float l=max(max(c.r,c.g),c.b); o=vec4(c*smoothstep(.82,1.,l),1.); }`;
  const BLUR = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 dir;
  void main(){ vec3 s=texture(t,uv).rgb*.227; s+=texture(t,uv+dir*1.38).rgb*.316; s+=texture(t,uv-dir*1.38).rgb*.316; s+=texture(t,uv+dir*3.23).rgb*.07; s+=texture(t,uv-dir*3.23).rgb*.07; o=vec4(s,1.); }`;
  const COMP = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform sampler2D a, b; uniform float bloom;
  void main(){ vec3 c=texture(a,uv).rgb+texture(b,uv).rgb*bloom; c=c*1.12/(1.+c*.38); c=pow(c,vec3(1.02));
    float vg=smoothstep(1.25,.35,length(uv-.5)*1.4); c*=mix(.72,1.,vg); c=mix(c,c*vec3(1.04,.97,1.06),.6); o=vec4(c,1.); }`;

  function prog(gl, vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach((s) => { const sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }
  function fbo(gl, w, h, depth) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); }
    return { f, t, w, h };
  }

  // ---------- renderer ----------
  M.Renderer = function (canvas, opt) {
    opt = opt || {};
    const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL2 not available');
    this.gl = gl; this.canvas = canvas; this.ss = opt.ss || 1; this.maxDpr = opt.maxDpr || 2;
    this.main = prog(gl, VS, FS); this.sky = prog(gl, QV, SKY); this.bright = prog(gl, QV, BRIGHT); this.blur = prog(gl, QV, BLUR); this.comp = prog(gl, QV, COMP);
    this.qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.meshes = [];
    this.env = {
      sunDir: norm([-0.55, 0.16, -0.82]), sunCol: hex('#FFB27A'), skyCol: hex('#7A5BC9'), gndCol: hex('#5A2A40'),
      fogCol: hex('#C2608E'), fogD: 0.0065, horizon: hex('#FF9A7A'), top: hex('#1C0B45'), mid: hex('#7A2A8C'), low: hex('#E8607E'), bloom: 0.75
    };
    this.resize();
  };
  M.Renderer.prototype.resize = function () {
    const c = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr || 2);
    c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr);
    const gl = this.gl, W = Math.round(c.width * this.ss), H = Math.round(c.height * this.ss);
    this.sceneF = fbo(gl, W, H, true); this.b1 = fbo(gl, W >> 2, H >> 2); this.b2 = fbo(gl, W >> 2, H >> 2);
  };
  M.Renderer.prototype.add = function (mesh, box, dynamic) {
    const gl = this.gl, data = new Float32Array(mesh.d), vao = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach((a) => { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 40, a[2]); });
    gl.bindVertexArray(null); const m = { vao, n: data.length / 10, box }; if (!dynamic) this.meshes.push(m); return m;
  };
  M.Renderer.prototype.quad = function (p) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  M.Renderer.prototype.render = function (cam, time, dyn) {
    const gl = this.gl, e = this.env, S = this.sceneF, asp = S.w / S.h, fov = cam.fov || 0.9;
    const view = lookAt(cam.eye, cam.at, [0, 1, 0]), vp = mul(persp(fov, asp, 0.1, 600), view);
    const fw = norm(sub(cam.at, cam.eye)), rt = norm(cross(fw, [0, 1, 0])), up = cross(rt, fw);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.viewport(0, 0, S.w, S.h); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
    const sk = this.sky; gl.useProgram(sk.p);
    gl.uniform3fv(sk.u.fw, fw); gl.uniform3fv(sk.u.rt, rt); gl.uniform3fv(sk.u.up, up); gl.uniform3fv(sk.u.sunDir, e.sunDir); gl.uniform3fv(sk.u.sunCol, e.sunCol);
    gl.uniform1f(sk.u.tanF, Math.tan(fov / 2)); gl.uniform1f(sk.u.asp, asp); gl.uniform1f(sk.u.time, time || 0);
    ['top', 'mid', 'low', 'horizon'].forEach((k) => gl.uniform3fv(sk.u[k], e[k])); this.quad();
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW); gl.disable(gl.CULL_FACE);
    const mp = this.main; gl.useProgram(mp.p); gl.uniformMatrix4fv(mp.u.vp, false, vp); gl.uniformMatrix4fv(mp.u.model, false, IDENT);
    ['sunDir', 'sunCol', 'skyCol', 'gndCol', 'fogCol', 'horizon'].forEach((k) => gl.uniform3fv(mp.u[k], e[k]));
    gl.uniform3fv(mp.u.camPos, cam.eye); gl.uniform1f(mp.u.fogD, e.fogD); gl.uniform1f(mp.u.time, time || 0);
    const far = cam.far || 1e9;
    this.meshes.forEach((m) => {
      if (m.box) { const cx = (m.box[0] + m.box[2]) / 2, cz = (m.box[1] + m.box[3]) / 2, rad = Math.hypot(m.box[2] - m.box[0], m.box[3] - m.box[1]) / 2;
        const dx = cx - cam.eye[0], dz = cz - cam.eye[2], dist = Math.hypot(dx, dz);
        if (dist - rad > far) return; if (dist > rad && (dx * fw[0] + dz * fw[2]) / dist < -0.35 && dist - rad > 8) return; }
      gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); });
    if (dyn) dyn.forEach((d) => { gl.uniformMatrix4fv(mp.u.model, false, d.M); gl.bindVertexArray(d.m.vao); gl.drawArrays(gl.TRIANGLES, 0, d.m.n); });
    gl.uniformMatrix4fv(mp.u.model, false, IDENT);
    gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST);
    // bloom
    const B1 = this.b1, B2 = this.b2;
    gl.bindFramebuffer(gl.FRAMEBUFFER, B1.f); gl.viewport(0, 0, B1.w, B1.h); gl.useProgram(this.bright.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.t); gl.uniform1i(this.bright.u.t, 0); this.quad();
    for (let i = 0; i < 3; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, B2.f); gl.useProgram(this.blur.p); gl.bindTexture(gl.TEXTURE_2D, B1.t); gl.uniform2f(this.blur.u.dir, (1 + i) / B1.w, 0); this.quad();
      gl.bindFramebuffer(gl.FRAMEBUFFER, B1.f); gl.bindTexture(gl.TEXTURE_2D, B2.t); gl.uniform2f(this.blur.u.dir, 0, (1 + i) / B1.h); this.quad();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.useProgram(this.comp.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.t); gl.uniform1i(this.comp.u.a, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B1.t); gl.uniform1i(this.comp.u.b, 1); gl.uniform1f(this.comp.u.bloom, e.bloom); this.quad();
    gl.activeTexture(gl.TEXTURE0);
  };
  const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  M.mat = {
    ident: () => IDENT.slice(), mul,
    T: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
    Ry: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    Rx: (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    Rz: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  };
  window.KM3D = M;
})();
