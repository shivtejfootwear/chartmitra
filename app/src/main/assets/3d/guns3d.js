// Textured guns (RetroFleshed Arsenal 128 meshes + albedo/normal maps) drawn in the hero's hand.
// Meshes and textures are uploaded the first time a gun is shown, so only the guns you use cost memory.
(function () {
  const VS = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUV; layout(location=3) in vec4 aC;
  uniform mat4 vp, M; uniform vec3 lo, sz; out vec3 vW, vN; out vec2 vUV; out vec4 vC;
  void main(){ vec4 w=M*vec4(lo+aP*sz,1.); vW=w.xyz; vN=mat3(M)*aN; vUV=aUV; vC=aC; gl_Position=vp*w; }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 vW, vN; in vec2 vUV; in vec4 vC; out vec4 o;
  uniform sampler2D alb, nrm; uniform vec3 sunDir, sunCol, skyCol, gndCol, fogCol, camPos; uniform float fogD, lit;
  void main(){
    vec3 c = vC.a > .5 ? texture(alb, vUV).rgb : vC.rgb; vec4 nm = vC.a > .5 ? texture(nrm, vUV) : vec4(.5,.5,1.,.5);
    vec3 N = normalize(vN); vec3 dp1 = dFdx(vW), dp2 = dFdy(vW); vec2 du1 = dFdx(vUV), du2 = dFdy(vUV);
    vec3 p2 = cross(dp2, N), p1 = cross(N, dp1); vec3 T = p2*du1.x + p1*du2.x, B = p2*du1.y + p1*du2.y; float im = inversesqrt(max(max(dot(T,T), dot(B,B)), 1e-12));
    vec3 tn = nm.xyz*2.-1.; tn.y = -tn.y; vec3 n = vC.a > .5 ? normalize(mat3(T*im, B*im, N)*tn) : N; if (!gl_FrontFacing) n = -n;
    vec3 v = normalize(camPos - vW); float dif = max(dot(n, sunDir), 0.)*lit; vec3 hemi = mix(gndCol, skyCol, n.y*.5+.5);
    float gl = nm.a; vec3 h = normalize(sunDir + v);
    vec3 cc = c*(hemi*.88 + sunCol*dif*.95) + sunCol*pow(max(dot(n,h),0.), mix(12., 110., gl))*gl*.7*lit + skyCol*pow(1.-max(dot(n,v),0.), 4.)*(.06+gl*.25);
    float f = 1.-exp(-length(vW-camPos)*fogD); o = vec4(mix(cc, fogCol, clamp(f,0.,1.)), 1.); }`;
  const b64 = (s) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
  // Original shop names (no real brand names) - class, price
  const SHOP = {
    gun_pistol_glock_17: ['SERVICE 17', 0], gun_pistol_sig_p226: ['DUTY 226', 450], gun_pistol_cz75_shadow: ['SHADOW 75', 550], gun_pistol_fn_fiveseven: ['TACTICAL 5.7', 700],
    gun_pistol_hk_usp_tactical: ['TACTICAL 45', 650], gun_pistol_desert_eagle_50: ['DESERT HAWK .50', 1500],
    gun_rev_ruger_gp100: ['STEEL 357', 600], gun_rev_manurhin_mr73: ['GENDARME 73', 750], gun_rev_chiappa_rhino_60ds: ['RHINO SIX', 900], gun_rev_mateba_unica6: ['AUTO-REVOLVER 6', 1000],
    gun_rev_sw_model29_44: ['MAGNUM 44', 1100], gun_rev_taurus_raging_bull: ['RAGING 454', 1300],
    gun_mp_glock_18c: ['SERVICE 18 AUTO', 900], gun_mp_beretta_93r: ['RAFFICA 93', 1000], gun_mp_micro_uzi: ['MICRO SMG', 1100], gun_mp_steyr_tmp: ['TMP COMPACT', 1100],
    gun_mp_skorpion_vz61: ['SCORPION 61', 950], gun_mp_mauser_m712: ['BROOMHANDLE 712', 1200],
    gun_smg_sig_mpx: ['MPX 9', 1800], gun_smg_cz_scorpion_evo3: ['EVO 3', 1700], gun_smg_hk_mp7a1: ['PDW 7', 2000], gun_smg_kriss_vector: ['VECTOR 45', 2300], gun_smg_pp19_bizon: ['BISON DRUM', 1900],
    gun_ww2_mp40: ['WW2 SMG 40', 1400], gun_ww2_sten_mk2: ['STEN MK2', 1200], gun_ww2_m3_grease_gun: ['GREASE GUN', 1300], gun_ww2_thompson_m1928: ['DRUM TOMMY', 2200], gun_ww2_ppsh41: ['DRUM 41', 2000],
    gun_sg_ithaca_m37: ['PUMP 37', 1500], gun_sg_beretta_686_ou: ['OVER-UNDER 686', 1700], gun_sg_browning_auto5: ['HUMPBACK AUTO', 1900], gun_sg_six12_revolver: ['SIX-SHOT 12', 2400],
    gun_sg_striker12: ['STREET SWEEPER', 2700], gun_sg_usas12: ['AUTO 12', 3000], gun_sg_fostech_origin12: ['ORIGIN DRUM 12', 3200],
    gun_rifle_ak47_akm: ['KALASH 47', 0], gun_ww2_browning_bar: ['BAR 1918', 3200], gun_ww2_bren_mk1: ['BREN LMG', 3600], gun_sniper_ai_awm: ['LONG RANGE .338', 0]
  };
  // damage multiplier from the cartridge
  const CAL = (c) => /\.50|454|\.44|338/.test(c) ? 1.45 : /357/.test(c) ? 1.3 : /\.45|7\.62x39|\.303|30-06/.test(c) ? 1.12 : /4\.6|5\.7|\.32|9x18/.test(c) ? 0.9 : 1;
  const G = { list: [], byId: {}, q: [] };
  const A = (window.KM_ASSETS || {}).guns2 || {};
  Object.keys(A).forEach((id) => { const a = A[id], s = SHOP[id] || [id.replace('gun_', '').toUpperCase(), 1500]; const g = { id, cls: a.cls, name: s[0], price: s[1], full: a.name, cal: a.cal, dmg: CAL(a.cal), muzzle: a.muzzle, size: [a.hi[0] - a.lo[0], a.hi[1] - a.lo[1], a.hi[2] - a.lo[2]] }; G.list.push(g); G.byId[id] = g; });
  G.list.sort((x, y) => x.price - y.price);
  G.DEF = { pistol: 'gun_pistol_glock_17', rifle: 'gun_rifle_ak47_akm', sniper: 'gun_sniper_ai_awm' };
  G.has = (id) => !!A[id];
  function prog(gl) { const p = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach((s) => { const sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }); gl.linkProgram(p);
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; }
  const gpu = {};
  function upload(gl, id) {
    if (gpu[id]) return gpu[id]; const a = A[id]; if (!a) return null;
    const P = b64(a.p), N = b64(a.n), UV = b64(a.uv), CI = b64(a.c), I = b64(a.i), nv = P.length / 6, Cc = new Uint8Array(nv * 4);
    for (let i = 0; i < nv; i++) { const q = a.pal[CI[i]]; Cc[i * 4] = q[0]; Cc[i * 4 + 1] = q[1]; Cc[i * 4 + 2] = q[2]; Cc[i * 4 + 3] = q[3]; }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = (data, loc, n, type, norm) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, type, norm, 0, 0); };
    buf(P, 0, 3, gl.UNSIGNED_SHORT, true); buf(N, 1, 3, gl.BYTE, true); buf(UV, 2, 2, gl.HALF_FLOAT, false); buf(Cc, 3, 4, gl.UNSIGNED_BYTE, true);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null);
    const tex = (src, def) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(def));
      const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }; im.src = src; return t; };
    const lo = a.lo, hi = a.hi;
    return (gpu[id] = { vao, n: I.length / (a.i32 ? 4 : 2), it: a.i32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, alb: tex(a.alb, [80, 84, 92, 255]), nrm: tex(a.nrm, [128, 128, 255, 110]), lo, sz: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] });
  }
  G.init = function (R) {
    if (G.ready || !G.list.length) return; const gl = R.gl; G.P = prog(gl); G.gl = gl; G.ready = true;
    const prev = R.onScene; R.onScene = (c) => { G.draw(gl, c); if (prev) prev(c); };
  };
  G.preload = function (id) { if (G.ready) upload(G.gl, id); };
  // queue a gun for this frame: M = world matrix (grip at origin, barrel +z)
  G.queue = function (id, M) { if (G.q.length > 6) G.q.length = 0; if (A[id]) G.q.push([id, M]); };
  G.draw = function (gl, c) {
    if (!G.q.length) return; const P = G.P, u = P.u, e = c.e; gl.useProgram(P.p); gl.uniformMatrix4fv(u.vp, false, c.vp);
    ['sunDir', 'sunCol', 'skyCol', 'gndCol', 'fogCol'].forEach((k) => gl.uniform3fv(u[k], e[k])); gl.uniform3fv(u.camPos, c.cam.eye); gl.uniform1f(u.fogD, e.fogD * (c.cam.fogK || 1)); gl.uniform1f(u.lit, G.lit == null ? 1 : G.lit);
    gl.uniform1i(u.alb, 0); gl.uniform1i(u.nrm, 1); gl.disable(gl.CULL_FACE);
    G.q.forEach((q) => { const g = upload(gl, q[0]); if (!g) return; gl.uniformMatrix4fv(u.M, false, q[1]); gl.uniform3fv(u.lo, g.lo); gl.uniform3fv(u.sz, g.sz);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.alb); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.nrm);
      gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, g.it, 0); });
    gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); G.q.length = 0;
  };
  window.NCGuns = G;
})();
