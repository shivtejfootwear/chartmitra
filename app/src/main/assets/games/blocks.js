// Rangoli Blocks: drag pieces onto the 8x8 board. Full rows or columns clear.
KM.register('blocks', function (api) {
  const U = api.util, N = 8;
  const COLS = [['#FF8DB3', '#FF4F8B', '#B3245A'], ['#FFC66B', '#FFA41B', '#B86E00'], ['#7CF0DD', '#3DDBC3', '#1F9C88'], ['#C9B6FF', '#A78BFA', '#6D4FD1'], ['#9EE07A', '#5CC23A', '#367A1E']];
  const SHAPES = [[[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [0, 1], [1, 1]],
    [[0, 0], [0, 1], [0, 2], [1, 2]], [[1, 0], [1, 1], [1, 2], [0, 2]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]],
    [[0, 0], [1, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1]]];
  let board, tray, score, combo, drag, B, T, pops, floatTxt, over;
  function layout(w, h) {
    const s = Math.min(w - 24, h * 0.58); B = { x: (w - s) / 2, y: h * 0.13, s, cs: s / N };
    T = { y: B.y + s + 30, h: Math.min(130, h - (B.y + s + 40)), w };
  }
  function newTray() { tray = [0, 1, 2].map(() => ({ sh: SHAPES[U.randi(0, SHAPES.length - 1)], c: U.randi(0, COLS.length - 1), used: false })); }
  function fits(sh, gx, gy) { return sh.every((p) => { const x = gx + p[0], y = gy + p[1]; return x >= 0 && y >= 0 && x < N && y < N && board[y][x] < 0; }); }
  function anyFit(sh) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(sh, x, y)) return true; return false; }
  function reset() { board = []; for (let i = 0; i < N; i++) board.push(new Array(N).fill(-1)); score = 0; combo = 0; drag = null; pops = []; floatTxt = []; over = false; newTray(); api.hud('0'); }
  function slot(i) { const sw = T.w / 3; return { x: sw * i, y: T.y, w: sw, h: T.h }; }
  function pieceSize(sh) { let mx = 0, my = 0; sh.forEach((p) => { mx = Math.max(mx, p[0]); my = Math.max(my, p[1]); }); return [mx + 1, my + 1]; }
  function place(pc, gx, gy) {
    pc.sh.forEach((p) => { board[gy + p[1]][gx + p[0]] = pc.c; });
    pc.used = true; let gained = pc.sh.length; api.sfx('tap');
    const rows = [], cols = [];
    for (let i = 0; i < N; i++) { if (board[i].every((v) => v >= 0)) rows.push(i); if (board.every((r) => r[i] >= 0)) cols.push(i); }
    const lines = rows.length + cols.length;
    if (lines) {
      combo++; gained += lines * 10 * lines + (combo > 1 ? combo * 5 : 0); api.sfx('coin'); api.vibrate(30);
      rows.forEach((r) => { for (let x = 0; x < N; x++) { pops.push({ x, y: r, c: board[r][x], t: 0 }); } });
      cols.forEach((c) => { for (let y = 0; y < N; y++) { pops.push({ x: c, y, c: board[y][c], t: 0 }); } });
      rows.forEach((r) => { for (let x = 0; x < N; x++) board[r][x] = -1; });
      cols.forEach((c) => { for (let y = 0; y < N; y++) board[y][c] = -1; });
      floatTxt.push({ s: (combo > 1 ? 'Combo x' + combo + '  ' : '') + '+' + gained, t: 0 });
    } else combo = 0;
    score += gained; api.hud(score.toLocaleString('en-IN'));
    if (tray.every((p) => p.used)) newTray();
    if (!tray.some((p) => !p.used && anyFit(p.sh))) { over = true; setTimeout(() => api.over({ score, sub: 'No space left' }), 600); }
  }
  layout(api.w, api.h); reset();
  return {
    resize: layout,
    down(x, y) {
      if (over || y < T.y - 10) return;
      const i = Math.min(2, Math.floor(x / (T.w / 3))), pc = tray[i]; if (!pc || pc.used) return;
      drag = { i, x, y };
    },
    move(x, y) { if (drag) { drag.x = x; drag.y = y; } },
    up() {
      if (!drag) return; const pc = tray[drag.i], cs = B.cs, sz = pieceSize(pc.sh);
      const gx = Math.round((drag.x - sz[0] * cs / 2 - B.x) / cs), gy = Math.round((drag.y - 90 - sz[1] * cs / 2 - B.y) / cs);
      if (fits(pc.sh, gx, gy)) place(pc, gx, gy); drag = null;
    },
    update(dt) { pops.forEach((p) => { p.t += dt * 2.5; }); pops = pops.filter((p) => p.t < 1); floatTxt.forEach((f) => { f.t += dt; }); floatTxt = floatTxt.filter((f) => f.t < 1.2); },
    draw(g, w, h) {
      const bg = g.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.45, h * 0.8); bg.addColorStop(0, '#5E1F40'); bg.addColorStop(1, '#2B0F1E');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.save(); g.translate(w / 2, B.y + B.s / 2); g.strokeStyle = 'rgba(255,164,27,.08)'; g.lineWidth = 10;
      for (let r = 1; r < 5; r++) { g.setLineDash([4, 14]); g.beginPath(); g.arc(0, 0, B.s * 0.25 * r, 0, 7); g.stroke(); }
      g.setLineDash([]); g.restore();
      const cs = B.cs;
      U.tile(g, B.x - 10, B.y - 10, B.s + 20, B.s + 30, 18, '#4A1B33', '#3A1328', '#1E0A15', 10);
      // preview where the dragged piece would land
      let ghost = null;
      if (drag) { const pc = tray[drag.i], sz = pieceSize(pc.sh); const gx = Math.round((drag.x - sz[0] * cs / 2 - B.x) / cs), gy = Math.round((drag.y - 90 - sz[1] * cs / 2 - B.y) / cs); if (fits(pc.sh, gx, gy)) ghost = { pc, gx, gy }; }
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const px = B.x + x * cs + 2, py = B.y + y * cs + 2, s = cs - 4, v = board[y][x];
        if (v < 0) { U.rr(g, px, py, s, s, s * 0.2); g.fillStyle = 'rgba(20,6,13,.55)'; g.fill(); }
        else { const c = COLS[v]; U.tile(g, px, py, s, s, s * 0.2, c[0], c[1], c[2], s * 0.12); }
      }
      if (ghost) ghost.pc.sh.forEach((p) => { const px = B.x + (ghost.gx + p[0]) * cs + 2, py = B.y + (ghost.gy + p[1]) * cs + 2; g.globalAlpha = 0.35; const c = COLS[ghost.pc.c]; U.tile(g, px, py, cs - 4, cs - 4, cs * 0.2, c[0], c[1], c[2]); g.globalAlpha = 1; });
      pops.forEach((p) => { const c = COLS[p.c], s = (cs - 4) * (1 + p.t * 0.6), px = B.x + p.x * cs + cs / 2 - s / 2, py = B.y + p.y * cs + cs / 2 - s / 2; g.globalAlpha = 1 - p.t; U.tile(g, px, py, s, s, s * 0.2, '#FFF6C2', c[0], c[2]); g.globalAlpha = 1; });
      tray.forEach((pc, i) => {
        if (pc.used || (drag && drag.i === i)) return;
        const sl = slot(i), sz = pieceSize(pc.sh), ps = Math.min(cs * 0.6, (sl.w - 24) / Math.max(sz[0], 3), (sl.h - 20) / Math.max(sz[1], 3));
        const ox = sl.x + sl.w / 2 - sz[0] * ps / 2, oy = sl.y + sl.h / 2 - sz[1] * ps / 2, c = COLS[pc.c];
        const dim = !anyFit(pc.sh); if (dim) g.globalAlpha = 0.35;
        pc.sh.forEach((p) => U.tile(g, ox + p[0] * ps + 1, oy + p[1] * ps + 1, ps - 2, ps - 2, ps * 0.2, c[0], c[1], c[2]));
        g.globalAlpha = 1;
      });
      if (drag) { const pc = tray[drag.i], sz = pieceSize(pc.sh), c = COLS[pc.c]; const ox = drag.x - sz[0] * cs / 2, oy = drag.y - 90 - sz[1] * cs / 2; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 16; pc.sh.forEach((p) => U.tile(g, ox + p[0] * cs + 2, oy + p[1] * cs + 2, cs - 4, cs - 4, cs * 0.2, c[0], c[1], c[2])); g.shadowBlur = 0; }
      floatTxt.forEach((f) => U.text(g, f.s, w / 2, B.y + B.s * 0.45 - f.t * 50, 30, '#FFF6C2', 'center', 900, 'rgba(0,0,0,.4)'));
      if (score === 0 && !drag) U.text(g, 'Drag a piece onto the board', w / 2, B.y - 30 < 30 ? 30 : B.y - 30, 16, '#E3BFCD', 'center', 700);
    }
  };
});
