// Neon City world v3: a whole island around the city - coastline, Red Rock Mountains, Golden Dunes desert,
// Pine Ridge forest, Silver River (straight canal with bridges and a boat race), Crystal Lake, highways,
// and villages with houses built the way people really live there:
//  - desert: round mud bhunga / jhompa huts with conical thatch roofs inside a mud boundary wall
//  - hills: kath-kuni houses (stone plinth, alternate wood and stone bands, wooden balcony, slate gable roof)
//  - coast: Konkan houses (laterite walls, red Mangalore-tile roof, pillared verandah) with fishing boats
(function () {
  const K = window.KM3D, MT = K.MAT, W = window.NC;
  let seed = 77; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  function cr(pts, n, closed) {
    const out = [], L = pts.length, cnt = closed ? L : L - 1;
    for (let i = 0; i < cnt; i++) {
      const p0 = pts[closed ? (i - 1 + L) % L : Math.max(0, i - 1)], p1 = pts[i], p2 = pts[(i + 1) % L], p3 = pts[closed ? (i + 2) % L : Math.min(L - 1, i + 2)];
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); }
    }
    if (!closed) out.push(pts[L - 1].slice());
    return out;
  }
  function resample(line, step, closed) {
    const out = [line[0].slice()]; let carry = 0; const n = line.length, segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) { const a = line[i], b = line[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = step - carry;
      while (t <= l) { out.push([a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l]); t += step; } carry = l - (t - step); }
    if (closed && Math.hypot(out[out.length - 1][0] - out[0][0], out[out.length - 1][1] - out[0][1]) < step * 0.5) out.pop();
    return out;
  }
  // ---------- layout (metres; +x east, +z south) ----------
  W.COAST = cr([[-1700, -600], [-1500, -700], [-1300, -730], [-1000, -700], [-700, -780], [-400, -740], [-100, -775], [100, -720], [170, -620], [150, -480], [150, -250], [150, 0], [150, 250], [150, 480], [130, 640], [0, 740], [-200, 800], [-450, 780], [-620, 820], [-850, 795], [-1100, 820], [-1350, 785], [-1560, 700], [-1720, 520], [-1800, 280], [-1730, 60], [-1830, -200], [-1770, -420]], 8, true);
  W.CITY = [-800, -440, 160, 560];
  W.RIVER = [-405, -375, -462, 745];
  const MTN = { cx: -1000, cz: -520, rx: 430, rz: 140 }, DES = { cx: -1400, cz: 250, rx: 330, rz: 330 }, FOR = { cx: -1460, cz: -330, rx: 190, rz: 190 };
  const LAKE = { cx: -390, cz: -505, rx: 70, rz: 45 }, OASIS = { cx: -1340, cz: 340, rx: 30, rz: 22 };
  const SANDV = [-1460, 300], FORT = [-1210, 20], HILLV = [-745, -560], COVE = [-1540, 612];
  W.PLACES = { SANDV, FORT, HILLV, COVE, LAKE, OASIS, MTN, DES, FOR };
  W.RACE_DOCK = [-368, -448];
  const ell = (x, z, c) => { const dx = (x - c.cx) / c.rx, dz = (z - c.cz) / c.rz; return dx * dx + dz * dz; };
  const inCity = (x, z) => x > W.CITY[0] && x < W.CITY[2] && z > W.CITY[1] && z < W.CITY[3];
  W.inCity = inCity;
  function inPoly(x, z, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  const PEAKS = []; seed = 31;
  for (let i = 0; i < 30; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.9; PEAKS.push([MTN.cx + Math.cos(a) * r * MTN.rx, MTN.cz + Math.sin(a) * r * MTN.rz, (80 + rnd() * 120) * (1 - r * 0.45), 42 + rnd() * 45]); }
  function base(x, z) {
    let h = 1.6 + 1.2 * (Math.sin(x * 0.013) + Math.sin(z * 0.017 + 1.3));
    const em = ell(x, z, MTN);
    if (em < 1.7) { let s = 0; for (const p of PEAKS) { const d2 = ((x - p[0]) ** 2 + (z - p[1]) ** 2) / (p[3] * p[3]); if (d2 < 9) s = Math.max(s, p[2] * Math.exp(-d2)); } s += 12 * Math.abs(Math.sin(x * 0.045) * Math.sin(z * 0.057)) + 5 * Math.sin(x * 0.11 + z * 0.07); h += Math.max(0, s) * (1 - sstep(0.75, 1.6, em)); }
    const ed = ell(x, z, DES);
    if (ed < 1.25) { const a = Math.sin(x * 0.034 + Math.sin(z * 0.019) * 2.2) * 0.5 + 0.5, b = Math.sin(z * 0.052 + x * 0.012) * 0.5 + 0.5; h += (a * a * 6 + b * 1.6) * (1 - sstep(0.75, 1.2, ed)); }
    const dx = Math.max(W.CITY[0] - x, 0, x - W.CITY[2]), dz = Math.max(W.CITY[1] - z, 0, z - W.CITY[3]);
    h *= sstep(0, 100, Math.hypot(dx, dz));
    if (W.distDist) h *= sstep(4, 70, W.distDist(x, z));
    if (z > -520 && z < 790) h *= sstep(0, 70, Math.abs(x + 390) - 22);
    return h;
  }
  const FLAT = [[HILLV[0], HILLV[1], 55, 95, 34], [SANDV[0], SANDV[1], 80, 115, null], [FORT[0], FORT[1], 62, 95, null], [COVE[0], COVE[1], 85, 115, 0.6], [OASIS.cx, OASIS.cz, 40, 70, null]];
  FLAT.forEach((f) => { if (f[4] == null) f[4] = base(f[0], f[1]); });
  const ROUTE_DEF = [
    { loop: true, pts: [[105, -440], [95, -560], [20, -650], [-200, -690], [-450, -680], [-700, -655], [-950, -650], [-1200, -625], [-1430, -540], [-1590, -380], [-1660, -130], [-1655, 140], [-1600, 380], [-1460, 520], [-1250, 585], [-1000, 590], [-760, 592], [-560, 598], [-390, 605], [-200, 600], [-20, 590], [90, 545], [105, 460], [105, 0]] },
    { pts: [[-786, 0], [-950, 30], [-1130, 70], [-1300, 170], [-1420, 215], [-1550, 190], [-1655, 145]] },
    { pts: [[-660, -426], [-655, -480], [-700, -528], [-745, -560], [-792, -602], [-830, -650]] },
    { pts: [[-1460, 520], [-1500, 568], [-1540, 590]] },
    { pts: [[-660, 546], [-660, 596]] }, { pts: [[-180, 546], [-185, 600]] },
    { pts: [[-300, -426], [-300, -560], [-280, -685]] },
    { pts: [[-1590, -380], [-1470, -340], [-1330, -290]] }
  ];
  W.WATER_SEA = -0.25;
  // ---------- terrain raster ----------
  const X0 = -1900, Z0 = -900, CS = 10, NX = 211, NZ = 181, N = NX * NZ;
  const H = new Float32Array(N), LD = new Uint8Array(N), DS = new Int16Array(N), RD = new Float32Array(N).fill(999), RH = new Float32Array(N);
  const RW = new Float32Array(N), RS = new Float32Array(N);
  W.TR = { X0, Z0, CS, NX, NZ, H, LD };
  const sampleArr = (A, x, z, out) => { const fx = (x - X0) / CS, fz = (z - Z0) / CS; if (fx < 0 || fz < 0 || fx >= NX - 1 || fz >= NZ - 1) return out; const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = i * NZ + j;
    return (A[k] * (1 - u) + A[k + NZ] * u) * (1 - v) + (A[k + 1] * (1 - u) + A[k + NZ + 1] * u) * v; };
  W.terrainY = (x, z) => inCity(x, z) ? 0 : Math.max(-3, sampleArr(H, x, z, 0));
  const landAt = (x, z) => sampleArr(LD, x, z, 0);
  const roadDist = (x, z) => sampleArr(RD, x, z, 999); W.roadDist = roadDist;
  function buildRaster() {
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x = X0 + i * CS, z = Z0 + j * CS, k = i * NZ + j; LD[k] = inPoly(x, z, W.COAST) ? 1 : 0; H[k] = LD[k] ? base(x, z) : -2.5; DS[k] = LD[k] ? 9999 : 0; }
    let q = []; for (let k = 0; k < N; k++) if (!LD[k]) q.push(k);
    while (q.length) { const nq = []; for (const k of q) { const i = Math.floor(k / NZ), j = k % NZ, d = DS[k] + 1; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach((o) => { const a = i + o[0], b = j + o[1]; if (a < 0 || b < 0 || a >= NX || b >= NZ) return; const kk = a * NZ + b; if (DS[kk] > d) { DS[kk] = d; nq.push(kk); } }); } q = nq; }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const k = i * NZ + j; if (!LD[k]) continue; const x = X0 + i * CS, z = Z0 + j * CS; let h = H[k] * sstep(0, 6, DS[k]);
      FLAT.forEach((f) => { const d = Math.hypot(x - f[0], z - f[1]); if (d < f[3]) h = lerp(h, f[4], 1 - sstep(f[2], f[3], d)); });
      if (x > -1110 && x < -740 && z > 595 && z < 740) h = lerp(h, 0.4, 1 - sstep(0, 25, Math.max(-1080 - x, x + 770, 605 - z, z - 730, 0)));
      const el = ell(x, z, LAKE); if (el < 1.5 && !(Math.abs(x + 390) < 26 && z > -470)) h = lerp(-4.6, h, sstep(0.55, 1.45, el));
      const eo = ell(x, z, OASIS); if (eo < 1.4) h = lerp(-1.6, h, sstep(0.5, 1.35, eo));
      H[k] = h;
    }
    // highways: smooth height profiles, then cut and fill the terrain along them
    W.routes = ROUTE_DEF.map((r) => {
      const line = resample(cr(r.pts, 10, !!r.loop), 4, !!r.loop); let hs = line.map((p) => inCity(p[0], p[1]) ? 0 : Math.max(0.05, sampleArr(H, p[0], p[1], 0)));
      for (let pass = 0; pass < 3; pass++) hs = hs.map((_, i) => { let s = 0, c = 0; for (let k = -12; k <= 12; k++) { let ii = i + k; if (r.loop) ii = (ii + hs.length) % hs.length; else if (ii < 0 || ii >= hs.length) continue; s += hs[ii]; c++; } return s / c; });
      return { loop: !!r.loop, step: 4, pts: line.map((p, i) => [p[0], inCity(p[0], p[1]) ? 0 : Math.max(0.05, hs[i]), p[1]]) };
    });
    // cap how steeply a road may climb (about 1 in 7) - an over-steep road cut through hillsides on bends
    W.routes.forEach((r) => { const n = r.pts.length, step = 4, mx = step * 0.145;
      for (let pass = 0; pass < 24; pass++) { let moved = 0;
        for (let i = 0; i < (r.loop ? n : n - 1); i++) { const j = (i + 1) % n, a2 = r.pts[i], b2 = r.pts[j], dh = b2[1] - a2[1];
          if (Math.abs(dh) > mx) { const fix = (Math.abs(dh) - mx) / 2 * Math.sign(dh); a2[1] += fix; b2[1] -= fix; moved++; } }
        if (!moved) break; }
      for (let pass = 0; pass < 2; pass++) { const h = r.pts.map((q) => q[1]);
        r.pts.forEach((q, i) => { let s4 = 0, c = 0; for (let k = -5; k <= 5; k++) { let ii = i + k; if (r.loop) ii = (ii + n) % n; else if (ii < 0 || ii >= n) continue; s4 += h[ii]; c++; } q[1] = s4 / c; }); }
      r.pts.forEach((q) => { if (!inCity(q[0], q[2])) q[1] = Math.max(0.05, q[1]); }); });
    // where two roads meet their smoothed heights disagreed by several metres, which left a wall of
    // terrain across the join - blend each point towards nearby points on the other routes, then re-smooth
    for (let pass = 0; pass < 2; pass++) {
      const want = W.routes.map((r) => r.pts.map(() => null));
      W.routes.forEach((r, ri) => r.pts.forEach((p, pi) => { let s2 = 0, c = 0;
        W.routes.forEach((o, oi) => { if (oi === ri) return; o.pts.forEach((q) => { if (Math.abs(q[0] - p[0]) > 16 || Math.abs(q[2] - p[2]) > 16) return;
          if (Math.hypot(q[0] - p[0], q[2] - p[2]) < 16) { s2 += q[1]; c++; } }); });
        if (c) want[ri][pi] = s2 / c; }));
      W.routes.forEach((r, ri) => r.pts.forEach((p, pi) => { if (want[ri][pi] != null) p[1] = p[1] + (want[ri][pi] - p[1]) * 0.5; }));
      W.routes.forEach((r) => { const h = r.pts.map((p) => p[1]), n = h.length;
        r.pts.forEach((p, i) => { let s3 = 0, c = 0; for (let k = -8; k <= 8; k++) { let ii = i + k; if (r.loop) ii = (ii + n) % n; else if (ii < 0 || ii >= n) continue; s3 += h[ii]; c++; } p[1] = s3 / c; }); });
    }
    W.routes.forEach((r) => r.pts.forEach((p) => { const i0 = Math.floor((p[0] - 72 - X0) / CS), i1 = Math.ceil((p[0] + 72 - X0) / CS), j0 = Math.floor((p[2] - 72 - Z0) / CS), j1 = Math.ceil((p[2] + 72 - Z0) / CS);
      for (let i = Math.max(0, i0); i <= Math.min(NX - 1, i1); i++) for (let j = Math.max(0, j0); j <= Math.min(NZ - 1, j1); j++) { const k = i * NZ + j, d = Math.hypot(X0 + i * CS - p[0], Z0 + j * CS - p[2]); if (d < RD[k]) RD[k] = d; if (d < 34) { const w = 1 / (d * d + 9); RW[k] += w; RS[k] += w * p[1]; } } }));
    for (let k = 0; k < N; k++) if (RW[k] > 0) RH[k] = RS[k] / RW[k];
    // the roads themselves now sit on exactly the height the terrain is cut to, so a junction cannot step
    W.routes.forEach((r) => r.pts.forEach((p) => { if (!inCity(p[0], p[2])) p[1] = sampleArr(RH, p[0], p[2], p[1]); }));
    for (let k = 0; k < N; k++) {
      if (!LD[k] || RD[k] >= 72) continue;
      const d = RD[k], bank = Math.max(0, d - 18) * 0.45;           // flat roadbed out to 18 m, then a 1:2.2 cut and fill
      const h = Math.min(Math.max(H[k], RH[k] - bank), RH[k] + bank);
      H[k] = lerp(H[k], h, 1 - sstep(60, 72, d));
    }
    // the race circuit: its own smoothed, gradient-capped height profile, flattened like a road.
    // Where it crosses a highway it climbs onto a bridge instead of meeting the traffic at grade.
    if (W.TRACK_PTS && W.TRACK_PTS.length) {
      const tp = W.TRACK_PTS, tn = tp.length;
      let th = tp.map((q) => Math.max(0.05, sampleArr(H, q[0], q[1], 0)));
      for (let pass = 0; pass < 4; pass++) th = th.map((_, i) => { let s5 = 0, c = 0;
        for (let k = -10; k <= 10; k++) { s5 += th[(i + k + tn * 2) % tn]; c++; } return s5 / c; });
      // where the circuit meets a highway it must arrive at the road's own height, or the join
      // leaves a step. The engine's ground is a single height field, so a two-level flyover is not
      // possible here: these are proper level junctions, blended over 60 m either side.
      // the RD / RH rasters already hold the distance to the nearest road and its height, so one
      // sample per point replaces scanning every route point - this is on the start-up path
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < tn; i++) { const q = tp[i], d = sampleArr(RD, q[0], q[1], 999);
          if (d >= 60) continue; const rh = sampleArr(RH, q[0], q[1], th[i]);
          th[i] += (rh - th[i]) * (1 - d / 60) * 0.75; }
        th = th.map((_, i) => { let s6 = 0, c = 0; for (let k = -6; k <= 6; k++) { s6 += th[(i + k + tn * 2) % tn]; c++; } return s6 / c; });
      }
      // gradient cap last, so the junction blending cannot put a step back in. ~11 m between
      // points, so 1.1 m a step is a 1-in-10 climb - steep for a circuit but drivable.
      for (let pass = 0; pass < 60; pass++) { let moved = 0;
        for (let i = 0; i < tn; i++) { const j = (i + 1) % tn, dh = th[j] - th[i], mx = 1.1;
          if (Math.abs(dh) > mx) { const f = (Math.abs(dh) - mx) / 2 * Math.sign(dh); th[i] += f; th[j] -= f; moved++; } }
        if (!moved) break; }
      for (let pass = 0; pass < 3; pass++) th = th.map((_, i) => { let s7 = 0, c = 0;
        for (let k = -4; k <= 4; k++) { s7 += th[(i + k + tn * 2) % tn]; c++; } return s7 / c; });
      W.TRACK = { loop: true, start: 0, pts: tp.map((q, i) => [q[0], Math.max(0.05, th[i]), q[1]]) };
      // flatten the ground under the circuit, with banks either side, exactly like a road
      W.TRACK.pts.forEach((q) => {
        const i0 = Math.floor((q[0] - 44 - X0) / CS), i1 = Math.ceil((q[0] + 44 - X0) / CS), j0 = Math.floor((q[2] - 44 - Z0) / CS), j1 = Math.ceil((q[2] + 44 - Z0) / CS);
        for (let ii = Math.max(0, i0); ii <= Math.min(NX - 1, i1); ii++) for (let jj = Math.max(0, j0); jj <= Math.min(NZ - 1, j1); jj++) {
          const k = ii * NZ + jj, d = Math.hypot(X0 + ii * CS - q[0], Z0 + jj * CS - q[2]);
          if (d > 44 || !LD[k]) continue;
          const bank = Math.max(0, d - 14) * 0.5, h2 = Math.min(Math.max(H[k], q[1] - bank), q[1] + bank);
          H[k] = lerp(H[k], h2, 1 - sstep(34, 44, d)); } });
          // teach roadDist about the circuit: every "keep clear of the road" test then keeps the
      // racing line clear of trees, bushes, cones and parked cars as well
      W.TRACK.pts.forEach((q) => { const i0 = Math.floor((q[0] - 30 - X0) / CS), i1 = Math.ceil((q[0] + 30 - X0) / CS), j0 = Math.floor((q[2] - 30 - Z0) / CS), j1 = Math.ceil((q[2] + 30 - Z0) / CS);
        for (let ii = Math.max(0, i0); ii <= Math.min(NX - 1, i1); ii++) for (let jj = Math.max(0, j0); jj <= Math.min(NZ - 1, j1); jj++) {
          const k = ii * NZ + jj, d = Math.hypot(X0 + ii * CS - q[0], Z0 + jj * CS - q[2]); if (d < RD[k]) RD[k] = d; } });
    }
    W.routePts = []; W.routes.forEach((r, ri) => r.pts.forEach((p, s) => { if (s % 4 === 0) W.routePts.push([ri, p[0], p[2], s]); }));
    // the ring road's river bridge
    let best = 1e9; W.routes[0].pts.forEach((p) => { if (Math.abs(p[0] + 390) < best && p[2] > 560) { best = Math.abs(p[0] + 390); W.RING_BRIDGE = p[2]; } });
  }
  // ---------- lookups used by the game ----------
  const onBridge = (z) => W.ZR.some((r) => Math.abs(z - r) < 6.3) || Math.abs(z - W.RING_BRIDGE) < 6.3;
  W.isLand = function (x, z) {
    if (x >= 250 && x <= 420 && z >= -160 && z <= 160) return true;
    if (x > 140 && x < 260 && Math.abs(z) < 7) return true;
    if (x > W.RIVER[0] && x < W.RIVER[1] && z > W.RIVER[2] - 4 && z < W.RIVER[3]) return onBridge(z);
    if (ell(x, z, LAKE) < 0.9 || ell(x, z, OASIS) < 0.8) return false;
    return landAt(x, z) > 0.5;
  };
  W.waterSurf = (x, z) => (x > W.RIVER[0] - 1 && x < W.RIVER[1] + 1 && z > W.RIVER[2] - 6 && z < W.RIVER[3] + 2) || ell(x, z, LAKE) < 1.2 ? -3.0 : ell(x, z, OASIS) < 1.3 ? -0.4 : W.WATER_SEA;
  const cityGround = W.groundY;
  W.groundY = (x, z) => (inCity(x, z) ? 0 : W.terrainY(x, z)) + cityGround(x, z);
  W.zoneOf = (x, z) => ell(x, z, DES) < 1 ? 'desert' : ell(x, z, MTN) < 1.2 ? 'hill' : Math.hypot(x - COVE[0], z - COVE[1]) < 140 ? 'coast' : 'city';

  // ---------- helpers ----------
  const tmp = new K.Mesh();
  function put(m, y0, fn) { tmp.d.length = 0; fn(tmp); const d = tmp.d; for (let q = 0; q < d.length; q += 10) m.d.push(d[q], d[q + 1] + y0, d[q + 2], d[q + 3], d[q + 4], d[q + 5], d[q + 6], d[q + 7], d[q + 8], d[q + 9]); }
  const col = (x0, z0, x1, z1) => W.colliders.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
  const tY = (x, z) => W.terrainY(x, z);
  function door(t, x, y, z, w, h, frame) { t.box(x, y, z + 0.03, w, h, 0.06, '#1A120C', 0.06); t.box(x - w / 2 - 0.08, y, z + 0.06, 0.16, h + 0.12, 0.1, frame); t.box(x + w / 2 + 0.08, y, z + 0.06, 0.16, h + 0.12, 0.1, frame); t.box(x, y + h, z + 0.06, w + 0.32, 0.16, 0.1, frame); }
  function rec(type, region, cx, cz, w, d, h, dp, ds, y0) { W.bldgs.push({ type, region, cx, cz, w, d, h, door: [dp[0], dp[2] + 1.0], doorP: [dp[0], dp[1], dp[2] + 0.07], doorS: ds, stairs: null, tops: [], y0: y0 || 0 }); }
  // desert: round mud bhunga hut with a conical thatch roof
  function bhunga(t, x, z, s) {
    const r = 3.1 * s, h = 2.5 * s, mud = pick(['#D9B07A', '#E2BC86', '#D4A872']);
    t.cyl(x, 0, z, r + 0.5, r + 0.55, 0.42, 16, '#C49A64'); t.cyl(x, 0.42, z, r, r, h, 18, mud);
    t.cyl(x, 0.42 + h * 0.62, z, r + 0.03, r + 0.03, 0.16, 18, '#F6F0E4'); t.cyl(x, 0.42 + h * 0.18, z, r + 0.03, r + 0.03, 0.1, 18, '#B8452A');
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; t.ball(x + Math.cos(a) * (r + 0.02), 0.42 + h * 0.4, z + Math.sin(a) * (r + 0.02), 0.07, k % 2 ? '#F6F0E4' : '#2A6AC8'); }
    t.cyl(x, 0.42 + h, z, r + 0.8, r + 0.65, 0.3, 18, '#7E5E30'); t.cyl(x, 0.42 + h + 0.3, z, r + 0.65, 0.18, 2.5 * s, 18, pick(['#B8945A', '#A8844C', '#C4A066']));
    for (let k = 0; k < 3; k++) t.cyl(x, 0.42 + h + 0.7 + k * 0.6 * s, z, (r + 0.5) * (1 - (k + 1) * 0.24), (r + 0.45) * (1 - (k + 1) * 0.24), 0.08, 18, '#8A6A38');
    t.cyl(x, 0.42 + h + 2.6 * s, z, 0.1, 0.03, 0.8, 6, '#5A3A1E'); t.ball(x, 0.42 + h + 3.45 * s, z, 0.12, '#D8A84A', MT.CHROME);
    door(t, x, 0.42, z + r, 0.95, 1.85, '#7A4A2A'); t.box(x - r * 0.62, 1.4, z + r * 0.78, 0.5, 0.45, 0.08, '#2A1A10'); t.box(x - r * 0.62, 1.88, z + r * 0.78 + 0.02, 0.62, 0.08, 0.1, '#7A4A2A');
    return r;
  }
  function camel(t, x, z, s) { const c = '#C08A50'; t.ell(x, 1.55, z, 0.95, 0.42, 0.4, c, 0, 10); t.ell(x - 0.1, 2.0, z, 0.38, 0.32, 0.3, c, 0, 8); t.box(x + 0.95 * s, 1.55, z, 0.22, 0.85, 0.2, c, 0, [0, 0, -0.5 * s]); t.ell(x + 1.45 * s, 2.35, z, 0.32, 0.16, 0.15, c, 0, 8);
    [[0.6, 0.22], [0.6, -0.22], [-0.6, 0.22], [-0.6, -0.22]].forEach((q) => t.box(x + q[0], 0, z + q[1], 0.13, 1.3, 0.13, '#A8743E')); t.box(x - 0.1, 1.95, z, 0.9, 0.06, 0.82, '#C8342A', MT.CLOTH); }
  function khejri(t, x, z, h) { t.cyl(x, 0, z, 0.22, 0.15, h * 0.55, 7, '#6A4A30', MT.BARK); t.box(x + 0.4, h * 0.45, z, 0.12, h * 0.25, 0.12, '#6A4A30', 0, [0, 0, -0.7]); t.ell(x, h * 0.62, z, h * 0.42, h * 0.16, h * 0.4, '#6E8A3E', MT.LEAF, 9); t.ell(x + 0.9, h * 0.7, z + 0.5, h * 0.28, h * 0.12, h * 0.26, '#7A9446', MT.LEAF, 8); }
  function cactus(t, x, z, h) { t.cyl(x, 0, z, 0.2, 0.17, h, 8, '#4E8A3E', MT.LEAF); t.cyl(x + 0.35, h * 0.4, z, 0.12, 0.11, h * 0.35, 6, '#4E8A3E', MT.LEAF); t.box(x + 0.2, h * 0.4, z, 0.35, 0.18, 0.18, '#4E8A3E'); }
  function roundTree(t, x, z, h) { t.cyl(x, 0, z, 0.25, 0.18, h * 0.5, 7, '#6A4A30', MT.BARK); const g = pick(['#4E8A3E', '#5E9A46', '#3E7A36']); t.ell(x, h * 0.62, z, h * 0.32, h * 0.3, h * 0.32, g, MT.LEAF, 9); t.ell(x + h * 0.15, h * 0.78, z - h * 0.1, h * 0.22, h * 0.2, h * 0.22, g, MT.LEAF, 8); }
  function charpai(t, x, z) { [[-0.9, -0.42], [0.9, -0.42], [-0.9, 0.42], [0.9, 0.42]].forEach((q) => t.box(x + q[0], 0, z + q[1], 0.08, 0.45, 0.08, '#6A4426')); t.box(x, 0.4, z, 1.9, 0.07, 0.9, '#6A4426'); t.box(x, 0.45, z, 1.75, 0.03, 0.78, '#D8C090', MT.CLOTH); }
  // hills: kath-kuni house - stone plinth, alternate stone and timber bands, wooden balcony, slate gable roof
  function kathKuni(t, x, z, w, d, roof) {
    const pl = 1.0, h = 4.6; t.box(x, 0, z, w + 0.7, pl, d + 0.7, '#7C766E', MT.TILE);
    let y = pl, k = 0; while (y < pl + h - 0.05) { const th = k % 2 ? 0.3 : 0.46; t.box(x, y, z, w, Math.min(th, pl + h - y), d, k % 2 ? '#6A4426' : '#A49C90', k % 2 ? 0 : MT.TILE); y += th; k++; }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((q) => t.box(x + q[0] * w / 2, pl, z + q[1] * d / 2, 0.38, h, 0.38, '#5A3A1E'));
    t.box(x, pl + 2.5, z + d / 2 + 0.75, w + 0.5, 0.18, 1.5, '#6A4426'); for (let px = -w / 2 - 0.2; px <= w / 2 + 0.2; px += 0.55) t.box(x + px, pl + 2.68, z + d / 2 + 1.45, 0.07, 0.95, 0.07, '#5A3A1E');
    t.box(x, pl + 3.6, z + d / 2 + 1.45, w + 0.5, 0.1, 0.12, '#5A3A1E'); t.box(x, pl + 2.68, z + d / 2 + 1.47, w + 0.5, 0.35, 0.05, '#8A5A30');
    [-1, 1].forEach((sd) => { t.box(x + sd * w * 0.3, pl + 1.0, z + d / 2 + 0.03, 0.7, 0.8, 0.06, '#2A1A10'); t.box(x + sd * w * 0.3, pl + 1.0, z + d / 2 + 0.06, 0.9, 0.1, 0.1, '#5A3A1E'); t.box(x + sd * w * 0.3, pl + 3.2, z + d / 2 + 0.03, 0.6, 0.6, 0.06, '#FFE9B0', 0.35); });
    door(t, x, pl, z + d / 2, 1.0, 1.9, '#5A3A1E'); t.box(x, 0, z + d / 2 + 0.85, 1.6, 0.5, 1.0, '#7C766E'); t.box(x, 0, z + d / 2 + 1.5, 1.6, 0.25, 0.6, '#7C766E');
    W.H.gable(t, x, pl + h, z, w, d, roof, 0.62, 0, 0.75, '#6A4426');
  }
  // coast: Konkan house - laterite walls, raised plinth, red Mangalore-tile roof, pillared verandah
  function konkan(t, x, z, w, d) {
    const pl = 0.6, h = 3.3, wall = pick(['#B4583A', '#B85E40', '#F2E6C8', '#E8D4A8']);
    t.box(x, 0, z + 1.2, w + 0.8, pl, d + 3.2, '#8A3A2A', MT.TILE); t.box(x, pl, z, w, h, d, wall, MT.TILE); t.box(x, pl + h - 0.28, z, w + 0.04, 0.28, d + 0.04, '#F2EEE6');
    [-1, 1].forEach((sd) => { t.box(x + sd * w * 0.3, pl + 1.0, z + d / 2 + 0.03, 1.0, 1.2, 0.06, pick(['#2A6AB8', '#2A9A7A', '#C8342A'])); t.box(x + sd * w * 0.3, pl + 0.9, z + d / 2 + 0.08, 1.2, 0.1, 0.16, '#F2EEE6'); });
    door(t, x, pl, z + d / 2, 1.1, 2.1, '#6A4A2A');
    [-w / 2 + 0.3, -w / 6, w / 6, w / 2 - 0.3].forEach((px) => { t.cyl(x + px, pl, z + d / 2 + 2.3, 0.14, 0.14, 2.5, 10, '#F2EEE6'); t.box(x + px, pl, z + d / 2 + 2.3, 0.4, 0.25, 0.4, '#F2EEE6'); });
    t.box(x, pl + 2.6, z + d / 2 + 1.35, w + 0.6, 0.16, 2.9, '#C2502E', MT.TILE, [0.14, 0, 0]);
    t.box(x - w / 2 + 1.2, pl, z + d / 2 + 1.1, 1.8, 0.45, 0.5, '#6A4426');
    W.H.gable(t, x, pl + h, z, w, d, '#C2502E', 0.58, MT.TILE, 0.8, '#B4583A');
    t.box(x + w / 2 - 0.6, 0, z + d / 2 + 4.2, 0.8, 0.9, 0.8, '#F2EEE6'); W.H.bush(t, x + w / 2 - 0.6, z + d / 2 + 4.2, 0.6);
  }
  function fishBoat(t, x, z, c) { t.box(x, 0.1, z, 1.7, 0.7, 6.5, c); t.box(x, 0.1, z + 3.6, 1.0, 0.9, 1.2, c, 0, [0.3, 0, 0]); t.box(x, 0.1, z - 3.6, 1.0, 0.9, 1.2, c, 0, [-0.3, 0, 0]); t.box(x, 0.78, z, 1.75, 0.1, 6.6, '#F2EEE6'); t.cyl(x, 0.8, z + 0.8, 0.07, 0.06, 4.2, 6, '#6A4426'); t.box(x + 2.0, 0.2, z, 0.25, 0.2, 5, '#6A4426'); t.box(x + 1.0, 0.6, z - 1, 2.2, 0.08, 0.1, '#6A4426'); t.box(x + 1.0, 0.6, z + 1, 2.2, 0.08, 0.1, '#6A4426'); }
  function umbrella(t, x, z) { t.cyl(x, 0, z, 0.04, 0.04, 2.3, 5, '#EEE'); t.cyl(x, 2.1, z, 1.5, 0.06, 0.5, 10, pick(['#FF5C8A', '#4FC3F7', '#FFD24A', '#7CFF9A', '#FF8A2A'])); t.box(x + 1.1, 0.05, z, 0.8, 0.06, 1.9, pick(['#FFFFFF', '#FF8FB0', '#7FE3D8', '#FFE08A'])); t.box(x - 1.1, 0.05, z + 0.3, 0.8, 0.06, 1.9, pick(['#FFFFFF', '#FFD24A'])); }
  function lifeguard(t, x, z) { [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].forEach((q) => t.box(x + q[0], 0, z + q[1], 0.12, 2.6, 0.12, '#F2F2F2')); t.box(x, 2.6, z, 2.0, 1.4, 2.0, '#E53935'); t.box(x, 4.0, z, 2.5, 0.15, 2.5, '#F2F2F2'); t.box(x, 4.3, z, 0.06, 1.4, 0.06, '#EEE'); t.box(x + 0.4, 5.3, z, 0.8, 0.45, 0.03, '#FFD24A'); }

  // ---------- build ----------
  W.buildNature = function (R, chunkOf) {
    seed = 77; W.zones = []; W.signals = W.signals || [];
    buildRaster();
    const H2 = W.H;
    // terrain colours and categories per vertex
    const CC = new Float32Array(N * 3), CAT = new Uint8Array(N), NRM = new Float32Array(N * 3);
    const setC = (k, c, cat) => { const v = K.hex(c); CC[k * 3] = v[0]; CC[k * 3 + 1] = v[1]; CC[k * 3 + 2] = v[2]; CAT[k] = cat; };
    const mixC = (k, c, t) => { const v = K.hex(c); for (let q = 0; q < 3; q++) CC[k * 3 + q] = lerp(CC[k * 3 + q], v[q], t); };
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const k = i * NZ + j, x = X0 + i * CS, z = Z0 + j * CS, h = H[k];
      const hE = H[Math.min(NX - 1, i + 1) * NZ + j], hW = H[Math.max(0, i - 1) * NZ + j], hS = H[i * NZ + Math.min(NZ - 1, j + 1)], hN = H[i * NZ + Math.max(0, j - 1)];
      let nx = -(hE - hW) / (2 * CS), nz = -(hS - hN) / (2 * CS); const nl = Math.hypot(nx, 1, nz); NRM[k * 3] = nx / nl; NRM[k * 3 + 1] = 1 / nl; NRM[k * 3 + 2] = nz / nl;
      const slope = 1 - 1 / nl, nse = 0.5 + 0.5 * Math.sin(x * 0.11) * Math.sin(z * 0.13);
      if (!LD[k]) { setC(k, '#C9B48A', 0); continue; }
      if (inCity(x, z)) { setC(k, x > 112 ? '#F2CFA2' : '#A69088', x > 112 ? 1 : 7); continue; }
      if (W.inPaved && W.inPaved(x, z, 2)) { setC(k, '#9C978E', 7); continue; }
      if (DS[k] <= 3 || ell(x, z, OASIS) < 1.15) { setC(k, ell(x, z, OASIS) < 1.15 ? '#C9B07A' : '#EBD3A0', 1); continue; }
      if (h > 150 && slope < 0.45) { setC(k, '#F4F6F8', 5); continue; }
      if (slope > 0.3 || h > 75) { setC(k, slope > 0.45 ? '#6E5A48' : '#8C735A', 4); if (h > 120) mixC(k, '#F4F6F8', sstep(120, 150, h) * (slope < 0.5 ? 1 : 0.4)); continue; }
      const ed = ell(x, z, DES);
      if (ed < 1.12) { setC(k, h > 4 ? '#F0CE8A' : '#E2BA72', 3); mixC(k, '#D8AE66', nse * 0.4); if (ed > 0.95) mixC(k, '#8DB870', sstep(0.95, 1.12, ed)); continue; }
      if (ell(x, z, FOR) < 1) { setC(k, '#3E6A38', 6); mixC(k, '#4E7A40', nse * 0.5); continue; }
      if (h > 10) { setC(k, '#6E8A4E', 8); mixC(k, '#8C9A5A', sstep(30, 60, h) * 0.6); continue; }
      setC(k, '#7FAE5E', 2); mixC(k, '#9ABE6A', nse * 0.6);
      if (ell(x, z, LAKE) < 1.6) mixC(k, '#5E9A4E', 0.5);
    }
    W.TR_CAT = CAT;
    const MATS = [MT.SAND, MT.SAND, MT.TERRAIN, MT.SAND, MT.TERRAIN, MT.TERRAIN, MT.TERRAIN, MT.TILE, MT.TERRAIN];
    const tch = {}; const terrChunk = (x, z) => { const ix = Math.floor(x / 240), iz = Math.floor(z / 240), kk = ix + ',' + iz; if (!tch[kk]) { tch[kk] = new K.Mesh(); tch[kk].noShadow = true; tch[kk].box0 = [ix * 240, iz * 240, ix * 240 + 240, iz * 240 + 240, 620]; } return tch[kk]; };
    const V = (k, i, j) => [X0 + i * CS, H[k] - 0.05, Z0 + j * CS], NN = (k) => [NRM[k * 3], NRM[k * 3 + 1], NRM[k * 3 + 2]];
    const water = new K.Mesh(); water.noShadow = true; const WC = '#1A1050';
    for (let j = 0; j < NZ - 1; j++) {
      let run = -1;
      for (let i = 0; i < NX; i++) {
        const k00 = i * NZ + j, k10 = (i + 1) * NZ + j, k01 = k00 + 1, k11 = k10 + 1, inside = i < NX - 1;
        const sea = inside && !(LD[k00] && LD[k10] && LD[k01] && LD[k11]);
        if (sea && run < 0) run = i; if ((!sea || i === NX - 1) && run >= 0) { water.plane(X0 + run * CS, Z0 + j * CS, X0 + (sea ? i + 1 : i) * CS, Z0 + (j + 1) * CS, W.WATER_SEA, WC, MT.WATER); run = -1; }
        if (!inside || !(LD[k00] | LD[k10] | LD[k01] | LD[k11])) continue;
        const x0 = X0 + i * CS, z0 = Z0 + j * CS;
        if (x0 >= -410 && x0 + CS <= -370 && z0 >= -460 && z0 + CS <= 750) continue;
        const m = terrChunk(x0 + 5, z0 + 5), cat = CAT[k00];
        const c1 = [0, 1, 2].map((q) => (CC[k00 * 3 + q] + CC[k01 * 3 + q] + CC[k11 * 3 + q]) / 3), c2 = [0, 1, 2].map((q) => (CC[k00 * 3 + q] + CC[k11 * 3 + q] + CC[k10 * 3 + q]) / 3);
        m.tri(V(k00, i, j), V(k01, i, j + 1), V(k11, i + 1, j + 1), [0, 1, 0], c1, MATS[cat], [NN(k00), NN(k01), NN(k11)]);
        m.tri(V(k00, i, j), V(k11, i + 1, j + 1), V(k10, i + 1, j), [0, 1, 0], c2, MATS[cat], [NN(k00), NN(k11), NN(k10)]);
      }
    }
    const XE = X0 + (NX - 1) * CS, ZE = Z0 + (NZ - 1) * CS;
    water.plane(-3200, -2400, X0, 2400, W.WATER_SEA, WC, MT.WATER); water.plane(XE, -2400, 3200, 2400, W.WATER_SEA, WC, MT.WATER); water.plane(X0, -2400, XE, Z0, W.WATER_SEA, WC, MT.WATER); water.plane(X0, ZE, XE, 2400, W.WATER_SEA, WC, MT.WATER);
    R.add(water);
    Object.keys(tch).forEach((kk) => R.add(tch[kk], tch[kk].box0));
    const fan = (m, c, y, s, colr, mat) => { const n = 36; for (let q = 0; q < n; q++) { const a0 = q / n * 6.283, a1 = (q + 1) / n * 6.283; m.tri([c.cx, y, c.cz], [c.cx + Math.cos(a0) * c.rx * s, y, c.cz + Math.sin(a0) * c.rz * s], [c.cx + Math.cos(a1) * c.rx * s, y, c.cz + Math.sin(a1) * c.rz * s], [0, 1, 0], K.hex(colr), mat); } };
    // ---------- Silver River: canal walls, promenades, bridges, race buoys ----------
    const rv = new K.Mesh(), RV = W.RIVER, RX = (RV[0] + RV[1]) / 2;
    rv.plane(RV[0], RV[2] - 2, RV[1], RV[3], -3.0, '#16407A', MT.WATER); fan(rv, LAKE, -3.0, 1.1, '#16407A', MT.WATER);
    rv.box(RV[0] - 0.3, -3.6, (RV[2] + RV[3]) / 2, 0.6, 3.76, RV[3] - RV[2], '#B8B0A0', MT.TILE); rv.box(RV[1] + 0.3, -3.6, (RV[2] + RV[3]) / 2, 0.6, 3.76, RV[3] - RV[2], '#B8B0A0', MT.TILE);
    rv.box(RX, -3.6, RV[3] + 2.5, RV[1] - RV[0] + 1.2, 3.76, 5, '#B8B0A0', MT.TILE); rv.box(RX, -1.2, RV[3] - 0.2, RV[1] - RV[0], 0.6, 0.4, '#E8F4FF', 0.2);
    const crossings = W.ZR.filter((z) => z > RV[2] && z < RV[3]).concat([W.RING_BRIDGE]).sort((a, b) => a - b);
    crossings.forEach((z) => { rv.box(RX, -0.8, z, RV[1] - RV[0] + 2, 0.8, 12.6, '#D9D2E8');
      for (let x = RV[0]; x <= RV[1]; x += 2.5) { rv.box(x, 0, z + 6.4, 0.18, 1.0, 0.18, '#FFFFFF'); rv.box(x, 0, z - 6.4, 0.18, 1.0, 0.18, '#FFFFFF'); }
      rv.box(RX, 1.0, z + 6.4, RV[1] - RV[0], 0.1, 0.22, '#FFFFFF'); rv.box(RX, 1.0, z - 6.4, RV[1] - RV[0], 0.1, 0.22, '#FFFFFF'); rv.box(RX, -0.45, z + 6.35, RV[1] - RV[0], 0.12, 0.05, '#4FF2FF', 1.0); rv.box(RX, -0.45, z - 6.35, RV[1] - RV[0], 0.12, 0.05, '#FF4FD8', 1.0);
      if (z === W.RING_BRIDGE) rv.plane(RV[0] - 5, z - 6, RV[1] + 5, z + 6, 0.02, '#2E2C3A', MT.ROAD); });
    const stops = [RV[2] - 6.5].concat(crossings).concat([RV[3] + 9]);
    for (let s = 0; s < stops.length - 1; s++) { const za = stops[s] + 6.5, zb = stops[s + 1] - 6.5; if (zb - za < 4) continue; const zm = (za + zb) / 2, len = zb - za;
      [[RV[0] - 4.5, RV[0] - 0.3], [RV[1] + 4.5, RV[1] + 0.3]].forEach((q) => { rv.box(q[0], 0, zm, 9, 0.16, len, '#D8C2CC', MT.TILE); for (let z = za + 1; z < zb; z += 3) rv.box(q[1], 0.16, z, 0.1, 0.95, 0.1, '#EDEDED'); rv.box(q[1], 1.05, zm, 0.12, 0.1, len, '#EDEDED');
        for (let z = za + 6; z < zb; z += 32) { rv.cyl(q[0] - Math.sign(q[0] - RX) * 3.6, 0.16, z, 0.09, 0.07, 4.6, 8, '#2A2A35'); rv.ball(q[0] - Math.sign(q[0] - RX) * 3.6, 4.85, z, 0.25, '#FFE9B0', 1.0); }
        W.blocks.push([q[0] - 1.5, za + 3, q[0] + 1.5, zb - 3, 'river']); });
    }
    for (let z = -420; z < 700; z += 40) { rv.ball(RV[0] + 3, -2.95, z, 0.32, '#FF6A2A', 0.3); rv.ball(RV[1] - 3, -2.95, z + 20, 0.32, '#FFD24A', 0.3); }
    [-432, 720].forEach((z) => { [RV[0] - 4, RV[1] + 4].forEach((x) => rv.box(x, 0, z, 0.5, 7.4, 0.5, '#E8E4F0')); rv.box(RX, 6.4, z, RV[1] - RV[0] + 9, 0.3, 0.4, '#E8E4F0');
      for (let q = 0; q < 16; q++) for (let r = 0; r < 2; r++) rv.box(RV[0] - 4 + (q + 0.5) * (RV[1] - RV[0] + 8) / 16, 5.5 + r * 0.45, z, (RV[1] - RV[0] + 8) / 16, 0.45, 0.3, (q + r) % 2 ? '#FFFFFF' : '#111111', (q + r) % 2 ? 0.25 : 0); });
    const dk = W.RACE_DOCK; rv.box(dk[0] + 2, 0.16, dk[1], 0.15, 2.4, 1.8, '#1A1030'); for (let q = 0; q < 4; q++) for (let r = 0; r < 3; r++) rv.box(dk[0] + 1.9, 0.9 + r * 0.45, dk[1] - 0.7 + q * 0.45, 0.06, 0.45, 0.45, (q + r) % 2 ? '#FFFFFF' : '#111', (q + r) % 2 ? 0.3 : 0); rv.box(dk[0] + 1.9, 2.4, dk[1], 0.1, 0.3, 1.8, '#FFD24A', 1.0);
    rv.box(RV[0] + 3, -3.2, dk[1], 4, 0.4, 3, '#8A6A4A');
    R.add(rv, [RV[0] - 20, RV[2] - 80, RV[1] + 20, RV[3] + 20, 700]);
    // oasis water
    const oz = new K.Mesh(); oz.noShadow = true; fan(oz, OASIS, -0.4, 1.12, '#2A8AC8', MT.WATER); R.add(oz, [OASIS.cx - 60, OASIS.cz - 60, OASIS.cx + 60, OASIS.cz + 60]);
    // ---------- highways: ribbons, lines, lamps ----------
    W.routes.forEach((r, ri) => {
      const p = r.pts, n = p.length, nrm = p.map((q, i) => { const a = p[r.loop ? (i - 1 + n) % n : Math.max(0, i - 1)], b = p[r.loop ? (i + 1) % n : Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; });
      const segs = r.loop ? n : n - 1;
      for (let i = 0; i < segs; i++) { const a = p[i], b = p[(i + 1) % n], na = nrm[i], nb = nrm[(i + 1) % n]; if (inCity(a[0], a[2]) && inCity(b[0], b[2])) continue;
        const m = chunkOf(a[0], a[2]), y1 = a[1] + 0.06 + ri * 0.004, y2 = b[1] + 0.06 + ri * 0.004;
        m.quad([a[0] + na[0] * 6, y1, a[2] + na[1] * 6], [b[0] + nb[0] * 6, y2, b[2] + nb[1] * 6], [b[0] - nb[0] * 6, y2, b[2] - nb[1] * 6], [a[0] - na[0] * 6, y1, a[2] - na[1] * 6], K.hex('#2E2C3A'), MT.ROAD);
        if (i % 3 === 0) m.quad([a[0] + na[0] * 0.12, y1 + 0.01, a[2] + na[1] * 0.12], [lerp(a[0], b[0], 0.6) + na[0] * 0.12, lerp(y1, y2, 0.6) + 0.01, lerp(a[2], b[2], 0.6) + na[1] * 0.12], [lerp(a[0], b[0], 0.6) - na[0] * 0.12, lerp(y1, y2, 0.6) + 0.01, lerp(a[2], b[2], 0.6) - na[1] * 0.12], [a[0] - na[0] * 0.12, y1 + 0.01, a[2] - na[1] * 0.12], K.hex('#FFD24A'), 0.06);
        [5.5, -5.5].forEach((o) => m.quad([a[0] + na[0] * (o + 0.08), y1 + 0.01, a[2] + na[1] * (o + 0.08)], [b[0] + nb[0] * (o + 0.08), y2 + 0.01, b[2] + nb[1] * (o + 0.08)], [b[0] + nb[0] * (o - 0.08), y2 + 0.01, b[2] + nb[1] * (o - 0.08)], [a[0] + na[0] * (o - 0.08), y1 + 0.01, a[2] + na[1] * (o - 0.08)], K.hex('#F2F2F2'), 0.04));
        if (i % 15 === 0 && !(Math.abs(a[0] - RX) < 30)) { const lx = a[0] + na[0] * 7.4, lz = a[2] + na[1] * 7.4; put(m, a[1], (t) => H2.lamp(t, lx, lz, Math.atan2(-na[0], -na[1]))); }
        if (i % 60 === 30 && ri === 0) { const sx = a[0] - na[0] * 8, sz = a[2] - na[1] * 8; put(m, a[1], (t) => { t.cyl(sx, 0, sz, 0.08, 0.08, 2.6, 6, '#CCC'); t.box(sx, 2.0, sz, 0.08, 1.0, 1.8, '#1E7A3A'); t.box(sx + 0.05, 2.15, sz, 0.02, 0.7, 1.5, '#FFFFFF', 0.2); }); }
      }
    });
    const ok = (x, z, gap) => W.isLand(x, z) && !inCity(x, z) && !(W.inDist && W.inDist(x, z, 12)) && roadDist(x, z) > (gap || 9) && Math.abs(x - RX) > 28 && ell(x, z, LAKE) > 1.3 && ell(x, z, OASIS) > 1.5 && Math.hypot(x - SANDV[0], z - SANDV[1]) > 80 && Math.hypot(x - FORT[0], z - FORT[1]) > 65 && Math.hypot(x - HILLV[0], z - HILLV[1]) > 62 && Math.hypot(x - COVE[0], z - COVE[1]) > 90 && !(x > -1110 && x < -740 && z > 595 && z < 740);
    const rp = (c, s) => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * s; return [c.cx + Math.cos(a) * c.rx * r, c.cz + Math.sin(a) * c.rz * r]; };
    // forest, mountains, grassland, desert plants, lake shore
    for (let k = 0; k < 560; k++) { const q = rp(FOR, 1.05); if (ok(q[0], q[1])) put(chunkOf(q[0], q[1]), tY(q[0], q[1]) - 0.1, (t) => H2.pine(t, q[0], q[1], 9 + rnd() * 8)); }
    for (let k = 0; k < 700; k++) { const q = rp(MTN, 1.35), h = tY(q[0], q[1]); if (h > 5 && h < 60 && ok(q[0], q[1])) put(chunkOf(q[0], q[1]), h - 0.1, (t) => H2.pine(t, q[0], q[1], 8 + rnd() * 7)); }
    // Kenney Road Block Kit trees and rocks (CC0) mixed in with the procedural ones
    const NP = window.NCProps;
    if (NP) {
      for (let k = 0; k < 150; k++) { const q = rp(FOR, 1.0), nm = pick(['tree_forest_pine', 'tree_pine', 'tree_tall', 'tree_forest_pine']); if (ok(q[0], q[1], 12)) put(chunkOf(q[0], q[1]), tY(q[0], q[1]) - 0.1, (t) => NP.into(t, nm, q[0], 0, q[1], rnd() * 6.28, 0.9 + rnd() * 0.5)); }
      for (let k = 0; k < 130; k++) { const q = rp(MTN, 1.25), h = tY(q[0], q[1]), nm = pick(['rocks_grey', 'rocks_grey_large', 'rocks_grey']); if (h > 3 && ok(q[0], q[1], 8)) { put(chunkOf(q[0], q[1]), h - 0.25, (t) => NP.into(t, nm, q[0], 0, q[1], rnd() * 6.28, 0.8 + rnd() * 0.9)); col(q[0] - 1.2, q[1] - 1.2, q[0] + 1.2, q[1] + 1.2); } }
      for (let k = 0; k < 70; k++) { const q = rp(DES, 0.95); if (!ok(q[0], q[1], 8)) continue; const nm = pick(['rocks', 'rocks_large']); put(chunkOf(q[0], q[1]), tY(q[0], q[1]) - 0.2, (t) => NP.into(t, nm, q[0], 0, q[1], rnd() * 6.28, 0.7 + rnd() * 0.8)); col(q[0] - 1.2, q[1] - 1.2, q[0] + 1.2, q[1] + 1.2); }
      for (let k = 0; k < 160; k++) { const x = -1850 + rnd() * 1900, z = -800 + rnd() * 1600, ki = Math.round((x - X0) / CS) * NZ + Math.round((z - Z0) / CS); if (CAT[ki] === 2 && ok(x, z, 11)) { const nm = pick(['tree', 'tree_forest', 'tree_tall', 'tree']); put(chunkOf(x, z), tY(x, z) - 0.1, (t) => NP.into(t, nm, x, 0, z, rnd() * 6.28, 0.8 + rnd() * 0.5)); } }
    }
    for (let k = 0; k < 160; k++) { const q = rp(MTN, 1.2), h = tY(q[0], q[1]); if (ok(q[0], q[1], 7)) put(chunkOf(q[0], q[1]), h - 0.3, (t) => t.ell(q[0], 0.5, q[1], 1 + rnd() * 2.5, 0.8 + rnd() * 1.5, 1 + rnd() * 2.2, pick(['#8A8078', '#7A7068', '#9A9088']), 0, 7)); }
    for (let k = 0; k < 520; k++) { const x = -1850 + rnd() * 1900, z = -800 + rnd() * 1600, ki = Math.round((x - X0) / CS) * NZ + Math.round((z - Z0) / CS); if (CAT[ki] === 2 && ok(x, z)) put(chunkOf(x, z), tY(x, z) - 0.1, (t) => roundTree(t, x, z, 5 + rnd() * 5)); }
    for (let k = 0; k < 170; k++) { const q = rp(DES, 0.95); if (!ok(q[0], q[1], 8)) continue; const y = tY(q[0], q[1]) - 0.05, r = rnd(); put(chunkOf(q[0], q[1]), y, (t) => r < 0.45 ? cactus(t, q[0], q[1], 1.6 + rnd() * 1.4) : r < 0.85 ? khejri(t, q[0], q[1], 4 + rnd() * 3) : camel(t, q[0], q[1], 1)); if (r >= 0.45) col(q[0] - 0.5, q[1] - 0.5, q[0] + 0.5, q[1] + 0.5); }
    for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, x = LAKE.cx + Math.cos(a) * LAKE.rx * 1.55, z = LAKE.cz + Math.sin(a) * LAKE.rz * 1.55; if (roadDist(x, z) > 8 && Math.abs(x - RX) > 22) put(chunkOf(x, z), tY(x, z) - 0.1, (t) => k % 3 ? H2.bush(t, x, z, 1.4) : roundTree(t, x, z, 6)); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, x = OASIS.cx + Math.cos(a) * OASIS.rx * 1.45, z = OASIS.cz + Math.sin(a) * OASIS.rz * 1.5; put(chunkOf(x, z), tY(x, z), (t) => H2.palm(t, x, z, 7 + rnd() * 3, 0.1 + rnd() * 0.2, rnd() * 6.28)); }
    W.zones.push([OASIS.cx - 44, OASIS.cz - 34, OASIS.cx + 44, OASIS.cz + 34, 'desert']);
    // ---------- Sand Village (desert dhani) ----------
    { const [vx, vz] = SANDV, y0 = FLAT[1][4], m = chunkOf(vx, vz), R0 = 64;
      for (let k = 0; k < 20; k++) { const a0 = k / 20 * 6.283 + 0.157, a1 = (k + 1) / 20 * 6.283 + 0.157, am = (a0 + a1) / 2; if (Math.abs(Math.sin(am) - 1) < 0.02 || (Math.sin(am) > 0.98)) continue;
        const x0 = vx + Math.cos(a0) * R0, z0 = vz + Math.sin(a0) * R0, x1 = vx + Math.cos(a1) * R0, z1 = vz + Math.sin(a1) * R0, len = Math.hypot(x1 - x0, z1 - z0);
        put(m, y0, (t) => { t.box((x0 + x1) / 2, 0, (z0 + z1) / 2, len + 0.6, 1.4, 0.7, '#C99A62', 0, [0, -Math.atan2(z1 - z0, x1 - x0), 0]); t.box((x0 + x1) / 2, 1.4, (z0 + z1) / 2, len + 0.6, 0.12, 0.8, '#B8884E', 0, [0, -Math.atan2(z1 - z0, x1 - x0), 0]); });
        for (let s = 0; s <= 1; s += 0.25) { const cx = lerp(x0, x1, s), cz = lerp(z0, z1, s); col(cx - 1.4, cz - 1.4, cx + 1.4, cz + 1.4); } }
      const spots = []; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283 + 0.2; if (Math.sin(a) > 0.8) continue; spots.push([vx + Math.cos(a) * 44, vz + Math.sin(a) * 40, 1 + rnd() * 0.15]); }
      [[-14, -12], [14, -14], [-18, 10], [18, 6]].forEach((q) => spots.push([vx + q[0], vz + q[1], 0.95]));
      spots.forEach((s, i) => { let r = 0; put(m, y0, (t) => { r = bhunga(t, s[0], s[1], s[2]); t.cyl(s[0], 0, s[1] + r + 2.2, 2.6, 2.6, 0.12, 14, '#D8B47E'); if (i % 2) charpai(t, s[0] + r + 1.6, s[1] + 2); if (i % 3 === 0) { t.ell(s[0] - r - 0.8, 0.35, s[1] + 1.4, 0.35, 0.38, 0.35, '#A8522A', 0, 8); t.ell(s[0] - r - 0.8, 0.95, s[1] + 1.4, 0.26, 0.28, 0.26, '#B8622E', 0, 8); } });
        col(s[0] - r - 0.4, s[1] - r - 0.4, s[0] + r + 0.4, s[1] + r + 0.4); rec('hut', 'desert', s[0], s[1], r * 2, r * 2, 6, [s[0], y0 + 0.42, s[1] + r + 0.02], [0.95, 1.85], y0); });
      put(m, y0, (t) => { t.cyl(vx, 0, vz, 1.6, 1.6, 0.9, 14, '#9A8A78', MT.TILE); t.cyl(vx, 0.85, vz, 1.3, 1.3, 0.06, 14, '#16407A', MT.WATER); [-1.5, 1.5].forEach((o) => t.box(vx + o, 0.9, vz, 0.15, 2.2, 0.15, '#6A4426')); t.box(vx, 3.0, vz, 3.3, 0.14, 0.14, '#6A4426'); t.cyl(vx, 2.6, vz, 0.2, 0.2, 0.35, 8, '#5A3A1E');
        for (let k = 0; k < 4; k++) { const a = k * 1.7; t.cyl(vx + Math.cos(a) * 24, 0, vz - 16 + Math.sin(a) * 6, 1.3, 1.1, 1.8, 12, '#C99A62'); t.cyl(vx + Math.cos(a) * 24, 1.8, vz - 16 + Math.sin(a) * 6, 1.5, 0.1, 1.4, 12, '#B8945A'); }
        camel(t, vx + 30, vz + 26, 1); camel(t, vx - 34, vz + 22, 1); khejri(t, vx + 8, vz + 24, 6); khejri(t, vx - 26, vz - 26, 5.5); charpai(t, vx + 5, vz + 6); charpai(t, vx - 6, vz - 5);
        t.box(vx - 8, 0, vz + 40, 2.4, 0.9, 1.4, '#8A5A30'); [-1, 1].forEach((sd) => t.cyl(vx - 8 + sd * 1.3, 0.55, vz + 40, 0.55, 0.55, 0.1, 12, '#5A3A1E', 0, [0, 0, 1.5708])); });
      col(vx - 1.8, vz - 1.8, vx + 1.8, vz + 1.8); W.zones.push([vx - 30, vz - 26, vx + 30, vz + 30, 'desert'], [vx - 52, vz - 50, vx + 52, vz + 50, 'desert']); }
    // ---------- Old Fort (sandstone) ----------
    { const [fx, fz] = FORT, y0 = FLAT[2][4], m = chunkOf(fx, fz), S = 40, sand = '#C98A4E';
      put(m, y0, (t) => {
        const wall = (x, z, w, d) => { t.box(x, 0, z, w, 9, d, sand, MT.TILE); const n = Math.floor(Math.max(w, d) / 3); for (let q = 0; q < n; q++) t.box(w > d ? x - w / 2 + (q + 0.5) * w / n : x, 9, w > d ? z : z - d / 2 + (q + 0.5) * d / n, w > d ? 1.4 : w + 0.2, 1.2, w > d ? d + 0.2 : 1.4, '#B87A40'); };
        wall(fx, fz - S, 2 * S, 2.2); wall(fx - S, fz, 2.2, 2 * S); wall(fx + S, fz, 2.2, 2 * S); wall(fx - S / 2 - 3, fz + S, S - 6, 2.2); wall(fx + S / 2 + 3, fz + S, S - 6, 2.2);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((q) => { t.cyl(fx + q[0] * S, 0, fz + q[1] * S, 5, 5.5, 11, 16, '#C0824A', MT.TILE); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; t.box(fx + q[0] * S + Math.cos(a) * 4.6, 11, fz + q[1] * S + Math.sin(a) * 4.6, 1.4, 1.2, 1.4, '#B87A40'); } t.ell(fx + q[0] * S, 12.4, fz + q[1] * S, 2.2, 1.8, 2.2, '#E8D2A8', 0, 10); });
        [-1, 1].forEach((sd) => t.box(fx + sd * 5, 0, fz + S, 3, 12, 3.4, '#B87A40', MT.TILE)); t.box(fx, 9.5, fz + S, 13, 2.5, 3.4, '#B87A40', MT.TILE); t.ell(fx, 12, fz + S, 3, 1.6, 1.8, '#E8D2A8', 0, 10);
        t.box(fx - 2.6, 0, fz + S + 1.4, 0.3, 8, 3, '#5A3A1E', 0, [0, 0.9, 0]); t.box(fx + 2.6, 0, fz + S + 1.4, 0.3, 8, 3, '#5A3A1E', 0, [0, -0.9, 0]); t.cyl(fx, 12, fz + S, 0.06, 0.06, 5, 5, '#DDD'); t.box(fx + 0.9, 15.6, fz + S, 1.8, 1.1, 0.04, '#FF8A2A');
        t.box(fx, 0, fz - 6, 24, 10, 16, '#D49A5A', MT.TILE); t.box(fx, 10, fz - 6, 25, 0.5, 17, '#B87A40'); for (let q = -2; q <= 2; q++) { t.box(fx + q * 4.5, 5, fz + 2.6, 2.2, 2.2, 1.4, '#E0B070'); t.ell(fx + q * 4.5, 7.2, fz + 2.6, 1.2, 0.8, 0.8, '#E8D2A8', 0, 8); t.box(fx + q * 4.5, 5.4, fz + 3.32, 1.4, 1.2, 0.05, '#2A1A10'); }
        door(t, fx, 0, fz + 2, 2.2, 3.2, '#8A5A30'); t.ell(fx - 8, 10.6, fz - 6, 2.4, 2, 2.4, '#E8D2A8', 0, 10); t.ell(fx + 8, 10.6, fz - 6, 2.4, 2, 2.4, '#E8D2A8', 0, 10);
        for (let k = 0; k < 6; k++) khejri(t, fx - 28 + k * 11, fz + 24, 5);
      });
      col(fx - S - 1.1, fz - S - 1.1, fx + S + 1.1, fz - S + 1.1); col(fx - S - 1.1, fz - S, fx - S + 1.1, fz + S); col(fx + S - 1.1, fz - S, fx + S + 1.1, fz + S); col(fx - S, fz + S - 1.1, fx - 6.5, fz + S + 1.1); col(fx + 6.5, fz + S - 1.1, fx + S, fz + S + 1.1); col(fx - 12, fz - 14, fx + 12, fz + 2);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((q) => col(fx + q[0] * S - 5, fz + q[1] * S - 5, fx + q[0] * S + 5, fz + q[1] * S + 5));
      W.zones.push([fx - 30, fz + 8, fx + 30, fz + 32, 'desert'], [fx - 50, fz + 46, fx + 50, fz + 56, 'desert']); }
    // ---------- Hilltop Village (kath-kuni houses) ----------
    { const [hx, hz] = HILLV, m = chunkOf(hx, hz);
      for (let row = 0; row < 2; row++) for (let c = 0; c < 7; c++) { const x = hx - 46 + c * 15 + (row ? 7 : 0), z = hz - 18 + row * 30, w = 7 + rnd() * 1.6, d = 5.8 + rnd();
        if (roadDist(x, z) < 11 || roadDist(x + 4, z + 4) < 9 || roadDist(x - 4, z - 4) < 9) continue; const y0 = tY(x, z);
        put(m, y0, (t) => kathKuni(t, x, z, w, d, pick(['#5E6670', '#5E6670', '#4A5260', '#3A6AA8', '#A8442E']))); col(x - w / 2 - 0.4, z - d / 2 - 0.4, x + w / 2 + 0.4, z + d / 2 + 0.4); rec('cabin', 'hill', x, z, w, d, 9, [x, y0 + 1.0, z + d / 2 + 0.0], [1.0, 1.9], y0); }
      const tx = hx + 40, tz = hz - 34, ty0 = tY(tx, tz);
      if (roadDist(tx, tz) > 10) { put(m, ty0, (t) => { t.box(tx, 0, tz, 7, 1.4, 7, '#7C766E', MT.TILE); t.box(tx, 1.4, tz, 4.6, 3.6, 4.6, '#A49C90', MT.TILE); for (let k = 0; k < 4; k++) t.box(tx, 5 + k * 1.1, tz, 6.4 - k * 1.4, 0.5, 6.4 - k * 1.4, '#5E6670'); t.cyl(tx, 9.4, tz, 0.4, 0.1, 1.6, 8, '#D8A84A', MT.CHROME); t.ball(tx, 11.1, tz, 0.3, '#D8A84A', MT.CHROME); door(t, tx, 1.4, tz + 2.3, 1.2, 2.2, '#8A5A30'); t.cyl(tx + 4.5, 0, tz + 2, 0.06, 0.06, 6, 5, '#DDD'); t.box(tx + 5.1, 5, tz + 2, 1.2, 0.8, 0.03, '#E53935'); }); col(tx - 3.5, tz - 3.5, tx + 3.5, tz + 3.5); }
      for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, x = hx + Math.cos(a) * 74, z = hz + Math.sin(a) * 62; if (roadDist(x, z) < 12) continue; const y = tY(x, z); put(m, y - 0.2, (t) => { t.box(x, 0, z, 22, 0.6, 7, '#6E9A4A', MT.GRASS); t.box(x, 0, z + 3.6, 22, 0.7, 0.4, '#7C766E'); for (let q = 0; q < 4; q++) roundTree(t, x - 8 + q * 5.3, z, 3.2); }); }
      W.zones.push([hx - 50, hz - 6, hx + 50, hz + 6, 'hill'], [hx - 40, hz + 20, hx + 40, hz + 26, 'hill']); }
    // ---------- Fisherman's Cove (Konkan houses, boats on the sand) ----------
    { const [cx, cz] = COVE, m = chunkOf(cx, cz), y0 = 0.6;
      for (let c = 0; c < 9; c++) { const x = cx - 62 + c * 15, z = cz - 26 + (c % 2) * 22, w = 7.5 + rnd(), d = 6.5 + rnd() * 0.6; if (roadDist(x, z) < 12 || !W.isLand(x, z + 12)) continue;
        put(m, y0, (t) => konkan(t, x, z, w, d)); col(x - w / 2 - 0.4, z - d / 2 - 0.4, x + w / 2 + 0.4, z + d / 2 + 3.2); rec('home', 'coast', x, z, w, d, 7, [x, y0 + 0.6, z + d / 2], [1.1, 2.1], y0);
        W.bldgs[W.bldgs.length - 1].door = [x, z + d / 2 + 3.6]; }
      for (let x = cx - 80; x < cx + 60; x += 13) { let zc = cz; if (!W.isLand(x, zc)) continue; while (W.isLand(x, zc) && zc < cz + 200) zc += 2; if (zc >= cz + 200) continue; const bz = zc - 9, y = tY(x, bz);
        put(chunkOf(x, bz), y, (t) => { fishBoat(t, x, bz, pick(['#2A6AC8', '#C8342A', '#2A9A5A', '#E8A020', '#F2F2F2'])); H2.palm(t, x + 6, bz - 9, 7 + rnd() * 3, 0.25, Math.PI + rnd()); }); col(x - 1, bz - 3.5, x + 1, bz + 3.5); }
      put(m, y0, (t) => { for (let k = 0; k < 3; k++) { const x = cx - 30 + k * 26, z = cz + 34; [-3, 3].forEach((o) => t.box(x + o, 0, z, 0.12, 1.8, 0.12, '#6A4426')); for (let r = 0; r < 3; r++) { t.box(x, 0.9 + r * 0.35, z, 6.2, 0.05, 0.05, '#6A4426'); for (let f = 0; f < 12; f++) t.box(x - 2.8 + f * 0.5, 0.65 + r * 0.35, z, 0.08, 0.28, 0.05, '#C9CED8', MT.CHROME); } }
        for (let k = 0; k < 4; k++) t.ell(cx - 50 + k * 30, 0.2, cz + 42, 1.6, 0.4, 1.2, '#2E5A3A', MT.CLOTH, 8);
        for (let k = 0; k < 14; k++) H2.palm(t, cx - 80 + rnd() * 140, cz - 50 + rnd() * 20, 7 + rnd() * 4, 0.2, rnd() * 6.28); });
      W.zones.push([cx - 70, cz - 6, cx + 60, cz + 2, 'coast'], [cx - 60, cz + 26, cx + 50, cz + 40, 'coast']); }
    // ---------- beaches around the island ----------
    { let n = 0; for (let i = 0; i < W.COAST.length; i += 1) { const p = W.COAST[i], q = W.COAST[(i + 1) % W.COAST.length]; if (p[0] > 100 || Math.hypot(p[0] - COVE[0], p[1] - COVE[1]) < 130) continue;
        const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; let nx = -dz / l, nz = dx / l; if (!W.isLand(p[0] + nx * 16, p[1] + nz * 16)) { nx = -nx; nz = -nz; }
        const x = p[0] + nx * 14, z = p[1] + nz * 14; if (!W.isLand(x, z) || roadDist(x, z) < 9) continue; const m = chunkOf(x, z), y = tY(x, z); n++;
        put(m, y, (t) => { if (n % 2) umbrella(t, x, z); if (n % 3 !== 1) H2.palm(t, x + nx * 9 + nz * 3, z + nz * 9 - nx * 3, 7 + rnd() * 3, 0.2, Math.atan2(-nx, -nz)); if (n % 14 === 0) lifeguard(t, x - nz * 6, z + nx * 6); });
        if (n % 3 === 0) W.zones.push([x - 13, z - 13, x + 13, z + 13, 'beach']); } }
    for (let z = -470; z < 560; z += 85) W.zones.push([124, z, 145, z + 60, 'beach']);
    // ---------- airport ----------
    { const m = chunkOf(-920, 660), y0 = 0.4;
      put(m, y0, (t) => { t.plane(-1080, 680, -780, 722, 0.02, '#2E2C3A', MT.ROAD); for (let x = -1070; x < -790; x += 22) t.box(x, 0.03, 701, 9, 0.01, 0.8, '#FFFFFF', 0.06); [-1076, -784].forEach((x) => { for (let z = 684; z < 720; z += 3.4) t.box(x, 0.03, z, 6, 0.01, 1.6, '#FFFFFF', 0.06); });
        for (let x = -1080; x <= -780; x += 12) { t.ball(x, 0.15, 679, 0.15, '#FFE14F', 1.0); t.ball(x, 0.15, 723, 0.15, '#FFE14F', 1.0); }
        t.plane(-1075, 604, -790, 678, 0.015, '#4A4A56', MT.ROAD);
        t.box(-920, 0, 632, 80, 11, 34, '#E8ECF4', MT.FACADE); t.box(-920, 0.2, 649.1, 78, 9, 0.2, '#6AA8E0', MT.GLASS); t.box(-920, 11, 632, 84, 0.8, 38, '#FFFFFF'); t.box(-920, 8, 651, 30, 1.4, 0.3, '#22A6C8', 0.8);
        t.cyl(-860, 0, 640, 2.4, 1.8, 24, 12, '#E8ECF4'); t.box(-860, 24, 640, 8, 4, 8, '#2A4A7A', MT.GLASS); t.box(-860, 28, 640, 9, 0.5, 9, '#FFFFFF'); t.cyl(-860, 28.5, 640, 0.1, 0.1, 3, 5, '#DDD'); t.ball(-860, 31.6, 640, 0.3, '#FF3B3B', 1.0);
        [-1050, -1005].forEach((x) => { t.box(x, 0, 632, 38, 13, 32, '#C9CED8', MT.FACADE); t.box(x, 13, 632, 40, 1, 34, '#9AA2B0'); t.box(x, 0.2, 648.1, 32, 10, 0.2, '#3A3A44'); });
        const plane = (x, z, c) => { t.cyl(x + 15, 2.2, z, 1.9, 1.9, 30, 14, '#F4F6FA', MT.PAINT, [0, 0, 1.5708]); t.ell(x + 15, 2.2, z, 2.4, 1.9, 1.9, '#F4F6FA', MT.PAINT, 10); t.box(x - 2, 2.4, z, 5, 0.4, 32, '#E8ECF4', MT.PAINT); t.box(x - 13, 3.2, z, 3, 6, 0.4, c, MT.PAINT); t.box(x - 13, 3.6, z, 2.6, 0.3, 10, '#E8ECF4', MT.PAINT); t.box(x + 12, 2.6, z, 1.6, 0.9, 3.9, '#2A3A5A', MT.GLASS); [-6, 6].forEach((o) => t.cyl(x - 1, 1.2, z + o, 0.9, 0.9, 3.4, 10, '#B8BCC8', MT.CHROME, [0, 0, 1.5708])); t.box(x, 0, z, 0.4, 2.2, 0.4, '#222'); };
        plane(-950, 664, '#C8342A'); plane(-880, 664, '#22A6C8');
        if (window.NCProps) [[-1050, 663], [-1008, 663]].forEach((q) => NCProps.into(t, 'jet', q[0], 0, q[1], 0, 1)); });
      col(-960, 615, -880, 649); col(-863, 637, -857, 643); [-1050, -1005].forEach((x) => col(x - 19, 616, x + 19, 648)); col(-967, 662, -935, 666); col(-897, 662, -865, 666);
      W.zones.push([-960, 652, -880, 657, 'city']); }
    if (W.buildLife) W.buildLife(R, chunkOf);
    W.mapImage();
  };
  // ---------- pre-drawn island map for the mini-map, full map and phone ----------
  W.mapImage = function () {
    const MX0 = -1900, MZ0 = -925, MW = 2350, MH = 1850, PX = 4, w = Math.round(MW / PX), h = Math.round(MH / PX);
    W.MAP = { x0: MX0, z0: MZ0, w: MW, h: MH, canvas: null };
    if (typeof document === 'undefined') return;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), img = c.createImageData(w, h), D = img.data;
    const C = { 0: [31, 92, 140], 1: [233, 211, 160], 2: [141, 184, 112], 3: [232, 194, 122], 4: [138, 114, 88], 5: [244, 244, 244], 6: [62, 110, 62], 7: [138, 106, 122], 8: [110, 138, 78] };
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const x = MX0 + px * PX, z = MZ0 + py * PX, o = (py * w + px) * 4; let rgb;
      if (!W.isLand(x, z)) { const near = landAt(x, z); rgb = near > 0.05 || (x > 150 && x < 450 && Math.abs(z) < 190) ? [58, 160, 204] : C[0]; if (W.waterSurf(x, z) > -2.9 === false) rgb = [46, 140, 200]; }
      else if (x >= 248 && x <= 422) rgb = x > 400 ? C[1] : C[7];
      else { const i = Math.round((x - X0) / CS), j = Math.round((z - Z0) / CS); if (i < 0 || j < 0 || i >= NX || j >= NZ) rgb = C[7]; else { const k = i * NZ + j; rgb = C[inCity(x, z) && x > 112 ? 1 : (W.TR_CAT ? W.TR_CAT[k] : 2)] || C[2]; const hh = H[k]; if (hh > 12) { const f = Math.min(1, hh / 120); rgb = rgb.map((v) => Math.round(v * (0.85 + f * 0.3))); } } }
      D[o] = rgb[0]; D[o + 1] = rgb[1]; D[o + 2] = rgb[2]; D[o + 3] = 255; }
    c.putImageData(img, 0, 0); c.setTransform(1 / PX, 0, 0, 1 / PX, -MX0 / PX, -MZ0 / PX);
    const DC = { downtown: '#B08A9C', casa: '#7FA86E', hills: '#8ABE78', docks: '#8A8E9A', industrial: '#8A7A6A', river: '#D8C2CC' };
    W.blocks.forEach((b) => { c.fillStyle = DC[b[4]] || '#B08A9C'; c.fillRect(b[0] - 3, b[1] - 3, b[2] - b[0] + 6, b[3] - b[1] + 6); });
    c.fillStyle = '#3A3550'; const ZA = W.ZR[0] - 6, ZB = W.ZR[W.ZR.length - 1] + 6, XA = W.XR[0] - 6;
    W.XR.concat([W.OCEAN_X]).forEach((x) => c.fillRect(x - 6, ZA, 12, ZB - ZA)); W.ZR.forEach((z) => c.fillRect(XA, z - 6, W.OCEAN_X + 6 - XA, 12));
    W.IXR.forEach((x) => c.fillRect(x - 6, -126, 12, 252)); W.IZR.forEach((z) => c.fillRect(262, z - 6, 148, 12)); c.fillRect(140, -6, 120, 12);
    (W.EXTRA_GRIDS || []).forEach((g) => { g.cols.forEach((x) => c.fillRect(x - 6, g.zA, 12, g.zB - g.zA)); g.rows.forEach((z) => c.fillRect(g.xA, z - 6, g.xB - g.xA, 12)); }); (W.EXTRA_STRIPS || []).forEach((s) => c.fillRect(s[0] - 6, Math.min(s[1], s[2]), 12, Math.abs(s[2] - s[1])));
    W.routes.forEach((r) => { c.beginPath(); r.pts.forEach((p, i) => (i ? c.lineTo(p[0], p[2]) : c.moveTo(p[0], p[2]))); if (r.loop) c.closePath(); c.strokeStyle = '#2A2636'; c.lineWidth = 16; c.lineJoin = 'round'; c.stroke(); c.strokeStyle = '#5A5470'; c.lineWidth = 9; c.stroke(); });
    c.fillStyle = '#2E8AC8'; c.fillRect(W.RIVER[0], W.RIVER[2], W.RIVER[1] - W.RIVER[0], W.RIVER[3] - W.RIVER[2]); c.beginPath(); c.ellipse(LAKE.cx, LAKE.cz, LAKE.rx, LAKE.rz, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(OASIS.cx, OASIS.cz, OASIS.rx, OASIS.rz, 0, 0, 7); c.fill();
    c.fillStyle = '#B8B0C8'; W.ZR.concat([W.RING_BRIDGE]).forEach((z) => c.fillRect(W.RIVER[0] - 2, z - 6, W.RIVER[1] - W.RIVER[0] + 4, 12));
    c.fillStyle = '#3A3A44'; c.fillRect(-1080, 680, 300, 42); c.fillStyle = '#E8ECF4'; c.fillRect(-960, 615, 80, 34);
    c.strokeStyle = '#9A5A2E'; c.lineWidth = 6; c.strokeRect(FORT[0] - 40, FORT[1] - 40, 80, 80);
    c.fillStyle = '#C98A4E'; W.bldgs.forEach((b) => { if (b.type === 'hut') { c.beginPath(); c.arc(b.cx, b.cz, 4, 0, 7); c.fill(); } }); c.fillStyle = '#5E6670'; W.bldgs.forEach((b) => { if (b.type === 'cabin') c.fillRect(b.cx - 4, b.cz - 3, 8, 6); }); c.fillStyle = '#C2502E'; W.bldgs.forEach((b) => { if (b.region === 'coast') c.fillRect(b.cx - 4, b.cz - 3, 8, 6); });
    W.MAP.canvas = cv;
  };
  W.MAP_LABELS = [['DOWNTOWN', -150, -60], ['CASA VERDE', -600, -60], ['VISTA HILLS', -600, -362], ['IRONSIDE', -600, 485], ['HARBOR DOCKS', -150, 380], ['SUNSET BEACH', 130, 520], ['PALM ISLAND', 335, -185], ['RED ROCK MOUNTAINS', -1050, -470], ['HILLTOP VILLAGE', -745, -608], ['CRYSTAL LAKE', -390, -565], ['SILVER RIVER', -330, 660], ['BOAT RACE', -320, -450], ['PINE RIDGE', -1460, -300], ['GOLDEN DUNES', -1420, 450], ['SAND VILLAGE', -1460, 228], ['OLD FORT', -1210, -32], ['OASIS', -1340, 384], ["FISHERMAN'S COVE", -1540, 560], ['AIRPORT', -930, 760]];
})();
