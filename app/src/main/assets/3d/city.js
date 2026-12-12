// Neon City world: big map with city grid, ocean drive, beach, ocean, bridge and island.
(function () {
  const K = window.KM3D;
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const W = window.NC = {};
  W.WATER_Y = -1.1;
  W.XR = [-300, -240, -180, -120, -60, 0, 60]; W.ZR = [-300, -240, -180, -120, -60, 0, 60, 120, 180, 240, 300];
  W.OCEAN_X = 105; // ocean drive road
  W.IXR = [300, 370]; W.IZR = [-120, -60, 0, 60, 120];
  W.isLand = function (x, z) {
    if (x >= -330 && x <= 150 && z >= -330 && z <= 330) return true;
    if (x >= 250 && x <= 420 && z >= -160 && z <= 160) return true;
    if (x > 140 && x < 260 && Math.abs(z) < 7) return true; // bridge
    return false;
  };
  W.colliders = [];
  W.onRoad = function (x, z) {
    for (const rx of W.XR) if (Math.abs(x - rx) < 6 && z > -306 && z < 306) return true;
    for (const rz of W.ZR) if (Math.abs(z - rz) < 6 && x > -306 && x < 66) return true;
    if (Math.abs(x - W.OCEAN_X) < 6 && z > -306 && z < 306) return true;
    return false;
  };
  W.blocked = function (x, z, r) {
    for (const c of W.colliders) if (x > c[0] - r && x < c[2] + r && z > c[1] - r && z < c[3] + r) return true;
    return false;
  };

  const COLS = ['#F7B8C8', '#9FE6DE', '#FFF0D8', '#CDB8FF', '#FFD1A3', '#FFFFFF', '#B8E1FF', '#FFC0E0'];
  const NEON = ['#FF4FD8', '#4FF2FF', '#FF7A3A', '#B88CFF', '#7CFF9A'];

  function building(m, cx, cz, w, d, h) {
    const col = pick(COLS), neon = pick(NEON);
    m.box(cx, 0, cz, w, h, d, col, 3.0);
    if (rnd() < 0.7) { m.box(cx, h, cz, w * 0.72, 2.2, d * 0.72, col, 3.0); m.box(cx, h + 2.2, cz, w * 0.4, 1.6, d * 0.4, col); }
    // neon bands on all 4 sides at first floor and roof edge
    [[0, d / 2 + 0.07, w, 0.14], [0, -d / 2 - 0.07, w, 0.14], [w / 2 + 0.07, 0, 0.14, d], [-w / 2 - 0.07, 0, 0.14, d]].forEach((b) => {
      m.box(cx + b[0], 3.0, cz + b[1], b[2], 0.22, b[3], neon, 1.0);
      m.box(cx + b[0], h - 0.4, cz + b[1], b[2], 0.18, b[3], neon, 0.9);
    });
    // vertical neon fin on a corner
    m.box(cx + w / 2 - 0.2, 3.4, cz + d / 2 + 0.25, 0.5, h - 4, 0.5, col);
    m.box(cx + w / 2 - 0.2, 3.8, cz + d / 2 + 0.52, 0.16, h - 5, 0.06, neon, 1.0);
    // shop awning
    m.box(cx, 2.4, cz + d / 2 + 0.8, w * 0.5, 0.12, 1.6, pick(['#FFFFFF', '#FF8FB0', '#7FE3D8', '#FFE08A']));
    W.colliders.push([cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2]);
  }

  function palm(m, x, z, h, lean, dir) {
    let px = x, py = 0, pz = z; const segs = 6, sh = h / segs, cd = Math.cos(dir), sd = Math.sin(dir);
    for (let i = 0; i < segs; i++) { const t = i / segs, r0 = 0.26 - t * 0.1, a = lean * (0.3 + t); m.cyl(px, py, pz, r0, r0 - 0.02, sh + 0.05, 6, i % 2 ? '#8A6A4A' : '#76583E', 0, [0, dir, -a]); px += Math.sin(a) * sh * cd; pz -= Math.sin(a) * sh * sd; py += Math.cos(a) * sh; }
    m.ball(px, py, pz, 0.32, '#5C4630');
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + rnd() * 0.3; for (let j = 0; j < 4; j++) { const dx = Math.cos(a), dz = Math.sin(a), d0 = j * 0.85; m.box(px + dx * d0, py - j * j * 0.17, pz + dz * d0, 0.5 - j * 0.08, 0.05, 1.0, j % 2 ? '#2F8A4E' : '#287A44', 0, [0.2 + j * 0.42, Math.PI / 2 - a, 0]); } }
    W.colliders.push([x - 0.35, z - 0.35, x + 0.35, z + 0.35]);
  }

  function lamp(m, x, z, side) { m.cyl(x, 0.15, z, 0.09, 0.07, 5.4, 6, '#2A2A35'); m.box(x + side * 0.8, 5.5, z, 1.8, 0.1, 0.16, '#2A2A35'); m.box(x + side * 1.6, 5.35, z, 0.55, 0.14, 0.34, '#FFE7B0', 1.0); }

  W.build = function (R) {
    seed = 11; W.colliders = [];
    // ground: land, sand, roads, sidewalks, water
    const g = new K.Mesh();
    g.plane(-340, -340, 120, 340, -0.02, '#B98A78');
    g.plane(118, -340, 152, 340, -0.02, '#F0C79A'); // beach
    g.plane(248, -170, 422, 170, -0.02, '#C79A7E'); g.plane(400, -170, 425, 170, -0.01, '#F0C79A');
    const road = (x0, z0, x1, z1) => { g.plane(x0, z0, x1, z1, 0.0, '#2A2838'); };
    W.XR.forEach((x) => road(x - 6, -306, x + 6, 306)); W.ZR.forEach((z) => road(-306, z - 6, 66, z + 6));
    road(W.OCEAN_X - 6, -306, W.OCEAN_X + 6, 306); W.ZR.forEach((z) => road(66, z - 6, W.OCEAN_X, z + 6));
    W.IXR.forEach((x) => road(x - 6, -126, x + 6, 126)); W.IZR.forEach((z) => road(262, z - 6, 410, z + 6));
    // lane marks
    const dash = (x, z, alongZ) => g.box(x, 0.01, z, alongZ ? 0.18 : 2.6, 0.01, alongZ ? 2.6 : 0.18, '#FFD24A', 0.3);
    W.XR.concat([W.OCEAN_X]).forEach((x) => { for (let z = -300; z < 300; z += 7) dash(x, z, true); });
    W.ZR.forEach((z) => { for (let x = -300; x < W.OCEAN_X; x += 7) dash(x, z, false); });
    R.add(g);
    // bridge to the island
    const br = new K.Mesh();
    br.box(200, -0.6, 0, 124, 0.6, 14, '#D9D2E8'); br.plane(138, -6, 262, 6, 0.01, '#2A2838');
    for (let x = 142; x < 260; x += 7) { br.box(x, 0, 6.6, 0.3, 1.1, 0.3, '#FFFFFF'); br.box(x, 0, -6.6, 0.3, 1.1, 0.3, '#FFFFFF'); br.box(x, 1.2, 6.6, 0.4, 0.1, 0.4, '#4FF2FF', 1.0); br.box(x, 1.2, -6.6, 0.4, 0.1, 0.4, '#FF4FD8', 1.0); }
    br.box(200, 1.1, 6.6, 120, 0.12, 0.2, '#FFFFFF'); br.box(200, 1.1, -6.6, 120, 0.12, 0.2, '#FFFFFF');
    for (let x = 160; x < 250; x += 30) br.box(x, -8, 0, 3, 8, 10, '#BFB6D6');
    R.add(br);
    const water = new K.Mesh(); water.plane(118, -900, 1200, 900, W.WATER_Y + 0.85, '#1A1050', 2.0); water.plane(-900, -900, -330, 900, W.WATER_Y + 0.85, '#1A1050', 2.0); water.plane(-330, 330, 118, 900, W.WATER_Y + 0.85, '#1A1050', 2.0); water.plane(-330, -900, 118, -330, W.WATER_Y + 0.85, '#1A1050', 2.0);
    R.add(water);
    // city blocks in chunks
    const chunks = {};
    const chunkOf = (x, z) => { const k = Math.floor(x / 120) + ',' + Math.floor(z / 120); if (!chunks[k]) { chunks[k] = new K.Mesh(); chunks[k].box0 = [Math.floor(x / 120) * 120 - 60, Math.floor(z / 120) * 120 - 60, Math.floor(x / 120) * 120 + 180, Math.floor(z / 120) * 120 + 180]; } return chunks[k]; };
    const fillBlock = (x0, z0, x1, z1, tall) => {
      const m = chunkOf((x0 + x1) / 2, (z0 + z1) / 2);
      m.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0 + 6, 0.18, z1 - z0 + 6, '#D7B3C2', 0, null, '#E2C3CE'); // sidewalk slab
      if (rnd() < 0.14) { // park
        m.plane(x0, z0, x1, z1, 0.2, '#3E8E5A');
        for (let i = 0; i < 6; i++) palm(m, x0 + 4 + rnd() * (x1 - x0 - 8), z0 + 4 + rnd() * (z1 - z0 - 8), 6 + rnd() * 4, 0.1 + rnd() * 0.2, rnd() * 6.28);
        return;
      }
      const splitX = rnd() < 0.6, n = 1 + Math.floor(rnd() * 2);
      for (let i = 0; i <= n; i++) {
        const a = i / (n + 1), b = (i + 1) / (n + 1);
        const bx0 = splitX ? x0 + (x1 - x0) * a + 1 : x0 + 1, bx1 = splitX ? x0 + (x1 - x0) * b - 1 : x1 - 1;
        const bz0 = splitX ? z0 + 1 : z0 + (z1 - z0) * a + 1, bz1 = splitX ? z1 - 1 : z0 + (z1 - z0) * b - 1;
        const h = (tall ? 18 : 9) + rnd() * (tall ? 40 : 18);
        building(m, (bx0 + bx1) / 2, (bz0 + bz1) / 2, bx1 - bx0, bz1 - bz0, h);
      }
      lamp(m, x0 - 1.5, z0 - 1.5, 1); lamp(m, x1 + 1.5, z1 + 1.5, -1);
    };
    for (let i = 0; i < W.XR.length - 1; i++) for (let j = 0; j < W.ZR.length - 1; j++) {
      const x0 = W.XR[i] + 9, x1 = W.XR[i + 1] - 9, z0 = W.ZR[j] + 9, z1 = W.ZR[j + 1] - 9;
      fillBlock(x0, z0, x1, z1, Math.abs(W.XR[i] + 30) < 70 && Math.abs(W.ZR[j] + 30) < 100);
    }
    // between the grid and ocean drive: hotels facing the sea
    for (let j = 0; j < W.ZR.length - 1; j++) fillBlock(69, W.ZR[j] + 9, W.OCEAN_X - 9, W.ZR[j + 1] - 9, false);
    // island blocks
    for (let i = 0; i < W.IZR.length - 1; i++) { fillBlock(265, W.IZR[i] + 9, W.IXR[0] - 9, W.IZR[i + 1] - 9, true); fillBlock(W.IXR[0] + 9, W.IZR[i] + 9, W.IXR[1] - 9, W.IZR[i + 1] - 9, false); }
    // beach palms, pier, boats docks
    for (let z = -300; z < 300; z += 11) { const m = chunkOf(130, z); palm(m, 124 + rnd() * 20, z + rnd() * 4, 6 + rnd() * 3, 0.15 + rnd() * 0.25, Math.PI + rnd() * 0.6 - 0.3); }
    const pier = chunkOf(170, -80); pier.box(175, -0.5, -80, 50, 0.6, 6, '#C9A57A'); for (let x = 152; x < 200; x += 6) { pier.cyl(x, -3, -77, 0.25, 0.25, 3, 6, '#7A5C40'); pier.cyl(x, -3, -83, 0.25, 0.25, 3, 6, '#7A5C40'); }
    Object.keys(chunks).forEach((k) => R.add(chunks[k], chunks[k].box0));
    // far skyline for depth
    const far = new K.Mesh(); for (let i = 0; i < 40; i++) far.box(-420 - rnd() * 200, 0, -400 + rnd() * 800, 14 + rnd() * 20, 30 + rnd() * 80, 14 + rnd() * 20, '#3A2459');
    R.add(far);
  };

  // ---------- moving things (built around their own origin, front = +z) ----------
  W.carMesh = function (R, col, opt) {
    opt = opt || {}; const m = new K.Mesh();
    const dark = K.hex(col).map((v) => v * 0.6);
    m.box(0, 0.28, 0, 1.9, 0.42, 4.5, dark); m.box(0, 0.62, 0.15, 1.92, 0.32, 4.4, col);
    m.box(0, 0.94, -0.25, 1.62, 0.46, 2.1, '#1A1636', 0.04); m.box(0, 1.39, -0.25, 1.5, 0.05, 1.9, col);
    m.box(0, 0.98, 0.84, 1.52, 0.03, 0.04, '#FFFFFF', 0.3);
    [[-0.98, 1.45], [0.98, 1.45], [-0.98, -1.45], [0.98, -1.45]].forEach((w) => { m.cyl(w[0], 0.38, w[1], 0.38, 0.38, 0.28, 10, '#111118', 0, [0, 0, Math.PI / 2 * (w[0] < 0 ? 1 : -1)]); m.cyl(w[0] + (w[0] < 0 ? -0.29 : 0.29), 0.38, w[1], 0.2, 0.2, 0.02, 8, '#C9CED8', 0.1, [0, 0, Math.PI / 2 * (w[0] < 0 ? 1 : -1)]); });
    m.box(-0.68, 0.6, -2.27, 0.42, 0.14, 0.04, '#FF2A3A', 1.0); m.box(0.68, 0.6, -2.27, 0.42, 0.14, 0.04, '#FF2A3A', 1.0);
    m.box(-0.68, 0.6, 2.28, 0.38, 0.14, 0.04, '#FFF6E0', 1.0); m.box(0.68, 0.6, 2.28, 0.38, 0.14, 0.04, '#FFF6E0', 1.0);
    if (opt.glow) m.box(0, 0.03, 0, 2.2, 0.01, 4.8, opt.glow, 0.9);
    if (opt.police) { m.box(-0.3, 1.44, -0.25, 0.5, 0.14, 0.3, '#2A6BFF', 1.0); m.box(0.3, 1.44, -0.25, 0.5, 0.14, 0.3, '#FF2A3A', 1.0); m.box(0, 0.63, 0.15, 1.95, 0.1, 1.6, '#FFFFFF'); }
    if (opt.taxi) m.box(0, 1.44, -0.25, 0.7, 0.2, 0.3, '#FFE14F', 0.7);
    m.box(0, 0.01, 0, 2.3, 0.01, 4.9, '#140C1E');
    return R.add(m, null, true);
  };
  W.boatMesh = function (R) {
    const m = new K.Mesh();
    m.box(0, 0, 0, 2.6, 0.9, 6.5, '#FFFFFF'); m.box(0, 0, 3.4, 1.6, 0.9, 0.9, '#FFFFFF', 0, [0, Math.PI / 4, 0]);
    m.box(0, 0.4, 0, 2.62, 0.12, 6.52, '#FF4FD8', 0.8); m.box(0, 0.9, -0.8, 1.9, 0.7, 2.2, '#E6EEF8'); m.box(0, 1.1, 0.4, 1.7, 0.5, 0.06, '#1A1636', 0.05);
    m.box(0, 0.9, -2.6, 0.5, 0.6, 0.5, '#2A2A35');
    return R.add(m, null, true);
  };
  // character parts: each part is built around its joint
  W.charMeshes = function (R, opt) {
    opt = opt || {}; const shirt = opt.shirt || '#FF4F8B', pants = opt.pants || '#E9E3D6', skin = opt.skin || '#C98B62', hair = opt.hair || '#1E120A';
    const body = new K.Mesh();
    body.box(0, -0.12, 0, 0.5, 0.14, 0.28, '#5A3A20'); // belt at hip joint (y=0 is hip)
    body.box(0, 0, 0, 0.56, 0.64, 0.31, shirt);
    body.box(-0.14, 0.33, 0.16, 0.16, 0.24, 0.01, '#FFFFFF'); body.box(0.14, 0.33, 0.16, 0.16, 0.24, 0.01, '#FFFFFF'); // collar
    [[-0.15, 0.1], [0.16, 0.25], [-0.05, 0.45], [0.12, 0.05], [-0.2, 0.38], [0.02, 0.2]].forEach((f) => body.box(f[0], f[1], 0.157, 0.09, 0.09, 0.02, f[0] > 0 ? '#FFF3B0' : '#7CF0DD'));
    body.box(0, 0.62, 0, 0.14, 0.12, 0.14, skin); // neck
    // head with a real face
    const hy = 0.86;
    body.ball(0, hy, 0, 0.17, skin, 0, 1.15, 10);
    body.ball(0, hy + 0.08, -0.035, 0.178, hair, 0, 0.66, 9); body.box(0, hy - 0.06, -0.1, 0.3, 0.2, 0.12, hair); // hair top and back
    body.box(-0.155, hy - 0.02, 0.02, 0.03, 0.12, 0.1, hair); body.box(0.155, hy - 0.02, 0.02, 0.03, 0.12, 0.1, hair); // sideburns
    body.box(0, hy - 0.01, 0.17, 0.05, 0.08, 0.05, K.hex(skin).map((v) => v * 0.9)); // nose
    body.box(-0.065, hy + 0.04, 0.155, 0.06, 0.035, 0.02, '#FFFFFF'); body.box(0.065, hy + 0.04, 0.155, 0.06, 0.035, 0.02, '#FFFFFF');
    body.box(-0.065, hy + 0.04, 0.165, 0.028, 0.03, 0.01, '#2A1608'); body.box(0.065, hy + 0.04, 0.165, 0.028, 0.03, 0.01, '#2A1608');
    body.box(-0.065, hy + 0.085, 0.16, 0.07, 0.018, 0.02, hair); body.box(0.065, hy + 0.085, 0.16, 0.07, 0.018, 0.02, hair);
    body.box(0, hy - 0.09, 0.15, 0.08, 0.02, 0.02, '#8A3A3A'); // mouth
    body.box(0, hy - 0.06, 0.145, 0.12, 0.03, 0.02, hair, 0); // moustache
    body.ball(-0.175, hy, 0, 0.04, skin); body.ball(0.175, hy, 0, 0.04, skin); // ears
    const leg = new K.Mesh(); leg.box(0, -0.82, 0, 0.2, 0.82, 0.22, pants); leg.box(0, -0.9, 0.04, 0.17, 0.1, 0.32, '#F2F2F2');
    const arm = new K.Mesh(); arm.box(0, -0.2, 0, 0.19, 0.22, 0.2, shirt); arm.box(0, -0.6, 0, 0.13, 0.42, 0.13, skin); arm.ball(0, -0.64, 0, 0.075, skin);
    const gunArm = new K.Mesh(); gunArm.box(0, -0.2, 0, 0.19, 0.22, 0.2, shirt); gunArm.box(0, -0.6, 0, 0.13, 0.42, 0.13, skin); gunArm.box(0, -0.72, 0.1, 0.08, 0.14, 0.34, '#16161C', 0.05); gunArm.box(0, -0.84, 0.03, 0.07, 0.14, 0.08, '#16161C');
    const shadow = new K.Mesh(); shadow.cyl(0, 0.015, 0, 0.45, 0.45, 0.005, 10, '#1A1020');
    return { body: R.add(body, null, true), leg: R.add(leg, null, true), arm: R.add(arm, null, true), gunArm: R.add(gunArm, null, true), shadow: R.add(shadow, null, true) };
  };
  // push a walking/standing/swimming character into the draw list
  W.drawChar = function (list, cm, x, y, z, yaw, walk, mode) {
    const T = K.mat.T, Ry = K.mat.Ry, Rx = K.mat.Rx, mul = K.mat.mul;
    const swim = mode === 'swim', base = mul(T(x, y, z), Ry(yaw));
    const hipY = swim ? 0.25 : 0.95, sw = mode === 'down' ? 0.15 : Math.sin(walk) * (swim ? 0.35 : 0.6);
    const down = mode === 'down';
    const root = down ? mul(base, mul(T(0, 0.22, -0.4), Rx(-1.45))) : swim ? mul(base, mul(T(0, hipY, 0), Rx(1.2))) : mul(base, T(0, hipY, 0));
    if (!swim) list.push({ m: cm.shadow, M: mul(T(x, y, z), Ry(yaw)) });
    list.push({ m: cm.body, M: root });
    list.push({ m: cm.leg, M: mul(root, mul(T(-0.13, 0, 0), Rx(sw))) });
    list.push({ m: cm.leg, M: mul(root, mul(T(0.13, 0, 0), Rx(-sw))) });
    const armSw = swim ? Math.sin(walk * 1.3) * 2.5 : -sw * 0.8;
    list.push({ m: cm.arm, M: mul(root, mul(T(-0.36, 0.54, 0), Rx(armSw))) });
    if (mode === 'aim') list.push({ m: cm.gunArm, M: mul(root, mul(T(0.36, 0.54, 0), Rx(-1.5))) });
    else list.push({ m: swim ? cm.arm : cm.gunArm, M: mul(root, mul(T(0.36, 0.54, 0), Rx(swim ? Math.sin(walk * 1.3 + 3.14) * 2.5 : sw * 0.8))) });
  };
})();
