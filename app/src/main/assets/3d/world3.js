// Neon City life: farm animals (sheep, goats, hens, cows, camels), terrace fields and farmers, beach props,
// venues with neon signs (club, bar, gym, hospital, gun shop, clothes, Pay N Spray), airport terminal, planes.
(function () {
  const K = window.KM3D, MT = K.MAT, W = window.NC;
  let seed = 909; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const tmp = new K.Mesh();
  function put(m, y0, fn) { tmp.d.length = 0; fn(tmp); const d = tmp.d; for (let q = 0; q < d.length; q += 10) m.d.push(d[q], d[q + 1] + y0, d[q + 2], d[q + 3], d[q + 4], d[q + 5], d[q + 6], d[q + 7], d[q + 8], d[q + 9]); }
  const tY = (x, z) => W.terrainY(x, z);
  const col = (x0, z0, x1, z1) => W.colliders.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);

  // ---------- animals (face +z; legs drawn separately so they can walk) ----------
  const ANIM = {
    sheep: { hp: 40, h: 0.75, r: 0.5, legH: 0.48, legs: [[0.14, 0.28], [-0.14, 0.28], [0.14, -0.26], [-0.14, -0.26]], legC: '#3A3A3A', sp: 1.2,
      body(m, c) { m.ell(0, 0.72, 0, 0.3, 0.32, 0.5, c, MT.CLOTH, 10); for (let k = 0; k < 9; k++) m.ball((rnd() - 0.5) * 0.42, 0.78 + rnd() * 0.22, (rnd() - 0.5) * 0.75, 0.16, c, MT.CLOTH); m.ell(0, 0.84, 0.56, 0.11, 0.13, 0.17, '#2A2622', 0, 8); [-1, 1].forEach((s) => m.ell(s * 0.11, 0.9, 0.5, 0.04, 0.03, 0.08, '#2A2622', 0, 5)); m.ball(0.05, 0.9, 0.68, 0.02, '#111'); m.ball(-0.05, 0.9, 0.68, 0.02, '#111'); } },
    goat: { hp: 35, h: 0.75, r: 0.45, legH: 0.52, legs: [[0.12, 0.25], [-0.12, 0.25], [0.12, -0.25], [-0.12, -0.25]], legC: '#2A1A10', sp: 1.4,
      body(m, c) { m.ell(0, 0.74, 0, 0.2, 0.22, 0.44, c, 0, 9); m.box(0, 0.72, 0.4, 0.12, 0.36, 0.12, c, 0, [0.5, 0, 0]); m.ell(0, 1.04, 0.58, 0.09, 0.11, 0.18, c, 0, 8); [-0.05, 0.05].forEach((o) => m.box(o, 1.12, 0.5, 0.03, 0.22, 0.03, '#C9B8A0', 0, [-0.6, 0, 0])); m.box(0, 0.86, 0.7, 0.03, 0.12, 0.03, c); m.box(0, 0.88, -0.44, 0.04, 0.12, 0.04, c, 0, [-0.6, 0, 0]); } },
    hen: { hp: 10, h: 0.25, r: 0.22, legH: 0.12, legs: [[0.04, 0], [-0.04, 0]], legC: '#FFB020', sp: 1.0,
      body(m, c) { m.ell(0, 0.22, 0, 0.11, 0.13, 0.16, c, 0, 8); m.ell(0, 0.35, 0.13, 0.06, 0.07, 0.07, c, 0, 6); m.box(0, 0.42, 0.13, 0.02, 0.05, 0.06, '#E53935'); m.box(0, 0.34, 0.2, 0.02, 0.02, 0.05, '#FFB020'); m.box(0, 0.31, 0.17, 0.02, 0.04, 0.02, '#E53935'); m.ell(0, 0.3, -0.15, 0.04, 0.1, 0.06, c, 0, 5); } },
    cow: { hp: 90, h: 1.1, r: 0.8, legH: 0.78, legs: [[0.22, 0.55], [-0.22, 0.55], [0.22, -0.55], [-0.22, -0.55]], legC: '#5A4030', sp: 0.9,
      body(m, c) { m.ell(0, 1.12, 0, 0.38, 0.4, 0.82, c, 0, 10); m.ell(0, 1.52, 0.2, 0.2, 0.14, 0.24, c, 0, 8); m.ell(0, 1.24, 0.88, 0.17, 0.2, 0.27, c, 0, 8); m.ell(0, 1.12, 1.08, 0.13, 0.1, 0.08, '#C9A090', 0, 6); [-1, 1].forEach((s) => { m.box(s * 0.13, 1.42, 0.85, 0.03, 0.2, 0.03, '#E8E0D0', 0, [0, 0, s * 0.6]); m.ell(s * 0.2, 1.32, 0.8, 0.09, 0.04, 0.05, c, 0, 5); }); m.box(0, 0.9, -0.82, 0.04, 0.5, 0.04, c); m.ell(0, 0.82, 0.1, 0.12, 0.08, 0.14, '#E8C0B0', 0, 6); } },
    camel: { hp: 110, h: 1.6, r: 0.9, legH: 1.25, legs: [[0.2, 0.55], [-0.2, 0.55], [0.2, -0.55], [-0.2, -0.55]], legC: '#A8743E', sp: 1.1,
      body(m, c) { m.ell(0, 1.55, 0, 0.38, 0.4, 0.92, c, 0, 10); m.ell(0, 2.0, -0.1, 0.3, 0.32, 0.38, c, 0, 8); m.box(0, 1.55, 0.9, 0.2, 0.85, 0.22, c, 0, [0.5, 0, 0]); m.ell(0, 2.35, 1.42, 0.14, 0.15, 0.32, c, 0, 8); m.box(0, 1.95, -0.1, 0.82, 0.06, 0.9, '#C8342A', MT.CLOTH); m.box(0, 1.9, -0.1, 0.86, 0.12, 0.08, '#FFB020', MT.CLOTH); } }
  };
  W.ANIM = ANIM;
  W.animalMeshes = function (R) {
    const out = {}; seed = 909;
    const COLS = { sheep: ['#F2EEE6', '#F7F4EE', '#E8E0D0', '#3A3430'], goat: ['#3A2A1E', '#F2EEE6', '#8A5A3A', '#1A1A1A'], hen: ['#F2EEE6', '#B8452A', '#2A2A2A', '#C98A4E'], cow: ['#8A6A4A', '#F2EEE6', '#5A4030', '#C9A070'], camel: ['#C08A50', '#B07A40'] };
    Object.keys(ANIM).forEach((k) => { const A = ANIM[k]; out[k] = COLS[k].map((c) => { const m = new K.Mesh(); A.body(m, c); return R.add(m, null, true); });
      const lm = new K.Mesh(); lm.box(0, -A.legH, 0, A.legH * 0.14 + 0.03, A.legH, A.legH * 0.14 + 0.03, A.legC); if (k !== 'hen') lm.box(0, -A.legH, 0.01, A.legH * 0.15 + 0.04, 0.08, A.legH * 0.15 + 0.05, '#2A2622'); out[k + 'Leg'] = R.add(lm, null, true); });
    const pool = new K.Mesh(); pool.ell(0, 0.02, 0, 1, 0.02, 1, '#7A0A12', 0, 12); out.pool = R.add(pool, null, true);
    return out;
  };
  // ---------- passenger plane, faces +z ----------
  W.planeMesh = function (R) {
    const m = new K.Mesh(), X = [1.5708, 0, 0];
    m.cyl(0, 0, -15, 2.0, 2.0, 30, 16, '#F4F6FA', MT.PAINT, X); m.ell(0, 0, 15, 2.0, 2.0, 3.0, '#F4F6FA', MT.PAINT, 12); m.cyl(0, 0, -15, 2.0, 0.5, 6, 12, '#F4F6FA', MT.PAINT, [-1.5708, 0, 0]);
    m.box(0, -0.6, 1, 32, 0.45, 5.5, '#E8ECF4', MT.PAINT); m.box(0, 0.4, -18, 0.4, 6, 3.2, '#22A6C8', MT.PAINT); m.box(0, 0.6, -18.5, 11, 0.3, 2.4, '#E8ECF4', MT.PAINT);
    m.box(0, 0.5, 14.6, 3.1, 0.9, 1.4, '#1A2A4A', MT.GLASS); for (let z = -12; z < 12; z += 1.6) [-1, 1].forEach((s) => m.box(s * 1.98, 0.5, z, 0.05, 0.4, 0.5, '#1A2A4A', MT.GLASS));
    m.box(0, -0.1, -2, 4.1, 0.35, 26, '#22A6C8', MT.PAINT); [-6.5, 6.5].forEach((x) => { m.cyl(x, -1.6, 2.6, 0.95, 0.95, 3.6, 12, '#B8BCC8', MT.CHROME, X); m.cyl(x, -1.6, 6.15, 0.7, 0.7, 0.1, 12, '#222', 0, X); });
    [-15.8, 15.8].forEach((x) => m.ball(x, -0.5, 1, 0.22, x < 0 ? '#FF3B3B' : '#3BFF7A', 1.0)); m.ball(0, 3.4, -18, 0.2, '#FFFFFF', 1.0);
    const gear = new K.Mesh(); [[0, 11], [-2.4, 0], [2.4, 0]].forEach((q) => { gear.box(q[0], -3.3, q[1], 0.2, 1.4, 0.2, '#888'); gear.cyl(q[0] - 0.2, -3.3, q[1], 0.45, 0.45, 0.4, 10, '#111', 0, [0, 0, 1.5708]); });
    return { body: R.add(m, null, true), gear: R.add(gear, null, true) };
  };
  // ---------- neon letters (5x7 pixels) ----------
  const FONT = { A: '.###.#...##...######...##...##...#', B: '####.#...##...#####.#...##...#####.', C: '.#####....#....#....#....#.....####', E: '######....#....####.#....#....#####', G: '.#####....#....#.####...##...#.###.', H: '#...##...##...#######...##...##...#', I: '#####..#....#....#....#....#..#####', L: '#....#....#....#....#....#....#####', M: '#...###.###.#.##.#.##...##...##...#', N: '#...###..##.#.##..###...##...##...#', O: '.###.#...##...##...##...##...#.###.', P: '####.#...##...#####.#....#....#....', R: '####.#...##...#####.#.#..#..#.#...#', S: '.#####....#.....###.....#....#####.', T: '#####..#....#....#....#....#....#..', U: '#...##...##...##...##...##...#.###.', Y: '#...##...#.#.#...#....#....#....#..', D: '####.#...##...##...##...##...#####.', F: '######....#....####.#....#....#....' };
  function neon(m, text, x, y, z, px, c) { const w = text.length * 6 * px; m.box(x, y - px * 1.5, z - 0.08, w + px * 3, px * 10, 0.12, '#141020'); let cx = x - w / 2 + px * 0.5;
    for (const ch of text) { const f = FONT[ch]; if (f) for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (f[r * 5 + q] === '#') m.box(cx + q * px, y + (6 - r) * px, z, px * 0.86, px * 0.86, 0.06, c, 1.0); cx += 6 * px; } }
  W.neonText = neon;

  W.buildLife = function (R, chunkOf) {
    seed = 909; const H2 = W.H, P = W.PLACES, rd = W.roadDist;
    // trees that stay visible from far away on the mountains
    const far = {}; const farChunk = (x, z) => { const ix = Math.floor(x / 240), iz = Math.floor(z / 240), k = ix + ',' + iz; if (!far[k]) { far[k] = new K.Mesh(); far[k].box0 = [ix * 240, iz * 240, ix * 240 + 240, iz * 240 + 240, 520]; } return far[k]; };
    for (let k = 0; k < 900; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 1.3, x = P.MTN.cx + Math.cos(a) * P.MTN.rx * r, z = P.MTN.cz + Math.sin(a) * P.MTN.rz * r, h = tY(x, z);
      if (h < 8 || h > 115 || !W.isLand(x, z) || (W.inCity(x, z) || (W.inDist && W.inDist(x, z, 12))) || rd(x, z) < 9 || Math.hypot(x - P.HILLV[0], z - P.HILLV[1]) < 70) continue; put(farChunk(x, z), h - 0.15, (t) => { if (rnd() < 0.8) H2.pine(t, x, z, 8 + rnd() * 8); else t.ell(x, 0.4, z, 1.2 + rnd() * 2, 0.8 + rnd() * 1.2, 1.2 + rnd() * 2, pick(['#8A8078', '#7A7068']), 0, 7); }); }
    // ---------- hill farm: terrace fields, haystacks, scarecrow, tied cows ----------
    { const [hx, hz] = P.HILLV, m = chunkOf(hx, hz);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x0 = hx - 92 + c * 13, z0 = hz - 40 + r * 9; if (rd(x0, z0) < 10) continue; const y = tY(x0, z0) - 0.25;
        put(m, y, (t) => { t.box(x0, 0, z0, 12, 0.5, 8, '#6A4A2E'); t.box(x0, 0, z0 + 4.1, 12.2, 0.75, 0.4, '#7C766E'); for (let k = 0; k < 6; k++) t.box(x0, 0.5, z0 - 3.2 + k * 1.3, 11, 0.45 + (r % 2) * 0.4, 0.55, r % 2 ? '#D8B04A' : '#5E9A3A', MT.LEAF); }); }
      for (let k = 0; k < 4; k++) { const x = hx - 100 + k * 9, z = hz + 2; if (rd(x, z) > 7) put(m, tY(x, z), (t) => { t.cyl(x, 0, z, 1.6, 0.2, 3, 10, '#D8B04A'); t.cyl(x, 2.6, z, 0.06, 0.06, 0.8, 4, '#6A4426'); }); }
      const sx = hx - 78, sz = hz - 30; put(m, tY(sx, sz), (t) => { t.box(sx, 0, sz, 0.1, 2, 0.1, '#6A4426'); t.box(sx, 1.4, sz, 1.4, 0.08, 0.08, '#6A4426'); t.ball(sx, 2.1, sz, 0.2, '#D8B04A'); t.box(sx, 1.2, sz, 0.6, 0.6, 0.3, '#C8342A', MT.CLOTH); t.cyl(sx, 2.25, sz, 0.3, 0.05, 0.25, 8, '#B8945A'); });
      const px = hx - 64, pz = hz - 52; put(m, tY(px, pz), (t) => { t.box(px, 0, pz, 0.12, 1.1, 0.12, '#6A4426'); t.box(px + 4, 0, pz, 0.12, 1.1, 0.12, '#6A4426'); t.box(px + 2, 0.9, pz, 4, 0.08, 0.08, '#6A4426'); t.box(px + 6, 0, pz - 1.5, 2.6, 0.6, 1.2, '#8A6A4A'); t.box(px + 6, 0.6, pz - 1.5, 2.4, 0.3, 1.0, '#C8A040'); });
      W.zones.push([hx - 98, hz - 44, hx - 68, hz - 12, 'farm'], [hx - 62, hz + 28, hx - 36, hz + 52, 'farm']); }
    // ---------- desert millet fields near Sand Village ----------
    { const [vx, vz] = P.SANDV;
      for (let c = 0; c < 4; c++) { const x0 = vx + 85 + c * 14, z0 = vz + 10; if (rd(x0, z0) < 10 || !W.isLand(x0, z0)) continue; put(chunkOf(x0, z0), tY(x0, z0) - 0.1, (t) => { t.box(x0, 0, z0, 12, 0.2, 18, '#B8884E'); for (let k = 0; k < 8; k++) t.box(x0 - 5 + k * 1.4, 0.2, z0, 0.35, 1.2 + rnd() * 0.3, 16, k % 2 ? '#C8A85A' : '#A8A048', MT.LEAF); }); }
      W.zones.push([vx + 78, vz - 2, vx + 136, vz + 22, 'farm']); }
    // ---------- beach props: volleyball, surfboards, towels, beach bar ----------
    { const m = chunkOf(130, -150), z0 = -160;
      m.box(134, 0, z0 + 10, 0.08, 2.4, 0.08, '#EEE'); m.box(134, 0, z0 + 18, 0.08, 2.4, 0.08, '#EEE'); m.box(134, 1.7, z0 + 14, 0.04, 0.8, 8, '#F2F2F2'); m.ball(131, 0.15, z0 + 13, 0.12, '#FFD24A');
      for (let k = 0; k < 5; k++) m.box(126 + k * 0.9, 0.05, z0 + 26, 0.55, 0.08, 2.2, pick(['#FF5C8A', '#22A6C8', '#FFD24A']), 0, [0, 0, 1.2]);
      for (let z = -440; z < 540; z += 37) { const x = 124 + rnd() * 16; m.box(x, 0.03, z, 1, 0.03, 2, pick(['#FFFFFF', '#FF8FB0', '#7FE3D8', '#FFE08A'])); m.box(x + 1.3, 0.03, z + 0.6, 1, 0.03, 2, pick(['#FF5C8A', '#22A6C8'])); }
      const bx = 128, bz = 60; m.box(bx, 0, bz, 6, 1.1, 2.2, '#8A5A30'); m.box(bx, 1.1, bz, 6.3, 0.1, 2.5, '#C9A050'); [-2.8, 2.8].forEach((o) => [-1.4, 1.4].forEach((q) => m.box(bx + o, 0, bz + q, 0.15, 3, 0.15, '#6A4426'))); m.box(bx, 3, bz, 7.4, 0.3, 3.6, '#D8B04A', MT.LEAF);
      for (let k = 0; k < 4; k++) { m.cyl(bx - 2.4 + k * 1.6, 0, bz + 1.8, 0.05, 0.05, 0.75, 6, '#C9CED8'); m.cyl(bx - 2.4 + k * 1.6, 0.75, bz + 1.8, 0.28, 0.28, 0.08, 10, '#FF5C8A'); }
      neon(m, 'BAR', bx, 3.35, bz + 1.85, 0.12, '#FF2BD6'); col(bx - 3, bz - 1.1, bx + 3, bz + 1.1); W.zones.push([120, z0 + 6, 142, z0 + 24, 'beach'], [bx - 4, bz + 2, bx + 4, bz + 5, 'beach']); }
    // ---------- venues: neon signs on chosen downtown buildings ----------
    W.VENUES = []; W.POI = [];
    const used = new Set();
    const VEN = [['club', 'CLUB', -120, 60, '#FF2BD6'], ['bar', 'BAR', -60, -120, '#FFB020'], ['gym', 'GYM', -240, 0, '#22E6FF'], ['hospital', 'HOSPITAL', 0, -240, '#FF3B3B'], ['gunshop', 'GUNS', -300, 120, '#FFE14F'], ['clothes', 'CLOTHES', -180, -60, '#B388FF'], ['spray', 'PAY N SPRAY', 0, 120, '#3BFF7A']];
    VEN.forEach((v) => { let best = null, bd = 1e9;
      W.bldgs.forEach((b) => { if (!b.stairs || used.has(b) || !['hotel', 'shop', 'office'].includes(b.type) || b.w < 9) return; const d = Math.hypot(b.cx - v[2], b.cz - v[3]); if (d > bd) return; const fz = b.door[1] + 4; if (W.blocked(b.door[0], fz, 0.5) || W.blocked(b.door[0], b.door[1] + 0.2, 0.3)) return; if (v[0] === 'spray' && W.blocked(b.door[0], b.door[1] + 9, 1.5)) return; best = b; bd = d; });
      if (!best) return; used.add(best); best.type = v[0]; best.region = v[0]; const m = chunkOf(best.cx, best.cz), fz = best.cz + best.d / 2 + 0.14;
      neon(m, v[1], best.cx, Math.min(best.h - 1.6, 4.4), fz, v[1].length > 6 ? 0.13 : 0.2, v[4]); m.box(best.cx, 3.0, fz + 0.5, Math.min(best.w - 1, 6), 0.12, 1.2, v[4], 0.6);
      const ent = { type: v[0], name: v[1], b: best, x: best.door[0], z: best.door[1], col: v[4] };
      if (v[0] === 'spray') { ent.mark = [best.door[0], best.door[1] + 9]; best.type = 'spraybox'; best.door = [1e6, 1e6]; }
      W.VENUES.push(ent); W.POI.push([v[1], ent.x, ent.z, v[4]]); });
    // ---------- airport terminal you can walk into ----------
    W.bldgs.push({ type: 'terminal', region: 'airport', cx: -920, cz: 632, w: 80, d: 34, h: 11, door: [-920, 651], stairs: null, tops: [] });
    W.POI.push(['AIRPORT', -920, 660, '#22A6C8'], ['BOAT RACE', W.RACE_DOCK[0], W.RACE_DOCK[1], '#FFD24A'], ['OLD FORT', P.FORT[0], P.FORT[1] + 45, '#C98A4E']);
    { const m = chunkOf(-920, 640); neon(m, 'AIRPORT', -920, 9.2, 649.6, 0.22, '#22E6FF'); }
    // ---------- grass tufts and wild flowers on the hills (drawn near the player) ----------
    const near = {}; const nearChunk = (x, z) => { const ix = Math.floor(x / 120), iz = Math.floor(z / 120), k = ix + ',' + iz; if (!near[k]) { near[k] = new K.Mesh(); near[k].noShadow = true; near[k].box0 = [ix * 120, iz * 120, ix * 120 + 120, iz * 120 + 120, 150]; } return near[k]; };
    const GC = [K.hex('#4E8A34'), K.hex('#6A9A3A'), K.hex('#3E7A2E'), K.hex('#8AA448')];
    const tuft = (m, x, y, z, h) => { const c = GC[Math.floor(rnd() * 4)], a = rnd() * 3.14; for (let q = 0; q < 2; q++) { const dx = Math.cos(a + q * 1.57) * 0.35, dz = Math.sin(a + q * 1.57) * 0.35, tx = (rnd() - 0.5) * 0.2;
      m.tri([x - dx, y, z - dz], [x + dx, y, z + dz], [x + tx, y + h, z + tx], [0, 1, 0], c, MT.LEAF); m.tri([x - dx * 0.6, y, z - dz * 0.6], [x + dx * 0.6, y, z + dz * 0.6], [x - tx, y + h * 0.75, z + tx], [0, 1, 0], c, MT.LEAF); } };
    const FL = ['#FFD24A', '#FF5FA2', '#FFFFFF', '#B388FF', '#FF7043'];
    for (let k = 0; k < 9000; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 1.5, x = P.MTN.cx + Math.cos(a) * P.MTN.rx * r, z = P.MTN.cz + Math.sin(a) * P.MTN.rz * r * 1.6; if (!W.isLand(x, z) || (W.inCity(x, z) || (W.inDist && W.inDist(x, z, 12))) || rd(x, z) < 7) continue;
      const h = tY(x, z), sl = Math.abs(tY(x + 2, z) - h) + Math.abs(tY(x, z + 2) - h); if (h > 100 || sl > 1.6) continue; const m = nearChunk(x, z);
      if (rnd() < 0.85) { for (let q = 0; q < 3; q++) tuft(m, x + (rnd() - 0.5) * 1.5, tY(x, z) - 0.05, z + (rnd() - 0.5) * 1.5, 0.35 + rnd() * 0.45); } else { const c = pick(FL); for (let q = 0; q < 4; q++) { const fx = x + (rnd() - 0.5) * 1.2, fz = z + (rnd() - 0.5) * 1.2; m.box(fx, h - 0.05, fz, 0.025, 0.3, 0.025, '#3E7A2E'); m.box(fx, h + 0.25, fz, 0.12, 0.06, 0.12, c, 0.15); } } }
    Object.keys(near).forEach((k) => R.add(near[k], near[k].box0));
    // ---------- mountain work: woodcutters' camp, tree planting, a shepherd's hut ----------
    const camps = []; for (let k = 0; k < 40 && camps.length < 3; k++) { const a = rnd() * 6.283, x = P.HILLV[0] + Math.cos(a) * (120 + rnd() * 60), z = P.HILLV[1] + Math.sin(a) * (90 + rnd() * 40), h = tY(x, z); if (!W.isLand(x, z) || (W.inCity(x, z) || (W.inDist && W.inDist(x, z, 12))) || rd(x, z) < 14 || h < 6 || Math.abs(tY(x + 8, z) - h) + Math.abs(tY(x, z + 8) - h) > 4 || camps.some((c) => Math.hypot(c[0] - x, c[1] - z) < 60)) continue; camps.push([x, z, h]); }
    camps.forEach((c, i) => { const [x, z, h] = c, m = chunkOf(x, z);
      if (i === 0) { put(m, h, (t) => { for (let r = 0; r < 3; r++) for (let q = 0; q < 6 - r; q++) t.cyl(x - 2.5 + q * 0.5 + r * 0.25, 0.25 + r * 0.42, z, 0.22, 0.22, 3.2, 8, '#8A5A30', MT.BARK, [1.5708, 0, 0]); for (let q = 0; q < 5; q++) { const sx = x + 4 + (q % 3) * 2.2, sz = z - 2 + Math.floor(q / 3) * 3; t.cyl(sx, 0, sz, 0.35, 0.35, 0.5, 9, '#6A4A30', MT.BARK); t.cyl(sx, 0.5, sz, 0.33, 0.33, 0.02, 9, '#C9A070'); }
          t.box(x + 4, 0.5, z - 2, 0.06, 0.7, 0.06, '#6A4426', 0, [0.4, 0, 0]); t.box(x + 4, 1.12, z - 1.75, 0.22, 0.14, 0.04, '#8A8A92', MT.CHROME); t.box(x - 5, 0, z + 3, 2.4, 0.5, 1.4, '#7A5030'); [-1, 1].forEach((sd) => t.cyl(x - 5 + sd * 1.25, 0.45, z + 3, 0.45, 0.45, 0.08, 10, '#5A3A1E', 0, [0, 0, 1.5708])); t.box(x - 5, 0.55, z + 3, 2.2, 0.5, 1.2, '#8A5A30'); });
        col(x - 3, z - 1.8, x + 0.5, z + 1.8); W.zones.push([x - 6, z - 6, x + 9, z + 6, 'hill']); W.POI.push(['WOODCUTTERS', x, z, '#8A5A30']); }
      else if (i === 1) { put(m, h, (t) => { for (let r = 0; r < 4; r++) for (let q = 0; q < 8; q++) { const sx = x - 10 + q * 2.6, sz = z - 5 + r * 3.2; t.cyl(sx, 0, sz, 0.05, 0.04, 0.6, 5, '#6A4A30'); t.cyl(sx, 0.4, sz, 0.35, 0.05, 0.9, 7, '#4E8A34', MT.LEAF); t.cyl(sx, 0, sz, 0.45, 0.45, 0.05, 8, '#5A4030'); }
          t.cyl(x + 12, 0, z, 0.25, 0.22, 0.4, 10, '#2A9A5A'); t.box(x + 12.3, 0.3, z, 0.25, 0.04, 0.04, '#2A9A5A'); t.box(x + 13, 0, z + 2, 0.8, 0.6, 0.8, '#C8A040'); }); W.zones.push([x - 11, z - 6, x + 11, z + 6, 'farm']); W.POI.push(['TREE PLANTING', x, z, '#4E8A34']); }
      else { put(m, h, (t) => { t.box(x, 0, z, 4, 2.2, 3, '#7C766E', MT.TILE); W.H.gable(t, x, 2.2, z, 4, 3, '#5E6670', 0.6, 0, 0.4, '#6A4426'); t.box(x, 0, z + 1.53, 0.9, 1.7, 0.05, '#1A120C'); for (let q = 0; q < 10; q++) { const a = q / 10 * 6.28; t.box(x + 7 + Math.cos(a) * 5, 0, z + Math.sin(a) * 5, 0.12, 1.0, 0.12, '#6A4426'); } t.box(x + 7, 0.8, z - 5, 10, 0.06, 0.06, '#6A4426'); });
        col(x - 2, z - 1.5, x + 2, z + 1.5); W.zones.push([x + 2, z - 5, x + 12, z + 5, 'hill']); W.HERD_EXTRA = [['sheep', x + 7, z, 4, 6], ['goat', x + 3, z + 6, 5, 3]]; } });
    // ---------- waterfall from a rocky cliff into Crystal Lake ----------
    { const L = P.LAKE, fx = L.cx - L.rx - 10, fz = L.cz - 6, m = new K.Mesh(), b0 = tY(fx - 10, fz);
      for (let k = 0; k < 26; k++) { const a = rnd(), x = fx - 6 - rnd() * 14, z = fz - 16 + a * 32, hh = 18 + rnd() * 18 * (1 - Math.abs(a - 0.5)); m.ell(x, b0 - 2, z, 5 + rnd() * 4, hh, 4 + rnd() * 3, pick(['#7C746A', '#6A625A', '#8A8278']), 0, 8); }
      m.ell(fx - 9, b0 + 30, fz, 9, 5, 10, '#5E7A44', MT.LEAF, 9); for (let k = 0; k < 8; k++) m.cyl(fx - 12 + rnd() * 8, b0 + 31, fz - 6 + rnd() * 12, 0.25, 0.15, 3, 6, '#5A4030', MT.BARK);
      for (let k = 0; k < 6; k++) W.H.pine(m, fx - 16 - rnd() * 10, fz - 14 + rnd() * 28, 9 + rnd() * 5);
      const top = b0 + 31, bot = -3.0;
      m.box(fx - 1.6, bot, fz, 0.4, top - bot, 5.5, '#9AC8E8', MT.FALL); m.box(fx - 0.9, bot, fz, 0.3, (top - bot) * 0.92, 3.6, '#9AC8E8', MT.FALL);
      m.box(fx - 6, top - 0.6, fz, 9, 0.5, 5, '#9AC8E8', MT.WATER);
      for (let k = 0; k < 14; k++) m.ell(fx + rnd() * 5, bot + 0.2 + rnd() * 1.6, fz - 4 + rnd() * 8, 1 + rnd() * 1.5, 0.6 + rnd() * 1.2, 1 + rnd() * 1.5, '#F4FAFF', 0.35, 7);
      m.ell(fx + 3, bot + 0.05, fz, 7, 0.08, 6, '#E8F4FF', 0.3, 12);
      R.add(m, [fx - 40, fz - 40, fx + 20, fz + 40, 700]); W.FALLS = [fx, fz]; W.POI.push(['WATERFALL', fx, fz, '#4FC3F7']);
      for (let k = 0; k < 20; k++) { const xx = fx - 8 - rnd() * 14, zz = fz - 16 + rnd() * 32; if (!W.blocked(xx, zz, 0)) col(xx - 2, zz - 2, xx + 2, zz + 2); } }
    Object.keys(far).forEach((k) => R.add(far[k], far[k].box0));
    // ---------- herds ----------
    const [hx, hz] = P.HILLV, [vx, vz] = P.SANDV, [cx, cz] = P.COVE;
    W.HERDS = [['sheep', hx - 50, hz + 40, 16, 14], ['goat', hx - 30, hz + 48, 10, 6], ['hen', hx, hz, 24, 10], ['cow', hx - 60, hz - 54, 6, 3],
      ['goat', vx + 20, vz + 15, 22, 8], ['camel', vx - 40, vz + 75, 18, 4], ['hen', vx, vz, 28, 8], ['camel', P.OASIS.cx + 40, P.OASIS.cz, 15, 3],
      ['hen', cx, cz, 30, 8], ['goat', cx + 30, cz - 22, 10, 3], ['cow', vx + 100, vz + 30, 12, 3], ['sheep', -1300, -300, 20, 10]].concat(W.HERD_EXTRA || []).filter((h) => W.isLand(h[1], h[2]));
  };
})();
