// Skinned glTF characters for the KM3D renderer: GPU skinning (bone matrices in a float texture),
// base-colour + normal-map textures, animation clips with cross-fade blending, sun light, fog and shadows.
(function () {
  const K = window.KM3D;
  const b64 = (s, T) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); };
  const VS = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUV; layout(location=3) in vec4 aJ; layout(location=4) in vec4 aW; layout(location=5) in vec4 aC;
  uniform mat4 vp, model, lvp; uniform sampler2D bones;
  out vec3 vW; out vec3 vN; out vec2 vUV; out vec4 vL; out vec4 vC;
  mat4 bm(float f){ int i=int(f+.5); return mat4(texelFetch(bones,ivec2(0,i),0),texelFetch(bones,ivec2(1,i),0),texelFetch(bones,ivec2(2,i),0),texelFetch(bones,ivec2(3,i),0)); }
  void main(){ mat4 sk=bm(aJ.x)*aW.x+bm(aJ.y)*aW.y+bm(aJ.z)*aW.z+bm(aJ.w)*aW.w; vec4 w=model*sk*vec4(aP,1.); vW=w.xyz; vN=mat3(model)*mat3(sk)*aN; vUV=aUV; vC=aC; vL=lvp*w; gl_Position=vp*w; }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 vW; in vec3 vN; in vec2 vUV; in vec4 vL; in vec4 vC; out vec4 o;
  uniform sampler2D tex, nrm, msk; uniform sampler2DShadow sm; uniform float hasN, useShadow, smTexel, fogD, cut, night, useMask, isHair, denim; uniform vec3 tint, hairCol, cTop, cBot, cShoe;
  float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  uniform vec3 sunDir, sunCol, skyCol, gndCol, fogCol, camPos;
  float shadow(){ if(useShadow<.5) return 1.; vec3 q=vL.xyz/vL.w*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.) return 1.; float s=0.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(sm,vec3(q.xy+vec2(x,y)*smTexel,q.z-.0015)); return s/9.; }
  void main(){ vec4 c=texture(tex,vUV); if(c.a<cut) discard; c.rgb*=vC.rgb; vec3 n=normalize(vN);
    if(isHair>.5) c.rgb=c.rgb*hairCol*1.7; else if(useMask>.5){ c.rgb*=tint; vec4 m=texture(msk,vUV); float sh=m.a*1.3, fab=.94+.06*hs(floor(vUV*900.)); vec3 b=cBot; if(denim>.5) b*=.86+.2*hs(floor(vUV*vec2(500.,1100.)))+.06*sin(vUV.x*2600.+vUV.y*2600.); c.rgb=mix(c.rgb,cTop*sh*fab,m.r); c.rgb=mix(c.rgb,b*sh,m.g); c.rgb=mix(c.rgb,cShoe*sh,m.b); } else if(useMask<-.5) c.rgb*=tint;
    if(hasN>.5){ vec3 dp1=dFdx(vW), dp2=dFdy(vW); vec2 du1=dFdx(vUV), du2=dFdy(vUV); vec3 a=cross(dp2,n), b=cross(n,dp1); vec3 T=a*du1.x+b*du2.x, B=a*du1.y+b*du2.y; float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); vec3 tn=texture(nrm,vUV).xyz*2.-1.; n=normalize(mat3(T*iv,B*iv,n)*tn); }
    vec3 v=normalize(camPos-vW); float sh=shadow(); float dif=max(dot(n,sunDir),0.)*sh; vec3 hemi=mix(gndCol,skyCol,n.y*.5+.5);
    vec3 col=c.rgb*(hemi*.9+sunCol*dif*1.1); vec3 hv=normalize(sunDir+v); col+=sunCol*pow(max(dot(n,hv),0.),24.)*.18*sh; col+=sunCol*pow(1.-max(dot(n,v),0.),3.)*.16;
    float f=1.-exp(-length(vW-camPos)*fogD); o=vec4(mix(col,fogCol,clamp(f,0.,1.)),1.); }`;
  const DVS = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=3) in vec4 aJ; layout(location=4) in vec4 aW; uniform mat4 lvp, model; uniform sampler2D bones;
  mat4 bm(float f){ int i=int(f+.5); return mat4(texelFetch(bones,ivec2(0,i),0),texelFetch(bones,ivec2(1,i),0),texelFetch(bones,ivec2(2,i),0),texelFetch(bones,ivec2(3,i),0)); }
  void main(){ mat4 sk=bm(aJ.x)*aW.x+bm(aJ.y)*aW.y+bm(aJ.z)*aW.z+bm(aJ.w)*aW.w; gl_Position=lvp*model*sk*vec4(aP,1.); }`;
  const DFS = `#version 300 es
  precision mediump float; out vec4 o; void main(){ o=vec4(1.); }`;
  function prog(gl, vs, fs) { const p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach((s) => { const sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); } return { p, u }; }
  // ---------- small math ----------
  function trsMat(t, q, s, o) { const [x, y, z, w] = q, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    o[0] = (1 - (yy + zz)) * s[0]; o[1] = (xy + wz) * s[0]; o[2] = (xz - wy) * s[0]; o[3] = 0; o[4] = (xy - wz) * s[1]; o[5] = (1 - (xx + zz)) * s[1]; o[6] = (yz + wx) * s[1]; o[7] = 0; o[8] = (xz + wy) * s[2]; o[9] = (yz - wx) * s[2]; o[10] = (1 - (xx + yy)) * s[2]; o[11] = 0; o[12] = t[0]; o[13] = t[1]; o[14] = t[2]; o[15] = 1; return o; }
  function mm(a, b, o) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
  const S = { ready: false, queue: [] };
  S.load = function (R, A) {
    const gl = R.gl; if (!S.prog) { S.prog = prog(gl, VS, FS); S.dprog = prog(gl, DVS, DFS); }
    const verts = b64(A.verts, Float32Array), joints = b64(A.joints, Uint8Array), weights = A.w8 ? b64(A.weights, Uint8Array) : b64(A.weights, Float32Array), idx = b64(A.idx, A.idx32 ? Uint32Array : Uint16Array);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach((a) => { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 32, a[2]); });
    const jb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, jb); gl.bufferData(gl.ARRAY_BUFFER, joints, gl.STATIC_DRAW); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, false, 4, 0);
    const wb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, wb); gl.bufferData(gl.ARRAY_BUFFER, weights, gl.STATIC_DRAW); gl.enableVertexAttribArray(4); if (A.w8) gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 4, 0); else gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 16, 0);
    if (A.cols) { const cb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, b64(A.cols, Uint8Array), gl.STATIC_DRAW); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, 4, 0); }
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    const tex = {}; Object.keys(A.tex).forEach((k) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(k.endsWith('N') ? [128, 128, 255, 255] : [200, 160, 130, 255])); tex[k] = t;
      const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4); im.done = true; }; im.src = A.tex[k]; });
    const B = A.bones, n = B.names.length, clips = {};
    Object.keys(A.clips).forEach((k) => { const c = A.clips[k]; clips[k] = { fps: c.fps, n: c.n, loop: c.loop, rot: b64(c.rot, Float32Array), hip: b64(c.hip, Float32Array), dur: (c.n - 1) / c.fps }; });
    const btex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, btex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 4, n, 0, gl.RGBA, gl.FLOAT, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const model = { vao, count: idx.length, idxType: A.idx32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, groups: A.groups, tex, n, names: B.names, parent: B.parent, t: B.t, r: B.r, s: B.s, ibm: new Float32Array(B.ibm), clips, btex, pelvis: B.names.indexOf('pelvis'), height: A.height, kind: A.kind || 'human', hasCol: !!A.cols, hairTex: A.hairTex || {}, browTex: A.hairTex && A.hairTex.Hair_Long === 'hair2' && !A.hairTex.Hair_Beard ? 'hair2' : 'hair1' };
    // chain onto hooks other modules (guns, buildings) may have set first, once
    if (!S._hooked) { S._hooked = true; const ps = R.onScene, pd = R.onShadow; R.onScene = (c) => { S.draw(gl, c); if (ps) ps(c); }; R.onShadow = (gl2, lvp) => { S.drawShadow(gl, lvp); if (pd) pd(gl2, lvp); }; }
    S.ready = true; return model;
  };
  S.look = function (model, L) { L = Object.assign({ skin: 'skinD', tint: [1, 1, 1], mask: 'tee', top: [0.9, 0.9, 0.9], bot: [0.25, 0.32, 0.5], shoe: [0.92, 0.92, 0.94], denim: true, hair: null, beard: false, hairCol: [0.18, 0.12, 0.08], adj: null }, L || {}); const a = []; if (L.adj) Object.keys(L.adj).forEach((nm) => { const k = model.names.indexOf(nm); if (k >= 0) a[k] = L.adj[nm]; }); L.adjK = a; return L; };
  S.instance = function (model, look) { return { model, look: S.look(model, look), cur: 'idle', t: 0, prev: null, pt: 0, fade: 1, fadeLen: 0.2, speed: 1, local: new Float32Array(16), world: new Float32Array(model.n * 16), joint: new Float32Array(model.n * 16), tmp: new Float32Array(16) }; };
  S.play = function (inst, name, fade, speed) { if (!inst.model.clips[name]) return; if (speed != null) inst.speed = speed; if (inst.cur === name) return; inst.prev = inst.cur; inst.pt = inst.t; inst.cur = name; inst.t = 0; inst.fade = 0; inst.fadeLen = fade == null ? 0.2 : fade; };
  S.update = function (inst, dt) { const c = inst.model.clips[inst.cur]; inst.t += dt * inst.speed; if (c.loop) inst.t %= c.dur; else inst.t = Math.min(inst.t, c.dur); if (inst.prev) { const p = inst.model.clips[inst.prev]; inst.pt += dt * inst.speed; inst.pt = p.loop ? inst.pt % p.dur : Math.min(inst.pt, p.dur); } inst.fade = Math.min(1, inst.fade + dt / Math.max(0.01, inst.fadeLen)); if (inst.fade >= 1) inst.prev = null; };
  S.done = (inst) => { const c = inst.model.clips[inst.cur]; return !c.loop && inst.t >= c.dur - 1e-3; };
  function sample(c, t, k, out, hip) { const f = Math.min(c.n - 1.0001, t * c.fps), i = Math.floor(f), u = f - i, a = (i * c.rot.length / c.n / 4 | 0), base = i * (c.rot.length / c.n), nb = base + c.rot.length / c.n;
    if (hip) { const h = c.hip; for (let q = 0; q < 3; q++) out[q] = h[i * 3 + q] * (1 - u) + h[(i + 1) * 3 + q] * u; return out; }
    const r = c.rot; let x0 = r[base + k * 4], y0 = r[base + k * 4 + 1], z0 = r[base + k * 4 + 2], w0 = r[base + k * 4 + 3], x1 = r[nb + k * 4], y1 = r[nb + k * 4 + 1], z1 = r[nb + k * 4 + 2], w1 = r[nb + k * 4 + 3];
    if (x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; } out[0] = x0 + (x1 - x0) * u; out[1] = y0 + (y1 - y0) * u; out[2] = z0 + (z1 - z0) * u; out[3] = w0 + (w1 - w0) * u; return out; }
  const qa = [0, 0, 0, 1], qb = [0, 0, 0, 1], ta = [0, 0, 0], tb = [0, 0, 0];
  S.pose = function (inst) { const m = inst.model, cc = m.clips[inst.cur], pc = inst.prev ? m.clips[inst.prev] : null, w = pc ? inst.fade : 1;
    for (let k = 0; k < m.n; k++) {
      sample(cc, inst.t, k, qa); if (pc) { sample(pc, inst.pt, k, qb); if (qa[0] * qb[0] + qa[1] * qb[1] + qa[2] * qb[2] + qa[3] * qb[3] < 0) { qb[0] = -qb[0]; qb[1] = -qb[1]; qb[2] = -qb[2]; qb[3] = -qb[3]; } for (let q = 0; q < 4; q++) qa[q] = qb[q] + (qa[q] - qb[q]) * w; }
      const l = Math.hypot(qa[0], qa[1], qa[2], qa[3]) || 1; qa[0] /= l; qa[1] /= l; qa[2] /= l; qa[3] /= l;
      let t = [m.t[k * 3], m.t[k * 3 + 1], m.t[k * 3 + 2]];
      if (k === m.pelvis) { sample(cc, inst.t, 0, ta, true); if (pc) { sample(pc, inst.pt, 0, tb, true); for (let q = 0; q < 3; q++) ta[q] = tb[q] + (ta[q] - tb[q]) * w; } t = ta; }
      const ad = inst.look.adjK[k], pa = m.parent[k] >= 0 ? inst.look.adjK[m.parent[k]] : null; let sx = m.s[k * 3], sy = m.s[k * 3 + 1], sz = m.s[k * 3 + 2];
      if (ad) { if (ad.r) { const r = ad.r, x = qa[0], y = qa[1], z = qa[2], w2 = qa[3]; qa[0] = w2 * r[0] + x * r[3] + y * r[2] - z * r[1]; qa[1] = w2 * r[1] - x * r[2] + y * r[3] + z * r[0]; qa[2] = w2 * r[2] + x * r[1] - y * r[0] + z * r[3]; qa[3] = w2 * r[3] - x * r[0] - y * r[1] - z * r[2]; } if (ad.s) { sx *= ad.s[0]; sy *= ad.s[1]; sz *= ad.s[2]; } }
      if (pa && pa.s && !(ad && ad.keep)) { sx /= pa.s[0]; sy /= pa.s[1]; sz /= pa.s[2]; }
      trsMat(t, qa, [sx, sy, sz], inst.local);
      const p = m.parent[k]; if (p < 0) inst.world.set(inst.local, k * 16); else mm(inst.world.subarray(p * 16, p * 16 + 16), inst.local, inst.world.subarray(k * 16, k * 16 + 16));
      mm(inst.world.subarray(k * 16, k * 16 + 16), m.ibm.subarray(k * 16, k * 16 + 16), inst.joint.subarray(k * 16, k * 16 + 16)); }
  };
  S.bonePos = function (inst, name, M) { const k = inst.model.names.indexOf(name), w = inst.world, x = w[k * 16 + 12], y = w[k * 16 + 13], z = w[k * 16 + 14]; return [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]; };
  S.push = function (inst, M) { S.pose(inst); S.queue.push({ inst, M }); };
  function bind(gl, u, inst) { const m = inst.model; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, m.btex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, m.n, gl.RGBA, gl.FLOAT, inst.joint); gl.uniform1i(u.bones, 3); }
  S.drawShadow = function (gl, lvp) { if (!S.queue.length) return; const P = S.dprog; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.lvp, false, lvp); S.queue.forEach((q) => { bind(gl, P.u, q.inst); gl.uniformMatrix4fv(P.u.model, false, q.M); gl.bindVertexArray(q.inst.model.vao); gl.drawElements(gl.TRIANGLES, q.inst.model.count, q.inst.model.idxType, 0); }); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); };
  S.draw = function (gl, c) {
    if (!S.queue.length) return; const P = S.prog, u = P.u, e = c.e; gl.useProgram(P.p);
    gl.uniformMatrix4fv(u.vp, false, c.vp); gl.uniformMatrix4fv(u.lvp, false, c.lvp || new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])); gl.uniform1f(u.useShadow, c.lvp ? 1 : 0);
    if (c.sm) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, c.sm.t); gl.uniform1i(u.sm, 2); gl.uniform1f(u.smTexel, 1 / c.sm.size); }
    ['sunDir', 'sunCol', 'skyCol', 'gndCol', 'fogCol'].forEach((k) => gl.uniform3fv(u[k], e[k])); gl.uniform3fv(u.camPos, c.cam.eye); gl.uniform1f(u.fogD, e.fogD * (c.cam.fogK || 1));
    S.queue.forEach((q) => { const m = q.inst.model; bind(gl, u, q.inst); gl.uniformMatrix4fv(u.model, false, q.M); gl.bindVertexArray(m.vao); if (!m.hasCol) gl.vertexAttrib4f(5, 1, 1, 1, 1);
      if (m.kind === 'anim') { gl.uniform3fv(u.tint, q.inst.look.tint); gl.uniform1f(u.useMask, -1); gl.uniform1f(u.isHair, 0); gl.uniform1f(u.cut, 0); m.groups.forEach((g) => { const key = g[2], nt = m.tex[key + 'N']; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.tex[key]); gl.uniform1i(u.tex, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, nt || m.tex[key]); gl.uniform1i(u.nrm, 1); gl.uniform1f(u.hasN, nt ? 1 : 0); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, m.tex[key]); gl.uniform1i(u.msk, 4); gl.drawElements(gl.TRIANGLES, g[1], m.idxType, g[0] * (m.idxType === gl.UNSIGNED_INT ? 4 : 2)); }); return; }
      const L = q.inst.look; gl.uniform3fv(u.tint, L.tint); gl.uniform3fv(u.hairCol, L.hairCol); gl.uniform3fv(u.cTop, L.top); gl.uniform3fv(u.cBot, L.bot); gl.uniform3fv(u.cShoe, L.shoe); gl.uniform1f(u.denim, L.denim ? 1 : 0);
      m.groups.forEach((g) => { const key = g[2], isB = key === 'body', isE = key === 'eyes', isH = !isB && !isE; if (isH && key !== 'brows' && key !== L.hair && !(L.beard && key === 'Hair_Beard')) return;
        const tk = isB ? L.skin : isE ? 'eyes' : key === 'brows' ? m.browTex : m.hairTex[key]; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.tex[tk]); gl.uniform1i(u.tex, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, isB ? m.tex.bodyN : m.tex[tk]); gl.uniform1i(u.nrm, 1); gl.uniform1f(u.hasN, isB ? 1 : 0); gl.uniform1f(u.cut, 0);
        gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, m.tex['mask_' + L.mask] || m.tex[tk]); gl.uniform1i(u.msk, 4); gl.uniform1f(u.useMask, isB && m.tex['mask_' + L.mask] ? 1 : 0); gl.uniform1f(u.isHair, isH ? 1 : 0);
        gl.drawElements(gl.TRIANGLES, g[1], m.idxType, g[0] * (m.idxType === gl.UNSIGNED_INT ? 4 : 2)); }); });
    gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); S.queue.length = 0;
  };
  window.NCSkin = S;
})();
