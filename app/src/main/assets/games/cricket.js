// Gully Cricket: chase the target in 2 overs. Tap when the ball reaches the bat.
KM.register('cricket', function (api) {
  const U = api.util;
  let W, H, crowd, runs, wkts, balls, target, state, t, dur, tapT, line, onStumps, shot, msg, msgT, wait, swing, bowlT;
  const TOTAL_BALLS = 12, MAX_W = 3, HIT_T = 0.92, Z0 = 0.8, Z1 = 1.02;
  let fielders = [], early = '';
  function layout(w, h) { W = w; H = h; fielders = [[0.15, 0.33], [0.85, 0.31], [0.3, 0.27], [0.7, 0.27], [0.08, 0.5], [0.92, 0.48]]; crowd = []; for (let i = 0; i < 260; i++) crowd.push([Math.random() * w, h * 0.1 + Math.random() * h * 0.13, ['#FFD23F', '#FF5C8A', '#7FB2FF', '#FFFFFF', '#5CE1C6', '#FF7043'][i % 6]]); }
  function reset() { runs = 0; wkts = 0; balls = 0; target = U.randi(22, 32); msg = 'Target ' + target; msgT = 1.6; nextBall(1.6); hud(); }
  function hud() { api.hud(runs + '/' + wkts + '  ' + Math.floor(balls / 6) + '.' + (balls % 6) + ' ov'); }
  function nextBall(delay) { state = 'wait'; wait = delay; t = 0; tapT = null; shot = null; swing = 0; bowlT = 0; dur = U.rand(1.1, 1.4) - Math.min(0.25, balls * 0.02); early = ''; line = U.rand(-0.35, 0.35); onStumps = Math.random() < 0.55; }
  function finishBall(r, out, text) {
    balls++; if (out) wkts++; else runs += r;
    msg = text; msgT = 1.3; state = 'after'; wait = 1.5; hud();
    if (runs >= target) { state = 'end'; setTimeout(() => api.over({ win: true, score: runs, title: 'You Won!', sub: 'Won with ' + (TOTAL_BALLS - balls) + ' balls left', coins: 30 + runs }), 1300); }
    else if (wkts >= MAX_W || balls >= TOTAL_BALLS) { state = 'end'; setTimeout(() => api.over({ score: runs, title: 'You Lost', sub: 'Needed ' + target + ' runs' }), 1300); }
  }
  layout(api.w, api.h); reset();
  function pitchPoint(tt) { // ball position along pitch, 0 = bowler hand, 1 = behind batsman
    const yFar = H * 0.4, yNear = H * 0.8, y = U.lerp(yFar, yNear, Math.pow(tt, 1.25));
    const sc = U.lerp(0.35, 1.15, tt), x = W / 2 + line * 60 * sc;
    let hgt; if (tt < 0.68) hgt = U.lerp(70, 0, tt / 0.68); else hgt = Math.sin((tt - 0.68) / 0.32 * Math.PI * 0.6) * 38;
    return { x, y: y - hgt * sc, gy: y, sc };
  }
  return {
    resize: layout,
    _dbg() { return { state, t, runs, wkts, balls }; },
    down(x) {
      // reacts on finger down (not lift) so the timing feels instant
      if (state !== 'ball' || tapT !== null) return;
      tapT = t; swing = 1; api.sfx('tap');
      const d = t - HIT_T, a = Math.abs(d), side = x != null && x < W / 2 ? -1 : 1;
      let r = -1; if (a < 0.035) r = 6; else if (a < 0.065) r = 4; else if (a < 0.1) r = 2; else if (a < 0.14) r = 1;
      if (r > 0) {
        shot = { r, dir: side * (0.6 + Math.random() * 0.4), t: 0, sx: 0, sy: 0 };
        const p = pitchPoint(t); shot.sx = p.x; shot.sy = p.y;
        if (r >= 4) { api.sfx('coin'); api.vibrate(30); } else api.sfx('hit');
        if (r === 2 && Math.random() < 0.18) { shot.caught = true; setTimeout(() => finishBall(0, true, 'CAUGHT!'), 700); state = 'flight'; return; }
        finishBall(r, false, r === 6 ? 'SIX!' : r === 4 ? 'FOUR!' : r + (r === 1 ? ' RUN' : ' RUNS'));
      } else if (a < 0.18) { api.sfx('hit'); shot = { r: 0, dir: side * 0.2, t: 0, sx: pitchPoint(t).x, sy: pitchPoint(t).y, edge: true }; if (Math.random() < 0.5) finishBall(0, true, 'EDGED - OUT!'); else finishBall(0, false, 'EDGE - NO RUN'); }
      else early = d < 0 ? 'TOO EARLY' : 'TOO LATE';
    },
    update(dt) {
      msgT -= dt; swing = Math.max(0, swing - dt * 2.2);
      if (state === 'wait' || state === 'after') { wait -= dt; bowlT += dt; if (wait <= 0 && state !== 'end') { if (state === 'after') nextBall(0.9); else state = 'ball'; } return; }
      if (state === 'ball') {
        t += dt / dur;
        if (tapT === null && t > 1.05) { if (onStumps) { api.sfx('hit'); api.vibrate(80); finishBall(0, true, 'BOWLED!'); } else finishBall(0, false, 'DOT BALL'); }
        else if (tapT !== null && !shot && t > 1.05) { if (onStumps) { api.sfx('hit'); finishBall(0, true, 'BOWLED!'); } else finishBall(0, false, early || 'MISSED'); }
      }
      if (shot) shot.t += dt;
    },
    draw(g, w, h) {
      // night sky, stands, floodlights
      let gr = g.createLinearGradient(0, 0, 0, h * 0.25); gr.addColorStop(0, '#0B1A3A'); gr.addColorStop(1, '#1D3E7A'); g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.25);
      g.fillStyle = '#11203F'; g.fillRect(0, h * 0.09, w, h * 0.15);
      crowd.forEach((c) => { g.fillStyle = c[2]; g.globalAlpha = 0.75; g.fillRect(c[0], c[1], 3, 3); }); g.globalAlpha = 1;
      [[w * 0.1, h * 0.05], [w * 0.9, h * 0.05]].forEach((p) => { const rg = g.createRadialGradient(p[0], p[1], 2, p[0], p[1], 90); rg.addColorStop(0, 'rgba(255,250,210,1)'); rg.addColorStop(0.2, 'rgba(255,250,210,.5)'); rg.addColorStop(1, 'rgba(255,250,210,0)'); g.fillStyle = rg; g.fillRect(p[0] - 90, p[1] - 90, 180, 180); });
      // field with mowing stripes
      for (let i = 0; i < 14; i++) { const y0 = h * 0.24 + (h * 0.76) * Math.pow(i / 14, 1.5), y1 = h * 0.24 + (h * 0.76) * Math.pow((i + 1) / 14, 1.5); g.fillStyle = i % 2 ? '#2E8B4E' : '#277A44'; g.fillRect(0, y0, w, y1 - y0 + 1); }
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.ellipse(w / 2, h * 0.24, w * 0.75, h * 0.03, 0, 0, Math.PI); g.stroke();
      // pitch
      const pf = H * 0.36, pn = h;
      g.fillStyle = '#D9B57A'; g.beginPath(); g.moveTo(w / 2 - 22, pf); g.lineTo(w / 2 + 22, pf); g.lineTo(w / 2 + 120, pn); g.lineTo(w / 2 - 120, pn); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2 - 30, pf + 14); g.lineTo(w / 2 + 30, pf + 14); g.moveTo(w / 2 - 95, h * 0.84); g.lineTo(w / 2 + 95, h * 0.84); g.stroke();
      // far stumps + bowler
      g.fillStyle = '#fff'; for (let i = -1; i <= 1; i++) g.fillRect(w / 2 + i * 5 - 1, pf - 4, 3, 16);
      const run = state === 'wait' ? Math.min(1, bowlT / 1.2) : 1, by = U.lerp(h * 0.27, pf - 6, run), bs = U.lerp(0.5, 0.8, run);
      g.save(); g.translate(w / 2 - 6, by); g.scale(bs, bs);
      g.fillStyle = '#1E88E5'; U.rr(g, -8, -34, 16, 22, 5); g.fill(); g.fillStyle = '#263238'; g.fillRect(-7, -13, 5, 14); g.fillRect(2, -13, 5, 14);
      g.fillStyle = '#F2C29B'; g.beginPath(); g.arc(0, -40, 6, 0, 7); g.fill();
      const arm = state === 'ball' ? Math.min(1, t * 4) : 0; g.strokeStyle = '#1E88E5'; g.lineWidth = 5; g.beginPath(); g.moveTo(5, -30); g.lineTo(5 + Math.sin(arm * 3) * 12, -30 - Math.cos(arm * 3) * 14); g.stroke();
      g.restore();
      // fielders
      fielders.forEach((f) => { const fx = f[0] * w, fy = f[1] * h; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(fx, fy + 9, 6, 2, 0, 0, 7); g.fill(); g.fillStyle = '#E53935'; U.rr(g, fx - 4, fy - 6, 8, 14, 3); g.fill(); g.fillStyle = '#F2C29B'; g.beginPath(); g.arc(fx, fy - 9, 3.5, 0, 7); g.fill(); });
      // hit zone where the bat meets the ball
      { const z0 = pitchPoint(Z0), z1 = pitchPoint(Z1), zp = pitchPoint(HIT_T); g.strokeStyle = state === 'ball' && t > Z0 && t < Z1 ? 'rgba(255,210,63,.95)' : 'rgba(255,210,63,.45)'; g.lineWidth = 3; g.setLineDash([6, 5]); g.beginPath(); g.ellipse(W / 2 + line * 60 * zp.sc, zp.gy, 34, 12, 0, 0, 7); g.stroke(); g.setLineDash([]); }
      // ball
      if (state === 'ball' && !shot) {
        const p = pitchPoint(Math.min(t, 1.1)), r = 6 * p.sc + 2;
        g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(p.x, p.gy, r, r * 0.35, 0, 0, 7); g.fill();
        const bg = g.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, 1, p.x, p.y, r); bg.addColorStop(0, '#FF8A80'); bg.addColorStop(0.6, '#C62828'); bg.addColorStop(1, '#7F1010');
        g.fillStyle = bg; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill();
      }
      if (shot) {
        const k = Math.min(1, shot.t / 1.1), tx = W / 2 + shot.dir * W * (0.25 + shot.r * 0.03), ty = shot.r >= 4 ? H * 0.12 : H * 0.45;
        const x = U.lerp(shot.sx, tx, k), y = U.lerp(shot.sy, ty, k) - Math.sin(k * Math.PI) * (shot.r === 6 ? 160 : 60), r = U.lerp(8, shot.r === 6 ? 3 : 5, k);
        g.fillStyle = '#C62828'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      }
      // near stumps and batsman (from behind)
      const sx = w / 2, sy = h * 0.84; g.fillStyle = '#F2F2F2'; for (let i = -1; i <= 1; i++) { U.rr(g, sx + i * 14 - 4, sy - 64, 8, 64, 3); g.fill(); }
      g.fillStyle = '#C9A66B'; g.fillRect(sx - 22, sy - 68, 44, 5);
      const bx = sx + 46, byy = sy;
      g.fillStyle = '#ECEFF1'; U.rr(g, bx - 18, byy - 62, 14, 62, 5); g.fill(); U.rr(g, bx + 4, byy - 62, 14, 62, 5); g.fill();
      const body = g.createLinearGradient(bx - 28, 0, bx + 28, 0); body.addColorStop(0, '#3D8BFF'); body.addColorStop(1, '#1F5FC9');
      U.rr(g, bx - 28, byy - 140, 56, 84, 22); g.fillStyle = body; g.fill();
      g.fillStyle = '#133F8C'; g.beginPath(); g.arc(bx, byy - 156, 23, 0, 7); g.fill(); g.fillStyle = '#0B2A5E'; g.fillRect(bx - 23, byy - 152, 46, 8);
      g.save(); g.translate(bx - 22, byy - 100); const sw = 1 - swing, ang = swing > 0 ? (sw < 0.25 ? -0.5 - sw / 0.25 * 0.9 : -1.4 + (sw - 0.25) / 0.75 * 3.6) : (state === 'ball' ? -0.5 - Math.min(1, t * 2) * 0.5 : -0.5); g.rotate(ang);
      g.fillStyle = '#8D6E3F'; g.fillRect(-3, -6, 6, 26);
      const batG = g.createLinearGradient(-8, 0, 8, 0); batG.addColorStop(0, '#F6E2B8'); batG.addColorStop(1, '#C9A66B'); g.fillStyle = batG; U.rr(g, -8, 18, 16, 80, 6); g.fill();
      g.restore();
      // timing bar
      const barY = h - 26, bw = Math.min(w * 0.8, 320), bx0 = w / 2 - bw / 2;
      g.fillStyle = 'rgba(8,20,12,.8)'; U.rr(g, bx0 - 10, barY - 16, bw + 20, 30, 14); g.fill();
      g.fillStyle = '#1A3D27'; U.rr(g, bx0, barY - 6, bw, 12, 6); g.fill();
      g.fillStyle = 'rgba(255,210,63,.35)'; U.rr(g, bx0 + bw * (Z0 / 1.1), barY - 6, bw * ((Z1 - Z0) / 1.1), 12, 6); g.fill(); g.fillStyle = '#FFD23F'; U.rr(g, bx0 + bw * ((HIT_T - 0.035) / 1.1), barY - 6, bw * (0.07 / 1.1), 12, 6); g.fill();
      if (state === 'ball' && !shot) { g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 8; g.fillRect(bx0 + bw * Math.min(1, t / 1.1) - 3, barY - 11, 6, 22); g.shadowBlur = 0; }
      // scoreboard
      const need = Math.max(0, target - runs), left = TOTAL_BALLS - balls;
      g.fillStyle = 'rgba(8,20,12,.82)'; U.rr(g, 12, 10, w - 24, 44, 14); g.fill();
      U.text(g, runs + '/' + wkts, 24, 32, 22, '#fff', 'left', 900);
      U.text(g, need > 0 ? 'Need ' + need + ' off ' + left : 'Target done!', w / 2, 32, 15, '#FFD23F', 'center', 800);
      U.text(g, 'Target ' + target, w - 24, 32, 14, '#B9D3C0', 'right', 700);
      if (msgT > 0) U.text(g, msg, w / 2, h * 0.5, msg.length < 6 ? 52 : 32, msg === 'SIX!' || msg === 'FOUR!' ? '#FFD23F' : msg === 'BOWLED!' ? '#FF6B6B' : '#FFFFFF', 'center', 900, 'rgba(0,0,0,.5)');
      if (balls === 0 && state !== 'ball' && msgT <= 0) U.text(g, 'Tap when the ball enters the yellow ring. Left side = leg shot, right side = off shot', w / 2, h * 0.58, 15, '#fff', 'center', 800, 'rgba(0,0,0,.5)');
    }
  };
});
