// Static models (user's GLB cars, planter + Kenney Road Block Kit trees/rocks), baked to vertex colours by tools/build_assets2.py.
(function () {
  const A = (window.KM_ASSETS || {}).props || {}, cache = {}, K = window.KM3D;
  const b64 = (s, T) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); };
  function dec(n) {
    if (cache[n]) return cache[n]; const a = A[n]; if (!a) return null;
    const q = b64(a.p, Uint16Array), P = new Float32Array(q.length); for (let i = 0; i < q.length; i++) { const k = i % 3; P[i] = a.lo[k] + q[i] / 65535 * (a.hi[k] - a.lo[k]); }
    return (cache[n] = { P, N: b64(a.n, Int8Array), c: b64(a.c, a.c16 ? Uint16Array : Uint8Array), pal: a.pal, paint: a.paint || [], size: a.size });
  }
  const NP = { has: (n) => !!A[n], size: (n) => (A[n] || {}).size };
  // append model n into K.Mesh m at (x,y,z), turned by yaw (model +z -> fwd(yaw)), uniform scale s, optional paint colour [r,g,b]
  NP.into = function (m, n, x, y, z, yaw, s, paint) {
    const d = dec(n); if (!d) return false; s = s || 1; const cs = Math.cos(yaw || 0), sn = Math.sin(yaw || 0), o = m.d, P = d.P, N = d.N, c = d.c;
    for (let i = 0, v = c.length; i < v; i++) { const px = P[i * 3] * s, py = P[i * 3 + 1] * s, pz = P[i * 3 + 2] * s, nx = N[i * 3] / 127, ny = N[i * 3 + 1] / 127, nz = N[i * 3 + 2] / 127, ci = c[i];
      let col = d.pal[ci]; if (paint && d.paint.indexOf(ci) >= 0) col = [paint[0], paint[1], paint[2], col[3]];
      o.push(x + px * cs + pz * sn, y + py, z - px * sn + pz * cs, nx * cs + nz * sn, ny, -nx * sn + nz * cs, col[0], col[1], col[2], col[3]); }
    return true;
  };
  NP.mesh = function (R, n, paint, dynamic) { const m = new K.Mesh(); if (!NP.into(m, n, 0, 0, 0, 0, 1, paint)) return null; return R.add(m, null, dynamic !== false); };
  window.NCProps = NP;
})();
