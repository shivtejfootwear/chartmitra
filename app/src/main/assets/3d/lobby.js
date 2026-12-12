// Neon City scene: sunset ocean boulevard with art-deco hotels, palms, cars, a player with a pistol.
(function () {
  const K = window.KM3D;
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  function car(m, x, z, ry, col, opt) {
    opt = opt || {}; const r = [0, ry, 0];
    const P = (lx, lz) => { const c = Math.cos(ry), s = Math.sin(ry); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
    const at = (lx, ly, lz, w, h, d, c, mat, rr) => { const p = P(lx, lz); m.box(p[0], ly, p[1], w, h, d, c, mat, rr || r); };
    at(0, 0.28, 0, 1.9, 0.42, 4.5, K.hex(col).map((v) => v * 0.7));
    at(0, 0.62, 0.15, 1.92, 0.3, 4.4, col);
    at(0, 0.92, -0.25, 1.62, 0.46, 2.1, '#1A1636', 0.05);
    at(0, 1.37, -0.25, 1.5, 0.05, 1.9, col);
    at(0, 0.95, 0.9, 1.5, 0.02, 0.02, '#FFFFFF', 0.4); // trim
    [[-0.98, 1.45], [0.98, 1.45], [-0.98, -1.45], [0.98, -1.45]].forEach((w) => { const p = P(w[0], w[1]); m.cyl(p[0], 0.38, p[1], 0.38, 0.38, 0.28, 10, '#111118', 0, [0, ry, Math.PI / 2 * (w[0] < 0 ? 1 : -1)]); m.cyl(p[0] + (w[0] < 0 ? -0.29 : 0.29) * Math.cos(ry), 0.38, p[1] - (w[0] < 0 ? -0.29 : 0.29) * Math.sin(ry), 0.2, 0.2, 0.02, 8, '#C9CED8', 0.1, [0, ry, Math.PI / 2 * (w[0] < 0 ? 1 : -1)]); });
    at(-0.68, 0.58, -2.26, 0.42, 0.14, 0.04, '#FF2A3A', 1.0); at(0.68, 0.58, -2.26, 0.42, 0.14, 0.04, '#FF2A3A', 1.0);
    at(-0.68, 0.58, 2.27, 0.38, 0.14, 0.04, '#FFF6E0', 1.0); at(0.68, 0.58, 2.27, 0.38, 0.14, 0.04, '#FFF6E0', 1.0);
    if (opt.glow) at(0, 0.02, 0, 2.2, 0.01, 4.8, opt.glow, 0.9);
    if (opt.police) { at(-0.3, 1.42, -0.25, 0.5, 0.14, 0.3, '#2A6BFF', 1.0); at(0.3, 1.42, -0.25, 0.5, 0.14, 0.3, '#FF2A3A', 1.0); at(0, 0.62, 0.15, 1.95, 0.08, 1.6, '#FFFFFF'); }
  }

  function palm(m, x, z, h, lean) {
    let px = x, py = 0, pz = z; const segs = 7, sh = h / segs;
    for (let i = 0; i < segs; i++) { const t = i / segs, r0 = 0.24 - t * 0.09; m.cyl(px, py, pz, r0, r0 - 0.02, sh + 0.05, 7, i % 2 ? '#8A6A4A' : '#7A5C40', 0, [0, 0, -lean * (0.3 + t)]); px += Math.sin(lean * (0.3 + t)) * sh; py += Math.cos(lean * (0.3 + t)) * sh; }
    m.ball(px, py, pz, 0.32, '#5C4630');
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2 + rnd() * 0.3;
      for (let j = 0; j < 4; j++) {
        const len = 1.0, droop = 0.2 + j * 0.42, dx = Math.cos(a), dz = Math.sin(a), d0 = j * 0.85;
        m.box(px + dx * d0, py - j * j * 0.17, pz + dz * d0, 0.5 - j * 0.08, 0.05, len, j % 2 ? '#2F8A4E' : '#287A44', 0, [droop, Math.PI / 2 - a, 0]);
      }
    }
  }

  function building(m, x, z, w, d, h, col) {
    m.box(x, 0, z, d, h, w, col);
    m.box(x + 0.4, h, z, d * 0.7, 1.4, w * 0.78, col); m.box(x + 0.7, h + 1.4, z, d * 0.4, 1.2, w * 0.5, col);
    const neon = pick(['#FF4FD8', '#4FF2FF', '#FF7A3A', '#B88CFF']);
    m.box(x + d / 2 + 0.06, 3.2, z, 0.12, 0.18, w * 0.96, neon, 1.0); // band
    m.box(x + d / 2 + 0.25, 4, z + w / 2 - 0.4, 0.5, h - 2.5, 0.5, col); // fin
    m.box(x + d / 2 + 0.52, 4.3, z + w / 2 - 0.4, 0.06, h - 3.2, 0.14, neon, 1.0);
    for (let fy = 4.4; fy < h - 1.2; fy += 2.3) for (let fz = -w / 2 + 1.2; fz < w / 2 - 1.4; fz += 1.7) {
      const lit = rnd() < 0.32; m.box(x + d / 2 + 0.03, fy, z + fz, 0.06, 1.2, 1.0, lit ? '#FFD9A0' : '#2B2F5E', lit ? 0.55 : 0.06);
    }
    m.box(x + d / 2 + 0.6, 0, z - w * 0.15, 1.2, 2.6, 0.1, '#222'); // awning post
    m.box(x + d / 2 + 0.6, 2.6, z - w * 0.15, 1.4, 0.12, w * 0.4, pick(['#FFFFFF', '#FF8FB0', '#7FE3D8']));
  }

  function person(m, x, z, ry, opt) {
    opt = opt || {}; const shirt = opt.shirt || '#FF4F8B', pants = opt.pants || '#E9E3D6', skin = '#C98B62';
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const at = (lx, ly, lz, w, h, d, col, mat, rr) => { const p = P(lx, lz); m.box(p[0], ly, p[1], w, h, d, col, mat || 0, rr ? [rr[0], ry + rr[1], rr[2]] : [0, ry, 0]); };
    at(-0.13, 0, 0.04, 0.17, 0.1, 0.32, '#F2F2F2'); at(0.13, 0, 0.04, 0.17, 0.1, 0.32, '#F2F2F2');
    at(-0.13, 0.1, 0, 0.2, 0.82, 0.22, pants); at(0.13, 0.1, 0, 0.2, 0.82, 0.22, pants);
    at(0, 0.88, 0, 0.5, 0.12, 0.28, '#5A3A20');
    at(0, 0.98, 0, 0.56, 0.62, 0.3, shirt);
    [[-0.12, 1.2], [0.15, 1.35], [-0.05, 1.45], [0.1, 1.08], [-0.2, 1.4]].forEach((f) => at(f[0], f[1], 0.155, 0.08, 0.08, 0.02, '#FFF3B0'));
    at(0, 1.6, 0, 0.14, 0.1, 0.14, skin);
    const hp = P(0, 0), hb = P(0, -0.035); m.ball(hp[0], 1.82, hp[1], 0.17, skin, 0, 1.15, 10);
    m.ball(hb[0], 1.9, hb[1], 0.178, '#1E120A', 0, 0.66, 9); at(0, 1.76, -0.1, 0.3, 0.2, 0.12, '#1E120A');
    at(0, 1.86, 0.15, 0.32, 0.06, 0.04, '#0B0B12', 0.05); at(0, 1.905, 0.155, 0.22, 0.018, 0.02, '#1E120A');
    at(0, 1.79, 0.17, 0.05, 0.08, 0.05, '#B97A55'); at(0, 1.73, 0.15, 0.08, 0.02, 0.02, '#8A3A3A'); at(0, 1.76, 0.145, 0.12, 0.03, 0.02, '#1E120A');
    const e1 = P(-0.175, 0), e2 = P(0.175, 0); m.ball(e1[0], 1.82, e1[1], 0.04, skin); m.ball(e2[0], 1.82, e2[1], 0.04, skin);
    // left arm down, right arm forward with pistol
    at(-0.36, 1.0, 0, 0.14, 0.58, 0.14, skin); at(-0.36, 1.42, 0, 0.18, 0.2, 0.2, shirt);
    if (opt.gun) {
      at(0.33, 1.42, 0, 0.18, 0.2, 0.2, shirt);
      at(0.3, 1.36, 0.05, 0.13, 0.13, 0.56, skin, 0, [0, -0.1, 0]);
      at(0.27, 1.33, 0.58, 0.1, 0.13, 0.36, '#16161C', 0.05); at(0.27, 1.22, 0.47, 0.08, 0.16, 0.1, '#16161C');
    } else { at(0.36, 1.0, 0, 0.14, 0.58, 0.14, skin); at(0.36, 1.42, 0, 0.18, 0.2, 0.2, shirt); }
  }

  window.buildNeonCity = function (R, opt) {
    opt = opt || {}; seed = 7;
    const g = new K.Mesh();
    g.plane(-400, -500, 400, 60, -0.02, '#C98E74'); // land
    g.plane(-5, -500, 5, 60, 0.0, '#2A2838'); // road
    for (let z = 50; z > -480; z -= 6) g.box(-0.12, 0.01, z, 0.12, 0.01, 3, '#FFD24A', 0.25), g.box(0.12, 0.01, z, 0.12, 0.01, 3, '#FFD24A', 0.25);
    g.box(-4.7, 0.005, -220, 0.14, 0.01, 540, '#F2F2F2', 0.1); g.box(4.7, 0.005, -220, 0.14, 0.01, 540, '#F2F2F2', 0.1);
    g.box(-6.5, 0, -220, 3, 0.18, 540, '#D7B3C2', 0, null, '#E6C4D0'); // left walk
    g.box(6.5, 0, -220, 3, 0.18, 540, '#D7B3C2', 0, null, '#E6C4D0'); // right walk
    g.plane(8, -500, 24, 60, 0.0, '#F0C79A'); // beach sand
    R.add(g);
    const water = new K.Mesh(); water.plane(22, -600, 600, 120, -0.25, '#1A1050', 2.0); R.add(water);
    const b = new K.Mesh(); let z = 30;
    while (z > -260) { const w = 10 + rnd() * 6, d = 11 + rnd() * 6, h = 9 + rnd() * 22; building(b, -8.5 - d / 2, z - w / 2, w, d, h, pick(['#F7B8C8', '#9FE6DE', '#FFF0D8', '#CDB8FF', '#FFD1A3', '#FFFFFF'])); z -= w + 2 + rnd() * 3; }
    // far skyline
    for (let i = 0; i < 26; i++) b.box(-60 - rnd() * 120, 0, -150 - rnd() * 260, 10 + rnd() * 14, 20 + rnd() * 60, 10 + rnd() * 14, '#3A2459', 0, null);
    R.add(b);
    const p = new K.Mesh();
    for (let z2 = 40; z2 > -260; z2 -= 9) { palm(p, 9.4 + rnd() * 1.2, z2 + rnd() * 2, 6 + rnd() * 3, 0.15 + rnd() * 0.25); }
    for (let z2 = 30; z2 > -260; z2 -= 16) { p.cyl(-5.4, 0.18, z2, 0.08, 0.06, 5.2, 6, '#2A2A35'); p.box(-4.6, 5.3, z2, 1.8, 0.1, 0.16, '#2A2A35'); p.box(-3.8, 5.15, z2, 0.5, 0.14, 0.32, '#FFE7B0', 1.0); }
    // boats
    [[40, -60], [70, -140], [55, -30]].forEach((bt) => { p.box(bt[0], -0.25, bt[1], 2.4, 0.8, 7, '#FFFFFF'); p.box(bt[0], 0.55, bt[1] + 0.8, 1.6, 0.8, 2.4, '#E6EEF8'); p.box(bt[0], 0.55, bt[1] - 2.2, 1.8, 0.05, 1.6, '#FF4FD8', 0.6); });
    R.add(p);
    const c = new K.Mesh();
    if (opt.lobby) {
      car(c, 1.7, -0.6, 0.95, '#FF5CA8', { glow: '#FF2BD6' });
      if (!window.NC || !window.NC.humanMeshes) person(c, 0.5, 3.0, 0.1, { gun: true });
      car(c, -2.4, -14, 0, '#F2F2F2', { police: true });
    } else {
      car(c, 2.6, -1.5, 0, '#FF5CA8', { glow: '#FF2BD6' });
      person(c, 0.4, 3.2, Math.PI, { gun: true });
      car(c, -2.5, -26, Math.PI, '#4FD8FF');
      car(c, 2.5, -48, 0, '#FFFFFF', { police: true });
      car(c, -2.5, -70, Math.PI, '#FFB020');
      car(c, 6.4, -18, 0.0, '#9B6BFF');
    }
    R.add(c);
  };
})();
