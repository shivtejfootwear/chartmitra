// Metro Dash: endless runner on train tracks. Swipe left/right to change lane, up to jump, down to slide.
KM.register('metro', function (api) {
  const U = api.util, LW = 0.36, PZ = 2.0;
  let W, H, hy, F, objs, lane, px, py, vy, slide, speed, dist, coins, dead, nextZ, run, sky;
  function layout(w, h) { W = w; H = h; hy = h * 0.34; F = h * 0.9; sky = []; for (let i = 0; i < 18; i++) sky.push([U.rand(0, w), U.rand(0.35, 1), U.rand(26, 70)]); }
  function reset() { objs = []; lane = 0; px = 0; py = 0; vy = 0; slide = 0; speed = 9; dist = 0; coins = 0; dead = false; nextZ = 18; run = 0; }
  function proj(x, y, z) { const s = F / z; return [W / 2 + x * s, hy + (1.15 - y) * s, s]; }
  function spawnRow(z) {
    const lanes = [-1, 0, 1].sort(() => Math.random() - 0.5), kinds = ['train', 'barrier', 'bar'];
    const blockCount = Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < blockCount; i++) {
      const k = kinds[U.randi(0, dist < 200 ? 1 : 2)];
      objs.push({ k, l: lanes[i], z, len: k === 'train' ? U.rand(5, 9) : 0.3, col: ['#E53935', '#1E88E5', '#43A047', '#FB8C00'][U.randi(0, 3)] });
    }
    const cl = lanes[2]; for (let j = 0; j < 5; j++) objs.push({ k: 'coin', l: cl, z: z + j * 1.1, len: 0.2 });
  }
  layout(api.w, api.h); reset();
  function act(dir) {
    if (dead) return;
    if (dir === 'left' && lane > -1) { lane--; api.sfx('tap'); }
    if (dir === 'right' && lane < 1) { lane++; api.sfx('tap'); }
    if (dir === 'up' && py <= 0.001) { vy = 4.2; slide = 0; api.sfx('pop'); }
    if (dir === 'down') { slide = 0.7; vy = Math.min(vy, -6); }
  }
  return {
    resize: layout,
    swipe: act,
    tap(x) { act(x < W / 2 ? 'left' : 'right'); },
    update(dt) {
      if (dead) return;
      speed = Math.min(20, 9 + dist / 120); const dz = speed * dt;
      dist += dz; run += dt * speed;
      objs.forEach((o) => { o.z -= dz; });
      objs = objs.filter((o) => o.z + o.len > 0.4 && !o.got);
      nextZ -= dz; if (nextZ < 40) { spawnRow(nextZ + 12); nextZ += U.rand(9, 14) - Math.min(4, dist / 400); }
      px = U.lerp(px, lane * LW, Math.min(1, dt * 14));
      vy -= 13 * dt; py = Math.max(0, py + vy * dt); if (py === 0) vy = 0; slide = Math.max(0, slide - dt);
      for (const o of objs) {
        if (Math.abs(o.l * LW - px) > LW * 0.45) continue;
        if (o.z > PZ + 0.3 || o.z + o.len < PZ - 0.3) continue;
        if (o.k === 'coin') { o.got = true; coins++; api.sfx('coin'); continue; }
        const hit = o.k === 'train' || (o.k === 'barrier' && py < 0.32) || (o.k === 'bar' && slide <= 0);
        if (hit) { dead = true; api.sfx('hit'); api.vibrate(120); const sc = Math.floor(dist) + coins * 10; setTimeout(() => api.over({ score: sc, sub: Math.floor(dist) + ' m · ' + coins + ' coins', coins: coins + Math.floor(dist / 100) }), 700); break; }
      }
      api.hud(Math.floor(dist) + ' m  ● ' + coins);
    },
    draw(g, w, h) {
      let gr = g.createLinearGradient(0, 0, 0, hy); gr.addColorStop(0, '#5BA8FF'); gr.addColorStop(1, '#BFE3FF'); g.fillStyle = gr; g.fillRect(0, 0, w, hy + 2);
      g.fillStyle = '#FFE9A8'; g.beginPath(); g.arc(w * 0.78, hy * 0.35, 26, 0, 7); g.fill();
      sky.forEach((b, i) => { g.fillStyle = i % 2 ? '#7A8DB8' : '#6A7CA6'; g.fillRect(b[0] - b[2] / 2, hy - b[1] * hy * 0.5, b[2], b[1] * hy * 0.5); });
      gr = g.createLinearGradient(0, hy, 0, h); gr.addColorStop(0, '#9C8A70'); gr.addColorStop(1, '#6E5E48'); g.fillStyle = gr; g.fillRect(0, hy, w, h - hy);
      // gravel bed per lane, sleepers and rails
      [-1, 0, 1].forEach((l) => {
        const a = proj(l * LW - LW * 0.42, 0, 60), b = proj(l * LW + LW * 0.42, 0, 60), c = proj(l * LW + LW * 0.42, 0, 0.9), d = proj(l * LW - LW * 0.42, 0, 0.9);
        g.fillStyle = '#857660'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.fill();
        for (let z = 40 - (run % 1.2); z > 1; z -= 1.2) { const p = proj(l * LW - LW * 0.36, 0, z), q = proj(l * LW + LW * 0.36, 0, z); g.fillStyle = '#5D4630'; g.fillRect(p[0], p[1] - p[2] * 0.012, q[0] - p[0], Math.max(1, p[2] * 0.03)); }
        [-0.22, 0.22].forEach((o) => { const p = proj(l * LW + o * LW, 0.02, 60), q = proj(l * LW + o * LW, 0.02, 1); g.strokeStyle = '#D7DCE4'; g.lineWidth = 3; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); });
      });
      // objects far to near
      objs.slice().sort((a, b) => b.z - a.z).forEach((o) => {
        if (o.z < 0.6) return; const x = o.l * LW;
        if (o.k === 'coin') { const p = proj(x, 0.25 + Math.sin(o.z * 2) * 0.03, o.z), r = p[2] * 0.06; g.fillStyle = '#C47A00'; g.beginPath(); g.ellipse(p[0], p[1], r * 0.75, r, 0, 0, 7); g.fill(); g.fillStyle = '#FFD23F'; g.beginPath(); g.ellipse(p[0] - r * 0.1, p[1], r * 0.6, r * 0.85, 0, 0, 7); g.fill(); return; }
        if (o.k === 'train') {
          const hw = LW * 0.44, ht = 1.0, z0 = Math.max(0.7, o.z), z1 = o.z + o.len;
          const f1 = proj(x - hw, 0, z0), f2 = proj(x + hw, ht, z0), t1 = proj(x - hw, ht, z1), t2 = proj(x + hw, ht, z1);
          g.fillStyle = U.shade(o.col, -0.25); g.beginPath(); g.moveTo(f1[0], f2[1]); g.lineTo(t1[0], t1[1]); g.lineTo(t2[0], t2[1]); g.lineTo(f2[0], f2[1]); g.fill();
          const side = x < 0 ? [f2[0], proj(x + hw, 0, z1)[0], proj(x + hw, 0, z0)] : [f1[0], proj(x - hw, 0, z1)[0], f1];
          g.fillStyle = U.shade(o.col, -0.45); g.beginPath(); if (x < 0) { const b1 = proj(x + hw, 0, z0), b2 = proj(x + hw, 0, z1); g.moveTo(f2[0], f2[1]); g.lineTo(t2[0], t2[1]); g.lineTo(b2[0], b2[1]); g.lineTo(b1[0], b1[1]); } else if (x > 0) { const b1 = proj(x - hw, 0, z0), b2 = proj(x - hw, 0, z1); g.moveTo(f1[0], f2[1]); g.lineTo(t1[0], t1[1]); g.lineTo(b2[0], b2[1]); g.lineTo(b1[0], b1[1]); } g.fill();
          const fw = f2[0] - f1[0], fh = f1[1] - f2[1];
          U.rr(g, f1[0], f2[1], fw, fh, fw * 0.12); g.fillStyle = o.col; g.fill();
          g.fillStyle = '#1B2A44'; U.rr(g, f1[0] + fw * 0.12, f2[1] + fh * 0.12, fw * 0.76, fh * 0.3, fw * 0.06); g.fill();
          g.fillStyle = '#FFF6C2'; g.beginPath(); g.arc(f1[0] + fw * 0.22, f2[1] + fh * 0.72, fw * 0.07, 0, 7); g.arc(f1[0] + fw * 0.78, f2[1] + fh * 0.72, fw * 0.07, 0, 7); g.fill();
          g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(f1[0], f2[1] + fh * 0.5, fw, fh * 0.05);
          return;
        }
        const hw = LW * 0.44, y0 = o.k === 'bar' ? 0.55 : 0, y1 = o.k === 'bar' ? 0.75 : 0.3;
        const a = proj(x - hw, y1, o.z), b = proj(x + hw, y0, o.z);
        if (o.k === 'bar') { const l1 = proj(x - hw, 0, o.z); g.fillStyle = '#555'; g.fillRect(a[0], a[1], a[2] * 0.02, l1[1] - a[1]); g.fillRect(b[0] - a[2] * 0.02, a[1], a[2] * 0.02, l1[1] - a[1]); }
        g.fillStyle = '#FFFFFF'; g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
        const stripes = 5, sw = (b[0] - a[0]) / stripes; g.fillStyle = '#E53935';
        for (let i = 0; i < stripes; i += 2) g.fillRect(a[0] + i * sw, a[1], sw, b[1] - a[1]);
      });
      // runner (seen from behind)
      const p = proj(px, py, PZ), s = p[2] * 0.18, sl = slide > 0;
      g.fillStyle = 'rgba(0,0,0,.25)'; const sh = proj(px, 0, PZ); g.beginPath(); g.ellipse(sh[0], sh[1], s * 0.9, s * 0.25, 0, 0, 7); g.fill();
      const leg = Math.sin(run * 2.2) * s * 0.35;
      g.save(); g.translate(p[0], p[1]);
      if (sl) { U.rr(g, -s * 0.9, -s * 0.9, s * 1.8, s * 0.8, s * 0.3); g.fillStyle = '#2F80ED'; g.fill(); g.fillStyle = '#F2C29B'; g.beginPath(); g.arc(s * 0.6, -s * 1.1, s * 0.35, 0, 7); g.fill(); }
      else {
        g.fillStyle = '#263238'; U.rr(g, -s * 0.42, -s * 1.1 + Math.max(0, leg), s * 0.34, s * 1.1, s * 0.15); g.fill(); U.rr(g, s * 0.08, -s * 1.1 + Math.max(0, -leg), s * 0.34, s * 1.1, s * 0.15); g.fill();
        g.fillStyle = '#FF5C8A'; U.rr(g, -s * 0.55, -s * 2.1, s * 1.1, s * 1.15, s * 0.3); g.fill();
        g.fillStyle = '#FFD23F'; U.rr(g, -s * 0.38, -s * 1.95, s * 0.76, s * 0.7, s * 0.2); g.fill();
        g.fillStyle = '#3A2410'; g.beginPath(); g.arc(0, -s * 2.45, s * 0.42, 0, 7); g.fill();
        g.fillStyle = '#2F80ED'; g.beginPath(); g.arc(0, -s * 2.55, s * 0.42, Math.PI, 0); g.fill(); g.fillRect(-s * 0.1, -s * 2.62, s * 0.7, s * 0.12);
      }
      g.restore();
      if (dist < 25) U.text(g, 'Swipe to dodge · up to jump · down to slide', w / 2, h * 0.5, 16, '#fff', 'center', 800, 'rgba(0,0,0,.5)');
    }
  };
});
