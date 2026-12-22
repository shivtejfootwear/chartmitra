// Neon City Speedway - the 3.8 km circuit the owner drew on the map, 23 Dec 2026.
// The path was traced from his sketch and then nudged clear of every house, hill and shoreline.
// world2.js flattens the terrain under it and gives it a height profile; roads3d.js lays the
// asphalt; this file adds the kerbs, barriers, start line, bridges over the highways and the
// checkpoints the race mission uses.
(function () {
  const W = window.NC; if (!W) return;
  W.TRACK_PTS = [[-1506.9,-444],[-1491.6,-465.8],[-1491.9,-481.5],[-1491.7,-497.2],[-1490.9,-512.9],[-1489.7,-528.6],[-1484.1,-541.2],[-1478.2,-553.5],[-1471.8,-565.3],[-1464.8,-576.4],[-1456.9,-586.7],[-1448.2,-596.2],[-1438.7,-604.9],[-1428.3,-612.7],[-1416.9,-619.6],[-1404.4,-625.7],[-1390.7,-630.9],[-1376,-635.5],[-1360.5,-639.6],[-1342.8,-644.3],[-1327.8,-644.8],[-1312.3,-645.1],[-1296.3,-645.2],[-1284.9,-647.1],[-1270.8,-652],[-1254.8,-640],[-1241.3,-646.3],[-1228.9,-643.2],[-1205.7,-641.1],[-1191.6,-648],[-1173.5,-648],[-1155.4,-648],[-1137.4,-648],[-1119.2,-648],[-1100.5,-647.7],[-1081,-647.3],[-1061.9,-647.3],[-1042.2,-647.3],[-1030.6,-647],[-1017.5,-646.1],[-1003.2,-644.6],[-988.3,-642.3],[-973.7,-639.2],[-960,-635.3],[-947.7,-630.9],[-936.8,-626.3],[-927,-621.6],[-907.8,-606.5],[-890.6,-596.4],[-875.5,-585.1],[-879.4,-567],[-862.2,-548.1],[-833.3,-528.6],[-833.7,-513.2],[-833.7,-497.7],[-833.1,-482.2],[-837.7,-464.8],[-842,-451.1],[-846.3,-437.5],[-851,-422.4],[-835.2,-411.2],[-841.9,-392.8],[-834,-368.6],[-836.6,-355],[-837.8,-338.9],[-838,-321.1],[-838,-303.1],[-838,-284.9],[-838,-266.8],[-838,-248.7],[-838,-230.6],[-838,-212.5],[-838,-194.4],[-838,-176.2],[-838,-158.1],[-838,-140],[-838,-121.9],[-838,-103.8],[-838,-85.6],[-838,-67.5],[-838,-49.4],[-838,-31.3],[-838,-13.2],[-838,4.9],[-838,23.1],[-838,41.2],[-838,59.3],[-838,77.4],[-838,95.5],[-838,113.6],[-838,131.8],[-838,149.9],[-838,168],[-838,186.1],[-838,204.2],[-838,222.4],[-838,240.5],[-838,258.6],[-838,276.7],[-838,294.8],[-838,312.9],[-838,331.1],[-838,349.2],[-838,367.3],[-838,385.4],[-838,403.5],[-838,421.7],[-838,439.9],[-838.1,459.4],[-838.4,470.3],[-838.9,482.6],[-839.8,496.2],[-841.3,510.8],[-843.5,525.9],[-846.4,540.8],[-850,555.3],[-854.2,569.1],[-858.6,582.3],[-862.9,595.1],[-866.5,608],[-869.2,621.6],[-871.1,636.1],[-872.4,651.3],[-907.8,660.1],[-926.7,668.6],[-938.2,673],[-953.4,675.2],[-970,676.5],[-986.4,678],[-1002.4,679.6],[-1017.4,681],[-1031.2,682.2],[-1043.5,683.1],[-1054.5,683.7],[-1073.9,684.5],[-1092.1,685.2],[-1110.2,685.9],[-1128.3,686.5],[-1146.4,687.2],[-1164.5,687.8],[-1182.6,688.5],[-1200.7,689.1],[-1218.7,689.8],[-1236.8,690.5],[-1254.9,691.1],[-1273.5,691.7],[-1294.5,692.2],[-1306.7,692.1],[-1320.3,691.7],[-1334.8,690.7],[-1349.8,689.1],[-1364.6,686.7],[-1378.9,683.5],[-1392.5,679.4],[-1405.3,674.5],[-1417.3,668.8],[-1428.4,662.1],[-1438.7,654.7],[-1448.2,646.5],[-1456.7,637.6],[-1464.3,628.2],[-1471,618.7],[-1477.2,609.1],[-1483,599.5],[-1493.7,587.1],[-1495.1,569.1],[-1497.5,551.6],[-1500.4,534.3],[-1503.9,517.1],[-1508,500],[-1502.8,481.9],[-1500.5,463.9],[-1500,445.8],[-1500,427.8],[-1500,409.7],[-1500,392.1],[-1500,376.4],[-1500,363.5],[-1496,339.6],[-1506.9,324.5],[-1487,293.9],[-1506.9,279.3],[-1496.1,264.7],[-1506.9,243.2],[-1503.1,228.1],[-1500.8,211.1],[-1500.1,193.1],[-1500,175],[-1500,156.9],[-1500,138.9],[-1500,120.8],[-1500,102.7],[-1500,84.7],[-1500,67.1],[-1500,51.4],[-1500,38.5],[-1506.9,25.5],[-1503.2,15],[-1500.1,4.8],[-1497.5,-14.4],[-1498.5,-32.7],[-1499.7,-50.7],[-1500,-68.8],[-1500,-86.8],[-1499.8,-104.5],[-1498.6,-120.5],[-1496,-134.1],[-1485,-150.1],[-1508,-159.1],[-1500,-171.2],[-1496,-202.1],[-1499.7,-213.9],[-1506.9,-227.3],[-1504,-247.3],[-1504,-265.1],[-1500.8,-284.5],[-1498.3,-301],[-1494.7,-313],[-1492,-339.7],[-1494.4,-357.7],[-1494.7,-375.8],[-1497.7,-390.8],[-1499.4,-401.8],[-1500,-437.9]];
  W.TRACK_HW = 8.5;                       // half width: a 17 m track, four cars abreast

  const K = window.KM3D, PR = () => window.NCProps;
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- kerbs, barriers, start line, bridges ----------
  const prev = W.buildDistricts;
  W.buildDistricts = function (R, chunkOf) {
    if (prev) prev(R, chunkOf);
    try { buildTrack(R, chunkOf); } catch (e) { console.error('track', e); }
  };

  function buildTrack(R, chunkOf) {
    const T = W.TRACK; if (!T || !T.pts.length) return;
    const p = T.pts, n = p.length, HW = W.TRACK_HW;
    const nrm = p.map((q, i) => { const a = p[(i - 1 + n) % n], b = p[(i + 1) % n];
      const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; });
    // how sharp the bend is at each point: kerbs go on the corners, plain white line on the straights
    const bend = p.map((q, i) => { const a = p[(i - 1 + n) % n], b = p[(i + 1) % n];
      const a1 = Math.atan2(q[0] - a[0], q[2] - a[2]), a2 = Math.atan2(b[0] - q[0], b[2] - q[2]);
      let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); });
    const KERB_A = [0.86, 0.12, 0.16], KERB_B = [0.95, 0.95, 0.95], WALL = [0.82, 0.82, 0.84], WALL2 = [0.2, 0.22, 0.26];

    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n], na = nrm[i], nb = nrm[(i + 1) % n];
      const m = chunkOf((a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
      const sharp = Math.max(bend[i], bend[(i + 1) % n]) > 0.055;
      const col = sharp ? ((i >> 1) % 2 ? KERB_A : KERB_B) : KERB_B;
      const kw = sharp ? 1.9 : 0.45, ky = 0.07;
      // kerb / edge line down both sides
      for (const sg of [1, -1]) {
        const a0 = [a[0] + na[0] * HW * sg, a[1] + ky, a[2] + na[1] * HW * sg];
        const a1 = [a[0] + na[0] * (HW + kw) * sg, a[1] + ky, a[2] + na[1] * (HW + kw) * sg];
        const b0 = [b[0] + nb[0] * HW * sg, b[1] + ky, b[2] + nb[1] * HW * sg];
        const b1 = [b[0] + nb[0] * (HW + kw) * sg, b[1] + ky, b[2] + nb[1] * (HW + kw) * sg];
        m.quad(a0, a1, b1, b0, K.hex(col), K.MAT.TILE);
      }
      // armco on the outside of the quick corners, every other segment so it reads as posts and rail
      if (sharp && i % 2 === 0) {
        const sg = bend[i] > 0 ? 1 : -1, o = HW + 3.4;
        const x0 = a[0] + na[0] * o * sg, z0 = a[2] + na[1] * o * sg, x1 = b[0] + nb[0] * o * sg, z1 = b[2] + nb[1] * o * sg;
        if (!W.blocked(x0, z0, 1) && W.isLand(x0, z0)) {
          const yy = (a[1] + b[1]) / 2;
          m.box((x0 + x1) / 2, yy + 0.62, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + 0.3, 0.26, 0.14,
            Math.atan2(x1 - x0, z1 - z0), K.hex(WALL), K.MAT.METAL);
          m.box(x0, yy + 0.32, z0, 0.13, 0.34, 0.13, 0, K.hex(WALL2), K.MAT.METAL);
        }
      }
    }
    // start / finish: a painted grid plus a gantry
    const s0 = T.start | 0, a = p[s0], na = nrm[s0];
    for (let c = 0; c < 10; c++) for (let r = 0; r < 2; r++) {
      const t = (c / 10 - 0.5) * 2 * HW, u = r * 1.5 - 0.75;
      const cx = a[0] + na[0] * t + na[1] * u, cz = a[2] + na[1] * t - na[0] * u;
      const m = chunkOf(cx, cz);
      m.box(cx, a[1] + 0.08, cz, HW / 10, 0.02, 0.75, Math.atan2(na[1], -na[0]),
        K.hex((c + r) % 2 ? [0.96, 0.96, 0.96] : [0.08, 0.08, 0.1]), K.MAT.TILE);
    }
    { const m = chunkOf(a[0], a[2]), yaw = Math.atan2(na[1], -na[0]);
      for (const sg of [1, -1]) m.box(a[0] + na[0] * (HW + 1.6) * sg, a[1] + 3, a[2] + na[1] * (HW + 1.6) * sg, 0.45, 3, 0.45, yaw, K.hex([0.18, 0.2, 0.26]), K.MAT.METAL);
      m.box(a[0], a[1] + 6.3, a[2], HW + 2, 0.55, 0.5, yaw, K.hex([0.1, 0.11, 0.15]), K.MAT.METAL);
      m.box(a[0], a[1] + 6.3, a[2] + 0.01, HW + 1.2, 0.34, 0.08, yaw, K.hex([0.95, 0.2, 0.55]), K.MAT.PAINT); }
    W.TRACK_START = [a[0], a[2]];
    // trees, rocks and fences planted before the circuit existed: drop any collider on the racing line
    if (W.colliders && W.colliders.length) {
      const HW2 = HW + 2.5, CELL = 48, grid = new Map();      // bucket the segments so each collider checks a handful
      const key = (ix, iz) => ix + ',' + iz;
      for (let i = 0; i < n; i++) { const q = p[i], b2 = p[(i + 1) % n];
        const x0 = Math.min(q[0], b2[0]) - HW2 - 4, x1 = Math.max(q[0], b2[0]) + HW2 + 4;
        const z0 = Math.min(q[2], b2[2]) - HW2 - 4, z1 = Math.max(q[2], b2[2]) + HW2 + 4;
        for (let ix = Math.floor(x0 / CELL); ix <= Math.floor(x1 / CELL); ix++)
          for (let iz = Math.floor(z0 / CELL); iz <= Math.floor(z1 / CELL); iz++) {
            const k = key(ix, iz); let a2 = grid.get(k); if (!a2) grid.set(k, a2 = []); a2.push(i); } }
      const keep = [];
      for (const c of W.colliders) { const cx = (c[0] + c[2]) / 2, cz = (c[1] + c[3]) / 2;
        const list = grid.get(key(Math.floor(cx / CELL), Math.floor(cz / CELL)));
        let near = false;
        if (list) { const rad = HW2 + Math.max(c[2] - c[0], c[3] - c[1]) / 2;
          for (const i of list) { const q = p[i], b2 = p[(i + 1) % n], dx = b2[0] - q[0], dz = b2[2] - q[2], L2 = dx * dx + dz * dz || 1;
            let t = ((cx - q[0]) * dx + (cz - q[2]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
            const px = q[0] + dx * t - cx, pz = q[2] + dz * t - cz;
            if (px * px + pz * pz < rad * rad) { near = true; break; } } }
        if (!near) keep.push(c); }
      const cut = W.colliders.length - keep.length;
      if (cut) { W.colliders.length = 0; keep.forEach((c) => W.colliders.push(c)); if (W.index) W.index(); }
    }
  }

  // ---------- checkpoints for the race ----------
  W.trackCheckpoints = function (count) {
    const T = W.TRACK; if (!T) return [];
    const n = T.pts.length, out = [];
    for (let i = 0; i < count; i++) { const q = T.pts[Math.round((T.start + i * n / count) % n)]; out.push([q[0], q[1], q[2]]); }
    return out;
  };
})();
