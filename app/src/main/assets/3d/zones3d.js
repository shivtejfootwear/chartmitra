// South Side (industrial yard + army base), the submarine, Stonebrook village, snow camp on the peaks, jungle by the lake.
// Models: Shuriken Studio military / winter kits, the user's helicopters, APC and submarine, jungle and duck-pond sets
// (tools/build_props4.py) and the CC0 Quaternius medieval houses (kit3d.js). Runs right after districts3d.js.
(function () {
  const K = window.KM3D, MT = K.MAT, W = window.NC;
  let seed = 9191; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const PR = () => window.NCProps, KT = () => window.NCKit && NCKit.has('house_a') ? NCKit : null;
  // static model with a square-ish collider (shrunk a bit so you can walk close)
  function prop(chunkOf, n, x, y, z, yaw, s, col) {
    const pr = PR(); if (!pr || !pr.has(n) && !pr.meta[n]) return null; const m = chunkOf(x, z); pr.intoKit(m, n, x, y, z, yaw || 0, s || 1);
    const sz = pr.meta[n] ? pr.meta[n].size : pr.size(n); if (sz && W.enterable) { const q = Math.abs(Math.round((yaw || 0) / (Math.PI / 2))) % 2; W.enterable(n, x, z, (q ? sz[2] : sz[0]) * (s || 1) * 0.42, (q ? sz[0] : sz[2]) * (s || 1) * 0.42, yaw || 0, sz[1]); }
    if (col !== false && sz) { const q = Math.abs(Math.round((yaw || 0) / (Math.PI / 2))) % 2, hw = (q ? sz[2] : sz[0]) * (s || 1) * 0.42, hd = (q ? sz[0] : sz[2]) * (s || 1) * 0.42; W.colliders.push([x - hw, z - hd, x + hw, z + hd]); }
    return sz;
  }
  function road(x, zFrom, zTo) { let hz = null; (W.routes || []).forEach((r) => r.pts.forEach((p) => { if (Math.abs(p[0] - x) < 8 && p[2] > 560 && p[2] < zFrom && (hz === null || p[2] < hz)) hz = p[2]; })); if (hz !== null) W.EXTRA_STRIPS.push([x, hz + 3, zTo]); }
  // chain-link fence with posts, three wires and a barbed top; gaps are [from, to] along the run
  function fence(chunkOf, ax, az, bx, bz, gaps) {
    const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, yaw = Math.atan2(dx, dz);
    for (let t = 0; t < L; t += 3) { if ((gaps || []).some((g) => t > g[0] && t < g[1])) continue; const x = ax + dx * t, z = az + dz * t, m = chunkOf(x, z), tl = Math.min(3, L - t);
      m.box(x, 0, z, 0.12, 2.6, 0.12, '#7C8288', MT.CHROME); m.box(x + dx * tl / 2, 0.15, z + dz * tl / 2, 0.03, 2.2, tl, '#9AA0A6', 0, [0, yaw, 0]);
      m.box(x + dx * tl / 2, 2.55, z + dz * tl / 2, 0.06, 0.06, tl, '#5E646A', MT.CHROME, [0, yaw, 0]); m.box(x + dx * tl / 2, 2.85, z + dz * tl / 2, 0.05, 0.05, tl, '#5E646A', MT.CHROME, [0, yaw, 0]); }
    const cuts = [0].concat(...(gaps || [])).concat([L]);
    for (let i = 0; i < cuts.length; i += 2) { const t0 = cuts[i], t1 = cuts[i + 1]; if (t1 - t0 < 0.5) continue; const x0 = ax + dx * t0, z0 = az + dz * t0, x1 = ax + dx * t1, z1 = az + dz * t1;
      W.colliders.push([Math.min(x0, x1) - 0.25, Math.min(z0, z1) - 0.25, Math.max(x0, x1) + 0.25, Math.max(z0, z1) + 0.25]); }
  }
  function warehouse(chunkOf, x, z, w, d, h, col) {
    const m = chunkOf(x, z); m.box(x, 0, z, w, h, d, col, MT.METAL); m.box(x, h, z, w + 0.6, 0.5, d + 0.6, '#5A5E64', MT.METAL);
    for (let k = -w / 2 + 1; k < w / 2; k += 1.2) { m.box(x + k, 0.2, z + d / 2 + 0.02, 0.08, h - 0.4, 0.05, '#6E747A'); m.box(x + k, 0.2, z - d / 2 - 0.02, 0.08, h - 0.4, 0.05, '#6E747A'); }
    for (let k = 0; k < 3; k++) { const dx = x - w / 2 + w * (k + 0.5) / 3; m.box(dx, 0, z + d / 2 + 0.06, 4.2, 4.6, 0.1, '#B8BDC2', MT.METAL); for (let r = 0.3; r < 4.6; r += 0.35) m.box(dx, r, z + d / 2 + 0.12, 4.2, 0.04, 0.04, '#8E9398'); m.box(dx, 4.7, z + d / 2 + 0.2, 4.6, 0.4, 0.3, '#3A3E44'); }
    m.box(x - w / 2 + 2.5, h - 2.2, z + d / 2 + 0.1, 3.6, 1, 0.06, '#FFD24A', 0.6); W.colliders.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); if (W.enterable) W.enterable('warehouse', x, z, w / 2, d / 2, 0, h);
  }
  function containers(chunkOf, x, z, n) { const cs = ['#C0392B', '#2E86C1', '#28B463', '#D68910', '#7D3C98', '#566573']; const m = chunkOf(x, z);
    for (let i = 0; i < n; i++) for (let l = 0; l < 1 + (i % 3 === 0 ? 1 : 0) + (i % 4 === 1 ? 1 : 0); l++) { const cx = x + i * 2.6, c = cs[(i * 7 + l * 3) % cs.length];
      m.box(cx, l * 2.6, z, 2.44, 2.59, 6.06, c, MT.METAL); for (let k = -1; k <= 1; k += 0.25) m.box(cx + 1.23, l * 2.6 + 0.15, z + k * 2.9, 0.04, 2.3, 0.08, '#3A3E44'); }
    W.colliders.push([x - 1.3, z - 3.1, x + (n - 1) * 2.6 + 1.3, z + 3.1]); }
  function petrol(chunkOf, x, z) { const m = chunkOf(x, z);
    m.plane(x - 12, z - 9, x + 12, z + 9, 0.06, '#3A3D45', MT.ROAD); m.box(x, 5.2, z, 18, 0.7, 10, '#F2F2F2'); m.box(x, 5.2, z + 5.02, 18, 0.7, 0.05, '#1E9E5A', 0.5); m.box(x, 5.2, z - 5.02, 18, 0.7, 0.05, '#1E9E5A', 0.5);
    [-5, 5].forEach((px) => { m.box(x + px, 0, z, 0.5, 5.2, 0.5, '#D8D8D8', MT.CHROME); m.box(x + px, 0.06, z, 1.6, 0.25, 5, '#C8C4BC'); [-1.4, 1.4].forEach((pz) => { m.box(x + px, 0.3, z + pz, 0.8, 1.7, 0.55, '#1E9E5A'); m.box(x + px, 1.3, z + pz + 0.29, 0.6, 0.35, 0.02, '#9EF0FF', 0.8); m.box(x + px + 0.42, 0.8, z + pz, 0.06, 0.6, 0.06, '#222'); }); });
    m.box(x, 4.8, z, 17, 0.06, 9, '#FFF6D8', 0.9); m.box(x, 0, z - 14, 8, 3.4, 5, '#E8E4DA'); m.box(x, 3.4, z - 14, 8.6, 0.3, 5.6, '#1E9E5A'); m.box(x, 0.4, z - 11.48, 5, 2.2, 0.05, '#BFD8EE', MT.GLASS);
    m.box(x + 11, 0, z - 8, 0.4, 7, 0.4, '#9AA0A8', MT.CHROME); m.box(x + 11, 7, z - 8, 2.6, 2.2, 0.4, '#1E9E5A', 0.3); m.box(x + 11, 7.6, z - 7.78, 2, 1, 0.02, '#FFD24A', 0.8);
    W.colliders.push([x - 4, z - 16.5, x + 4, z - 11.5], [x - 5.8, z - 2.6, x - 4.2, z + 2.6], [x + 4.2, z - 2.6, x + 5.8, z + 2.6]); W.PETROL = (W.PETROL || []).concat([[x, z]]); }
  function pad(m, x, y, z, r) { m.cyl(x, y, z, r, r, 0.1, 24, '#3A3D42'); m.cyl(x, y + 0.1, z, r * 0.88, r * 0.88, 0.02, 24, '#F2F2F2', 0.3); m.cyl(x, y + 0.11, z, r * 0.8, r * 0.8, 0.02, 24, '#3A3D42');
    m.box(x - r * 0.25, y + 0.13, z, r * 0.1, 0.02, r * 0.7, '#F2F2F2', 0.3); m.box(x + r * 0.25, y + 0.13, z, r * 0.1, 0.02, r * 0.7, '#F2F2F2', 0.3); m.box(x, y + 0.13, z, r * 0.4, 0.02, r * 0.1, '#F2F2F2', 0.3); }

  function southSide(R, chunkOf) {
    const D = W.DISTRICTS.find((q) => q.id === 'south'); if (!D) return; const r = D.rect, cx = (r[0] + r[2]) / 2, cz = (r[1] + r[3]) / 2;
    chunkOf(cx, cz).box(cx, -0.1, cz, r[2] - r[0], 0.13, r[3] - r[1], '#8E8A82', MT.TILE, null, '#A8A49C');
    // ---- industrial yard (west)
    warehouse(chunkOf, -320, 645, 24, 15, 9, '#7E8A96'); warehouse(chunkOf, -291, 645, 24, 15, 9, '#9A8670'); warehouse(chunkOf, -262, 645, 24, 15, 10, '#6F8C7A');
    petrol(chunkOf, -228, 628); road(-280, 640, 630); road(-228, 640, 620);
    containers(chunkOf, -334, 676, 12); containers(chunkOf, -296, 676, 10); containers(chunkOf, -262, 680, 6);
    W.DIST_PARK = (W.DIST_PARK || []).concat([[-318, 664, Math.PI / 2, 'truck'], [-300, 664, Math.PI / 2, 'truck_with_trailer'], [-270, 664, Math.PI / 2, 'van'], [-236, 612, Math.PI / 2, 'pickup']]);
    // ---- army base (east): fence, gate, buildings, parked armour and helicopters
    const bx0 = -207, bx1 = 22, bz0 = 612, bz1 = 689;
    fence(chunkOf, bx0, bz0, bx1, bz0, [[-95 - bx0 - 6, -95 - bx0 + 6]]); fence(chunkOf, bx1, bz0, bx1, bz1); fence(chunkOf, bx1, bz1, bx0, bz1); fence(chunkOf, bx0, bz1, bx0, bz0);
    road(-95, 640, 650);
    const P = (n, x, z, yaw, col) => prop(chunkOf, n, x, 0.03, z, yaw, 1, col);
    P('mb_military_base_checkpoint', -95, 622, Math.PI / 2, false); P('mb_military_base_barriers', -110, 616, 0); P('mb_military_base_barriers', -80, 616, 0);
    P('mb_army_command_hq', -160, 642, 0); P('mb_army_barracks_block', -186, 672, 0); P('mb_army_barracks_block', -160, 674, 0); P('mb_army_mess_hall', -132, 668, 0); P('mb_base_armory', -132, 638, 0);
    P('mb_military_aircraft_hangar', -58, 656, 0); P('mb_military_aircraft_hangar', -26, 656, 0); P('mb_radar_station_outpost', -100, 676, 0); P('mb_earth_mound_bunker', -80, 680, 0);
    P('mb_field_hospital_tent', -191, 640, 0); P('mb_army_command_tent_camp', -180, 622, 0); P('mb_military_shooting_range', -45, 624, Math.PI / 2); P('mb_army_obstacle_course', -20, 626, 0);
    P('mb_military_supply_crates', -42, 680, 0.3); P('mb_military_supply_crates', -12, 682, 1.2); P('mb_military_supply_crates', -146, 686, 0);
    [[bx0 + 4, bz0 + 4], [bx1 - 4, bz0 + 4], [bx0 + 4, bz1 - 4], [bx1 - 4, bz1 - 4]].forEach((p) => P('mb_sandbagged_lookout_tower', p[0], p[1], 0));
    for (let x = bx0 + 30; x < bx1 - 10; x += 48) { P('mb_fence_floodlight_pole', x, bz0 + 1.2, 0, false); P('mb_fence_floodlight_pole', x + 20, bz1 - 1.2, Math.PI, false); }
    // vehicle park
    // these are real vehicles now (play.js spawns them from W.PARK_HEAVY) - get in and drive / fly them
    const PH = (k, x, z, yaw, y) => { W.PARK_HEAVY = (W.PARK_HEAVY || []).concat([[k, x, z, yaw, y == null ? 0.03 : y]]); };
    [['tank', -116], ['tank', -107], ['apc_army', -98], ['apc_army', -90], ['apc_tex', -82]].forEach((q) => PH(q[0], q[1], 634, 0));
    [['truck_army', -114], ['truck_army', -105], ['car_army', -96], ['car_army', -89]].forEach((q) => PH(q[0], q[1], 652, Math.PI));
    // helipads with helicopters
    const m = chunkOf(6, 650); [[6, 626], [6, 649], [6, 672]].forEach((p) => pad(m, p[0], 0.03, p[1], 8.6));
    PH('heli_army', 6, 626, Math.PI / 2); PH('heli_attack', 6, 649, Math.PI / 2); PH('heli_transport2', 6, 672, Math.PI / 2);
    P('mb_sand_sandbagwall_straight', -6, 615, 0, false); P('mb_sand_sandbagwall_curved', 17, 615, 0, false); P('mb_sand_sandbagwall_corner', -6, 686, 0, false);
    W.ARMY_BASE = [bx0, bz0, bx1, bz1]; W.SPOTS = (W.SPOTS || []).concat([['ARMY BASE', -95, 610], ['INDUSTRIAL YARD', -290, 625], ['PETROL PUMP', -228, 612]]);
    // submarine moored off the south shore
    const pr = PR(); if (pr && pr.has('submarine')) { pr.into(chunkOf(-40, 796), 'submarine', -40, W.WATER_SEA - 3.6, 796, Math.PI / 2, 1); W.SUB = [-40, 796]; }
  }
  // Stonebrook: medieval cottages round a well on flattened ground west of the city
  function village(R, chunkOf) {
    const D = W.DISTRICTS.find((q) => q.id === 'village'), kt = KT(); if (!D || !kt) return; const r = D.rect, cx = (r[0] + r[2]) / 2, cz = (r[1] + r[3]) / 2, m = chunkOf(cx, cz);
    m.cyl(cx, 0, cz, 1.6, 1.6, 0.9, 14, '#8A8478'); m.cyl(cx, 0.9, cz, 1.3, 1.3, 0.02, 14, '#2A4A6A', 0.2); m.box(cx - 1.2, 0, cz, 0.15, 2.4, 0.15, '#6A4A2A'); m.box(cx + 1.2, 0, cz, 0.15, 2.4, 0.15, '#6A4A2A'); m.box(cx, 2.3, cz, 3, 0.5, 2.2, '#7A3A22', 0, [0, 0, 0]);
    W.colliders.push([cx - 1.7, cz - 1.7, cx + 1.7, cz + 1.7]);
    const names = ['house_a', 'house_b', 'house_c', 'house_d'];
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.2, rr = 19 + (k % 2) * 5, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr, n = names[k % 4]; if (!kt.has(n)) continue;
      const b = kt.box(n), yaw = Math.atan2(cx - x, cz - z), c = Math.cos(yaw), s = Math.sin(yaw), mx = (b[0] + b[2]) / 2, mz = (b[1] + b[3]) / 2; kt.add(n, x - (mx * c + mz * s), 0, z - (-mx * s + mz * c), yaw);
      const w = Math.max(b[2] - b[0], b[3] - b[1]) * 0.45; W.colliders.push([x - w, z - w, x + w, z + w]); if (W.enterable) { const sn = Math.round(Math.sin(yaw) * 2) / 2; W.bldgs.push({ type: k % 3 ? 'cabin' : 'hut', region: 'village', cx: x, cz: z, w: w * 2, d: w * 2, h: 7, door: [x + Math.sin(yaw) * (w + 1), z + Math.cos(yaw) * (w + 1)], exit: [x + Math.sin(yaw) * (w + 1.6), z + Math.cos(yaw) * (w + 1.6)], exitYaw: yaw, stairs: null, tops: [] }); } }
    for (let k = 0; k < 10; k++) { const a = rnd() * 6.28, x = cx + Math.cos(a) * 31, z = cz + Math.sin(a) * 28; m.box(x, 0, z, 1.2, 0.5, 0.9, '#C8A060'); }
    W.SPOTS = (W.SPOTS || []).concat([['STONEBROOK', cx, cz + 34]]);
  }
  // snow camp, frozen lake, animals and snowy pines high on Red Rock Mountains
  function peaks(R, chunkOf) {
    const pr = PR(); if (!pr || !pr.has('ww_tree_pine_tall') || !W.terrainY) return; const M = W.PLACES.MTN; const tops = [], trees = ['ww_tree_pine_tall', 'ww_tree_pine_bushy', 'ww_tree_pine_tall', 'ww_tree_birch_frosted', 'ww_shrub_bush_frosted_large', 'ww_snow_snowdrift_curved'];
    const slope = (x, z) => Math.hypot(W.terrainY(x + 3, z) - W.terrainY(x - 3, z), W.terrainY(x, z + 3) - W.terrainY(x, z - 3)) / 6;
    let n = 0;
    for (let x = M.cx - M.rx; x < M.cx + M.rx; x += 10) for (let z = M.cz - M.rz * 1.3; z < M.cz + M.rz * 1.3; z += 10) { const px = x + (rnd() - 0.5) * 9, pz = z + (rnd() - 0.5) * 9, h = W.terrainY(px, pz);
      if (h < 85 || W.blocked(px, pz, 1)) continue; const sl = slope(px, pz); if (h > 115 && sl < 0.7) tops.push([px, pz, h, sl]); if (sl > 1.3 || rnd() > 0.8 || n > 190) continue;
      const t = trees[Math.floor(rnd() * trees.length)]; pr.into(chunkOf(px, pz), t, px, h - 0.3, pz, rnd() * 6.28, 0.8 + rnd() * 0.5); n++; }
    tops.sort((a, b) => a[3] - b[3]); const used = [];
    const spot = (minD) => tops.find((t) => used.every((u) => Math.hypot(u[0] - t[0], u[1] - t[1]) > minD));
    [['ww_winter_campsite', 16], ['ww_frozen_winter_lake', 24], ['ww_ice_cave_entrance', 22], ['ww_frozen_stone_ruins', 20], ['ww_winter_ridge_viewpoint', 18], ['ww_ice_crystal_set', 14], ['ww_frozen_ice_tower', 26], ['ww_snowy_sledding_hill', 18],
      ['ww_low_poly_polar_bear', 8], ['ww_low_poly_winter_wolf', 6], ['ww_low_poly_winter_moose', 8], ['ww_arctic_fox_and_snowy_owl', 6], ['ww_ice_sculpture_set', 10], ['ww_low_poly_ice_throne', 10]].forEach((q, i) => {
      const t = spot(q[1] + 12); if (!t) return; used.push(t); const sz = pr.size(q[0]); prop(chunkOf, q[0], t[0], t[2] - 0.4, t[1], rnd() * 6.28, 1, sz && Math.max(sz[0], sz[2]) > 5); if (!W.SNOWCAMP) { W.SNOWCAMP = [t[0], t[1]]; W.SPOTS = (W.SPOTS || []).concat([['SNOW CAMP', t[0], t[1]]]); } });
    W._peakInfo = [n, tops.length, used.length];
  }
  // broad-leaf jungle trees and flowers round Crystal Lake and the west cove
  function jungle(R, chunkOf) {
    const pr = PR(); if (!pr || !pr.has('jg_tree_broadleaf')) return; const T = ['jg_tree_broadleaf', 'jg_tree_giantbutress', 'jg_tree_twistedvine', 'jg_tree_broadleaf'], Pl = ['jp_fern_big', 'jp_bush_orangeflowers', 'jp_bromeliads_cluster', 'jp_leaves_giant', 'jp_reeds_tall', 'jg_stump_mossy'];
    const L = W.PLACES.LAKE, C = W.PLACES.COVE;
    const ring = (cx, cz, rx, rz, nT, nP) => { for (let k = 0; k < nT + nP; k++) { const a = rnd() * 6.28, f = 1.25 + rnd() * 0.5, x = cx + Math.cos(a) * rx * f, z = cz + Math.sin(a) * rz * f; if (!W.isLand(x, z) || W.blocked(x, z, 2) || (W.inDist && W.inDist(x, z, 4)) || W.inCity(x, z)) continue;
      const y = W.terrainY(x, z) - 0.2; if (k < nT) { const n = T[k % T.length]; pr.into(chunkOf(x, z), n, x, y, z, rnd() * 6.28, 0.8 + rnd() * 0.4); W.colliders.push([x - 0.8, z - 0.8, x + 0.8, z + 0.8]); } else pr.into(chunkOf(x, z), Pl[k % Pl.length], x, y, z, rnd() * 6.28, 0.9 + rnd() * 0.4); } };
    ring(L.cx, L.cz, L.rx, L.rz, 16, 22); ring(C[0], C[1], 40, 30, 10, 12);
  }
  // emergency helipad with the air ambulance between West End and the city
  function medPad(R, chunkOf) { const pr = PR(); if (!pr || !pr.has('heli_ambulance')) return; const x = -824, z = 540, m = chunkOf(x, z); pad(m, x, 0.02, z, 9); m.box(x, 0.14, z, 1.2, 0.02, 5, '#E53935', 0.3); m.box(x, 0.14, z, 5, 0.02, 1.2, '#E53935', 0.3); W.PARK_HEAVY = (W.PARK_HEAVY || []).concat([['heli_ambulance', x, z, Math.PI / 2, 0.05]]); }

  // two parked fighter jets on the airport apron (F-16 model by Jeyhun1985, CC-BY 4.0)
  function jets(R, chunkOf) { const pr = PR(); if (!pr || !pr.has('jet')) return; [[-1062, 662], [-1042, 662]].forEach((p) => { W.PARK_HEAVY = (W.PARK_HEAVY || []).concat([['jet', p[0], p[1], Math.PI / 2, W.terrainY(p[0], p[1]) + 0.02]]); }); }
  // roadside shrubs and wild bushes along every road outside the city (light: 2-3 blobs each)
  function roadside(R, chunkOf) { let n = 0; const cols = ['#3E8A45', '#4C9A3C', '#5A8F3A', '#6E9A44'];
    (W.routes || []).forEach((r) => { let acc = 0, sd = 1; for (let i = 1; i < r.pts.length && n < 520; i++) { const a = r.pts[i - 1], b = r.pts[i]; acc += Math.hypot(b[0] - a[0], b[2] - a[2]); if (acc < 24) continue; acc = 0; sd = -sd;
      const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), off = 8.5 + rnd() * 3.5, x = b[0] + Math.cos(yaw) * off * sd, z = b[2] - Math.sin(yaw) * off * sd;
      if (!W.isLand(x, z) || W.inCity(x, z) || (W.inDist && W.inDist(x, z, 6)) || W.blocked(x, z, 1.5)) continue; const y = W.terrainY(x, z) - 0.1, s = 0.8 + rnd() * 0.7, m = chunkOf(x, z), c = cols[Math.floor(rnd() * 4)];
      m.ell(x, y + 0.45 * s, z, 0.9 * s, 0.6 * s, 0.9 * s, c, K.MAT.LEAF, 4); m.ell(x + 0.6 * s, y + 0.35 * s, z + 0.2 * s, 0.6 * s, 0.45 * s, 0.6 * s, cols[(Math.floor(rnd() * 4) + 1) % 4], K.MAT.LEAF, 4); if (rnd() < 0.4) m.ell(x - 0.5 * s, y + 0.3 * s, z - 0.3 * s, 0.5 * s, 0.4 * s, 0.5 * s, c, K.MAT.LEAF, 4); n++; } }); W._shrubs = n; }
  // Kenney Car Kit street dressing (CC0): roadworks cones, crash debris, and service vehicles parked where they belong
  function kenneyStreet(R, chunkOf) {
    const pr = PR(); if (!pr || !pr.has('st_cone')) return;
    const DEB = ['st_debris_tire', 'st_debris_door', 'st_debris_bumper', 'st_debris_spoiler_a', 'st_debris_plate_a', 'st_debris_drivetrain'];
    let sets = 0;
    (W.routes || []).forEach((r) => { let acc = 0;
      for (let i = 2; i < r.pts.length - 2 && sets < 26; i++) { const a = r.pts[i - 1], b = r.pts[i];
        acc += Math.hypot(b[0] - a[0], b[2] - a[2]); if (acc < 240) continue; acc = 0; if (rnd() < 0.45) continue;
        const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), sd = rnd() < 0.5 ? 1 : -1, off = 4.6 + rnd() * 1.4;
        const bx = b[0] + Math.cos(yaw) * off * sd, bz = b[2] - Math.sin(yaw) * off * sd;
        if (!W.isLand(bx, bz) || W.blocked(bx, bz, 1.2)) continue;
        sets++; const m = chunkOf(bx, bz);
        for (let k = 0; k < 4; k++) { const t = (k - 1.5) * 2.6, x = bx + Math.sin(yaw) * t, z = bz + Math.cos(yaw) * t;
          pr.into(m, rnd() < 0.25 ? 'st_cone_flat' : 'st_cone', x, W.terrainY(x, z) + 0.02, z, rnd() * 6.28, 0.9 + rnd() * 0.3); }
        if (rnd() < 0.55) { const x = bx + Math.cos(yaw) * 1.6 * sd, z = bz - Math.sin(yaw) * 1.6 * sd;
          pr.into(m, DEB[Math.floor(rnd() * DEB.length)], x, W.terrainY(x, z) + 0.03, z, rnd() * 6.28, 1); }
        if (rnd() < 0.3) pr.into(m, 'st_box', bx + Math.cos(yaw) * 2.4 * sd, W.terrainY(bx, bz) + 0.02, bz - Math.sin(yaw) * 2.4 * sd, rnd() * 6.28, 1);
      } });
    const has = (k) => (window.NCVeh && NCVeh.has(k)) ? k : null;
    const SP = [[-824, 552, 0, 'k_ambulance'], [-806, 540, Math.PI / 2, 'k_ambulance'],
      [-318, 646, Math.PI / 2, 'k_garbage'], [-300, 646, Math.PI / 2, 'k_truck'], [-282, 646, Math.PI / 2, 'k_truck_flat'],
      [-254, 646, Math.PI / 2, 'k_delivery'], [-236, 646, Math.PI / 2, 'k_delivery_flat'], [-218, 646, Math.PI / 2, 'k_firetruck'],
      [-336, 612, -Math.PI / 2, 'k_van'], [-354, 612, -Math.PI / 2, 'k_suv']];
    const park = SP.filter((q) => has(q[3])).filter((q) => W.isLand(q[0], q[1]));
    if (park.length) W.DIST_PARK = (W.DIST_PARK || []).concat(park);
    const vs = (W.SPOTS || []).find((q) => q[0] === 'STONEBROOK');
    if (vs) { const T = [['k_tractor', 16, 4], ['k_tractor_shovel', 24, -10]].filter((q) => has(q[0]));
      W.DIST_PARK = (W.DIST_PARK || []).concat(T.map((q) => [vs[1] + q[1], vs[2] + q[2], rnd() * 6.28, q[0]]).filter((q) => W.isLand(q[0], q[1]) && !W.blocked(q[0], q[1], 2.5))); }
  }
  const prev = W.buildDistricts;
  W.buildDistricts = function (R, chunkOf) {
    if (prev) prev(R, chunkOf);
    [southSide, village, peaks, jungle, medPad, jets, roadside, kenneyStreet].forEach((f) => { try { f(R, chunkOf); } catch (e) { console.error(e); } });
    // the parked police helicopter on the North Heights HQ roof
    if (W.HQ_PAD) W.PARK_HEAVY = (W.PARK_HEAVY || []).concat([['heli_police', W.HQ_PAD[0], W.HQ_PAD[2], Math.PI / 2, W.HQ_PAD[1] - 0.1]]);
  };
})();
