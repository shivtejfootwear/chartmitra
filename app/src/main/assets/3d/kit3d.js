// Kit buildings: Quaternius Downtown City + Medieval Village MegaKit parts (CC0), assembled into prefabs at load,
// drawn instanced with one texture array. Near = full detail, far = simplified LOD1, beyond fog = skipped.
(function () {
  const VS = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUV; layout(location=3) in vec4 aC; layout(location=4) in vec4 aI;
  uniform mat4 vp, lvp; uniform vec3 lo, sz; out vec3 vW, vN; out vec2 vUV; out vec4 vC, vL; flat out float vId;
  void main(){ vec3 p = lo + aP*sz; float c = cos(aI.w), s = sin(aI.w); vec3 w = vec3(p.x*c + p.z*s, p.y, -p.x*s + p.z*c) + aI.xyz;
    vN = vec3(aN.x*c + aN.z*s, aN.y, -aN.x*s + aN.z*c); vW = w; vUV = aUV; vC = aC; vL = lvp*vec4(w,1.); vId = aI.x*.13 + aI.z*.071; gl_Position = vp*vec4(w,1.); }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DArray; precision highp sampler2DShadow;
  in vec3 vW, vN; in vec2 vUV; in vec4 vC, vL; flat in float vId; out vec4 o;
  uniform sampler2DArray tex; uniform sampler2DShadow sm; uniform float useShadow, smTexel, fogD, night;
  uniform vec3 sunDir, sunCol, skyCol, gndCol, fogCol, camPos;
  float shadow(){ if(useShadow<.5) return 1.; vec3 q=vL.xyz/vL.w*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.) return 1.; float s=0.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(sm,vec3(q.xy+vec2(x,y)*smTexel,q.z-.002)); return s/9.; }
  void main(){
    float code = floor(vC.a*255.+.5); float win = step(31.5, code); float layer = mod(code, 32.);
    vec3 c = texture(tex, vec3(vUV, layer)).rgb * vC.rgb * 2.;
    vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 v = normalize(camPos - vW);
    float sh = shadow(); float dif = max(dot(n, sunDir), 0.)*sh; vec3 hemi = mix(gndCol, skyCol, n.y*.5+.5);
    vec3 cc = c*(hemi*.92 + sunCol*dif);
    if (win > .5) { float fr = pow(1.-max(dot(n,v),0.), 3.); float lit = step(.45, fract(sin(floor(vW.y/3.)*12.9898 + vId*78.233 + floor(vW.x*.5+vW.z*.5)*3.1)*43758.5));
      vec3 refl = mix(skyCol*.9, fogCol, .3); cc = mix(c*(.35 + night*lit*1.6) + sunCol*pow(max(dot(reflect(-sunDir,n),v),0.),60.)*sh*.8, refl, .28 + fr*.5); }
    float f = 1.-exp(-length(vW-camPos)*fogD); o = vec4(mix(cc, fogCol, clamp(f,0.,1.)), 1.); }`;
  const SVS = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=4) in vec4 aI; uniform mat4 lvp; uniform vec3 lo, sz;
  void main(){ vec3 p = lo + aP*sz; float c = cos(aI.w), s = sin(aI.w); gl_Position = lvp*vec4(vec3(p.x*c + p.z*s, p.y, -p.x*s + p.z*c) + aI.xyz, 1.); }`;
  const SFS = `#version 300 es
  precision mediump float; out vec4 o; void main(){ o = vec4(1.); }`;
  const b64 = (s) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
  const A = (window.KM_ASSETS || {}).kit;
  const KT = { inst: [], ready: false, near: 120, far: 460 };
  KT.has = (n) => !!(A && A.prefabs[n]);
  KT.size = (n) => A.prefabs[n].size;
  KT.box = (n) => { const p = A.prefabs[n]; return [p.lo[0], p.lo[2], p.hi[0], p.hi[2], p.hi[1]]; };
  // place a building: footprint centre x,z on ground y, turned by yaw. returns the instance
  KT.add = (n, x, y, z, yaw) => { if (!KT.has(n)) return null; const it = { n, x, y, z, yaw: yaw || 0 }; KT.inst.push(it); return it; };
  function prog(gl, vs, fs) { const p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach((s) => { const sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }); gl.linkProgram(p);
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; }
  function decode(m) { const q = new Uint16Array(b64(m.p).buffer), nv = q.length / 3, lo = m.lo, hi = m.hi, P = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = lo[k] + q[i * 3 + k] / 65535 * (hi[k] - lo[k]);
    const ib = b64(m.i); return { P, N: new Int8Array(b64(m.n).buffer), UV: new Uint16Array(b64(m.uv).buffer), C: b64(m.c), I: m.i32 ? new Uint32Array(ib.buffer) : new Uint16Array(ib.buffer), nv }; }
  // merge a prefab's part placements into one mesh, then quantise like the stored meshes
  function assemble(pf, parts) {
    let nv = 0, ni = 0; pf.pl.forEach((p) => { nv += parts[p[0]].nv; ni += parts[p[0]].I.length; });
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), UV = new Uint16Array(nv * 2), C = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, j = 0;
    pf.pl.forEach((pl) => { const s = parts[pl[0]], c = Math.cos(pl[4]), sn = Math.sin(pl[4]);
      for (let i = 0; i < s.nv; i++) { const x = s.P[i * 3], y = s.P[i * 3 + 1], z = s.P[i * 3 + 2], o = (v + i) * 3; P[o] = x * c + z * sn + pl[1]; P[o + 1] = y + pl[2]; P[o + 2] = -x * sn + z * c + pl[3];
        const nx = s.N[i * 3], nz = s.N[i * 3 + 2]; N[o] = Math.round(nx * c + nz * sn); N[o + 1] = s.N[i * 3 + 1]; N[o + 2] = Math.round(-nx * sn + nz * c); }
      UV.set(s.UV, v * 2); C.set(s.C, v * 4); for (let k = 0; k < s.I.length; k++) I[j + k] = s.I[k] + v; v += s.nv; j += s.I.length; });
    const lo = pf.lo, hi = pf.hi, Q = new Uint16Array(nv * 3); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) Q[i * 3 + k] = Math.round(Math.max(0, Math.min(1, (P[i * 3 + k] - lo[k]) / (hi[k] - lo[k] || 1))) * 65535);
    return { Q, N, UV, C, I, nv, lo, hi };
  }
  function gpuMesh(gl, d) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = (data, loc, n, type, norm) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, type, norm, 0, 0); };
    buf(d.Q, 0, 3, gl.UNSIGNED_SHORT, true); buf(d.N, 1, 3, gl.BYTE, true); buf(d.UV, 2, 2, gl.HALF_FLOAT, false); buf(d.C, 3, 4, gl.UNSIGNED_BYTE, true);
    const ibuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(4 * 64), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(4, 1);
    const eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d.I, gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { vao, ibuf, cap: 64, n: d.I.length, it: d.I instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, lo: d.lo, sz: [d.hi[0] - d.lo[0], d.hi[1] - d.lo[1], d.hi[2] - d.lo[2]] };
  }
  KT.init = function (R) {
    if (!A || KT.ready || !KT.inst.length) return; const gl = R.gl; KT.gl = gl; KT.P = prog(gl, VS, FS); KT.S = prog(gl, SVS, SFS);
    const parts = A.parts.map(decode), used = {}; KT.inst.forEach((i) => { used[i.n] = 1; });
    KT.pf = {}; Object.keys(used).forEach((n) => { const p = A.prefabs[n], l1 = decode(p.lod1);
      KT.pf[n] = { l0: gpuMesh(gl, assemble(p, parts)), l1: gpuMesh(gl, { Q: new Uint16Array(b64(p.lod1.p).buffer), N: l1.N, UV: l1.UV, C: l1.C, I: l1.I, nv: l1.nv, lo: p.lod1.lo, hi: p.lod1.hi }), r: Math.hypot(p.size[0], p.size[1], p.size[2]) / 2 }; });
    // one texture array for all layers
    const L = A.layers, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, 512, 512, L.length);
    const grey = new Uint8Array(512 * 512 * 4).fill(150); for (let i = 0; i < L.length; i++) gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 512, 512, 1, gl.RGBA, gl.UNSIGNED_BYTE, grey);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) gl.texParameterf(gl.TEXTURE_2D_ARRAY, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    let left = L.length; L.forEach((k, i) => { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 512; cv.getContext('2d').drawImage(im, 0, 0, 512, 512);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 512, 512, 1, gl.RGBA, gl.UNSIGNED_BYTE, cv); if (--left === 0) gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }; im.src = A.tex[k]; });
    KT.tex = t; KT.ready = true;
    const ps = R.onScene; R.onScene = (c) => { KT.draw(gl, c); if (ps) ps(c); };
    const pd = R.onShadow; R.onShadow = (g2, lvp) => { KT.shadow(gl, lvp); if (pd) pd(g2, lvp); };
  };
  // pick what to draw this frame
  let lists = null, lastEye = null;
  function cull(cam) { const e = cam.eye, f = [cam.at[0] - e[0], cam.at[2] - e[2]], fl = Math.hypot(f[0], f[1]) || 1; f[0] /= fl; f[1] /= fl;
    lists = {}; KT.inst.forEach((it) => { const p = KT.pf[it.n]; if (!p) return; const dx = it.x - e[0], dz = it.z - e[2], d = Math.hypot(dx, dz); if (d > KT.far + p.r) return;
      if (d > p.r + 20 && (dx * f[0] + dz * f[1]) / d < -0.35) return; const lod = d < KT.near + p.r ? 'l0' : 'l1'; const k = it.n + '|' + lod; (lists[k] = lists[k] || { m: p[lod], a: [] }).a.push(it.x, it.y, it.z, it.yaw); });
    KT.drawn = Object.keys(lists).reduce((s, k) => s + lists[k].a.length / 4, 0); }
  function drawLists(gl, uLo, uSz) { Object.keys(lists).forEach((k) => { const L = lists[k], m = L.m, cnt = L.a.length / 4; gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.ibuf);
    if (cnt > m.cap) { m.cap = cnt * 2; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.cap * 4), gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(L.a));
    gl.uniform3fv(uLo, m.lo); gl.uniform3fv(uSz, m.sz); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.it, 0, cnt); }); gl.bindVertexArray(null); }
  KT.shadow = function (gl, lvp) { if (!lists) return; const S = KT.S; gl.useProgram(S.p); gl.uniformMatrix4fv(S.u.lvp, false, lvp); const keep = lists; lists = {}; Object.keys(keep).forEach((k) => { const n = k.split('|')[0]; const l1 = KT.pf[n].l1; const kk = n + '|s'; (lists[kk] = lists[kk] || { m: l1, a: [] }).a.push(...keep[k].a); }); drawLists(gl, S.u.lo, S.u.sz); lists = keep; };
  KT.draw = function (gl, c) {
    cull(c.cam); if (!KT.drawn) return; const P = KT.P, u = P.u, e = c.e; gl.useProgram(P.p);
    gl.uniformMatrix4fv(u.vp, false, c.vp); gl.uniformMatrix4fv(u.lvp, false, c.lvp || new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])); gl.uniform1f(u.useShadow, c.lvp && c.sm ? 1 : 0);
    if (c.sm) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, c.sm.t); gl.uniform1i(u.sm, 5); gl.uniform1f(u.smTexel, 1 / c.sm.size); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, KT.tex); gl.uniform1i(u.tex, 0);
    ['sunDir', 'sunCol', 'skyCol', 'gndCol', 'fogCol'].forEach((k) => gl.uniform3fv(u[k], e[k])); gl.uniform3fv(u.camPos, c.cam.eye); gl.uniform1f(u.fogD, e.fogD * (c.cam.fogK || 1)); gl.uniform1f(u.night, e.night || 0);
    drawLists(gl, u.lo, u.sz); gl.activeTexture(gl.TEXTURE0);
  };
  window.NCKit = KT;
})();
