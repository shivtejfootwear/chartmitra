// Stack Tower: tap to drop the moving block. Only the overlapping part stays.
KM.register('stack', function (api) {
  const U = api.util;
  let blocks, cur, dir, score, dead, cam, debris, combo, started, msg, msgT;
  function reset() { blocks = [{ x: -2, z: -2, w: 4, d: 4, y: 0, h: 20 }]; score = 0; dead = false; cam = 0; debris = []; combo = 0; started = false; msg = 'Tap to drop'; msgT = 99; spawn(); }
  function spawn() {
    const t = blocks[blocks.length - 1], axis = blocks.length % 2 ? 'x' : 'z';
    cur = { x: t.x, z: t.z, w: t.w, d: t.d, y: t.y + 1, h: (t.h + 9) % 360, axis };
    cur[axis] = t[axis] - 6; dir = 1;
  }
  function place() {
    const t = blocks[blocks.length - 1], a = cur.axis, s = a === 'x' ? 'w' : 'd';
    const a1 = cur[a], a2 = cur[a] + cur[s], b1 = t[a], b2 = t[a] + t[s];
    const o1 = Math.max(a1, b1), o2 = Math.min(a2, b2);
    if (o2 - o1 <= 0.02) { debris.push(Object.assign({}, cur, { vy: 0 })); dead = true; api.vibrate(60); api.sfx('lose'); setTimeout(() => api.over({ score, sub: score + ' blocks high' }), 700); return; }
    if (Math.abs(a1 - b1) < 0.12) { cur[a] = t[a]; combo++; msg = combo > 1 ? 'Perfect x' + combo : 'Perfect!'; msgT = 0.8; api.sfx('coin'); if (combo % 3 === 0) { cur.w = Math.min(4, cur.w + 0.3); cur.d = Math.min(4, cur.d + 0.3); } }
    else {
      combo = 0; api.sfx('pop');
      const cut = Object.assign({}, cur, { vy: 0 });
      if (a1 < b1) { cut[s] = b1 - a1; cur[a] = b1; } else { cut[a] = b2; cut[s] = a2 - b2; }
      cur[s] = o2 - o1; debris.push(cut);
    }
    blocks.push(cur); score++; api.hud(score + ''); spawn();
  }
  reset(); api.hud('0');
  return {
    tap() { if (dead) return; if (!started) { started = true; msgT = 0; return; } place(); },
    update(dt) {
      if (!dead && started) {
        const sp = 4 + Math.min(score, 40) * 0.12, t = blocks[blocks.length - 1], a = cur.axis;
        cur[a] += dir * sp * dt;
        if (cur[a] > t[a] + 6) dir = -1; if (cur[a] < t[a] - 6) dir = 1;
      }
      cam = U.lerp(cam, Math.max(0, blocks.length - 5), dt * 3);
      debris.forEach((p) => { p.vy += 18 * dt; p.y -= p.vy * dt; });
      debris = debris.filter((p) => p.y > cam - 12);
      msgT -= dt;
    },
    draw(g, w, h) {
      const top = blocks[blocks.length - 1].h;
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, `hsl(${(top + 200) % 360},45%,22%)`); bg.addColorStop(1, `hsl(${(top + 160) % 360},55%,48%)`);
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      const s = Math.min(w, h) / 13, cx = w / 2, cy = h * 0.62, bh = s * 0.75;
      const P = (x, y, z) => [cx + (x - z) * s * 0.866, cy - (x + z) * s * 0.5 - (y - cam) * bh];
      function box(b, alpha) {
        const x0 = b.x, x1 = b.x + b.w, z0 = b.z, z1 = b.z + b.d, yb = b.y, yt = b.y + 1;
        const face = (pts, col) => { g.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1], p[2]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = col; g.fill(); };
        g.globalAlpha = alpha;
        face([[x0, yb, z0], [x1, yb, z0], [x1, yt, z0], [x0, yt, z0]], `hsl(${b.h},65%,46%)`);
        face([[x0, yb, z0], [x0, yb, z1], [x0, yt, z1], [x0, yt, z0]], `hsl(${b.h},65%,36%)`);
        face([[x0, yt, z0], [x1, yt, z0], [x1, yt, z1], [x0, yt, z1]], `hsl(${b.h},75%,64%)`);
        g.globalAlpha = 1;
      }
      // base column under the first block
      const base = blocks[0];
      for (let i = -14; i < 0; i++) box({ x: base.x, z: base.z, w: base.w, d: base.d, y: i, h: base.h }, 1);
      blocks.forEach((b) => box(b, 1));
      debris.forEach((b) => box(b, 0.9));
      if (!dead) box(cur, 1);
      U.text(g, String(score), w / 2, h * 0.12, Math.round(s * 1.6), '#fff', 'center', 900, 'rgba(0,0,0,.25)');
      if (msgT > 0) U.text(g, msg, w / 2, h * 0.2, Math.round(s * 0.7), '#FFF3B0', 'center', 800, 'rgba(0,0,0,.3)');
    },
    resize() {}
  };
});
