// Ludo Mela: classic Ludo, you (Red) against 3 computer players.
KM.register('ludo', function (api) {
  const U = api.util;
  const COL = [['#FF6B6B', '#E53935', '#9E1F1F'], ['#6FD36F', '#43A047', '#226B26'], ['#FFE666', '#FDD835', '#B59A0E'], ['#64B0FF', '#1E88E5', '#0F4F8F']];
  const NAMES = ['You', 'Green', 'Yellow', 'Blue'];
  const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
  const track = []; (function () {
    const p = (c, r) => track.push([c + 0.5, r + 0.5]);
    for (let r = 13; r >= 9; r--) p(6, r); for (let c = 5; c >= 0; c--) p(c, 8); p(0, 7); for (let c = 0; c <= 5; c++) p(c, 6);
    for (let r = 5; r >= 0; r--) p(6, r); p(7, 0); for (let r = 0; r <= 5; r++) p(8, r); for (let c = 9; c <= 14; c++) p(c, 6);
    p(14, 7); for (let c = 14; c >= 9; c--) p(c, 8); for (let r = 9; r <= 14; r++) p(8, r); p(7, 14); p(6, 14);
  })();
  const homeCol = [[7.5, 13.5], [7.5, 12.5], [7.5, 11.5], [7.5, 10.5], [7.5, 9.5]];
  const yard = [[1.8, 10.8], [4.2, 10.8], [1.8, 13.2], [4.2, 13.2]];
  const rot = (pt, n) => { let x = pt[0], y = pt[1]; for (let i = 0; i < n; i++) { const nx = 15 - y; y = x; x = nx; } return [x, y]; };
  let evT = 0, tokens, turn, dice, rolling, rollT, phase, movable, anim, wait, B, msg, winner, sixes;
  function layout(w, h) { const s = Math.min(w - 16, h * 0.7); B = { x: (w - s) / 2, y: Math.max(12, h * 0.04), s, cs: s / 15 }; }
  function cellOf(p, i) { const t = tokens[p][i]; if (t < 0) return rot(yard[i], p); if (t <= 50) return rot(track[t], p); if (t <= 55) return rot(homeCol[t - 51], p); return rot([7.5, 8.4], p); }
  const glob = (p, t) => (t + 13 * p) % 52;
  function reset() { tokens = [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]]; turn = 0; dice = 6; phase = 'roll'; movable = []; anim = null; wait = 0.4; winner = -1; sixes = 0; msg = 'Your turn: tap the dice'; api.hud('Ludo'); }
  function canMove(p, i, v) { const t = tokens[p][i]; if (t === 56) return false; if (t < 0) return v === 6; return t + v <= 56; }
  function startRoll() { rolling = true; rollT = 0.55; api.sfx('tap'); }
  function afterRoll() {
    rolling = false; movable = [0, 1, 2, 3].filter((i) => canMove(turn, i, dice));
    sixes = dice === 6 ? sixes + 1 : 0;
    if (sixes === 3) { sixes = 0; msg = NAMES[turn] + ' rolled three 6s'; return endTurn(false); }
    if (!movable.length) { msg = (turn === 0 ? 'No move. ' : '') + NAMES[turn] + ' rolled ' + dice; return endTurn(false); }
    if (turn === 0) { phase = 'pick'; msg = 'Tap a glowing token'; if (movable.length === 1 || movable.every((i) => tokens[0][i] === tokens[0][movable[0]])) { wait = 0.35; phase = 'auto'; } }
    else { phase = 'ai'; wait = 0.45; }
  }
  function aiPick(p) {
    let best = movable[0], bs = -1e9;
    movable.forEach((i) => {
      const t = tokens[p][i], n = t < 0 ? 0 : t + dice; let s = n;
      if (n === 56) s += 120; if (t < 0) s += 45;
      if (n <= 50) { const gl = glob(p, n); if (SAFE.indexOf(gl) >= 0) s += 25; for (let q = 0; q < 4; q++) if (q !== p) tokens[q].forEach((tq) => { if (tq >= 0 && tq <= 50 && glob(q, tq) === gl && SAFE.indexOf(gl) < 0) s += 80; }); }
      if (n > 50 && t <= 50) s += 30;
      if (s > bs) { bs = s; best = i; }
    });
    return best;
  }
  function move(i) {
    const p = turn, t = tokens[p][i]; const steps = t < 0 ? [0] : []; if (t >= 0) for (let k = 1; k <= dice; k++) steps.push(t + k);
    anim = { p, i, steps, k: 0, tm: 0 }; phase = 'anim'; movable = [];
  }
  function landed(p, i) {
    const t = tokens[p][i]; let extra = dice === 6, cap = false;
    if (t <= 50) { const gl = glob(p, t); if (SAFE.indexOf(gl) < 0) for (let q = 0; q < 4; q++) if (q !== p) tokens[q].forEach((tq, j) => { if (tq >= 0 && tq <= 50 && glob(q, tq) === gl) { tokens[q][j] = -1; cap = true; } }); }
    if (cap) { extra = true; api.sfx('hit'); api.vibrate(40); msg = NAMES[p] + (p === 0 ? ' cut a token!' : ' cut a token!'); evT = 1.4; }
    if (t === 56) { extra = true; api.sfx('coin'); msg = NAMES[p] + ' got a token home'; evT = 1.4; }
    if (tokens[p].every((x) => x === 56)) { winner = p; phase = 'end'; const home = tokens[0].filter((x) => x === 56).length; setTimeout(() => api.over(p === 0 ? { win: true, score: 100 + home * 10, title: 'You Won!', sub: 'All 4 tokens home', coins: 60 } : { score: home * 10, title: NAMES[p] + ' Won', sub: home + ' of your tokens home' }), 900); return; }
    endTurn(extra);
  }
  function endTurn(extra) { if (!extra) { turn = (turn + 1) % 4; sixes = 0; } phase = 'roll'; wait = turn === 0 ? 0.2 : 0.55; if (turn === 0 && !msg.startsWith('No')) msg = extra ? 'Extra turn! Tap the dice' : 'Your turn: tap the dice'; }
  layout(api.w, api.h); reset();
  function diceRect() { const s = 74; return { x: api.w / 2 - s / 2, y: B.y + B.s + Math.max(24, (api.h - B.y - B.s - s) / 2 - 10), s }; }
  return {
    resize: layout,
    tap(x, y) {
      if (winner >= 0) return;
      const d = diceRect();
      if (turn === 0 && phase === 'roll' && !rolling && y > B.y + B.s + 10) { startRoll(); return; }
      if (turn === 0 && phase === 'pick') {
        let pick = -1, bd = 1e9;
        movable.forEach((i) => { const c = cellOf(0, i), px = B.x + c[0] * B.cs, py = B.y + c[1] * B.cs, dd = Math.hypot(px - x, py - y); if (dd < B.cs * 1.3 && dd < bd) { bd = dd; pick = i; } });
        if (pick >= 0) move(pick);
      }
    },
    update(dt) {
      evT -= dt;
      if (winner >= 0) return;
      if (rolling) { rollT -= dt; dice = U.randi(1, 6); if (rollT <= 0) { dice = U.randi(1, 6); afterRoll(); } return; }
      if (phase === 'anim') {
        anim.tm += dt; if (anim.tm > 0.13) { anim.tm = 0; tokens[anim.p][anim.i] = anim.steps[anim.k]; anim.k++; api.sfx('pop'); if (anim.k >= anim.steps.length) { const a = anim; anim = null; landed(a.p, a.i); } }
        return;
      }
      if (wait > 0) { wait -= dt; return; }
      if (phase === 'roll' && turn !== 0) startRoll();
      else if (phase === 'ai') move(aiPick(turn));
      else if (phase === 'auto') move(movable[0]);
    },
    draw(g, w, h) {
      const bgG = g.createLinearGradient(0, 0, 0, h); bgG.addColorStop(0, '#2B1B5E'); bgG.addColorStop(1, '#120D2E'); g.fillStyle = bgG; g.fillRect(0, 0, w, h);
      const cs = B.cs, X = (c) => B.x + c * cs, Y = (r) => B.y + r * cs;
      U.tile(g, B.x - 8, B.y - 8, B.s + 16, B.s + 26, 18, '#FFFFFF', '#EDE7F6', '#9C8FCF', 10);
      // yards
      [[0, 9], [0, 0], [9, 0], [9, 9]].forEach((o, p) => {
        const c = COL[p]; U.rr(g, X(o[0]) + 2, Y(o[1]) + 2, cs * 6 - 4, cs * 6 - 4, cs * 0.6); g.fillStyle = c[1]; g.fill();
        U.rr(g, X(o[0] + 0.9), Y(o[1] + 0.9), cs * 4.2, cs * 4.2, cs * 0.5); g.fillStyle = '#fff'; g.fill();
        [[1.8, 1.8], [4.2, 1.8], [1.8, 4.2], [4.2, 4.2]].forEach((q) => { g.beginPath(); g.arc(X(o[0] + q[0] - 0.95 + 0.95), Y(o[1] + q[1] - 0.95 + 0.95), cs * 0.62, 0, 7); g.fillStyle = c[0]; g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; });
      });
      // track cells
      track.forEach((pt, i) => {
        const x = X(pt[0] - 0.5), y = Y(pt[1] - 0.5);
        let fill = '#fff'; [0, 13, 26, 39].forEach((s, p) => { if (i === s) fill = COL[p][1]; });
        g.fillStyle = fill; g.fillRect(x, y, cs, cs); g.strokeStyle = '#B9AEDC'; g.lineWidth = 1; g.strokeRect(x, y, cs, cs);
        if (SAFE.indexOf(i) >= 0 && [0, 13, 26, 39].indexOf(i) < 0) star(g, x + cs / 2, y + cs / 2, cs * 0.32, '#9C8FCF');
      });
      for (let p = 0; p < 4; p++) homeCol.forEach((pt) => { const q = rot(pt, p); g.fillStyle = COL[p][1]; g.fillRect(X(q[0] - 0.5), Y(q[1] - 0.5), cs, cs); g.strokeStyle = '#fff'; g.strokeRect(X(q[0] - 0.5), Y(q[1] - 0.5), cs, cs); });
      // centre triangles
      const cx = X(7.5), cy = Y(7.5), hs = cs * 1.5;
      [[[-1, 1], [1, 1]], [[-1, -1], [-1, 1]], [[1, -1], [-1, -1]], [[1, 1], [1, -1]]].forEach((tri, p) => { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + tri[0][0] * hs, cy + tri[0][1] * hs); g.lineTo(cx + tri[1][0] * hs, cy + tri[1][1] * hs); g.closePath(); g.fillStyle = COL[p][1]; g.fill(); });
      star(g, cx, cy, cs * 0.5, '#fff');
      // tokens (group same cell)
      const spots = {};
      for (let p = 0; p < 4; p++) for (let i = 0; i < 4; i++) { const c = cellOf(p, i), k = c[0].toFixed(1) + ',' + c[1].toFixed(1); (spots[k] = spots[k] || []).push([p, i, c]); }
      const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 160);
      Object.keys(spots).forEach((k) => {
        const list = spots[k];
        list.forEach((it, n) => {
          const off = list.length > 1 ? (n - (list.length - 1) / 2) * cs * 0.28 : 0;
          const px = X(it[2][0]) + off, py = Y(it[2][1]), r = cs * (list.length > 1 ? 0.34 : 0.4), c = COL[it[0]];
          const sel = it[0] === 0 && (phase === 'pick') && movable.indexOf(it[1]) >= 0;
          if (sel) { g.beginPath(); g.arc(px, py, r * (1.35 + pulse * 0.25), 0, 7); g.fillStyle = 'rgba(255,215,64,.55)'; g.fill(); }
          g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(px, py + r * 0.6, r, r * 0.4, 0, 0, 7); g.fill();
          g.fillStyle = c[2]; g.beginPath(); g.arc(px, py + r * 0.18, r, 0, 7); g.fill();
          const tg = g.createRadialGradient(px - r * 0.35, py - r * 0.4, 1, px, py, r); tg.addColorStop(0, c[0]); tg.addColorStop(1, c[1]);
          g.fillStyle = tg; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill();
          g.strokeStyle = '#fff'; g.lineWidth = Math.max(1.5, r * 0.18); g.beginPath(); g.arc(px, py, r * 0.62, 0, 7); g.stroke();
        });
      });
      // dice + whose turn
      const d = diceRect(), c = COL[turn];
      U.text(g, winner >= 0 ? NAMES[winner] + ' won!' : (evT > 0 || turn === 0) ? msg : NAMES[turn] + ' is playing...', w / 2, d.y - 16, 16, '#fff', 'center', 800);
      const glow = turn === 0 && phase === 'roll' && !rolling;
      if (glow) { g.shadowColor = '#FFD740'; g.shadowBlur = 18 + pulse * 10; }
      U.tile(g, d.x, d.y, d.s, d.s, 16, '#FFFFFF', '#E8E3F7', c[2], 8); g.shadowBlur = 0;
      const pip = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[dice];
      const dcx = d.x + d.s / 2 + (rolling ? U.rand(-3, 3) : 0), dcy = d.y + (d.s - 8) / 2;
      pip.forEach((q) => { g.fillStyle = c[1]; g.beginPath(); g.arc(dcx + q[0] * d.s * 0.24, dcy + q[1] * d.s * 0.24, d.s * 0.085, 0, 7); g.fill(); });
      // player chips
      const chipY = d.y + d.s / 2 - 4;
      [[0, d.x - 70], [1, d.x - 130], [2, d.x + d.s + 70], [3, d.x + d.s + 130]].forEach((pc) => {
        const p = pc[0], x = pc[1]; if (x < 20 || x > w - 20) return;
        g.globalAlpha = p === turn ? 1 : 0.45; g.fillStyle = COL[p][1]; g.beginPath(); g.arc(x, chipY, 16, 0, 7); g.fill(); g.globalAlpha = 1;
        U.text(g, String(tokens[p].filter((t) => t === 56).length), x, chipY + 1, 15, '#fff', 'center', 900);
      });
    }
  };
  function star(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
});
