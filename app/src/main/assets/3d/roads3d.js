// Textured roads: ambientCG Road001 (CC0) asphalt with lane lines, laid over the city grid, the island streets, the bridge and the highways.
(function () {
  const VS = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=1) in vec2 aUV; layout(location=2) in vec3 aT;
  uniform mat4 vp, lvp; out vec3 vW; out vec2 vUV; out vec4 vL; out vec3 vT;
  void main(){ vW=aP; vUV=aUV; vT=aT; vL=lvp*vec4(aP,1.); gl_Position=vp*vec4(aP,1.); }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 vW; in vec2 vUV; in vec4 vL; in vec3 vT; out vec4 o;
  uniform sampler2D col, nrm, rgh; uniform sampler2DShadow sm; uniform float useShadow, smTexel, fogD, wet;
  uniform vec3 sunDir, sunCol, skyCol, gndCol, fogCol, camPos;
  float shadow(){ if(useShadow<.5) return 1.; vec3 q=vL.xyz/vL.w*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.) return 1.; float s=0.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(sm,vec3(q.xy+vec2(x,y)*smTexel,q.z-.0015)); return s/9.; }
  void main(){ vec3 c=texture(col,vUV).rgb; vec3 tn=texture(nrm,vUV).xyz*2.-1.; float r=texture(rgh,vUV).r;
    vec3 T=normalize(vT), B=normalize(cross(vec3(0,1,0),T)); vec3 n=normalize(vec3(0,1,0)*tn.z*1.6+T*tn.x*.55+B*tn.y*.55);
    vec3 v=normalize(camPos-vW); float sh=shadow(); float dif=max(dot(n,sunDir),0.)*sh; vec3 hemi=mix(gndCol,skyCol,n.y*.5+.5);
    c*=mix(1.,.62,wet); vec3 cc=c*(hemi*.95+sunCol*dif*1.05); vec3 h=normalize(sunDir+v); float gl=mix(1.-r,1.,wet*.7);
    cc+=sunCol*pow(max(dot(n,h),0.),mix(18.,90.,wet))*gl*(.12+wet*.9)*sh; vec3 rf=reflect(-v,n); cc+=skyCol*pow(1.-max(dot(n,v),0.),4.)*(.05+wet*.35);
    float f=1.-exp(-length(vW-camPos)*fogD); o=vec4(mix(cc,fogCol,clamp(f,0.,1.)),1.); }`;
  function prog(gl) { const p = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach((s) => { const sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }); gl.linkProgram(p);
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; }
  const RD = { wet: 0 };
  RD.init = function (R, W) {
    const T = (window.KM_ASSETS || {}).road; if (!T || RD.ready) return; const gl = R.gl, P = prog(gl), d = [];
    // vertex: x y z u v tx ty tz (tangent = along-road direction)
    const quad = (a, b, c, e, ua, va, ub, vb, uc, vc, ue, ve, t) => { [[a, ua, va], [b, ub, vb], [c, uc, vc], [a, ua, va], [c, uc, vc], [e, ue, ve]].forEach((q) => d.push(q[0][0], q[0][1], q[0][2], q[1], q[2], t[0], t[1], t[2])); };
    const Y = 0.03, H = 6;
    // straight strip along z (column) or along x (row); v follows world distance so the dashes line up
    const stripZ = (x, z0, z1, y) => quad([x - H, y, z0], [x + H, y, z0], [x + H, y, z1], [x - H, y, z1], 0, z0 / 12, 1, z0 / 12, 1, z1 / 12, 0, z1 / 12, [0, 0, 1]);
    const stripX = (z, x0, x1, y) => quad([x0, y, z + H], [x0, y, z - H], [x1, y, z - H], [x1, y, z + H], 0, x0 / 12, 1, x0 / 12, 1, x1 / 12, 0, x1 / 12, [1, 0, 0]);
    const plain = (x, z, y) => quad([x - H, y, z - H], [x + H, y, z - H], [x + H, y, z + H], [x - H, y, z + H], 0.17, 0.1, 0.34, 0.1, 0.34, 0.27, 0.17, 0.27, [1, 0, 0]);
    const grid = (cols, rows, zA, zB, xA, xB) => {
      cols.forEach((x) => { const cuts = rows.filter((z) => z > zA && z < zB).sort((a, b) => a - b); let z0 = zA; cuts.forEach((z) => { if (z - H > z0) stripZ(x, z0, z - H, Y); z0 = z + H; }); if (zB > z0) stripZ(x, z0, zB, Y); });
      rows.forEach((z) => { const cuts = cols.filter((x) => x > xA && x < xB).sort((a, b) => a - b); let x0 = xA; cuts.forEach((x) => { if (x - H > x0) stripX(z, x0, x - H, Y); x0 = x + H; }); if (xB > x0) stripX(z, x0, xB, Y); });
      cols.forEach((x) => rows.forEach((z) => { if (z >= zA && z <= zB && x >= xA && x <= xB) plain(x, z, Y + 0.001); }));
    };
    const ZA = W.ZR[0] - 6, ZB = W.ZR[W.ZR.length - 1] + 6, XA = W.XR[0] - 6;
    grid(W.XR.concat([W.OCEAN_X]), W.ZR, ZA, ZB, XA, W.OCEAN_X + 6);
    grid(W.IXR, W.IZR, -126, 126, 262, 410);
    (W.EXTRA_GRIDS || []).forEach((g) => grid(g.cols, g.rows, g.zA, g.zB, g.xA, g.xB)); (W.EXTRA_STRIPS || []).forEach((s) => stripZ(s[0], Math.min(s[1], s[2]), Math.max(s[1], s[2]), Y));
    stripX(0, 138, 262, 0.04);
    // highways (outside the city), following the terrain
    (W.routes || []).forEach((r) => { const p = r.pts, n = p.length, segs = r.loop ? n : n - 1; let v = 0;
      const nrm = p.map((q, i) => { const a = p[r.loop ? (i - 1 + n) % n : Math.max(0, i - 1)], b = p[r.loop ? (i + 1) % n : Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l, dx / l, dz / l]; });
      for (let i = 0; i < segs; i++) { const a = p[i], b = p[(i + 1) % n], na = nrm[i], nb = nrm[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[2] - a[2]), v2 = v + L / 12;
        if (!(W.inCity && W.inCity(a[0], a[2]) && W.inCity(b[0], b[2]))) { const ya = a[1] + 0.1, yb = b[1] + 0.1;
          quad([a[0] + na[0] * H, ya, a[2] + na[1] * H], [a[0] - na[0] * H, ya, a[2] - na[1] * H], [b[0] - nb[0] * H, yb, b[2] - nb[1] * H], [b[0] + nb[0] * H, yb, b[2] + nb[1] * H], 0, v, 1, v, 1, v2, 0, v2, [na[2], 0, na[3]]); }
        v = v2 % 1000; } });
    // the race circuit: a wider ribbon of the same asphalt, with pillars where it bridges a highway
    if (W.TRACK && W.TRACK.pts.length) { const T = W.TRACK, p = T.pts, n = p.length, TH = W.TRACK_HW || 8.5; let v = 0;
      const nr = p.map((q, i) => { const a = p[(i - 1 + n) % n], b = p[(i + 1) % n], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l, dx / l, dz / l]; });
      for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], na = nr[i], nb = nr[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[2] - a[2]), v2 = v + L / 12, ya = a[1] + 0.1, yb = b[1] + 0.1;
        quad([a[0] + na[0] * TH, ya, a[2] + na[1] * TH], [a[0] - na[0] * TH, ya, a[2] - na[1] * TH], [b[0] - nb[0] * TH, yb, b[2] - nb[1] * TH], [b[0] + nb[0] * TH, yb, b[2] + nb[1] * TH], 0, v, 1, v, 1, v2, 0, v2, [na[2], 0, na[3]]);
        v = v2 % 1000; } }
    const data = new Float32Array(d), vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 2, 12], [2, 3, 20]].forEach((a) => { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 32, a[2]); }); gl.bindVertexArray(null);
    const tex = {}; ['col', 'nrm', 'rgh'].forEach((k) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(k === 'nrm' ? [128, 128, 255, 255] : k === 'rgh' ? [200, 200, 200, 255] : [70, 70, 72, 255])); tex[k] = t;
      const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); const ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8); }; im.src = T[k]; });
    RD.n = data.length / 8; RD.vao = vao; RD.P = P; RD.tex = tex; RD.ready = true;
    const prev = R.onScene; R.onScene = (c) => { RD.draw(gl, c); if (prev) prev(c); };
  };
  RD.draw = function (gl, c) {
    if (!RD.ready) return; const P = RD.P, u = P.u, e = c.e; gl.useProgram(P.p); gl.uniformMatrix4fv(u.vp, false, c.vp); gl.uniformMatrix4fv(u.lvp, false, c.lvp || new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])); gl.uniform1f(u.useShadow, c.lvp ? 1 : 0);
    if (c.sm) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, c.sm.t); gl.uniform1i(u.sm, 5); gl.uniform1f(u.smTexel, 1 / c.sm.size); }
    ['col', 'nrm', 'rgh'].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, RD.tex[k]); gl.uniform1i(u[k], i); });
    ['sunDir', 'sunCol', 'skyCol', 'gndCol', 'fogCol'].forEach((k) => gl.uniform3fv(u[k], e[k])); gl.uniform3fv(u.camPos, c.cam.eye); gl.uniform1f(u.fogD, e.fogD * (c.cam.fogK || 1)); gl.uniform1f(u.wet, RD.wet);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.bindVertexArray(RD.vao); gl.drawArrays(gl.TRIANGLES, 0, RD.n); gl.bindVertexArray(null); gl.disable(gl.POLYGON_OFFSET_FILL); gl.activeTexture(gl.TEXTURE0);
  };
  window.NCRoads = RD;
})();
