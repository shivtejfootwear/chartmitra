// Penalty King: swipe up on the ball to shoot. Beat the keeper. 3 misses and the game ends.
KM.register('penalty', function (api) {
  const U = api.util;
  let W = 0, H = 0, goal, ball, keeper, score, lives, state, timer, flash, flashT, streak, crowd = [];
  function layout(w, h) {
    W = w; H = h;
    const gw = Math.min(w * 0.82, 420), gh = gw * 0.36;
    goal = { x: w / 2 - gw / 2, y: h * 0.24, w: gw, h: gh };
    crowd = []; for (let i = 0; i < 160; i++) crowd.push([Math.random() * w, Math.random() * h * 0.14 + h * 0.03, ['#FFD23F', '#FF5C8A', '#7FB2FF', '#FFFFFF', '#5CE1C6'][i % 5]]);
  }
  function newShot() {
    ball = { x: W / 2, y: H * 0.8, r: 18, t: 0, fly: false, sx: 0, sy: 0, tx: 0, ty: 0, curve: 0 };
    keeper = { x: W / 2, y: goal.y + goal.h - 6, dive: 0, tx: W / 2, reach: goal.w * (0.16 + Math.min(score, 20) * 0.006) };
    state = 'aim'; timer = 0;
  }
  function reset() { score = 0; lives = 3; streak = 0; flash = ''; flashT = 0; newShot(); hud(); }
  function hud() { api.hud('Goals ' + score + '  ' + '●'.repeat(lives)); }
  function result(text, good) {
    flash = text; flashT = 1.2; state = 'done'; timer = 0;
    if (good) { score++; streak++; api.sfx('coin'); if (streak % 3 === 0) api.coins(5); } else { lives--; streak = 0; api.sfx('hit'); api.vibrate(40); }
    hud();
  }
  layout(api.w, api.h); reset();
  return {
    resize: layout,
    swipe(dir, dx, dy, dt) {
      if (state !== 'aim' || dy > -20) return;
      const sp = Math.min(1.6, Math.hypot(dx, dy) / Math.max(dt, 60));
      ball.fly = true; ball.t = 0; ball.sx = ball.x; ball.sy = ball.y;
      ball.tx = W / 2 + dx * 1.15; ball.ty = goal.y + goal.h - (goal.h * (0.15 + sp * 0.75));
      ball.curve = dx * 0.25; ball.dur = U.clamp(0.75 - sp * 0.25, 0.35, 0.7);
      state = 'fly';
      // keeper guesses: better guesses as score grows
      const smart = Math.min(0.75, 0.3 + score * 0.03);
      keeper.tx = Math.random() < smart ? ball.tx + U.rand(-30, 30) : W / 2 + U.rand(-goal.w * 0.45, goal.w * 0.45);
      api.sfx('tap');
    },
    update(dt) {
      if (state === 'fly') {
        ball.t += dt / ball.dur;
        const t = Math.min(1, ball.t), e = t;
        ball.x = U.lerp(ball.sx, ball.tx, e) + Math.sin(t * Math.PI) * ball.curve;
        ball.y = U.lerp(ball.sy, ball.ty, e) - Math.sin(t * Math.PI) * 30;
        ball.r = U.lerp(18, 9, t);
        if (t > 0.25) { keeper.x = U.lerp(keeper.x, keeper.tx, dt * 7); keeper.dive = U.clamp((keeper.x - W / 2) / (goal.w / 2), -1, 1); }
        if (t >= 1) {
          const inGoal = ball.x > goal.x + 6 && ball.x < goal.x + goal.w - 6 && ball.y > goal.y + 6 && ball.y < goal.y + goal.h;
          const saved = Math.abs(ball.x - keeper.x) < keeper.reach / 2 + 8 && ball.y > goal.y + goal.h * 0.05;
          if (!inGoal) result('MISSED', false); else if (saved) result('SAVED!', false); else result(streak >= 2 ? 'GOAL! x' + (streak + 1) : 'GOAL!', true);
        }
      } else if (state === 'done') {
        timer += dt;
        if (timer > 1.1) { if (lives <= 0) { state = 'end'; api.over({ score, sub: score + ' goals scored', coins: score * 3 }); } else newShot(); }
      }
      flashT -= dt;
    },
    draw(g, w, h) {
      // night stadium
      let gr = g.createLinearGradient(0, 0, 0, h * 0.22); gr.addColorStop(0, '#0B1430'); gr.addColorStop(1, '#1D2C5A');
      g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.22);
      crowd.forEach((c) => { g.fillStyle = c[2]; g.globalAlpha = 0.7; g.fillRect(c[0], c[1], 3, 3); }); g.globalAlpha = 1;
      [[w * 0.12, h * 0.04], [w * 0.88, h * 0.04]].forEach((p) => { const rg = g.createRadialGradient(p[0], p[1], 2, p[0], p[1], 70); rg.addColorStop(0, 'rgba(255,250,210,.95)'); rg.addColorStop(1, 'rgba(255,250,210,0)'); g.fillStyle = rg; g.fillRect(p[0] - 70, p[1] - 70, 140, 140); });
      // pitch stripes in perspective
      for (let i = 0; i < 12; i++) {
        const y0 = h * 0.22 + (h * 0.78) * Math.pow(i / 12, 1.6), y1 = h * 0.22 + (h * 0.78) * Math.pow((i + 1) / 12, 1.6);
        g.fillStyle = i % 2 ? '#2E8B4E' : '#34995A'; g.fillRect(0, y0, w, y1 - y0 + 1);
      }
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(w * 0.04, goal.y + goal.h + 40); g.lineTo(w * 0.96, goal.y + goal.h + 40); g.stroke();
      g.beginPath(); g.moveTo(goal.x - 30, goal.y + goal.h); g.lineTo(goal.x - 60, goal.y + goal.h + 40); g.moveTo(goal.x + goal.w + 30, goal.y + goal.h); g.lineTo(goal.x + goal.w + 60, goal.y + goal.h + 40); g.stroke();
      g.beginPath(); g.arc(w / 2, h * 0.8 + 4, 5, 0, 7); g.fillStyle = '#fff'; g.fill();
      // goal net
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(goal.x, goal.y, goal.w, goal.h);
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1;
      for (let x = goal.x; x <= goal.x + goal.w; x += 14) { g.beginPath(); g.moveTo(x, goal.y); g.lineTo(x, goal.y + goal.h); g.stroke(); }
      for (let y = goal.y; y <= goal.y + goal.h; y += 14) { g.beginPath(); g.moveTo(goal.x, y); g.lineTo(goal.x + goal.w, y); g.stroke(); }
      g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(goal.x, goal.y + goal.h); g.lineTo(goal.x, goal.y); g.lineTo(goal.x + goal.w, goal.y); g.lineTo(goal.x + goal.w, goal.y + goal.h); g.stroke();
      // keeper
      const k = keeper, kh = goal.h * 0.78;
      g.save(); g.translate(k.x, k.y); g.rotate(k.dive * 0.9);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 4, 26, 6, 0, 0, 7); g.fill();
      U.rr(g, -9, -kh * 0.42, 7, kh * 0.42, 3); g.fillStyle = '#222'; g.fill(); U.rr(g, 2, -kh * 0.42, 7, kh * 0.42, 3); g.fill();
      U.rr(g, -14, -kh * 0.86, 28, kh * 0.48, 9); g.fillStyle = '#FFB020'; g.fill();
      g.fillStyle = '#E09400'; g.fillRect(-14, -kh * 0.66, 28, 4);
      g.strokeStyle = '#FFB020'; g.lineWidth = 8; g.beginPath(); g.moveTo(-12, -kh * 0.8); g.lineTo(-k.reach / 2 + 8, -kh * 0.95); g.moveTo(12, -kh * 0.8); g.lineTo(k.reach / 2 - 8, -kh * 0.95); g.stroke();
      g.fillStyle = '#5CE1C6'; g.beginPath(); g.arc(-k.reach / 2 + 6, -kh * 0.96, 8, 0, 7); g.arc(k.reach / 2 - 6, -kh * 0.96, 8, 0, 7); g.fill();
      g.fillStyle = '#F2C29B'; g.beginPath(); g.arc(0, -kh * 0.98, 11, 0, 7); g.fill();
      g.fillStyle = '#3A2410'; g.beginPath(); g.arc(0, -kh * 1.02, 11, Math.PI, 0); g.fill();
      g.restore();
      // ball shadow + ball
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(ball.x, ball.fly ? U.lerp(h * 0.8, goal.y + goal.h, Math.min(1, ball.t)) + ball.r * 0.6 : ball.y + ball.r * 0.8, ball.r, ball.r * 0.35, 0, 0, 7); g.fill();
      const bg = g.createRadialGradient(ball.x - ball.r * 0.35, ball.y - ball.r * 0.35, 1, ball.x, ball.y, ball.r);
      bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#C9CED8'); g.fillStyle = bg; g.beginPath(); g.arc(ball.x, ball.y, ball.r, 0, 7); g.fill();
      g.fillStyle = '#1B1B2F'; g.beginPath();
      for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57 + (ball.t || 0) * 12, r = ball.r * 0.42; g.lineTo(ball.x + Math.cos(a) * r, ball.y + Math.sin(a) * r); }
      g.closePath(); g.fill();
      if (state === 'aim') {
        U.text(g, 'Swipe up on the ball to shoot', w / 2, h * 0.92, 17, '#fff', 'center', 800, 'rgba(0,0,0,.4)');
        g.strokeStyle = 'rgba(255,255,255,.5)'; g.setLineDash([6, 8]); g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, h * 0.76); g.lineTo(w / 2, goal.y + goal.h + 50); g.stroke(); g.setLineDash([]);
      }
      if (flashT > 0) U.text(g, flash, w / 2, h * 0.55, 46, flash.indexOf('GOAL') === 0 ? '#FFD23F' : '#FF6B6B', 'center', 900, 'rgba(0,0,0,.45)');
    }
  };
});
