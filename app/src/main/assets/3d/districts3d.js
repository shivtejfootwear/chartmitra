// New districts on the empty grass around the city, built from CC0 Quaternius MegaKit buildings (see kit3d.js).
// Streets line up with the city's avenues so everything connects. Loaded before world2.js (terrain is flattened here).
(function () {
  const K = window.KM3D, MT = K.MAT, W = window.NC;
  let seed = 4242; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // name, rect [x0, z0, x1, z1], avenues (x), streets (z), ground colour
  W.DISTRICTS = [
    { id: 'heights', name: 'NORTH HEIGHTS', rect: [-252, -634, 12, -426], cols: [-240, -180, -120, -60, 0], rows: [-488, -556, -622], top: -426, ground: '#B4B0A8', conn: { x: -60, dir: 'N' } },
    { id: 'west', name: 'WEST END', rect: [-987, 350, -843, 560], cols: [-975, -915, -855], rows: [494, 428, 362], top: 560, ground: '#B9B2A4', conn: { x: -915, dir: 'S' } },
    // South Side: industrial yard + army base on the flat strip south of the ring road (no street grid; zones3d.js fills it)
    { id: 'south', name: 'SOUTH SIDE', rect: [-345, 610, 25, 690], ground: '#9A968E' },
    { id: 'village', name: 'STONEBROOK', rect: [-935, -360, -865, -300], green: true },
    { id: 'medpad', name: 'HELIPAD', rect: [-834, 531, -814, 549] }
  ];
  const dRect = (x, z, d) => { let best = 1e9; W.DISTRICTS.forEach((D) => { const r = D.rect, dx = Math.max(r[0] - x, 0, x - r[2]), dz = Math.max(r[1] - z, 0, z - r[3]); best = Math.min(best, Math.hypot(dx, dz)); }); return best; };
  W.distDist = dRect;
  W.inDist = (x, z, pad) => dRect(x, z) <= (pad || 0);
  W.inPaved = (x, z, pad) => W.DISTRICTS.some((D) => !D.green && x >= D.rect[0] - pad && x <= D.rect[2] + pad && z >= D.rect[1] - pad && z <= D.rect[3] + pad);
  W.distAt = (x, z) => W.DISTRICTS.find((D) => x >= D.rect[0] && x <= D.rect[2] && z >= D.rect[1] && z <= D.rect[3]) || null;
  // textured street grids for roads3d.js
  W.EXTRA_GRIDS = W.DISTRICTS.filter((D) => D.cols).map((D) => ({ cols: D.cols, rows: D.rows, xA: D.cols[0] - 6, xB: D.cols[D.cols.length - 1] + 6, zA: D.rows[D.rows.length - 1] - 6, zB: D.top }));
  W.EXTRA_STRIPS = [];
  const KT = () => window.NCKit && NCKit.has('tower_glass') ? NCKit : null;
  // one building in a lot: picks a prefab that fits w x d, turns it to face 'face' (yaw), adds collider
  function put(m, name, cx, cz, yaw) {
    const kt = KT(); if (!kt || !kt.has(name)) return false; const b = kt.box(name), c = Math.cos(yaw), s = Math.sin(yaw);
    // centre the footprint on cx,cz
    const mx = (b[0] + b[2]) / 2, mz = (b[1] + b[3]) / 2, ox = mx * c + mz * s, oz = -mx * s + mz * c;
    kt.add(name, cx - ox, 0.16, cz - oz, yaw);
    const w = b[2] - b[0], d = b[3] - b[1], q = Math.abs(Math.round(yaw / (Math.PI / 2))) % 2, hw = (q ? d : w) / 2, hd = (q ? w : d) / 2;
    W.colliders.push([cx - hw, cz - hd, cx + hw, cz + hd]);
    W.enterable(name, cx, cz, hw, hd, yaw, 0.16 + b[4]);
    return [hw * 2, hd * 2, b[4]];
  }
  function helipad(m, x, y, z) { m.cyl(x, y, z, 5.2, 5.2, 0.12, 24, '#2E3138'); m.cyl(x, y + 0.12, z, 4.6, 4.6, 0.02, 24, '#F2F2F2', 0.4); m.cyl(x, y + 0.13, z, 4.2, 4.2, 0.02, 24, '#3A3D45');
    m.box(x - 1.3, y + 0.15, z, 0.5, 0.02, 3.6, '#FFD24A', 0.3); m.box(x + 1.3, y + 0.15, z, 0.5, 0.02, 3.6, '#FFD24A', 0.3); m.box(x, y + 0.15, z, 2.1, 0.02, 0.5, '#FFD24A', 0.3);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; m.box(x + Math.cos(a) * 5, y + 0.15, z + Math.sin(a) * 5, 0.3, 0.12, 0.3, k % 2 ? '#4FA2FF' : '#FF4F4F', 1.0); } }
  // every kit building gets a door you can walk into; it opens one of the furnished interiors (city.js W.INT)
  const KTYPE = { tower_glass: 'office', tower_office: 'office', tower_slim: 'hotel', office_low: 'office', brick_mid: 'home', brick_wide: 'shop', brick_small: 'home', police_hq: 'office', bld_large: 'hotel', bld_medium: 'home', bld_small: 'home',
    house_a: 'cabin', house_b: 'cabin', house_c: 'hut', house_d: 'cabin', mb_army_command_hq: 'office', mb_army_barracks_block: 'home', mb_army_mess_hall: 'bar', mb_base_armory: 'gunshop', mb_military_aircraft_hangar: 'gym', warehouse: 'shop' };
  W.enterable = function (name, cx, cz, hw, hd, yaw, h) { const type = KTYPE[name]; if (!type) return; const q = Math.abs(Math.round(yaw / (Math.PI / 2))) % 2, ext = (q ? hw : hd) + 1.0, fx = Math.round(Math.sin(yaw)), fz = Math.round(Math.cos(yaw));
    const door = [cx + fx * ext, cz + fz * ext]; W.bldgs.push({ type, region: 'city', cx, cz, w: hw * 2, d: hd * 2, h: h || 8, door, exit: [door[0] + fx * 0.6, door[1] + fz * 0.6], exitYaw: Math.atan2(fx, fz), stairs: null, tops: [], kit: name }); };
  const PR = () => window.NCProps;
  // West End: bus stand, market, homes, car park and a duck-pond park. j = 0 is the row by the ring road.
  function westBlock(m, i, j, x0, z0, x1, z1, cx, cz, w, d, deco) {
    const pr = PR(), park = (a) => { W.DIST_PARK = (W.DIST_PARK || []).concat(a); };
    const homes = ['brick_small', 'bld_small', 'brick_mid', 'bld_medium', 'brick_wide'];
    if (i === 0 && j === 0) { // bus stand: platform, shelters, two buses
      m.plane(x0 + 1, z0 + 1, x1 - 1, z1 - 1, 0.17, '#3A3D45', MT.ROAD);
      for (let k = 0; k < 3; k++) { const sx = x0 + 8 + k * 12, sz = z1 - 4; m.box(sx, 0.17, sz, 8, 0.25, 3, '#B8B4AA'); m.box(sx, 2.9, sz - 0.6, 8.6, 0.12, 3.4, '#2E6FB8', 0.2);
        m.box(sx - 4, 0.4, sz - 1.4, 0.12, 2.5, 0.12, '#9AA0A8', MT.CHROME); m.box(sx + 4, 0.4, sz - 1.4, 0.12, 2.5, 0.12, '#9AA0A8', MT.CHROME); m.box(sx, 0.4, sz - 1.9, 7.6, 2.4, 0.06, '#BFD8EE', MT.GLASS); m.box(sx, 0.6, sz - 1.2, 6, 0.12, 0.6, '#7A5C40'); }
      m.box(cx, 0.17, z0 + 6, w - 6, 0.2, 2.4, '#B8B4AA'); park([[cx - 6, z0 + 11, Math.PI / 2, 'bus'], [cx + 8, z1 - 12, -Math.PI / 2, 'bus'], [x0 + 6, z0 + 4, 0, 'taxi'], [x0 + 10, z0 + 4, 0, 'taxi']]);
      W.WEST_SIGNS = (W.WEST_SIGNS || []).concat([['BUS STAND', cx, z1 + 1]]); return;
    }
    if (i === 1 && j === 0) { // market: rows of stalls with coloured awnings, shops behind
      const cols = ['#E53935', '#FFB300', '#43A047', '#1E88E5', '#8E24AA', '#FB8C00'];
      for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const sx = x0 + 4 + k * ((w - 8) / 5.5), sz = z1 - 5 - r * 9, c = cols[(k + r) % cols.length];
        m.box(sx, 0.17, sz, 3.4, 0.9, 2.2, '#8A6A48'); m.box(sx, 2.3, sz + 0.3, 3.8, 0.1, 2.8, c, 0, [0.18, 0, 0]);
        m.box(sx - 1.7, 0.17, sz + 1.2, 0.08, 2.2, 0.08, '#555'); m.box(sx + 1.7, 0.17, sz + 1.2, 0.08, 2.2, 0.08, '#555');
        for (let f = 0; f < 4; f++) m.ball(sx - 1.2 + f * 0.8, 1.15, sz, 0.22, ['#F4511E', '#FDD835', '#7CB342', '#D81B60'][(f + k) % 4]); }
      W.colliders.push([x0 + 1, z1 - 25, x1 - 1, z1 - 3.5]);
      put(m, 'brick_small', x0 + w * 0.27, z0 + 6, Math.PI); put(m, 'bld_small', x1 - w * 0.27, z0 + 6, Math.PI);
      W.WEST_SIGNS = (W.WEST_SIGNS || []).concat([['MARKET', cx, z1 + 1]]); return;
    }
    if (i === 1 && j === 1) { // car park
      m.plane(x0 + 1, z0 + 1, x1 - 1, z1 - 1, 0.17, '#3A3D45', MT.ROAD); const keys = ['sedan', 'hatchback', 'suv', 'pickup', 'estate', 'coupe', 'van', 'saloon'], a = [];
      for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) { const px = x0 + 4 + k * 5.2, pz = r ? z0 + 7 : z1 - 7; m.box(px + 2.6, 0.175, pz, 0.12, 0.01, 5.6, '#F2F2F2', 0.2); if ((k + r) % 3 !== 1) a.push([px, pz, r ? 0 : Math.PI, keys[(k * 3 + r) % keys.length]]); }
      park(a); return;
    }
    if (i === 1 && j === 2) { // park with the duck pond
      m.box(cx, 0.16, cz, w, 0.04, d, '#6FA04A'); if (pr && pr.has('duck_pond')) { pr.into(m, 'duck_pond', cx, 0.18, cz, 0, 1); W.colliders.push([cx - 5, cz - 5, cx + 5, cz + 5]); }
      ['jp_fern_big', 'jp_bush_orangeflowers', 'jp_bromeliads_cluster', 'jp_reeds_tall', 'jp_leaves_giant'].forEach((n, k) => { if (pr && pr.has(n)) for (let q = 0; q < 2; q++) { const a = k * 1.26 + q * 3.1; pr.into(m, n, cx + Math.cos(a) * 13, 0.18, cz + Math.sin(a) * 13, a, 1); } });
      if (pr && pr.has('jg_tree_broadleaf')) { [[x0 + 3, z0 + 3], [x1 - 3, z0 + 3], [x0 + 3, z1 - 3], [x1 - 3, z1 - 3]].forEach((p, k) => { pr.into(m, k % 2 ? 'jg_tree_broadleaf' : 'jg_tree_twistedvine', p[0], 0.18, p[1], k, 0.75); W.colliders.push([p[0] - 0.8, p[1] - 0.8, p[0] + 0.8, p[1] + 0.8]); }); }
      if (deco.bench) { deco.bench(m, cx - 9, cz + 9, Math.PI * 0.75); deco.bench(m, cx + 9, cz - 9, -Math.PI * 0.25); }
      W.WEST_SIGNS = (W.WEST_SIGNS || []).concat([['DUCK POND PARK', cx, z1 + 1]]); return;
    }
    // homes: four small buildings per block
    const a = homes[(i * 3 + j) % homes.length], b = homes[(i * 3 + j + 2) % homes.length];
    put(m, a, x0 + w * 0.27, cz + 4, 0); put(m, b, x1 - w * 0.27, cz + 4, 0); put(m, 'bld_small', x0 + w * 0.27, z0 + 5, Math.PI); put(m, 'brick_small', x1 - w * 0.27, z0 + 5, Math.PI);
  }
  W.buildDistricts = function (R, chunkOf) {
    const deco = W._deco || {}, kt = KT();
    W.DISTRICTS.forEach((D) => {
      if (!D.cols) return;
      const rows = [D.top + 6].concat(D.rows); // z edges going north
      // connector: one avenue runs on to the ring highway (north for North Heights, south for West End)
      const cx0 = D.conn.x, zN = D.rows[D.rows.length - 1]; let hz = null;
      (W.routes || []).forEach((r) => r.pts.forEach((p) => { if (Math.abs(p[0] - cx0) > 6) return; if (D.conn.dir === 'N' ? p[2] < zN && (hz === null || p[2] > hz) : p[2] > D.top && (hz === null || p[2] < hz)) hz = p[2]; }));
      if (hz !== null) W.EXTRA_STRIPS.push(D.conn.dir === 'N' ? [cx0, hz + 3, zN - 6] : [cx0, D.top + 6, hz - 3]);
      for (let i = 0; i < D.cols.length - 1; i++) for (let j = 0; j < rows.length - 1; j++) {
        const x0 = D.cols[i] + 9, x1 = D.cols[i + 1] - 9, z1 = (j === 0 ? D.top : rows[j]) - 9 + (j === 0 ? 0 : 0), z0 = rows[j + 1] + 9;
        const zz1 = j === 0 ? D.top - 9 : rows[j] - 9;
        const m = chunkOf((x0 + x1) / 2, (z0 + zz1) / 2), cx = (x0 + x1) / 2, cz = (z0 + zz1) / 2, w = x1 - x0, d = zz1 - z0;
        m.box(cx, 0, cz, w + 6, 0.16, d + 6, D.ground, MT.TILE, null, '#C8C4BC');
        W.blocks.push([x0, z0, x1, zz1, D.id]);
        if (deco.lamp) { deco.lamp(m, x0 - 2.2, z0 - 2.2, Math.PI * 1.25); deco.lamp(m, x1 + 2.2, zz1 + 2.2, Math.PI * 0.25); deco.lamp(m, x0 - 2.2, zz1 + 2.2, -Math.PI * 0.25); deco.lamp(m, x1 + 2.2, z0 - 2.2, Math.PI * 0.75); }
        if (deco.trafficLight) { deco.trafficLight(m, x0 - 2.6, z0 - 1.2, Math.PI); deco.trafficLight(m, x1 + 2.6, zz1 + 1.2, 0); }
        for (let t = x0 + 4; t < x1 - 2; t += 9) { if (deco.bush) deco.bush(m, t, zz1 + 1.6, 1.1); }
        if (!kt) continue;
        if (D.id === 'west') { westBlock(m, i, j, x0, z0, x1, zz1, cx, cz, w, d, deco); continue; }
        if (i === 2 && j === 1) { // police HQ with a helipad on the roof, cars out front
          const r = put(m, 'police_hq', cx, cz + 4, 0); if (r) { helipad(m, cx + 3, 0.16 + r[2] + 0.05, cz + 4); W.HQ_PAD = [cx + 3, 0.16 + r[2] + 0.2, cz + 4]; }
          m.plane(x0 + 1, zz1 - 7, x1 - 1, zz1 - 0.5, 0.17, '#3A3D45', MT.ROAD); for (let k = x0 + 3; k < x1 - 2; k += 3.2) m.box(k, 0.175, zz1 - 3.7, 0.12, 0.01, 5.6, '#F2F2F2', 0.2);
          W.DIST_PARK = (W.DIST_PARK || []).concat([[cx - 8, zz1 - 3.7, 0, 'police'], [cx - 1.6, zz1 - 3.7, 0, 'police'], [cx + 4.8, zz1 - 3.7, 0, 'police']]);
          continue;
        }
        // tall towers in the middle, offices and brick around
        const mid = i === 1 || i === 2, pool = mid ? ['tower_glass', 'tower_slim', 'tower_office', 'bld_large'] : ['bld_medium', 'office_low', 'brick_mid', 'bld_small', 'tower_office'];
        const a = pool[Math.floor(rnd() * pool.length)], b = pool[Math.floor(rnd() * pool.length)];
        // two lots side by side along x, both facing the street to the south (+z)
        put(m, a, x0 + w * 0.27, cz + 2, 0); put(m, b, x1 - w * 0.27, cz - 2, Math.PI);
        if (deco.bench) deco.bench(m, cx, zz1 + 1.6, Math.PI);
      }
    });
  };
})();
