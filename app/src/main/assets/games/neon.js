// Neon City Drive: 3D-style night drive. Hold left/right side of the screen to steer.
// Pick up coins, avoid traffic, reach checkpoints before time runs out.
KM.register('neon', function (api) {
  const U = api.util;
  const SEG = 200, RW = 2000, CAM_H = 1000, DEPTH = 0.84, DRAW = 150, LANES = 3, MAXS = SEG * 60;
  let W, H, segs, pos, speed, pX, steer, timeLeft, dist, coinCount, cars, skyX, nextCheck, crash, banner, bannerT, ended, skyline;
  function addRoad(enter, hold, leave, curve, hill) {
    const start = segs.length ? segs[segs.length - 1].y : 0, end = start + hill * SEG, total = enter + hold + leave;
    for (let n = 0; n < total; n++) {
      const c = n < enter ? curve * (n / enter) : n < enter + hold ? curve : curve * (1 - (n - enter - hold) / leave);
      const t = n / total, y = start + (end - start) * ((-Math.cos(t * Math.PI) / 2) + 0.5);
      segs.push({ i: segs.length, curve: c, y, sprites: [], coin: null });
    }
  }
  function build() {
    segs = [];
    addRoad(10, 40, 10, 0, 0); addRoad(30, 50, 30, 2, 20); addRoad(20, 40, 20, 0, -20); addRoad(30, 60, 30, -3, 0);
    addRoad(20, 30, 20, 0, 30); addRoad(30, 40, 30, 4, -30); addRoad(20, 50, 20, -2, 10); addRoad(30, 50, 30, 3, 0);
    addRoad(20, 40, 20, 0, -10); addRoad(40, 60, 40, -4, 20); addRoad(20, 40, 20, 0, -20);
    segs.forEach((s, i) => {
      if (i % 9 === 0) s.sprites.push({ k: 'palm', x: -1.6 - Math.random() * 0.4 }, { k: 'palm', x: 1.6 + Math.random() * 0.4 });
      if (i % 37 === 5) s.sprites.push({ k: 'sign', x: i % 2 ? -1.35 : 1.35 });
      if (i > 40 && i % 13 === 0) s.coin = { x: [-0.6, 0, 0.6][U.randi(0, 2)] };
    });
  }
  function reset() {
    build(); pos = 0; speed = 0; pX = 0; steer = 0; timeLeft = 40; dist = 0; coinCount = 0; skyX = 0; crash = 0; ended = false;
    nextCheck = SEG * 300; banner = 'GO!'; bannerT = 1.2;
    cars = []; for (let i = 0; i < 14; i++) cars.push({ z: (60 + i * 55) * SEG, x: [-0.66, 0, 0.66][U.randi(0, 2)], sp: MAXS * U.rand(0.35, 0.6), col: ['#FFD23F', '#6BF2FF', '#FF7043', '#B388FF', '#FFFFFF'][i % 5] });
  }
  function layout(w, h) { W = w; H = h; skyline = []; let x = -40; while (x < w + 400) { const bw = U.rand(22, 60); skyline.push([x, bw, U.rand(40, 150), ['#FFD36B', '#6BF2FF', '#FF9CEB'][U.randi(0, 2)]]); x += bw + U.rand(2, 10); } }
  const len = () => segs.length * SEG;
  const segAt = (z) => segs[Math.floor(z / SEG) % segs.length];
  layout(api.w, api.h); reset();
  function project(p, camX, camY, camZ) {
    const s = DEPTH / (p.z - camZ); p.sx = W / 2 + s * (p.x - camX) * W / 2; p.sy = H / 2 - s * (p.y - camY) * H / 2; p.sw = s * RW * W / 2; p.s = s;
  }
  function poly(g, x1, y1, w1, x2, y2, w2, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x1 - w1, y1); g.lineTo(x2 - w2, y2); g.lineTo(x2 + w2, y2); g.lineTo(x1 + w1, y1); g.closePath(); g.fill(); }
  return {
    resize: layout,
    down(x) { steer = x < W / 2 ? -1 : 1; },
    move(x) { steer = x < W / 2 ? -1 : 1; },
    up() { steer = 0; },
    update(dt) {
      if (ended) return;
      const seg = segAt(pos + CAM_H * 0.3), sp = speed / MAXS;
      pos = (pos + speed * dt) % len(); dist += speed * dt;
      pX += steer * dt * 2.2 * sp; pX -= dt * 2.2 * sp * seg.curve * 0.42 * sp; // turning and the push of curves
      const cap = Math.abs(pX) > 1.05 ? MAXS * 0.45 : MAXS; // off the road you go slower
      if (crash > 0) speed -= MAXS * 0.8 * dt; else if (speed > cap) speed -= MAXS * 0.9 * dt; else speed += MAXS * 0.35 * dt;
      speed = U.clamp(speed, 0, MAXS); pX = U.clamp(pX, -2, 2);
      skyX -= seg.curve * sp * dt * 30; crash = Math.max(0, crash - dt);
      // coins
      const ps = Math.floor((pos + SEG * 3) / SEG) % segs.length, cseg = segs[ps];
      if (cseg.coin && Math.abs(cseg.coin.x - pX) < 0.35) { cseg.coin = null; coinCount++; api.sfx('coin'); }
      // traffic
      cars.forEach((c) => {
        c.z = (c.z + c.sp * dt) % len();
        let dz = c.z - (pos + SEG * 3); if (dz < -len() / 2) dz += len();
        if (crash <= 0 && dz > -SEG * 0.6 && dz < SEG * 0.6 && Math.abs(c.x - pX) < 0.42 && speed > c.sp) {
          crash = 0.6; speed = c.sp * 0.6; api.sfx('hit'); api.vibrate(90); banner = 'CRASH!'; bannerT = 0.8;
        }
      });
      if (dist > nextCheck) { nextCheck += SEG * 300; timeLeft += 18; banner = 'CHECKPOINT +18s'; bannerT = 1.3; api.sfx('win'); }
      timeLeft -= dt; bannerT -= dt;
      const meters = Math.floor(dist / 100);
      api.hud(Math.max(0, Math.ceil(timeLeft)) + 's  ' + meters + 'm  ●' + coinCount);
      if (timeLeft <= 0) { ended = true; api.over({ score: meters + coinCount * 20, sub: meters + ' m · ' + coinCount + ' coins', coins: coinCount + Math.floor(meters / 100), title: 'Time Up!' }); }
    },
    draw(g, w, h) {
      // sunset sky + striped sun + skyline
      const hz = h * 0.5;
      let gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#14052E'); gr.addColorStop(0.45, '#4A1470'); gr.addColorStop(0.8, '#C23C80'); gr.addColorStop(1, '#FF9E6B');
      g.fillStyle = gr; g.fillRect(0, 0, w, hz + 2);
      const sr = Math.min(w, h) * 0.22; const sg = g.createLinearGradient(0, hz - sr * 1.6, 0, hz); sg.addColorStop(0, '#FFE59A'); sg.addColorStop(1, '#FF4F8B');
      g.fillStyle = sg; g.beginPath(); g.arc(w / 2, hz - sr * 0.45, sr, 0, 7); g.fill();
      g.fillStyle = '#4A1470'; for (let i = 0; i < 6; i++) { const y = hz - sr * 0.6 + i * sr * 0.16; g.fillRect(w / 2 - sr, y, sr * 2, 2 + i * 1.2); }
      const off = ((skyX % 400) + 400) % 400 - 400;
      skyline.forEach((b) => { const x = b[0] + off; g.fillStyle = '#1F0A3A'; g.fillRect(x, hz - b[2], b[1], b[2]); g.fillStyle = b[3]; g.globalAlpha = 0.55; for (let y = hz - b[2] + 8; y < hz - 6; y += 9) g.fillRect(x + 5, y, b[1] - 10, 2); g.globalAlpha = 1; });
      // road
      const base = segAt(pos), baseI = base.i, pct = (pos % SEG) / SEG;
      const camY = CAM_H + U.lerp(base.y, segs[(baseI + 1) % segs.length].y, pct);
      let x = 0, dx = -base.curve * pct, maxY = h;
      const drawn = [];
      for (let n = 0; n < DRAW; n++) {
        const s = segs[(baseI + n) % segs.length], loop = (baseI + n) >= segs.length ? len() : 0, s2 = segs[(baseI + n + 1) % segs.length];
        const p1 = { x: 0, y: s.y, z: s.i * SEG + loop }, p2 = { x: 0, y: s2.y, z: s.i * SEG + loop + SEG };
        project(p1, pX * RW - x, camY, pos); project(p2, pX * RW - x - dx, camY, pos);
        x += dx; dx += s.curve;
        s._p = p1; s._clip = maxY;
        if (p1.s <= 0 || p2.sy >= maxY || p1.sy <= p2.sy - 0.5) { drawn.push(s); continue; }
        const alt = Math.floor((s.i) / 3) % 2;
        g.fillStyle = alt ? '#1A0732' : '#200A3C'; g.fillRect(0, p2.sy, w, p1.sy - p2.sy + 1);
        poly(g, p1.sx, p1.sy, p1.sw * 1.12, p2.sx, p2.sy, p2.sw * 1.12, alt ? '#FF4FD8' : '#6BF2FF');
        poly(g, p1.sx, p1.sy, p1.sw, p2.sx, p2.sy, p2.sw, alt ? '#2A1350' : '#2E1658');
        if (alt) { for (let l = 1; l < LANES; l++) { const lx1 = p1.sx - p1.sw + (p1.sw * 2 / LANES) * l, lx2 = p2.sx - p2.sw + (p2.sw * 2 / LANES) * l; poly(g, lx1, p1.sy, p1.sw * 0.02, lx2, p2.sy, p2.sw * 0.02, 'rgba(107,242,255,.85)'); } }
        maxY = p2.sy; drawn.push(s);
      }
      // sprites, coins and traffic, far to near
      const trafficBySeg = {}; cars.forEach((c) => { const i = Math.floor(c.z / SEG) % segs.length; (trafficBySeg[i] = trafficBySeg[i] || []).push(c); });
      for (let n = drawn.length - 1; n > 0; n--) {
        const s = drawn[n], p = s._p; if (!p || p.s <= 0) continue;
        const sc = p.sw / RW;
        s.sprites.forEach((sp) => {
          const sx = p.sx + sp.x * p.sw, sy = p.sy;
          if (sy > s._clip + 2) return;
          if (sp.k === 'palm') { const hh = 1600 * sc * 1.6, ww = hh * 0.6; g.fillStyle = '#12051F'; g.save(); g.translate(sx, sy); g.rotate(sp.x < 0 ? 0.08 : -0.08); g.fillRect(-ww * 0.04, -hh, ww * 0.08, hh); for (let k = 0; k < 6; k++) { g.save(); g.translate(0, -hh); g.rotate(-Math.PI / 2 + (k - 2.5) * 0.55); g.beginPath(); g.ellipse(ww * 0.28, 0, ww * 0.3, ww * 0.06, 0, 0, 7); g.fill(); g.restore(); } g.restore(); }
          else { const ww = 900 * sc * 1.6, hh = ww * 0.5; g.fillStyle = '#12051F'; g.fillRect(sx - 2, sy - hh * 1.6, 4, hh * 1.6); g.fillStyle = '#FF4FD8'; g.shadowColor = '#FF4FD8'; g.shadowBlur = 12; g.fillRect(sx - ww / 2, sy - hh * 1.9, ww, hh * 0.7); g.shadowBlur = 0; U.text(g, 'NEON', sx, sy - hh * 1.55, Math.max(6, hh * 0.45), '#1A0830', 'center', 900); }
        });
        if (s.coin) { const cx = p.sx + s.coin.x * p.sw, r = 180 * sc * 1.4, cy = p.sy - r * 1.6; if (cy < s._clip) { g.fillStyle = '#FFB020'; g.shadowColor = '#FFB020'; g.shadowBlur = 14; g.beginPath(); g.ellipse(cx, cy, r * 0.7, r, 0, 0, 7); g.fill(); g.shadowBlur = 0; g.fillStyle = '#FFF3B0'; g.beginPath(); g.ellipse(cx - r * 0.15, cy - r * 0.2, r * 0.2, r * 0.4, 0, 0, 7); g.fill(); } }
        (trafficBySeg[s.i] || []).forEach((c) => {
          const cx = p.sx + c.x * p.sw, cw = 520 * sc * 1.5, ch = cw * 0.55, cy = p.sy;
          if (cy - ch > s._clip) return;
          g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(cx - cw / 2, cy - ch * 0.12, cw, ch * 0.16);
          U.rr(g, cx - cw / 2, cy - ch, cw, ch * 0.85, ch * 0.2); g.fillStyle = c.col; g.fill();
          U.rr(g, cx - cw * 0.32, cy - ch * 1.25, cw * 0.64, ch * 0.4, ch * 0.15); g.fillStyle = '#160830'; g.fill();
          g.fillStyle = '#FF3B3B'; g.shadowColor = '#FF3B3B'; g.shadowBlur = 10; g.fillRect(cx - cw * 0.42, cy - ch * 0.6, cw * 0.2, ch * 0.14); g.fillRect(cx + cw * 0.22, cy - ch * 0.6, cw * 0.2, ch * 0.14); g.shadowBlur = 0;
        });
      }
      // player car (rear view)
      const cw = Math.min(w * 0.36, 170), ch = cw * 0.5, cx = w / 2, cy = h - 26 - (crash > 0 ? Math.sin(crash * 40) * 3 : 0);
      g.save(); g.translate(cx, cy); g.rotate(steer * 0.04);
      g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(0, 4, cw * 0.55, ch * 0.18, 0, 0, 7); g.fill();
      g.fillStyle = '#0D0418'; U.rr(g, -cw * 0.46, -ch * 0.32, cw * 0.2, ch * 0.36, 6); g.fill(); U.rr(g, cw * 0.26, -ch * 0.32, cw * 0.2, ch * 0.36, 6); g.fill();
      const bodyG = g.createLinearGradient(0, -ch, 0, 0); bodyG.addColorStop(0, '#FF7BE3'); bodyG.addColorStop(1, '#A0208A');
      U.rr(g, -cw / 2, -ch * 0.95, cw, ch * 0.8, ch * 0.3); g.fillStyle = bodyG; g.fill();
      U.rr(g, -cw * 0.3, -ch * 1.32, cw * 0.6, ch * 0.45, ch * 0.2); g.fillStyle = '#2A1050'; g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-cw * 0.4, -ch * 0.9, cw * 0.8, 3);
      g.fillStyle = '#FF3B3B'; g.shadowColor = '#FF3B3B'; g.shadowBlur = 18; U.rr(g, -cw * 0.44, -ch * 0.62, cw * 0.24, ch * 0.16, 4); g.fill(); U.rr(g, cw * 0.2, -ch * 0.62, cw * 0.24, ch * 0.16, 4); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#FFF0FB'; U.rr(g, -cw * 0.12, -ch * 0.34, cw * 0.24, ch * 0.14, 3); g.fill();
      g.restore();
      // speed
      U.text(g, Math.round(speed / MAXS * 180) + '', w - 46, h - 70, 30, '#FFF0FB', 'center', 900, '#A0208A');
      U.text(g, 'KM/H', w - 46, h - 46, 11, '#FF9CEB', 'center', 800);
      if (bannerT > 0) U.text(g, banner, w / 2, h * 0.3, 34, banner === 'CRASH!' ? '#FF6B6B' : '#6BF2FF', 'center', 900, 'rgba(0,0,0,.5)');
      if (dist < SEG * 40) U.text(g, 'Hold left or right side to steer', w / 2, h * 0.62, 16, '#fff', 'center', 800, 'rgba(0,0,0,.6)');
    }
  };
});
