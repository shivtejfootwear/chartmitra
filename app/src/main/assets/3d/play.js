// Neon City gameplay: walk, swim, drive cars and boats, shoot targets, missions, traffic and people.
(function () {
  const K = window.KM3D, W = window.NC, mat = K.mat, T = mat.T, Ry = mat.Ry, Rx = mat.Rx, mul = mat.mul;
  const $ = (id) => document.getElementById(id);
  const S = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const fwd = (a) => [Math.sin(a), Math.cos(a)];
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const angLerp = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };
  const SAVE_KEY = 'khelmela_v1';
  let save = {}; try { save = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch (e) {}
  save.coins = save.coins || 0; save.neon = save.neon || { money: 0, step: 0 };
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

  let R;
  try { R = new K.Renderer($('c'), { ss: 1, maxDpr: 1.5 }); }
  catch (e) { $('err').hidden = false; return; }
  R.env.sunDir = K.norm([0.8, 0.16, -0.55]); R.env.fogD = 0.0085;
  W.build(R);

  const hero = W.charMeshes(R, {});
  const peopleLooks = [W.charMeshes(R, { shirt: '#4FC3F7', pants: '#3A3A55', skin: '#E0AC85', hair: '#3A2410' }), W.charMeshes(R, { shirt: '#FFD24A', pants: '#2F4F7F', skin: '#8D5A3B' }), W.charMeshes(R, { shirt: '#9CFF8A', pants: '#F2F2F2', skin: '#D9A079', hair: '#5A3A20' }), W.charMeshes(R, { shirt: '#FFFFFF', pants: '#5A2A40', skin: '#B97A55' })];
  const meshes = { pink: W.carMesh(R, '#FF5CA8', { glow: '#FF2BD6' }), police: W.carMesh(R, '#F2F2F2', { police: true }), taxi: W.carMesh(R, '#FFC21F', { taxi: true }), boat: W.boatMesh(R) };
  const carCols = ['#4FD8FF', '#9B6BFF', '#FFFFFF', '#FF7043', '#7CFF9A', '#2A2A35', '#E53935'].map((c) => W.carMesh(R, c));
  const tracerMesh = (() => { const m = new K.Mesh(); m.box(0, -0.03, 0.5, 0.05, 0.05, 1, '#FFE9A0', 1.0); return R.add(m, null, true); })();
  const flashMesh = (() => { const m = new K.Mesh(); m.ball(0, 0, 0, 0.18, '#FFD27A', 1.0); return R.add(m, null, true); })();
  const targetMesh = (() => { const m = new K.Mesh(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; m.box(Math.cos(a) * 0.8, Math.sin(a) * 0.8 - 0.1, 0, 0.36, 0.2, 0.2, '#FF4FD8', 1.0, [0, 0, a + Math.PI / 2]); } m.ball(0, 0, 0, 0.25, '#4FF2FF', 1.0); return R.add(m, null, true); })();
  const ringMesh = (() => { const m = new K.Mesh(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; m.box(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0, 1.3, 0.35, 0.35, '#FFD24A', 1.0, [0, 0, a + Math.PI / 2]); } return R.add(m, null, true); })();
  const beamMesh = (() => { const m = new K.Mesh(); m.cyl(0, 0, 0, 1.4, 1.4, 0.08, 16, '#FFD24A', 1.0); m.cyl(0, 0, 0, 0.35, 0.35, 40, 8, '#FFE58A', 0.9); return R.add(m, null, true); })();

  // ---------- world state ----------
  const SPAWN = [99.5, 16.5];
  const P = { hp: 100, wanted: 0, wantedT: 0, hurtT: 0, x: 99.5, z: 16.5, y: 0, vy: 0, yaw: Math.PI, walk: 0, mode: 'foot', veh: null, aimT: 0, ammo: 12, reload: 0 };
  let camYaw = Math.PI;
  const vehicles = [];
  const addVeh = (type, mesh, x, z, yaw, extra) => { const v = Object.assign({ type, mesh, x, z, yaw, speed: 0, ai: false }, extra || {}); vehicles.push(v); return v; };
  const pinkCar = addVeh('car', meshes.pink, 101.5, 13, Math.PI);
  addVeh('car', meshes.police, -3, -63, 0.0); addVeh('car', carCols[0], 95, -60, Math.PI); addVeh('car', carCols[1], 63, 30, Math.PI / 2);
  addVeh('car', meshes.taxi, 300, 6, 0); addVeh('car', carCols[2], -57, 120, 0);
  [[160, -74], [172, -74], [184, -86], [196, -86]].forEach((b, i) => addVeh('boat', meshes.boat, b[0], b[1], Math.PI / 2 + (i % 2 ? Math.PI : 0)));
  // traffic on the road grid
  const COLX = W.XR.concat([W.OCEAN_X]), ROWZ = W.ZR;
  const nodePos = (i, j) => [COLX[i], ROWZ[j]];
  function nextNode(c) {
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter((d) => { const i = c.ni + d[0], j = c.nj + d[1]; if (i < 0 || j < 0 || i >= COLX.length || j >= ROWZ.length) return false; if (i === c.pi && j === c.pj) return false; return true; });
    const d = opts[Math.floor(Math.random() * opts.length)]; c.pi = c.ni; c.pj = c.nj; c.ni += d[0]; c.nj += d[1]; c.t = 0;
    const a = nodePos(c.pi, c.pj), b = nodePos(c.ni, c.nj); c.len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  for (let k = 0; k < 16; k++) {
    const c = addVeh('car', k % 5 === 0 ? meshes.taxi : carCols[k % carCols.length], 0, 0, 0, { ai: true, pi: -1, pj: -1, ni: Math.floor(Math.random() * COLX.length), nj: Math.floor(Math.random() * ROWZ.length), cruise: 9 + Math.random() * 5 });
    nextNode(c); c.t = Math.random() * 0.8;
  }
  // people on sidewalks
  const people = [];
  for (let k = 0; k < 22; k++) {
    const alongZ = Math.random() < 0.6, line = alongZ ? COLX[Math.floor(Math.random() * COLX.length)] + (Math.random() < 0.5 ? -7.6 : 7.6) : ROWZ[Math.floor(Math.random() * ROWZ.length)] + (Math.random() < 0.5 ? -7.6 : 7.6);
    const pos = -280 + Math.random() * 340;
    people.push({ dead: 0, look: peopleLooks[k % 4], alongZ, line, pos, dir: Math.random() < 0.5 ? 1 : -1, sp: 1.2 + Math.random() * 0.6, walk: Math.random() * 6, panic: 0 });
  }
  // missions
  const targets = []; for (let i = 0; i < 8; i++) targets.push({ x: 128 + (i % 2) * 10, z: -30 + i * 9, y: 2.2 + (i % 3) * 0.6, hit: false });
  const rings = [[175, -110], [205, -140], [232, -110], [222, -60], [195, -40], [168, -20]].map((r) => ({ x: r[0], z: r[1], done: false }));
  let mission, missionMsg = '', toastT = 0, tracers = [], flashT = 0, marker = null;
  function setMission(step) {
    save.neon.step = step; persist();
    if (step === 0) { mission = { kind: 'getin', text: 'Get in the pink car (tap GET IN)' }; marker = null; }
    else if (step === 1) { mission = { kind: 'drive', text: 'Drive to the yellow light on Ocean Drive', reward: 500 }; marker = [W.OCEAN_X, -240]; }
    else if (step === 2) { targets.forEach((t) => { t.hit = false; }); mission = { kind: 'shoot', text: 'Shoot the 8 neon targets on the beach', reward: 800 }; marker = [133, 0]; }
    else if (step === 3) { rings.forEach((r) => { r.done = false; }); mission = { kind: 'boat', text: 'Take a boat from the pier, pass all 6 rings', reward: 1000 }; marker = [178, -80]; }
    else { const spots = [[300, -100], [370, 110], [-120, 240], [-240, -180], [60, 180], [W.OCEAN_X, 280], [0, -300]]; const s = spots[Math.floor(Math.random() * spots.length)]; mission = { kind: 'drive', text: 'Delivery: drive to the yellow light', reward: 300, loop: true }; marker = s; }
    $('mText').textContent = mission.text;
  }
  function done(reward) {
    save.neon.money += reward; save.coins += Math.round(reward / 10); persist(); toast('MISSION PASSED  +$' + reward);
    const next = save.neon.step < 3 ? save.neon.step + 1 : 4; mission = { kind: 'wait', text: 'Mission passed!' }; marker = null;
    setTimeout(() => setMission(next), 1200);
  }
  function toast(t) { const el = $('toast'); el.textContent = t; el.style.opacity = 1; toastT = 2.2; }
  setMission(save.neon.step || 0);

  // ---------- input ----------
  const joy = { id: null, cx: 0, cy: 0, x: 0, y: 0 }, look = { id: null, lx: 0 };
  const stage = $('stage');
  stage.addEventListener('pointerdown', (e) => {
    if (e.clientX < innerWidth * 0.45 && joy.id === null) { joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY; joy.x = joy.y = 0; $('joy').style.left = (e.clientX - 60) + 'px'; $('joy').style.top = (e.clientY - 60) + 'px'; $('joy').classList.add('on'); }
    else if (look.id === null) { look.id = e.pointerId; look.lx = e.clientX; }
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerId === joy.id) { let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const l = Math.hypot(dx, dy), mx = 55; if (l > mx) { dx *= mx / l; dy *= mx / l; } joy.x = dx / mx; joy.y = dy / mx; $('knob').style.transform = `translate(${dx}px,${dy}px)`; }
    if (e.pointerId === look.id) { camYaw -= (e.clientX - look.lx) * 0.006; look.lx = e.clientX; }
  });
  const end = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('knob').style.transform = ''; $('joy').classList.remove('on'); } if (e.pointerId === look.id) look.id = null; };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  const hold = {};
  ['bFire', 'bJump'].forEach((id) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.stopPropagation(); hold[id] = true; if (id === 'bJump') jump(); }); b.addEventListener('pointerup', () => { hold[id] = false; }); b.addEventListener('pointerleave', () => { hold[id] = false; }); });
  $('bAct').addEventListener('pointerdown', (e) => { e.stopPropagation(); action(); });
  $('back').addEventListener('click', leave);
  function leave() { try { if (window.Android && Android.setLandscape) Android.setLandscape(false); } catch (e) {} location.href = 'index.html'; }
  window.kmBack = function () { leave(); return true; };
  try { if (window.Android && Android.setLandscape) Android.setLandscape(true); if (window.Android && Android.keepAwake) Android.keepAwake(true); } catch (e) {}

  function nearVehicle() { let best = null, bd = 1e9; vehicles.forEach((v) => { if (v.ai && v.type === 'car') return; const d = Math.hypot(v.x - P.x, v.z - P.z), lim = v.type === 'boat' ? 6.5 : 4.8; if (d < lim && d < bd) { bd = d; best = v; } }); return best; }
  function action() {
    if (P.veh) { // get out
      const v = P.veh, f = fwd(v.yaw), side = [-f[1], f[0]];
      let ox = v.x + side[0] * 2.2, oz = v.z + side[1] * 2.2;
      if (W.blocked(ox, oz, 0.4)) { ox = v.x - side[0] * 2.2; oz = v.z - side[1] * 2.2; }
      P.x = ox; P.z = oz; P.veh = null; v.speed = 0; P.mode = W.isLand(P.x, P.z) ? 'foot' : 'swim'; return;
    }
    const v = nearVehicle(); if (!v) return;
    P.veh = v; P.mode = v.type; v.speed = 0;
    if (mission.kind === 'getin' && v === pinkCar) done(100);
  }
  function jump() { if (!P.veh && P.mode === 'foot' && P.y <= 0.001) P.vy = 5.2; }
  function fire() {
    if (P.veh || P.reload > 0) return;
    if (P.ammo <= 0) { P.reload = 1.1; return; }
    P.ammo--; if (P.ammo === 0) P.reload = 1.1;
    P.aimT = 0.6; P.yaw = camYaw; flashT = 0.06;
    const f = fwd(P.yaw), ox = P.x + f[0] * 0.8, oz = P.z + f[1] * 0.8, oy = P.y + 1.45;
    let len = 70;
    targets.forEach((t) => { if (t.hit || mission.kind !== 'shoot') return; const dx = t.x - ox, dz = t.z - oz, along = dx * f[0] + dz * f[1]; if (along < 0 || along > len) return; const px = ox + f[0] * along, pz = oz + f[1] * along; if (Math.hypot(t.x - px, t.z - pz) < 1.1 && Math.abs(t.y - oy) < 2.2) { t.hit = true; len = along; } });
    let victim = null;
    people.forEach((p) => { if (p.dead > 0) return; const pp = personPos(p), dx = pp[0] - ox, dz = pp[1] - oz, along = dx * f[0] + dz * f[1]; if (along < 0 || along > len) return; if (Math.hypot(pp[0] - (ox + f[0] * along), pp[1] - (oz + f[1] * along)) < 0.55) { victim = p; len = along; } });
    if (victim) knockDown(victim);
    people.forEach((p) => { if (p.dead > 0) return; const pp = personPos(p), d = Math.hypot(pp[0] - P.x, pp[1] - P.z); if (d < 25) { p.panic = 5; p.dir = (pp[0] - P.x) * (p.alongZ ? 0 : 1) + (pp[1] - P.z) * (p.alongZ ? 1 : 0) > 0 ? 1 : -1; } });
    tracers.push({ x: ox, y: oy, z: oz, yaw: P.yaw, len, t: 0.08 });
    if (mission.kind === 'shoot' && targets.every((t) => t.hit)) done(mission.reward);
    else if (mission.kind === 'shoot') $('mText').textContent = mission.text + ' (' + targets.filter((t) => t.hit).length + '/8)';
  }
  const personPos = (p) => p.alongZ ? [p.line, p.pos] : [p.pos, p.line];
  function knockDown(p) { p.dead = 25; addWanted(1); vib(30); }
  function addWanted(n) { P.wanted = Math.min(5, P.wanted + n); P.wantedT = 35; if (P.wanted > 0 && !chasers.length) spawnPolice(); if (P.wanted >= 3 && chasers.length < 2) spawnPolice(); }
  const chasers = [];
  function spawnPolice() {
    let best = null; for (let k = 0; k < 12; k++) { const a = Math.random() * 6.28, x = P.x + Math.cos(a) * 70, z = P.z + Math.sin(a) * 70; if (W.isLand(x, z) && !W.blocked(x, z, 2)) { best = [x, z]; break; } }
    if (!best) return; chasers.push(addVeh('car', meshes.police, best[0], best[1], 0, { chase: true }));
  }
  function caught(text) {
    P.hp = 100; P.wanted = 0; save.neon.money = Math.max(0, save.neon.money - 100); persist();
    chasers.forEach((c) => { const i = vehicles.indexOf(c); if (i >= 0) vehicles.splice(i, 1); }); chasers.length = 0;
    if (P.veh) { P.veh.speed = 0; P.veh = null; }
    P.x = SPAWN[0]; P.z = SPAWN[1]; P.mode = 'foot'; toast(text + '  -$100');
  }

  // ---------- update ----------
  let last = performance.now(), time = 0, fireCd = 0;
  function update(dt) {
    time += dt; fireCd -= dt; P.aimT -= dt; flashT -= dt;
    if (P.reload > 0) { P.reload -= dt; if (P.reload <= 0) { P.ammo = 12; P.reload = 0; } }
    if (hold.bFire && fireCd <= 0) { fire(); fireCd = 0.22; }
    const jl = Math.hypot(joy.x, joy.y);
    if (!P.veh) {
      const cf = fwd(camYaw), cr = [-cf[1], cf[0]];
      const mx = cf[0] * -joy.y + cr[0] * joy.x, mz = cf[1] * -joy.y + cr[1] * joy.x, ml = Math.hypot(mx, mz);
      const swim = P.mode === 'swim', sp = (swim ? 3 : 7) * Math.min(1, jl);
      if (ml > 0.05) {
        const nx = P.x + mx / ml * sp * dt, nz = P.z + mz / ml * sp * dt;
        if (!W.blocked(nx, P.z, 0.4) && !vehBlock(nx, P.z)) P.x = nx; if (!W.blocked(P.x, nz, 0.4) && !vehBlock(P.x, nz)) P.z = nz;
        if (P.aimT <= 0) P.yaw = angLerp(P.yaw, Math.atan2(mx, mz), Math.min(1, dt * 12));
        P.walk += dt * sp * 1.6;
      } else P.walk = lerp(P.walk, Math.round(P.walk / Math.PI) * Math.PI, dt * 8);
      P.mode = W.isLand(P.x, P.z) ? 'foot' : 'swim';
      if (P.mode === 'foot') { P.vy -= 15 * dt; P.y = Math.max(0, P.y + P.vy * dt); if (P.y === 0) P.vy = 0; } else { P.y = lerp(P.y, -0.55, dt * 4); P.vy = 0; }
      if (P.mode === 'foot' && P.y < 0) P.y = 0;
      P.x = clamp(P.x, -600, 800); P.z = clamp(P.z, -600, 600);
    } else {
      const v = P.veh, boat = v.type === 'boat', th = -joy.y, st = joy.x;
      const max = boat ? 22 : 30, acc = boat ? 9 : 13;
      if (th > 0.1) v.speed += acc * th * dt; else if (th < -0.1) v.speed += (v.speed > 0 ? -22 : -6) * -th * dt; else v.speed *= 1 - dt * 0.8;
      v.speed = clamp(v.speed, -8, max);
      v.yaw -= st * dt * 1.9 * clamp(Math.abs(v.speed) / 8, 0, 1) * Math.sign(v.speed || 1);
      const f = fwd(v.yaw), nx = v.x + f[0] * v.speed * dt, nz = v.z + f[1] * v.speed * dt;
      const okGround = boat ? !W.isLand(nx, nz) : W.isLand(nx, nz);
      if (!okGround || W.blocked(nx, nz, boat ? 1.6 : 1.2) || otherVehHit(v, nx, nz)) { v.speed *= -0.25; if (Math.abs(v.speed) > 3) vib(40); }
      else { v.x = nx; v.z = nz; }
      P.x = v.x; P.z = v.z;
      if (boat && mission.kind === 'boat') { const r = rings.find((q) => !q.done); if (r && Math.hypot(r.x - v.x, r.z - v.z) < 4.5) { r.done = true; toast('Ring ' + rings.filter((q) => q.done).length + ' / 6'); if (rings.every((q) => q.done)) done(mission.reward); } }
    }
    // markers
    if (marker && mission.kind === 'drive' && Math.hypot(marker[0] - P.x, marker[1] - P.z) < 6) { marker = null; done(mission.reward); }
    // traffic
    vehicles.forEach((v) => {
      if (!v.ai) return;
      const a = nodePos(v.pi, v.pj), b = nodePos(v.ni, v.nj), dx = b[0] - a[0], dz = b[1] - a[1], l = v.len || 1;
      const hx = dx / l, hz = dz / l, left = [hz, -hx];
      let sp = v.cruise; const px = a[0] + dx * v.t + left[0] * 3, pz = a[1] + dz * v.t + left[1] * 3;
      // brake for the player or another car ahead
      const ahead = (ox, oz, r) => { const rx = ox - px, rz = oz - pz, al = rx * hx + rz * hz, lat = Math.abs(rx * hz - rz * hx); return al > 0 && al < r && lat < 2.2; };
      if (ahead(P.x, P.z, 9)) sp = 0; else vehicles.forEach((o) => { if (o !== v && o.type === 'car' && ahead(o.x, o.z, 8)) sp = Math.min(sp, 2); });
      v.speed = lerp(v.speed, sp, dt * 3); v.t += v.speed * dt / l;
      if (v.t >= 1) { v.t = 0; nextNode(v); }
      v.x = px; v.z = pz; v.yaw = angLerp(v.yaw, Math.atan2(hx, hz), dt * 6);
    });
    // people
    people.forEach((p) => {
      if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { p.pos = -280 + Math.random() * 340; p.panic = 0; } return; }
      const sp = p.panic > 0 ? 5 : p.sp; p.panic -= dt; p.pos += p.dir * sp * dt; p.walk += dt * sp * 2.4;
      if (p.pos > 300 || p.pos < -300) p.dir *= -1;
      const pp = personPos(p); if (W.blocked(pp[0], pp[1], 0.3)) { p.dir *= -1; p.pos += p.dir * 0.5; }
      if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { p.pos = -280 + Math.random() * 340; p.panic = 0; } return; }
      if (P.veh && P.veh.type === 'car' && Math.abs(P.veh.speed) > 6 && Math.hypot(pp[0] - P.x, pp[1] - P.z) < 2.2) knockDown(p);
    });
    // police: chase, shoot back, arrest
    if (P.wanted > 0) { P.wantedT -= dt; if (P.wantedT <= 0) { P.wanted--; P.wantedT = 20; } }
    if (P.wanted === 0 && chasers.length) { chasers.forEach((c) => { const i = vehicles.indexOf(c); if (i >= 0) vehicles.splice(i, 1); }); chasers.length = 0; }
    chasers.forEach((c) => {
      if (P.veh === c) return;
      const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
      c.yaw = angLerp(c.yaw, want, dt * 2.2); c.speed = lerp(c.speed, d > 12 ? 22 : 6, dt * 1.5);
      const f = fwd(c.yaw), nx = c.x + f[0] * c.speed * dt, nz = c.z + f[1] * c.speed * dt;
      if (W.isLand(nx, nz) && !W.blocked(nx, nz, 1.2)) { c.x = nx; c.z = nz; } else { c.yaw += 1.2 * dt * 3; c.speed *= 0.5; }
      if (d > 160) { const a = Math.random() * 6.28; c.x = P.x + Math.cos(a) * 60; c.z = P.z + Math.sin(a) * 60; if (!W.isLand(c.x, c.z)) { c.x = P.x - 40; c.z = P.z; } }
      if (d < 22 && P.wanted >= 2) { P.hp -= dt * 4 * P.wanted; P.hurtT = 0.25; if (Math.random() < dt * 3) tracers.push({ x: c.x, y: 1.4, z: c.z, yaw: want, len: d, t: 0.06 }); }
      if (d < 3.5 && !P.veh) { P.bustT = (P.bustT || 0) + dt; if (P.bustT > 2) { P.bustT = 0; caught('BUSTED'); } } else if (d >= 3.5) P.bustT = Math.max(0, (P.bustT || 0) - dt);
    });
    if (P.hp <= 0) caught('WASTED');
    if (P.wanted === 0 && P.hp < 100) P.hp = Math.min(100, P.hp + dt * 5);
    P.hurtT -= dt;
    // camera
    let tx = P.x, tz = P.z, ty = P.y, dist = 6.5, h = 2.8;
    if (P.veh) { camYaw = look.id === null ? angLerp(camYaw, P.veh.yaw, dt * 2.5) : camYaw; dist = P.veh.type === 'boat' ? 11 : 9; h = 3.6; ty = 0; }
    const cf = fwd(camYaw);
    let ex = tx - cf[0] * dist, ez = tz - cf[1] * dist;
    for (let k = 0; k < 6 && W.blocked(ex, ez, 0.3); k++) { dist *= 0.75; ex = tx - cf[0] * dist; ez = tz - cf[1] * dist; }
    cam.eye[0] = lerp(cam.eye[0], ex, Math.min(1, dt * 8)); cam.eye[2] = lerp(cam.eye[2], ez, Math.min(1, dt * 8)); cam.eye[1] = lerp(cam.eye[1], ty + h, Math.min(1, dt * 6));
    cam.at = [tx + cf[0] * 4, ty + 1.4, tz + cf[1] * 4];
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }
    tracers.forEach((t) => { t.t -= dt; }); tracers = tracers.filter((t) => t.t > 0);
  }
  function vehBlock(x, z) { return vehicles.some((v) => Math.hypot(v.x - x, v.z - z) < (v.type === 'boat' ? 2.2 : 1.9)); }
  function otherVehHit(me, x, z) { return vehicles.some((v) => v !== me && v.type === me.type && Math.hypot(v.x - x, v.z - z) < 3.4); }
  function vib(ms) { try { if (window.Android && Android.vibrate) Android.vibrate(ms); } catch (e) {} }
  const cam = { eye: [P.x, 3, P.z + 7], at: [P.x, 1.4, P.z], fov: 1.0, far: 240 };

  // ---------- draw ----------
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    try { update(dt); draw(); hud(); } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  }
  function draw() {
    const L = [];
    vehicles.forEach((v) => {
      const bob = v.type === 'boat' ? -0.75 + Math.sin(time * 2 + v.x) * 0.06 : 0;
      if (Math.hypot(v.x - cam.eye[0], v.z - cam.eye[2]) < 230) L.push({ m: v.mesh, M: mul(T(v.x, bob, v.z), Ry(v.yaw)) });
    });
    if (!P.veh) W.drawChar(L, hero, P.x, P.y, P.z, P.yaw, P.walk, P.mode === 'swim' ? 'swim' : (P.aimT > 0 ? 'aim' : 'walk'));
    people.forEach((p) => { const pp = personPos(p); if (Math.hypot(pp[0] - cam.eye[0], pp[1] - cam.eye[2]) < 120) W.drawChar(L, p.look, pp[0], 0, pp[1], p.alongZ ? (p.dir > 0 ? 0 : Math.PI) : (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2), p.walk, p.dead > 0 ? 'down' : 'walk'); });
    if (mission.kind === 'shoot') targets.forEach((t) => { if (!t.hit) L.push({ m: targetMesh, M: mul(T(t.x, t.y + Math.sin(time * 2 + t.z) * 0.2, t.z), Ry(time)) }); });
    if (mission.kind === 'boat') rings.forEach((r) => { if (!r.done) L.push({ m: ringMesh, M: mul(T(r.x, 2.4, r.z), Ry(Math.atan2(r.x - 200, r.z + 80))) }); });
    if (marker) L.push({ m: beamMesh, M: T(marker[0], 0, marker[1]) });
    tracers.forEach((t) => L.push({ m: tracerMesh, M: mul(T(t.x, t.y, t.z), mul(Ry(t.yaw), S(1, 1, t.len))) }));
    if (flashT > 0) { const f = fwd(P.yaw); L.push({ m: flashMesh, M: T(P.x + f[0] * 0.9 + Math.cos(P.yaw) * 0.36, P.y + 1.42, P.z + f[1] * 0.9 - Math.sin(P.yaw) * 0.36) }); }
    R.render(cam, time, L);
  }
  // ---------- HUD ----------
  const mm = $('mm').getContext('2d');
  function hud() {
    $('money').textContent = '$' + save.neon.money.toLocaleString('en-US');
    $('hp').style.width = Math.max(0, P.hp) + '%'; $('hurt').style.opacity = P.hurtT > 0 ? 1 : 0;
    $('stars').innerHTML = [0, 1, 2, 3, 4].map((i) => `<svg viewBox="0 0 24 24"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5L12 16.5 5.5 21l2-7.5L2 9h7z" fill="${i < P.wanted ? '#FFD24A' : 'rgba(0,0,0,.35)'}" stroke="${i < P.wanted ? '#7A4A00' : '#fff'}" stroke-width="1.3"/></svg>`).join('');
    $('ammo').textContent = P.reload > 0 ? 'RELOAD' : P.ammo + ' / ∞';
    const nv = nearVehicle(); const act = $('bAct');
    act.style.display = P.veh || nv ? 'grid' : 'none'; act.textContent = P.veh ? 'GET OUT' : 'GET IN';
    $('speed').style.display = P.veh ? 'block' : 'none'; if (P.veh) $('speed').innerHTML = Math.round(Math.abs(P.veh.speed) * 3.6) + '<small>KM/H</small>';
    $('bFire').style.display = P.veh ? 'none' : 'grid'; $('bJump').style.display = P.veh ? 'none' : 'grid';
    // mini map
    const s = 0.42, cx = 60, cy = 60; mm.save(); mm.clearRect(0, 0, 120, 120); mm.beginPath(); mm.arc(cx, cy, 58, 0, 7); mm.clip();
    mm.fillStyle = '#1F5C8C'; mm.fillRect(0, 0, 120, 120);
    const cc = Math.cos(camYaw), sc = Math.sin(camYaw);
    mm.setTransform(-s * cc, -s * sc, s * sc, -s * cc, cx, cy);
    const wx = (x) => x - P.x, wz = (z) => z - P.z;
    mm.fillStyle = '#8A6A7A'; mm.fillRect(wx(-330), wz(-330), 480, 660); mm.fillRect(wx(250), wz(-160), 170, 320); mm.fillRect(wx(140), wz(-7), 120, 14);
    mm.fillStyle = '#E9C99A'; mm.fillRect(wx(118), wz(-330), 32, 660);
    mm.fillStyle = '#3A3550'; W.XR.concat([W.OCEAN_X]).forEach((x) => mm.fillRect(wx(x - 6), wz(-306), 12, 612)); W.ZR.forEach((z) => mm.fillRect(wx(-306), wz(z - 6), 411, 12));
    W.IXR.forEach((x) => mm.fillRect(wx(x - 6), wz(-126), 12, 252)); W.IZR.forEach((z) => mm.fillRect(wx(262), wz(z - 6), 148, 12));
    mm.restore();
    if (marker) { const dx = marker[0] - P.x, dz = marker[1] - P.z; let sx = s * (-cc * dx + sc * dz), sy = -s * (sc * dx + cc * dz); const l = Math.hypot(sx, sy); if (l > 50) { sx *= 50 / l; sy *= 50 / l; } mm.fillStyle = '#FFD24A'; mm.strokeStyle = '#000'; mm.beginPath(); mm.arc(cx + sx, cy + sy, 5, 0, 7); mm.fill(); mm.stroke(); }
    mm.fillStyle = '#FF4FD8'; mm.strokeStyle = '#fff'; mm.lineWidth = 1.5; mm.save(); mm.translate(cx, cy); mm.rotate(camYaw - (P.veh ? P.veh.yaw : P.yaw));
    mm.beginPath(); mm.moveTo(0, -8); mm.lineTo(6, 7); mm.lineTo(0, 3); mm.lineTo(-6, 7); mm.closePath(); mm.fill(); mm.stroke(); mm.restore();
  }
  window.addEventListener('resize', () => R.resize());
  requestAnimationFrame(frame);
  window.NCgame = { P, vehicles, cam, setMission, people, addWanted };
})();
