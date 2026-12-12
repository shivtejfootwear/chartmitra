// Arrow Mela: tap an arrow; it flies out only if nothing blocks its way. Clear the board.
KM.register('arrow', function (api) {
  const U = api.util;
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // right, down, left, up
  const PAL = [['#FFE3A8', '#FFB020', '#C47A00'], ['#FFB3C9', '#FF5C8A', '#B3245A'], ['#B5F5E8', '#5CE1C6', '#239E86'], ['#FFFFFF', '#DCD6F5', '#9C93C9']];
  let n, grid, level, hearts, cleared, flying, shake, W, H, board, lights, msgT, levelClear;
  function gen(size) {
    for (let tries = 0; tries < 40; tries++) {
      const gr = []; for (let y = 0; y < size; y++) { gr.push(new Array(size).fill(null)); }
      const target = Math.floor(size * size * U.rand(0.72, 0.86));
      let placed = 0, guard = 0;
      while (placed < target && guard++ < 4000) {
        const x = U.randi(0, size - 1), y = U.randi(0, size - 1); if (gr[y][x]) continue;
        const d = U.randi(0, 3); let cx = x + DIRS[d][0], cy = y + DIRS[d][1], ok = true;
        while (cx >= 0 && cy >= 0 && cx < size && cy < size) { if (gr[cy][cx]) { ok = false; break; } cx += DIRS[d][0]; cy += DIRS[d][1]; }
        if (ok) { gr[y][x] = { d, c: U.randi(0, 3) }; placed++; }
      }
      if (placed >= target * 0.9) return gr;
    }
    return null;
  }
  function startLevel() {
    n = Math.min(4 + Math.floor((level + 1) / 2), 8);
    grid = gen(n); flying = []; levelClear = false; msgT = 1.4;
    api.hud('Level ' + level + '  ' + '♥'.repeat(hearts));
  }
  function layout(w, h) {
    W = w; H = h; const size = Math.min(w - 28, h * 0.62);
    board = { x: (w - size) / 2, y: h * 0.17, s: size };
    lights = []; for (let i = 0; i < 14; i++) lights.push([w * (i + 0.5) / 14, h * 0.06 + (i % 2) * 14, ['#FFB020', '#FF5C8A', '#5CE1C6', '#FFE3A8'][i % 4]]);
  }
  function free(x, y, d) { let cx = x + DIRS[d][0], cy = y + DIRS[d][1]; while (cx >= 0 && cy >= 0 && cx < n && cy < n) { if (grid[cy][cx]) return false; cx += DIRS[d][0]; cy += DIRS[d][1]; } return true; }
  function left() { let c = 0; grid.forEach((r) => r.forEach((v) => { if (v) c++; })); return c; }
  level = 1; hearts = 3; cleared = 0; shake = null; layout(api.w, api.h); startLevel();
  return {
    resize: layout,
    tap(px, py) {
      if (levelClear) return;
      const cs = board.s / n, x = Math.floor((px - board.x) / cs), y = Math.floor((py - board.y) / cs);
      if (x < 0 || y < 0 || x >= n || y >= n || !grid[y][x]) return;
      const a = grid[y][x];
      if (free(x, y, a.d)) {
        grid[y][x] = null; flying.push({ x, y, d: a.d, c: a.c, t: 0 }); cleared++; api.sfx('pop');
        if (!left()) { levelClear = true; api.sfx('win'); api.coins(10 + level * 2); setTimeout(() => { level++; startLevel(); }, 1100); }
      } else {
        shake = { x, y, t: 0.35 }; hearts--; api.sfx('hit'); api.vibrate(50);
        api.hud('Level ' + level + '  ' + '♥'.repeat(Math.max(0, hearts)));
        if (hearts <= 0) setTimeout(() => api.over({ score: cleared, sub: 'Reached level ' + level, scoreText: cleared + ' arrows' }), 500);
      }
    },
    update(dt) { flying.forEach((f) => { f.t += dt * 2.2; }); flying = flying.filter((f) => f.t < 1.4); if (shake) { shake.t -= dt; if (shake.t <= 0) shake = null; } msgT -= dt; },
    draw(g, w, h) {
      let bg = g.createRadialGradient(w / 2, 0, 10, w / 2, 0, h); bg.addColorStop(0, '#4B2E9E'); bg.addColorStop(1, '#120D2E');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, h * 0.05); lights.forEach((l) => g.lineTo(l[0], l[1])); g.lineTo(w, h * 0.05); g.stroke();
      lights.forEach((l, i) => { const on = (Math.floor(Date.now() / 400) + i) % 3; g.fillStyle = l[2]; g.globalAlpha = on ? 1 : 0.4; g.shadowColor = l[2]; g.shadowBlur = 14; g.beginPath(); g.arc(l[0], l[1] + 4, 5, 0, 7); g.fill(); });
      g.globalAlpha = 1; g.shadowBlur = 0;
      const b = board, cs = b.s / n, pad = cs * 0.08;
      U.tile(g, b.x - 12, b.y - 12, b.s + 24, b.s + 34, 22, '#3B2D85', '#2A2060', '#17113A', 12);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const v = grid[y][x], px = b.x + x * cs + pad, py = b.y + y * cs + pad, sz = cs - pad * 2;
        if (!v) { U.rr(g, px, py, sz, sz * 0.92, sz * 0.2); g.fillStyle = 'rgba(10,8,30,.45)'; g.fill(); continue; }
        let ox = 0; if (shake && shake.x === x && shake.y === y) ox = Math.sin(shake.t * 60) * 5;
        const p = PAL[v.c]; U.tile(g, px + ox, py, sz, sz, sz * 0.2, p[0], p[1], p[2], sz * 0.1);
        drawArrow(g, px + ox + sz / 2, py + sz * 0.45, sz * 0.32, v.d, '#1A1438');
      }
      flying.forEach((f) => {
        const sz = cs - pad * 2, dist = f.t * Math.max(w, h);
        const px = b.x + f.x * cs + pad + DIRS[f.d][0] * dist, py = b.y + f.y * cs + pad + DIRS[f.d][1] * dist;
        const p = PAL[f.c]; g.globalAlpha = Math.max(0, 1 - f.t * 0.6);
        g.shadowColor = p[1]; g.shadowBlur = 20; U.tile(g, px, py, sz, sz, sz * 0.2, p[0], p[1], p[2], sz * 0.1); g.shadowBlur = 0;
        drawArrow(g, px + sz / 2, py + sz * 0.45, sz * 0.32, f.d, '#1A1438'); g.globalAlpha = 1;
      });
      const ty = b.y + b.s + 50;
      U.text(g, levelClear ? 'Board clear! +' + (10 + level * 2) + ' coins' : 'Tap an arrow with a free path', w / 2, ty, 18, levelClear ? '#5CE1C6' : '#DCD6F5', 'center', 800);
      U.text(g, 'Arrows left: ' + left(), w / 2, ty + 30, 15, '#C9C2E8', 'center', 700);
      if (msgT > 0) U.text(g, 'Level ' + level, w / 2, h * 0.11, 30, '#FFD27A', 'center', 900, '#8A4B00');
    }
  };
  function drawArrow(g, cx, cy, r, d, col) {
    g.save(); g.translate(cx, cy); g.rotate(d * Math.PI / 2);
    g.strokeStyle = col; g.lineWidth = Math.max(3, r * 0.32); g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(r * 0.3, -r * 0.65); g.lineTo(r, 0); g.lineTo(r * 0.3, r * 0.65); g.stroke(); g.restore();
  }
});
