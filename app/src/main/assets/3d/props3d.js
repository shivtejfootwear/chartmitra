// Static models (user's GLB cars, planter + Kenney Road Block Kit trees/rocks), baked to vertex colours by tools/build_assets2.py.
(function () {
  const KA = window.KM_ASSETS || {}, A = Object.assign({}, KA.props || {}, KA.props2 || {}, KA.props3 || {}, KA.props4 || {}, KA.props5 || {}), cache = {}, K = window.KM3D, objCache = new WeakMap();
  const b64 = (s, T) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); };
  function dec(n) {
    if (typeof n === 'object') { if (objCache.has(n)) return objCache.get(n); } else if (cache[n]) return cache[n]; const a = typeof n === 'object' ? n : A[n]; if (!a) return null;
    const q = b64(a.p, Uint16Array), P = new Float32Array(q.length); for (let i = 0; i < q.length; i++) { const k = i % 3; P[i] = a.lo[k] + q[i] / 65535 * (a.hi[k] - a.lo[k]); }
    const d = { P, N: b64(a.n, Int8Array), c: b64(a.c, a.c16 ? Uint16Array : Uint8Array), pal: a.pal, paint: a.paint || [], size: a.size }; if (typeof n === 'object') objCache.set(n, d); else cache[n] = d; return d;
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
  // a vehicle with separate parts (rotor, turret) baked as one static model, parts at their pivots
  NP.meta = KA.props4meta || {};
  NP.intoKit = function (m, key, x, y, z, yaw, s) { const mt = NP.meta[key]; if (!mt) return NP.into(m, key, x, y, z, yaw, s); s = s || 1; const c = Math.cos(yaw || 0), sn = Math.sin(yaw || 0); NP.into(m, key + '_body', x, y, z, yaw, s);
    Object.keys(mt.parts).forEach((p) => { const v = mt.parts[p]; NP.into(m, key + '_' + p, x + (v[0] * c + v[2] * sn) * s, y + v[1] * s, z + (-v[0] * sn + v[2] * c) * s, yaw, s); }); return true; };
  window.NCProps = NP;
  // ---------- vehicles: body + separately spinning/steering wheels ----------
  const VA = KA.vehicles || {}, kitCache = {};
  const VH = { list: Object.keys(VA), has: (k) => !!VA[k] };
  VH.kit = function (R, key, paint) {
    const a = VA[key]; if (!a) return null; const pk = paint ? paint.map((x) => x.toFixed(2)).join(',') : 'def', ck = key + '|' + pk; if (kitCache[ck]) return kitCache[ck];
    const col = paint || a.def, bm = new K.Mesh(); NP.into(bm, a.body, 0, 0, 0, 0, 1, col);
    const wheels = a.wheels.map((w) => { const wk = key + '|w|' + w.c.join(','); if (!kitCache[wk]) { const m = new K.Mesh(); NP.into(m, w.m, 0, 0, 0, 0, 1); kitCache[wk] = R.add(m, null, true); } return { m: kitCache[wk], c: w.c, f: w.f, r: w.r }; });
    return (kitCache[ck] = { isKit: true, key, body: R.add(bm, null, true), wheels, size: a.size, hl: a.size[2] / 2, hw: a.size[0] / 2 * 0.92, police: /(^|_)police/.test(key), flash: /police|ambulance|firetruck/.test(key) });
  };
  window.NCVeh = VH;
})();
