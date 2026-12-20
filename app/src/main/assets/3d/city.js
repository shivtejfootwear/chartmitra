// Neon City world v2: big map, detailed art-deco hotels, glass towers, shops, street furniture,
// beach, ocean, bridge, island; detailed characters with knees, elbows and real faces.
(function () {
  const K = window.KM3D, MT = K.MAT;
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const W = window.NC = {};
  W.WATER_Y = -1.1;
  W.XR = [-780, -660, -540, -420, -360, -300, -240, -180, -120, -60, 0, 60]; W.ZR = [-420, -300, -240, -180, -120, -60, 0, 60, 120, 180, 300, 420, 540];
  W.LAND = [[-1230, -930, 150, 930], [250, -160, 420, 160], [140, -7, 260, 7]]; W.AIRPORT = [-1225, -700, -975, 700];
  W.district = (x, z) => x > 60 ? 'downtown' : x > -380 ? (z < -300 ? 'hills' : z > 180 ? 'docks' : 'downtown') : (z < -240 ? 'hills' : z > 180 ? 'industrial' : 'casa');
  W.OCEAN_X = 105; W.IXR = [300, 370]; W.IZR = [-120, -60, 0, 60, 120];
  W.groundY = function (x, z) { const B = (W._bg && W._bg.get(Math.floor(x / CELL) * 100000 + Math.floor(z / CELL))) || []; for (let i = 0; i < B.length; i++) { const b = B[i]; if (x > b[0] - 3 && x < b[2] + 3 && z > b[1] - 3 && z < b[3] + 3) return 0.16; } return 0; };
  W.isLand = function (x, z) {
    if (x >= -1230 && x <= 150 && z >= -930 && z <= 930) return true;
    if (x >= 250 && x <= 420 && z >= -160 && z <= 160) return true;
    if (x > 140 && x < 260 && Math.abs(z) < 7) return true;
    return false;
  };
  W.colliders = []; W.blocks = []; W.bldgs = [];
  const CELL = 32; W._cg = null; W._bg = null;
  const cellKeys = (x0, z0, x1, z1) => { const out = []; for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) out.push(i * 100000 + j); return out; };
  W.index = function () { W._cg = new Map(); W.colliders.forEach((c) => cellKeys(c[0], c[1], c[2], c[3]).forEach((k) => { if (!W._cg.has(k)) W._cg.set(k, []); W._cg.get(k).push(c); })); W._bg = new Map(); W.blocks.forEach((b) => cellKeys(b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3).forEach((k) => { if (!W._bg.has(k)) W._bg.set(k, []); W._bg.get(k).push(b); })); };
  W.blocked = function (x, z, r) { const list = W._cg ? W._cg.get(Math.floor(x / CELL) * 100000 + Math.floor(z / CELL)) || [] : W.colliders; for (const c of list) if (x > c[0] - r && x < c[2] + r && z > c[1] - r && z < c[3] + r) return true;
    if (W._cg && r > 0 && (Math.floor((x - r) / CELL) !== Math.floor((x + r) / CELL) || Math.floor((z - r) / CELL) !== Math.floor((z + r) / CELL))) { const near = new Set(); cellKeys(x - r, z - r, x + r, z + r).forEach((k) => (W._cg.get(k) || []).forEach((c) => near.add(c))); for (const c of near) if (x > c[0] - r && x < c[2] + r && z > c[1] - r && z < c[3] + r) return true; } return false; };
  W.rayWall = function (ox, oz, dx, dz, max, skip) {
    let best = max;
    const bx0 = Math.min(ox, ox + dx * max), bx1 = Math.max(ox, ox + dx * max), bz0 = Math.min(oz, oz + dz * max), bz1 = Math.max(oz, oz + dz * max);
    // only the grid cells under the ray (thousands of colliders now: a full scan per shot / per cop made firing lag)
    let list = W.colliders; if (W._cg) { const seen = new Set(); list = []; cellKeys(bx0, bz0, bx1, bz1).forEach((k) => { const cl = W._cg.get(k); if (cl) for (const c of cl) if (!seen.has(c)) { seen.add(c); list.push(c); } }); }
    for (let n = 0; n < list.length; n++) { const c = list[n];
      if (c === skip || c[2] < bx0 || c[0] > bx1 || c[3] < bz0 || c[1] > bz1) continue;
      let t0 = 0, t1 = best;
      if (Math.abs(dx) < 1e-6) { if (ox < c[0] || ox > c[2]) continue; } else { let a = (c[0] - ox) / dx, b = (c[2] - ox) / dx; if (a > b) { const t = a; a = b; b = t; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
      if (Math.abs(dz) < 1e-6) { if (oz < c[1] || oz > c[3]) continue; } else { let a = (c[1] - oz) / dz, b = (c[3] - oz) / dz; if (a > b) { const t = a; a = b; b = t; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
      if (t0 <= t1 && t0 < best && t0 > 0.3) best = t0;
    }
    return best;
  };

  const PASTEL = ['#F7B8C8', '#9FE6DE', '#FFF0D8', '#CDB8FF', '#FFD1A3', '#FFFFFF', '#B8E1FF', '#FFC0E0', '#E8F7C8'];
  const NEON = ['#FF4FD8', '#4FF2FF', '#FF7A3A', '#B88CFF', '#7CFF9A', '#FFE14F'];

  function rooftop(m, cx, cz, w, d, h) {
    if (rnd() < 0.6) { m.cyl(cx - w * 0.25, h, cz - d * 0.2, 1.1, 1.1, 2.2, 10, '#8A8FA8'); m.cyl(cx - w * 0.25, h + 2.2, cz - d * 0.2, 1.15, 0.2, 0.7, 10, '#6A6F88'); }
    for (let i = 0; i < 2 + Math.floor(rnd() * 3); i++) m.box(cx + (rnd() - 0.5) * w * 0.6, h, cz + (rnd() - 0.5) * d * 0.6, 1.4, 0.9, 1.0, '#B9BCC9');
    if (rnd() < 0.5) { m.cyl(cx + w * 0.3, h, cz + d * 0.3, 0.05, 0.03, 6, 4, '#555'); m.ball(cx + w * 0.3, h + 6, cz + d * 0.3, 0.12, '#FF3B3B', 1.0); }
  }
  function neonSign(m, x, y, z, w, neon) { m.box(x, y, z, w + 0.4, 2.2, 0.3, '#1A1030'); m.box(x, y + 0.3, z, w, 0.22, 0.36, neon, 1.0); m.box(x, y + 0.9, z, w * 0.8, 0.22, 0.36, neon, 1.0); m.box(x, y + 1.5, z, w * 0.6, 0.22, 0.36, pick(NEON), 1.0); }

  // every building can be entered from its front door and its roof reached by the stairs
  function record(m, type, cx, cz, w, d, h, tops) {
    const col = [cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2], ax = cx - w / 2 + 1.7, az = cz + d / 2 - 1.7;
    m.box(ax, h, az, 2.4, 2.7, 2.4, '#E8E4F0', MT.FACADE); m.box(ax, h, az + 1.21, 1.1, 2.1, 0.06, '#3A2A4A'); m.box(ax, h + 2.2, az + 1.24, 0.5, 0.18, 0.04, '#7CFF9A', 1.0);
    m.box(cx, h, cz + d / 2 - 0.25, w - 0.2, 0.9, 0.2, '#F2F0F6'); m.box(cx, h, cz - d / 2 + 0.25, w - 0.2, 0.9, 0.2, '#F2F0F6'); m.box(cx - w / 2 + 0.25, h, cz, 0.2, 0.9, d - 0.2, '#F2F0F6'); m.box(cx + w / 2 - 0.25, h, cz, 0.2, 0.9, d - 0.2, '#F2F0F6');
    W.bldgs.push({ type, cx, cz, w, d, h, col, door: [cx, cz + d / 2 + 0.9], stairs: [ax, az + 2.0], tops: [[ax - 1.2, az - 1.2, ax + 1.2, az + 1.2, h + 2.7]].concat(tops || []) });
  }
  function hotel(m, cx, cz, w, d, h) {
    const col = pick(PASTEL), neon = pick(NEON), trim = '#FFFFFF';
    m.box(cx, 0, cz, w, h, d, col, MT.FACADE);
    const tx = cx + w / 2 - 2.2, tz = cz + d / 2 - 2.2;
    m.cyl(tx, 0, tz, 3.0, 3.0, h + 3, 16, col, MT.FACADE);
    m.cyl(tx, h + 3, tz, 3.2, 3.2, 0.4, 16, trim); m.cyl(tx, h + 3.4, tz, 0.4, 0.15, 5, 8, trim); m.ball(tx, h + 8.5, tz, 0.35, neon, 1.0);
    for (let y = 4; y < h; y += 3.2) m.cyl(tx, y, tz, 3.05, 3.05, 0.18, 16, neon, 0.9);
    m.box(cx, h, cz, w * 0.7, 2.2, d * 0.7, col, MT.FACADE); m.box(cx, h + 2.2, cz, w * 0.45, 1.6, d * 0.45, col);
    for (let y = 6.4; y < h - 1; y += 3.2) { m.box(cx - w * 0.15, y, cz + d / 2 + 0.55, w * 0.5, 0.14, 1.1, trim); m.box(cx - w * 0.15, y + 0.14, cz + d / 2 + 1.05, w * 0.5, 0.7, 0.06, '#E6F6FF', 0.02); }
    m.box(cx - w / 2 + 0.6, 3, cz + d / 2 + 0.25, 0.5, h - 2, 0.5, trim); m.box(cx - w / 2 + 0.6, 3.4, cz + d / 2 + 0.52, 0.14, h - 3, 0.06, neon, 1.0);
    [[0, d / 2 + 0.07, w, 0.14], [0, -d / 2 - 0.07, w, 0.14], [w / 2 + 0.07, 0, 0.14, d], [-w / 2 - 0.07, 0, 0.14, d]].forEach((b) => { m.box(cx + b[0], 3.0, cz + b[1], b[2], 0.25, b[3], neon, 1.0); m.box(cx + b[0], h - 0.35, cz + b[1], b[2], 0.3, b[3], trim); });
    m.box(cx, 2.6, cz + d / 2 + 1.0, w * 0.45, 0.14, 2.0, pick(['#FFFFFF', '#FF8FB0', '#7FE3D8', '#FFE08A']));
    m.box(cx, 0, cz + d / 2 + 0.05, 3, 2.4, 0.1, '#20182E', 0.02);
    m.box(cx - w * 0.3, 0.3, cz + d / 2 + 0.04, w * 0.3, 2.3, 0.06, '#3A4A6A', MT.GLASS); m.box(cx + w * 0.28, 0.3, cz + d / 2 + 0.04, w * 0.26, 2.3, 0.06, '#3A4A6A', MT.GLASS);
    [-1.9, 1.9].forEach((o) => m.cyl(cx + o, 0, cz + d / 2 + 1.8, 0.14, 0.14, 2.6, 10, trim)); m.box(cx, 2.6, cz + d / 2 + 1.1, 4.6, 0.25, 2.2, trim); m.box(cx, 2.85, cz + d / 2 + 2.2, 4.2, 0.35, 0.08, neon, 1.0);
    for (let f = 0; f < 3; f++) { const fx = cx - w * 0.36 + f * w * 0.12; m.box(fx, 3.2, cz + d / 2 + 0.2, 0.35, h - 4.2, 0.4, f === 1 ? neon : trim, f === 1 ? 0.8 : 0); }
    for (let y = 4.6; y < h - 1; y += 3.2) m.box(cx + w * 0.22, y, cz + d / 2 + 0.12, w * 0.4, 0.12, 0.25, trim);
    m.cyl(cx - w * 0.25, h, cz - d * 0.3, 1.4, 1.4, 2.4, 10, '#8A8A92'); m.cyl(cx - w * 0.25, h + 2.4, cz - d * 0.3, 1.5, 0.2, 0.8, 10, '#6A6A72');
    [[-w / 2 + 1.2, d / 2 + 1.6], [w / 2 - 1.2, d / 2 + 1.6]].forEach((q) => { m.box(cx + q[0], 0.16, cz + q[1], 1.2, 0.6, 1.2, '#E8E4F0'); bush(m, cx + q[0], cz + q[1], 0.8); });
    neonSign(m, cx, h + 3.9, cz + d * 0.1, Math.min(8, w * 0.6), neon);
    rooftop(m, cx, cz - d * 0.15, w, d * 0.6, h + 2.2);
    W.colliders.push([cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2]); record(m, 'hotel', cx, cz, w, d, h, [[cx - w * 0.35, cz - d * 0.35, cx + w * 0.35, cz + d * 0.35, h + 2.2], [cx - w * 0.225, cz - d * 0.225, cx + w * 0.225, cz + d * 0.225, h + 3.8]]); W.bldgs[W.bldgs.length - 1].col = W.colliders[W.colliders.length - 1];
  }
  // Kenney City Kit (Commercial) building scaled to the lot, with a collision box
  function kenney(m, cx, cz, w, d, tall) {
    const list = tall ? ['k_skyscraper_a', 'k_skyscraper_b', 'k_skyscraper_c', 'k_skyscraper_d', 'k_skyscraper_e', 'k_l', 'k_m', 'k_n'] : ['k_a', 'k_b', 'k_c', 'k_d', 'k_e', 'k_f', 'k_g', 'k_h', 'k_i', 'k_j', 'k_k'];
    const nm = pick(list), sz = NCProps.size(nm); if (!sz) return false; const s = Math.min(w / sz[0], d / sz[2]) * 0.94; if (sz[1] * s < 6) return false;
    NCProps.into(m, nm, cx, 0.16, cz, rnd() < 0.5 ? 0 : Math.PI, s); W.colliders.push([cx - sz[0] * s / 2, cz - sz[2] * s / 2, cx + sz[0] * s / 2, cz + sz[2] * s / 2]); return true;
  }
  function tower(m, cx, cz, w, d, h) {
    const tint = pick(['#7FA8FF', '#9FE0FF', '#C9A8FF', '#7FFFD8']);
    m.box(cx, 0, cz, w, 4, d, '#E8E4F0', MT.FACADE); m.box(cx, 4, cz, w - 0.4, h - 4, d - 0.4, tint, MT.GLASS);
    for (let x = -w / 2 + 0.2; x <= w / 2 - 0.1; x += 2.2) { m.box(cx + x, 4, cz + d / 2 - 0.15, 0.16, h - 4, 0.16, '#DDE2F0'); m.box(cx + x, 4, cz - d / 2 + 0.15, 0.16, h - 4, 0.16, '#DDE2F0'); }
    for (let z = -d / 2 + 0.2; z <= d / 2 - 0.1; z += 2.2) { m.box(cx + w / 2 - 0.15, 4, cz + z, 0.16, h - 4, 0.16, '#DDE2F0'); m.box(cx - w / 2 + 0.15, 4, cz + z, 0.16, h - 4, 0.16, '#DDE2F0'); }
    for (let y = 8; y < h; y += 4) m.box(cx, y, cz, w + 0.05, 0.12, d + 0.05, '#DDE2F0');
    const neon = pick(NEON); m.box(cx, h, cz, w + 0.2, 0.3, d + 0.2, neon, 1.0); m.box(cx, h + 0.3, cz, w * 0.6, 3, d * 0.6, '#C9CCD8'); m.cyl(cx, h + 3.3, cz, 0.12, 0.05, 9, 5, '#AAA'); m.ball(cx, h + 12.4, cz, 0.2, '#FF3B3B', 1.0);
    m.box(cx, 0, cz + d / 2 + 0.05, 3.2, 2.6, 0.1, '#1A1636', MT.GLASS); m.box(cx, 2.7, cz + d / 2 + 0.5, 4.2, 0.15, 1.0, '#DDE2F0');
    W.colliders.push([cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2]); record(m, 'office', cx, cz, w, d, h + 0.3, [[cx - w * 0.3, cz - d * 0.3, cx + w * 0.3, cz + d * 0.3, h + 3.3]]); W.bldgs[W.bldgs.length - 1].col = W.colliders[W.colliders.length - 1];
  }
  function shops(m, cx, cz, w, d) {
    const h = 6.5 + rnd() * 3, col = pick(PASTEL); m.box(cx, 0, cz, w, h, d, col, MT.FACADE); m.box(cx, h, cz, w + 0.3, 0.5, d + 0.3, '#FFFFFF');
    const n = Math.max(1, Math.floor(w / 6));
    for (let i = 0; i < n; i++) { const x = cx - w / 2 + (i + 0.5) * (w / n), neon = pick(NEON);
      m.box(x, 0, cz + d / 2 + 0.02, w / n - 1.4, 2.6, 0.06, '#1A1636', MT.GLASS); m.box(x, 2.8, cz + d / 2 + 0.9, w / n - 0.8, 0.12, 1.8, pick(['#FF5C8A', '#FFFFFF', '#4FC3F7', '#FFD24A', '#7CFF9A']), 0, [0.25, 0, 0]);
      m.box(x, 3.6, cz + d / 2 + 0.12, w / n - 2, 0.6, 0.12, neon, 1.0); }
    rooftop(m, cx, cz, w, d, h + 0.5);
    W.colliders.push([cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2]); record(m, 'shop', cx, cz, w, d, h + 0.5); W.bldgs[W.bldgs.length - 1].col = W.colliders[W.colliders.length - 1];
  }
  function palm(m, x, z, h, lean, dir) {
    let px = x, py = 0, pz = z; const segs = 8, sh = h / segs, cd = Math.cos(dir), sd = Math.sin(dir);
    for (let i = 0; i < segs; i++) { const t = i / segs, r0 = 0.27 - t * 0.11, a = lean * (0.3 + t); m.cyl(px, py, pz, r0 + 0.03, r0, sh + 0.04, 8, '#7E6248', MT.BARK, [0, dir, -a]); px += Math.sin(a) * sh * cd; pz -= Math.sin(a) * sh * sd; py += Math.cos(a) * sh; }
    for (let k = 0; k < 5; k++) m.ball(px + Math.cos(k * 1.3) * 0.2, py - 0.18, pz + Math.sin(k * 1.3) * 0.2, 0.12, '#6A5A2A');
    const nF = 13;
    for (let k = 0; k < nF; k++) {
      const a = k / nF * Math.PI * 2 + rnd() * 0.25, up = k % 3 === 0 ? 0.5 : -0.05 - rnd() * 0.25, L = 2.4 + rnd() * 0.9, ca = Math.cos(a), sa = Math.sin(a);
      const pts = []; for (let t = 0; t <= 8; t++) { const s = t / 8, d = s * L; pts.push([px + ca * d, py + up * d - s * s * L * 0.55, pz + sa * d]); }
      const side = [-sa, 0, ca];
      for (let t = 0; t < 8; t++) {
        const p0 = pts[t], p1 = pts[t + 1], s = t / 8, wl = (0.55 - s * 0.35) * (t === 0 ? 0.5 : 1), col = t % 2 ? [0.2, 0.52, 0.27] : [0.17, 0.46, 0.24];
        m.box((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 - 0.02, (p0[2] + p1[2]) / 2, 0.04, 0.04, L / 8, '#5A6A2A', 0, [Math.atan2(-(p1[1] - p0[1]), L / 8), Math.PI / 2 - a, 0]);
        for (let q = 0; q < 3; q++) { const f = q / 3, b = [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f, p0[2] + (p1[2] - p0[2]) * f];
          [-1, 1].forEach((sd2) => { const tip = [b[0] + side[0] * sd2 * wl + ca * 0.18, b[1] - 0.22 - s * 0.1, b[2] + side[2] * sd2 * wl + sa * 0.18], b2 = [b[0] + ca * 0.12, b[1], b[2] + sa * 0.12];
            m.tri(b, b2, tip, K.norm([side[0] * sd2 * 0.3, 1, side[2] * sd2 * 0.3]), col, MT.LEAF); m.tri(b, tip, b2, K.norm([-side[0] * sd2 * 0.3, -1, -side[2] * sd2 * 0.3]), col, MT.LEAF); }); }
      }
    }
    W.colliders.push([x - 0.35, z - 0.35, x + 0.35, z + 0.35]);
  }
  // leafy street tree in a stone planter (sidewalks); trunk has a collider
  function streetTree(m, x, z, s) { m.box(x, 0.16, z, 1.3, 0.34, 1.3, '#8C867A', MT.TILE); m.box(x, 0.5, z, 1.1, 0.03, 1.1, '#4A3424'); m.cyl(x, 0.5, z, 0.13 * s, 0.09 * s, 2.5 * s, 6, '#5A4030');
    const c = rnd() < 0.5 ? '#3F8F48' : '#4E9A3E', c2 = rnd() < 0.5 ? '#5DAA4A' : '#357A3C'; m.ell(x, 3.1 * s, z, 1.55 * s, 1.15 * s, 1.55 * s, c, MT.LEAF, 5); m.ell(x + 0.55 * s, 3.6 * s, z - 0.35 * s, 1.0 * s, 0.85 * s, 1.0 * s, c2, MT.LEAF, 4); m.ell(x - 0.5 * s, 3.45 * s, z + 0.4 * s, 0.9 * s, 0.75 * s, 0.9 * s, c2, MT.LEAF, 4);
    W.colliders.push([x - 0.35, z - 0.35, x + 0.35, z + 0.35]); }
  function bush(m, x, z, s) { for (let k = 0; k < 5; k++) m.ell(x + (rnd() - 0.5) * s, 0.25 * s + rnd() * 0.3 * s, z + (rnd() - 0.5) * s, 0.55 * s, 0.45 * s, 0.55 * s, rnd() < 0.5 ? '#3E8A45' : '#357A3C', MT.LEAF, 5); }
  function lamp(m, x, z, ry) { m.cyl(x, 0.18, z, 0.1, 0.07, 5.6, 8, '#2A2A35'); const dx = Math.sin(ry), dz = Math.cos(ry); m.box(x + dx * 0.8, 5.7, z + dz * 0.8, 0.12, 0.1, 1.8, '#2A2A35', 0, [0, ry, 0]); m.box(x + dx * 1.6, 5.55, z + dz * 1.6, 0.36, 0.14, 0.6, '#FFE7B0', 1.0, [0, ry, 0]); }
  function trafficLight(m, x, z, ry) { m.cyl(x, 0.18, z, 0.09, 0.09, 4.4, 8, '#22222C'); m.box(x, 3.4, z, 0.4, 1.1, 0.35, '#1A1A22', 0, [0, ry, 0]); const ox = Math.sin(ry) * 0.19, oz = Math.cos(ry) * 0.19; m.ball(x + ox, 4.2, z + oz, 0.11, '#4A1414'); m.ball(x + ox, 3.92, z + oz, 0.11, '#4A3A10'); m.ball(x + ox, 3.65, z + oz, 0.11, '#103A1A'); W.signals.push([x, z, ry]); }
  function bench(m, x, z, ry) { m.box(x, 0.4, z, 1.8, 0.08, 0.5, '#B07A4A', 0, [0, ry, 0]); m.box(x, 0.18, z, 0.1, 0.22, 0.45, '#333', 0, [0, ry, 0]); m.box(x + Math.sin(ry) * -0.22, 0.5, z + Math.cos(ry) * -0.22, 1.8, 0.4, 0.06, '#B07A4A', 0, [0, ry, 0]); }

  // ---------- outer districts: houses, villas, docks, industry, forest, airport ----------
  function gable(m, cx, H, cz, w, d, col, a, mat, over, gcol) { over = over == null ? 0.6 : over; const run = d / 2 + over, L = run / Math.cos(a), rise = run * Math.tan(a), py = H - over * Math.tan(a) + rise / 2;
    m.box(cx, py, cz + run / 2, w + over * 2, 0.22, L, col, mat || 0, [a, 0, 0]); m.box(cx, py, cz - run / 2, w + over * 2, 0.22, L, col, mat || 0, [-a, 0, 0]);
    const r2 = (d / 2) * Math.tan(a), gc = K.hex(gcol || '#EDE6DA'); [-1, 1].forEach((sd) => { const x = cx + sd * w / 2; m.tri([x, H, cz - d / 2], [x, H, cz + d / 2], [x, H + r2, cz], [sd, 0, 0], gc, 0); });
    m.box(cx, H + r2 - 0.05, cz, w + over * 2 + 0.1, 0.2, 0.3, col, mat || 0); return r2; }
  function house(m, cx, cz, w, d) {
    const col = pick(['#F4E2C8', '#E8D2E6', '#D2E8E2', '#F6D8C0', '#DCE4F4', '#FFFFFF', '#F2D6A8']), roof = pick(['#B0563A', '#8A4A3A', '#5A6A7A', '#C9763A', '#A8442E']), fl = rnd() < 0.35 ? 2 : 1, h = fl * 3.2, tr = '#FFFFFF';
    m.box(cx, 0, cz, w + 0.4, 0.4, d + 0.4, '#C9C2B8', MT.TILE); m.box(cx, 0.4, cz, w, h, d, col);
    for (let f = 0; f < fl; f++) { const wy = 1.35 + f * 3.2;
      [-1, 1].forEach((sd) => { const wx = cx + sd * w * 0.3; if (f === 0 && Math.abs(wx - cx) < 1.4) return; m.box(wx, wy, cz + d / 2 + 0.02, 1.3, 1.25, 0.05, '#2A3A5A', MT.GLASS); m.box(wx, wy - 0.12, cz + d / 2 + 0.06, 1.55, 0.12, 0.2, tr); m.box(wx, wy + 1.25, cz + d / 2 + 0.05, 1.55, 0.1, 0.12, tr); m.box(wx, wy, cz + d / 2 + 0.06, 0.06, 1.25, 0.05, tr); m.box(wx - 0.8, wy, cz + d / 2 + 0.05, 0.2, 1.25, 0.08, roof); m.box(wx + 0.8, wy, cz + d / 2 + 0.05, 0.2, 1.25, 0.08, roof); });
      [-1, 1].forEach((sd) => { m.box(cx + sd * (w / 2 + 0.02), wy, cz, 0.05, 1.1, 1.2, '#2A3A5A', MT.GLASS); m.box(cx + sd * (w / 2 + 0.05), wy - 0.12, cz, 0.18, 0.1, 1.4, tr); }); }
    m.box(cx, 0.4, cz + d / 2 + 0.03, 1.2, 2.2, 0.06, '#1A120C', 0.06); m.box(cx - 0.68, 0.4, cz + d / 2 + 0.06, 0.16, 2.35, 0.1, tr); m.box(cx + 0.68, 0.4, cz + d / 2 + 0.06, 0.16, 2.35, 0.1, tr); m.box(cx, 2.65, cz + d / 2 + 0.06, 1.52, 0.16, 0.1, tr);
    m.box(cx, 2.95, cz + d / 2 + 0.6, 2.4, 0.12, 1.2, roof); m.box(cx + 0.95, 2.3, cz + d / 2 + 0.09, 0.16, 0.26, 0.1, '#FFE9B0', 1.0); m.box(cx, 0, cz + d / 2 + 0.75, 1.9, 0.25, 1.0, '#C9C2B8');
    m.box(cx + w / 2 + 0.22, 2.0, cz - d / 4, 0.4, 0.6, 0.95, '#ECECEC'); m.cyl(cx - w / 2 + 1, 0.4 + h, cz - d / 2 + 1, 0.55, 0.55, 1.1, 10, '#2A2A30');
    gable(m, cx, 0.4 + h, cz, w, d, roof, 0.5, MT.TILE, 0.55, col);
    m.box(cx, 0.01, cz + d / 2 + 2.9, 1.4, 0.03, 3.6, '#C9C2B8'); m.box(cx + w / 2 - 1.4, 0, cz + d / 2 + 2.2, 2.4, 0.08, 4, '#9A9AA2');
    m.box(cx - w / 2 - 0.4, 0, cz + d / 2 + 4.4, w * 0.5 - 0.5, 0.9, 0.18, '#F2F2F2'); m.box(cx + w / 2 + 0.4 - (w * 0.5 - 0.5), 0, cz + d / 2 + 4.4, 0.3, 0.9, 0.18, '#F2F2F2');
    bush(m, cx - w / 2 + 0.8, cz + d / 2 + 1.2, 0.9); if (rnd() < 0.5) palm(m, cx + w / 2 + 1.5, cz + d / 2 + 2, 6 + rnd() * 2, 0.15, rnd() * 6);
    W.colliders.push([cx - w / 2 - 0.2, cz - d / 2 - 0.2, cx + w / 2 + 0.2, cz + d / 2 + 0.2]);
    W.bldgs.push({ type: 'home', region: 'city', cx, cz, w, d, h: h + 3, door: [cx, cz + d / 2 + 1.1], doorP: [cx, 0.4, cz + d / 2 + 0.1], doorS: [1.2, 2.2], stairs: null, tops: [] });
  }
  function villa(m, cx, cz, w, d) {
    const col = pick(['#FFFFFF', '#F7EBDD', '#F2F6FA', '#FFF4E8']);
    m.box(cx - w * 0.15, 0, cz - d * 0.1, w * 0.7, 7, d * 0.55, col, MT.FACADE); m.box(cx + w * 0.22, 0, cz - d * 0.05, w * 0.45, 3.6, d * 0.4, col, MT.FACADE);
    m.box(cx - w * 0.15, 7, cz - d * 0.1, w * 0.74, 0.3, d * 0.6, '#DDDDDD'); m.box(cx - w * 0.15, 3.4, cz - d * 0.1 + d * 0.28, w * 0.6, 0.15, 1.6, '#FFFFFF'); m.box(cx - w * 0.15, 3.55, cz - d * 0.1 + d * 0.28 + 0.75, w * 0.6, 0.8, 0.05, '#BFE8FF', MT.GLASS);
    m.box(cx + w * 0.28, -0.2, cz + d * 0.3, w * 0.34, 0.25, d * 0.22, '#3AB8E8', MT.WATER); m.box(cx + w * 0.28, 0, cz + d * 0.3, w * 0.38, 0.1, d * 0.26, '#F2EEE6');
    const fz = cz + d * 0.175; m.box(cx, 0, fz + 0.03, 1.6, 2.6, 0.06, '#1A120C', 0.06); m.box(cx, 2.6, fz + 0.06, 2.0, 0.2, 0.12, '#C9A050'); m.box(cx - 0.9, 0, fz + 0.06, 0.2, 2.6, 0.12, '#C9A050'); m.box(cx + 0.9, 0, fz + 0.06, 0.2, 2.6, 0.12, '#C9A050'); m.box(cx, 0.01, fz + 0.4 + d * 0.16, 2, 0.03, d * 0.32, '#E8E4DC');
    W.bldgs.push({ type: 'home', region: 'city', cx, cz, w, d, h: 8, door: [cx, fz + 1.1], doorP: [cx, 0, fz + 0.1], doorS: [1.6, 2.6], stairs: null, tops: [] });
    m.box(cx, 0, cz - d / 2 + 0.3, w, 1.6, 0.3, '#F2EEE6'); m.box(cx - w / 2 + 0.3, 0, cz, 0.3, 1.6, d, '#F2EEE6'); m.box(cx + w / 2 - 0.3, 0, cz, 0.3, 1.6, d, '#F2EEE6');
    m.box(cx - w * 0.3, 0, cz + d / 2 - 0.3, w * 0.4, 1.6, 0.3, '#F2EEE6'); m.box(cx + w * 0.35, 0, cz + d / 2 - 0.3, w * 0.3, 1.6, 0.3, '#F2EEE6');
    for (let k = 0; k < 4; k++) palm(m, cx - w / 2 + 2 + rnd() * (w * 0.35), cz + d * 0.22 + rnd() * d * 0.22, 7 + rnd() * 3, 0.2, rnd() * 6);
    W.colliders.push([cx - w * 0.5, cz - d * 0.38, cx + w * 0.45, cz + d * 0.18]);
  }
  function warehouse(m, cx, cz, w, d) {
    const col = pick(['#8A9AAA', '#AA8A6A', '#7A8A7A', '#B0A090', '#6A7A9A']), h = 8 + rnd() * 4;
    m.box(cx, 0, cz, w, h, d, col, MT.FACADE); m.box(cx, h, cz, w + 0.4, 0.5, d + 0.4, '#5A5A62');
    for (let k = 0; k < 3; k++) m.box(cx - w / 3 + k * w / 3, 0, cz + d / 2 + 0.05, w / 4.5, 5, 0.1, '#4A4A52'); m.box(cx, h - 2, cz + d / 2 + 0.06, w * 0.5, 1.2, 0.05, '#FFE14F', 0.2);
    W.colliders.push([cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2]);
  }
  function containers(m, x0, z0, x1, z1) {
    const C = ['#C8342A', '#2A6AC8', '#2A9A5A', '#E8A020', '#7A3AA8', '#E8E8E8', '#3AB8B8'];
    for (let x = x0 + 4; x < x1 - 7; x += 7) for (let z = z0 + 4; z < z1 - 3; z += 3.1) { const n = 1 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) { m.box(x, k * 2.6, z, 6.1, 2.55, 2.45, pick(C), MT.FACADE); } }
    W.colliders.push([x0 + 0.5, z0 + 2.5, x1 - 3.5, z1 - 1.5]);
  }
  function crane(m, x, z) { [[-4, -4], [4, -4], [-4, 4], [4, 4]].forEach((q) => m.box(x + q[0], 0, z + q[1], 0.8, 30, 0.8, '#E8A020')); m.box(x, 30, z, 10, 2, 10, '#E8A020'); m.box(x, 31, z + 14, 2, 1.6, 44, '#E8A020'); m.box(x, 27.5, z - 2, 4, 3, 4, '#3A3A42'); m.box(x, 20, z + 30, 0.1, 11, 0.1, '#222'); m.box(x, 18.5, z + 30, 3, 1.4, 2, '#555'); W.colliders.push([x - 4.5, z - 4.5, x + 4.5, z + 4.5]); }
  function factory(m, cx, cz, w, d) {
    const h = 10 + rnd() * 6; m.box(cx, 0, cz, w, h, d, pick(['#9A8A7A', '#7A7A82', '#A08A70']), MT.FACADE);
    for (let k = 0; k < 4; k++) m.box(cx - w / 2 + (k + 0.5) * w / 4, h, cz, w / 4 - 0.3, 2.2, d * 0.9, '#6A6A72', 0, [0.0, 0, 0]);
    const sx = cx + w / 2 - 3; m.cyl(sx, h, cz - d / 3, 1.3, 1.0, 16, 12, '#8A5A4A'); m.cyl(sx, h + 15.5, cz - d / 3, 1.05, 1.05, 0.6, 12, '#E8E8E8');
    m.cyl(cx - w / 3, 0, cz + d / 2 + 4, 3, 3, 7, 14, '#C9CED8', MT.CHROME); m.cyl(cx - w / 3 + 7, 0, cz + d / 2 + 4, 3, 3, 7, 14, '#C9CED8', MT.CHROME);
    W.colliders.push([cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2]);
  }
  function pine(m, x, z, h) { m.cyl(x, 0, z, 0.3, 0.2, h * 0.4, 6, '#5A4030', MT.BARK); for (let k = 0; k < 3; k++) m.cyl(x, h * (0.3 + k * 0.2), z, 2.6 - k * 0.7, 0.1, h * 0.35, 8, k % 2 ? '#2E6A3A' : '#2A5E34', MT.LEAF); W.colliders.push([x - 0.4, z - 0.4, x + 0.4, z + 0.4]); }
  function outerBlock(m, x0, z0, x1, z1, dist) {
    m.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0 + 6, 0.16, z1 - z0 + 6, dist === 'docks' || dist === 'industrial' ? '#9A9AA2' : '#D8CFC8', MT.TILE);
    lamp(m, x0 - 2.2, z0 - 2.2, Math.PI * 1.25); lamp(m, x1 + 2.2, z1 + 2.2, Math.PI * 0.25); lamp(m, (x0 + x1) / 2, z1 + 2.2, 0);
    if (dist !== 'docks' && dist !== 'industrial') [0.3, 0.7].forEach((t) => streetTree(m, x0 + (x1 - x0) * t, z0 - 2.0, 0.85 + rnd() * 0.3));
    if (dist === 'casa') {
      m.plane(x0, z0, x1, z1, 0.17, '#5E9A5A', MT.GRASS);
      const n = Math.max(2, Math.floor((x1 - x0) / 17)), rows = Math.max(1, Math.floor((z1 - z0) / 21)); for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const cx = x0 + (i + 0.5) * (x1 - x0) / n, cz = z0 + (j + 0.5) * (z1 - z0) / rows; if (rnd() < 0.12) { shops(m, cx, cz - 2, 12, 9); continue; } house(m, cx, cz - 3, 9 + rnd() * 3, 7.5 + rnd() * 1.5); }
    } else if (dist === 'hills') {
      m.plane(x0, z0, x1, z1, 0.17, '#6AA25E', MT.GRASS);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) villa(m, x0 + (i + 0.5) * (x1 - x0) / 2, z0 + (j + 0.5) * (z1 - z0) / 2, (x1 - x0) / 2 - 6, (z1 - z0) / 2 - 6);
    } else if (dist === 'forest') {
      m.plane(x0, z0, x1, z1, 0.17, '#4E7E46', MT.GRASS);
      for (let k = 0; k < 38; k++) pine(m, x0 + 3 + rnd() * (x1 - x0 - 6), z0 + 3 + rnd() * (z1 - z0 - 6), 9 + rnd() * 7);
      if (rnd() < 0.35) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; m.box(cx, -0.25, cz, 30, 0.3, 22, '#2A7AA8', MT.WATER); }
    } else if (dist === 'docks') {
      if (rnd() < 0.5) containers(m, x0, z0, (x0 + x1) / 2, z1); else warehouse(m, (x0 * 3 + x1) / 4, (z0 + z1) / 2, (x1 - x0) / 2 - 6, (z1 - z0) - 20);
      if (rnd() < 0.5) crane(m, (x0 + x1) / 2 + 22, (z0 + z1) / 2 - 20); else warehouse(m, (x0 + x1 * 3) / 4, (z0 + z1) / 2, (x1 - x0) / 2 - 6, (z1 - z0) / 2);
    } else if (dist === 'industrial') {
      factory(m, (x0 + x1) / 2, (z0 + z1) / 2 - 10, (x1 - x0) - 30, (z1 - z0) * 0.45);
      if (rnd() < 0.6) containers(m, x0, z1 - 22, x1, z1);
    }
  }
  function airport(chunkOf) {
    const a = W.AIRPORT, m = chunkOf(-1100, 0);
    for (let z = -620; z < 620; z += 20) m.box(-1100, 0.0, z, 0.8, 0.02, 9, '#FFFFFF', 0.06);
    for (let z = -640; z <= 640; z += 1280) for (let x = -1126; x <= -1074; x += 4) m.box(x, 0, z, 1.6, 0.02, 12, '#FFFFFF', 0.06);
    const m2 = chunkOf(-1000, 300);
    for (let k = 0; k < 3; k++) { const z = 180 + k * 70; m2.box(-990, 0, z, 34, 14, 50, '#C9CED8', MT.FACADE); m2.box(-990, 14, z, 36, 1, 52, '#9AA2B0'); m2.box(-973, 0, z, 0.2, 11, 40, '#3A3A44'); W.colliders.push([-1007, z - 25, -973, z + 25]); }
    const m3 = chunkOf(-1000, -200);
    m3.box(-995, 0, -200, 40, 12, 90, '#E8ECF4', MT.FACADE); m3.box(-995, 0, -200, 40.4, 10, 90.4, '#7AB8E8', MT.GLASS); m3.box(-995, 12, -200, 44, 1, 94, '#FFFFFF');
    m3.cyl(-985, 12, -260, 2.4, 1.6, 26, 12, '#E8ECF4'); m3.box(-985, 38, -260, 8, 4, 8, '#3A6AA8', MT.GLASS); W.colliders.push([-1015, -245, -975, -155]); W.colliders.push([-988, -263, -982, -257]);
    W.bldgs.push({ type: 'office', cx: -995, cz: -200, w: 40, d: 90, h: 12, col: W.colliders[W.colliders.length - 2], door: [-974, -200], stairs: [-1012, -160], tops: [] });
    const plane = (x, z, ry) => { m2.box(x, 2.2, z, 3.4, 3.6, 30, '#F4F6FA', MT.PAINT, [0, ry, 0]); m2.box(x, 3.2, z, 34, 0.5, 5, '#E8ECF4', MT.PAINT, [0, ry, 0]); m2.box(x, 4.5, z - 13 * Math.cos(ry), 0.4, 5, 3, '#C8342A', MT.PAINT, [0, ry, 0]); m2.box(x, 0, z, 1, 2.2, 1, '#222'); W.colliders.push([x - 3, z - 15, x + 3, z + 15]); };
    plane(-1040, 100, 0); plane(-1040, 380, 0);
  }
  W.H = { palm, bush, lamp, pine, bench, gable };
  W.build = async function (R) {
    if (window.KMTICK) await KMTICK(12, 'Laying out the roads');

    seed = 11; W.colliders = []; W.blocks = []; W.bldgs = []; W.signals = [];
    const g = new K.Mesh(); g.noShadow = true;
    g.plane(116, -480, 152, 600, -0.02, '#F2CFA2', MT.SAND);
    g.plane(248, -170, 422, 170, -0.03, '#A69088', MT.TILE); g.plane(400, -170, 425, 170, -0.02, '#F2CFA2', MT.SAND);
    const road = (x0, z0, x1, z1) => g.plane(x0, z0, x1, z1, 0.0, '#2E2C3A', MT.ROAD);
    const ZA = W.ZR[0] - 6, ZB = W.ZR[W.ZR.length - 1] + 6, XA = W.XR[0] - 6;
    W.XR.forEach((x) => road(x - 6, ZA, x + 6, ZB)); W.ZR.forEach((z) => road(XA, z - 6, 66, z + 6));
    road(W.OCEAN_X - 6, ZA, W.OCEAN_X + 6, ZB); W.ZR.forEach((z) => road(66, z - 6, W.OCEAN_X, z + 6));
    W.IXR.forEach((x) => road(x - 6, -126, x + 6, 126)); W.IZR.forEach((z) => road(262, z - 6, 410, z + 6));
    const mark = (x, z, w, d, c) => g.box(x, 0.012, z, w, 0.004, d, c || '#FFD24A', 0.06);
    const cols = W.XR.concat([W.OCEAN_X]);
    cols.forEach((x) => { for (let z = W.ZR[0]; z < W.ZR[W.ZR.length - 1]; z += 8) { if (W.ZR.some((r) => Math.abs(z - r) < 9)) continue; mark(x - 0.15, z, 0.14, 3.2); mark(x + 0.15, z, 0.14, 3.2); } mark(x - 5.4, (ZA + ZB) / 2, 0.14, ZB - ZA, '#F2F2F2'); mark(x + 5.4, (ZA + ZB) / 2, 0.14, ZB - ZA, '#F2F2F2'); });
    W.ZR.forEach((z) => { for (let x = W.XR[0]; x < W.OCEAN_X; x += 8) { if (cols.some((c) => Math.abs(x - c) < 9)) continue; mark(x, z - 0.15, 3.2, 0.14); mark(x, z + 0.15, 3.2, 0.14); } });
    const zeb = (x, z, w, d, c) => g.box(x, 0.042, z, w, 0.004, d, c, 0.06);
    cols.forEach((x) => W.ZR.forEach((z) => { for (let k = -4.2; k <= 4.2; k += 1.2) { zeb(x + k, z + 7.5, 0.6, 2.4, '#F2F2F2'); zeb(x + k, z - 7.5, 0.6, 2.4, '#F2F2F2'); zeb(x + 7.5, z + k, 2.4, 0.6, '#F2F2F2'); zeb(x - 7.5, z + k, 2.4, 0.6, '#F2F2F2'); } }));
    R.add(g);
    const br = new K.Mesh();
    br.box(200, -0.7, 0, 124, 0.7, 14, '#D9D2E8'); br.plane(138, -6, 262, 6, 0.01, '#2E2C3A', MT.ROAD);
    for (let x = 142; x < 260; x += 6) { br.box(x, 0, 6.6, 0.25, 1.1, 0.25, '#FFFFFF'); br.box(x, 0, -6.6, 0.25, 1.1, 0.25, '#FFFFFF'); br.box(x, 1.15, 6.6, 0.35, 0.1, 0.35, '#4FF2FF', 1.0); br.box(x, 1.15, -6.6, 0.35, 0.1, 0.35, '#FF4FD8', 1.0); }
    br.box(200, 1.05, 6.6, 120, 0.12, 0.18, '#FFFFFF'); br.box(200, 1.05, -6.6, 120, 0.12, 0.18, '#FFFFFF');
    for (let x = 170; x <= 230; x += 60) { br.box(x, -8, 6.4, 1.2, 30, 1.2, '#E8E4F0'); br.box(x, -8, -6.4, 1.2, 30, 1.2, '#E8E4F0'); br.box(x, 20, 0, 1.2, 1.2, 14, '#E8E4F0'); }
    R.add(br);
    const chunks = {};
    const chunkOf = (x, z) => { const ix = Math.floor(x / 120), iz = Math.floor(z / 120), k = ix + ',' + iz; if (!chunks[k]) { chunks[k] = new K.Mesh(); chunks[k].box0 = [ix * 120 - 60, iz * 120 - 60, ix * 120 + 180, iz * 120 + 180]; } return chunks[k]; };
    const fillBlock = (x0, z0, x1, z1, tall) => {
      const m = chunkOf((x0 + x1) / 2, (z0 + z1) / 2), dist = W.district((x0 + x1) / 2, (z0 + z1) / 2);
      W.blocks.push([x0, z0, x1, z1, dist]);
      if (dist !== 'downtown') { outerBlock(m, x0, z0, x1, z1, dist); return; }
      m.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0 + 6, 0.16, z1 - z0 + 6, '#D8C2CC', MT.TILE, null, '#E6D2DA');
      lamp(m, x0 - 2.2, z0 - 2.2, Math.PI * 1.25); lamp(m, x1 + 2.2, z1 + 2.2, Math.PI * 0.25); lamp(m, x0 - 2.2, z1 + 2.2, -Math.PI * 0.25); lamp(m, x1 + 2.2, z0 - 2.2, Math.PI * 0.75);
      trafficLight(m, x0 - 2.6, z0 - 1.2, Math.PI); trafficLight(m, x1 + 2.6, z1 + 1.2, 0);
      [0.33, 0.67].forEach((t) => { streetTree(m, x0 + (x1 - x0) * t, z0 - 2.0, 0.9 + rnd() * 0.25); streetTree(m, x0 - 2.0, z0 + (z1 - z0) * t, 0.9 + rnd() * 0.25); });
      bench(m, (x0 + x1) / 2, z1 + 1.6, Math.PI); bush(m, x0 + 1.2, z1 + 1.4, 1.2); bush(m, x1 - 1.2, z1 + 1.4, 1.2); bush(m, x1 + 1.4, (z0 + z1) / 2, 1.1); m.cyl(x1 - 3, 0.16, z1 + 2.2, 0.28, 0.25, 0.9, 8, '#3A6A4A');
      m.cyl(x0 + 3, 0.16, z0 - 2.2, 0.14, 0.14, 0.6, 8, '#E53935'); m.ball(x0 + 3, 0.78, z0 - 2.2, 0.15, '#E53935');
      if (rnd() < 0.13) { m.plane(x0, z0, x1, z1, 0.17, '#4A9A5E', MT.GRASS); for (let i = 0; i < 10; i++) bush(m, x0 + 3 + rnd() * (x1 - x0 - 6), z0 + 3 + rnd() * (z1 - z0 - 6), 1 + rnd()); for (let i = 0; i < 7; i++) palm(m, x0 + 4 + rnd() * (x1 - x0 - 8), z0 + 4 + rnd() * (z1 - z0 - 8), 6 + rnd() * 4, 0.1 + rnd() * 0.2, rnd() * 6.28); m.box((x0 + x1) / 2, 0.17, (z0 + z1) / 2, 6, 0.6, 6, '#E8E4F0'); m.cyl((x0 + x1) / 2, 0.77, (z0 + z1) / 2, 2, 2, 0.3, 14, '#4FC3F7', 0.25); return; }
      const splitX = rnd() < 0.6, n = 1 + Math.floor(rnd() * 2);
      for (let i = 0; i <= n; i++) {
        const a = i / (n + 1), b = (i + 1) / (n + 1);
        const bx0 = splitX ? x0 + (x1 - x0) * a + 1 : x0 + 1, bx1 = splitX ? x0 + (x1 - x0) * b - 1 : x1 - 1;
        const bz0 = splitX ? z0 + 1 : z0 + (z1 - z0) * a + 1, bz1 = splitX ? z1 - 1 : z0 + (z1 - z0) * b - 1;
        const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2, w = bx1 - bx0, d = bz1 - bz0, r = rnd();
        if (window.NCProps && r >= 0.62 && kenney(m, cx, cz, w, d, tall)) { /* Kenney City Kit building */ }
        else if (tall && r < 0.45) tower(m, cx, cz, w, d, 30 + rnd() * 45);
        else if (r < 0.3) shops(m, cx, cz, w, d);
        else hotel(m, cx, cz, w, d, (tall ? 18 : 10) + rnd() * (tall ? 30 : 16));
      }
    };
    if (window.KMTICK) await KMTICK(20, 'Building the city blocks');
    for (let i = 0; i < W.XR.length - 1; i++) for (let j = 0; j < W.ZR.length - 1; j++) if (W.XR[i] !== -420) fillBlock(W.XR[i] + 9, W.ZR[j] + 9, W.XR[i + 1] - 9, W.ZR[j + 1] - 9, Math.abs(W.XR[i] + 30) < 70 && Math.abs(W.ZR[j] + 30) < 100);
    for (let j = 0; j < W.ZR.length - 1; j++) fillBlock(69, W.ZR[j] + 9, W.OCEAN_X - 9, W.ZR[j + 1] - 9, false);
    for (let i = 0; i < W.IZR.length - 1; i++) { fillBlock(265, W.IZR[i] + 9, W.IXR[0] - 9, W.IZR[i + 1] - 9, true); fillBlock(W.IXR[0] + 9, W.IZR[i] + 9, W.IXR[1] - 9, W.IZR[i + 1] - 9, false); }
    if (window.KMTICK) await KMTICK(42, 'Planting the beach');
    for (let z = W.ZR[0]; z < W.ZR[W.ZR.length - 1]; z += 10) { const m = chunkOf(130, z); palm(m, (z > -40 && z < 140 ? 138 + rnd() * 7 : 123 + rnd() * 22), z + rnd() * 4, 6.5 + rnd() * 3, 0.15 + rnd() * 0.25, Math.PI + rnd() * 0.6 - 0.3); if (rnd() < 0.4) { const ux = 130 + rnd() * 15, uz = z + 5; m.cyl(ux, 0, uz, 0.04, 0.04, 2.2, 4, '#EEE'); m.cyl(ux, 2.0, uz, 1.4, 0.05, 0.5, 10, pick(['#FF5C8A', '#4FC3F7', '#FFD24A'])); m.box(ux + 1, 0.05, uz, 0.8, 0.06, 1.9, pick(['#FFFFFF', '#FF8FB0', '#7FE3D8'])); } }
    const pier = chunkOf(170, -80); pier.box(175, -0.5, -80, 50, 0.6, 6, '#C9A57A'); for (let x = 152; x < 200; x += 6) { pier.cyl(x, -3, -77, 0.25, 0.25, 3, 8, '#7A5C40'); pier.cyl(x, -3, -83, 0.25, 0.25, 3, 8, '#7A5C40'); }
    if (window.KMTICK) await KMTICK(48, 'Growing the hills and trees');
    if (W.buildNature) W.buildNature(R, chunkOf);
    if (window.KMTICK) await KMTICK(62, 'Opening the districts');
    W._deco = { lamp, trafficLight, bench, bush, palm };
    if (W.buildDistricts) W.buildDistricts(R, chunkOf);
    if (window.KMTICK) await KMTICK(66, 'Sending the world to the GPU');
    { const ks = Object.keys(chunks); for (let i = 0; i < ks.length; i++) { R.add(chunks[ks[i]], chunks[ks[i]].box0);
        if (window.KMTICK && i % 6 === 5) await KMTICK(66 + 8 * (i + 1) / ks.length, 'Sending the world to the GPU'); } }
    W.index();
  };

  // smooth lofted car bodies (front = +z)
  function loft(m, L, nU, nV, sect, mat, colorAt) {
    const G = [];
    for (let i = 0; i <= nU; i++) { const u = i / nU, z = -L / 2 + u * L, s = sect(u), row = [];
      for (let j = 0; j <= nV; j++) { const th = j / nV * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th), e = 2 / s.n;
        row.push([Math.sign(c) * Math.pow(Math.abs(c), e) * s.w, s.cy + Math.sign(sn) * Math.pow(Math.abs(sn), e) * s.h, z, s.cy, sn]); }
      G.push(row); }
    const nrm = (i, j) => { const a = G[Math.min(nU, i + 1)][j], b = G[Math.max(0, i - 1)][j], c = G[i][(j + 1) % (nV + 1)], d = G[i][(j - 1 + nV) % nV]; let n = K.norm(cross3(sub3(c, d), sub3(a, b))); const p = G[i][j]; if (n[0] * p[0] + n[1] * (p[1] - p[3]) < 0) n = [-n[0], -n[1], -n[2]]; return n; };
    for (let i = 0; i < nU; i++) for (let j = 0; j < nV; j++) {
      const a = G[i][j], b = G[i + 1][j], c = G[i + 1][j + 1], d = G[i][j + 1];
      const ca = colorAt(i / nU, a[4]), mt = ca[1];
      m.tri(a, b, c, null, ca[0], mt, [nrm(i, j), nrm(i + 1, j), nrm(i + 1, j + 1)]); m.tri(a, c, d, null, ca[0], mt, [nrm(i, j), nrm(i + 1, j + 1), nrm(i, j + 1)]);
    }
    [0, nU].forEach((i) => { const ctr = [0, G[i][0][3], G[i][0][2]], n = [0, 0, i ? 1 : -1]; for (let j = 0; j < nV; j++) { const ca = colorAt(i / nU, G[i][j][4]); m.tri(ctr, G[i][j], G[i][j + 1], n, ca[0], ca[1]); } });
  }
  const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sm = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
  function wheels(m, xs, zs, r, w) {
    xs.forEach((x) => zs.forEach((z) => { const rz = Math.PI / 2 * (x < 0 ? 1 : -1), o = x < 0 ? -1 : 1;
      m.cyl(x, r, z, r, r, w, 16, '#16161C', 0, [0, 0, rz]); m.cyl(x + o * w, r, z, r * 0.68, r * 0.68, 0.015, 16, '#E8ECF4', MT.CHROME, [0, 0, rz]);
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; m.box(x + o * (w + 0.02), r + Math.sin(a) * r * 0.32, z + Math.cos(a) * r * 0.32, 0.02, r * 0.5, 0.06, '#9AA0B0', MT.CHROME, [a, 0, 0]); }
      m.cyl(x + o * (w + 0.025), r, z, r * 0.16, r * 0.16, 0.02, 8, '#555', 0, [0, 0, rz]); }));
  }
  const CAR_TYPES = {
    sports: { L: 4.45, wb: 1.42, r: 0.34, track: 0.9, low: (u) => ({ w: 0.98 - 0.12 * Math.pow(Math.abs(u - 0.5) * 2, 3), h: 0.31 - 0.1 * sm(0.62, 1, u) - 0.03 * sm(0.35, 0, u), cy: 0.6 - 0.06 * sm(0.62, 1, u), n: 5 }),
      cab: [0.3, 0.68, 1.3, 0.8] },
    sedan: { L: 4.75, wb: 1.48, r: 0.36, track: 0.92, low: (u) => ({ w: 0.97 - 0.06 * Math.pow(Math.abs(u - 0.5) * 2, 4), h: 0.33 - 0.05 * sm(0.8, 1, u), cy: 0.62, n: 7 }),
      cab: [0.26, 0.74, 1.48, 0.86] }
  };
  W.carMesh = function (R, col, opt) {
    opt = opt || {}; const m = new K.Mesh(), ty = CAR_TYPES[opt.type || (opt.police || opt.taxi ? 'sedan' : 'sports')], C = K.hex(col);
    loft(m, ty.L, 26, 24, ty.low, MT.PAINT, (u, sn) => sn < -0.55 ? [[0.08, 0.08, 0.1], 0] : [C, MT.PAINT]);
    const c0 = ty.cab[0], c1 = ty.cab[1], top = ty.cab[2], cw = ty.cab[3], Lc = (c1 - c0) * ty.L, zc = -ty.L / 2 + (c0 + c1) / 2 * ty.L;
    const cab = new K.Mesh();
    loft(cab, Lc, 14, 20, (u) => { const f = Math.sin(Math.PI * Math.min(1, Math.max(0, u))); const rise = Math.pow(f, 0.45); return { w: cw - 0.12 * (1 - rise), h: (top - 0.86) * rise * 0.5 + 0.02, cy: 0.86 + (top - 0.86) * rise * 0.5, n: 4 }; }, MT.GLASS,
      (u, sn) => sn > 0.86 ? [C, MT.PAINT] : [[0.1, 0.12, 0.2], MT.GLASS]);
    cab.d.forEach((v, i) => { if (i % 10 === 2) cab.d[i] = v + zc; }); for (let q = 0; q < cab.d.length; q++) m.d.push(cab.d[q]);
    const zf = ty.L / 2, zr = -ty.L / 2;
    m.box(-0.64, ty.low(1).cy - 0.05, zf - 0.02, 0.42, 0.12, 0.05, '#FFF6E0', 1.0); m.box(0.64, ty.low(1).cy - 0.05, zf - 0.02, 0.42, 0.12, 0.05, '#FFF6E0', 1.0);
    m.box(0, ty.low(1).cy - 0.18, zf - 0.03, 1.2, 0.1, 0.06, '#1A1A22');
    m.box(-0.62, ty.low(0).cy, zr + 0.02, 0.5, 0.14, 0.05, '#FF2A3A', 1.0); m.box(0.62, ty.low(0).cy, zr + 0.02, 0.5, 0.14, 0.05, '#FF2A3A', 1.0);
    m.box(0, 0.32, zr + 0.02, 1.6, 0.1, 0.06, '#C9CED8', MT.CHROME); m.box(0, 0.32, zf - 0.02, 1.6, 0.08, 0.06, '#C9CED8', MT.CHROME);
    m.box(-0.9, 0.95, zc + Lc * 0.4, 0.14, 0.08, 0.16, C, MT.PAINT); m.box(0.9, 0.95, zc + Lc * 0.4, 0.14, 0.08, 0.16, C, MT.PAINT);
    if (opt.stripe) { m.box(0, ty.low(0.5).cy + ty.low(0.5).h - 0.01, 0, 0.32, 0.02, ty.L * 0.98, opt.stripe, MT.PAINT); }
    wheels(m, [-ty.track, ty.track], [-ty.wb, ty.wb], ty.r, 0.26);
    if (opt.glow) m.box(0, 0.03, 0, 2.1, 0.01, ty.L, opt.glow, 0.9);
    if (opt.police) { m.box(0, top, zc, 1.1, 0.12, 0.3, '#22222A'); m.box(-0.3, top + 0.12, zc, 0.5, 0.13, 0.28, '#2A6BFF', 1.0); m.box(0.3, top + 0.12, zc, 0.5, 0.13, 0.28, '#FF2A3A', 1.0); m.box(-0.985, 0.55, 0, 0.02, 0.22, 1.8, '#1A3A8A'); m.box(0.985, 0.55, 0, 0.02, 0.22, 1.8, '#1A3A8A'); }
    if (opt.taxi) { m.box(0, top, zc, 0.7, 0.2, 0.32, '#FFE14F', 0.7); m.box(-0.985, 0.6, 0, 0.02, 0.1, 3.4, '#1A1A1A'); m.box(0.985, 0.6, 0, 0.02, 0.1, 3.4, '#1A1A1A'); }
    m.box(0, 0.012, 0, 2.2, 0.006, ty.L + 0.3, '#120C1A');
    const mesh = R.add(m, null, true); mesh.L = ty.L; return mesh;
  };
  W.bikeMesh = function (R, col) {
    const m = new K.Mesh(), C = col || '#E0A010';
    [-0.72, 0.72].forEach((z) => { m.cyl(0, 0.33, z, 0.33, 0.33, 0.12, 16, '#16161C', 0, [0, 0, Math.PI / 2]); m.cyl(0.065, 0.33, z, 0.22, 0.22, 0.01, 14, '#DDE2EC', MT.CHROME, [0, 0, -Math.PI / 2]); m.cyl(-0.065, 0.33, z, 0.22, 0.22, 0.01, 14, '#DDE2EC', MT.CHROME, [0, 0, Math.PI / 2]); });
    m.ell(0, 0.78, 0.15, 0.17, 0.13, 0.36, C, MT.PAINT, 8); m.ell(0, 0.62, -0.1, 0.16, 0.18, 0.4, C, MT.PAINT, 8);
    m.ell(0, 0.86, 0.85, 0.2, 0.22, 0.12, C, MT.PAINT, 8, [-0.5, 0, 0]); m.box(0, 0.95, 0.95, 0.24, 0.16, 0.03, '#2A3A5A', MT.GLASS, [-0.6, 0, 0]);
    m.box(0, 0.8, -0.35, 0.22, 0.08, 0.6, '#1A1A1A'); m.ell(0, 0.62, -0.72, 0.13, 0.08, 0.3, C, MT.PAINT, 6);
    m.box(0, 0.4, 0.0, 0.24, 0.3, 0.5, '#2A2A30'); m.cyl(0.18, 0.32, -0.3, 0.05, 0.06, 0.8, 8, '#DDE2EC', MT.CHROME, [Math.PI / 2 + 0.15, 0, 0]);
    m.cyl(0.09, 0.33, 0.72, 0.025, 0.025, 0.62, 6, '#DDE2EC', MT.CHROME, [-0.35, 0, 0]); m.cyl(-0.09, 0.33, 0.72, 0.025, 0.025, 0.62, 6, '#DDE2EC', MT.CHROME, [-0.35, 0, 0]);
    m.box(0, 0.98, 0.62, 0.7, 0.04, 0.04, '#1A1A1A'); m.box(0, 0.78, 1.0, 0.16, 0.1, 0.05, '#FFF6E0', 1.0); m.box(0, 0.66, -0.98, 0.14, 0.06, 0.04, '#FF2A3A', 1.0);
    m.cyl(0, 0.012, 0, 0.5, 0.5, 0.004, 10, '#120C1A');
    const mesh = R.add(m, null, true); mesh.L = 1.9; return mesh;
  };
  W.boatMesh = function (R) {
    const m = new K.Mesh();
    m.box(0, 0, 0, 2.6, 0.9, 6.5, '#FFFFFF', MT.PAINT); m.box(0, 0, 3.4, 1.6, 0.9, 0.9, '#FFFFFF', MT.PAINT, [0, Math.PI / 4, 0]);
    m.box(0, 0.42, 0, 2.62, 0.12, 6.52, '#FF4FD8', 0.8); m.box(0, 0.9, -0.8, 1.9, 0.7, 2.2, '#E6EEF8', MT.PAINT); m.box(0, 1.05, 0.4, 1.7, 0.55, 0.06, '#1A1636', MT.GLASS, [-0.4, 0, 0]);
    m.box(0, 0.9, -2.6, 0.5, 0.6, 0.5, '#2A2A35'); m.box(0, 1.6, -0.8, 1.9, 0.08, 2.2, '#FF4FD8');
    return R.add(m, null, true);
  };
  W.gunMeshes = function (R) {
    const pistol = new K.Mesh(); pistol.box(0, 0, 0.06, 0.05, 0.08, 0.26, '#1A1A22', MT.PAINT); pistol.box(0, -0.12, -0.02, 0.045, 0.13, 0.07, '#2A2018');
    const rifle = new K.Mesh(); // a full-size rifle: stock, receiver, handguard, magazine, sight
    rifle.box(0, -0.02, -0.26, 0.045, 0.1, 0.24, '#2A2A30'); rifle.box(0, 0, 0.0, 0.055, 0.1, 0.34, '#1E1E26', MT.PAINT); rifle.box(0, 0.005, 0.3, 0.06, 0.075, 0.28, '#2E2E36'); rifle.box(0, 0.012, 0.56, 0.025, 0.025, 0.26, '#111');
    rifle.box(0, -0.13, 0.08, 0.05, 0.17, 0.07, '#3A3A40', 0, [0.25, 0, 0]); rifle.box(0, -0.1, -0.08, 0.04, 0.12, 0.05, '#2A2018', 0, [-0.3, 0, 0]); rifle.box(0, 0.075, 0.02, 0.03, 0.04, 0.12, '#111'); rifle.box(0, 0.065, 0.36, 0.02, 0.03, 0.02, '#111');
    const sniper = new K.Mesh();
    sniper.box(0, -0.02, -0.3, 0.05, 0.11, 0.28, '#3A2E22'); sniper.box(0, 0, 0.02, 0.055, 0.09, 0.4, '#2A2A22', MT.PAINT); sniper.box(0, 0.01, 0.48, 0.028, 0.028, 0.6, '#111'); sniper.cyl(0, 0.09, -0.08, 0.035, 0.035, 0.36, 12, '#111', 0, [Math.PI / 2, 0, 0]);
    sniper.box(0, -0.1, -0.06, 0.04, 0.12, 0.05, '#2A2018', 0, [-0.3, 0, 0]); sniper.box(0, -0.09, 0.12, 0.04, 0.1, 0.06, '#222'); sniper.box(-0.03, -0.1, 0.62, 0.01, 0.16, 0.01, '#222', 0, [0.4, 0, 0.3]); sniper.box(0.03, -0.1, 0.62, 0.01, 0.16, 0.01, '#222', 0, [0.4, 0, -0.3]);
    return { pistol: R.add(pistol, null, true), rifle: R.add(rifle, null, true), sniper: R.add(sniper, null, true) };
  };
  // ---------- sculpted head: one smooth surface with brow, eye sockets, cheekbones, nose, lips and chin ----------
  const gs = (x, y, cx, cy, sx, sy) => Math.exp(-((x - cx) / sx) * ((x - cx) / sx) - ((y - cy) / sy) * ((y - cy) / sy));
  const sstep = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
  function headFn(o) {
    const f = !!o.female, rx = f ? 0.089 : 0.1, ry = f ? 0.118 : 0.123, rz = f ? 0.108 : 0.114, nose = f ? 0.75 : 1.15, lip = f ? 1.35 : 1, brow = f ? 0.35 : 1, jaw = f ? 0.34 : 0.16;
    return (u, v) => {
      const dx = Math.sin(v) * Math.sin(u), dy = Math.cos(v), dz = Math.sin(v) * Math.cos(u);
      let x = dx * rx, y = dy * ry, z = dz * rz;
      const low = sstep(0.05, -0.95, dy), F = sstep(0.15, 0.75, dz);
      x *= 1 - jaw * low * low - 0.08 * sstep(0.45, 1, dy); z *= 1 - 0.22 * low * (1 - F); if (dz < 0 && dy > -0.2) z *= 1.06;
      z *= 1 - 0.08 * F; const X = Math.abs(dx * rx), Xs = dx * rx, Y = dy * ry;
      let add = brow * 0.009 * gs(X, Y, 0.034, 0.04, 0.036, 0.011) - 0.008 * gs(X, Y, 0.036, 0.017, 0.02, 0.013) + 0.007 * gs(X, Y, 0.06, -0.014, 0.022, 0.02) - (f ? 0.003 : 0.006) * gs(X, Y, 0.055, -0.048, 0.02, 0.018)
        + nose * (0.015 * gs(Xs, Y, 0, 0.0, 0.009, 0.026) + 0.024 * gs(Xs, Y, 0, -0.03, 0.013, 0.012) + 0.008 * gs(X, Y, 0.013, -0.036, 0.008, 0.007))
        + lip * (0.007 * gs(Xs, Y, 0, -0.056, 0.024, 0.006) + 0.007 * gs(Xs, Y, 0, -0.07, 0.02, 0.007)) - 0.004 * gs(Xs, Y, 0, -0.0625, 0.026, 0.0025)
        + (f ? 0.006 : 0.01) * gs(Xs, Y, 0, -0.103, 0.022, 0.015);
      z += F * add; if (!f) x += Math.sign(dx) * 0.011 * gs(X, Y, 0.065, -0.075, 0.03, 0.03);
      return [x, y, z, dx, dy, dz, F];
    };
  }
  function surface(m, fn, nu, nv, colorAt, mat, keep, off) {
    const U = (i) => { const s = i / nu * 2 - 1; return Math.PI * Math.sign(s) * Math.pow(Math.abs(s), 1.5); };
    const V = (j) => 0.02 + (Math.PI - 0.04) * j / nv;
    const P = (u, v) => { const p = fn(u, v); const o2 = typeof off === 'function' ? off(p) : off; if (o2) { p[0] += p[3] * o2; p[1] += p[4] * o2; p[2] += p[5] * o2; } return p; };
    const G = []; for (let j = 0; j <= nv; j++) { const row = []; for (let i = 0; i <= nu; i++) { const u = U(i), v = V(j), p = P(u, v), e = 0.004;
      const a = P(u + e, v), b = P(u - e, v), c = P(u, v + e), d = P(u, v - e), t1 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], t2 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
      let n = K.norm([t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]]); if (n[0] * p[3] + n[1] * p[4] + n[2] * p[5] < 0) n = [-n[0], -n[1], -n[2]];
      row.push({ p, n, c: colorAt(p), k: keep ? keep(p) : true }); } G.push(row); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = G[j][i], b = G[j + 1][i], c = G[j + 1][i + 1], d = G[j][i + 1];
      const pv = (q) => m.d.push(q.p[0], q.p[1], q.p[2], q.n[0], q.n[1], q.n[2], q.c[0], q.c[1], q.c[2], mat);
      if (a.k && b.k && c.k) { pv(a); pv(b); pv(c); } if (a.k && c.k && d.k) { pv(a); pv(c); pv(d); } }
  }
  const EXPR = { neutral: [0, 0, 0, 0, 0, 0], smile: [0.002, 0.001, -0.0025, 1, 0.35, 1], angry: [-0.0075, 0.0025, -0.003, -0.35, 0, 0], surprised: [0.009, 0.008, 0.004, 0, 1, 0], sad: [0.007, -0.004, -0.002, -0.8, 0, 0], shout: [-0.007, 0.002, -0.001, -0.25, 1.25, 1] };
  W.EXPR = Object.keys(EXPR);
  function sculptHead(body, o, hy, skin, hair) {
    const ex0 = EXPR[o.expr || 'neutral'] || EXPR.neutral, brIn = ex0[0], brOut = ex0[1], lid = ex0[2], smile = ex0[3], open = ex0[4], teeth = ex0[5];
    const fn = headFn(o), S = K.hex(skin), Hc = K.hex(hair), f = !!o.female, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const beard = o.beard ? K.hex(o.beardCol || hair) : null;
    const head = new K.Mesh();
    surface(head, fn, o.hiRes ? 64 : 44, o.hiRes ? 52 : 36, (p) => { let c = S; const X = Math.abs(p[0]), Y = p[1];
      c = mix(c, [c[0] * 1.06, c[1] * 0.9, c[2] * 0.88], 0.5 * gs(X, Y, 0.055, -0.035, 0.025, 0.02) * p[6]);
      if (beard) { const area = sstep(-0.02, -0.06, Y) * (p[5] > -0.3 ? 1 : 0) * (1 - gs(p[0], Y, 0, -0.063, 0.02, 0.012) * 0.8); c = mix(c, beard, area * (o.beard === 'full' ? 0.92 : 0.38)); }
      return c; }, MT.SKIN);
    head.d.forEach((val, i) => { if (i % 10 === 1) head.d[i] = val + hy; }); for (let q = 0; q < head.d.length; q++) body.d.push(head.d[q]);
    const fz = (X, Y) => { let best = null; for (let u = -0.7; u <= 0.7; u += 0.02) for (let v = 0.9; v <= 2.3; v += 0.02) { const p = fn(u, v), d = (p[0] - X) * (p[0] - X) + (p[1] - Y) * (p[1] - Y); if (!best || d < best[0]) best = [d, p[2]]; } return best[1]; };
    // eyes in their sockets with lids
    [-1, 1].forEach((sd) => { const ex = sd * 0.035, ey = hy + 0.017, ez = fz(ex, 0.017) - 0.0045;
      body.ell(ex, ey, ez, 0.0155, 0.0115, 0.0095, '#F4F1EC', 0, 10);
      body.ell(ex, ey - 0.0005, ez + 0.0082, 0.0078, 0.0078, 0.0026, o.eyes || '#5A3418', 0, 10);
      body.ell(ex, ey - 0.0005, ez + 0.0099, 0.0036, 0.0036, 0.0012, '#050505', 0, 6);
      body.ell(ex - sd * 0.0025, ey + 0.003, ez + 0.0108, 0.0017, 0.0017, 0.0008, '#FFFFFF', 0.7, 4);
      body.ell(ex, ey + 0.0098 + lid, ez + 0.0012, 0.0172, 0.0062, 0.0112, skin, MT.SKIN, 8); if (lid < -0.0015) body.ell(ex, ey - 0.0098 - lid * 0.6, ez + 0.0006, 0.0165, 0.004, 0.0105, skin, MT.SKIN, 8);
      body.box(ex, ey + 0.0072, ez + 0.0094, 0.03, f ? 0.003 : 0.0018, 0.002, f ? '#14080A' : '#2A1A10', 0, [0, 0, -sd * 0.06]);
      // eyebrow: three segments following the arch
      const bt = f ? 0.0032 : 0.0046; const dyM = (brIn + brOut) / 2; [[0.018, 0.0335 + brIn, 0.05 + Math.atan2(dyM - brIn, 0.018)], [0.034, 0.037 + dyM, Math.atan2(brOut - brIn, 0.037) * 0.6], [0.05, 0.0355 + brOut, -0.25 + Math.atan2(brOut - dyM, 0.017)]].forEach((b) => { const bx = sd * b[0]; body.ell(bx, hy + b[1], fz(bx, b[1]) + 0.0008, 0.0135, bt * 0.62, 0.0028, hair, MT.HAIR, 8, [0, 0, sd * b[2]]); });
      body.ell(sd * 0.0075, hy - 0.04, fz(sd * 0.0075, -0.04) - 0.004, 0.0045, 0.0025, 0.004, '#3A1E16', 0, 5);
      body.ell(sd * (f ? 0.093 : 0.099), hy + 0.0, -0.005, 0.012, 0.03, 0.02, skin, MT.SKIN, 6); body.ell(sd * (f ? 0.1 : 0.106), hy + 0.0, -0.002, 0.004, 0.02, 0.012, [S[0] * 0.75, S[1] * 0.6, S[2] * 0.55], MT.SKIN, 5);
    });
    const lipC = f ? (o.lipstick || '#A8424E') : [S[0] * 0.86, S[1] * 0.64, S[2] * 0.6];
    const wide = 1 + 0.18 * Math.max(0, smile), lowY = -0.069 - open * 0.012, mz = fz(0, -0.0625);
    if (open > 0.05) { body.ell(0, hy - 0.0625 - open * 0.006, mz - 0.006, 0.0175 * wide, 0.003 + open * 0.0068, 0.005, '#2A080C', 0, 8); if (teeth) body.ell(0, hy - 0.0585, mz - 0.0045, 0.0145 * wide, 0.0035, 0.004, '#F2EEE6', 0, 8); }
    body.ell(0, hy - 0.0555, fz(0, -0.0555) - 0.0042, (f ? 0.02 : 0.021) * wide, f ? 0.0048 : 0.0038, 0.0042, lipC, MT.SKIN, 10);
    body.ell(0, hy + lowY, fz(0, -0.069) - 0.0045 - open * 0.002, (f ? 0.018 : 0.017) * wide, f ? 0.0062 : 0.0048, 0.0045, lipC, MT.SKIN, 10);
    [-1, 1].forEach((sd) => { const cx = sd * 0.021 * wide, cy = -0.0625 + smile * 0.0055 - open * 0.004; body.ell(cx, hy + cy, fz(cx, cy) - 0.0042, 0.004, 0.0024, 0.003, lipC, MT.SKIN, 6, [0, 0, sd * smile * 0.5]); });
    if (o.moustache) body.ell(0, hy - 0.047, fz(0, -0.047) + 0.001, 0.024, 0.0055, 0.006, o.beardCol || hair, MT.HAIR, 6);
    // hair as a shell over the skull
    const style = o.hairStyle || (o.longHair ? 'long' : 'short');
    if (style !== 'bald') {
      const hm = new K.Mesh(), offs = style === 'buzz' ? 0.004 : 0.009, hf = (u, v) => { const p = fn(u, v); if (style === 'quiff' && p[4] > 0.62 && p[5] > 0) { const q = sstep(0.62, 0.95, p[4]) * sstep(0, 0.6, p[5]); p[1] += q * 0.016; p[2] += q * 0.006; } return p; };
      const limOf = (p) => { const a = Math.abs(p[3]), b = Math.max(0, -p[5]), lg = style === 'long'; let lim = (style === 'quiff' ? 0.6 : 0.64); lim += (0.46 - lim) * sstep(0.12, 0.5, a); lim += ((lg ? -0.55 : 0.08) - lim) * sstep(0.5, 0.95, a); lim += ((lg ? -0.95 : -0.62) - lim) * sstep(0.05, 0.65, b); return lim; };
      const line = (p) => p[4] > limOf(p) - 0.2, offF = (p) => offs * sstep(limOf(p), limOf(p) + 0.2, p[4]) + 0.0012 - 0.008 * (1 - sstep(limOf(p) - 0.035, limOf(p), p[4]));
      surface(hm, hf, o.hiRes ? 72 : 44, o.hiRes ? 58 : 36, (p) => [Hc[0] * (0.85 + 0.25 * p[4]), Hc[1] * (0.85 + 0.25 * p[4]), Hc[2] * (0.85 + 0.25 * p[4])], MT.HAIR, line, offF);
      hm.d.forEach((val, i) => { if (i % 10 === 1) hm.d[i] = val + hy; }); for (let q = 0; q < hm.d.length; q++) body.d.push(hm.d[q]);
      if (style === 'long') { body.ell(0, hy - 0.14, -0.075, 0.115, 0.17, 0.05, hair, MT.HAIR, 10); body.ell(-0.095, hy - 0.09, -0.02, 0.025, 0.13, 0.05, hair, MT.HAIR, 6); body.ell(0.095, hy - 0.09, -0.02, 0.025, 0.13, 0.05, hair, MT.HAIR, 6); }
      if (style === 'bun') body.ell(0, hy + 0.1, -0.09, 0.05, 0.045, 0.045, hair, MT.HAIR, 8);
    }
    if (o.ponytail) { body.ell(0, hy + 0.04, -0.13, 0.04, 0.04, 0.04, hair, MT.HAIR, 6); body.ell(0, hy - 0.1, -0.17, 0.04, 0.15, 0.04, hair, MT.HAIR, 8); }
    if (o.glasses) { [-1, 1].forEach((sd) => body.ell(sd * 0.036, hy + 0.017, fz(sd * 0.036, 0.017) + 0.008, 0.024, 0.017, 0.006, '#0A0A12', MT.GLASS, 8)); body.box(0, hy + 0.024, fz(0, 0.024) + 0.009, 0.026, 0.004, 0.004, '#C9A050', MT.CHROME); [-1, 1].forEach((sd) => body.box(sd * 0.075, hy + 0.022, 0.03, 0.004, 0.004, 0.11, '#0A0A12')); }
    if (o.turban) { body.ell(0, hy + 0.062, -0.012, 0.13, 0.1, 0.14, o.turban, MT.CLOTH, 10); body.ell(0.015, hy + 0.125, -0.02, 0.11, 0.07, 0.12, o.turban, MT.CLOTH, 8); body.ell(-0.08, hy + 0.02, -0.11, 0.03, 0.09, 0.03, o.turban, MT.CLOTH, 6); }
    if (o.veil) { body.ell(0, hy + 0.05, -0.04, 0.132, 0.14, 0.118, o.veil, MT.FLORAL, 10); body.ell(0, hy - 0.16, -0.1, 0.17, 0.17, 0.07, o.veil, MT.FLORAL, 8); }
    if (o.cap) { body.ell(0, hy + 0.055, -0.005, 0.112, 0.085, 0.124, o.cap, MT.CLOTH, 10); body.box(0, hy + 0.06, 0.13, 0.17, 0.012, 0.11, o.cap, MT.CLOTH, [-0.12, 0, 0]); }
  }
  // ---------- realistic adult body: lofted torso and limbs with real proportions ----------
  function grid(m, nu, nv, P, col, mat, ctr, caps) {
    const G = []; for (let j = 0; j <= nv; j++) { const r = []; for (let i = 0; i <= nu; i++) r.push(P(i / nu, j / nv)); G.push(r); }
    const N = (i, j) => { const a = G[j][(i + 1) % nu], b = G[j][(i - 1 + nu) % nu], c = G[Math.min(nv, j + 1)][i], d = G[Math.max(0, j - 1)][i];
      const t1 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], t2 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; let n = K.norm([t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]]);
      const p = G[j][i], o = ctr(j / nv); if (n[0] * (p[0] - o[0]) + n[1] * (p[1] - o[1]) + n[2] * (p[2] - o[2]) < 0) n = [-n[0], -n[1], -n[2]]; return n; };
    const NN = G.map((r, j) => r.map((_, i) => N(i % nu, j))), CC = G.map((r, j) => r.map((p, i) => K.hex ? col(p, i / nu, j / nv) : col));
    const pv = (i, j) => { const p = G[j][i], n = NN[j][i], c = CC[j][i]; m.d.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], mat); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { pv(i, j); pv(i, j + 1); pv(i + 1, j + 1); pv(i, j); pv(i + 1, j + 1); pv(i + 1, j); }
    (caps || []).forEach((j) => { const o = ctr(j / nv), up = j === 0 ? -1 : 1; for (let i = 0; i < nu; i++) { const a = G[j][i], b = G[j][i + 1], c = CC[j][i]; m.tri(o, a, b, [0, up, 0], c, mat); } });
  }
  const lerpN = (pts, y) => { if (y <= pts[0][0]) return pts[0].slice(1); for (let k = 1; k < pts.length; k++) if (y <= pts[k][0]) { const a = pts[k - 1], b = pts[k], t = (y - a[0]) / (b[0] - a[0]), s = t * t * (3 - 2 * t); return a.slice(1).map((v, i) => v + (b[i + 1] - v) * s); } return pts[pts.length - 1].slice(1); };
  const BUILDS = {
    // y, half width, front depth, back depth, z centre
    athletic: [[-0.14, 0.13, 0.08, 0.09, 0], [-0.06, 0.168, 0.1, 0.12, -0.005], [0.04, 0.16, 0.1, 0.105, 0], [0.13, 0.148, 0.098, 0.095, 0.005], [0.24, 0.165, 0.112, 0.098, 0.008], [0.33, 0.195, 0.128, 0.102, 0.012], [0.42, 0.215, 0.112, 0.102, 0.005], [0.47, 0.208, 0.086, 0.09, -0.005], [0.52, 0.125, 0.07, 0.08, -0.012], [0.56, 0.062, 0.05, 0.055, -0.01]],
    average: [[-0.14, 0.13, 0.08, 0.09, 0], [-0.06, 0.165, 0.1, 0.115, -0.005], [0.04, 0.158, 0.104, 0.1, 0], [0.13, 0.152, 0.106, 0.095, 0.005], [0.24, 0.158, 0.108, 0.096, 0.006], [0.33, 0.17, 0.112, 0.098, 0.008], [0.42, 0.185, 0.1, 0.097, 0.004], [0.47, 0.18, 0.08, 0.088, -0.005], [0.52, 0.115, 0.066, 0.076, -0.012], [0.56, 0.06, 0.05, 0.053, -0.01]],
    big: [[-0.14, 0.14, 0.09, 0.1, 0], [-0.06, 0.18, 0.11, 0.125, -0.005], [0.04, 0.178, 0.115, 0.11, 0], [0.13, 0.172, 0.118, 0.105, 0.005], [0.24, 0.186, 0.13, 0.108, 0.01], [0.33, 0.212, 0.142, 0.112, 0.016], [0.42, 0.228, 0.122, 0.112, 0.006], [0.47, 0.222, 0.094, 0.1, -0.005], [0.52, 0.14, 0.078, 0.09, -0.012], [0.56, 0.07, 0.056, 0.06, -0.01]],
    heavy: [[-0.14, 0.14, 0.09, 0.1, 0], [-0.06, 0.18, 0.12, 0.125, 0], [0.04, 0.185, 0.16, 0.11, 0.02], [0.13, 0.188, 0.175, 0.105, 0.025], [0.24, 0.18, 0.15, 0.1, 0.02], [0.33, 0.182, 0.13, 0.102, 0.012], [0.42, 0.19, 0.11, 0.1, 0.005], [0.47, 0.184, 0.086, 0.092, -0.005], [0.52, 0.12, 0.07, 0.08, -0.012], [0.56, 0.064, 0.054, 0.056, -0.01]],
    woman: [[-0.14, 0.13, 0.08, 0.1, 0], [-0.06, 0.175, 0.095, 0.13, -0.008], [0.04, 0.158, 0.09, 0.105, 0], [0.13, 0.124, 0.085, 0.085, 0.004], [0.22, 0.13, 0.09, 0.085, 0.006], [0.31, 0.15, 0.1, 0.086, 0.008], [0.4, 0.162, 0.088, 0.085, 0.004], [0.46, 0.158, 0.07, 0.078, -0.005], [0.51, 0.1, 0.058, 0.068, -0.01], [0.55, 0.052, 0.045, 0.048, -0.008]],
    curvy: [[-0.14, 0.14, 0.085, 0.11, 0], [-0.06, 0.19, 0.105, 0.145, -0.01], [0.04, 0.172, 0.1, 0.115, 0], [0.13, 0.135, 0.095, 0.09, 0.004], [0.22, 0.14, 0.1, 0.088, 0.006], [0.31, 0.162, 0.11, 0.09, 0.008], [0.4, 0.17, 0.092, 0.088, 0.004], [0.46, 0.164, 0.072, 0.08, -0.005], [0.51, 0.104, 0.06, 0.07, -0.01], [0.55, 0.054, 0.046, 0.05, -0.008]]
  };
  // ---------- interiors: a lobby, a shop and an office, built far from the city ----------
  W.INT = { hotel: [4000, 0], shop: [4100, 0], office: [4200, 0], room: [4300, 0], home: [4400, 0], hut: [4500, 0], cabin: [4600, 0], club: [4800, 0], bar: [4900, 0], gym: [5000, 0], hospital: [5100, 0], gunshop: [5200, 0], clothes: [5300, 0], terminal: [5400, 0] };
  W.VSPOT = { hospital: [0, -3.2, 'HEAL $50'], gunshop: [0, -1.4, 'GUN STORE'], clothes: [-7.6, -3, 'WARDROBE'], gym: [2.5, 2.6, 'WORK OUT'], bar: [-1, -4.1, 'DRINK $5'], club: [0, -1, 'DANCE'] };
  W.LIFT = (b) => b && (b.type === 'hotel' || b.type === 'shop' || b.type === 'office');
  W.FANS = { home: [[-4.5, 1.6], [6.5, -2.5]], hut: [[-3, 0]], cabin: [[-4, 0.5]] };
  W.RES = { home: [[[-6, 2.2], [-2, 2.2]], [[-1.2, -4.4], [-1.2, -1.4]], [[5.5, 0.5], [8.4, 0.5]]], hut: [[[-6, 2], [-2, 2]], [[3, -4], [3, 0]], [[6, 3], [8, 1]]], cabin: [[[-6, 2.5], [-2, 2.5]], [[1, -4], [1, -1]], [[6, 1], [8.5, 1]]],
    club: [[[-3, -2], [-2.4, -2]], [[2, -3], [2, -2.4]], [[-1, 0.5], [-0.4, 0.5]], [[3, 1], [3.6, 1]], [[-4, 1], [-4, 1.6]], [[0.5, -3], [1.1, -3]], [[0, -6.1], [0.4, -6.1]], [[8.9, -3], [8.9, 2]], [[6.6, 3], [6.6, -2]]],
    bar: [[[8.6, -5.5], [8.6, -5.5]], [[-1, -6.4], [3, -6.4]], [[-7.6, 1], [-7.6, 3]], [[4.2, 2.4], [6.6, 2.4]], [[-3, 4.5], [1, 4.5]]],
    gym: [[[-8, -5], [-8, -5.2]], [[-5.6, -5], [-5.6, -5.2]], [[5, 1], [5, 1.2]], [[-6, 4], [-3, 4]], [[1, -2], [4, -2]]],
    hospital: [[[0, -5.4], [2, -5.4]], [[6.6, -2], [6.6, 3]], [[-6, 1], [-3, 1]], [[-4, 4.5], [1, 4.5]]],
    gunshop: [[[0, -2.6], [3, -2.6]], [[-6, 2], [-2, 2]]],
    clothes: [[[0, -5.5], [2, -5.5]], [[-3, 2], [3, 2]], [[5, -2], [5, 3]]],
    terminal: [[[-6, -5.2], [6, -5.2]], [[-8, 0], [8, 0]], [[-5, 3], [5, 3]], [[7, -2], [7, 4]], [[-8, 4.5], [-3, 4.5]], [[3, -3], [3, 1]]] }; W.ROOM = { w: 20, d: 14, h: 4.6 };
  function homeRoom(m, type, ox, oz, cols) {
    const rw = W.ROOM.w, rd = W.ROOM.d, rh = W.ROOM.h, hut = type === 'hut', cab = type === 'cabin';
    const wall = hut ? '#D8B47E' : cab ? '#8A5A34' : '#F2E8DA', floor = hut ? '#A9835A' : cab ? '#6A4426' : '#C9B8A0', ceil = hut ? '#8A6A3A' : cab ? '#5A3A1E' : '#FFFFFF', wood = cab ? '#4A2E16' : '#6A4426';
    if (window.NCProps && !hut && !cab) [[-9.1, -6.1], [9.1, -6.1]].forEach((q, i) => { if (NCProps.into(m, 'pot', ox + q[0], 0, oz + q[1], i * 2.1, 0.7)) cols.push([q[0] - 0.4, q[1] - 0.4, q[0] + 0.4, q[1] + 0.4]); });
    m.plane(ox - rw / 2, oz - rd / 2, ox + rw / 2, oz + rd / 2, 0.01, floor, hut ? 0 : MT.TILE);
    m.box(ox, 0, oz - rd / 2, rw, rh, 0.3, wall); m.box(ox - rw / 2, 0, oz, 0.3, rh, rd, wall); m.box(ox + rw / 2, 0, oz, 0.3, rh, rd, wall);
    m.box(ox - rw / 4 - 0.5, 0, oz + rd / 2, rw / 2 - 1, rh, 0.3, wall); m.box(ox + rw / 4 + 0.5, 0, oz + rd / 2, rw / 2 - 1, rh, 0.3, wall); m.box(ox, 2.5, oz + rd / 2, 2, rh - 2.5, 0.3, wall);
    m.box(ox, 0, oz + rd / 2 - 0.05, 1.4, 2.4, 0.08, '#5A3A22'); m.ball(ox + 0.5, 1.1, oz + rd / 2 - 0.12, 0.05, '#D8A84A', MT.CHROME);
    m.box(ox, rh, oz, rw + 0.6, 0.25, rd + 0.6, ceil); if (hut || cab) for (let x = -9; x <= 9; x += 2) m.box(ox + x, rh - 0.25, oz, 0.22, 0.22, rd, wood);
    m.box(ox + 3, 0, oz - 3, 0.2, rh, 8, wall); cols.push([2.8, -7, 3.2, 1]);
    m.box(ox + rw / 2 - 0.17, 1.0, oz - 1, 0.05, 1.6, 2.4, '#BFE6FF', 0.4); m.box(ox - rw / 2 + 0.17, 1.0, oz - 3.5, 0.05, 1.6, 2.4, '#BFE6FF', 0.4); [[rw / 2 - 0.2, -1], [-rw / 2 + 0.2, -3.5]].forEach((q) => { m.box(ox + q[0], 0.9, oz + q[1], 0.12, 0.1, 2.6, wood); m.box(ox + q[0], 2.6, oz + q[1], 0.12, 0.1, 2.6, wood); });
    FANS_ROD(m, type, ox, oz, rh);
    if (hut) {
      for (let x = -9; x < 3; x += 1.2) { m.box(ox + x, 2.6, oz - rd / 2 + 0.17, 0.5, 0.08, 0.02, '#FFFFFF'); m.box(ox + x + 0.3, 2.75, oz - rd / 2 + 0.17, 0.08, 0.3, 0.02, '#FFFFFF'); m.box(ox + x, 0.5, oz - rd / 2 + 0.17, 0.3, 0.3, 0.02, '#B8452A'); }
      ['#C8342A', '#FFB020', '#2A6AC8', '#2A9A5A', '#C8342A'].forEach((c, i) => m.box(ox - 4, 0.02, oz + 0.6 + i * 0.6, 4.6, 0.015, 0.6, c, MT.CLOTH));
      [[-4, -4.8], [6.5, -4.6]].forEach((q) => { [[-0.95, -0.45], [0.95, -0.45], [-0.95, 0.45], [0.95, 0.45]].forEach((l) => m.box(ox + q[0] + l[0], 0, oz + q[1] + l[1], 0.1, 0.5, 0.1, '#6A4426')); m.box(ox + q[0], 0.45, oz + q[1], 2.0, 0.08, 1.0, '#6A4426'); m.box(ox + q[0], 0.5, oz + q[1], 1.85, 0.04, 0.85, '#D8C090', MT.CLOTH); m.box(ox + q[0] - 0.6, 0.55, oz + q[1], 0.5, 0.12, 0.7, '#C8342A', MT.FLORAL); cols.push([q[0] - 1, q[1] - 0.5, q[0] + 1, q[1] + 0.5]); });
      [[-9, 4], [-8.4, 4.8], [-9, 5.6]].forEach((q, i) => { m.ell(ox + q[0], 0.35, oz + q[1], 0.35, 0.38, 0.35, '#A8522A', 0, 8); if (i === 1) m.ell(ox + q[0], 0.95, oz + q[1], 0.26, 0.28, 0.26, '#B8622E', 0, 8); }); cols.push([-9.6, 3.5, -7.9, 6.1]);
      m.box(ox - 8.6, 0, oz - 5.6, 1.6, 0.6, 1.1, '#8A5A3A'); m.ell(ox - 8.6, 0.65, oz - 5.6, 0.35, 0.15, 0.3, '#FF8A2A', 1.0, 8); m.cyl(ox - 8.6, 0.6, oz - 5.6, 0.3, 0.32, 0.25, 10, '#2A2A30'); cols.push([-9.4, -6.2, -7.8, -5]);
      m.box(ox - 5.5, 1.5, oz - rd / 2 + 0.3, 3.2, 0.08, 0.4, '#6A4426'); for (let k = 0; k < 6; k++) m.cyl(ox - 6.8 + k * 0.5, 1.58, oz - rd / 2 + 0.3, 0.14, 0.12, 0.28, 8, '#D8A84A', MT.CHROME);
      m.box(ox + 8.6, 0, oz + 4.8, 1.6, 0.8, 0.9, '#8A3A2A'); m.box(ox + 8.6, 0.8, oz + 4.8, 1.65, 0.08, 0.95, '#D8A84A', MT.CHROME); cols.push([7.8, 4.3, 9.4, 5.3]);
      m.cyl(ox + 8.8, 0, oz - 1.5, 0.6, 0.55, 1.6, 12, '#C99A62'); cols.push([8.2, -2.1, 9.4, -0.9]);
      m.cyl(ox - 3, rh - 0.9, oz + 4.2, 0.02, 0.02, 0.9, 4, '#333'); m.ball(ox - 3, rh - 1.0, oz + 4.2, 0.12, '#FFE9B0', 1.0); m.box(ox + 0.5, 1.3, oz - rd / 2 + 0.2, 0.6, 0.9, 0.04, '#C9CED8', MT.CHROME);
      m.box(ox + 1.5, 1.6, oz - rd / 2 + 0.2, 0.3, 0.42, 0.25, '#2A2A30'); m.ball(ox + 1.5, 1.95, oz - rd / 2 + 0.25, 0.08, '#FFE9B0', 1.0);
    } else {
      m.box(ox - 4.5, 0.02, oz + 1.6, 5, 0.02, 3.6, cab ? '#8A2A2A' : '#7A5AA8', MT.FLORAL);
      m.box(ox - 4.5, 0, oz + 3.6, 3.6, 0.45, 0.95, cab ? '#6A3A2A' : '#3A5A8A', MT.CLOTH); m.box(ox - 4.5, 0.45, oz + 4.0, 3.6, 0.6, 0.22, cab ? '#6A3A2A' : '#3A5A8A', MT.CLOTH); [-1, 1].forEach((sd) => m.box(ox - 4.5 + sd * 1.85, 0.45, oz + 3.6, 0.2, 0.3, 0.95, cab ? '#6A3A2A' : '#3A5A8A', MT.CLOTH)); cols.push([-6.5, 3.1, -2.5, 4.2]);
      m.box(ox - 7.4, 0, oz + 1.6, 0.9, 0.45, 0.9, cab ? '#6A3A2A' : '#C8A040', MT.CLOTH); m.box(ox - 7.8, 0.45, oz + 1.6, 0.2, 0.55, 0.9, cab ? '#6A3A2A' : '#C8A040', MT.CLOTH); cols.push([-7.9, 1.1, -6.9, 2.1]);
      m.box(ox - 4.5, 0, oz + 1.5, 1.6, 0.42, 0.8, wood); m.box(ox - 4.5, 0.42, oz + 1.5, 1.7, 0.04, 0.9, '#BFE6FF', MT.GLASS); m.cyl(ox - 4.2, 0.46, oz + 1.5, 0.1, 0.08, 0.2, 8, '#E8E4DC'); cols.push([-5.3, 1.1, -3.7, 1.9]);
      m.box(ox - 4.5, 0, oz - 0.6, 3, 0.55, 0.5, wood); m.box(ox - 4.5, 0.6, oz - 0.6, 2.4, 1.35, 0.07, '#0A0A12', MT.GLASS); m.box(ox - 4.5, 0.66, oz - 0.55, 2.2, 1.2, 0.02, '#3A7AC8', 0.35); cols.push([-6, -0.9, -3, -0.3]);
      m.box(ox - 6, 0, oz - rd / 2 + 0.45, 8, 0.9, 0.8, cab ? '#8A5A34' : '#E8E4DC'); m.box(ox - 6, 0.9, oz - rd / 2 + 0.45, 8.1, 0.05, 0.86, '#2A2A30'); m.box(ox - 6, 1.75, oz - rd / 2 + 0.25, 8, 0.8, 0.4, cab ? '#6A4426' : '#C9A070');
      m.box(ox - 4, 0.96, oz - rd / 2 + 0.45, 0.8, 0.04, 0.5, '#111'); [-0.2, 0.2].forEach((o) => m.cyl(ox - 4 + o, 0.98, oz - rd / 2 + 0.45, 0.12, 0.12, 0.02, 10, '#3A3A40')); m.box(ox - 7, 0.92, oz - rd / 2 + 0.45, 0.8, 0.04, 0.5, '#C9CED8', MT.CHROME); m.cyl(ox - 7, 0.95, oz - rd / 2 + 0.2, 0.03, 0.03, 0.35, 6, '#C9CED8', MT.CHROME);
      m.box(ox - 9.3, 0, oz - rd / 2 + 0.55, 0.9, 1.95, 0.85, '#D8DCE2', MT.CHROME); m.box(ox - 8.9, 0.9, oz - rd / 2 + 0.98, 0.04, 0.6, 0.04, '#888'); cols.push([-10, -7, -2, -5.9]);
      m.box(ox - 0.8, 0, oz - 3.2, 2.2, 0.76, 1.2, wood); m.box(ox - 0.8, 0.74, oz - 3.2, 2.3, 0.05, 1.3, cab ? '#8A5A34' : '#7A5030'); [[-0.7, -0.9], [0.7, -0.9], [-0.7, 0.9], [0.7, 0.9]].forEach((q) => { m.box(ox - 0.8 + q[0], 0, oz - 3.2 + q[1], 0.45, 0.45, 0.45, wood); m.box(ox - 0.8 + q[0], 0.45, oz - 3.2 + q[1] * 1.25, 0.45, 0.55, 0.06, wood); }); m.cyl(ox - 0.8, 0.79, oz - 3.2, 0.18, 0.12, 0.25, 8, '#E8E4DC'); cols.push([-2, -4.3, 0.4, -2.1]);
      m.box(ox - 9.7, 0, oz + 3.2, 0.5, 2.1, 1.8, wood); for (let k = 0; k < 4; k++) for (let b = 0; b < 7; b++) m.box(ox - 9.55, 0.15 + k * 0.5, oz + 2.45 + b * 0.22, 0.25, 0.32, 0.16, ['#C8342A', '#2A6AC8', '#E8A020', '#2A9A5A', '#7A3AA8'][(k + b) % 5]); cols.push([-10, 2.3, -9.4, 4.1]);
      m.box(ox + 7, 0, oz - 4.8, 2.4, 0.5, 3.2, wood); m.box(ox + 7, 0.5, oz - 4.8, 2.3, 0.25, 3.1, '#FFFFFF', MT.CLOTH); m.box(ox + 7, 0.76, oz - 4.1, 2.32, 0.06, 1.8, cab ? '#8A2A2A' : '#3A6AA8', MT.FLORAL); m.box(ox + 7, 0, oz - 6.5, 2.6, 1.5, 0.15, wood); [-0.55, 0.55].forEach((o) => m.ell(ox + 7 + o, 0.85, oz - 5.9, 0.42, 0.12, 0.25, '#FFFFFF', MT.CLOTH, 8)); cols.push([5.8, -6.6, 8.2, -3.2]);
      [5.2, 8.8].forEach((x) => { m.box(ox + x, 0, oz - 6.2, 0.6, 0.55, 0.5, wood); m.cyl(ox + x, 0.55, oz - 6.2, 0.1, 0.15, 0.4, 8, '#C9A050'); m.cyl(ox + x, 0.95, oz - 6.2, 0.22, 0.14, 0.28, 10, '#FFF0C8', 1.0); });
      m.box(ox + 9.4, 0, oz + 1.6, 0.9, 2.3, 2.2, wood); m.box(ox + 8.94, 0.2, oz + 1.6, 0.02, 1.9, 0.02, '#2A1A10'); m.box(ox + 8.94, 1.1, oz + 1.3, 0.04, 0.1, 0.04, '#D8A84A'); cols.push([8.9, 0.5, 10, 2.7]);
      m.box(ox + 5.8, 0, oz + 3.2, 1.4, 0.75, 0.5, wood); m.box(ox + 5.8, 1.0, oz + 3.45, 0.9, 1.2, 0.03, '#C9E0F0', MT.GLASS); cols.push([5.1, 2.9, 6.5, 3.5]);
      m.cyl(ox - 1, rh - 1.4, oz - rd / 2 + 0.2, 0.32, 0.32, 0.05, 16, '#FFFFFF', 0, [1.5708, 0, 0]); m.box(ox - 1, rh - 1.4, oz - rd / 2 + 0.24, 0.03, 0.22, 0.01, '#111'); m.box(ox - 0.92, rh - 1.36, oz - rd / 2 + 0.24, 0.16, 0.03, 0.01, '#111');
      [[-7, -6.8, '#FF8A65'], [-2.5, -6.8, '#4FC3F7']].forEach((q) => { m.box(ox + q[0], 2.6, oz + q[1] + 0.05, 1.0, 0.8, 0.04, '#C9A050'); m.box(ox + q[0], 2.66, oz + q[1] + 0.08, 0.86, 0.66, 0.02, q[2], MT.FLORAL); });
      [[-9.2, 6.2], [2.2, 6.2], [9.2, -2.5]].forEach((q) => { m.cyl(ox + q[0], 0, oz + q[1], 0.3, 0.25, 0.55, 10, '#C9763A'); bush(m, ox + q[0], oz + q[1], 0.7); });
      if (cab) { m.box(ox - 2.5, 0, oz + 4.6, 1.6, 1.4, 1, '#6A4426'); for (let k = 0; k < 8; k++) m.box(ox - 2.5, 0.5 + k * 0.1, oz + 4.6, 1.5, 0.02, 0.9, k % 2 ? '#C8342A' : '#2A6AC8', MT.CLOTH); cols.push([-3.3, 4.1, -1.7, 5.1]); m.cyl(ox + 0.6, 0.5, oz + 5.6, 0.5, 0.5, 0.06, 16, '#6A4426', 0, [1.5708, 0, 0]); m.box(ox + 0.6, 0, oz + 5.6, 0.1, 0.55, 0.6, '#6A4426');
        for (let k = 0; k < 3; k++) { m.cyl(ox - 6 + k * 0.8, 0, oz - 6.2, 0.35, 0.3, 0.4, 10, '#8A5A30'); for (let a = 0; a < 5; a++) m.ball(ox - 6 + k * 0.8 + (Math.random() - 0.5) * 0.4, 0.42, oz - 6.2 + (Math.random() - 0.5) * 0.3, 0.09, '#C8342A'); }
        m.box(ox + 7.5, 0, oz + 5.6, 3, 0.5, 0.8, '#D8B04A'); m.box(ox + 6, 0, oz + 6.3, 0.1, 1.0, 0.1, '#6A4426');
        m.box(ox - 8.9, 0, oz - 2.2, 1.0, 2.4, 2.6, '#7C766E', MT.TILE); m.box(ox - 8.4, 0.1, oz - 2.2, 0.2, 0.9, 1.2, '#1A120C'); m.ell(ox - 8.3, 0.35, oz - 2.2, 0.35, 0.25, 0.4, '#FF7A2A', 1.0, 8); m.box(ox - 8.9, 2.4, oz - 2.2, 0.6, 2.2, 0.8, '#7C766E', MT.TILE); cols.push([-9.6, -3.5, -8.2, -0.9]); }
      else { m.box(ox - rw / 2 + 0.25, rh - 1.1, oz + 1.6, 0.3, 0.38, 1.2, '#F4F4F4'); }
      [[-4.5, 1.6], [6.5, -2.5], [-1, -3]].forEach((q) => m.box(ox + q[0] + 1.6, rh - 0.06, oz + q[1], 0.9, 0.05, 0.9, '#FFF6E0', 1.0));
    }
  }
  function venueRoom(m, type, ox, oz, cols) {
    const rh = W.ROOM.h, X = (x) => ox + x, Z = (z) => oz + z, cc = (x0, z0, x1, z1) => cols.push([x0, z0, x1, z1]), P = (a) => a[Math.floor(Math.random() * a.length)];
    if (window.NCProps && type !== 'gunshop') [[-9.1, -6.1], [9.1, -6.1], [9.1, 5.4]].forEach((q, i) => { if (NCProps.into(m, 'pot', X(q[0]), 0, Z(q[1]), i * 2.1, 0.72)) cc(q[0] - 0.4, q[1] - 0.4, q[0] + 0.4, q[1] + 0.4); });
    const stool = (x, z, c) => { m.cyl(X(x), 0, Z(z), 0.05, 0.05, 0.75, 6, '#C9CED8', MT.CHROME); m.cyl(X(x), 0.75, Z(z), 0.26, 0.26, 0.08, 10, c); };
    const bottles = (x, z, w, rows, axisX) => { for (let r = 0; r < rows; r++) for (let k = 0; k < w * 3; k++) m.cyl(axisX ? X(x - w / 2 + k / 3) : X(x), 1.3 + r * 0.6, axisX ? Z(z) : Z(z - w / 2 + k / 3), 0.06, 0.05, 0.32, 6, P(['#2AD0FF', '#FFB020', '#7CFF6A', '#FF5FA2', '#C8342A']), 0.45); };
    if (type === 'club') {
      for (let x = -5; x < 5; x++) for (let z = -4; z < 2; z++) m.box(X(x + 0.5), 0.012, Z(z + 0.5), 0.96, 0.01, 0.96, P(['#FF2BD6', '#22E6FF', '#FFE14F', '#7CFF6A', '#9B6BFF']), 0.9);
      m.box(X(0), 0, Z(-6.1), 4.4, 1.15, 1.2, '#2A2A35'); m.box(X(0), 1.15, Z(-6.1), 4.6, 0.06, 1.3, '#22E6FF', 1.0); [-1, 1].forEach((o) => m.cyl(X(o), 1.21, Z(-6.1), 0.32, 0.32, 0.05, 14, '#111')); cc(-2.3, -6.8, 2.3, -5.4);
      [-3.8, 3.8].forEach((o) => { m.box(X(o), 0, Z(-6.4), 1.1, 2.4, 0.9, '#111'); m.cyl(X(o), 1.5, Z(-5.94), 0.38, 0.38, 0.05, 14, '#333', 0, [1.5708, 0, 0]); m.cyl(X(o), 0.6, Z(-5.94), 0.22, 0.22, 0.05, 12, '#333', 0, [1.5708, 0, 0]); cc(o - 0.6, -6.9, o + 0.6, -5.9); });
      m.box(X(8.4), 0, Z(-0.5), 1.1, 1.1, 10, '#3A2A1E'); m.box(X(8.4), 1.1, Z(-0.5), 1.3, 0.08, 10.2, '#C9A050', MT.CHROME); bottles(9.75, -0.5, 9, 3, false); cc(7.8, -5.5, 9, 4.5); for (let k = 0; k < 5; k++) stool(7.2, -4 + k * 1.8, '#E53935');
      m.ball(X(0), rh - 0.8, Z(-1), 0.45, '#E8ECF4', MT.CHROME); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; m.box(X(Math.cos(a) * 2.6), 1.3, Z(-1 + Math.sin(a) * 2.6), 0.06, 3.2, 0.06, P(['#FF2BD6', '#22E6FF', '#FFE14F']), 1.0, [Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45]); }
      m.box(X(-9.8), 2.4, Z(-1), 0.05, 0.25, 10, '#FF2BD6', 1.0); m.box(X(-9.8), 1.2, Z(-1), 0.05, 0.25, 10, '#22E6FF', 1.0); [[-8, 4], [-8, -5]].forEach((q) => { m.box(X(q[0]), 0, Z(q[1]), 2.6, 0.45, 1.1, '#5A1A4A', MT.CLOTH); m.box(X(q[0] - 1.2), 0.45, Z(q[1]), 0.25, 0.5, 1.1, '#5A1A4A', MT.CLOTH); cc(q[0] - 1.3, q[1] - 0.6, q[0] + 1.3, q[1] + 0.6); });
    } else if (type === 'bar') {
      m.box(X(-1), 0, Z(-5.4), 10, 1.1, 1.0, '#4A2E1A'); m.box(X(-1), 1.1, Z(-5.4), 10.2, 0.08, 1.2, '#C9A050', MT.CHROME); bottles(-1, -6.85, 9, 3, true); cc(-6, -6, 4, -4.9); for (let k = 0; k < 6; k++) stool(-5 + k * 1.6, -4.4, '#2A6AC8');
      [-1, 3].forEach((z) => { m.box(X(-8.6), 0, Z(z), 1.0, 0.5, 2.6, '#7A1A2A', MT.CLOTH); m.box(X(-9.1), 0.5, Z(z), 0.3, 0.7, 2.6, '#7A1A2A', MT.CLOTH); m.box(X(-7.4), 0, Z(z), 1.0, 0.75, 1.6, '#4A2E1A'); m.cyl(X(-7.4), 0.75, Z(z), 0.12, 0.08, 0.25, 8, '#FFB020', 0.4); cc(-9.4, z - 1.3, -6.9, z + 1.3); });
      m.box(X(5.4), 0, Z(1.5), 2.6, 0.8, 1.5, '#4A2E1A'); m.box(X(5.4), 0.8, Z(1.5), 2.4, 0.06, 1.3, '#1E7A3A', MT.CLOTH); for (let k = 0; k < 7; k++) m.ball(X(4.8 + (k % 4) * 0.2), 0.9, Z(1.3 + Math.floor(k / 4) * 0.25), 0.05, P(['#E53935', '#FFD24A', '#2A6AC8', '#111', '#FFFFFF'])); cc(4, 0.7, 6.8, 2.3);
      m.box(X(9.8), 1.6, Z(-1), 0.06, 1.2, 2.0, '#0A0A12', MT.GLASS); m.box(X(9.76), 1.65, Z(-1), 0.02, 1.05, 1.85, '#3A7AC8', 0.4); m.cyl(X(9.8), 1.7, Z(3.5), 0.4, 0.4, 0.05, 16, '#C8342A', 0, [0, 0, 1.5708]); m.box(X(-1), 3.2, Z(-6.9), 3.4, 0.6, 0.05, '#FFB020', 1.0);
    } else if (type === 'gym') {
      m.box(X(-9.8), 0.3, Z(-1), 0.05, 3, 10, '#C9E0F0', MT.GLASS); m.box(X(0), 3.6, Z(-6.9), 6, 0.5, 0.05, '#E53935', 1.0);
      for (let k = 0; k < 5; k++) { const x = -8 + k * 2.4; m.box(X(x), 0, Z(-5.2), 0.9, 0.25, 2.0, '#2A2A30'); m.box(X(x), 0.25, Z(-5.2), 0.7, 0.03, 1.8, '#111'); m.box(X(x), 0.25, Z(-6.1), 0.06, 1.3, 0.06, '#888'); m.box(X(x), 1.4, Z(-6.1), 0.8, 0.3, 0.2, '#2A2A30'); m.box(X(x), 1.5, Z(-5.99), 0.5, 0.2, 0.02, '#22E6FF', 0.6); cc(x - 0.5, -6.3, x + 0.5, -4.2); }
      m.box(X(6.5), 0, Z(-6.3), 5, 0.9, 0.6, '#2A2A30'); for (let k = 0; k < 8; k++) { const x = 4.4 + k * 0.6; [-0.14, 0.14].forEach((o) => m.cyl(X(x + o), 0.95, Z(-6.3), 0.1 + k * 0.01, 0.1 + k * 0.01, 0.09, 10, '#111', 0, [0, 0, 1.5708])); m.box(X(x), 0.98, Z(-6.3), 0.3, 0.04, 0.04, '#C9CED8', MT.CHROME); } cc(4, -6.7, 9, -5.9);
      [[2.5, 1.5], [6.5, 1.5]].forEach((q) => { m.box(X(q[0]), 0, Z(q[1]), 0.5, 0.45, 1.6, '#2A2A30'); m.box(X(q[0]), 0.45, Z(q[1]), 0.45, 0.08, 1.5, '#C8342A', MT.CLOTH); [-0.8, 0.8].forEach((o) => m.box(X(q[0] + o), 0, Z(q[1] - 0.5), 0.08, 1.2, 0.08, '#888')); m.box(X(q[0]), 1.2, Z(q[1] - 0.5), 2.2, 0.04, 0.04, '#C9CED8', MT.CHROME); [-1, 1].forEach((o) => m.cyl(X(q[0] + o), 1.22, Z(q[1] - 0.5), 0.33, 0.33, 0.08, 14, '#111', 0, [0, 0, 1.5708])); cc(q[0] - 1.1, q[1] - 0.9, q[0] + 1.1, q[1] + 0.8); });
      m.box(X(-6), 0.01, Z(4), 4, 0.04, 3, '#2A6AC8', MT.CLOTH); m.cyl(X(-8.6), 2.8, Z(4), 0.02, 0.02, 1.7, 4, '#333'); m.cyl(X(-8.6), 0.7, Z(4), 0.26, 0.26, 1.4, 12, '#C8342A'); cc(-8.9, 3.7, -8.3, 4.3);
    } else if (type === 'hospital') {
      m.box(X(0), 0, Z(-4.6), 5, 1.1, 0.9, '#F4F8FA'); m.box(X(0), 1.1, Z(-4.6), 5.2, 0.06, 1.1, '#2A9A7A'); m.box(X(1.2), 1.16, Z(-4.8), 0.6, 0.4, 0.05, '#111', MT.GLASS); cc(-2.5, -5.1, 2.5, -4.1);
      m.box(X(0), 3.0, Z(-6.9), 1.6, 0.5, 0.05, '#FF3B3B', 1.0); m.box(X(0), 2.75, Z(-6.9), 0.5, 1.0, 0.05, '#FF3B3B', 1.0);
      for (let k = 0; k < 3; k++) { const z = -4.5 + k * 3.5; m.box(X(8.3), 0, Z(z), 2.2, 0.6, 1.0, '#C9CED8', MT.CHROME); m.box(X(8.3), 0.6, Z(z), 2.0, 0.15, 0.9, '#FFFFFF', MT.CLOTH); m.box(X(7.5), 0.75, Z(z), 0.4, 0.12, 0.7, '#FFFFFF', MT.CLOTH); m.box(X(7.0), 0, Z(z + 1.3), 3, 2.4, 0.04, '#7FC8D8', MT.CLOTH); m.cyl(X(9.4), 0, Z(z - 0.7), 0.03, 0.03, 1.8, 6, '#C9CED8'); m.box(X(9.4), 1.7, Z(z - 0.7), 0.25, 0.35, 0.1, '#BFE6FF', 0.3); cc(7.2, z - 0.5, 9.4, z + 0.5); }
      for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) { const x = -8 + k * 1.1, z = 1 + r * 2.4; m.box(X(x), 0.45, Z(z), 0.9, 0.08, 0.8, '#2A6AC8'); m.box(X(x), 0.5, Z(z + 0.38), 0.9, 0.6, 0.08, '#2A6AC8'); m.box(X(x), 0, Z(z), 0.06, 0.45, 0.06, '#888'); } cc(-8.6, 0.5, -3, 1.5); cc(-8.6, 2.9, -3, 3.9);
      m.box(X(-9.6), 0, Z(-4), 0.8, 2.2, 2.4, '#FFFFFF'); m.box(X(-9.2), 1.2, Z(-4), 0.02, 0.5, 0.5, '#FF3B3B', 1.0); cc(-10, -5.2, -9.2, -2.8);
    } else if (type === 'gunshop') {
      m.box(X(0), 0, Z(-3.4), 12, 1.0, 1.0, '#2A2A30'); m.box(X(0), 1.0, Z(-3.4), 12.2, 0.4, 1.1, '#BFE6FF', MT.GLASS); for (let k = 0; k < 10; k++) m.box(X(-5 + k * 1.1), 1.05, Z(-3.4), 0.5, 0.06, 0.2, '#111'); cc(-6, -3.9, 6, -2.9);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) { m.box(X(-7 + k * 2), 1.2 + r * 0.8, Z(-6.8), 1.6, 0.12, 0.08, '#1A1A1A'); m.box(X(-7.6 + k * 2), 1.08 + r * 0.8, Z(-6.8), 0.2, 0.25, 0.08, '#5A3A1E'); }
      for (let k = 0; k < 6; k++) m.box(X(-9.4), 0.2 + k * 0.5, Z(-1 + (k % 2)), 0.6, 0.4, 0.8, k % 2 ? '#3A5A3A' : '#5A4A2A'); m.box(X(9.8), 1.5, Z(0), 0.05, 1.6, 1.2, '#FFFFFF'); [0.6, 0.4, 0.2].forEach((r, i) => m.cyl(X(9.77), 2.3, Z(0), r, r, 0.02, 16, i % 2 ? '#FFFFFF' : '#E53935', 0, [0, 0, 1.5708])); m.box(X(0), 3.3, Z(-6.9), 4, 0.5, 0.05, '#FFE14F', 1.0);
    } else if (type === 'clothes') {
      for (let r = 0; r < 3; r++) { const z = -2 + r * 2.6; m.box(X(1.5), 1.5, Z(z), 9, 0.05, 0.05, '#C9CED8', MT.CHROME); [-3, 6].forEach((o) => m.box(X(o), 0, Z(z), 0.06, 1.5, 0.06, '#C9CED8')); for (let k = 0; k < 22; k++) m.box(X(-2.6 + k * 0.4), 0.75, Z(z), 0.08, 0.75, 0.55, P(['#FF5FA2', '#22A6C8', '#FFD24A', '#2A2A35', '#F2F2F2', '#7CFF6A', '#C8342A', '#9B6BFF']), MT.CLOTH); cc(-3, z - 0.35, 6, z + 0.35); }
      m.box(X(-9.8), 0.3, Z(-3), 0.05, 2.6, 2.6, '#C9E0F0', MT.GLASS); m.box(X(-9.75), 2.9, Z(-3), 0.08, 0.12, 2.8, '#C9A050'); [[-6, -5.5], [-6, 4.5], [8.4, -5.2]].forEach((q, i) => { m.cyl(X(q[0]), 0, Z(q[1]), 0.25, 0.25, 0.1, 10, '#C9CED8'); m.cyl(X(q[0]), 0.1, Z(q[1]), 0.03, 0.03, 0.9, 5, '#C9CED8'); m.ell(X(q[0]), 1.35, Z(q[1]), 0.22, 0.35, 0.15, ['#FF5FA2', '#22A6C8', '#FFD24A'][i], MT.CLOTH, 8); m.ball(X(q[0]), 1.85, Z(q[1]), 0.12, '#F2F2F2'); cc(q[0] - 0.3, q[1] - 0.3, q[0] + 0.3, q[1] + 0.3); });
      m.box(X(1), 0, Z(-6), 4, 1.0, 0.8, '#2A2A30'); m.box(X(2), 1.0, Z(-6), 0.5, 0.35, 0.4, '#111'); cc(-1, -6.5, 3, -5.5); for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) m.box(X(9.6), 0.3 + k * 0.5, Z(1 + j * 0.5), 0.3, 0.12, 0.35, P(['#F2F2F2', '#111', '#C8342A', '#22A6C8']));
    } else if (type === 'terminal') {
      for (let k = 0; k < 4; k++) { const x = -6 + k * 4; m.box(X(x), 0, Z(-5.6), 3, 1.1, 0.8, '#C9CED8'); m.box(X(x), 1.1, Z(-5.6), 3.1, 0.05, 0.9, '#2A2A30'); m.box(X(x), 2.3, Z(-6.8), 1.6, 0.4, 0.05, '#22A6C8', 0.8); m.box(X(x + 1.6), 0, Z(-5.6), 0.2, 0.4, 0.8, '#3A3A40'); cc(x - 1.5, -6, x + 1.5, -5.2); }
      m.box(X(0), 3.0, Z(-6.85), 8, 1.1, 0.05, '#0A0A12'); for (let r = 0; r < 5; r++) m.box(X(-0.5), 3.12 + r * 0.19, Z(-6.82), 6.5, 0.07, 0.02, r % 2 ? '#FFE14F' : '#3BFF7A', 0.8);
      for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) { const x = -6 + k * 0.85, z = 1.5 + r * 2.2; m.box(X(x), 0.42, Z(z), 0.75, 0.07, 0.7, '#22A6C8'); m.box(X(x), 0.48, Z(z + r * 0.0 - 0.33), 0.75, 0.55, 0.06, '#22A6C8'); m.box(X(x), 0, Z(z), 0.06, 0.42, 0.06, '#888'); } cc(-6.5, 1, 0.5, 2); cc(-6.5, 3.2, 0.5, 4.2);
      m.box(X(7.5), 0, Z(1), 1.6, 0.6, 8, '#3A3A40'); m.box(X(7.5), 0.6, Z(1), 1.4, 0.04, 7.8, '#111'); for (let k = 0; k < 5; k++) m.box(X(7.5), 0.64, Z(-2 + k * 1.5), 0.6, 0.4, 0.8, P(['#C8342A', '#2A6AC8', '#2A2A35', '#E8A020'])); cc(6.7, -3, 8.3, 5);
      [[-9, -6], [9, -6], [-9, 6]].forEach((q) => { m.cyl(X(q[0]), 0, Z(q[1]), 0.35, 0.3, 0.6, 10, '#C9763A'); bush(m, X(q[0]), Z(q[1]), 0.8); });
    }
  }
  function FANS_ROD(m, type, ox, oz, rh) { (W.FANS[type] || []).forEach((f) => { m.cyl(ox + f[0], rh - 0.55, oz + f[1], 0.03, 0.03, 0.55, 6, '#DDDDDD'); m.cyl(ox + f[0], rh - 0.08, oz + f[1], 0.12, 0.12, 0.08, 10, '#DDDDDD'); }); }
  W.buildInteriors = function (R) {
    const out = {};
    { const f = new K.Mesh(); f.cyl(0, -0.12, 0, 0.16, 0.14, 0.16, 12, '#E8E8EE', MT.CHROME); for (let k = 0; k < 3; k++) f.box(0, -0.06, 0, 0.16, 0.025, 1.25, '#F2F2F6', 0, [0.05, k * 2.094, 0]); f.ball(0, -0.18, 0, 0.09, '#FFF6D8', 1.0); out.fan = { mesh: R.add(f, null, true), cols: [] }; }
    Object.keys(W.INT).forEach((type) => {
      const m = new K.Mesh(), ox = W.INT[type][0], oz = W.INT[type][1], rw = W.ROOM.w, rd = W.ROOM.d, rh = W.ROOM.h, cols = [];
      if (type === 'home' || type === 'hut' || type === 'cabin') { homeRoom(m, type, ox, oz, cols); if (window.NCFurn) try { NCFurn.dress(m, type, ox, oz, cols); } catch (e) { console.error('furn ' + type, e); } out[type] = { mesh: R.add(m, null, true), cols }; return; }
      const VC = { club: ['#22182E', '#1A1424'], bar: ['#5A3A28', '#7A5030'], gym: ['#E8E8EE', '#3A3A40'], hospital: ['#F4F8FA', '#DDE6EA'], gunshop: ['#3A3A40', '#5A5A60'], clothes: ['#FFFFFF', '#E8E2DA'], terminal: ['#EEF2F8', '#C9CED8'] }[type];
      const wall = VC ? VC[0] : type === 'hotel' ? '#F4E6D8' : type === 'shop' ? '#F2F2F6' : '#E6ECF4', floor = VC ? VC[1] : type === 'hotel' ? '#C9A88A' : type === 'shop' ? '#D8D8DE' : '#9AA6B8';
      m.plane(ox - rw / 2, oz - rd / 2, ox + rw / 2, oz + rd / 2, 0.01, floor, MT.TILE);
      m.box(ox, 0, oz - rd / 2, rw, rh, 0.3, wall); m.box(ox - rw / 2, 0, oz, 0.3, rh, rd, wall); m.box(ox + rw / 2, 0, oz, 0.3, rh, rd, wall);
      m.box(ox - rw / 4 - 1, 0, oz + rd / 2, rw / 2 - 2, rh, 0.3, wall); m.box(ox + rw / 4 + 1, 0, oz + rd / 2, rw / 2 - 2, rh, 0.3, wall); m.box(ox, 2.6, oz + rd / 2, 4, rh - 2.6, 0.3, wall);
      m.box(ox, 0, oz + rd / 2 + 0.05, 3.6, 2.6, 0.08, '#2A3A5A', MT.GLASS); m.box(ox, 2.75, oz + rd / 2 - 0.2, 1.6, 0.3, 0.06, '#7CFF9A', 1.0);
      m.box(ox, rh, oz, rw + 0.6, 0.25, rd + 0.6, '#FFFFFF');
      for (let x = -6; x <= 6; x += 6) for (let z = -4; z <= 4; z += 4) m.box(ox + x, rh - 0.06, oz + z, 1.6, 0.05, 0.9, '#FFF6E0', 1.0);
      m.box(ox - rw / 2 + 0.2, 0.01, oz, 0.08, 0.5, rd, type === 'hotel' ? '#B8865A' : '#C9CED8');
      if (W.LIFT({ type })) {
      m.box(ox + rw / 2 - 3, 0, oz - rd / 2 + 0.2, 2.4, 3, 0.15, '#C9CED8', MT.CHROME); m.box(ox + rw / 2 - 3, 0, oz - rd / 2 + 0.3, 0.05, 2.9, 0.04, '#55606E'); m.box(ox + rw / 2 - 3, 3.2, oz - rd / 2 + 0.3, 1.2, 0.35, 0.05, '#7CFF9A', 1.0); }
      if (type === 'hotel') {
        for (let x = -9; x < 10; x += 2) for (let z = -6; z < 7; z += 2) if (((x + z) / 2 + 20) % 2 < 1) m.box(ox + x + 1, 0.012, oz + z + 1, 2, 0.004, 2, '#F2EEE6', MT.TILE);
        m.box(ox, 0.02, oz + 1.5, 9, 0.02, 6, '#7A2A3A', MT.CLOTH); m.box(ox, 0.03, oz + 1.5, 8.2, 0.02, 5.2, '#A83A4A', MT.CLOTH);
        [[-6, -2], [6, -2], [-6, 4], [6, 4]].forEach((q) => { m.cyl(ox + q[0], 0, oz + q[1], 0.38, 0.38, rh, 14, '#F4F0EA', MT.TILE); m.cyl(ox + q[0], 0, oz + q[1], 0.5, 0.5, 0.3, 14, '#C9A050', MT.CHROME); m.cyl(ox + q[0], rh - 0.35, oz + q[1], 0.5, 0.5, 0.35, 14, '#C9A050', MT.CHROME); cols.push([q[0] - 0.5, q[1] - 0.5, q[0] + 0.5, q[1] + 0.5]); });
        [[-3, 1.5], [3, 1.5]].forEach((q) => { m.cyl(ox + q[0], rh - 1.4, oz + q[1], 0.02, 0.02, 1.4, 4, '#C9A050'); m.ell(ox + q[0], rh - 1.6, oz + q[1], 0.7, 0.45, 0.7, '#FFE9B0', 1.0, 10); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; m.ball(ox + q[0] + Math.cos(a) * 0.8, rh - 1.95, oz + q[1] + Math.sin(a) * 0.8, 0.08, '#FFF6D8', 1.0); } });
        m.box(ox - 4, 0, oz - rd / 2 + 0.35, 7, 3.2, 0.1, '#5A3A2A'); m.box(ox - 4, 2.0, oz - rd / 2 + 0.42, 3.2, 0.5, 0.05, '#FFD24A', 1.0);
        [[2, -6.7, '#4FC3F7'], [-9.7, -1, '#FF8A65'], [-9.7, 3, '#B388FF']].forEach((q) => { const sideWall = q[0] < -9; m.box(ox + q[0], 1.6, oz + q[1], sideWall ? 0.06 : 2.2, 1.4, sideWall ? 2.2 : 0.06, '#C9A050'); m.box(ox + q[0] + (sideWall ? 0.04 : 0), 1.75, oz + q[1] + (sideWall ? 0 : 0.04), sideWall ? 0.04 : 1.9, 1.1, sideWall ? 1.9 : 0.04, q[2], MT.FLORAL); });
        m.box(ox + rw / 2 - 6.5, 0, oz - rd / 2 + 0.2, 2.4, 3, 0.15, '#C9CED8', MT.CHROME); m.box(ox + rw / 2 - 6.5, 3.2, oz - rd / 2 + 0.3, 1.2, 0.35, 0.05, '#FF4FD8', 1.0);
        m.box(ox - 4, 0, oz - 3, 5, 1.1, 1.2, '#8A5A3A'); m.box(ox - 4, 1.1, oz - 3, 5.2, 0.08, 1.4, '#F2EEE6');
        [[3, 1], [3, 3.5], [-6, 2.5]].forEach((q) => { m.box(ox + q[0], 0, oz + q[1], 2.6, 0.45, 1, '#3A6AA8'); m.box(ox + q[0], 0.45, oz + q[1] - 0.4, 2.6, 0.5, 0.2, '#3A6AA8'); cols.push([q[0] - 1.3, q[1] - 0.5, q[0] + 1.3, q[1] + 0.5]); });
        [[-8.5, -5.5], [8.5, 5], [-8.5, 5]].forEach((q) => { m.cyl(ox + q[0], 0, oz + q[1], 0.35, 0.3, 0.6, 10, '#C9A050'); bush(m, ox + q[0], oz + q[1], 0.8); });
        m.box(ox, 3.3, oz - rd / 2 + 0.2, 6, 0.6, 0.08, '#FF4FD8', 1.0); cols.push([-6.5, -3.6, -1.5, -2.4]);
      } else if (type === 'shop') {
        for (let r = -4; r <= 4; r += 4) { m.box(ox + r, 0, oz - 1, 1, 1.8, 6, '#E8E4F0'); for (let k = 0; k < 3; k++) for (let j = -2; j <= 2; j++) m.box(ox + r, 0.35 + k * 0.55, oz - 1 + j * 1.15, 1.1, 0.3, 0.9, ['#FF5C8A', '#4FC3F7', '#FFD24A', '#7CFF9A', '#B388FF'][(k + j + 9) % 5]); cols.push([r - 0.6, -4, r + 0.6, 2]); }
        m.box(ox + 6.5, 0, oz + 4, 3, 1.1, 1, '#2A2A35'); m.box(ox + 6.5, 1.1, oz + 4, 0.5, 0.35, 0.4, '#111'); cols.push([5, 3.5, 8, 4.5]);
      } else if (VC) { venueRoom(m, type, ox, oz, cols); } else {
        for (let x = -6; x <= 6; x += 4) for (let z = -3; z <= 2; z += 5) { m.box(ox + x, 0, oz + z, 2.2, 0.75, 1.1, '#F2F0F6'); m.box(ox + x, 0.75, oz + z - 0.3, 0.7, 0.45, 0.05, '#1A1A22'); m.box(ox + x, 0, oz + z + 0.8, 0.5, 0.5, 0.5, '#2A2A35'); cols.push([x - 1.1, z - 0.6, x + 1.1, z + 0.6]); }
      }
      if (type === 'room') {
        m.box(ox, 0.02, oz, rw - 0.6, 0.02, rd - 0.6, '#B8A898', MT.CLOTH);
        m.box(ox - 5, 0, oz - 3, 4.4, 0.6, 5, '#F2EEE6'); m.box(ox - 5, 0.6, oz - 3, 4.2, 0.25, 4.8, '#FFFFFF', MT.CLOTH); m.box(ox - 5, 0.85, oz - 1.4, 4.0, 0.06, 2.6, '#3A6AA8', MT.CLOTH); m.box(ox - 5, 0, oz - 5.6, 4.6, 1.6, 0.2, '#6A4A3A');
        [[-6.2, -5], [-3.8, -5]].forEach((q) => m.ell(ox + q[0], 0.95, oz + q[1] + 0.5, 0.8, 0.18, 0.4, '#FFFFFF', MT.CLOTH, 8)); [[-8, -5], [-2, -5]].forEach((q) => { m.box(ox + q[0], 0, oz + q[1], 0.8, 0.6, 0.6, '#6A4A3A'); m.cyl(ox + q[0], 0.6, oz + q[1], 0.12, 0.2, 0.5, 8, '#C9A050'); m.cyl(ox + q[0], 1.1, oz + q[1], 0.25, 0.15, 0.3, 10, '#FFF0C8', 1.0); });
        m.box(ox + 3, 1.2, oz - rd / 2 + 0.25, 3.2, 1.8, 0.08, '#111', MT.GLASS); m.box(ox + 3, 0, oz - rd / 2 + 0.5, 3.6, 0.6, 0.6, '#6A4A3A');
        m.box(ox + rw / 2 - 0.3, 0.9, oz - 1, 0.06, 2.6, 6, '#BFE6FF', 0.35); m.box(ox + rw / 2 - 0.35, 0.8, oz - 1, 0.1, 0.1, 6.2, '#FFFFFF'); m.box(ox + rw / 2 - 0.35, 3.5, oz - 1, 0.1, 0.1, 6.2, '#FFFFFF');
        m.box(ox + 5, 0, oz + 3, 2.4, 0.45, 1, '#C8342A'); m.box(ox + 5, 0.45, oz + 3.4, 2.4, 0.55, 0.2, '#C8342A'); m.box(ox + 5, 0, oz + 1.3, 1.4, 0.45, 0.8, '#3A2A1A', MT.GLASS);
        m.box(ox - 8.8, 0, oz + 3, 1.6, 2.4, 2.6, '#7A5A3A'); bush(m, ox + 8.5, oz + 5.5, 0.8);
        cols.push([-7.2, -5.9, -2.8, -0.5], [-8.5, -5.5, -1.5, -4.4], [1.2, -6.8, 4.8, -6.2], [3.8, 2.4, 6.2, 3.6], [-9.6, 1.7, -8, 4.3]);
      }
      if (window.NCFurn) try { NCFurn.dress(m, type, ox, oz, cols); } catch (e) { console.error('furn ' + type, e); }
      out[type] = { mesh: R.add(m, null, true), cols };
    });
    return out;
  };
  W.humanMeshes = function (R, o) {
    o = o || {}; const f = !!o.female, build = BUILDS[o.build || (f ? 'woman' : 'average')], big = o.build === 'big' ? 1.3 : o.build === 'heavy' ? 1.2 : f ? 0.92 : o.build === 'athletic' ? 1.2 : 1.12, tw = f ? 1.02 : o.build === 'big' ? 1.12 : 1.09;
    const skin = o.skin || '#C98B62', SKc = K.hex(skin), shirt = K.hex(o.shirt || '#FF4F8B'), pants = K.hex(o.pants || '#3E5F8F'), shoes = K.hex(o.shoes || '#F2F2F2'), hair = o.hair || '#1E120A';
    const top = o.top || 'tee', bottom = o.bottom || 'pants', topMat = o.floral ? MT.FLORAL : MT.CLOTH, botMat = o.denim ? MT.DENIM : MT.CLOTH;
    const body = new K.Mesh(), SECT = (y) => { const r = lerpN(build, y); return [r[0] * tw, r[1] * (f ? 1 : 1.03), r[2] * (f ? 1 : 1.03), r[3]]; };
    // torso: shirt on top, pants below the belt, skin for tank tops, crop tops and open shirts
    grid(body, 28, 26, (u, v) => { const y = -0.14 + v * 0.7, s = SECT(y), a = u * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), e = 2 / 2.6;
      let x = Math.sign(c) * Math.pow(Math.abs(c), e) * s[0], z = s[3] + (sn >= 0 ? Math.pow(sn, e) * s[1] : -Math.pow(-sn, e) * s[2]);
      if (f && y > 0.24 && y < 0.4 && sn > 0) { const bx = Math.abs(x) - 0.06; z += 0.035 * Math.exp(-(bx * bx) / 0.0012 - ((y - 0.31) * (y - 0.31)) / 0.0025) * sn * (o.build === 'curvy' ? 1.35 : 1); }
      if (!f && y > 0.26 && y < 0.4 && sn > 0.3 && o.build !== 'heavy') z += 0.008 * Math.exp(-((Math.abs(x) - 0.07) ** 2) / 0.002 - ((y - 0.34) ** 2) / 0.003);
      return [x, y, z]; }, (p, u, v) => { const y = p[1], a = u * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      if (y > 0.53) return SKc; if (y < 0.0) return bottom === 'dress' ? shirt : pants; if (y < 0.035) return [0.16, 0.1, 0.06];
      if (top === 'tank' && y > 0.36 && Math.abs(c) > 0.62) return SKc; if (top === 'tank' && y > 0.44 && Math.abs(c) > 0.35 && sn > -0.2) return SKc;
      if (top === 'crop' && y < 0.2) return SKc; if (top === 'open' && sn > 0.55 && Math.abs(c) < 0.32 && y > 0.12) return SKc; if (top === 'none') return SKc;
      if ((top === 'tee' || top === 'crop') && y > 0.48 && sn > 0.4 && Math.abs(c) < 0.38) return SKc;
      return shirt; }, topMat, (v) => [0, -0.14 + v * 0.7, SECT(-0.14 + v * 0.7)[3]], [0]);
    body.cyl(0, 0.5, -0.01, f ? 0.05 : 0.06, f ? 0.045 : 0.054, 0.19, 14, skin, MT.SKIN);
    if (top === 'open' || top === 'tee' || top === 'shirt') { [-1, 1].forEach((sd) => body.box(sd * 0.055, 0.535, 0.075, 0.07, 0.05, 0.012, top === 'tee' ? o.shirt : o.collar || o.shirt, MT.CLOTH, [0.55, 0, sd * 0.7])); }
    if (bottom === 'dress') body.cyl(0, -0.62, 0.005, 0.27, 0.165, 0.64, 18, o.shirt, topMat);
    body.box(0, 0.015, SECT(0.015)[1] + 0.003, 0.05, 0.035, 0.008, '#C9A050', MT.CHROME);
    const hy = 0.745; sculptHead(body, Object.assign({}, o, { female: f }), hy, skin, hair);
    // legs
    const legR = (t) => lerpN(f ? [[0, 0.088, 0.09, 0], [0.12, 0.08, 0.084, 0.004], [0.55, 0.06, 0.064, 0.005], [0.97, 0.045, 0.05, 0.002]] : [[0, 0.09, 0.092, 0], [0.15, 0.084, 0.088, 0.005], [0.55, 0.066, 0.07, 0.006], [0.97, 0.05, 0.054, 0.002]], t).map((v, i) => i < 2 ? v * big : v);
    const shinR = (t) => lerpN(f ? [[0, 0.045, 0.048, 0], [0.2, 0.05, 0.056, -0.01], [0.45, 0.042, 0.046, -0.006], [0.85, 0.027, 0.03, 0], [1, 0.026, 0.03, 0]] : [[0, 0.05, 0.052, 0], [0.22, 0.058, 0.064, -0.012], [0.45, 0.05, 0.054, -0.008], [0.85, 0.032, 0.035, 0], [1, 0.03, 0.034, 0]], t).map((v, i) => i < 2 ? v * big : v);
    const ring = (len, prof, y0) => (u, v) => { const t = v, r = prof(t), a = u * Math.PI * 2; return [Math.cos(a) * r[0], y0 - t * len, Math.sin(a) * r[1] + r[2]]; };
    const thigh = new K.Mesh(); grid(thigh, 16, 10, ring(0.46, legR, 0.02), (p, u, v) => bottom === 'shorts' && v > 0.55 ? SKc : bottom === 'dress' ? SKc : pants, bottom === 'dress' || bottom === 'shorts' ? MT.CLOTH : botMat, (v) => [0, 0.02 - v * 0.46, 0], [0, 10]);
    const shin = new K.Mesh(); grid(shin, 16, 12, ring(0.46, shinR, 0.03), (p, u, v) => bottom === 'pants' ? pants : SKc, bottom === 'pants' ? botMat : MT.SKIN, (v) => [0, 0.03 - v * 0.46, 0], [0]);
    // shoe: rounded sneaker
    grid(shin, 16, 8, (u, v) => { const a = u * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), zz = -0.06 + v * 0.27, w = (f ? 0.042 : 0.05) * (0.85 + 0.25 * Math.sin(Math.PI * Math.min(1, v * 1.1))), h = (f ? 0.035 : 0.042) * (1 - 0.45 * v * v);
      return [c * w, -0.475 + Math.max(-0.035, sn * h) + 0.01, zz]; }, (p, u, v) => p[1] < -0.495 ? [0.92, 0.92, 0.92] : shoes, MT.CLOTH, (v) => [0, -0.47, -0.06 + v * 0.27], [0, 8]);
    // arms: deltoid, biceps, elbow, forearm, hand with fingers
    const sleeve = top === 'tank' || top === 'none' ? 0 : top === 'long' ? 1 : 0.42, sm = top === 'long';
    const upR = (t) => lerpN(f ? [[0, 0.05, 0.052, 0], [0.1, 0.047, 0.05, 0.003], [0.45, 0.038, 0.04, 0.004], [0.95, 0.032, 0.033, 0]] : [[0, 0.058, 0.06, 0], [0.1, 0.055, 0.058, 0.004], [0.42, 0.046, 0.048, 0.008], [0.95, 0.037, 0.038, 0]], t).map((v, i) => i < 2 ? v * big : v);
    const upper = new K.Mesh(); grid(upper, 14, 9, ring(0.29, upR, 0.01), (p, u, v) => v < sleeve + 0.05 ? shirt : SKc, MT.CLOTH, (v) => [0, 0.01 - v * 0.29, 0], [0]);
    upper.ell(0, -0.025, 0, 0.066 * big * (f ? 0.82 : 1), 0.065, 0.068 * big * (f ? 0.82 : 1), sleeve > 0 ? o.shirt : skin, sleeve > 0 ? topMat : MT.SKIN, 10);
    const loR = (t) => lerpN(f ? [[0, 0.033, 0.034, 0], [0.18, 0.036, 0.034, 0.002], [0.9, 0.022, 0.018, 0]] : [[0, 0.038, 0.04, 0], [0.2, 0.043, 0.04, 0.003], [0.9, 0.026, 0.021, 0]], t).map((v, i) => i < 2 ? v * big : v);
    const lower = new K.Mesh(); grid(lower, 14, 9, ring(0.28, loR, 0.03), (p, u, v) => sm ? shirt : SKc, sm ? topMat : MT.SKIN, (v) => [0, 0.03 - v * 0.28, 0], [0]);
    const hs = f ? 0.85 : 1; lower.box(0, -0.29, 0.005, 0.03 * hs, 0.085 * hs, 0.075 * hs, skin, MT.SKIN, [0, Math.PI / 2, 0]);
    for (let k = 0; k < 4; k++) lower.cyl(0.0, -0.33 * hs - (k === 0 || k === 3 ? 0 : 0.008), -0.025 * hs + k * 0.017 * hs, 0.0075 * hs, 0.0065 * hs, 0.065 * hs, 6, skin, MT.SKIN, [0.25, 0, 0]);
    lower.cyl(0.0, -0.275, 0.04 * hs, 0.009 * hs, 0.008 * hs, 0.055 * hs, 6, skin, MT.SKIN, [-0.7, 0, 0]);
    const shadow = new K.Mesh(); shadow.cyl(0, 0.015, 0, 0.42, 0.42, 0.004, 12, '#140C1A');
    const add = (m) => R.add(m, null, true);
    return { body: add(body), thigh: add(thigh), shin: add(shin), upper: add(upper), lower: add(lower), shadow: add(shadow), female: f, shX: (build[6][1] * tw - 0.012), hipX: f ? 0.095 : 0.1 };
  };
  W.charMeshes = function (R, o) {
    o = o || {}; const SM = o.plain ? MT.CLOTH : MT.FLORAL, PM = o.denim ? MT.DENIM : MT.CLOTH;
    const shirt = o.shirt || '#FF4F8B', pants = o.pants || '#E9E3D6', skin = o.skin || '#C98B62', hair = o.hair || '#1E120A', shoes = o.shoes || '#F2F2F2', C = MT.CLOTH, SK = MT.SKIN, H = MT.HAIR;
    const body = new K.Mesh();
    body.box(0, -0.08, 0, 0.42, 0.1, 0.25, '#4A2E18'); body.box(0, -0.075, 0.126, 0.06, 0.06, 0.01, '#D9B04A', 0.2);
    const fw = o.female ? 0.84 : 1;
    if (o.female && o.crop) { body.box(0, 0.0, 0, 0.34, 0.3, 0.2, skin, SK); body.box(0, 0.2, 0, 0.36, 0.14, 0.22, shirt, SM); } else body.box(0, 0.0, 0, 0.42 * fw, 0.3, 0.24 * fw, shirt, SM);
    body.ell(0, 0.4, 0, 0.27 * fw, 0.2, 0.15, shirt, SM, 10);
    if (o.female) { body.ell(0, 0.33, 0.07, 0.17, 0.08, 0.075, shirt, SM, 9); }
    body.ell(-0.215 * fw, 0.51, 0, 0.078 * fw, 0.065, 0.08, shirt, SM, 8); body.ell(0.215 * fw, 0.51, 0, 0.078 * fw, 0.065, 0.08, shirt, SM, 8);
    if (o.dress) body.cyl(0, -0.45, 0, 0.32, 0.22, 0.48, 12, shirt, C);
    body.ell(0, 0.55, 0.035, 0.055, 0.04, 0.05, skin, SK, 8);
    if (!o.female && !o.suit) { body.box(-0.06, 0.565, 0.1, 0.06, 0.05, 0.012, o.collar || shirt, C, [0.5, 0, -0.7]); body.box(0.06, 0.565, 0.1, 0.06, 0.05, 0.012, o.collar || shirt, C, [0.5, 0, 0.7]); }
    if (o.suit) { body.box(0, 0.0, 0.002, 0.43, 0.3, 0.245, shirt, C); body.box(-0.1, 0.2, 0.152, 0.08, 0.36, 0.01, '#E8E4E0', C, [0, 0, 0.18]); body.box(0.1, 0.2, 0.152, 0.08, 0.36, 0.01, '#E8E4E0', C, [0, 0, -0.18]); body.box(0, 0.25, 0.148, 0.12, 0.42, 0.01, '#14141A', C); }
    body.cyl(0, 0.52, -0.008, 0.062, 0.056, 0.17, 14, skin, SK);
    const hy = 0.785;
    sculptHead(body, o, hy, skin, hair);
    const thigh = new K.Mesh(); if (!o.dress) thigh.ell(0, -0.22, 0, 0.085, 0.25, 0.092, pants, PM, 7); else thigh.ell(0, -0.25, 0, 0.06, 0.22, 0.065, skin, SK, 6);
    const shin = new K.Mesh(); shin.ell(0, -0.21, 0, 0.068, 0.23, 0.074, o.dress ? skin : pants, o.dress ? SK : PM, 7); shin.box(0, -0.5, 0.04, 0.11, 0.09, 0.26, shoes); shin.box(0, -0.505, 0.04, 0.115, 0.025, 0.27, '#2A2A30');
    const upper = new K.Mesh(); upper.ell(0, -0.09, 0, 0.07 * fw, 0.12, 0.074 * fw, shirt, SM, 8); if (o.suit) upper.ell(0, -0.2, 0, 0.06, 0.14, 0.062, shirt, C, 6); upper.ell(0, -0.19, 0, 0.052, 0.13, 0.054, skin, SK, 6);
    const lower = new K.Mesh(); lower.ell(0, -0.13, 0, 0.046, 0.14, 0.048, skin, SK, 6); lower.ell(0, -0.29, 0.01, 0.04, 0.058, 0.028, skin, SK, 5);
    const shadow = new K.Mesh(); shadow.cyl(0, 0.015, 0, 0.42, 0.42, 0.004, 12, '#140C1A');
    const add = (m) => R.add(m, null, true);
    return { body: add(body), thigh: add(thigh), shin: add(shin), upper: add(upper), lower: add(lower), shadow: add(shadow), female: !!o.female };
  };
  // mode: walk | run | aim | swim | down | idle
  W.drawChar = function (list, cm, x, y, z, yaw, walk, mode, gun, aimPitch, fall) {
    const T = K.mat.T, Ry = K.mat.Ry, Rx = K.mat.Rx, Rz = K.mat.Rz, mul = K.mat.mul;
    const base = mul(T(x, y, z), Ry(yaw)), swim = mode === 'swim', down = mode === 'down';
    const amp = mode === 'run' ? 0.8 : 0.55, ph = walk;
    const bob = (mode === 'walk' || mode === 'run') ? Math.abs(Math.sin(ph)) * 0.04 : 0;
    let root = mul(base, T(0, 0.95 + bob, 0));
    if (swim) root = mul(base, mul(T(0, 0.25, 0), Rx(1.25)));
    const fe = fall == null ? 1 : Math.min(1, fall), fk = fe * fe, jerk = fall != null && fall < 0.3 ? Math.sin(fall / 0.3 * Math.PI) * 0.25 : 0;
    if (down) root = mul(base, mul(T(0, 0.95 - 0.77 * fk, -0.5 * fk - jerk * 0.15), Rx(-1.5 * fk - jerk)));
    const ride = mode === 'ride'; if (ride) root = mul(base, mul(T(0, 0.86, -0.25), Rx(0.35)));
    if (!swim && !down && !ride) list.push({ m: cm.shadow, M: mul(T(x, y, z), Ry(yaw)), noShadow: true });
    list.push({ m: cm.body, M: mode === 'run' ? mul(root, Rx(0.12)) : root });
    const leg = (side, p) => {
      let th = -Math.sin(p) * amp, kn = Math.max(0, Math.sin(p - 1.3)) * (mode === 'run' ? 1.3 : 0.9);
      if (mode === 'idle' || mode === 'aim') { th = 0; kn = 0; } if (ride) { th = -1.25; kn = 1.6; } if (down) { th = 0.1 * side - (1 - fe) * 0.4; kn = 0.2 + (1 - fe) * 0.5; } if (swim) { th = Math.sin(walk * 2 + side) * 0.4; kn = 0.3; }
      const t = mul(root, mul(T(side * (cm.hipX || 0.11), 0, 0), Rx(th))); list.push({ m: cm.thigh, M: t }); list.push({ m: cm.shin, M: mul(t, mul(T(0, -0.45, 0), Rx(kn))) });
    };
    leg(-1, ph); leg(1, ph + Math.PI);
    const arm = (side, p) => {
      let sh = Math.sin(p) * amp * 0.8, el = -0.25 - (mode === 'run' ? 0.9 : 0.2), sz = side * 0.08;
      if (mode === 'idle') { sh = 0.03; el = -0.12; }
      if (swim) { sh = Math.sin(walk * 1.3 + (side > 0 ? 3.14 : 0)) * 2.6; el = -0.3; }
      if (down) { sh = -0.3 - (1 - fe) * 1.6; el = -0.4 - (1 - fe) * 0.5; sz = side * (0.08 + (1 - fe) * 0.5); } if (ride) { sh = -1.25; el = -0.25; sz = side * 0.22; }
      if (gun && gun !== 'pistol' && mode !== 'aim' && !swim && !down && !ride) { if (side < 0) { sh = -0.45; el = -1.05; sz = 0.12; } else { sh = -0.75; el = -1.0; sz = -0.42; } }
      if (mode === 'aim') { if (side < 0) { sh = -1.5 - (aimPitch || 0); el = 0; sz = 0.05; } else { sh = gun === 'pistol' ? 0.1 : -1.3 - (aimPitch || 0); el = gun === 'pistol' ? -0.15 : -0.4; sz = gun === 'pistol' ? -0.08 : -0.5; } }
      const u = mul(root, mul(T(side * (cm.shX || 0.3), cm.shX ? 0.46 : 0.53, 0), mul(Rz(sz), Rx(sh)))); list.push({ m: cm.upper, M: u });
      const l = mul(u, mul(T(0, -0.29, 0), Rx(el))); list.push({ m: cm.lower, M: l });
      return l;
    };
    arm(1, ph + Math.PI); const hand = arm(-1, ph);
    if (gun && cm.guns && !swim && !down && !ride) {
      const gm = cm.guns[gun]; if (!gm) return;
      const holdLow = mode !== 'aim' && gun !== 'pistol';
      list.push({ m: gm, M: holdLow ? mul(root, mul(T(-0.06, 0.3, 0.26), mul(Ry(0.45), Rx(-0.12)))) : mul(hand, mul(T(0, -0.3, 0.03), Rx(Math.PI / 2))) });
    }
  };
})();
