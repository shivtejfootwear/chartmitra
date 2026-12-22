// Neon City gameplay v2: walk/run, swim, cars, boats; pistol, rifle, sniper with AIM and SCOPE;
// people walking around blocks, traffic, police chase, wanted stars, health, missions.
(async function () {
  const K = window.KM3D, W = window.NC, mat = K.mat, T = mat.T, Ry = mat.Ry, Rx = mat.Rx, S = mat.S, mul = mat.mul;
  const $ = (id) => document.getElementById(id);
  const fwd = (a) => [Math.sin(a), Math.cos(a)];
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const angLerp = (a, b, t) => { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };
  const SAVE_KEY = 'khelmela_v1';
  let save = {}; try { save = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch (e) {}
  save.coins = save.coins || 0; save.neon = save.neon || { money: 0, step: 0 };
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

  let R;
  try { R = new K.Renderer($('c'), { ss: 1, maxDpr: 2, shadowSize: 2048, shadowRange: 70, keep: !!window.KM_KEEP }); }
  catch (e) { $('err').hidden = false; if (window.KMDONE) KMDONE(); return; }
  try { R.loadGround((window.KM_ASSETS || {}).ground); } catch (e) { console.error('ground', e); }
  await W.build(R);
  if (window.KMTICK) await KMTICK(74, 'Waking the city up');
  const SND = window.NCSound || { init() {}, update() {}, step() {}, shot() {}, horn() {}, splash() {}, crash() {}, hit() {} };
  let hour = 11; R.setTime(hour);

  const guns = W.gunMeshes(R);
  // real gun models (RetroFleshed Arsenal 128): Glock 17, AK-47, AWM
  if (window.NCProps) [['pistol', 'gun_pistol'], ['rifle', 'gun_rifle'], ['sniper', 'gun_sniper']].forEach((q) => { if (NCProps.has(q[1])) { const m = NCProps.mesh(R, q[1]); if (m) guns[q[0]] = m; } });
  // textured guns in the hero's hand (RetroFleshed Arsenal 128, 2048 px maps baked down) + what the player owns
  const NG = window.NCGuns && NCGuns.list.length ? NCGuns : null; if (NG) { try { NG.init(R); } catch (e) { console.error('guns3d', e); } }
  const GS = save.neon.gun = save.neon.gun || {}; GS.own = GS.own || []; GS.sel = GS.sel || {};
  if (GS.knife == null) GS.knife = true; if (GS.nades == null) GS.nades = 3;   // start armed: melee knife + 3 grenades
  if (NG) Object.keys(NG.DEF).forEach((c) => { if (GS.own.indexOf(NG.DEF[c]) < 0) GS.own.push(NG.DEF[c]); if (!GS.sel[c]) GS.sel[c] = NG.DEF[c]; });
  const ownsCls = (c) => !NG ? ['pistol', 'rifle', 'sniper'].indexOf(c) >= 0 : !!(GS.sel[c] && GS.own.indexOf(GS.sel[c]) >= 0 && NG.byId[GS.sel[c]]);
  const selGun = (c) => NG && GS.sel[c] && NG.byId[GS.sel[c]] ? NG.byId[GS.sel[c]] : null;
  // ---------- real 3D people: Quaternius Universal Base Characters (bodies, skins, hair) + Kenney animations, both CC0 ----------
  const SKM = window.NCSkin && window.KM_ASSETS && window.KM_ASSETS.male && window.KM_ASSETS.female ? (() => { try { return { male: NCSkin.load(R, window.KM_ASSETS.male), female: NCSkin.load(R, window.KM_ASSETS.female) }; } catch (e) { console.error('3d people', e); return null; } })() : null;
  const qx = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], hx = (c) => K.hex(c);
  const BODY = { heavy: { pelvis: { s: [1.1, 1, 1.12] }, spine_01: { s: [1.22, 1, 1.22] }, spine_02: { s: [1.12, 1, 1.1] } }, slim: { spine_01: { s: [0.9, 1, 0.9] }, spine_02: { s: [0.92, 1, 0.92] } }, old: { spine_03: { r: qx(0.22) }, neck_01: { r: qx(0.14) } }, kid: { Head: { s: [1.3, 1.3, 1.3] } } };
  const TN = [[1, 1, 1], [0.9, 0.84, 0.78], [1.05, 1.0, 0.96], [0.8, 0.7, 0.62]];
  const M_ = (st, t, b, o) => Object.assign({ st, t, b }, o || {}), F_ = (st, t, b, o) => Object.assign({ f: 1, st, t, b }, o || {});
  const SKL = {
    city: [M_('tee', '#F2F2F2', '#3A5A8A', { d: 1, h: 'Hair_SimpleParted' }), M_('tee', '#1E2A44', '#C8B48A', { h: 'Hair_Buzzed', sk: 'L' }), M_('long', '#9FC8E8', '#5A5A62', { h: 'Hair_SimpleParted', br: 1 }), M_('tank', '#222222', '#2A6AC8', { h: 'Hair_Buzzed' }), M_('tee', '#C8342A', '#222222', { h: 'Hair_Long', sk: 'L', hc: '#C9A060' }), M_('long', '#D8C8A8', '#6A4A30', { h: 'Hair_SimpleParted', hc: '#B8B8B8', br: 1, bd: 'old' }), M_('teeshorts', '#FFD24A', '#2A6AC8', { h: 'Hair_Buzzed', bd: 'kid' }), M_('tee', '#7A8A9A', '#2A2A30', { h: 'Hair_Buzzed', bd: 'heavy', br: 1 }),
      F_('tee', '#FF6FA8', '#3A5A8A', { d: 1, h: 'Hair_Long' }), F_('crop', '#FFE14F', '#4A6A9A', { d: 1, h: 'Hair_Buns', sk: 'L' }), F_('dress', '#C8342A', '#C8342A', { h: 'Hair_Long', hc: '#5A2A10' }), F_('long', '#F2F2F2', '#1E1E26', { h: 'Hair_Buns', sk: 'L', hc: '#E0C070' }), F_('dress', '#7A5AA8', '#7A5AA8', { h: 'Hair_Buns', hc: '#C0C0C0', bd: 'old' }), F_('tee', '#7FE3D8', '#2A6AC8', { h: 'Hair_Long', bd: 'kid' })],
    desert: [M_('long', '#F4F1EA', '#F4F1EA', { h: 'Hair_Buzzed', br: 1, sh: '#6A4426' }), M_('long', '#F2E6C8', '#F4F1EA', { h: 'Hair_SimpleParted', br: 1, sh: '#6A4426' }), M_('long', '#F4F1EA', '#F4F1EA', { h: 'Hair_Buzzed', hc: '#C8C8C8', br: 1, bd: 'old', sh: '#6A4426' }), F_('dress', '#E53935', '#E53935', { h: 'Hair_Long' }), F_('dress', '#FF5FA2', '#FF8A2A', { h: 'Hair_Buns' }), F_('dress', '#FFB020', '#E53935', { h: 'Hair_Long', bd: 'kid' })],
    hill: [M_('long', '#7A2A3A', '#4A4A54', { h: 'Hair_SimpleParted', sk: 'L' }), M_('long', '#4A5A3A', '#2A2A30', { h: 'Hair_Buzzed', sk: 'L', br: 1 }), M_('long', '#6A5040', '#4A4A54', { h: 'Hair_Buzzed', hc: '#B8B8B8', br: 1, bd: 'old', sk: 'L' }), F_('long', '#2A5A3A', '#7A2A3A', { h: 'Hair_Buns', sk: 'L' }), F_('dress', '#8A2A3A', '#8A2A3A', { h: 'Hair_Long', sk: 'L' }), M_('teeshorts', '#C8342A', '#3A3A44', { h: 'Hair_Buzzed', bd: 'kid', sk: 'L' })],
    coast: [M_('tank', '#FFFFFF', '#2A6AC8', { h: 'Hair_Buzzed' }), M_('shorts', '#000000', '#2A9A5A', { h: 'Hair_SimpleParted', br: 1 }), M_('tank', '#E8A020', '#C8342A', { h: 'Hair_Buzzed', bd: 'heavy' }), F_('dress', '#2A9A5A', '#2A9A5A', { h: 'Hair_Buns' }), F_('dress', '#E8A020', '#E8A020', { h: 'Hair_Long' }), M_('shorts', '#000000', '#2A6AC8', { h: 'Hair_Buzzed', bd: 'kid' })],
    beach: [M_('shorts', '#000000', '#FF5FA2', { h: 'Hair_SimpleParted', sk: 'L' }), M_('shorts', '#000000', '#22A6C8', { h: 'Hair_Buzzed' }), M_('shorts', '#000000', '#FFD24A', { h: 'Hair_Buzzed', bd: 'heavy' }), F_('swim', '#FF4F8B', '#FF4F8B', { h: 'Hair_Long', sk: 'L', hc: '#E0C070' }), F_('swim', '#22D0FF', '#22D0FF', { h: 'Hair_Buns' }), F_('swim', '#FFE14F', '#FFE14F', { h: 'Hair_Long' }), M_('shorts', '#000000', '#7CFF6A', { h: 'Hair_Buzzed', bd: 'kid' }), F_('crop', '#FFFFFF', '#FF8A2A', { h: 'Hair_Long', sk: 'L' })],
    farm: [M_('long', '#F4F1EA', '#F4F1EA', { h: 'Hair_Buzzed', br: 1, sh: '#6A4426' }), M_('long', '#8A6A4A', '#5A4A3A', { h: 'Hair_SimpleParted', hc: '#B8B8B8', br: 1, bd: 'old' }), F_('dress', '#2A9A5A', '#2A9A5A', { h: 'Hair_Long' })],
    club: [F_('dress', '#FF2BD6', '#FF2BD6', { h: 'Hair_Long', sh: '#111111' }), M_('tee', '#111111', '#111111', { h: 'Hair_SimpleParted', sh: '#111111' }), F_('crop', '#FFE14F', '#111111', { h: 'Hair_Buns', sk: 'L' }), M_('long', '#F2F2F2', '#2A2A35', { h: 'Hair_Buzzed', br: 1 }), F_('dress', '#22E6FF', '#22E6FF', { h: 'Hair_BuzzedFemale' })],
    gym: [M_('tank', '#111111', '#2A2A35', { h: 'Hair_Buzzed' }), F_('crop', '#FF4F8B', '#1E1E26', { h: 'Hair_Buns', sk: 'L' }), M_('tank', '#F2F2F2', '#2A2A35', { h: 'Hair_Buzzed', bd: 'heavy', br: 1 })],
    hospital: [F_('tee', '#7FC8D8', '#7FC8D8', { h: 'Hair_Buns' }), M_('long', '#FFFFFF', '#3A4A5A', { h: 'Hair_SimpleParted', sk: 'L' })],
    police: [M_('long', '#1E2A4A', '#1E2A4A', { h: 'Hair_Buzzed', sh: '#111111' }), M_('long', '#1E2A4A', '#1E2A4A', { h: 'Hair_Buzzed', sh: '#111111', sk: 'L', br: 1 })],
    swat: [M_('long', '#16181C', '#16181C', { h: 'Hair_Buzzed', sh: '#0A0A0A', hc: '#0A0A0A' }), M_('long', '#1C1F24', '#16181C', { h: 'Hair_Buzzed', sh: '#0A0A0A', sk: 'L', br: 1 })],
    army: [M_('long', '#4E5A34', '#5A5638', { h: 'Hair_Buzzed', sh: '#2E2418' }), M_('long', '#55603A', '#4E5A34', { h: 'Hair_Buzzed', sh: '#2E2418', sk: 'L', br: 1 })] };
  SKL.airport = SKL.city; SKL.river = SKL.city; SKL.downtown = SKL.city; SKL.casa = SKL.city; SKL.hills = SKL.city; SKL.docks = SKL.city; SKL.industrial = SKL.city;
  function skLook(o) { return { m: SKM[o.f ? 'female' : 'male'], look: { skin: o.sk === 'L' ? 'skinL' : 'skinD', tint: o.tn || TN[Math.floor(Math.random() * 4)], mask: o.st, top: hx(o.t), bot: hx(o.b), shoe: hx(o.sh || '#EDEDF0'), denim: !!o.d, hair: o.h || null, beard: !!o.br, hairCol: hx(o.hc || '#2A1A10'), adj: BODY[o.bd] || null }, scale: o.bd === 'kid' ? 0.62 : o.bd === 'old' ? 0.96 : 1, slow: o.bd === 'old' ? 0.7 : o.bd === 'kid' ? 1.25 : 1 }; }
  function skFor(e, kind, o) { if (!SKM) return; const set = SKL[kind] || SKL.city; o = o || set[Math.floor(Math.random() * set.length)]; const Lk = skLook(o); if (!e.inst || e.inst.model !== Lk.m) e.inst = NCSkin.instance(Lk.m, Lk.look); else e.inst.look = NCSkin.look(Lk.m, Lk.look); e.skScale = Lk.scale; e.skSlow = Lk.slow; }
  let skCount = 0, drawDt = 0.016; const SK_MAX = 36;
  function skDraw(L, e, x, y, z, yaw, clip, speed, gun, pitch) { if (!SKM || !e.inst || skCount >= SK_MAX) return false; skCount++; NCSkin.play(e.inst, clip, clip === 'death' || clip === 'punch' || clip === 'jump' ? 0.1 : 0.22, speed); NCSkin.update(e.inst, drawDt);
    const sc = e.skScale || 1, M = mul(T(x, y, z), mul(Ry(yaw), S(sc, sc, sc))); NCSkin.push(e.inst, M);
    const tg = e.hero && NG && NG.ready ? selGun(gun) : null;
    if (!gun && e.hero && knifeMesh && GS.knife && punchT > 0 && P.mode === 'foot') { const h = NCSkin.bonePos(e.inst, 'hand_r', M); L.push({ m: knifeMesh, M: mul(T(h[0], h[1], h[2]), mul(Ry(yaw), mul(Rx(0.3), T(0, 0.02, 0.06)))) }); }
    if (gun && (guns[gun] || tg)) { const h = NCSkin.bonePos(e.inst, 'hand_r', M); e.gunM = mul(T(h[0], h[1], h[2]), mul(Ry(yaw), mul(Rx(pitch || 0.05), T(0, 0.02, 0.04)))); e.gunT = time; if (tg) NG.queue(tg.id, e.gunM); else L.push({ m: guns[gun], M: e.gunM }); } return true; }
  const heroSk = [{ hero: true }, { hero: true }]; let heroSig = ['', ''];
  function heroLook(i) { const Lk = save.neon.looks[i], pc = Lk.pants && Lk.pants[0] === '#' ? Lk.pants : PANTS[Lk.pants] || '#3E5F8F', sig = JSON.stringify(Lk); if (sig === heroSig[i]) return; heroSig[i] = sig;
    skFor(heroSk[i], 'city', i === 0 ? M_(Lk.style === 'SUIT' ? 'long' : 'tee', Lk.shirt, pc, { d: Lk.pants === 'JEANS', h: 'Hair_SimpleParted', hc: Lk.hair, tn: [1, 1, 1] }) : F_(Lk.style === 'CROP' ? 'crop' : Lk.style === 'DRESS' ? 'dress' : 'tee', Lk.shirt, Lk.style === 'DRESS' ? Lk.shirt : pc, { d: Lk.pants === 'JEANS', h: 'Hair_Long', hc: Lk.hair, sk: 'L', tn: [1, 1, 1] })); }
  // ---------- two heroes and their outfits ----------
  const PANTS = { JEANS: '#3E5F8F', WHITE: '#F2EEE6', BLACK: '#1E1E26' };
  const LOOK_DEF = [{ shirt: '#22A6C8', style: 'FLORAL', pants: 'JEANS', hair: '#1E120A', glasses: false, cap: false, pony: false }, { shirt: '#FF5FA2', style: 'CROP', pants: 'JEANS', hair: '#3A1A0A', glasses: true, cap: false, pony: false }];
  const firstRun = !save.neon.looks; save.neon.looks = save.neon.looks || JSON.parse(JSON.stringify(LOOK_DEF));
  const HERO_NAMES = ['RICO', 'MAYA'];
  function lookOpts(i, expr) { const L = save.neon.looks[i], f = i === 1, st = L.style;
    const o = { female: f, build: f ? 'woman' : 'athletic', skin: f ? '#D9A07A' : '#C98B62', hair: L.hair, hairStyle: f ? (L.pony ? 'short' : 'long') : 'quiff', ponytail: f && L.pony, beard: f ? null : 'stub', glasses: L.glasses, cap: L.cap ? '#1E1E26' : null, shoes: f ? '#FFFFFF' : '#F2F2F2', expr: expr || 'neutral', hiRes: true,
      shirt: L.shirt, floral: st === 'FLORAL', pants: PANTS[L.pants], denim: L.pants === 'JEANS', collar: L.shirt };
    if (!f) { if (st === 'FLORAL') o.top = 'open'; else if (st === 'PLAIN') o.top = 'tee'; else { o.top = 'long'; o.shirt = '#F4F1EA'; o.pants = '#F4F1EA'; o.denim = false; } }
    else { if (st === 'FLORAL') o.top = 'tee'; else if (st === 'CROP') o.top = 'crop'; else { o.top = 'tank'; o.bottom = 'dress'; } }
    return o; }
  const faceCache = [{}, {}];
  function heroFace(i, e) { if (!faceCache[i][e]) { const m = W.humanMeshes(R, lookOpts(i, e)); m.guns = guns; faceCache[i][e] = m; } return faceCache[i][e]; }
  let expr = 'neutral', partnerExpr = 'neutral', smileT = 0;
  const heroM = { get 0() { return heroFace(0, cur === 0 ? expr : partnerExpr); }, get 1() { return heroFace(1, cur === 1 ? expr : partnerExpr); } };
  let cur = save.neon.cur || 0; const hero = () => heroM[cur];
  const looks = [
    { build: 'athletic', top: 'tank', shirt: '#F2F2F2', pants: '#3E5F8F', denim: true, skin: '#C98B62', hair: '#1E120A', hairStyle: 'short', beard: 'stub' },
    { build: 'average', top: 'open', floral: true, shirt: '#FF7043', pants: '#E9E3D6', skin: '#E0AC85', hair: '#3A2410', hairStyle: 'short', shoes: '#8A5A2A' },
    { build: 'big', top: 'tee', shirt: '#1E1E26', pants: '#4A5A3A', skin: '#7A4A30', hair: '#0A0604', hairStyle: 'buzz', beard: 'full', shoes: '#1E1E26' },
    { build: 'heavy', top: 'tee', shirt: '#4FC3F7', pants: '#2A2A35', skin: '#E8B898', hair: '#8A8A8A', hairStyle: 'short', moustache: true, shoes: '#4A3020' },
    { build: 'average', top: 'long', shirt: '#F4F1EA', pants: '#F4F1EA', skin: '#E8B898', hair: '#4A3A2A', hairStyle: 'short', glasses: true, shoes: '#2A1A10' },
    { build: 'athletic', top: 'tee', shirt: '#7CFF9A', pants: '#1E1E26', skin: '#8D5A3B', hair: '#0A0604', hairStyle: 'buzz', cap: '#C82A3A' },
    { female: true, build: 'woman', top: 'crop', shirt: '#FF5FA2', pants: '#3E5F8F', denim: true, skin: '#F0C8A8', hair: '#E0C070', hairStyle: 'short', ponytail: true, eyes: '#2A5A8A' },
    { female: true, build: 'curvy', top: 'tank', bottom: 'dress', floral: true, shirt: '#FFD24A', skin: '#8A5838', hair: '#0A0604', hairStyle: 'long', shoes: '#FF4F8B' },
    { female: true, build: 'woman', top: 'tee', shirt: '#B388FF', pants: '#E9E3D6', skin: '#D9A07A', hair: '#3A1A0A', hairStyle: 'long', glasses: true },
    { female: true, build: 'curvy', top: 'tee', floral: true, shirt: '#4FD8FF', pants: '#1E1E26', skin: '#C98B62', hair: '#1E120A', hairStyle: 'bun' }
  ].map((o) => W.humanMeshes(R, o));
  const LK = (arr) => arr.map((o) => W.humanMeshes(R, o));
  const LOOKS = { city: looks,
    desert: LK([{ build: 'average', top: 'long', shirt: '#F4F1EA', pants: '#F4F1EA', skin: '#8A5838', hair: '#0A0604', hairStyle: 'short', moustache: true, turban: '#E53935', shoes: '#6A4426' },
      { build: 'athletic', top: 'long', shirt: '#FFFFFF', pants: '#F4F1EA', skin: '#7A4A30', hair: '#0A0604', hairStyle: 'short', moustache: true, beard: 'full', turban: '#FFB020', shoes: '#6A4426' },
      { build: 'heavy', top: 'long', shirt: '#F2E6C8', pants: '#F4F1EA', skin: '#8D5A3B', hair: '#8A8A8A', hairStyle: 'short', moustache: true, turban: '#FF5FA2', shoes: '#4A3020' },
      { female: true, build: 'woman', top: 'tee', bottom: 'dress', floral: true, shirt: '#E53935', skin: '#8A5838', hair: '#0A0604', hairStyle: 'long', veil: '#FFB020', shoes: '#6A4426' },
      { female: true, build: 'curvy', top: 'tee', bottom: 'dress', floral: true, shirt: '#FF5FA2', skin: '#9A6440', hair: '#0A0604', hairStyle: 'long', veil: '#E53935', shoes: '#6A4426' },
      { female: true, build: 'woman', top: 'tee', bottom: 'dress', floral: true, shirt: '#2A6AC8', skin: '#8A5838', hair: '#0A0604', hairStyle: 'bun', veil: '#2A9A5A' }]),
    hill: LK([{ build: 'average', top: 'long', shirt: '#5A3A2A', pants: '#3A3A44', skin: '#E0AC85', hair: '#1E120A', hairStyle: 'short', cap: '#7A1A2A', moustache: true, shoes: '#2A1A10' },
      { build: 'athletic', top: 'long', shirt: '#3A5A3A', pants: '#2A2A35', skin: '#D9A07A', hair: '#1E120A', hairStyle: 'short', cap: '#2A5A3A', shoes: '#2A1A10' },
      { build: 'heavy', top: 'long', shirt: '#7A6A5A', pants: '#4A4A54', skin: '#E8B898', hair: '#8A8A8A', hairStyle: 'short', cap: '#1E3A6A', beard: 'stub', shoes: '#2A1A10' },
      { female: true, build: 'woman', top: 'long', bottom: 'dress', floral: true, shirt: '#8A2A3A', skin: '#E0AC85', hair: '#1E120A', hairStyle: 'long', veil: '#C8342A' },
      { female: true, build: 'woman', top: 'long', bottom: 'dress', floral: true, shirt: '#2A4A7A', skin: '#D9A07A', hair: '#1E120A', hairStyle: 'bun', veil: '#E8A020' }]),
    coast: LK([{ build: 'athletic', top: 'none', pants: '#2A6AC8', skin: '#7A4A30', hair: '#0A0604', hairStyle: 'short', moustache: true, shoes: '#7A4A30' },
      { build: 'average', top: 'tank', shirt: '#FFFFFF', pants: '#2A9A5A', skin: '#8D5A3B', hair: '#0A0604', hairStyle: 'short', moustache: true, shoes: '#8D5A3B' },
      { build: 'big', top: 'open', floral: true, shirt: '#E8A020', pants: '#C8342A', skin: '#6A3E28', hair: '#0A0604', hairStyle: 'buzz', beard: 'stub', shoes: '#4A3020' },
      { female: true, build: 'woman', top: 'tee', bottom: 'dress', floral: true, shirt: '#2A9A5A', skin: '#8A5838', hair: '#0A0604', hairStyle: 'bun', shoes: '#C9A050' },
      { female: true, build: 'curvy', top: 'tee', bottom: 'dress', floral: true, shirt: '#E8A020', skin: '#7A4A30', hair: '#0A0604', hairStyle: 'long', shoes: '#C9A050' }]),
    beach: LK([{ build: 'athletic', top: 'none', bottom: 'shorts', pants: '#FF5FA2', skin: '#E0AC85', hair: '#3A2410', hairStyle: 'short', shoes: '#E0AC85' },
      { build: 'average', top: 'none', bottom: 'shorts', pants: '#22A6C8', skin: '#C98B62', hair: '#1E120A', hairStyle: 'buzz', shoes: '#C98B62', glasses: true },
      { build: 'big', top: 'none', bottom: 'shorts', pants: '#FFD24A', skin: '#7A4A30', hair: '#0A0604', hairStyle: 'buzz', shoes: '#7A4A30' },
      { female: true, build: 'woman', top: 'crop', bottom: 'shorts', shirt: '#FF4F8B', pants: '#FF4F8B', skin: '#F0C8A8', hair: '#E0C070', hairStyle: 'long', shoes: '#F0C8A8', glasses: true },
      { female: true, build: 'curvy', top: 'tank', bottom: 'shorts', shirt: '#4FD8FF', pants: '#4FD8FF', skin: '#C98B62', hair: '#1E120A', hairStyle: 'bun', shoes: '#C98B62' },
      { female: true, build: 'woman', top: 'crop', bottom: 'shorts', floral: true, shirt: '#FFD24A', pants: '#FFD24A', skin: '#8A5838', hair: '#0A0604', hairStyle: 'long', shoes: '#8A5838' }]),
    farm: LK([{ build: 'average', top: 'long', shirt: '#F4F1EA', pants: '#F4F1EA', skin: '#8A5838', hair: '#1E120A', hairStyle: 'short', cap: '#F4F1EA', moustache: true, shoes: '#6A4426' },
      { female: true, build: 'woman', top: 'long', bottom: 'dress', floral: true, shirt: '#2A9A5A', skin: '#C98B62', hair: '#1E120A', hairStyle: 'long', veil: '#E8A020' },
      { build: 'heavy', top: 'long', shirt: '#7A6A5A', pants: '#4A4A54', skin: '#D9A07A', hair: '#8A8A8A', hairStyle: 'short', turban: '#F4F1EA', beard: 'full', shoes: '#2A1A10' }]),
    club: LK([{ female: true, build: 'curvy', top: 'tank', bottom: 'dress', shirt: '#FF2BD6', skin: '#C98B62', hair: '#1E120A', hairStyle: 'long', shoes: '#111' },
      { build: 'athletic', top: 'open', floral: true, shirt: '#22A6C8', pants: '#1E1E26', skin: '#E0AC85', hair: '#3A2410', hairStyle: 'short' },
      { female: true, build: 'woman', top: 'crop', shirt: '#FFE14F', pants: '#1E1E26', skin: '#F0C8A8', hair: '#E0C070', hairStyle: 'long' },
      { build: 'big', top: 'tee', shirt: '#9B6BFF', pants: '#2A2A35', skin: '#7A4A30', hair: '#0A0604', hairStyle: 'buzz', cap: '#111' }]),
    gym: LK([{ build: 'athletic', top: 'tank', bottom: 'shorts', shirt: '#111', pants: '#2A2A35', skin: '#C98B62', hair: '#1E120A', hairStyle: 'buzz' },
      { female: true, build: 'woman', top: 'crop', shirt: '#FF4F8B', pants: '#1E1E26', skin: '#E0AC85', hair: '#3A1A0A', hairStyle: 'short', ponytail: true },
      { build: 'big', top: 'tank', bottom: 'shorts', shirt: '#F2F2F2', pants: '#2A2A35', skin: '#7A4A30', hair: '#0A0604', hairStyle: 'buzz', beard: 'full' }]),
    hospital: LK([{ female: true, build: 'woman', top: 'tee', shirt: '#7FC8D8', pants: '#7FC8D8', skin: '#E0AC85', hair: '#1E120A', hairStyle: 'bun' },
      { build: 'average', top: 'long', shirt: '#FFFFFF', pants: '#3A4A5A', skin: '#C98B62', hair: '#1E120A', hairStyle: 'short', glasses: true }]) };
  W.LOOKS = LOOKS;
  const doorPanel = (() => { const m = new K.Mesh(); m.box(0.5, 0, 0, 1, 1, 0.05, '#7A4A2A'); m.box(0.5, 0.56, 0.03, 0.8, 0.36, 0.02, '#6A3A1E'); m.box(0.5, 0.1, 0.03, 0.8, 0.36, 0.02, '#6A3A1E'); m.ball(0.88, 0.48, 0.05, 0.03, '#D8A84A', K.MAT.CHROME); return R.add(m, null, true); })();
  const litR = (() => { const m = new K.Mesh(); m.ball(0, 0, 0, 0.12, '#FF3B3B', 1.0); return R.add(m, null, true); })(), litG = (() => { const m = new K.Mesh(); m.ball(0, 0, 0, 0.12, '#3BFF7A', 1.0); return R.add(m, null, true); })();
  const sigGreen = (zAxis) => (Math.floor(time / 9) % 2 === 0) === zAxis;
  const meshes = { pink: W.carMesh(R, '#FF4FA0', { glow: '#FF2BD6', stripe: '#FFFFFF' }), blue: W.carMesh(R, '#1E7BFF', { stripe: '#F2F2F2' }), police: W.carMesh(R, '#F2F2F2', { police: true }), taxi: W.carMesh(R, '#FFC21F', { taxi: true }), boat: W.boatMesh(R), bike: W.bikeMesh(R, '#E0A21A'), bike2: W.bikeMesh(R, '#E53935') };
  let carCols = ['#4FD8FF', '#9B6BFF', '#FFFFFF', '#FF7043', '#2A2A35', '#E53935'].map((c, i) => W.carMesh(R, c, { type: i % 2 ? 'sedan' : 'sports' }));
  // ---------- real 3D vehicles (RgsDev pack CC-BY 4.0 + owner's cars): body + spinning/steering wheels ----------
  if (window.KMTICK) await KMTICK(75, 'Bringing out the cars');
  const VK = window.NCVeh && NCVeh.list.length ? (k, c) => NCVeh.kit(R, k, c ? K.hex(c) : null) : null;
  const HANDLE = { vortex: [50, 18, 2.15], sports: [46, 17, 2.1], coupe: [46, 17, 2.1], roadster: [44, 16, 2.1], police_sports: [47, 17, 2.1], muscle: [42, 16, 1.9], muscle_2: [42, 16, 1.9], police_muscle: [43, 16, 1.9], sedan: [37, 13, 1.9], saloon: [39, 14, 1.9], estate: [38, 13, 1.9], taxi: [36, 12, 1.9], police_sedan: [40, 14, 1.95], hatchback: [34, 13, 2.0], suv: [35, 11, 1.75], police_suv: [37, 12, 1.8], pickup: [34, 11, 1.7], monster_truck: [32, 12, 1.6], van: [31, 9, 1.6], ambulance: [34, 10, 1.6], limousine: [32, 9, 1.3], bus: [24, 6, 1.15], firetruck: [28, 7, 1.25], truck: [26, 6, 1.2], truck_with_trailer: [22, 5, 0.95] };
  const POL = VK ? ['police_sedan', 'police_suv', 'police_muscle', 'police_sports'].map((k) => VK(k)) : null;
  let HWY = carCols;
  if (VK) {
    carCols = [['sedan', '#C9CED8'], ['sedan', '#8A1C1C'], ['hatchback', '#E8A21A'], ['hatchback', '#2A6FDB'], ['suv', '#1E1E24'], ['suv', '#F2F2F2'], ['pickup', '#2E5E3A'], ['muscle', '#D4C21A'], ['muscle_2', '#5A5F6A'], ['sports', '#C8102E'], ['roadster', '#1E50C8'], ['saloon', null], ['saloon', '#7A0A18'], ['coupe', '#C8102E'], ['coupe', '#F4F4F4'], ['estate', null], ['estate', '#1E5A3A'], ['van', '#F2F2F2'], ['limousine', null]].map((q) => VK(q[0], q[1]));
    const KCARS = ['k_sedan', 'k_sedan_sport', 'k_hatch_sport', 'k_suv', 'k_suv_lux', 'k_van', 'k_taxi', 'k_delivery', 'k_delivery_flat', 'k_race', 'k_race_future'].filter((k) => NCVeh.has(k));
    carCols = carCols.concat(KCARS.map((k) => VK(k))).filter(Boolean);
    HWY = carCols.concat(['bus', 'truck', 'truck_with_trailer', 'van', 'ambulance', 'firetruck', 'pickup', 'monster_truck', 'k_truck', 'k_truck_flat', 'k_garbage', 'k_ambulance', 'k_firetruck', 'k_tractor', 'k_tractor_shovel'].filter((k) => NCVeh.has(k)).map((k) => VK(k))).filter(Boolean);
    meshes.pink = VK('coupe', '#FF4FA0'); meshes.blue = VK('saloon', '#1E7BFF'); meshes.police = POL[0]; meshes.taxi = VK('taxi');
  }
  const brakeMesh = (() => { const m = new K.Mesh(); m.box(-0.4, 0, 0, 0.16, 0.09, 0.05, '#FF1A10', 1.0); m.box(0.4, 0, 0, 0.16, 0.09, 0.05, '#FF1A10', 1.0); return R.add(m, null, true); })();
  const flashR = (() => { const m = new K.Mesh(); m.box(-0.28, 0, 0, 0.36, 0.12, 0.22, '#FF2020', 1.0); return R.add(m, null, true); })(), flashB = (() => { const m = new K.Mesh(); m.box(0.28, 0, 0, 0.36, 0.12, 0.22, '#2050FF', 1.0); return R.add(m, null, true); })();
  const bloodMesh = (() => { const m = new K.Mesh(); m.ball(0, 0, 0, 0.045, '#A00818', 0, 1, 4); return R.add(m, null, true); })();
  const poolMesh = (() => { const m = new K.Mesh(); m.cyl(0, 0.012, 0, 1, 1, 0.004, 16, '#4A0208', 0); m.cyl(0.25, 0.013, 0.2, 0.55, 0.55, 0.004, 12, '#5A040C', 0); return R.add(m, null, true); })();
  let blood = [];
  const tracerMesh = (() => { const m = new K.Mesh(); m.box(0, -0.02, 0.5, 0.035, 0.035, 1, '#FFE9A0', 1.0); return R.add(m, null, true); })();
  const flashMesh = (() => { const m = new K.Mesh(); m.ball(0, 0, 0, 0.16, '#FFD27A', 1.0); return R.add(m, null, true); })();
  const targetMesh = (() => { const m = new K.Mesh(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; m.box(Math.cos(a) * 0.8, Math.sin(a) * 0.8 - 0.1, 0, 0.36, 0.2, 0.2, '#FF4FD8', 1.0, [0, 0, a + Math.PI / 2]); } m.ball(0, 0, 0, 0.25, '#4FF2FF', 1.0); return R.add(m, null, true); })();
  const ringMesh = (() => { const m = new K.Mesh(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; m.box(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0, 1.3, 0.35, 0.35, '#FFD24A', 1.0, [0, 0, a + Math.PI / 2]); } return R.add(m, null, true); })();
  const beamMesh = (() => { const m = new K.Mesh(); m.cyl(0, 0, 0, 1.4, 1.4, 0.08, 16, '#FFD24A', 1.0); m.cyl(0, 0, 0, 0.35, 0.35, 40, 8, '#FFE58A', 0.9); return R.add(m, null, true); })();

  const WEAPONS = [
    { id: 'pistol', name: 'PISTOL', clip: 12, rate: 0.28, range: 70, reload: 1.1 },
    { id: 'smg', name: 'SMG', clip: 30, rate: 0.075, range: 60, reload: 1.4, auto: true },
    { id: 'shotgun', name: 'SHOTGUN', clip: 6, rate: 0.85, range: 32, reload: 2.2, pellets: 7 },
    { id: 'rifle', name: 'RIFLE', clip: 30, rate: 0.1, range: 90, reload: 1.6, auto: true },
    { id: 'sniper', name: 'SNIPER', clip: 5, rate: 1.0, range: 250, reload: 2.0, scope: true }
  ];
  const SPAWN = [99.5, 16.5];
  const P = { hp: 100, focus: 1, wanted: 0, wantedT: 0, hurtT: 0, bustT: 0, x: SPAWN[0], z: SPAWN[1], y: 0, vy: 0, yaw: Math.PI, walk: 0, mode: 'foot', veh: null, wi: 0, ammo: [12, 30, 6, 30, 5], reload: 0, aiming: false, moveSp: 0 };
  let camYaw = Math.PI, camPitch = 0.08;
  const Q = { x: SPAWN[0] + 1.6, z: SPAWN[1] + 1.2, y: 0, yaw: Math.PI, walk: 0, hp: 100, veh: null, pass: null, sp: 0 };
  let swT = 0, swFrom = [0, 0], slow = false, idleT = 0, lastMoney = 0, wardOpen = false, phoneOpen = false;
  const feed = [['@neonnews', 'Sunny day in Neon City. Seaside Boulevard traffic is light 🌴'], ['@beachlife', 'Best sunset spot? The pier, every time 🌅']];
  const post = (who, t) => { feed.unshift([who, t]); if (feed.length > 30) feed.pop(); };
  const vehicles = [];
  const addVeh = (type, mesh, x, z, yaw, extra) => { const kit = mesh && mesh.isKit ? mesh : null; const v = Object.assign({ type, mesh: kit ? kit.body : mesh, kit, x, z, yaw, speed: 0, ai: false, hp: 100 }, extra || {}); vehicles.push(v); return v; };
  if (window.KMTICK) await KMTICK(77, 'Putting cars on the road');
  const pinkCar = addVeh('car', meshes.pink, 101.5, 13, Math.PI);
  addVeh('bike', meshes.bike, 101.8, 23, Math.PI); addVeh('car', meshes.blue, 101.5, 30, Math.PI); addVeh('bike', meshes.bike2, 56, -2, 0);
  addVeh('car', meshes.police, -3, -63, 0); addVeh('car', carCols[0], 95, -60, Math.PI); addVeh('car', carCols[1], 63, 30, Math.PI / 2);
  addVeh('car', meshes.taxi, 300, 6, 0); addVeh('car', carCols[2], -57, 120, 0);
  [[160, -74], [172, -74], [184, -86], [196, -86]].forEach((b, i) => addVeh('boat', meshes.boat, b[0], b[1], Math.PI / 2 + (i % 2 ? Math.PI : 0)));
  // ---------- beach parking lot next to the start: one of each everyday vehicle ----------
  if (VK) { const lot = new K.Mesh(), keys = ['sedan', 'hatchback', 'suv', 'pickup', 'muscle', 'sports', 'roadster', 'saloon', 'coupe', 'estate', 'vortex', 'van', 'limousine', 'monster_truck', 'muscle_2'];
    keys.forEach((k, i) => { const z = -30 + i * 4.2, kit = VK(k); lot.box(124.5, 0.02, z - 2.1, 7, 0.02, 0.14, '#FFFFFF', 0.08); if (kit) addVeh('car', kit, 124.5 + (kit.hl - 2.4), z, -Math.PI / 2, { parked: true }); });
    lot.box(124.5, 0.02, -30 + keys.length * 4.2 - 2.1, 7, 0.02, 0.14, '#FFFFFF', 0.08); lot.plane(120.5, -33, 132, -30 + keys.length * 4.2, 0.01, '#3A3A44', K.MAT.ROAD); R.add(lot); }
  let garageCar = null;
  function garageSpawn(key) { if (!VK) return; if (garageCar && garageCar !== P.veh) { const i = vehicles.indexOf(garageCar); if (i >= 0) vehicles.splice(i, 1); }
    const f = fwd(camYaw), side = [-f[1], f[0]]; let x = P.x + side[0] * 4 + f[0] * 3, z = P.z + side[1] * 4 + f[1] * 3; if (W.blocked(x, z, 1.5)) { x = P.x + f[0] * 6; z = P.z + f[1] * 6; }
    garageCar = addVeh('car', VK(key), x, z, camYaw, {}); toast(key.toUpperCase().replace(/_/g, ' ') + ' READY'); }
  window.kmGarage = garageSpawn;
  { const gl = document.getElementById('garList'); if (gl && window.NCVeh) NCVeh.list.forEach((k) => { const b = document.createElement('button'); b.className = 'dest'; b.textContent = k.toUpperCase().replace(/_/g, ' '); b.addEventListener('click', () => { garageSpawn(k); openPhone(false); }); gl.appendChild(b); }); }
  const COLX = W.XR.concat([W.OCEAN_X]), ROWZ = W.ZR, nodePos = (i, j) => [COLX[i], ROWZ[j]];
  function nextNode(c) {
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter((d) => { const i = c.ni + d[0], j = c.nj + d[1]; return !(i < 0 || j < 0 || i >= COLX.length || j >= ROWZ.length || (i === c.pi && j === c.pj)); });
    const d = opts[Math.floor(Math.random() * opts.length)]; c.pi = c.ni; c.pj = c.nj; c.ni += d[0]; c.nj += d[1]; c.t = 0;
    const a = nodePos(c.pi, c.pj), b = nodePos(c.ni, c.nj); c.len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  for (let k = 0; k < 22; k++) { const c = addVeh('car', k % 5 === 0 ? meshes.taxi : carCols[k % carCols.length], 0, 0, 0, { ai: true, pi: -1, pj: -1, ni: Math.floor(Math.random() * COLX.length), nj: Math.floor(Math.random() * ROWZ.length), cruise: 9 + Math.random() * 5 }); nextNode(c); c.t = Math.random() * 0.8; }

  function placeOnRoute(v, near) { const c = near ? W.routePts.filter((q) => { const d = Math.hypot(q[1] - P.x, q[2] - P.z); return d > 110 && d < 290; }) : W.routePts; if (!c.length) return false; const q = c[Math.floor(Math.random() * c.length)]; v.route = W.routes[q[0]]; v.s = q[3]; v.dir = Math.random() < 0.5 ? 1 : -1; v.x = q[1]; v.z = q[2]; return true; }
  for (let k = 0; k < 24; k++) { const v = addVeh('car', k % 6 === 0 ? meshes.taxi : HWY[(k * 7) % HWY.length], 0, 0, 0, { ai: true, cruise: 13 + Math.random() * 6 }); placeOnRoute(v, false); }
  const riverBoats = []; for (let k = 0; k < 3; k++) riverBoats.push(addVeh('boat', meshes.boat, k % 2 ? -399 : -381, -300 + k * 320, k % 2 ? Math.PI : 0, { ai: true, river: true, cruise: 7 + k * 2.5 }));
  let race = null;
  const people = [];
  function nearNodes() { const out = []; COLX.forEach((x, i) => ROWZ.forEach((z, j) => { const d = Math.hypot(x - P.x, z - P.z); if (d > 120 && d < 260) out.push([i, j]); })); return out; }
  function placePerson(p, block) { const near = W.blocks.filter((b) => Math.hypot((b[0] + b[2]) / 2 - P.x, (b[1] + b[3]) / 2 - P.z) < 200), zn = (W.zones || []).filter((b) => Math.hypot((b[0] + b[2]) / 2 - P.x, (b[1] + b[3]) / 2 - P.z) < 260), pool = near.concat(zn, zn); p.b = block || (pool.length ? pool : W.blocks)[Math.floor(Math.random() * (pool.length || W.blocks.length))]; const b = p.b, set = LOOKS[b[4]] || looks; p.look = set[Math.floor(Math.random() * set.length)]; skFor(p, b[4]); p.perim = 2 * ((b[2] - b[0]) + (b[3] - b[1]) + 6.4); p.s = Math.random() * p.perim; p.dead = 0; p.panic = 0; p.hp = 100; p.barT = 0; }
  const homeBlock = W.blocks.find((b) => b[0] > 60 && b[1] < 20 && b[3] > 10);
  for (let k = 0; k < 66; k++) { const p = { look: looks[k % looks.length], dir: Math.random() < 0.5 ? 1 : -1, sp: 1.1 + Math.random() * 0.5, walk: Math.random() * 6 }; placePerson(p, k < 8 ? homeBlock : null); people.push(p); }
  function personPos(p) {
    if (p.fight > 0) return [p.fx, p.fz, p.fyaw || 0];
    const b = p.b, x0 = b[0] - 1.6, z0 = b[1] - 1.6, x1 = b[2] + 1.6, z1 = b[3] + 1.6, w = x1 - x0, d = z1 - z0; let s = ((p.s % p.perim) + p.perim) % p.perim;
    if (s < w) return [x0 + s, z0, Math.PI / 2]; s -= w; if (s < d) return [x1, z0 + s, 0]; s -= d; if (s < w) return [x1 - s, z1, -Math.PI / 2]; s -= w; return [x0, z1 - s, Math.PI];
  }
  const targets = []; for (let i = 0; i < 8; i++) targets.push({ x: 128 + (i % 2) * 10, z: -30 + i * 9, y: 2.2 + (i % 3) * 0.6, hit: false });
  const rings = [[175, -110], [205, -140], [232, -110], [222, -60], [195, -40], [168, -20]].map((r) => ({ x: r[0], z: r[1], done: false }));
  let mission, toastT = 0, tracers = [], flashT = 0, marker = null, hitT = 0;
  function setMission(step) {
    save.neon.step = step; persist();
    if (step === 0) { mission = { kind: 'getin', text: 'Get in the pink car (tap GET IN)' }; marker = null; }
    else if (step === 1) { mission = { kind: 'drive', text: 'Drive to the yellow light on Seaside Boulevard', reward: 500 }; marker = [W.OCEAN_X, -240]; }
    else if (step === 2) { targets.forEach((t) => { t.hit = false; }); mission = { kind: 'shoot', text: 'Use AIM and shoot the 8 neon targets on the beach', reward: 800 }; marker = [133, 0]; }
    else if (step === 3) { rings.forEach((r) => { r.done = false; }); mission = { kind: 'boat', text: 'Take a boat from the pier, pass all 6 rings', reward: 1000 }; marker = [178, -80]; }
    else { const spots = [[300, -100], [370, 110], [-120, 240], [-240, -180], [60, 180], [W.OCEAN_X, 280], [0, -300]]; mission = { kind: 'drive', text: 'Delivery: drive to the yellow light', reward: 300 }; marker = spots[Math.floor(Math.random() * spots.length)]; }
    $('mText').textContent = mission.text;
  }
  function done(reward) {
    save.neon.money += reward; save.coins += Math.round(reward / 10); persist(); toast('MISSION PASSED  +$' + reward);
    smileT = 3; const next = save.neon.step < 3 ? save.neon.step + 1 : 4; post('@neonnews', 'Word on the street: ' + HERO_NAMES[cur] + ' just pulled off another job 💸'); mission = { kind: 'wait', text: 'Mission passed!' }; marker = null; setTimeout(() => setMission(next), 1200);
  }
  function toast(t) { const el = $('toast'); el.textContent = t; el.style.opacity = 1; toastT = 2.2; }
  setMission(save.neon.step || 0);

  // ---------- input ----------
  const joy = { id: null, cx: 0, cy: 0, x: 0, y: 0 }, look = { id: null, lx: 0, ly: 0 };
  const stage = $('stage');
  document.addEventListener('pointerdown', () => SND.init(), true);
  let camMode = 0;
  stage.addEventListener('pointerdown', (e) => {
    if (P.veh && e.clientX < innerWidth * 0.42) { if (look.id === null) { look.id = e.pointerId; look.lx = e.clientX; look.ly = e.clientY; } return; }
    if (e.clientX < innerWidth * 0.42 && joy.id === null) { joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY; joy.x = joy.y = 0; $('joy').style.left = (e.clientX - 60) + 'px'; $('joy').style.top = (e.clientY - 60) + 'px'; $('joy').classList.add('on'); }
    else if (look.id === null) { look.id = e.pointerId; look.lx = e.clientX; look.ly = e.clientY; }
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerId === joy.id) { let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const l = Math.hypot(dx, dy), mx = 55; if (l > mx) { dx *= mx / l; dy *= mx / l; } joy.x = dx / mx; joy.y = dy / mx; $('knob').style.transform = `translate(${dx}px,${dy}px)`; }
    if (e.pointerId === look.id) { const k = (scoped() ? 0.0012 : P.aiming ? 0.003 : 0.006) * (P.aiming ? CFG.aim : CFG.sens) / 100; camYaw -= (e.clientX - look.lx) * k; camPitch = clamp(camPitch + (e.clientY - look.ly) * k * 0.8, -0.45, 0.6); look.lx = e.clientX; look.ly = e.clientY; }
  });
  const end = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('knob').style.transform = ''; $('joy').classList.remove('on'); } if (e.pointerId === look.id) look.id = null; };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  const hold = {}; window.kmHold = hold;
  const btn = (id, down, up) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.stopPropagation(); hold[id] = true; down && down(); }); const u = () => { hold[id] = false; up && up(); }; b.addEventListener('pointerup', u); b.addEventListener('pointerleave', u); b.addEventListener('pointercancel', u); };
  btn('bFire', () => fire()); btn('bFire2', () => fire()); btn('bPunch', () => punch()); btn('bNade', () => throwNade()); btn('bJump', () => jump()); btn('bAct', () => action());
  btn('bAim', () => { P.aiming = !P.aiming; if (P.aiming) P.yaw = camYaw; });
  btn('bWeap', () => { for (let k = 1; k <= WEAPONS.length; k++) { const i = (P.wi + k) % WEAPONS.length; if (ownsCls(WEAPONS[i].id)) { P.wi = i; break; } } P.reload = 0; const g = selGun(weapon().id); if (g) NG.preload(g.id); });
  const dbtn = (id, down) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); hold[id] = true; b.classList.add('on'); down && down(); }); const u = () => { hold[id] = false; b.classList.remove('on'); }; ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, u)); };
  ['bL', 'bR', 'bGas', 'bBrk', 'bHand', 'bUp', 'bDown', 'bVFire', 'bFlyUp', 'bFlyDn'].forEach((id) => dbtn(id)); dbtn('bHorn', () => { SND.horn(); people.forEach((p) => { const q = personPos(p); if (Math.hypot(q[0] - P.x, q[1] - P.z) < 14) p.panic = 1.5; }); });
  dbtn('bExit', () => action()); dbtn('bCam', () => { camMode = (camMode + 1) % 3; });
  const keys = {}; addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; SND.init(); if (e.key === 'f' || e.key === 'Enter') action(); if (e.key === 'h') SND.horn(); }); addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  $('back').addEventListener('click', leave);
  document.querySelector('.tr .wcard') && document.querySelector('.tr .wcard').addEventListener('pointerdown', (e) => { e.stopPropagation(); const wp = weapon(); if (P.reload <= 0 && P.ammo[P.wi] < wp.clip) P.reload = wp.reload; });
  function leave() { try { if (window.Android && Android.setLandscape) Android.setLandscape(false); } catch (e) {} location.href = 'index.html'; }
  // Android back: close whatever panel is open first; only with nothing open does it leave the game
  window.kmBack = function () {
    if (phoneOpen) { openPhone(false); return true; } if (bmOpen) { openBig(false); return true; } if (gunsOpen) { openGuns(false); return true; } if (wardOpen) { openWard(false); return true; }
    if (!$('setP').hidden) { $('setP').hidden = true; return true; } if (P.aiming) { P.aiming = false; return true; } leave(); return true; };
  try { if (window.Android && Android.setLandscape) Android.setLandscape(true); if (window.Android && Android.keepAwake) Android.keepAwake(true); } catch (e) {}
  const weapon = () => WEAPONS[P.wi];
  const scoped = () => P.aiming && weapon().scope && !P.veh;
  const footCam = () => !P.veh && P.mode === 'foot' && !(P.danceT > 0) && P.hp > 0;
  // what sits under the crosshair: a person, cop or animal within ang radians of the camera ray
  function centerTarget(ang) { const e = cam.eye, d = K.norm([cam.at[0] - e[0], cam.at[1] - e[1], cam.at[2] - e[2]]), ca = Math.cos(ang); let best = null, bc = ca;
    const test = (x, y, z, rng) => { const vx = x - e[0], vy = y - e[1], vz = z - e[2], l = Math.hypot(vx, vy, vz); if (l < 1.5 || l > rng) return; const c = (vx * d[0] + vy * d[1] + vz * d[2]) / l; if (c > bc) { bc = c; best = [x, y, z]; } };
    cops.forEach((c) => { if (!c.dead) test(c.x, W.groundY(c.x, c.z) + 1.25, c.z, 80); }); people.forEach((p) => { if (p.dead > 0) return; const q = personPos(p); test(q[0], W.groundY(q[0], q[1]) + 1.2, q[1], 70); }); animals.forEach((a) => { if (!(a.dead > 0)) test(a.x, W.groundY(a.x, a.z) + a.A.h, a.z, 60); }); return best; }

  function nearVehicle() { if (P.inside || P.roof) return null; let best = null, bd = 1e9; vehicles.forEach((v) => { if (v.ai || v.dead) return; const d = segD(v, P.x, P.z), lim = v.reach ? v.reach : v.type === 'boat' ? 6.5 : v.type === 'bike' ? 3.2 : v.kit ? v.kit.hw + 2.8 : 4.8; if (d < lim && d < bd) { bd = d; best = v; } }); return best; }
  function action() {
    let sp0 = !P.veh && spot(); if (sp0 === 'ENTER' && nearVehicle()) sp0 = null; if (sp0) { if (sp0 === 'ENTER') enterBldg(nearDoor()); else if (sp0 === 'RACE') startRace(); else if (W.VSPOT[P.inside && P.inside.type] && sp0 === W.VSPOT[P.inside.type][2]) venueAct(sp0); else if (sp0 === 'ROOF') toRoof(); else if (sp0 === 'ROOM' || sp0 === 'LOBBY') { P.suite = sp0 === 'ROOM'; const r = roomOf(P.inside); P.x = r.ox; P.z = r.oz + W.ROOM.d / 2 - 1.6; Q.x = P.x + 1.2; Q.z = P.z; toast(P.suite ? 'SUITE 21 - your room' : 'HOTEL LOBBY'); } else exitBldg(); return; }
    if (P.veh && P.veh.air && P.veh.y - airFloor(P.veh) > 1.2) { bailOut(P.veh); return; }
    if (P.veh) { const v = P.veh, f = fwd(v.yaw), side = [-f[1], f[0]], so = v.reach ? v.reach - 1.5 : 2.2; let ox = v.x + side[0] * so, oz = v.z + side[1] * so; if (W.blocked(ox, oz, 0.4)) { ox = v.x - side[0] * 2.2; oz = v.z - side[1] * 2.2; } P.x = ox; P.z = oz; P.veh = null; v.speed = 0; SND.door && SND.door(false, true); if (Q.pass === v) { Q.pass = null; Q.x = v.x * 2 - ox; Q.z = v.z * 2 - oz; if (W.blocked(Q.x, Q.z, 0.4) || !W.isLand(Q.x, Q.z)) { Q.x = ox + 0.8; Q.z = oz + 0.8; } } P.mode = W.isLand(P.x, P.z) ? 'foot' : 'swim';
      P.y = P.roof ? roofY(P.roof, P.x, P.z) : W.groundY(P.x, P.z); P.vy = 0; P.inside = null; P.chute = 0; return; }
    const v = nearVehicle(); if (!v) { const a = nearAICar(); if (a) jack(a); return; } P.veh = v; P.mode = v.type; v.speed = 0; v.lean = 0; P.aiming = false; myVeh = v; if (v.air) toast(v.air === 'jet' ? 'GAS = throttle · UP / DOWN = climb' : 'UP / DOWN = height · GAS = forward'); if (v.type === 'car' && SND.door) SND.door(true, true);
    if (mission.kind === 'getin' && v === pinkCar) done(100);
  }
  function jump() { const gy = P.inside ? 0 : P.roof ? roofY(P.roof, P.x, P.z) : W.groundY(P.x, P.z); if (!P.veh && P.mode === 'foot' && P.y <= gy + 0.05) P.vy = GOD() ? 13 : 5.2; }
  let fireCd = 0, dotHint = 0;
  function fire() {
    if (P.veh) { vehFire(); return; } if (P.mode === 'swim' || P.reload > 0 || fireCd > 0) return;
    const wp = weapon(); if (P.ammo[P.wi] <= 0) { P.reload = wp.reload; return; }
    if (!GOD()) P.ammo[P.wi]--; if (P.ammo[P.wi] === 0) P.reload = wp.reload; fireCd = wp.rate; flashT = 0.06; SND.shot(wp.id, 0);
    for (let k = 0; k < (wp.pellets || 1); k++) shoot(wp, wp.pellets ? 0.075 : 0); vib(wp.id === 'shotgun' ? 35 : 15);
  }
  function shoot(wp, xs) {
    let o, d;
    if (P.aiming) { o = cam.eye.slice(); d = K.norm([cam.at[0] - cam.eye[0], cam.at[1] - cam.eye[1], cam.at[2] - cam.eye[2]]); P.yaw = camYaw; const sp = scoped() ? 0.002 : spread + (P.moveSp > 0 ? 0.02 : 0.004); d = K.norm([d[0] + (Math.random() - 0.5) * sp, d[1] + (Math.random() - 0.5) * sp, d[2] + (Math.random() - 0.5) * sp]); }
    else { // ready fire: the bullet follows the screen-centre dot; a target right under the dot pulls it in
      const e = cam.eye; d = K.norm([cam.at[0] - e[0], cam.at[1] - e[1], cam.at[2] - e[2]]); const tp = Math.max(0, (P.x - e[0]) * d[0] + (P.y + 1.4 - e[1]) * d[1] + (P.z - e[2]) * d[2]); o = [e[0] + d[0] * tp, e[1] + d[1] * tp, e[2] + d[2] * tp];
      const tg = centerTarget(CFG.assist ? 0.075 : 0.03); if (tg) d = K.norm([tg[0] - o[0], tg[1] - o[1], tg[2] - o[2]]);
      const sp = spread * 0.6 + (P.moveSp > 5 ? 0.025 : P.moveSp > 0 ? 0.012 : 0.004); d = K.norm([d[0] + (Math.random() - 0.5) * sp, d[1] + (Math.random() - 0.5) * sp, d[2] + (Math.random() - 0.5) * sp]); P.yaw = camYaw;
    }
    if (xs) d = K.norm([d[0] + (Math.random() - 0.5) * xs, d[1] + (Math.random() - 0.5) * xs * 0.7, d[2] + (Math.random() - 0.5) * xs]);
    let len = wp.range; const dh = Math.hypot(d[0], d[2]) || 1e-6;
    len = Math.min(len, W.rayWall(o[0], o[2], d[0] / dh, d[2] / dh, wp.range * dh, P.roof ? P.roof.col : null) / dh);
    if (d[1] < -0.01) len = Math.min(len, o[1] / -d[1]);
    let victim = null, hitTarget = null, hitVeh = null, hitCop = null, head = false;
    const along = (x, y, z) => (x - o[0]) * d[0] + (y - o[1]) * d[1] + (z - o[2]) * d[2];
    vehicles.forEach((v) => { if (v === P.veh || v.dead) return; const r = v.type === 'bike' ? 0.8 : v.type === 'boat' ? 1.7 : 1.35, t = along(v.x, 0.8, v.z); if (t < 0 || t > len) return; if (Math.hypot(o[0] + d[0] * t - v.x, o[1] + d[1] * t - 0.8, o[2] + d[2] * t - v.z) < r) { hitVeh = v; len = t; } });
    cops.forEach((c) => { if (c.dead) return; const gy = W.groundY(c.x, c.z), t = along(c.x, gy + 1, c.z); if (t < 0 || t > len) return; const py = o[1] + d[1] * t - gy; if (Math.hypot(o[0] + d[0] * t - c.x, o[2] + d[2] * t - c.z) < 0.42 && py > 0 && py < 1.9) { hitCop = c; len = t; head = py > 1.52; hitVeh = null; } });
    people.forEach((p) => { if (p.dead > 0) return; const q = personPos(p), pg = W.groundY(q[0], q[1]), t = along(q[0], pg + 1.0, q[1]); if (t < 0 || t > len) return; const px = o[0] + d[0] * t, py = o[1] + d[1] * t, pz = o[2] + d[2] * t; if (Math.hypot(px - q[0], pz - q[1]) < 0.42 && py > pg && py < pg + 1.85) { victim = p; len = t; head = py - pg > 1.52; hitVeh = null; hitCop = null; } });
    let hitAnim = null; animals.forEach((a) => { if (a.dead > 0) return; const gy = W.groundY(a.x, a.z), t = along(a.x, gy + a.A.h, a.z); if (t < 0 || t > len) return; if (Math.hypot(o[0] + d[0] * t - a.x, o[1] + d[1] * t - gy - a.A.h, o[2] + d[2] * t - a.z) < a.A.r) { hitAnim = a; len = t; victim = null; hitCop = null; hitVeh = null; } });
    if (hitAnim) hurtAnimal(hitAnim, gDmg(wp), Math.atan2(d[0], d[2]), o[0] + d[0] * len, o[1] + d[1] * len, o[2] + d[2] * len);
    if (mission.kind === 'shoot') targets.forEach((tg) => { if (tg.hit) return; const t = along(tg.x, tg.y, tg.z); if (t < 0 || t > len) return; if (Math.hypot(o[0] + d[0] * t - tg.x, o[1] + d[1] * t - tg.y, o[2] + d[2] * t - tg.z) < 1.0) { hitTarget = tg; len = t; } });
    if (victim) { const bx = o[0] + d[0] * len, by = o[1] + d[1] * len, bz = o[2] + d[2] * len;
      for (let k = 0; k < 16; k++) blood.push({ x: bx, y: by, z: bz, vx: d[0] * 2.2 + (Math.random() - 0.5) * 2.4, vy: 0.8 + Math.random() * 2, vz: d[2] * 2.2 + (Math.random() - 0.5) * 2.4, t: 6 + Math.random() * 3, s: 0.6 + Math.random() * 0.9 });
      SND.flesh(victim.look.female, len); victim.hitDir = Math.atan2(d[0], d[2]); victim.hp -= gDmg(wp) * (head ? 5 : 1); victim.barT = 3; hitT = 0.25;
      if (victim.hp <= 0) { knockDown(victim); if (head) toast('HEADSHOT'); } else { victim.stag = 0.3; const q = personPos(victim); crime(1, q[0], q[1]); angry(victim); } }
    if (hitCop) { const c = hitCop, bx = o[0] + d[0] * len, by = o[1] + d[1] * len, bz = o[2] + d[2] * len; for (let k = 0; k < 14; k++) blood.push({ x: bx, y: by, z: bz, vx: d[0] * 2.2 + (Math.random() - 0.5) * 2.4, vy: 0.8 + Math.random() * 2, vz: d[2] * 2.2 + (Math.random() - 0.5) * 2.4, t: 6, s: 0.6 + Math.random() * 0.9 });
      c.hp -= gDmg(wp) * (head ? 5 : 1); c.barT = 4; hitT = 0.25; if (c.hp <= 0) { killCop(c, Math.atan2(d[0], d[2])); if (head) toast('HEADSHOT'); } else addWanted(P.wanted < 2 ? 1 : 0); }
    let hitAir = null; air.forEach((a) => { if (a.down) return; const t = along(a.x, a.y + 2, a.z); if (t < 0 || t > len) return; if (Math.hypot(o[0] + d[0] * t - a.x, o[1] + d[1] * t - a.y - 2, o[2] + d[2] * t - a.z) < 3.4) { hitAir = a; len = t; hitVeh = null; hitCop = null; victim = null; } });
    if (hitAir) { hitAir.hp -= gDmg(wp) * 0.6; spawnFx('spark', o[0] + d[0] * len, o[1] + d[1] * len, o[2] + d[2] * len, 6, 5, 0.35, 0.8); hitT = 0.15; if (hitAir.hp <= 0) { hitAir.down = true; hitAir.vy = 0; toast('HELICOPTER DOWN!'); addWanted(1); } }
    if (hitVeh) { damageVeh(hitVeh, gDmg(wp) * 0.55, true); spawnFx('spark', o[0] + d[0] * len, o[1] + d[1] * len, o[2] + d[2] * len, 6, 5, 0.35, 0.8); hitT = 0.15; }
    if (hitTarget) { hitTarget.hit = true; hitT = 0.25; if (targets.every((t) => t.hit)) done(mission.reward); else $('mText').textContent = mission.text + ' (' + targets.filter((t) => t.hit).length + '/8)'; }
    let heard = false; people.forEach((p) => { if (p.dead > 0) return; const q = personPos(p); if (Math.hypot(q[0] - P.x, q[1] - P.z) < 30) { p.panic = 6; p.dir = Math.random() < 0.5 ? 1 : -1; heard = true; } }); if (heard && !victim && !hitCop) crime(1, P.x, P.z);
    const rk = 1 / (wp.pellets || 1); recoil += (wp.id === 'sniper' ? 0.05 : wp.id === 'shotgun' ? 0.06 : wp.id === 'rifle' ? 0.011 : wp.id === 'smg' ? 0.008 : 0.02) * rk; spread = Math.min(0.06, spread + (wp.id === 'rifle' || wp.id === 'smg' ? 0.008 : 0.015) * rk);
    const f = fwd(P.yaw), mx = P.x + f[0] * 0.75 - Math.cos(P.yaw) * 0.3, mz = P.z + f[1] * 0.75 + Math.sin(P.yaw) * 0.3, my = P.y + 1.45;
    const hx = o[0] + d[0] * len, hy = o[1] + d[1] * len, hz = o[2] + d[2] * len, tl = Math.hypot(hx - mx, hy - my, hz - mz) || 1;
    tracers.push({ x: mx, y: my, z: mz, yaw: Math.atan2(hx - mx, hz - mz), pitch: Math.asin(clamp((hy - my) / tl, -1, 1)), len: tl, t: 0.07 });
  }
  // hit someone and they may come back at you instead of only running - about one in three fights
  function angry(p) {
    if (p.dead > 0) return;
    if (p.fight > 0) { p.fight = 14; return; }
    if (Math.random() > (p.brave == null ? (p.brave = Math.random()) : p.brave) * 0.75) { p.panic = 8; return; }
    const q = personPos(p); p.fx = q[0]; p.fz = q[1]; p.fyaw = q[2]; p.fight = 14; p.swing = 0; p.panic = 0;
  }
  function fightStep(p, dt) {
    p.fight -= dt;
    const dx = P.x - p.fx, dz = P.z - p.fz, d = Math.hypot(dx, dz) || 1;
    p.fyaw = angLerp(p.fyaw || 0, Math.atan2(dx, dz), Math.min(1, dt * 7));
    if (p.fight <= 0 || d > 26 || P.veh || P.inside) { p.fight = 0; p.panic = 4; return; }
    if (d > 1.5) { const sp = 4.6, nx = p.fx + dx / d * sp * dt, nz = p.fz + dz / d * sp * dt;
      if (!W.blocked(nx, p.fz, 0.4)) p.fx = nx; if (!W.blocked(p.fx, nz, 0.4)) p.fz = nz; p.walk += dt * 9; }
    else { p.walk += dt * 4; p.swing = (p.swing || 0) - dt;
      if (p.swing <= 0) { p.swing = 0.85;
        if (!GOD() && P.mode === 'foot') { P.hp -= 6; P.hurtT = 0.3; vib(30); SND.punch && SND.punch(); shake = Math.max(shake, 0.18);
          const a = Math.atan2(dx, dz); P.x -= Math.sin(a) * 0.35; P.z -= Math.cos(a) * 0.35; if (P.hp <= 0) died(); } } }
  }
  function knockDown(p) { const q = personPos(p); if (Math.random() < 0.7) cash.push({ x: q[0] + 0.6, z: q[1] + 0.3, amt: 10 + Math.floor(Math.random() * 40), t: 40 }); p.dead = 25; p.fallT = 0; p.hp = 0; crime(1, q[0], q[1]); vib(30); SND.hit(); }
  function addWanted(n) { P.wanted = Math.min(6, P.wanted + n); if (n > 0 && Math.random() < 0.5) post(['@vcpd_watch', '@citycam', '@nosy_neighbor'][Math.floor(Math.random() * 3)], ['Police chasing someone near ' + (P.x > 100 ? 'Seaside Boulevard' : 'downtown') + '! 🚨', 'Shots fired?! Everybody stay inside 😱', 'Cops everywhere right now 👀'][Math.floor(Math.random() * 3)]); seen = true; unseenT = 0; lastSeen = [P.x, P.z]; const want = [0, 1, 2, 3, 4, 4, 5][P.wanted]; for (let k = chasers.length; k < want; k++) spawnPolice(); }
  const chasers = [];
  function spawnPolice() { for (let k = 0; k < 12; k++) { const a = Math.random() * 6.28, x = P.x + Math.cos(a) * 70, z = P.z + Math.sin(a) * 70; if (W.isLand(x, z) && !W.blocked(x, z, 2)) { chasers.push(addVeh('car', POL ? POL[Math.floor(Math.random() * POL.length)] : meshes.police, x, z, 0, { chase: true })); return; } } }
  // ---------- heavy response: 3 stars police helicopter, 4 SWAT armoured van, 5 army tank, 6 army helicopter + troop truck ----------
  const PRP = window.NCProps, PMT = PRP ? PRP.meta : {}, pmesh = (n) => PRP && PRP.has(n) ? PRP.mesh(R, n) : null, HK = {}, air = [], shells = [];
  ['heli_police', 'heli_army', 'tank', 'apc_swat', 'apc_army'].forEach((k) => { const mt = PMT[k]; if (!mt) return; HK[k] = { body: pmesh(k + '_body'), parts: {}, meta: mt }; Object.keys(mt.parts).forEach((p) => { HK[k].parts[p] = pmesh(k + '_' + p); }); });
  ['truck_army', 'car_army', 'apc_tex', 'heli_attack', 'heli_ambulance', 'heli_transport2', 'jet'].forEach((k) => { if (PRP && PRP.has(k)) HK[k] = { body: pmesh(k), parts: {}, meta: { size: PRP.size(k), parts: {} } }; });
  // ---------- drivable armour and flyable helicopters / jets parked round the map ----------
  { const pl = W.planeMesh(R); HK.airliner = { body: pl.body, gear: pl.gear, parts: {}, meta: { size: [34, 11, 36], parts: {} } }; }
  const AIRK = { airliner: 'jet', heli_police: 'heli', heli_army: 'heli', heli_attack: 'heli', heli_ambulance: 'heli', heli_transport2: 'heli', jet: 'jet' }, ARMED = { tank: 'shell', heli_army: 'missile', heli_attack: 'missile', jet: 'missile', apc_army: 'gun', apc_swat: 'gun', apc_tex: 'gun' };
  { // the start car park continues south with armour, helicopters, a fighter jet and the airliner
    W.PARK_HEAVY = W.PARK_HEAVY || []; let z = 38; const lot = new K.Mesh(); ['tank', 'apc_army', 'apc_swat', 'truck_army', 'car_army', 'heli_police', 'heli_attack', 'heli_army', 'heli_ambulance', 'jet'].forEach((k) => { const h = HK[k]; if (!h) return; const sz = h.meta.size || [4, 3, 6], w = sz[0] + (AIRK[k] ? 3 : 2);
      W.PARK_HEAVY.push([k, 126, z + w / 2, -Math.PI / 2, 0.03]); lot.box(126, 0.02, z, 14, 0.02, 0.14, '#FFFFFF', 0.08); z += w; });
    lot.box(126, 0.02, z, 14, 0.02, 0.14, '#FFFFFF', 0.08); lot.plane(118, 30, 134, z + 1, 0.012, '#3A3A44', K.MAT.ROAD); R.add(lot); W.PARK_HEAVY.push(['airliner', -990, 668, Math.PI / 2, 0]); }
  (W.PARK_HEAVY || []).forEach((q) => { const k = q[0], h = HK[k]; if (!h) return; const sz = h.meta.size || [3, 3, 6], air = AIRK[k];
    const v = addVeh(air ? 'air' : 'car', h.body, q[1], q[2], q[3], { heavy: k, air, hp: 5000, hpMax: 5000, home: [q[1], q[2], q[3], q[4]], y: q[4], pad: [q[1], q[2], q[4]], reach: Math.max(sz[0], sz[2]) / 2 + 2.5, rot: 0, eng: 0, tur: 0 }); if (air) v.vy = q[4]; });
  const airFloor = (v) => { const g = W.isLand(v.x, v.z) ? W.terrainY(v.x, v.z) : Math.max(W.terrainY(v.x, v.z), W.WATER_SEA); return v.pad && Math.hypot(v.x - v.pad[0], v.z - v.pad[1]) < 7 ? Math.max(g, v.pad[2]) : g; };
  function flyStep(v, dt, gas, brk, st) {
    const up = hold.bUp || keys.e || keys.pageup, dn = hold.bDown || keys.q || keys.pagedown, fl = airFloor(v), alt = v.y - fl; v.eng = Math.min(1, v.eng + dt * 0.6); v.rot += dt * v.eng * 32;
    if (v.air === 'heli') { const max = 42; if (gas) v.speed = Math.min(max, v.speed + 13 * dt); else if (brk) v.speed = Math.max(-8, v.speed - 16 * dt); else v.speed *= 1 - dt * 0.45;
      if (alt < 0.4) v.speed = clamp(v.speed, -2, 3); const lift = v.eng > 0.6 ? (up ? 1 : 0) - (dn ? 1 : 0) : 0; v.climb = lerp(v.climb || 0, lift * 10, dt * 2.2);
      v.yaw -= st * dt * 1.35; v.pitch = lerp(v.pitch || 0, -v.speed / max * 0.24, dt * 2); v.bank = lerp(v.bank || 0, st * 0.32 * clamp(Math.abs(v.speed) / 12, 0.25, 1), dt * 3); }
    else { const max = 95; if (gas) v.speed = Math.min(max, v.speed + 16 * dt); else if (brk) v.speed = Math.max(0, v.speed - 22 * dt); else v.speed = Math.max(alt > 1 ? 32 : 0, v.speed - 2 * dt);
      const fly = v.speed > 38; v.climb = lerp(v.climb || 0, fly ? ((up ? 1 : 0) - (dn ? 1 : 0)) * v.speed * 0.32 : alt > 0.5 ? -8 : 0, dt * 1.6); v.yaw -= st * dt * (alt > 1 ? 0.75 : 0.5);
      v.pitch = lerp(v.pitch || 0, Math.atan2(v.climb, Math.max(10, v.speed)), dt * 3); v.bank = lerp(v.bank || 0, alt > 1 ? st * 0.7 : 0, dt * 2.5); }
    const f = fwd(v.yaw), nx = v.x + f[0] * v.speed * dt, nz = v.z + f[1] * v.speed * dt;
    if (alt < 7 && W.blocked(nx, nz, v.air === 'jet' ? 3 : 2.2)) { if (Math.abs(v.speed) > 14) { damageVeh(v, Math.abs(v.speed) * 0.8); shake = 0.5; SND.crash && SND.crash(); } v.speed *= -0.25; }
    else { v.x = clamp(nx, -2000, 900); v.z = clamp(nz, -1000, 1000); }
    v.y = Math.max(airFloor(v), Math.min(420, v.y + v.climb * dt)); if (v.y <= airFloor(v) + 0.01) { if (v.climb < -9) damageVeh(v, -v.climb * 2); v.climb = Math.max(0, v.climb); v.bank *= 1 - Math.min(1, dt * 5); }
    v.vy = v.y; P.x = v.x; P.z = v.z;
  }
  let vFireCd = 0;
  function vehFire() { const v = P.veh, kind = v && ARMED[v.heavy]; if (!kind || vFireCd > 0) return; const f = fwd(v.air ? v.yaw : v.yaw + (v.tur || 0)), cp = Math.cos(camPitch);
    if (kind === 'shell') { vFireCd = 1.6; const y0 = (v.vy || 0) + 2.9, a = v.yaw + (v.tur || 0), d = fwd(a); fireShell(v.x + d[0] * 5.4, y0, v.z + d[1] * 5.4, v.x + d[0] * 90 * cp, y0 - Math.sin(camPitch) * 90 + 1, v.z + d[1] * 90 * cp, 'shell', true); recoil = 0.05; shake = 0.25; return; }
    if (kind === 'gun') { vFireCd = 0.12; const a = v.yaw + (v.tur || 0), d = fwd(a), y0 = (v.vy || 0) + 2.4; tracers.push({ x: v.x + d[0] * 3, y: y0, z: v.z + d[1] * 3, yaw: a, pitch: -camPitch * 0.5, len: 60, t: 0.05 }); SND.shot('rifle', 0);
      const t = centerTarget(0.08); if (t) { const c = cops.find((q) => !q.dead && Math.hypot(q.x - t[0], q.z - t[2]) < 0.8); if (c && Math.random() < 0.5) { c.hp -= 30; if (c.hp <= 0) killCop(c, a); } const pp = people.find((q) => { const r = personPos(q); return q.dead <= 0 && Math.hypot(r[0] - t[0], r[1] - t[2]) < 0.8; }); if (pp && Math.random() < 0.5) { pp.hp = 0; knockDown(pp); crime(2, t[0], t[2]); } } return; }
    vFireCd = v.heavy === 'jet' ? 0.45 : 0.7; v.side = -(v.side || 1); const s0 = [-f[1], f[0]], sp = v.side * (v.heavy === 'jet' ? 2.4 : 1.8), x0 = v.x + f[0] * 3 + s0[0] * sp, z0 = v.z + f[1] * 3 + s0[1] * sp, y0 = v.y + 0.6, pt = (v.air ? v.pitch || 0 : 0) - Math.max(0, camPitch) * 0.8;
    fireShell(x0, y0, z0, x0 + f[0] * 120 * Math.cos(pt), y0 + Math.sin(pt) * 120, z0 + f[1] * 120 * Math.cos(pt), 'missile', true); }
  const shellMesh = (() => { const m = new K.Mesh(); m.box(0, -0.1, -0.5, 0.2, 0.2, 1, '#3A3E44', K.MAT.METAL); m.ball(0, 0, -1.05, 0.17, '#FFB040', 1.0); return R.add(m, null, true); })();
  function drawHeavy(L, v, vy, pit) { const k = HK[v.heavy], B = mul(T(v.x, vy + (k.gear ? 4.2 : 0), v.z), mul(Ry(v.yaw), mul(Rx(-pit), K.mat.Rz(v.bank || 0)))); L.push({ m: k.body, M: B }); if (k.gear && v.y - airFloor(v) < 10) L.push({ m: k.gear, M: B }); if (P.veh === v && !v.air) v.tur = angLerp(v.tur || 0, camYaw - v.yaw, 0.12);
    Object.keys(k.parts).forEach((p) => { const pv = k.meta.parts[p]; let M = mul(B, T(pv[0], pv[1], pv[2])); if (p === 'turret') M = mul(M, v.heavy === 'tank' ? mul(T(0, 0, -2), mul(Ry(v.tur || 0), T(0, 0, 2))) : Ry(v.tur || 0)); else if (p === 'rotor') M = mul(M, Ry(v.rot || 0)); else if (p === 'tail') M = mul(M, Rx((v.rot || 0) * 1.6)); L.push({ m: k.parts[p], M }); }); }
  function drawAir(L) { air.forEach((a) => { const k = HK[a.kind]; if (!k) return; const B = mul(T(a.x, a.y, a.z), mul(Ry(a.yaw), mul(Rx(a.pitch || 0), K.mat.Rz(a.bank || 0)))); L.push({ m: k.body, M: B });
      const r = k.meta.parts.rotor, t = k.meta.parts.tail; if (r) L.push({ m: k.parts.rotor, M: mul(B, mul(T(r[0], r[1], r[2]), Ry(a.rot))) }); if (t) L.push({ m: k.parts.tail, M: mul(B, mul(T(t[0], t[1], t[2]), Rx(a.rot * 1.6))) }); });
    shells.forEach((sh) => L.push({ m: shellMesh, M: mul(T(sh.x, sh.y, sh.z), mul(Ry(Math.atan2(sh.vx, sh.vz)), Rx(-Math.atan2(sh.vy, Math.hypot(sh.vx, sh.vz))))), noShadow: true })); }
  function fireShell(x, y, z, tx, ty, tz, kind, byP) { const d = Math.hypot(tx - x, ty - y, tz - z) || 1, sp = kind === 'missile' ? (byP ? 75 : 48) : 70; shells.push({ x, y, z, vx: (tx - x) / d * sp, vy: (ty - y) / d * sp, vz: (tz - z) / d * sp, t: d / sp + 0.4, kind, byP });
    SND.shot('sniper', Math.hypot(x - cam.eye[0], z - cam.eye[2])); spawnFx('smoke', x, y, z, 6, 2, 1.2, 0.8); }
  function blast(x, y, z, r, byPlayer) { spawnFx('fire', x, y + 0.5, z, 18, 7, 1.1, 1.5); spawnFx('smoke', x, y + 1, z, 8, 4, 2.6, 1.8); spawnFx('debris', x, y + 0.5, z, 8, 12, 1.6, 1.2); spawnFx('spark', x, y + 0.5, z, 10, 14, 0.6, 1.2);
    SND.explode && SND.explode(Math.hypot(x - P.x, z - P.z)); const dp = Math.hypot(P.x - x, P.z - z); if (dp < 30) { shake = Math.max(shake, 0.6 * (1 - dp / 30)); vib(90); }
    if (P.veh && byPlayer) { /* own shells don't hurt you */ } else if (P.veh && Math.hypot(P.veh.x - x, P.veh.z - z) < r + 1.5) damageVeh(P.veh, 45 * (1 - Math.hypot(P.veh.x - x, P.veh.z - z) / (r + 1.5)) + 10); else if (!P.veh && dp < r) { P.hp -= (r - dp) * 9; P.hurtT = 0.6; }
    people.forEach((p) => { if (p.dead > 0) return; const q = personPos(p); if (Math.hypot(q[0] - x, q[1] - z) < r) { p.hitDir = Math.atan2(q[0] - x, q[1] - z); p.hp = 0; knockDown(p); } });
    vehicles.forEach((o) => { if (o !== P.veh && !o.dead && Math.hypot(o.x - x, o.z - z) < r + (o.heavy ? 1.5 : 0)) damageVeh(o, o.heavy ? (byPlayer ? 220 : 0) : 60, byPlayer); });
    cops.forEach((c) => { if (!c.dead && Math.hypot(c.x - x, c.z - z) < r) { if (!byPlayer) c.byPlayer = false; killCop(c, Math.atan2(c.x - x, c.z - z)); } });
    if (byPlayer) { air.forEach((a) => { if (!a.down && Math.hypot(a.x - x, a.y - y, a.z - z) < r + 3) { a.hp -= 200; if (a.hp <= 0) { a.down = true; a.vy = 0; toast('HELICOPTER DOWN!'); } } }); crime(3, x, z); } }
  // ---------- grenades (weapons sampler model) and the combat knife ----------
  const nadeMesh = pmesh('grenade'), knifeMesh = pmesh('knife'), nades = [];
  function throwNade() { if (!GS.nades || P.veh || P.mode !== 'foot' || P.inside || punchT > 0) return; GS.nades--; persist(); P.yaw = camYaw; P.aiming = false; punchT = 0.42; punchHit = true; SND.whoosh();
    const f = fwd(camYaw), up = clamp(-camPitch * 0.9 + 0.45, 0.15, 1.1), sp = 15; nades.push({ x: P.x + f[0] * 0.6, y: P.y + 1.7, z: P.z + f[1] * 0.6, vx: f[0] * sp * Math.cos(up), vy: sp * Math.sin(up), vz: f[1] * sp * Math.cos(up), t: 2.3, spin: 0 }); }
  function nadeStep(dt) { for (let i = nades.length - 1; i >= 0; i--) { const n = nades[i]; n.t -= dt; n.vy -= 18 * dt; const nx = n.x + n.vx * dt, nz = n.z + n.vz * dt; if (W.blocked(nx, nz, 0.1)) { n.vx *= -0.4; n.vz *= -0.4; } else { n.x = nx; n.z = nz; } n.y += n.vy * dt; n.spin += dt * 9;
      const g = W.groundY(n.x, n.z); if (n.y < g + 0.06) { n.y = g + 0.06; if (n.vy < -2) SND.hit && SND.hit(); n.vy = Math.abs(n.vy) * 0.32; n.vx *= 0.6; n.vz *= 0.6; }
      if (n.t <= 0) { blast(n.x, n.y, n.z, 7, true); nades.splice(i, 1); } } }
  function caughtX() { nades.length = 0; }
  let heavyCd = 0;
  function spawnFar(dist) { for (let k = 0; k < 14; k++) { const a = Math.random() * 6.28, x = P.x + Math.cos(a) * dist, z = P.z + Math.sin(a) * dist; if (W.isLand(x, z) && !W.blocked(x, z, 3)) return [x, z, a]; } return null; }
  function heavyStep(dt) {
    heavyCd -= dt; const w = P.wanted;
    // helicopters
    const needAir = { heli_police: w >= 3 ? 1 : 0, heli_army: w >= 6 ? 1 : 0 };
    Object.keys(needAir).forEach((k) => { const have = air.filter((a) => a.kind === k && !a.down); if (have.length > needAir[k]) have.forEach((a) => { a.leave = true; });
      else if (have.length < needAir[k] && heavyCd <= 0 && HK[k]) { const q = spawnFar(150) || [P.x + 150, P.z, 0]; air.push({ kind: k, x: q[0], z: q[1], y: W.terrainY(q[0], q[1]) + 45, vx: 0, vz: 0, yaw: 0, rot: 0, orb: Math.random() * 6.28, fireCd: 4, hp: k === 'heli_army' ? 420 : 280, shots: 0 }); heavyCd = 2.5; toast(k === 'heli_army' ? 'ARMY HELICOPTER!' : 'POLICE HELICOPTER!'); } });
    // ground units the stars call for
    const need = { apc_swat: w >= 4 ? 1 : 0, tank: w >= 5 ? 1 : 0, truck_army: w >= 6 ? 1 : 0 };
    Object.keys(need).forEach((k) => { const have = chasers.filter((c) => c.heavy === k); if (have.length > need[k]) have.forEach((c) => { if (P.veh === c) return; const i = vehicles.indexOf(c); if (i >= 0) vehicles.splice(i, 1); chasers.splice(chasers.indexOf(c), 1); });
      else if (have.length < need[k] && heavyCd <= 0 && HK[k]) { const q = spawnFar(95); if (q) { const hp = k === 'tank' ? 900 : k === 'apc_swat' ? 420 : 260; chasers.push(addVeh('car', HK[k].body, q[0], q[1], q[2] + Math.PI, { chase: true, heavy: k, hp, tur: 0 })); heavyCd = 2.5; toast(k === 'tank' ? 'ARMY TANK INCOMING!' : k === 'apc_swat' ? 'SWAT TEAM DEPLOYED' : 'ARMY TROOPS INCOMING!'); } } });
    for (let i = air.length - 1; i >= 0; i--) { const a = air[i]; a.rot += dt * 26;
      if (a.down) { a.vy = (a.vy || 0) - dt * 14; a.y += a.vy * dt; a.yaw += dt * 3.5; a.x += a.vx * dt; a.z += a.vz * dt; if (Math.random() < dt * 30) spawnFx('smoke', a.x, a.y + 1.5, a.z, 1, 2, 2, 1.2); if (a.y <= W.terrainY(a.x, a.z)) { blast(a.x, W.terrainY(a.x, a.z), a.z, 9); air.splice(i, 1); } continue; }
      const dx = P.x - a.x, dz = P.z - a.z, d = Math.hypot(dx, dz) || 1;
      if (a.leave || w === 0) { a.vx = lerp(a.vx, -dx / d * 32, dt); a.vz = lerp(a.vz, -dz / d * 32, dt); a.x += a.vx * dt; a.z += a.vz * dt; a.y += dt * 4; a.yaw = angLerp(a.yaw, Math.atan2(a.vx, a.vz), dt * 2); if (d > 260) air.splice(i, 1); continue; }
      a.orb += dt * (a.kind === 'heli_army' ? 0.3 : 0.4); const rad = a.kind === 'heli_army' ? 34 : 24, tx = P.x + Math.cos(a.orb) * rad, tz = P.z + Math.sin(a.orb) * rad, ex = tx - a.x, ez = tz - a.z, el = Math.hypot(ex, ez) || 1, sp = Math.min(34, el * 0.9);
      a.vx = lerp(a.vx, ex / el * sp, dt * 1.3); a.vz = lerp(a.vz, ez / el * sp, dt * 1.3); a.x += a.vx * dt; a.z += a.vz * dt;
      const gy = Math.max(W.terrainY(a.x, a.z), P.y, 0); a.y = lerp(a.y, gy + (a.kind === 'heli_army' ? 30 : 24), dt * 0.8);
      a.yaw = angLerp(a.yaw, Math.atan2(dx, dz), dt * 1.6); const fv = fwd(a.yaw); a.pitch = lerp(a.pitch || 0, clamp((a.vx * fv[0] + a.vz * fv[1]) * 0.012, -0.25, 0.25), dt * 2); a.bank = lerp(a.bank || 0, clamp((a.vx * fv[1] - a.vz * fv[0]) * 0.01, -0.3, 0.3), dt * 2);
      a.fireCd -= dt; if (a.fireCd <= 0 && d < 70 && !P.inside) { a.shots++;
        if (a.kind === 'heli_army' && a.shots % 4 === 0) { a.fireCd = 2.2; fireShell(a.x + fv[0] * 4, a.y + 0.8, a.z + fv[1] * 4, P.x + (Math.random() - 0.5) * 5, P.y, P.z + (Math.random() - 0.5) * 5, 'missile'); }
        else { a.fireCd = a.kind === 'heli_army' ? 0.5 : 1.3; const hy = P.y + 1.1, len = Math.hypot(dx, hy - a.y, dz); tracers.push({ x: a.x + fv[0] * 3, y: a.y + 0.5, z: a.z + fv[1] * 3, yaw: Math.atan2(dx, dz), pitch: Math.asin(clamp((hy - a.y) / len, -1, 1)), len, t: 0.07 }); SND.shot('rifle', Math.hypot(a.x - cam.eye[0], a.z - cam.eye[2]));
          if (Math.random() < 0.16 - (P.moveSp > 5 ? 0.08 : 0) - (P.roof ? 0.05 : 0)) { if (P.veh) damageVeh(P.veh, 6); else { P.hp -= 5; P.hurtT = 0.3; } } } } }
    for (let i = shells.length - 1; i >= 0; i--) { const sh = shells[i]; sh.t -= dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.z += sh.vz * dt; if (sh.kind === 'missile' && Math.random() < dt * 40) spawnFx('smoke', sh.x, sh.y, sh.z, 1, 0.5, 0.8, 0.6);
      const g = W.groundY(sh.x, sh.z), hitMe = sh.byP ? vehicles.some((o) => o !== P.veh && !o.dead && Math.hypot(o.x - sh.x, o.z - sh.z) < 2.6 && Math.abs((o.vy || 0) + 1 - sh.y) < 3) || air.some((a) => !a.down && Math.hypot(a.x - sh.x, a.y + 1.5 - sh.y, a.z - sh.z) < 4.5) || cops.some((c) => !c.dead && Math.hypot(c.x - sh.x, c.z - sh.z) < 1.4 && sh.y - W.groundY(c.x, c.z) < 2.2)
        : (P.veh ? Math.hypot(P.veh.x - sh.x, P.veh.z - sh.z) < 2.2 && Math.abs((P.veh.vy || 0) + 1 - sh.y) < 3 : Math.hypot(P.x - sh.x, P.z - sh.z) < 1.2 && Math.abs(P.y + 1 - sh.y) < 1.5);
      if (sh.y <= g + 0.2 || sh.t <= 0 || (sh.y - g < 8 && W.blocked(sh.x, sh.z, 0.2)) || hitMe) { blast(sh.x, Math.max(g, sh.y - 0.3), sh.z, sh.kind === 'missile' ? 6 : 7, sh.byP); shells.splice(i, 1); } }
  }
  // ======================= open-world extras (Dec 2026) =======================
  // stunt ramps, 50 hidden packages, health + armour pickups, street races, parachute, achievements, neon underglow
  let stuntSlow = 0, hpPrev = 100, sRace = null, raceCool = 0, t6 = 0; P.armor = 0;
  const FS = save.neon.fs = Object.assign({ pk: '', jumps: {}, races: {}, ach: {} }, save.neon.fs || {});
  const frnd = ((s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(424242);
  const ACH = { jump1: ['First stunt jump', 200], jumpall: ['Every stunt jump', 5000], pk1: ['First hidden package', 100], pk25: ['25 hidden packages', 2500], pk50: ['All 50 hidden packages', 25000],
    race1: ['First race medal', 300], racegold: ['Gold in every race', 5000], chute: ['First parachute jump', 300], fly: ['Fly a helicopter', 200], jet: ['Fly a jet', 300], star6: ['Survive 6 stars for a minute', 1000], speed: ['Hit 250 km/h', 500] };
  function ach(id) { if (FS.ach[id] || !ACH[id]) return; FS.ach[id] = 1; save.neon.money += ACH[id][1]; persist(); setTimeout(() => { toast('ACHIEVEMENT: ' + ACH[id][0] + '  +$' + ACH[id][1]); SND.cash && SND.cash(); }, 1200); }
  W.ACH_LIST = () => Object.keys(ACH).map((k) => [ACH[k][0], ACH[k][1], !!FS.ach[k]]);
  const routesL = (W.routes || []).filter((r) => r.pts.length > 30);
  // ---- stunt ramps beside the roads (static mesh, no colliders: you drive up them)
  const RAMPS = [];
  { let tries = 0; while (RAMPS.length < 10 && tries++ < 5000 && routesL.length) { const r = routesL[Math.floor(frnd() * routesL.length)], i = 8 + Math.floor(frnd() * (r.pts.length - 16)), a = r.pts[i - 5], b = r.pts[i + 5]; if (!a || !b) continue;
      const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), sd = frnd() < 0.5 ? 1 : -1, x = r.pts[i][0] + Math.cos(yaw) * 12 * sd, z = r.pts[i][2] - Math.sin(yaw) * 12 * sd, f = fwd(yaw);
      if (RAMPS.some((q) => Math.hypot(q.x - x, q.z - z) < 260) || W.inCity(x, z) || (W.inDist && W.inDist(x, z, 10))) continue;
      let good = true; const y0 = W.terrainY(x, z); for (let s = -26; s <= 60 && good; s += 5) { const px = x + f[0] * s, pz = z + f[1] * s; if (!W.isLand(px, pz) || W.blocked(px, pz, 3) || Math.abs(W.terrainY(px, pz) - y0) > (s > 6 ? 4 : 1.2)) good = false; }
      if (good) RAMPS.push({ id: 'r' + RAMPS.length, x, z, yaw, y0, L: 12, W: 4.8, H: 3.4 }); } }
  { const m = new K.Mesh(), qd = (a, b, c, e, col, mat) => m.quad(a, b, c, e, K.hex(col), mat); RAMPS.forEach((r) => { const f = fwd(r.yaw), sv = [Math.cos(r.yaw), -Math.sin(r.yaw)], Pt = (u, h, s) => [r.x + sv[0] * u + f[0] * s, r.y0 + h, r.z + sv[1] * u + f[1] * s];
      for (let k = 0; k < 6; k++) { const s0 = -r.L / 2 + r.L * k / 6, s1 = s0 + r.L / 6, h0 = (s0 + r.L / 2) / r.L * r.H, h1 = (s1 + r.L / 2) / r.L * r.H; qd(Pt(-r.W / 2, h0, s0), Pt(r.W / 2, h0, s0), Pt(r.W / 2, h1, s1), Pt(-r.W / 2, h1, s1), k % 2 ? '#1E1E24' : '#FFC21A', k % 2 ? 0 : 0.15); }
      [-1, 1].forEach((sg) => { const u = sg * r.W / 2; qd(Pt(u, 0, -r.L / 2), Pt(u, 0, r.L / 2), Pt(u, r.H, r.L / 2), Pt(u, 0.01, -r.L / 2 + 0.01), '#5E646C', K.MAT.METAL); qd(Pt(u, 0.02, -r.L / 2), Pt(u, r.H + 0.02, r.L / 2), Pt(u * 1.02, r.H + 0.1, r.L / 2), Pt(u * 1.02, 0.1, -r.L / 2), '#FF4FD8', 0.9); });
      qd(Pt(-r.W / 2, 0, r.L / 2), Pt(r.W / 2, 0, r.L / 2), Pt(r.W / 2, r.H, r.L / 2), Pt(-r.W / 2, r.H, r.L / 2), '#4A4F57', K.MAT.METAL); }); if (RAMPS.length) R.add(m); }
  function stuntStep(v, dt) {
    if (v.jy == null) { const was = v.ramp; v.ramp = null;
      for (const r of RAMPS) { const dx = v.x - r.x, dz = v.z - r.z; if (dx * dx + dz * dz > 120) continue; const f = fwd(r.yaw), s = dx * f[0] + dz * f[1], u = dx * Math.cos(r.yaw) - dz * Math.sin(r.yaw);
        if (Math.abs(u) > r.W / 2 + 0.4 || s < -r.L / 2) continue; const vf = fwd(v.yaw); if ((vf[0] * f[0] + vf[1] * f[1]) * Math.sign(v.speed || 1) < 0.55) continue;
        if (s <= r.L / 2) { v.ramp = r; v.rampH = r.y0 + (s + r.L / 2) / r.L * r.H; break; }
        if (was === r && s < r.L / 2 + 4 && Math.abs(v.speed) > 11) { const sp = Math.abs(v.speed); v.jy = r.y0 + r.H; v.jvy = sp * Math.sin(Math.atan2(r.H, r.L)) * 1.2 + 2; v.jT = 0; v.j0 = [v.x, v.z]; v.jr = r; stuntSlow = 1.5; SND.whoosh && SND.whoosh(); }
        break; } return; }
    v.jT += dt; v.jvy -= 16 * dt; v.jy += v.jvy * dt; v.jpit = clamp(Math.atan2(v.jvy, Math.max(8, Math.abs(v.speed))) * 0.7, -0.5, 0.5);
    const g = W.terrainY(v.x, v.z); if (v.jy > g) return;
    const dist = Math.hypot(v.x - v.j0[0], v.z - v.j0[1]), r = v.jr; v.jy = null; v.ramp = null; shake = Math.max(shake, 0.35); vib(60); SND.crash && SND.crash(0.35);
    if (v.jT > 0.6 && dist > 14) { const first = !FS.jumps[r.id], cash = Math.round(dist * (first ? 14 : 3)); save.neon.money += cash; FS.jumps[r.id] = 1; persist(); toast((first ? 'UNIQUE STUNT JUMP!  ' : 'STUNT JUMP  ') + Math.round(dist) + ' m  +$' + cash); ach('jump1'); if (Object.keys(FS.jumps).length >= RAMPS.length) ach('jumpall'); }
  }
  // ---- 50 hidden packages all over the island
  const PKG = []; { let tries = 0; while (PKG.length < 50 && tries++ < 30000) { const x = -1840 + frnd() * 2240, z = -880 + frnd() * 1760; if (!W.isLand(x, z) || W.blocked(x, z, 1.4) || PKG.some((q) => Math.hypot(q[0] - x, q[1] - z) < 75)) continue; PKG.push([x, z, W.groundY(x, z)]); } }
  if (FS.pk.length !== PKG.length) FS.pk = (FS.pk + '0'.repeat(PKG.length)).slice(0, PKG.length);
  const pkCount = () => FS.pk.split('').filter((c) => c === '1').length;
  const pkgMesh = (() => { const m = new K.Mesh(); m.box(0, -0.32, 0, 0.64, 0.64, 0.64, '#16E0FF', 0.85); m.box(0, -0.34, 0, 0.68, 0.12, 0.68, '#0A2A4A'); m.box(0, 0.06, 0, 0.68, 0.06, 0.68, '#0A2A4A'); m.ball(0, 0.42, 0, 0.12, '#FFFFFF', 1.0); return R.add(m, null, true); })();
  const pkRingMesh = (() => { const m = new K.Mesh(); m.cyl(0, 0, 0, 1.0, 1.0, 0.03, 18, '#16E0FF', 0.7); m.cyl(0, 0.01, 0, 0.8, 0.8, 0.03, 18, '#0A0A14'); return R.add(m, null, true); })();
  // ---- health and armour pickups (respawn after a minute)
  const PICK = []; { const bl = W.blocks || []; let tries = 0; while (PICK.length < 40 && tries++ < 8000 && bl.length) { const b = bl[Math.floor(frnd() * bl.length)], e = Math.floor(frnd() * 4), t = 0.2 + frnd() * 0.6;
      const x = e < 2 ? b[0] + (b[2] - b[0]) * t : e === 2 ? b[0] - 1.8 : b[2] + 1.8, z = e < 2 ? (e ? b[3] + 1.8 : b[1] - 1.8) : b[1] + (b[3] - b[1]) * t;
      if (W.blocked(x, z, 0.7) || PICK.some((q) => Math.hypot(q[0] - x, q[1] - z) < 90)) continue; PICK.push([x, z, W.groundY(x, z), PICK.length % 2 ? 'arm' : 'hp', 0]); } }
  const hpMesh = (() => { const m = new K.Mesh(); m.box(0, -0.3, 0, 0.6, 0.6, 0.6, '#F4F4F4', 0.35); m.box(0, -0.12, 0, 0.62, 0.24, 0.08, '#FF2A3A', 0.9); m.box(0, -0.24, 0, 0.08, 0.48, 0.62, '#FF2A3A', 0.9); m.box(0, -0.12, 0, 0.08, 0.24, 0.62, '#FF2A3A', 0.9); m.box(0, -0.24, 0, 0.62, 0.48, 0.08, '#FF2A3A', 0.9); return R.add(m, null, true); })();
  const armMesh = (() => { const m = new K.Mesh(); m.box(0, -0.36, 0, 0.62, 0.7, 0.26, '#2A5BD8', 0.25); m.box(-0.2, 0.3, 0, 0.12, 0.18, 0.24, '#2A5BD8', 0.25); m.box(0.2, 0.3, 0, 0.12, 0.18, 0.24, '#2A5BD8', 0.25); m.box(0, -0.1, 0.14, 0.5, 0.12, 0.02, '#9FD2FF', 0.9); return R.add(m, null, true); })();
  // ---- street races: three checkpoint races on the longest roads, gold / silver / bronze times
  const RACES = []; { const fmtL = (r) => { let L = 0; for (let i = 1; i < r.pts.length; i++) L += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][2] - r.pts[i - 1][2]); return L; };
    const rs = routesL.map((r) => [r, fmtL(r)]).filter((q) => q[1] > 650).sort((a, b) => b[1] - a[1]), NAMES = ['NEON SPRINT', 'COAST HIGHWAY RUN', 'HILL CLIMB', 'OLD TOWN DASH'];
    for (const [r, fr] of rs.map((q) => [q[0], 0.06]).concat(rs.map((q) => [q[0], 0.52]))) { if (RACES.length >= 3) break; const i0 = Math.floor(r.pts.length * fr), st = r.pts[i0]; if (!W.isLand(st[0], st[2]) || RACES.some((q) => Math.hypot(q.start[0] - st[0], q.start[1] - st[2]) < 300)) continue;
      const cps = []; let acc = 0, dist = 0; for (let i = i0 + 1; i < r.pts.length - 2 && cps.length < 12; i++) { const d = Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][2] - r.pts[i - 1][2]); acc += d; dist += d; if (acc >= 80) { acc = 0; cps.push([r.pts[i][0], r.pts[i][2], Math.atan2(r.pts[i + 1][0] - r.pts[i - 1][0], r.pts[i + 1][2] - r.pts[i - 1][2])]); } }
      if (cps.length < 8) continue; const nx = r.pts[i0 + 2], yaw = Math.atan2(nx[0] - st[0], nx[2] - st[2]); RACES.push({ id: 'race' + RACES.length, name: NAMES[RACES.length], start: [st[0], st[2]], yaw, cps, gold: dist / 31, silver: dist / 25, bronze: dist / 19 }); } }
  const archMesh = (col, chk) => { const m = new K.Mesh(); [-6.5, 6.5].forEach((x) => m.box(x, 0, 0, 0.5, 6.2, 0.5, '#2A2A34', K.MAT.METAL)); for (let k = 0; k < 13; k++) m.box(-6 + k, 5.4, 0, 1, 0.8, 0.3, chk ? (k % 2 ? '#111111' : '#F4F4F4') : col, chk ? 0.2 : 0.9); if (!chk) { m.box(-6.5, 6.2, 0, 0.7, 0.3, 0.7, col, 1.0); m.box(6.5, 6.2, 0, 0.7, 0.3, 0.7, col, 1.0); } return R.add(m, null, true); };
  const startArch = archMesh('#FFFFFF', true), cpArch = archMesh('#FF4FD8', false), cpNext = archMesh('#16E0FF', false);
  const fmtT = (t) => Math.floor(t / 60) + ':' + ('0' + (t % 60).toFixed(1)).slice(-4);
  function streetRaceStep(dt) {
    raceCool -= dt; const v = P.veh, car = v && v.type === 'car' && !v.air;
    if (!sRace) { if (!car || raceCool > 0) return; for (const r of RACES) if (Math.hypot(v.x - r.start[0], v.z - r.start[1]) < 7 && Math.abs(v.speed) < 9) { sRace = { r, i: 0, t: 0, cd: 3.2 }; v.speed = 0; toast(r.name + ' - GET READY'); return; } return; }
    const r = sRace.r; if (!car) { toast('RACE FAILED'); sRace = null; raceCool = 5; $('mText').textContent = mission.text; return; }
    if (sRace.cd > 0) { const c0 = Math.ceil(sRace.cd); sRace.cd -= dt; v.speed = 0; if (Math.ceil(sRace.cd) !== c0) { toast(sRace.cd > 0 ? String(Math.ceil(sRace.cd)) : 'GO!'); SND.tap && SND.tap(sRace.cd > 0 ? 1 : 2); } $('mText').textContent = r.name + '  -  GOLD ' + fmtT(r.gold); return; }
    sRace.t += dt; const cp = r.cps[sRace.i];
    if (Math.hypot(v.x - cp[0], v.z - cp[1]) < 10) { sRace.i++; SND.tap && SND.tap(1); vib(25);
      if (sRace.i >= r.cps.length) { const t = sRace.t, medal = t <= r.gold ? 'GOLD' : t <= r.silver ? 'SILVER' : t <= r.bronze ? 'BRONZE' : null, prize = medal ? { GOLD: 1500, SILVER: 800, BRONZE: 400 }[medal] : 0, best = FS.races[r.id];
        if (!best || t < best.t) FS.races[r.id] = { t, medal: medal || (best && best.medal) || null }; save.neon.money += prize; persist(); toast((medal ? medal + ' MEDAL!  ' : 'FINISHED  ') + fmtT(t) + (prize ? '  +$' + prize : '  - beat ' + fmtT(r.bronze)));
        if (medal) { SND.cash && SND.cash(); ach('race1'); } if (RACES.every((q) => FS.races[q.id] && FS.races[q.id].medal === 'GOLD')) ach('racegold'); sRace = null; raceCool = 8; $('mText').textContent = mission.text; return; } }
    else if (Math.hypot(v.x - cp[0], v.z - cp[1]) > 450) { toast('RACE FAILED - too far from the route'); sRace = null; raceCool = 5; $('mText').textContent = mission.text; return; }
    $('mText').textContent = r.name + '   CP ' + sRace.i + '/' + r.cps.length + '   ' + fmtT(sRace.t) + '   GOLD ' + fmtT(r.gold);
  }
  // ---- parachute (bail out of a flying aircraft, or any long fall) + pilotless aircraft come down
  const chuteMesh = (() => { const m = new K.Mesh(); m.ell(0, 0, 0, 3.4, 0.9, 2.0, '#FF4FA0', 0, 8); m.ell(0, 0.05, 0, 2.2, 0.95, 2.05, '#FFFFFF', 0, 8); m.ell(0, 0.1, 0, 1.0, 1.0, 2.1, '#16C0FF', 0, 8);
    [[-3, -1.6], [3, -1.6], [-3, 1.6], [3, 1.6]].forEach((q) => { const len = Math.hypot(q[0], 3.4, q[1]); m.box(q[0] / 2, -3.4 / 2 - 0.6, q[1] / 2, 0.03, len, 0.03, '#EEEEEE', 0, [Math.atan2(q[1], 3.4), 0, -Math.atan2(q[0], 3.4)]); }); return R.add(m, null, true); })();
  function bailOut(v) { const f = fwd(v.yaw), sd = [-f[1], f[0]]; P.veh = null; P.mode = 'foot'; P.x = v.x + sd[0] * 3; P.z = v.z + sd[1] * 3; P.y = v.y - 1; P.vy = 0; P.aiming = false; v.abandoned = true; if (Q.pass === v) { Q.pass = null; Q.x = P.x + 1; Q.z = P.z + 1; } toast('BAILED OUT!'); SND.whoosh && SND.whoosh(); }
  function featStep(dt) {
    const pv = P.veh;
    if (pv && pv.type !== 'boat' && !pv.air) stuntStep(pv, dt);
    if (pv && pv.type === 'car' && Math.abs(pv.speed) * 3.6 > 250) ach('speed');
    if (pv && pv.air && pv.y - airFloor(pv) > 20) ach(pv.air === 'jet' ? 'jet' : 'fly');
    if (P.wanted >= 6) { t6 += dt; if (t6 > 60) ach('star6'); } else t6 = 0;
    streetRaceStep(dt);
    const px = pv ? pv.x : P.x, pz = pv ? pv.z : P.z;
    for (let i = 0; i < PKG.length; i++) { if (FS.pk[i] === '1') continue; const q = PKG[i]; if (Math.abs(q[0] - px) < 2.6 && Math.abs(q[1] - pz) < 2.6) { FS.pk = FS.pk.slice(0, i) + '1' + FS.pk.slice(i + 1); save.neon.money += 250; persist(); const n = pkCount(); toast('HIDDEN PACKAGE ' + n + '/' + PKG.length + '  +$250'); SND.cash && SND.cash(); vib(30); ach('pk1'); if (n >= 25) ach('pk25'); if (n >= PKG.length) ach('pk50'); } }
    for (const q of PICK) { if (q[4] > 0) { q[4] -= dt; continue; } if (P.inside || Math.abs(q[0] - px) > 1.8 || Math.abs(q[1] - pz) > 1.8) continue;
      if (q[3] === 'hp' && P.hp < 100) { P.hp = Math.min(100, P.hp + 50); hpPrev = P.hp; q[4] = 60; toast('HEALTH +50'); SND.cash && SND.cash(); } else if (q[3] === 'arm' && P.armor < 100) { P.armor = 100; q[4] = 60; toast('BODY ARMOUR'); SND.cash && SND.cash(); } }
    if (!pv && P.mode === 'foot' && !P.inside && !P.fly) { const gy = P.roof ? roofY(P.roof, P.x, P.z) : W.groundY(P.x, P.z); if (!P.chute && P.vy < -9 && P.y - gy > 6) { P.chute = true; ach('chute'); toast('PARACHUTE OPEN'); } if (P.chute) { P.vy = Math.max(P.vy, -4.2); if (P.y <= gy + 0.05) P.chute = false; } } else P.chute = false;
    vehicles.forEach((v) => { if (!v.air || v === P.veh || !v.abandoned) return; const fl = airFloor(v); v.climb = (v.climb || 0) - 13 * dt; v.y = Math.max(fl, v.y + v.climb * dt); const f = fwd(v.yaw); v.x += f[0] * v.speed * dt; v.z += f[1] * v.speed * dt; v.speed *= 1 - dt * 0.25; v.rot += dt * 12; v.bank = (v.bank || 0) + dt * 0.5; v.vy = v.y;
      if (v.y <= fl + 0.01) { if (v.climb < -7) { blast(v.x, fl, v.z, 9, true); if (v.home) { v.x = v.home[0]; v.z = v.home[1]; v.yaw = v.home[2]; v.y = v.vy = v.home[3]; } } v.abandoned = false; v.climb = 0; v.speed = 0; v.bank = 0; v.pitch = 0; } });
  }
  // Neon City Speedway: the circuit itself is a race, two laps, with its own checkpoints
  if (W.TRACK && W.TRACK.pts.length > 40) {
    const tp = W.TRACK.pts, tn = tp.length, cps = [];
    for (let lap = 0; lap < 2; lap++) for (let i = 1; i <= 14; i++) { const q = tp[Math.round(i * tn / 14) % tn]; cps.push([q[0], q[1], q[2]]); }
    const st = tp[0], nx = tp[3];
    RACES.push({ id: 'speedway', name: 'NEON CITY SPEEDWAY', start: [st[0], st[2]], yaw: Math.atan2(nx[0] - st[0], nx[2] - st[2]),
      cps, gold: 7620 / 31, silver: 7620 / 25, bronze: 7620 / 19 });
  }
  W._feat = { RAMPS, PKG, PICK, RACES, FS, race: () => sRace };
  // armour soaks 75% of any damage taken this frame
  function armorStep() { if (P.armor > 0 && P.hp < hpPrev) { const d = hpPrev - P.hp, a = Math.min(P.armor, d * 0.75); P.armor -= a; P.hp += a; } hpPrev = P.hp; }
  const glowM = ['#FF4FD8', '#16E0FF', '#9B5CFF'].map((c) => { const m = new K.Mesh(); m.box(0, 0, 0, 1, 0.02, 1, c, 1.0); return R.add(m, null, true); });
  function drawFeat(L) {
    const ex = cam.eye[0], ez = cam.eye[2], near = (x, z, d) => Math.abs(x - ex) < d && Math.abs(z - ez) < d;
    for (let i = 0; i < PKG.length; i++) { if (FS.pk[i] === '1') continue; const q = PKG[i]; if (!near(q[0], q[1], 110)) continue; L.push({ m: pkgMesh, M: mul(T(q[0], q[2] + 0.75 + Math.sin(time * 2 + i) * 0.12, q[1]), Ry(time * 1.6 + i)) }); L.push({ m: pkRingMesh, M: T(q[0], q[2] + 0.04, q[1]), noShadow: true }); }
    for (const q of PICK) { if (q[4] > 0 || !near(q[0], q[1], 90)) continue; L.push({ m: q[3] === 'hp' ? hpMesh : armMesh, M: mul(T(q[0], q[2] + 0.75 + Math.sin(time * 3 + q[0]) * 0.1, q[1]), Ry(time * 2)) }); }
    RACES.forEach((r) => { if (sRace || !near(r.start[0], r.start[1], 220)) return; L.push({ m: startArch, M: mul(T(r.start[0], W.terrainY(r.start[0], r.start[1]), r.start[1]), Ry(r.yaw)) }); L.push({ m: beamMesh, M: T(r.start[0], W.terrainY(r.start[0], r.start[1]), r.start[1]), noShadow: true }); });
    if (sRace) { const r = sRace.r; [0, 1].forEach((k) => { const c = r.cps[sRace.i + k]; if (c) L.push({ m: k ? cpNext : cpArch, M: mul(T(c[0], W.terrainY(c[0], c[1]), c[1]), Ry(c[2] + Math.PI / 2)), noShadow: true }); }); }
    if (P.chute && !P.veh) L.push({ m: chuteMesh, M: mul(T(P.x, P.y + 4.6, P.z), Ry(P.yaw)) });
    const v = P.veh; if (GS.neon && v && v.type === 'car' && !v.air && v.kit) L.push({ m: glowM[Math.floor(time / 1.5) % 3], M: mul(T(v.x, (v.vy || 0) + 0.05, v.z), mul(Ry(v.yaw), S(v.kit.hw * 2 + 0.7, 1, v.kit.hl * 2 + 0.7))), noShadow: true });
  }
  function mapFeat(mm, mmPt) {
    RAMPS.forEach((r) => { const q = mmPt(r.x, r.z); if (Math.abs(q[0] - mmPt(P.x, P.z)[0]) > 60 || Math.abs(q[1] - mmPt(P.x, P.z)[1]) > 60) return; mm.fillStyle = '#FFC21A'; mm.beginPath(); mm.moveTo(q[0], q[1] - 4); mm.lineTo(q[0] + 4, q[1] + 3); mm.lineTo(q[0] - 4, q[1] + 3); mm.fill(); });
    RACES.forEach((r) => { const q = mmPt(r.start[0], r.start[1], 54); mm.fillStyle = '#FFFFFF'; mm.fillRect(q[0] - 4, q[1] - 4, 8, 8); mm.fillStyle = '#111'; mm.fillRect(q[0] - 4, q[1] - 4, 4, 4); mm.fillRect(q[0], q[1], 4, 4); });
    if (sRace) { const c = sRace.r.cps[sRace.i]; if (c) { const q = mmPt(c[0], c[1], 54); mm.fillStyle = '#FF4FD8'; mm.beginPath(); mm.arc(q[0], q[1], 5, 0, 6.3); mm.fill(); } }
  }
  function caught(text) {
    P.hp = 100; P.wanted = 0; save.neon.money = Math.max(0, save.neon.money - 100); persist();
    chasers.forEach((c) => { const i = vehicles.indexOf(c); if (i >= 0) vehicles.splice(i, 1); }); chasers.length = 0; air.length = 0; shells.length = 0; caughtX();
    if (P.veh) { P.veh.speed = 0; P.veh = null; } P.aiming = false; P.x = SPAWN[0]; P.z = SPAWN[1]; P.mode = 'foot'; P.inside = null; P.roof = null; P.y = W.groundY(P.x, P.z); cops = []; reports = []; toast(text + '  -$100');
  }
  function segD(v, x, z) { if (!v.kit) return Math.hypot(v.x - x, v.z - z); const f = fwd(v.yaw), dx = x - v.x, dz = z - v.z, h = v.kit.hl - v.kit.hw, a = clamp(dx * f[0] + dz * f[1], -h, h); return Math.hypot(dx - f[0] * a, dz - f[1] * a); }
  const vRad = (v) => v.kit ? v.kit.hw : v.type === 'boat' ? 1.7 : v.type === 'bike' ? 0.6 : 1.3;
  function vehBlock(x, z) { return vehicles.some((v) => segD(v, x, z) < vRad(v) + 0.5); }
  function otherVehHit(me, x, z) { const f = fwd(me.yaw), h = me.kit ? me.kit.hl - me.kit.hw : 0.9, pts = [-h, 0, h];
    return vehicles.find((v) => { if (v === me || (v.type === 'boat') !== (me.type === 'boat') || (v.air && v.y - W.terrainY(v.x, v.z) > 2.5)) return false; if (Math.hypot(v.x - x, v.z - z) > 22) return false; const lim = vRad(v) + vRad(me) * 0.95;
      return pts.some((o) => { const dn = segD(v, x + f[0] * o, z + f[1] * o); return dn < lim && dn < segD(v, me.x + f[0] * o, me.z + f[1] * o) - 0.001; }); }) || null; }
  // Real crashes are inelastic: momentum is conserved, kinetic energy is not, and what is lost
  // goes into crumpling both cars. So: solve the impact along the contact normal with a low
  // restitution, hand each car its new velocity, and bill the damage to the energy that vanished.
  // The faster car keeps going and shoves the slower one along; a light car bouncing off a truck
  // is thrown backwards while the truck barely slows.
  const vMass = (v) => v.heavy ? 9 : v.type === 'bike' ? 0.35 : v.kit ? Math.max(0.9, (v.kit.hl * v.kit.hw) / 2.6) : 1.2;
  function ram(me, o) {
    if (o.dead || o.type === 'boat' || (o.air && o.y - W.terrainY(o.x, o.z) > 2.5)) return false;
    const mf = fwd(me.yaw), of = fwd(o.yaw);
    // full velocities, driven speed plus whatever knock each car is still carrying
    const u1 = [mf[0] * me.speed + (me.kx || 0), mf[1] * me.speed + (me.kz || 0)];
    const u2 = [of[0] * (o.speed || 0) + (o.kx || 0), of[1] * (o.speed || 0) + (o.kz || 0)];
    let nx = o.x - me.x, nz = o.z - me.z; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
    const un1 = u1[0] * nx + u1[1] * nz, un2 = u2[0] * nx + u2[1] * nz;
    const rel = un1 - un2;                                  // closing speed along the contact normal
    if (rel < 4) return false;                              // a nudge, not a crash
    const m1 = vMass(me), m2 = vMass(o), e = 0.14;           // almost no bounce: the metal eats it
    const v1 = (m1 * un1 + m2 * un2 + m2 * e * (un2 - un1)) / (m1 + m2);
    const v2 = (m1 * un1 + m2 * un2 + m1 * e * (un1 - un2)) / (m1 + m2);
    const d1 = v1 - un1, d2 = v2 - un2;                      // velocity each car gains or loses
    const lost = 0.5 * (m1 * m2 / (m1 + m2)) * rel * rel * (1 - e * e);   // kinetic energy turned into damage
    // full velocity each car leaves the impact with - no double counting with the driven speed
    const w1 = [u1[0] + nx * d1, u1[1] + nz * d1], w2 = [u2[0] + nx * d2, u2[1] + nz * d2];
    // off-centre hits spin the car that was struck
    const lever = (-(o.x - me.x) * mf[1] + (o.z - me.z) * mf[0]) / nl;
    o.kspin = (o.kspin || 0) + Math.max(-6, Math.min(6, -lever * Math.abs(d2) * 0.5));
    me.kspin = (me.kspin || 0) + Math.max(-2.2, Math.min(2.2, lever * Math.abs(d1) * 0.12));
    // a hard shunt lifts the lighter car off its wheels
    if (!o.heavy && Math.abs(d2) > 13 && o.jy == null) { o.jy = (o.y != null ? o.y : W.groundY(o.x, o.z)) + 0.1; o.kvy = Math.min(7.5, Math.abs(d2) * 0.3); }
    o.speed = 0; o.kx = w2[0]; o.kz = w2[1];                 // the car that was hit coasts on the new velocity
    me.speed = w1[0] * mf[0] + w1[1] * mf[1];                // keep what is still along my heading
    me.kx = w1[0] - mf[0] * me.speed; me.kz = w1[1] - mf[1] * me.speed;   // the rest slides me sideways
    if (o.ai) { o.ai = false; o.route = null; o.cruise = 0; o.rammed = 2.4; }
    // crumple: both cars pay, split by how much of the energy each one absorbs
    const dmg = Math.min(260, lost * 0.085);
    damageVeh(o, dmg * (m1 / (m1 + m2)) * 2, me === P.veh);
    damageVeh(me, dmg * (m2 / (m1 + m2)) * 2, false);
    const mx = me.x + nx * nl * 0.5, mz = me.z + nz * nl * 0.5, my = W.groundY(mx, mz) + 0.9;
    spawnFx('spark', mx, my, mz, Math.min(11, 4 + (rel | 0) / 3), 6, 0.4, 0.95);
    if (rel > 16) spawnFx('smoke', mx, my + 0.5, mz, 4, 2.4, 1.1, 1.4);
    if (me === P.veh || o === P.veh) { shake = Math.max(shake, Math.min(0.85, rel / 30)); vib(70); }
    SND.crash(Math.min(1, rel / 26));
    return true;
  }
  // knock velocity handed out by ram(): slides the car away, spins it, drops it back on its wheels
  function knockStep(v, dt) {
    if (v.rammed > 0) { v.rammed -= dt; if (v.rammed <= 0 && !v.dead && v !== P.veh) v.ai = true; }
    if (!v.kx && !v.kz && !v.kspin) return false;
    const nx = v.x + v.kx * dt, nz = v.z + v.kz * dt;
    if (W.isLand(nx, nz) && !W.blocked(nx, nz, vRad(v) * 0.85)) { v.x = nx; v.z = nz; }
    else { if (Math.hypot(v.kx, v.kz) > 11) { damageVeh(v, Math.hypot(v.kx, v.kz) * 1.3); SND.crash(0.6); spawnFx('spark', v.x, W.groundY(v.x, v.z) + 0.9, v.z, 5, 5, 0.35, 0.8); } v.kx *= -0.3; v.kz *= -0.3; }
    v.yaw += v.kspin * dt;
    if (v.kvy != null) { v.jy += v.kvy * dt; v.kvy -= 21 * dt; const g = W.groundY(v.x, v.z);
      if (v.jy <= g) { v.jy = null; v.kvy = null; v.susp = -0.22; if (Math.hypot(v.kx, v.kz) > 8) { SND.crash(0.45); damageVeh(v, 10); } } }
    const d = Math.max(0, 1 - dt * 2.6); v.kx *= d; v.kz *= d; v.kspin *= Math.max(0, 1 - dt * 3.4);
    if (Math.abs(v.kx) < 0.15 && Math.abs(v.kz) < 0.15 && Math.abs(v.kspin) < 0.1) { v.kx = v.kz = v.kspin = 0; }
    return true;
  }
  // the player's car shoves a parked or slow car out of the way instead of sticking to it (tanks and APCs don't move)
  function shove(me, o, dt) { if (o.heavy || o.dead || o === P.veh || o.type === 'boat' || o.parked) return false; const f = fwd(me.yaw), sg = Math.sign(me.speed || 1), dx = o.x - me.x, dz = o.z - me.z, dl = Math.hypot(dx, dz) || 1;
    const k = Math.max(0.06, Math.abs(me.speed) * dt * 0.9), nx = o.x + (f[0] * sg * 0.7 + dx / dl * 0.3) * k, nz = o.z + (f[1] * sg * 0.7 + dz / dl * 0.3) * k;
    if (!W.isLand(nx, nz) || W.blocked(nx, nz, vRad(o) * 0.9)) return false; o.x = nx; o.z = nz; o.yaw += (dx * f[1] - dz * f[0] > 0 ? 1 : -1) * k * 0.04; if (o.ai) { o.cruise = 0; o.speed = 0; } return true; }
  const xl = (v, o) => Math.max(0, (v.kit ? v.kit.hl : 2.3) + (o && o.kit ? o.kit.hl : o ? 2.3 : 0.4) - (o ? 4.6 : 2.7));
  function vib(ms) { try { if (window.Android && Android.vibrate) Android.vibrate(ms); } catch (e) {} }
  let ovr = null; // preview camera
  const cam = { eye: [P.x, 3, P.z + 7], at: [P.x, 1.4, P.z], fov: 1.0, far: 240 };

  // ---------- update ----------
  let last = performance.now(), time = 0, sndT = 0, shore = 99;
  function shoreDist(x, z) { const land = W.isLand(x, z); for (const r of [3, 7, 12, 20, 30, 45]) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; if (W.isLand(x + Math.cos(a) * r, z + Math.sin(a) * r) !== land) return land ? r : 0; } return land ? 99 : 0; }
  function surface(x, z) { if ((x > 118 && x < 152) || (x > 400 && x < 425)) return 'sand'; return 'road'; }
  function update(dt) {
    time += dt; fireCd -= dt; flashT -= dt; hitT -= dt;
    if (P.reload > 0) { P.reload -= dt; if (P.reload <= 0) { P.ammo[P.wi] = weapon().clip; P.reload = 0; } }
    if ((hold.bFire || hold.bFire2) && weapon().auto) fire();
    if (!P.veh && (keys.w || keys.a || keys.s || keys.d)) { joy.x = (keys.d ? 1 : 0) - (keys.a ? 1 : 0); joy.y = (keys.s ? 1 : 0) - (keys.w ? 1 : 0); } else if (joy.id === null && !P.veh) { joy.x = joy.y = 0; }
    const jl = Math.hypot(joy.x, joy.y);
    if (!P.veh) {
      const cf = fwd(camYaw), cr = [-cf[1], cf[0]];
      const mx = cf[0] * -joy.y + cr[0] * joy.x, mz = cf[1] * -joy.y + cr[1] * joy.x, ml = Math.hypot(mx, mz);
      const swim = P.mode === 'swim', firing = !swim && (fireCd > -0.6 || hold.bFire || hold.bFire2), sp = (swim ? 3.4 : P.aiming ? 4.4 : firing ? (jl > 0.8 ? 6.4 : 4.4) : jl > 0.8 ? 8.6 : 4.8) * Math.min(1, jl);
      P.moveSp = ml > 0.05 ? sp : 0;
      if (ml > 0.05) {
        const nx = P.x + mx / ml * sp * dt, nz = P.z + mz / ml * sp * dt;
        if (P.inside || P.roof) { const m2 = roomMove(nx, nz); if (m2) { P.x = m2[0]; P.z = m2[1]; } else { const m3 = roomMove(nx, P.z); if (m3) P.x = m3[0]; else { const m4 = roomMove(P.x, nz); if (m4) P.z = m4[1]; } } }
        else if (P.fly && P.y - W.groundY(P.x, P.z) > 2.2) { P.x = nx; P.z = nz; } // flying: over walls and roofs
        else { if (!W.blocked(nx, P.z, 0.4) && !vehBlock(nx, P.z)) P.x = nx; if (!W.blocked(P.x, nz, 0.4) && !vehBlock(P.x, nz)) P.z = nz; }
        if (!P.aiming && !firing) P.yaw = angLerp(P.yaw, Math.atan2(mx, mz), Math.min(1, dt * 12));
        const ow = P.walk; P.walk += dt * (sp > 5 ? 9.5 : 7) * Math.min(1, jl + 0.2);
        if (Math.floor(ow / Math.PI) !== Math.floor(P.walk / Math.PI)) SND.step(swim ? 'water' : surface(P.x, P.z), sp > 5);
      } else { P.walk = lerp(P.walk, Math.round(P.walk / Math.PI) * Math.PI, dt * 8); if (P.mode === 'foot' && !(P.danceT > 0) && punchT <= 0) P.yaw = angLerp(P.yaw, camYaw, Math.min(1, dt * 6)); }
      if (P.aiming || (P.mode === 'foot' && (fireCd > -0.6 || hold.bFire || hold.bFire2))) P.yaw = angLerp(P.yaw, camYaw, Math.min(1, dt * 18));
      const wasSwim = P.mode === 'swim'; P.mode = P.inside || P.roof || W.isLand(P.x, P.z) || (P.fly && P.y > W.waterSurf(P.x, P.z) + 1.2) ? 'foot' : 'swim'; if (P.mode === 'swim') { P.aiming = false; if (!wasSwim) SND.splash(); }
      if (P.mode === 'foot' && !P.inside && (P.fly || (GOD() && hold.bFlyUp))) { // hidden switch: UP / DOWN hover; switch off = float down
        const gy = P.roof ? roofY(P.roof, P.x, P.z) : Math.max(W.groundY(P.x, P.z), W.isLand(P.x, P.z) ? -99 : W.waterSurf(P.x, P.z) + 0.2); P.fly = true; P.roof = null;
        P.vy = GOD() ? (hold.bFlyUp ? 9 : 0) - (hold.bFlyDn ? 11 : 0) : -6; P.y = Math.min(300, Math.max(gy, P.y + P.vy * dt)); if (P.y <= gy + 0.02 && !hold.bFlyUp) { P.fly = false; P.vy = 0; P.y = gy; } }
      else if (P.mode === 'foot') { const gy = P.inside ? 0 : P.roof ? roofY(P.roof, P.x, P.z) : W.groundY(P.x, P.z); P.vy -= 15 * dt; P.y = Math.max(gy, P.y + P.vy * dt); if (P.y <= gy + 0.001) { P.vy = 0; P.y = lerp(P.y, gy, Math.min(1, dt * 20)); } } else { P.y = lerp(P.y, W.waterSurf(P.x, P.z) - 0.3, dt * 4); P.vy = 0; }
      if (!P.inside) { P.x = clamp(P.x, -2000, 900); P.z = clamp(P.z, -1000, 1000); }
    } else {
      const v = P.veh, boat = v.type === 'boat', bike = v.type === 'bike';
      const gas = hold.bGas || keys.w || keys.arrowup, brk = hold.bBrk || keys.s || keys.arrowdown, hand = hold.bHand || keys[' '];
      const stIn = ((hold.bR || keys.d || keys.arrowright) ? 1 : 0) - ((hold.bL || keys.a || keys.arrowleft) ? 1 : 0);
      if (v.air) flyStep(v, dt, gas, brk, stIn); else {
      v.steer = lerp(v.steer || 0, stIn, Math.min(1, dt * (stIn ? 5 : 8)));
      const H = v.kit && HANDLE[v.kit.key], boost = GOD() && !v.heavy ? (v.speed > 33 ? 2.3 : 1) : 1, max = (boat ? 24 : bike ? 34 : v.heavy ? (v.heavy === 'tank' ? 15 : 26) : H ? H[0] : 38) * (GOD() && !v.heavy ? 2.3 : 1), acc = (boat ? 9 : bike ? 15 : H ? H[1] : 13) * boost; // hidden switch: past 120 km/h it keeps pulling to ~300 v.braking = !!((brk && v.speed > 0.5) || hand);
      if (gas) v.speed += acc * (1 - Math.max(0, v.speed) / max * 0.6) * dt;
      else if (brk) v.speed += (v.speed > 0.5 ? -26 : -7) * dt;
      else v.speed *= 1 - dt * (boat ? 0.6 : 0.35);
      if (hand && !boat) v.speed *= 1 - dt * 1.6;
      v.speed = clamp(v.speed, boat ? -5 : -9, max);
      const grip = clamp(Math.abs(v.speed) / 7, 0, 1) * (hand ? 1.7 : 1) * (1 - clamp((Math.abs(v.speed) - 20) / 40, 0, 0.45));
      v.yaw -= v.steer * dt * (bike ? 2.1 : H ? H[2] : 1.9) * grip * Math.sign(v.speed || 1);
      v.lean = lerp(v.lean || 0, bike ? -v.steer * clamp(Math.abs(v.speed) / 14, 0, 1) * 0.45 : v.steer * clamp(Math.abs(v.speed) / 25, 0, 1) * 0.04, dt * 6);
      v.gas = gas;
      const f = fwd(v.yaw), nx = v.x + f[0] * v.speed * dt, nz = v.z + f[1] * v.speed * dt, ok = boat ? !W.isLand(nx, nz) : W.isLand(nx, nz);
      if (v.jy != null && v.jy - W.terrainY(nx, nz) > 2) { v.x = nx; v.z = nz; } else {
      const rr = boat ? 1.6 : bike ? 0.6 : v.kit ? v.kit.hw : 1.2, hh = v.kit ? v.kit.hl - v.kit.hw : 0, wallHit = [-hh, 0, hh].some((o) => W.blocked(nx + f[0] * o, nz + f[1] * o, rr) && !W.blocked(v.x + f[0] * o, v.z + f[1] * o, rr)); const ov = !ok || wallHit ? null : otherVehHit(v, nx, nz); if (ov && v === P.veh && Math.abs(v.speed) < 9 && shove(v, ov, dt)) { v.x = nx; v.z = nz; v.speed *= 1 - Math.min(0.5, dt * 2.2); } else if (ov && !wallHit && ok && ram(v, ov)) { /* the crash moved both cars */ } else if (!ok || wallHit || ov) { if (Math.abs(v.speed) > 4) { vib(40); SND.crash(Math.min(1, Math.abs(v.speed) / 30)); if (Math.abs(v.speed) > 7) damageVeh(v, Math.abs(v.speed) * 1.1); } v.speed *= -0.25; } else { v.x = nx; v.z = nz; } }
      P.x = v.x; P.z = v.z;
      if (boat && mission.kind === 'boat') { const r = rings.find((q) => !q.done); if (r && Math.hypot(r.x - v.x, r.z - v.z) < 4.5) { r.done = true; toast('Ring ' + rings.filter((q) => q.done).length + ' / 6'); if (rings.every((q) => q.done)) done(mission.reward); } }
      }
    }
    // partner hero: follows when close, rides along as passenger, otherwise waits
    if (!Q.veh && !Q.pass) {
      const dx = P.x - Q.x, dz = P.z - Q.z, d = Math.hypot(dx, dz);
      if (P.veh && P.veh.type !== 'bike' && d < 9) { Q.pass = P.veh; Q.sp = 0; }
      else if (P.roof) { Q.sp = 0; }
      else if (!P.veh && d > 2.6 && d < 40 && P.mode === 'foot') {
        const sp = d > 8 ? 6.5 : 3.8, nx = Q.x + dx / d * sp * dt, nz = Q.z + dz / d * sp * dt;
        if (!W.blocked(nx, Q.z, 0.4)) Q.x = nx; if (!W.blocked(Q.x, nz, 0.4)) Q.z = nz; Q.yaw = angLerp(Q.yaw, Math.atan2(dx, dz), Math.min(1, dt * 8)); Q.walk += dt * (sp > 5 ? 9.5 : 7); Q.sp = sp;
      } else { Q.sp = 0; if (d < 6 && !P.veh) Q.yaw = angLerp(Q.yaw, Math.atan2(dx, dz), dt * 3); }
    } else if (Q.pass && !vehicles.includes(Q.pass)) Q.pass = null;
    if (P.inside) { const r = roomOf(P.inside); Q.x = clamp(Q.x, r.ox - W.ROOM.w / 2 + 0.6, r.ox + W.ROOM.w / 2 - 0.6); Q.z = clamp(Q.z, r.oz - W.ROOM.d / 2 + 0.6, r.oz + W.ROOM.d / 2 - 0.6); }
    if (marker && mission.kind === 'drive' && Math.hypot(marker[0] - P.x, marker[1] - P.z) < 6) { marker = null; done(mission.reward); }
    vehicles.forEach((v) => knockStep(v, dt));
    vehicles.forEach((v) => {
      if (!v.ai || v.route || v.racer || v.river) return;
      const a = nodePos(v.pi, v.pj), b = nodePos(v.ni, v.nj), dx = b[0] - a[0], dz = b[1] - a[1], l = v.len || 1, hx = dx / l, hz = dz / l, left = [hz, -hx];
      let sp = v.cruise; const px = a[0] + dx * v.t + left[0] * 3, pz = a[1] + dz * v.t + left[1] * 3, rem = l * (1 - v.t);
      if (rem < 17 && rem > 8 && b[0] >= -360 && b[0] <= 60 && b[1] >= -300 && b[1] <= 180 && !sigGreen(Math.abs(hz) > 0.5)) sp = 0;
      const ahead = (ox, oz, r) => { const rx = ox - px, rz = oz - pz, al = rx * hx + rz * hz, lat = Math.abs(rx * hz - rz * hx); return al > 0 && al < r && lat < 2.2; };
      if (ahead(P.x, P.z, 9 + xl(v, null))) sp = 0; else vehicles.forEach((o) => { if (o !== v && o.type !== 'boat' && ahead(o.x, o.z, 8 + xl(v, o))) sp = Math.min(sp, 2); });
      v.speed = lerp(v.speed, sp, dt * 3); v.t += v.speed * dt / l; if (v.t >= 1) { v.t = 0; nextNode(v); }
      if (Math.hypot(v.x - P.x, v.z - P.z) > 330 && Math.random() < 0.02) { const nn = nearNodes(); if (nn.length) { const q = nn[Math.floor(Math.random() * nn.length)]; v.pi = -1; v.pj = -1; v.ni = q[0]; v.nj = q[1]; nextNode(v); v.t = Math.random() * 0.5; } }
      v.x = px; v.z = pz; v.yaw = angLerp(v.yaw, Math.atan2(hx, hz), dt * 6);
    });
    vehicles.forEach((v) => { if (!v.route || v.dead) return; const R0 = v.route, n = R0.pts.length, i0 = Math.floor(v.s), i1 = R0.loop ? (i0 + 1) % n : Math.min(n - 1, i0 + 1), f = v.s - i0, a = R0.pts[i0], b = R0.pts[i1];
      let tx = b[0] - a[0], tz = b[2] - a[2]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl; if (v.dir < 0) { tx = -tx; tz = -tz; }
      const cx = a[0] + (b[0] - a[0]) * f, cz = a[2] + (b[2] - a[2]) * f, px = cx + tz * 3, pz = cz - tx * 3;
      let sp = v.cruise; const ahead = (ox, oz, r) => { const rx = ox - px, rz = oz - pz, al = rx * tx + rz * tz, lat = Math.abs(rx * tz - rz * tx); return al > 0 && al < r && lat < 2.2; };
      if (ahead(P.x, P.z, 10 + xl(v, null))) sp = 0; else for (const o of vehicles) if (o !== v && o.type !== 'boat' && ahead(o.x, o.z, 9 + xl(v, o))) { sp = Math.min(sp, 2); break; }
      v.speed = lerp(v.speed, sp, dt * 2); v.s += v.dir * v.speed * dt / R0.step;
      if (R0.loop) v.s = ((v.s % n) + n) % n; else if (v.s >= n - 1.001) { v.s = n - 1.001; v.dir = -1; } else if (v.s < 0) { v.s = 0; v.dir = 1; }
      v.x = px; v.z = pz; v.y = a[1] + (b[1] - a[1]) * f; v.yaw = angLerp(v.yaw, Math.atan2(tx, tz), dt * 6); v.pitch = Math.atan2((b[1] - a[1]) * v.dir, tl);
      if (Math.hypot(v.x - P.x, v.z - P.z) > 380 && Math.random() < 0.03) placeOnRoute(v, true); });
    drawDt = dt;
    aimAssist(dt); raceStep(dt); animalStep(dt); punchStep(dt); runnerStep(dt); cashStep(dt); planeStep(); drunkT -= dt; sprayCd -= dt; if (P.danceT > 0) P.danceT -= dt;
    if (P.veh && VEN.spray && sprayCd <= 0 && P.veh.type !== 'boat' && Math.hypot(P.veh.x - VEN.spray.mark[0], P.veh.z - VEN.spray.mark[1]) < 4.5) { sprayCd = 12; if (save.neon.money >= 100) { save.neon.money -= 100; persist(); P.veh.hp = 100; P.wanted = 0; SND.cash(); toast('PAY N SPRAY: car fixed, stars cleared  -$100'); } else toast('PAY N SPRAY costs $100'); }
    { let mu = null, mv = 0; const it = P.inside && P.inside.type; if (it === 'club') { mu = 'club'; mv = 1; } else if (it === 'bar') { mu = 'lounge'; mv = 0.8; } else if (it === 'gym') { mu = 'club'; mv = 0.45; } else if (it === 'clothes') { mu = 'lounge'; mv = 0.35; } else if (!P.inside) { if (VEN.club) { const d = Math.hypot(P.x - VEN.club.x, P.z - VEN.club.z); if (d < 45) { mu = 'club'; mv = (1 - d / 45) * 0.45; } } const db = Math.hypot(P.x - 128, P.z - 60); if (!mu && db < 40) { mu = 'lounge'; mv = (1 - db / 40) * 0.4; } if (P.veh && STATIONS[radio]) { mu = STATIONS[radio]; mv = 0.55; } }
      SND.music(mu, mv); const pd = plane.on ? Math.hypot(plane.x - P.x, plane.y - P.y, -701 + P.z) : 1e9; SND.jet(P.veh && P.veh.air ? (P.veh.air === 'jet' ? 0.9 : 0.6) * P.veh.eng : plane.on ? Math.max(0, 1 - pd / 900) : 0); }
    people.forEach((p) => {
      if (p.dead > 0) { p.fallT = (p.fallT || 0) + dt; p.dead -= dt; if (p.dead <= 0) placePerson(p); return; }
      if (Math.random() < 0.01) { const q0 = personPos(p); if (Math.hypot(q0[0] - P.x, q0[1] - P.z) > 230) { placePerson(p); return; } }
      if (p.fight > 0) { fightStep(p, dt); if (p.fight > 0) return; }
      const sp = p.panic > 0 ? 5.5 : p.sp; p.panic -= dt; p.s += p.dir * sp * dt; p.walk += dt * sp * (p.panic > 0 ? 2.0 : 3.6);
      const q = personPos(p);
      if (P.veh && P.veh.type !== 'boat' && Math.abs(P.veh.speed) > 6 && Math.hypot(q[0] - P.x, q[1] - P.z) < 2.2) knockDown(p);
    });
    if (P.wanted === 0 && chasers.length) { chasers.forEach((c) => { const i = vehicles.indexOf(c); if (i >= 0) vehicles.splice(i, 1); }); chasers.length = 0; }
    chasers.forEach((c) => {
      if (P.veh === c || c.dead) return;
      const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
      if (c.parked) { if (d > 90) { c.parked = false; cops.forEach((k) => { if (k.car === c && !k.dead) k.gone = true; }); } return; }
      if (c.heavy) c.tur = angLerp(c.tur || 0, want - c.yaw, dt * 1.6);
      if (c.heavy === 'tank') { c.yaw = angLerp(c.yaw, want, dt * 0.9); c.speed = lerp(c.speed, d > 30 ? 10 : 0, dt * 0.8); c.fireCd = (c.fireCd == null ? 3 : c.fireCd) - dt;
        if (c.fireCd <= 0 && d < 80 && !P.inside) { c.fireCd = 4.5 + Math.random() * 2; const a = c.yaw + c.tur, f0 = fwd(a), gy = (c.vy || 0) + 2.9; fireShell(c.x + f0[0] * 5, gy, c.z + f0[1] * 5, P.x + (Math.random() - 0.5) * 6, P.y + 0.3, P.z + (Math.random() - 0.5) * 6, 'shell'); } }
      else { c.yaw = angLerp(c.yaw, want, dt * 2.2); c.speed = lerp(c.speed, d > 14 ? (c.heavy ? 17 : 22) : 0, dt * 1.6); }
      const f = fwd(c.yaw), nx = c.x + f[0] * c.speed * dt, nz = c.z + f[1] * c.speed * dt;
      if (W.isLand(nx, nz) && !W.blocked(nx, nz, 1.2)) { c.x = nx; c.z = nz; } else { c.yaw += 3.6 * dt; c.speed *= 0.5; }
      if (d > 160) { const a = Math.random() * 6.28; c.x = P.x + Math.cos(a) * 60; c.z = P.z + Math.sin(a) * 60; if (!W.isLand(c.x, c.z)) { c.x = P.x - 40; c.z = P.z; } }
      // officers get out once the car has caught up
      if (d < 18 && c.speed < 3 && !P.inside && c.heavy !== 'tank') { c.parked = true; const s0 = [-f[1], f[0]], u = c.heavy === 'apc_swat' ? 'swat' : c.heavy ? 'army' : null; spawnCop(c.x + s0[0] * 1.9, c.z + s0[1] * 1.9, c, u); spawnCop(c.x - s0[0] * 1.9, c.z - s0[1] * 1.9, c, u); if (u) spawnCop(c.x - f[0] * 4.5, c.z - f[1] * 4.5, c, u); }
    });
    heavyStep(dt); nadeStep(dt); featStep(dt);
    // police officers on foot
    let seenNow = false; const roofCol = P.roof ? P.roof.col : null;
    cops.forEach((c) => {
      if (c.dead) { c.dead -= dt; c.fallT += dt; return; }
      c.barT -= dt; const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz) || 0.01;
      const los = !P.inside && W.rayWall(c.x, c.z, dx / d, dz / d, d, roofCol) >= d - 0.6;
      if (los && d < 55) seenNow = true;
      c.yaw = angLerp(c.yaw, Math.atan2(dx, dz), Math.min(1, dt * 6));
      const shoot = (P.wanted >= 2 || c.unit) && los && d < (c.unit ? 46 : 32) && d > 3.5 && !P.inside;
      c.aim = shoot;
      if (shoot && !c.wasAim) c.fireCd = Math.max(c.fireCd, 2.0 + Math.random() * 1.0); c.wasAim = shoot;
      if (shoot) { c.sp = 0; c.fireCd -= dt; if (c.fireCd <= 0) { c.fireCd = c.unit ? 1.1 + Math.random() * 0.8 : 2.4 + Math.random() * 1.4; const gy = W.groundY(c.x, c.z);
          tracers.push({ x: c.x, y: gy + 1.4, z: c.z, yaw: Math.atan2(dx, dz), pitch: Math.atan2((P.y + 1.2) - (gy + 1.4), d), len: d, t: 0.06 }); SND.shot(c.unit ? 'rifle' : 'pistol', Math.hypot(c.x - cam.eye[0], c.z - cam.eye[2]));
          const chance = 0.2 - (P.moveSp > 5 ? 0.16 : P.moveSp > 0 ? 0.07 : 0) - (P.veh ? 0.1 : 0) - (P.roof ? 0.12 : 0) - d / 120;
          if (Math.random() < chance + (c.unit ? 0.06 : 0)) { if (P.veh) damageVeh(P.veh, c.unit ? 8 : 5); else { P.hp -= c.unit ? 7 : 4; P.hurtT = 0.3; } } } }
      else if (!P.inside && d > 1.4) { const sp = d > 6 ? 5.4 : 3, nx = c.x + dx / d * sp * dt, nz = c.z + dz / d * sp * dt;
        if (!W.blocked(nx, c.z, 0.35)) c.x = nx; if (!W.blocked(c.x, nz, 0.35)) c.z = nz; c.walk += dt * (sp > 4 ? 9.5 : 7); c.sp = sp; }
      else c.sp = 0;
      if (d < 1.8 && !P.veh && !P.inside && P.wanted > 0) P.bustT += dt * (P.wanted === 1 ? 1.4 : 0.7);
    });
    if (!cops.some((c) => !c.dead && Math.hypot(c.x - P.x, c.z - P.z) < 2.2)) P.bustT = Math.max(0, P.bustT - dt);
    if (P.bustT > 2.2 && !GOD()) { P.bustT = 0; caught('BUSTED'); }
    cops = cops.filter((c) => !c.gone && (c.dead > 0 || (c.hp > 0 && (P.wanted > 0 || Math.hypot(c.x - P.x, c.z - P.z) < 30)) && Math.hypot(c.x - P.x, c.z - P.z) < 170));
    if (P.wanted === 0) cops = cops.filter((c) => c.dead > 0);
    // witnesses phone it in; police lose you if you stay out of sight
    reports.forEach((r) => { if (r.w.dead > 0) r.done = true; else { r.t -= dt; if (r.t <= 0) { r.done = true; addWanted(r.n); toast('Someone called the police!'); } } }); reports = reports.filter((r) => !r.done);
    if (P.wanted > 0) {
      chasers.forEach((c) => { if (!c.parked && Math.hypot(c.x - P.x, c.z - P.z) < 30 && !P.inside) seenNow = true; }); if (!P.inside && air.some((a) => !a.down && !a.leave && Math.hypot(a.x - P.x, a.z - P.z) < 75)) seenNow = true;
      seen = seenNow; if (seen) { lastSeen = [P.x, P.z]; unseenT = 0; }
      else { unseenT += dt; const out = Math.hypot(P.x - lastSeen[0], P.z - lastSeen[1]) > 45 + P.wanted * 15, need = out ? 7 + P.wanted * 3 : 14 + P.wanted * 5;
        if (unseenT > need) { P.wanted--; unseenT = 0; lastSeen = [P.x, P.z]; toast(P.wanted ? 'Police are losing you' : 'You lost the police'); if (P.wanted < chasers.length) { const c = chasers.pop(); const i = vehicles.indexOf(c); if (i >= 0 && P.veh !== c) vehicles.splice(i, 1); } } }
    }
    // burning cars, wrecks and particles
    vehicles.forEach((v) => {
      if (v.dead) { v.dead -= dt; if (Math.random() < dt * 8) spawnFx(v.dead > 18 ? 'fire' : 'smoke', v.x + (Math.random() - 0.5), 1.1, v.z + (Math.random() - 0.5), 1, 1.5, 1.6, 0.9); return; }
      if (v.hp < 50 && Math.random() < dt * (v.hp < 25 ? 10 : 4)) { const f = fwd(v.yaw); spawnFx(v.hp < 25 ? 'fire' : 'smoke', v.x + f[0] * 1.6, 1.0, v.z + f[1] * 1.6, 1, 1.2, 1.3, v.hp < 25 ? 0.6 : 0.8); }
      if (v.hp < 25) damageVeh(v, dt * 3);
    });
    for (let i = vehicles.length - 1; i >= 0; i--) { const v = vehicles[i]; if (v.dead !== undefined && v.dead !== false && v.dead <= 0 && v.hp <= 0) { vehicles.splice(i, 1); const ci = chasers.indexOf(v); if (ci >= 0) chasers.splice(ci, 1);
      if (v.cruise !== undefined) { const c = addVeh('car', carCols[i % carCols.length], 0, 0, 0, { ai: true, pi: -1, pj: -1, ni: Math.floor(Math.random() * COLX.length), nj: Math.floor(Math.random() * ROWZ.length), cruise: 9 + Math.random() * 5 }); nextNode(c); } } }
    fx.forEach((p) => { p.t -= dt; if (p.kind === 'smoke') { p.vy = Math.min(p.vy + dt * 0.6, 2.2); p.s += dt * 0.9; } else if (p.kind === 'fire') { p.vy += dt * 1.5; p.s *= 1 - dt * 0.9; } else p.vy -= 9.8 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; } }); fx = fx.filter((p) => p.t > 0);
    vFireCd -= dt; if (hold.bVFire && P.veh) vehFire(); recoil = Math.max(0, recoil - dt * 0.25); spread = Math.max(0, spread - dt * 0.12); shake = Math.max(0, shake - dt); boomT -= dt;
    weatherStep(dt);
    armorStep(); if (GOD()) { P.hp = Math.max(P.hp, 100); P.bustT = 0; }
    if (P.hp <= 0) caught('WASTED');
    if (P.wanted === 0 && P.hp < 100) P.hp = Math.min(100, P.hp + dt * 5);
    P.hurtT -= dt;
    // camera: follow, over-the-shoulder when aiming, through the scope with the sniper
    if (P.veh && look.id === null) camYaw = angLerp(camYaw, P.veh.yaw, dt * 2.5);
    const cf = fwd(camYaw), cr = [-cf[1], cf[0]], cp = Math.cos(camPitch), spp = Math.sin(camPitch);
    const tx = P.x, tz = P.z, ty = P.veh ? (P.veh.vy != null ? P.veh.vy + (P.veh.type === 'boat' ? 0.5 : 0) : 0) : P.y;
    let dist = P.veh ? (P.veh.heavy === 'airliner' ? [48, 64, 26][camMode] : P.veh.air ? [P.veh.air === 'jet' ? 24 : 19, 32, 11][camMode] : P.veh.heavy ? [13, 19, 7][camMode] : [P.veh.type === 'boat' ? 11 : 8.5, 14, 4.6][camMode]) : 6.2, h = P.veh ? (P.veh.heavy === 'airliner' ? [12, 16, 8][camMode] : P.veh.air || P.veh.heavy ? [5, 8, 3][camMode] : [2.5, 4.2, 1.8][camMode]) : 1.9, side = 0, fov = 1.0;
    if (scoped()) { dist = -0.3; h = 1.66; fov = 0.22; } else if (P.aiming) { dist = 2.6; h = 1.7; side = 0.75; fov = 0.8; } else if (footCam()) { dist = 4.6; h = 1.78; side = 0.62; fov = 0.95; }
    const place = (dd) => [tx - cf[0] * dd * cp + cr[0] * side, ty + h + dd * spp, tz - cf[1] * dd * cp + cr[1] * side];
    if (P.inside) { dist = Math.min(dist, 4.2); }
    let E = place(dist); if (!P.inside && !P.roof) for (let k = 0; k < 6 && dist > 0 && W.blocked(E[0], E[2], 0.3); k++) { dist *= 0.7; E = place(dist); }
    if (P.inside) { const r = roomOf(P.inside); E[0] = clamp(E[0], r.ox - W.ROOM.w / 2 + 0.5, r.ox + W.ROOM.w / 2 - 0.5); E[2] = clamp(E[2], r.oz - W.ROOM.d / 2 + 0.5, r.oz + W.ROOM.d / 2 - 0.5); E[1] = Math.min(E[1], W.ROOM.h - 0.4); } else E[1] = Math.max(E[1], W.terrainY(E[0], E[2]) + 0.7);
    if (drunkT > 0) { const k = Math.min(1, drunkT / 4); E[0] += Math.sin(time * 1.3) * 0.5 * k; E[1] += Math.sin(time * 0.9) * 0.25 * k; }
    const snap = P.aiming ? Math.min(1, dt * 18) : footCam() ? Math.min(1, dt * 14) : Math.min(1, dt * 9);
    cam.eye = [lerp(cam.eye[0], E[0], snap), Math.max(0.4, lerp(cam.eye[1], E[1], snap)), lerp(cam.eye[2], E[2], snap)];
    cam.at = P.aiming || footCam() ? [cam.eye[0] + cf[0] * 10 * cp, cam.eye[1] - spp * 10, cam.eye[2] + cf[1] * 10 * cp] : [tx + cf[0] * 4, ty + h - 0.15 - spp * 3, tz + cf[1] * 4];
    cam.fov = scoped() ? fov : lerp(cam.fov, fov, Math.min(1, dt * 10));
    if (recoil > 0 && (P.aiming || footCam())) { cam.at[1] += recoil * 10; } if (shake > 0) { const k = shake * 0.35; cam.eye = cam.eye.map((v) => v + (Math.random() - 0.5) * k); }
    if (swT > 0) { const up = swT > 0.75 ? (1.5 - swT) / 0.75 : swT / 0.75, cx = swT > 0.75 ? swFrom[0] : P.x, cz = swT > 0.75 ? swFrom[1] : P.z, e2 = up * up * (3 - 2 * up);
      cam.eye = [cx, 2 + e2 * 120, cz + 6 + e2 * 20]; cam.at = [cx, 0, cz]; cam.fov = 0.9; }
    if (ovr) { cam.eye = ovr[0]; cam.at = ovr[1]; cam.far = ovr[2]; cam.fov = 0.9; cam.fogK = ovr[3] || 1; } else { cam.far = GFX[CFG.gfx].far; cam.fogK = 1; }
    if (wardOpen) { const f = fwd(P.yaw), rt = [Math.cos(P.yaw), -Math.sin(P.yaw)]; cam.eye = [P.x + f[0] * 3 + rt[0] * 0.5, 1.35, P.z + f[1] * 3 + rt[1] * 0.5]; cam.at = [P.x + rt[0] * 0.75, 1.05, P.z + rt[1] * 0.75]; cam.fov = 0.75; }
    hour = (hour + dt / 40) % 24; if (Math.floor(time * 4) !== Math.floor((time - dt) * 4)) applyEnv();
    sndT -= dt; if (sndT <= 0) { sndT = 0.3; shore = shoreDist(P.x, P.z); }
    if (window.NCRoads) NCRoads.wet = lerp(NCRoads.wet, !P.inside && wx[1] > 0.05 ? 1 : 0, Math.min(1, dt * 0.25));
    let sir = 0; chasers.forEach((c) => { sir = Math.max(sir, 1 - Math.hypot(c.x - P.x, c.z - P.z) / 90); }); vehicles.forEach((v) => { if (v.kit && v.kit.flash && v.ai && !v.dead) sir = Math.max(sir, 0.7 * (1 - Math.hypot(v.x - P.x, v.z - P.z) / 60)); });
    SND.update({ shore, land: W.isLand(P.x, P.z), veh: P.veh ? P.veh.type : null, speed: P.veh ? P.veh.speed : 0, gas: P.veh && P.veh.gas, swim: P.mode === 'swim', siren: sir, rain: P.inside ? wx[1] * 0.3 : wx[1] });
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }
    tracers.forEach((t) => { t.t -= dt; }); tracers = tracers.filter((t) => t.t > 0);
    blood.forEach((b) => { b.t -= dt; const gy = W.groundY(b.x, b.z) + 0.02; if (b.y > gy) { b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y = Math.max(gy, b.y + b.vy * dt); b.z += b.vz * dt; } b.flat = b.y <= gy + 0.001; }); blood = blood.filter((b) => b.t > 0); if (blood.length > 160) blood.splice(0, blood.length - 160);
  }

  // ===================== Build A: damage, police on foot, witnesses, search, interiors, roofs, weather =====================
  if (window.KMTICK) await KMTICK(80, 'Furnishing the buildings');
  const interiors = W.buildInteriors(R);
  const fxMesh = {}; [['spark', '#FFD24A', 1.0, 0.05], ['fire', '#FF7A1A', 1.0, 0.35], ['smoke', '#4A4650', 0, 0.45], ['debris', '#1A1614', 0, 0.12]].forEach((q) => { const m = new K.Mesh(); m.ball(0, 0, 0, q[3], q[1], q[2], 1, 5); fxMesh[q[0]] = R.add(m, null, true); });
  const wreckMesh = W.carMesh(R, '#1E1A18', { type: 'sedan' });
  const copLooks = [W.humanMeshes(R, { build: 'athletic', top: 'tee', shirt: '#1E3A7A', pants: '#14203A', skin: '#C98B62', hair: '#1E120A', hairStyle: 'short', cap: '#14203A', shoes: '#111111', collar: '#1E3A7A' }),
    W.humanMeshes(R, { female: true, build: 'woman', top: 'tee', shirt: '#1E3A7A', pants: '#14203A', skin: '#8A5838', hair: '#0A0604', hairStyle: 'short', ponytail: true, cap: '#14203A', shoes: '#111111', collar: '#1E3A7A' })];
  copLooks.forEach((c) => { c.guns = guns; });
  let fx = [], cops = [], reports = [], seen = false, lastSeen = [0, 0], unseenT = 0, shake = 0, boomT = 0, waypoint = null, recoil = 0, spread = 0;
  const DMG = { pistol: 34, smg: 24, shotgun: 20, rifle: 38, sniper: 150 }; const gDmg = (wp) => DMG[wp.id] * ((selGun(wp.id) || {}).dmg || 1);
  // every particle is its own draw call: cap them, or crash sparks at top speed / a long 6-star fight pile up hundreds and the phone freezes
  const FX_MAX = 140, spawnFx = (kind, x, y, z, n, spd, life, s) => { n = Math.min(n, FX_MAX - fx.length); for (let k = 0; k < n; k++) fx.push({ kind, x, y, z, vx: (Math.random() - 0.5) * spd, vy: (kind === 'smoke' || kind === 'fire' ? 0.6 + Math.random() : Math.random()) * spd * 0.7, vz: (Math.random() - 0.5) * spd, t: life * (0.6 + Math.random() * 0.4), life, s: s * (0.7 + Math.random() * 0.6) }); if (fx.length > 420) fx.splice(0, fx.length - 420); };
  const copsNear = (r) => cops.some((c) => !c.dead && Math.hypot(c.x - P.x, c.z - P.z) < r) || chasers.some((c) => Math.hypot(c.x - P.x, c.z - P.z) < r * 0.8);
  // a crime only counts when someone sees it: police at once, a passer-by phones it in a few seconds later
  function crime(n, x, z) {
    if (P.wanted > 0 || copsNear(45)) { addWanted(n); return; }
    let w = null; people.forEach((p) => { if (w || p.dead > 0) return; const q = personPos(p); if (Math.hypot(q[0] - x, q[1] - z) < 28) w = p; });
    if (w) { const r = reports.find((q) => q.w === w); if (r) r.n = Math.max(r.n, n); else reports.push({ n, t: 3 + Math.random() * 4, w }); w.panic = 9; }
  }
  const GOD = () => !!save.neon.god; let myVeh = null;
  function damageVeh(v, dmg, byPlayer) {
    if (v.dead) return; if (v === P.veh || v === myVeh) dmg *= GOD() ? 0 : 0.12; v.hp = (v.hp == null ? 100 : v.hp) - dmg;
    if (byPlayer && v !== P.veh) crime(1, v.x, v.z);
    if (v.ai && v.hp < 70) v.cruise = 0;
    if (v.hp <= 0) explodeVeh(v);
  }
  function explodeVeh(v) {
    v.dead = 30; v.hp = 0; v.speed = 0; v.ai = false; if (v.type === 'car') { v.mesh = wreckMesh; v.kit = null; }
    spawnFx('fire', v.x, 1, v.z, 46, 7, 1.4, 1.2); spawnFx('smoke', v.x, 1.5, v.z, 26, 4, 3.5, 1.4); spawnFx('debris', v.x, 1, v.z, 24, 14, 2.2, 1); spawnFx('spark', v.x, 1, v.z, 30, 16, 0.8, 1);
    SND.explode && SND.explode(Math.hypot(v.x - P.x, v.z - P.z)); vib(140); shake = 0.7; boomT = 0.25;
    people.forEach((p) => { if (p.dead > 0) return; const q = personPos(p); if (Math.hypot(q[0] - v.x, q[1] - v.z) < 7) { p.hitDir = Math.atan2(q[0] - v.x, q[1] - v.z); p.hp = 0; knockDown(p); } });
    cops.forEach((c) => { if (!c.dead && Math.hypot(c.x - v.x, c.z - v.z) < 7) killCop(c, Math.atan2(c.x - v.x, c.z - v.z)); });
    vehicles.forEach((o) => { if (o !== v && !o.dead && Math.hypot(o.x - v.x, o.z - v.z) < 6) setTimeout(() => damageVeh(o, 70), 250); });
    if (P.veh === v) { P.hp = 0; P.hurtT = 1; } else { const d = Math.hypot(P.x - v.x, P.z - v.z); if (d < 8) { P.hp -= (8 - d) * 12; P.hurtT = 0.6; } }
  }
  function spawnCop(x, z, car, unit) { cops.push({ unit: unit || null, x, z, yaw: 0, hp: unit === 'army' ? 200 : unit === 'swat' ? 160 : 100, walk: 0, fireCd: 1 + Math.random(), look: copLooks[cops.length % 3 === 2 ? 1 : 0], car, dead: 0, fallT: 0, barT: 0, sp: 0, aim: false }); }
  function killCop(c, dir) { c.dead = 20; c.fallT = 0; c.hp = 0; c.hitDir = dir; addWanted(c.byPlayer === false ? 0 : 2); SND.flesh(false, Math.hypot(c.x - P.x, c.z - P.z)); }
  // health bars over heads
  const ov = $('ov'), og = ov.getContext('2d');
  const doorMesh = (() => { const m = new K.Mesh(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; m.box(Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9, 0.32, 0.04, 0.14, '#FFD24A', 1.0, [0, -a, 0]); } m.cyl(0, 0, 0, 0.12, 0.02, 1.4, 6, '#FFD24A', 1.0); return R.add(m, null, true); })();
  function project(x, y, z) {
    const e = cam.eye, f = K.norm([cam.at[0] - e[0], cam.at[1] - e[1], cam.at[2] - e[2]]), r = K.norm([f[2], 0, -f[0]]), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const v = [x - e[0], y - e[1], z - e[2]], zz = v[0] * f[0] + v[1] * f[1] + v[2] * f[2]; if (zz < 0.5) return null;
    const th = Math.tan(cam.fov / 2), asp = innerWidth / innerHeight, sx = (v[0] * r[0] + v[1] * r[1] + v[2] * r[2]) / (zz * th * asp), sy = (v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) / (zz * th);
    return [(1 - sx) / 2 * innerWidth, (1 - sy) / 2 * innerHeight, zz];
  }
  function bar(x, y, z, hp, label) { const p = project(x, y, z); if (!p || p[2] > 60) return; const w = 46, h = 6; og.fillStyle = 'rgba(0,0,0,.6)'; og.fillRect(p[0] - w / 2 - 1, p[1] - 1, w + 2, h + 2); og.fillStyle = hp > 60 ? '#5CFF7A' : hp > 30 ? '#FFD24A' : '#FF4A4A'; og.fillRect(p[0] - w / 2, p[1], w * Math.max(0, hp) / 100, h); if (label) { og.font = '700 10px Inter, sans-serif'; og.textAlign = 'center'; og.fillStyle = '#9FC8FF'; og.fillText(label, p[0], p[1] - 3); } }
  // ---------- weather: sunny, cloudy, rain, storm, fog ----------
  const WX = { SUNNY: [0, 0, 0, 0], CLOUDY: [0.65, 0, 0.1, 0], RAIN: [0.85, 0.7, 0.25, 0], STORM: [1, 1, 0.35, 1], FOGGY: [0.5, 0, 1, 0], SNOW: [0.8, 0, 0.45, 0] }, WXI = { SUNNY: '☀', CLOUDY: '☁', RAIN: '☂', STORM: '⚡', FOGGY: '≋', SNOW: '❄' };
  let wxName = 'SUNNY', wx = [0, 0, 0, 0], wxNext = 13 + Math.random() * 3, rainDrops = [], lightT = 0, thunderT = 0;
  const SNOWY = () => wxName === 'SNOW' ? 1 : 0; let snowAmt = 0, frameDt = 0.016;
  // rain streaks and snowflakes on the 2D overlay - costs nothing in 3D and reads clearly on a phone
  function precip(og, w, h, dt) {
    const rn = wx[1], sn = snowAmt; const want = P.inside ? 0 : Math.round(rn * 150 + sn * 120);
    while (rainDrops.length > want) rainDrops.pop();
    while (rainDrops.length < want) rainDrops.push({ x: Math.random() * w, y: Math.random() * h, s: 0.5 + Math.random(), d: Math.random() * 6.28 });
    if (!rainDrops.length) return;
    const snowy = sn > rn;
    if (snowy) { og.fillStyle = 'rgba(255,255,255,.85)';
      rainDrops.forEach((q) => { q.d += dt * 1.4; q.y += (28 + q.s * 34) * dt; q.x += Math.sin(q.d) * 22 * dt; if (q.y > h) { q.y = -6; q.x = Math.random() * w; }
        og.beginPath(); og.arc(q.x, q.y, 1.1 + q.s * 1.7, 0, 6.2832); og.fill(); });
    } else { og.strokeStyle = 'rgba(190,215,255,.55)'; og.lineWidth = 1.3; og.beginPath();
      rainDrops.forEach((q) => { q.y += (620 + q.s * 420) * dt; q.x -= 90 * dt; if (q.y > h) { q.y = -20; q.x = Math.random() * w; }
        og.moveTo(q.x, q.y); og.lineTo(q.x + 3, q.y - 15 - q.s * 11); }); og.stroke(); }
  }
  function pickWeather() { const r = Math.random(); wxName = r < 0.34 ? 'SUNNY' : r < 0.55 ? 'CLOUDY' : r < 0.72 ? 'RAIN' : r < 0.83 ? 'STORM' : r < 0.92 ? 'SNOW' : 'FOGGY'; post('@neonweather', { SUNNY: 'Clear skies over Neon City ☀', CLOUDY: 'Clouds rolling in over the bay ☁', RAIN: 'Rain hitting the boulevard, drive slow ☂', STORM: 'Storm warning! Stay off the beach ⚡', FOGGY: 'Thick fog on the water this hour ≋', SNOW: 'Snow falling over the city ❄' }[wxName]); }
  function applyEnv() {
    R.setTime(hour); const e = R.env, c = wx[0], rn = wx[1], fg = wx[2], gr = (k, g) => { e[k] = e[k].map((v) => v + (g - v) * c * 0.75); };
    const g = 0.42 * (1 - (e.night || 0) * 0.42); ['top', 'mid', 'low', 'horizon', 'skyCol', 'fogCol'].forEach((k) => gr(k, g)); e.sunCol = e.sunCol.map((v) => v * (1 - c * 0.62));
    e.fogD = e.fogD * (1 + fg * 4 + rn * 1.2); e.bloom = e.bloom * (1 - c * 0.3); e.wet = Math.max(rn, e.wet0 || 0);
    if (snowAmt > 0.01) { const wht = (k, g) => { e[k] = e[k].map((v) => v + (g - v) * snowAmt * 0.45); };
      ['top', 'mid', 'low', 'horizon', 'skyCol', 'fogCol', 'gndCol'].forEach((k) => wht(k, 0.78 * (1 - (e.night || 0) * 0.7))); e.skyAmt = 1 - snowAmt * 0.8; }
  }
  function weatherStep(dt) {
    const tgt = WX[wxName]; for (let i = 0; i < 4; i++) wx[i] += (tgt[i] - wx[i]) * Math.min(1, dt * 0.15);
    snowAmt += (SNOWY() - snowAmt) * Math.min(1, dt * 0.15);
    if (hour >= wxNext && hour < wxNext + 0.5) { pickWeather(); wxNext = (hour + 3 + Math.random() * 3) % 24; }
    if (wx[3] > 0.5 && Math.random() < dt * 0.12) { lightT = 0.35; thunderT = 0.6 + Math.random() * 1.6; }
    if (thunderT > 0) { thunderT -= dt; if (thunderT <= 0 && SND.thunder) SND.thunder(); }
    lightT -= dt;
  }
  // ---------- buildings: doors, interiors, roofs ----------
  P.inside = null; P.roof = null;
  if (window.KMTICK) await KMTICK(84, 'Letting the animals out');
  // ---------- farm animals ----------
  const AM = W.animalMeshes(R), animals = [];
  const AK = (window.KM_ASSETS || {}).animals, ANM = {}; if (AK && window.NCSkin) Object.keys(AK).forEach((k) => { try { ANM[k] = NCSkin.load(R, AK[k]); } catch (e) { console.error('animal ' + k, e); } });
  const skinOf = (kind) => kind === 'sheep' ? (Math.random() < 0.3 ? 'ram' : 'sheep') : kind === 'goat' ? (Math.random() < 0.35 ? 'kid' : 'goat') : kind === 'cow' ? 'cow' : null;
  let anCount = 0, anCut = 75; const AN_MAX = 18;
  try { if (window.NCRoads) NCRoads.init(R, W); } catch (e) { console.error('roads', e); }
  try { if (window.NCKit) NCKit.init(R); } catch (e) { console.error('kit', e); }
  (W.DIST_PARK || []).forEach((p) => addVeh('car', p[3] === 'police' && POL ? POL[0] : p[3] && VK && NCVeh.has(p[3]) ? VK(p[3]) : carCols[0], p[0], p[1], p[2]));
  (W.HERDS || []).forEach((h) => { for (let k = 0; k < h[4]; k++) { const a = Math.random() * 6.28, r = Math.random() * h[3], A = W.ANIM[h[0]]; animals.push({ kind: h[0], A, skm: skinOf(h[0]), tint: 0.9 + Math.random() * 0.14, mesh: AM[h[0]][k % AM[h[0]].length], home: [h[1], h[2], h[3]], x: h[1] + Math.cos(a) * r, z: h[2] + Math.sin(a) * r, yaw: Math.random() * 6.28, tx: 0, tz: 0, wait: Math.random() * 4, walk: 0, hp: A.hp, dead: 0, panic: 0, barT: 0, sp: 0, voiceT: 2 + Math.random() * 12 }); } });
  const IN_ANIM = { cabin: [['hen', [1, 3.2], [3.5, 5]], ['hen', [2, 5.4], [4, 3.6]], ['hen', [0.5, 4.2], [2.6, 6]], ['goat', [7.2, 4.4], [7.8, 4.4]]], hut: [['hen', [-1, 5], [1, 4]], ['hen', [0, 6], [2, 5]], ['goat', [6.5, 2.6], [6.9, 3.4]]] };
  const inAnimals = {}; Object.keys(IN_ANIM).forEach((t) => { inAnimals[t] = IN_ANIM[t].map((q, i) => ({ kind: q[0], A: W.ANIM[q[0]], skm: skinOf(q[0]), tint: 1, mesh: AM[q[0]][i % AM[q[0]].length], a: q[1], b: q[2], yaw: 0, walk: 0, sp: 0, dead: 0 })); });
  function hurtAnimal(a, dmg, dir, bx, by, bz) { if (a.dead > 0) return; const gy = W.groundY(a.x, a.z), dd = Math.hypot(a.x - P.x, a.z - P.z);
    for (let k = 0; k < 12; k++) blood.push({ x: bx == null ? a.x : bx, y: by == null ? gy + a.A.h : by, z: bz == null ? a.z : bz, vx: Math.sin(dir) * 1.8 + (Math.random() - 0.5) * 2.2, vy: 0.6 + Math.random() * 1.8, vz: Math.cos(dir) * 1.8 + (Math.random() - 0.5) * 2.2, t: 6 + Math.random() * 3, s: 0.6 + Math.random() * 0.8 });
    a.hp -= dmg; a.barT = 3; hitT = 0.2; animals.forEach((o) => { if (Math.hypot(o.x - a.x, o.z - a.z) < 25) o.panic = 7; });
    if (a.hp <= 0) { a.hp = 0; a.dead = 40; a.fallT = 0; SND.animal(a.kind, 2, dd); } else SND.animal(a.kind, 1, dd); }
  function animalStep(dt) {
    animals.forEach((a) => { const d = Math.hypot(a.x - P.x, a.z - P.z); if (d > 240) return;
      if (a.dead > 0) { a.dead -= dt; a.fallT += dt; if (a.dead <= 0) { if (d > 70) { a.x = a.home[0]; a.z = a.home[1]; a.hp = a.A.hp; a.dead = 0; a.panic = 0; } else a.dead = 5; } return; }
      a.barT -= dt; a.panic -= dt; a.voiceT -= dt; if (a.voiceT <= 0) { a.voiceT = 7 + Math.random() * 14; if (d < 30) SND.animal(a.kind, 0, d); }
      let sp = 0;
      if (a.panic > 0) { const ax = a.x - P.x, az = a.z - P.z, al = Math.hypot(ax, az) || 1; a.tx = a.x + ax / al * 10; a.tz = a.z + az / al * 10; sp = a.A.sp * 3.2; }
      else if (a.wait > 0) a.wait -= dt;
      else if (!a.tx || Math.hypot(a.tx - a.x, a.tz - a.z) < 0.6) { const ang = Math.random() * 6.28, rr = Math.random() * a.home[2]; a.tx = a.home[0] + Math.cos(ang) * rr; a.tz = a.home[1] + Math.sin(ang) * rr; a.wait = 1 + Math.random() * 5; }
      else sp = a.A.sp;
      if (sp > 0) { a.yaw = angLerp(a.yaw, Math.atan2(a.tx - a.x, a.tz - a.z), Math.min(1, dt * 5)); const f = fwd(a.yaw), nx = a.x + f[0] * sp * dt, nz = a.z + f[1] * sp * dt; if (W.isLand(nx, nz) && !W.blocked(nx, nz, a.A.r * 0.5) && Math.hypot(nx - a.home[0], nz - a.home[1]) < a.home[2] + 25) { a.x = nx; a.z = nz; a.walk += dt * sp * 4; } else { a.tx = 0; a.wait = 0.4; } }
      a.sp = sp;
      if (P.veh && P.veh.type !== 'boat' && Math.abs(P.veh.speed) > 6 && Math.hypot(a.x - P.veh.x, a.z - P.veh.z) < a.A.r + 1.6) hurtAnimal(a, 999, Math.atan2(a.x - P.veh.x, a.z - P.veh.z));
    });
  }
  function drawKit(L, v, vy, pit) { const k = v.kit, sp = v.speed || 0, dtt = Math.max(drawDt, 1e-3), I4 = T(0, 0, 0);
    v.wspin = ((v.wspin || 0) + sp * dtt / (k.wheels[0] ? k.wheels[0].r : 0.35)) % 6.2832;
    const acc = (sp - (v.lsp == null ? sp : v.lsp)) / dtt; v.lsp = sp; v.susp = lerp(v.susp || 0, clamp(-acc * 0.0045, -0.045, 0.045), Math.min(1, dtt * 5));
    const yr = Math.atan2(Math.sin(v.yaw - (v.lyaw == null ? v.yaw : v.lyaw)), Math.cos(v.yaw - (v.lyaw == null ? v.yaw : v.lyaw))) / dtt; v.lyaw = v.yaw;
    const steer = v === P.veh ? (v.steer || 0) : clamp(-yr * 0.7, -1, 1), roll = clamp(steer * Math.abs(sp) / 28, -1, 1) * 0.03, bump = Math.abs(sp) > 1 ? Math.sin(time * 13 + v.x * 0.7) * 0.005 * Math.min(1, Math.abs(sp) / 15) : 0;
    const B = mul(T(v.x, vy, v.z), mul(Ry(v.yaw), Rx(-pit))), body = mul(B, mul(T(0, bump, 0), mul(Rx(v.susp), K.mat.Rz(roll))));
    L.push({ m: k.body, M: body }); const st = -steer * 0.42;
    k.wheels.forEach((w) => L.push({ m: w.m, M: mul(B, mul(T(w.c[0], w.c[1], w.c[2]), mul(w.f ? Ry(st) : I4, Rx(v.wspin)))) }));
    if (v === P.veh ? v.braking : acc < -3) L.push({ m: brakeMesh, M: mul(body, mul(T(0, Math.min(1.1, k.size[1] * 0.45), -k.hl - 0.01), S(k.hw * 2.1, 1, 1))), noShadow: true });
    if (k.flash && (v.chase || v.ai || v === P.veh) && Math.sin(time * 9) > 0 === true) L.push({ m: flashR, M: mul(body, T(0, k.size[1] + 0.01, k.hl * (k.key === 'firetruck' ? 0.55 : 0.05))), noShadow: true });
    else if (k.flash && (v.chase || v.ai || v === P.veh)) L.push({ m: flashB, M: mul(body, T(0, k.size[1] + 0.01, k.hl * (k.key === 'firetruck' ? 0.55 : 0.05))), noShadow: true }); }
  function drawAnimal(L, a, x, y, z) { const A = a.A, fall = a.dead > 0 ? Math.min(1, (a.fallT || 0) * 3) : 0, bob = a.sp > 0 ? Math.abs(Math.sin(a.walk)) * 0.03 : 0;
    const md = a.skm && ANM[a.skm]; if (md && anCount < AN_MAX && Math.hypot(x - cam.eye[0], z - cam.eye[2]) <= anCut) { anCount++;
      if (!a.inst) a.inst = NCSkin.instance(md, { tint: [a.tint, a.tint, a.tint * 0.98] });
      const run = a.sp > A.sp * 1.6, clip = fall ? 'idle' : run ? 'gallop' : a.sp > 0 ? 'walk' : ((Math.floor(time / 7 + (a.tint * 50)) % 3) ? 'graze' : 'idle');
      NCSkin.play(a.inst, clip, 0.3, fall ? 0 : run ? clamp(a.sp / (A.sp * 3), 0.7, 1.4) : a.sp > 0 ? clamp(a.sp / A.sp, 0.7, 1.4) : 1); NCSkin.update(a.inst, drawDt);
      NCSkin.push(a.inst, mul(T(x, y, z), mul(Ry(a.yaw), K.mat.Rz(fall * 1.45))));
      if (fall && a.fallT > 0.4) { const k = Math.min(1, a.fallT / 3) * A.r * 1.6; L.push({ m: AM.pool, M: mul(T(x, y + 0.01, z), S(k, 1, k)), noShadow: true }); } return; }
    const B = mul(T(x, y + bob, z), mul(Ry(a.yaw), K.mat.Rz(fall * 1.45))); L.push({ m: a.mesh, M: B });
    A.legs.forEach((lg, i) => { const sw = a.sp > 0 && !fall ? Math.sin(a.walk + ((i === 0 || i === 3) ? 0 : Math.PI)) * 0.5 : fall ? 0.5 : 0; L.push({ m: AM[a.kind + 'Leg'], M: mul(B, mul(T(lg[0], A.legH, lg[1]), Rx(sw))) }); });
    if (fall && a.fallT > 0.4) { const k = Math.min(1, a.fallT / 3) * A.r * 1.6; L.push({ m: AM.pool, M: mul(T(x, y + 0.01, z), S(k, 1, k)), noShadow: true }); } }
  // ---------- punch ----------
  let punchT = 0, punchHit = false, drunkT = 0;
  function punchTarget(needFront) { const f = fwd(P.yaw); let best = null, bd = needFront ? 2.4 : 2.8; const test = (x, z, o) => { const dx = x - P.x, dz = z - P.z, dl = Math.hypot(dx, dz); if (dl < bd && (!needFront || (dx * f[0] + dz * f[1]) / (dl || 1) > 0.1)) { bd = dl; best = Object.assign(o, { x, z }); } };
    people.forEach((p) => { if (p.dead > 0) return; const q = personPos(p); test(q[0], q[1], { p }); }); cops.forEach((c) => { if (!c.dead) test(c.x, c.z, { c }); }); animals.forEach((a) => { if (!(a.dead > 0)) test(a.x, a.z, { a }); }); return best; }
  function punch() { if (P.veh || P.mode !== 'foot' || punchT > 0 || P.inside) return; const t = punchTarget(false); if (t) P.yaw = Math.atan2(t.x - P.x, t.z - P.z); P.aiming = false; punchT = 0.42; punchHit = false; SND.whoosh(); }
  function punchStep(dt) { if (punchT <= 0) return; punchT -= dt; if (punchHit || punchT > 0.26) return; punchHit = true; const t = punchTarget(true); if (!t) return; SND.punch(); vib(25); const dir = P.yaw, pw = (1 + (save.neon.fit || 0) * 0.06) * (GS.knife ? 2.4 : 1); if (GS.knife) SND.flesh && SND.flesh(false, 1);
    if (t.p) { const p = t.p; p.hp -= 34 * pw; p.barT = 3; p.hitDir = dir; for (let k = 0; k < 5; k++) blood.push({ x: t.x, y: W.groundY(t.x, t.z) + 1.55, z: t.z, vx: Math.sin(dir) * 1.5 + (Math.random() - 0.5), vy: 0.8 + Math.random(), vz: Math.cos(dir) * 1.5 + (Math.random() - 0.5), t: 5, s: 0.5 }); if (p.hp <= 0) knockDown(p); else { p.stag = 0.4; crime(1, t.x, t.z); angry(p); } }
    else if (t.c) { t.c.hp -= 25 * pw; t.c.barT = 4; if (t.c.hp <= 0) killCop(t.c, dir); else addWanted(P.wanted < 1 ? 1 : 0); }
    else if (t.a) hurtAnimal(t.a, 30 * pw, dir); }
  // ---------- take a car from its driver ----------
  const runners = [], resCache = {};
  function nearAICar() { if (P.veh || P.inside || P.roof || P.mode !== 'foot') return null; let best = null, bd = 4.4; vehicles.forEach((v) => { if (!v.ai || v.type !== 'car' || v.racer || v.dead) return; const d = Math.hypot(v.x - P.x, v.z - P.z); if (d < bd) { bd = d; best = v; } }); return best; }
  function jack(v) { const f = fwd(v.yaw), side = [-f[1], f[0]], rx = v.x + side[0] * 2.1, rz = v.z + side[1] * 2.1, cop = v.kit ? v.kit.police : v.mesh === meshes.police;
    runners.push({ x: rx, z: rz, yaw: Math.atan2(side[0], side[1]), t: 0, look: cop ? copLooks[0] : looks[Math.floor(Math.random() * looks.length)], walk: 0 });
    const ci = chasers.indexOf(v); if (ci >= 0) chasers.splice(ci, 1);
    v.ai = false; v.route = null; v.chase = false; v.speed = 0; v.y = undefined; P.veh = v; P.mode = v.type; v.lean = 0; P.aiming = false; vib(40); SND.crash(0.35); toast(cop ? 'POLICE CAR TAKEN!' : 'CAR TAKEN'); crime(cop ? 3 : 2, v.x, v.z); }
  function runnerStep(dt) { for (let i = runners.length - 1; i >= 0; i--) { const r = runners[i]; r.t += dt; if (r.t > 1.3) { r.yaw = angLerp(r.yaw, Math.atan2(r.x - P.x, r.z - P.z), dt * 4); const f = fwd(r.yaw), nx = r.x + f[0] * 5 * dt, nz = r.z + f[1] * 5 * dt; if (!W.blocked(nx, nz, 0.4) && W.isLand(nx, nz)) { r.x = nx; r.z = nz; } r.walk += dt * 9.5; } if (r.t > 14) runners.splice(i, 1); } }
  // ---------- cash dropped by people ----------
  const cash = [], cashMesh = (() => { const m = new K.Mesh(); m.box(0, 0, 0, 0.34, 0.18, 0.2, '#2E9A4A'); m.box(0, 0.18, 0, 0.3, 0.02, 0.16, '#7CFF9A', 0.6); return R.add(m, null, true); })();
  function cashStep(dt) { for (let i = cash.length - 1; i >= 0; i--) { const c = cash[i]; c.t -= dt; if (c.t <= 0) { cash.splice(i, 1); continue; } if (!P.veh && Math.hypot(c.x - P.x, c.z - P.z) < 1.4) { save.neon.money += c.amt; persist(); SND.cash(); toast('+$' + c.amt); cash.splice(i, 1); } } }
  // ---------- airport traffic: one plane lands, then takes off ----------
  const PL = W.planeMesh(R), plane = { x: 0, y: 0, pitch: 0, on: false, gear: true };
  function planeStep() { const c = time % 80; let x, y = 0, pitch = 0, on = true;
    if (c < 40) { const t = c; if (t < 10) x = -1075; else { const s = t - 10; x = s < 14.2 ? -1075 + 3 * s * s : -1075 + 605 + 85 * (s - 14.2); } if (x > -848) { y = (x + 848) * 0.17; pitch = 0.17; } if (x > 1600) on = false; }
    else { const t = c - 40; if (t < 22) { x = -2600 + 70 * t; y = (-1060 - x) * 0.052; pitch = -0.05; } else if (t < 29.8) { const u = t - 22; x = -1060 + 70 * u - 4.5 * u * u; } else x = -789; if (t > 38) on = false; }
    plane.x = x; plane.y = y; plane.pitch = pitch; plane.on = on; plane.gear = y < 60; }
  // ---------- venues ----------
  const VEN = {}; (W.VENUES || []).forEach((v) => { VEN[v.type] = v; });
  let sprayCd = 0, radio = 0; const STATIONS = [null, 'neon', 'beach', 'desi'], ST_NAME = ['RADIO OFF', 'NEON FM - synthwave', 'BEACH FM - island vibes', 'DESI BEATS - dhol'];
  function venueAct(k) { const m = save.neon, pay = (n) => { if (m.money < n) { toast('NOT ENOUGH CASH'); return false; } m.money -= n; persist(); SND.cash(); return true; };
    if (k === 'HEAL $50') { if (pay(50)) { P.hp = 100; toast('HEALTH FULL'); } }
    else if (k === 'GUN STORE') openGuns(true);
    else if (k === 'AMMO $100') { if (pay(100)) { P.ammo = WEAPONS.map((w) => w.clip); P.spare = WEAPONS.map((w) => w.clip * 6); toast('AMMO FULL'); } }
    else if (k === 'WARDROBE') openWard(true);
    else if (k === 'WORK OUT') { m.fit = Math.min(10, (m.fit || 0) + 1); persist(); P.hp = 100; toast('FITNESS ' + m.fit + '/10 - stronger punches'); }
    else if (k === 'DRINK $5') { if (pay(5)) { drunkT = 15; toast('CHEERS!'); } }
    else if (k === 'DANCE') { P.danceT = 8; toast('DANCE!'); } }
  // ---------- settings: graphics, frame rate, sensitivity, aim assist, auto smooth ----------
  const CFG = Object.assign({ gfx: 2, fps: 45, sens: 100, aim: 100, assist: 1, auto: 1 }, save.neon.cfg || {}); save.neon.cfg = CFG;
  const GFX = [{ dpr: 1.0, sh: false, far: 220, ppl: 60 }, { dpr: 1.3, sh: true, far: 260, ppl: 80 }, { dpr: 1.7, sh: true, far: 300, ppl: 100 }, { dpr: 2.0, sh: true, far: 360, ppl: 120 }];
  let autoDpr = 0, slowT = 0, frameT = 0.016;
  function applyGfx() { const g = GFX[CFG.gfx]; R.maxDpr = Math.max(0.8, g.dpr - autoDpr); R.noShadows = !g.sh; R.resize(); }
  function aimAssist(dt) { if (!CFG.assist || P.veh || !(P.aiming || fireCd > -0.5)) return; const hipK = P.aiming ? 1 : 0.6; const f0 = fwd(camYaw); let best = null, bs = Math.cos(0.12);
    const test = (x, y, z) => { const dx = x - P.x, dz = z - P.z, dl = Math.hypot(dx, dz); if (dl < 1 || dl > 70) return; const c = (dx * f0[0] + dz * f0[1]) / dl; if (c > bs) { bs = c; best = [x, y, z, dl]; } };
    cops.forEach((c) => { if (!c.dead) test(c.x, W.groundY(c.x, c.z) + 1.3, c.z); }); people.forEach((p) => { if (p.dead > 0) return; const q = personPos(p); test(q[0], W.groundY(q[0], q[1]) + 1.3, q[1]); });
    if (!best) return; const ty = Math.atan2(best[0] - P.x, best[2] - P.z), tp = -Math.atan2(best[1] - (P.y + 1.6), best[3]); camYaw = angLerp(camYaw, ty, Math.min(1, dt * 2.2 * hipK)); camPitch = lerp(camPitch, clamp(tp, -0.45, 0.6), Math.min(1, dt * 1.6 * hipK)); }
  function setUI() { const al = $('achL'); if (al && W.ACH_LIST) { const L = W.ACH_LIST(); $('achN').textContent = L.filter((a) => a[2]).length + ' / ' + L.length; al.innerHTML = L.map((a) => '<div class="arow' + (a[2] ? ' on' : '') + '"><span>' + (a[2] ? '★ ' : '☆ ') + a[0] + '</span><b>$' + a[1] + '</b></div>').join(''); } const segs = { sGfx: CFG.gfx, sFps: [30, 45, 60].indexOf(CFG.fps), sAssist: CFG.assist, sAuto: CFG.auto }; Object.keys(segs).forEach((id) => [...$(id).children].forEach((e, i) => e.classList.toggle('on', i === segs[id]))); $('sSens').value = CFG.sens; $('sAim').value = CFG.aim; }
  [['sGfx', (i) => { CFG.gfx = i; autoDpr = 0; applyGfx(); }], ['sFps', (i) => { CFG.fps = [30, 45, 60][i]; }], ['sAssist', (i) => { CFG.assist = i; }], ['sAuto', (i) => { CFG.auto = i; autoDpr = 0; applyGfx(); }]].forEach((q) => [...$(q[0]).children].forEach((e, i) => e.addEventListener('click', () => { q[1](i); persist(); setUI(); })));
  $('sSens').addEventListener('input', (e) => { CFG.sens = +e.target.value; persist(); }); $('sAim').addEventListener('input', (e) => { CFG.aim = +e.target.value; persist(); });
  $('bSet').addEventListener('click', () => { setUI(); $('setP').hidden = false; }); $('sClose').addEventListener('click', () => { $('setP').hidden = true; });
  applyGfx();
  function startRace() { if (race) return; const pb = addVeh('boat', meshes.boat, -387, -440, 0, {}); race = { t: -3.6, last: 4, pb, boats: [-399, -393, -381].map((x, i) => addVeh('boat', meshes.boat, x, -440, 0, { ai: true, racer: true, cruise: 19 + i * 1.3 + Math.random() * 1.6, ph: Math.random() * 6 })), done: 0, over: false, endT: 0, pos: 0 };
    riverBoats.forEach((v, i) => { v.x = -400 + i * 14; v.z = -520; v.speed = 0; }); P.veh = pb; P.mode = 'boat'; P.aiming = false; P.x = pb.x; P.z = pb.z; camYaw = 0; toast('BOAT RACE - beat 3 rivals to the south gate'); }
  function raceStep(dt) {
    riverBoats.forEach((v) => { if (race || v.dead) { v.speed = 0; return; } if (v.z < -470) { v.z = -440; v.x = -381; v.yaw = 0; } const dir = Math.cos(v.yaw) > 0 ? 1 : -1; v.speed = lerp(v.speed, v.cruise, dt); v.z += dir * v.speed * dt; v.x = lerp(v.x, dir > 0 ? -381 : -399, dt * 0.4); if (v.z > 705) v.yaw = Math.PI; if (v.z < -440) v.yaw = 0; });
    if (!race) return; race.t += dt; const pb = race.pb;
    if (race.t < 0) { pb.speed = 0; race.boats.forEach((b) => { b.speed = 0; }); const c = Math.ceil(-race.t); if (c !== race.last && c <= 3) { race.last = c; toast(String(c)); } return; }
    if (race.last !== 0) { race.last = 0; toast('GO!'); SND.horn(); }
    race.boats.forEach((b) => { if (b.fin) { b.speed = lerp(b.speed, 0, dt); b.z += b.speed * dt; return; } b.speed = lerp(b.speed, b.cruise * (0.93 + 0.07 * Math.sin(race.t * 0.8 + b.ph)), dt * 0.7); b.z += b.speed * dt; if (b.z > 720) { b.fin = true; race.done++; } });
    if (!race.over) { const pos = 1 + race.boats.filter((b) => b.z > pb.z).length; if (pos !== race.pos && race.t > 1) { race.pos = pos; toast('POSITION ' + pos + ' / 4'); }
      if (P.veh === pb && pb.z > 720) { const place = race.done + 1, reward = [1500, 700, 300, 0][place - 1]; race.over = true; race.endT = 6; save.neon.money += reward; persist(); toast(place === 1 ? 'YOU WON THE BOAT RACE!  +$' + reward : 'FINISHED #' + place + (reward ? '  +$' + reward : '')); }
      else if (P.veh !== pb || Math.abs(pb.x + 390) > 40) { race.over = true; race.endT = 2; toast('RACE CANCELLED'); } }
    else { race.endT -= dt; if (race.endT <= 0) { race.boats.forEach((b) => { const i = vehicles.indexOf(b); if (i >= 0) vehicles.splice(i, 1); }); race = null; } }
  }
  const nearDoor = () => { if (P.veh || P.inside || P.roof || P.mode !== 'foot') return null; for (const b of W.bldgs) { if (Math.abs(b.door[0] - P.x) < 2.6 && Math.abs(b.door[1] - P.z) < 2.2) return b; } return null; };
  const roomOf = (b) => { const t = P.suite ? 'room' : b.type, o = W.INT[t]; return { ox: o[0], oz: o[1], it: interiors[t] }; };
  function enterBldg(b) { SND.door && SND.door(true); const r = roomOf(b); P.inside = b; P.x = r.ox; P.z = r.oz + W.ROOM.d / 2 - 1.6; P.y = 0; P.yaw = Math.PI; camYaw = Math.PI; P.aiming = false; Q.x = P.x + 1.2; Q.z = P.z; toast({ hotel: 'HOTEL LOBBY', shop: 'STORE', home: 'HOME', hut: 'VILLAGE HOME', cabin: 'HILL HOME', club: 'NIGHT CLUB', bar: 'BAR', gym: 'GYM', hospital: 'HOSPITAL', gunshop: 'GUN SHOP', clothes: 'CLOTHES SHOP', terminal: 'AIRPORT TERMINAL' }[b.type] || 'OFFICE LOBBY'); }
  function exitBldg() { SND.door && SND.door(false); const b = P.inside || P.roof; P.suite = false; P.inside = null; P.roof = null; P.x = b.exit ? b.exit[0] : b.door[0]; P.z = b.exit ? b.exit[1] : b.door[1] + 0.8; P.y = W.groundY(P.x, P.z); P.yaw = b.exitYaw || 0; camYaw = P.yaw; Q.x = P.x + 1.4; Q.z = P.z + 0.6; }
  function toRoof() { const b = P.inside; P.suite = false; P.inside = null; P.roof = b; P.x = b.stairs[0]; P.z = b.stairs[1]; P.y = b.h; P.yaw = Math.PI; camYaw = Math.PI; toast('ROOF'); }
  function roofY(b, x, z) { let y = b.h; b.tops.forEach((t) => { if (x > t[0] && x < t[2] && z > t[1] && z < t[3]) y = Math.max(y, t[4]); }); return y; }
  function roomMove(nx, nz) { // keep the player inside the room / on the roof
    if (P.inside) { const r = roomOf(P.inside), hw = W.ROOM.w / 2 - 0.5, hd = W.ROOM.d / 2 - 0.5; nx = clamp(nx, r.ox - hw, r.ox + hw); nz = clamp(nz, r.oz - hd, r.oz + hd); if (r.it.cols.some((c) => nx - r.ox > c[0] - 0.35 && nx - r.ox < c[2] + 0.35 && nz - r.oz > c[1] - 0.35 && nz - r.oz < c[3] + 0.35)) return null; return [nx, nz]; }
    const b = P.roof; return [clamp(nx, b.cx - b.w / 2 + 0.6, b.cx + b.w / 2 - 0.6), clamp(nz, b.cz - b.d / 2 + 0.6, b.cz + b.d / 2 - 0.6)];
  }
  const spot = () => { // what the action button does where the player stands
    if (P.inside) { const r = roomOf(P.inside); if (P.suite) return Math.abs(P.x - r.ox) < 2.2 && P.z > r.oz + W.ROOM.d / 2 - 2.2 ? 'LOBBY' : null; { const q = W.VSPOT[P.inside.type]; if (q && Math.hypot(P.x - (r.ox + q[0]), P.z - (r.oz + q[1])) < 1.8) return q[2]; } if (P.inside.type === 'hotel' && Math.hypot(P.x - (r.ox + W.ROOM.w / 2 - 6.5), P.z - (r.oz - W.ROOM.d / 2 + 1)) < 2) return 'ROOM'; if (W.LIFT(P.inside) && Math.hypot(P.x - (r.ox + W.ROOM.w / 2 - 3), P.z - (r.oz - W.ROOM.d / 2 + 1)) < 2.2) return 'ROOF'; if (Math.abs(P.x - r.ox) < 2.2 && P.z > r.oz + W.ROOM.d / 2 - 2.2) return 'EXIT'; return null; }
    if (P.roof) { if (Math.hypot(P.x - P.roof.stairs[0], P.z - P.roof.stairs[1]) < 2.2) return 'DOWN'; return null; }
    if (!race && Math.hypot(P.x - W.RACE_DOCK[0], P.z - W.RACE_DOCK[1]) < 4) return 'RACE';
    return nearDoor() ? 'ENTER' : null;
  };

  // ---------- draw ----------
  function frame(now) { if (window.kmPaused) { last = now; return requestAnimationFrame(frame); } if (now - last < 1000 / CFG.fps - 3) return requestAnimationFrame(frame); const raw = (now - last) / 1000, rdt = Math.max(0, Math.min(0.05, raw)); last = now;
    frameT = lerp(frameT, Math.min(raw, 0.2), 0.05); if (CFG.auto) { if (frameT > 1.45 / CFG.fps) { slowT += raw; if (slowT > 3 && autoDpr < 0.9) { autoDpr += 0.15; slowT = 0; applyGfx(); } } else if (frameT < 1.1 / CFG.fps) { slowT -= raw; if (slowT < -12 && autoDpr > 0) { autoDpr = Math.max(0, autoDpr - 0.15); slowT = 0; applyGfx(); } } } const dt = rdt * (slow || stuntSlow > 0 ? 0.35 : 1); stuntSlow = Math.max(0, stuntSlow - rdt); frameDt = Math.min(0.05, rdt); try { meta(rdt); update(dt); draw(); hud(); } catch (e) { console.error(e); } requestAnimationFrame(frame); }
  function draw() { skCount = 0; anCount = 0;
    const L = [];
    if (!window.NCnoPeople) vehicles.forEach((v) => { if (Math.hypot(v.x - cam.eye[0], v.z - cam.eye[2]) >= 230) return; let vy, pit = 0; if (v.type === 'boat') vy = W.waterSurf(v.x, v.z) - 0.5 + Math.sin(time * 2 + v.x) * 0.06; else if (v.route || v.air) { vy = v.y; pit = v.pitch || 0; } else if (v.jy != null) { vy = v.jy; pit = v.jpit || 0; } else if (v.ramp) { vy = v.rampH; pit = Math.atan2(v.ramp.H, v.ramp.L); } else { const f = fwd(v.yaw), a = W.terrainY(v.x + f[0] * 1.8, v.z + f[1] * 1.8), b = W.terrainY(v.x - f[0] * 1.8, v.z - f[1] * 1.8); vy = (a + b) / 2; pit = Math.atan2(a - b, 3.6); } v.vy = vy; if (v.heavy && !v.dead && HK[v.heavy]) drawHeavy(L, v, vy, pit); else if (v.kit) drawKit(L, v, vy, pit); else L.push({ m: v.mesh, M: mul(T(v.x, vy, v.z), mul(Ry(v.yaw), mul(Rx(-pit), K.mat.Rz(v.lean || 0)))) }); });
    drawAir(L); drawFeat(L); if (nadeMesh) nades.forEach((n) => L.push({ m: nadeMesh, M: mul(T(n.x, n.y, n.z), mul(Ry(n.spin), Rx(n.spin * 0.7))) }));
    if (P.veh && P.veh.type === 'bike') { const v = P.veh, l2 = []; W.drawChar(l2, hero(), 0, 0, 0, 0, 0, 'ride', null, 0); const B = mul(T(v.x, v.vy || 0, v.z), mul(Ry(v.yaw), K.mat.Rz(v.lean || 0))); l2.forEach((d) => L.push({ m: d.m, M: mul(B, d.M), noShadow: d.noShadow })); }
    if (!P.veh && !scoped()) { const dance = P.danceT > 0, md = P.mode === 'swim' ? 'swim' : punchT > 0 ? 'aim' : dance ? 'walk' : P.aiming ? 'aim' : P.moveSp > 5 ? 'run' : P.moveSp > 0 ? 'walk' : 'idle'; heroLook(cur); const air = P.mode === 'foot' && P.y > W.groundY(P.x, P.z) + 0.35; let hc = 'idle', hs = 1; if (P.hp <= 0) hc = 'death'; else if (P.hurtT > 0.05 && !(P.moveSp > 0) && !P.aiming) hc = 'hit'; else if (punchT > 0) hc = 'punch'; else if (air) hc = 'jump'; else if ((P.aiming || fireCd > -0.25) && !(P.moveSp > 0)) hc = 'shoot'; else if (P.moveSp > 7) { hc = 'sprint'; hs = clamp(P.moveSp / 7.5, 0.8, 1.4); } else if (P.moveSp > 3.2) { hc = 'run'; hs = clamp(P.moveSp / 4.6, 0.8, 1.4); } else if (P.moveSp > 0) { hc = 'walk'; hs = Math.max(0.7, P.moveSp / 1.6); } else if (dance) hc = 'dance';
      if (!skDraw(L, heroSk[cur], P.x, P.y, P.z, P.yaw, hc, hs, punchT > 0 || dance || P.mode === 'swim' ? null : weapon().id, P.aiming ? camPitch * 0.9 : 0.05)) W.drawChar(L, hero(), P.x, P.y + (dance ? Math.abs(Math.sin(time * 7)) * 0.08 : 0), P.z, dance ? P.yaw + Math.sin(time * 2.2) * 1.4 : P.yaw, dance ? time * 7 : P.walk, md, punchT > 0 || dance ? null : weapon().id, P.aiming ? -camPitch : 0); }
    { const ds = []; animals.forEach((a) => { if (a.skm) { const d = Math.hypot(a.x - cam.eye[0], a.z - cam.eye[2]); if (d < 75) ds.push(d); } }); ds.sort((p, q) => p - q); anCut = ds.length > AN_MAX ? ds[AN_MAX - 1] : 75; }
    if (!P.inside) { animals.forEach((a) => { if (Math.abs(a.x - cam.eye[0]) < 120 && Math.abs(a.z - cam.eye[2]) < 120) drawAnimal(L, a, a.x, W.groundY(a.x, a.z), a.z); });
      runners.forEach((r) => { if (!r.inst) skFor(r, 'city'); if (!skDraw(L, r, r.x, W.groundY(r.x, r.z), r.z, r.yaw, r.t < 1.1 ? 'crouch' : 'run', 1.2)) W.drawChar(L, r.look, r.x, W.groundY(r.x, r.z), r.z, r.yaw, r.walk, r.t < 1.1 ? 'down' : 'run', null, 0, Math.min(1, r.t * 2) * (r.t < 1.1 ? 1 : 0)); });
      cash.forEach((c) => L.push({ m: cashMesh, M: mul(T(c.x, W.groundY(c.x, c.z) + 0.25 + Math.sin(time * 3) * 0.08, c.z), Ry(time * 2)) }));
      if (plane.on) { const M = mul(T(plane.x, 0.4 + 3.8 + plane.y, 701), mul(Ry(Math.PI / 2), Rx(-plane.pitch))); L.push({ m: PL.body, M }); if (plane.gear) L.push({ m: PL.gear, M }); }
      if (VEN.spray) L.push({ m: doorMesh, M: T(VEN.spray.mark[0], 0.05, VEN.spray.mark[1]), noShadow: true }); }
    if (P.inside && inAnimals[P.inside.type]) { const r = roomOf(P.inside); inAnimals[P.inside.type].forEach((a, i) => { const ph = time * 0.4 + i * 1.9, u = (Math.sin(ph) + 1) / 2; a.sp = Math.abs(Math.cos(ph)) > 0.3 ? 0.8 : 0; a.walk = time * 6; a.yaw = Math.atan2(a.b[0] - a.a[0], a.b[1] - a.a[1]) + (Math.cos(ph) < 0 ? Math.PI : 0); drawAnimal(L, a, r.ox + a.a[0] + (a.b[0] - a.a[0]) * u, 0, r.oz + a.a[1] + (a.b[1] - a.a[1]) * u); }); }
    if (!Q.veh && !Q.pass && !wardOpen) { heroLook(1 - cur); if (!skDraw(L, heroSk[1 - cur], Q.x, W.groundY(Q.x, Q.z), Q.z, Q.yaw, Q.sp > 3.2 ? 'run' : Q.sp > 0 ? 'walk' : 'idle', Q.sp > 3.2 ? clamp(Q.sp / 6.5, 0.8, 1.5) : Math.max(0.7, Q.sp / 1.6))) W.drawChar(L, heroM[1 - cur], Q.x, W.groundY(Q.x, Q.z), Q.z, Q.yaw, Q.walk, Q.sp > 5 ? 'run' : Q.sp > 0 ? 'walk' : 'idle', null, 0); }
    if (!window.NCnoPeople) people.map((p) => [p, personPos(p)]).map((a) => [a[0], a[1], Math.hypot(a[1][0] - cam.eye[0], a[1][1] - cam.eye[2])]).sort((a, b) => a[2] - b[2]).forEach(([p, q, dd]) => { if (dd >= GFX[CFG.gfx].ppl) return; const yw = p.dead > 0 && p.hitDir != null ? p.hitDir + Math.PI : q[2] + (p.dir < 0 ? Math.PI : 0); if (dd < 75 && skDraw(L, p, q[0], W.groundY(q[0], q[1]), q[1], yw, p.dead > 0 ? 'death' : p.panic > 0 ? 'run' : 'walk', p.dead > 0 ? 1 : p.panic > 0 ? 1.1 : (p.sp / 1.4) * (p.skSlow || 1))) return; W.drawChar(L, p.look, q[0], W.groundY(q[0], q[1]), q[1], p.dead > 0 && p.hitDir != null ? p.hitDir + Math.PI : q[2] + (p.dir < 0 ? Math.PI : 0), p.walk, p.dead > 0 ? 'down' : p.panic > 0 ? 'run' : 'walk', null, 0, p.dead > 0 ? (p.fallT || 0) / 0.7 : null); });
    people.forEach((p) => { if (p.dead > 0 && p.fallT > 0.5) { const q = personPos(p), yw = (p.hitDir != null ? p.hitDir : q[2]), sc = Math.max(0.3, Math.min(1, (p.fallT - 0.5) / 2.5) * 0.7 + 0.3); L.push({ m: poolMesh, M: mul(T(q[0] + Math.sin(yw) * 0.9, 0.16, q[1] + Math.cos(yw) * 0.9), S(sc, 1, sc)), noShadow: true }); } });
    blood.forEach((b) => L.push({ m: bloodMesh, M: mul(T(b.x, b.y, b.z), S(b.flat ? b.s * 1.4 : b.s, b.flat ? 0.2 : b.s, b.flat ? b.s * 1.4 : b.s)), noShadow: true }));
    if (mission.kind === 'shoot') targets.forEach((t) => { if (!t.hit) L.push({ m: targetMesh, M: mul(T(t.x, t.y + Math.sin(time * 2 + t.z) * 0.2, t.z), Ry(time)) }); });
    if (mission.kind === 'boat') rings.forEach((r) => { if (!r.done) L.push({ m: ringMesh, M: mul(T(r.x, 2.4, r.z), Ry(Math.atan2(r.x - 200, r.z + 80))) }); });
    if (marker) L.push({ m: beamMesh, M: T(marker[0], 0, marker[1]), noShadow: true });
    tracers.forEach((t) => L.push({ m: tracerMesh, M: mul(T(t.x, t.y, t.z), mul(Ry(t.yaw), mul(Rx(-t.pitch), S(1, 1, t.len)))), noShadow: true }));
    const hgM = heroSk[cur] && heroSk[cur].gunM && time - heroSk[cur].gunT < 0.2 ? heroSk[cur].gunM : null, mzl = hgM && ((selGun(weapon().id) || ((window.KM_ASSETS || {}).props3 || {})['gun_' + weapon().id]) || {}).muzzle;
    if (flashT > 0 && !scoped() && mzl) { const q = hgM; L.push({ m: flashMesh, M: T(q[0] * mzl[0] + q[4] * mzl[1] + q[8] * mzl[2] + q[12], q[1] * mzl[0] + q[5] * mzl[1] + q[9] * mzl[2] + q[13], q[2] * mzl[0] + q[6] * mzl[1] + q[10] * mzl[2] + q[14]), noShadow: true }); }
    else if (flashT > 0 && !scoped()) { const f = fwd(P.yaw); L.push({ m: flashMesh, M: T(P.x + f[0] * 0.95 - Math.cos(P.yaw) * 0.3, P.y + 1.45, P.z + f[1] * 0.95 + Math.sin(P.yaw) * 0.3), noShadow: true }); }
    if (P.inside) L.push({ m: roomOf(P.inside).it.mesh, M: T(0, 0, 0), noShadow: true });
    if (P.inside && W.RES[P.inside.type]) { const r = roomOf(P.inside), b = P.inside, set = LOOKS[b.region] || looks, base = Math.abs(Math.round(b.cx * 7 + b.cz * 3));
      (W.FANS[b.type] || []).forEach((f) => L.push({ m: interiors.fan.mesh, M: mul(T(r.ox + f[0], W.ROOM.h - 0.55, r.oz + f[1]), Ry(time * 9)), noShadow: true }));
      W.RES[b.type].forEach((lp, i) => { const ph = time * 0.32 + i * 2.1, u = (Math.sin(ph) + 1) / 2, a = lp[0], c = lp[1], mv = Math.abs(Math.cos(ph)) > 0.3;
        const rx = r.ox + a[0] + (c[0] - a[0]) * u, rz = r.oz + a[1] + (c[1] - a[1]) * u, ryw = Math.atan2(c[0] - a[0], c[1] - a[1]) + (Math.cos(ph) < 0 ? Math.PI : 0), rk = b.cx + ',' + b.cz + ',' + i; let re = resCache[rk]; if (!re) { re = resCache[rk] = {}; const st = SKL[b.region] || SKL.city; skFor(re, b.region, st[(base + i) % st.length]); }
        if (!skDraw(L, re, rx, 0, rz, ryw, b.type === 'club' && i < 6 ? 'dance' : b.type === 'bar' && !mv && i % 2 ? 'talk' : mv ? 'walk' : 'idle', b.type === 'club' ? 0.8 : 0.9)) W.drawChar(L, set[(base + i) % set.length], rx, 0, rz, ryw, time * 6, mv ? 'walk' : 'idle', null, 0); }); }
    if (!P.inside) W.bldgs.forEach((b) => { if (!b.doorP) return; const dx = b.doorP[0] - P.x, dz = b.doorP[2] - P.z, dd = dx * dx + dz * dz; if (dd > 1600) return; const ang = (1 - Math.max(0, Math.min(1, (Math.sqrt(dd) - 2.2) / 2.6))) * 1.5; L.push({ m: doorPanel, M: mul(T(b.doorP[0] - b.doorS[0] / 2, b.doorP[1], b.doorP[2]), mul(Ry(ang), S(b.doorS[0], b.doorS[1], 1))) }); });
    if (!P.inside) W.signals.forEach((sg) => { if (Math.abs(sg[0] - P.x) > 120 || Math.abs(sg[1] - P.z) > 120) return; const g = sigGreen(Math.abs(Math.cos(sg[2])) > 0.5); L.push({ m: g ? litG : litR, M: T(sg[0] + Math.sin(sg[2]) * 0.21, g ? 3.75 : 4.3, sg[1] + Math.cos(sg[2]) * 0.21), noShadow: true }); });
    if (!race && !P.inside && Math.hypot(P.x - W.RACE_DOCK[0], P.z - W.RACE_DOCK[1]) < 150) L.push({ m: doorMesh, M: T(W.RACE_DOCK[0], 0.2, W.RACE_DOCK[1]), noShadow: true });
    cops.forEach((c) => { if (Math.hypot(c.x - cam.eye[0], c.z - cam.eye[2]) > 120) return; const gy = W.groundY(c.x, c.z); if (!c.inst) skFor(c, c.unit || 'police'); if (skDraw(L, c, c.x, gy, c.z, c.dead ? (c.hitDir || 0) + Math.PI : c.yaw, c.dead ? 'death' : c.aim ? 'shoot' : c.sp > 4 ? 'run' : c.sp > 0 ? 'walk' : 'idle', c.sp > 4 ? 1.1 : 1, c.dead ? null : c.unit ? 'rifle' : 'pistol', 0.05)) return; W.drawChar(L, c.look, c.x, gy, c.z, c.dead ? (c.hitDir || 0) + Math.PI : c.yaw, c.walk, c.dead ? 'down' : c.aim ? 'aim' : c.sp > 4 ? 'run' : c.sp > 0 ? 'walk' : 'idle', c.dead ? null : 'pistol', 0, c.dead ? c.fallT / 0.7 : null); });
    fx.forEach((p) => { const k = p.kind === 'smoke' ? 1 : Math.max(0.2, p.t / p.life); L.push({ m: fxMesh[p.kind], M: mul(T(p.x, p.y, p.z), S(p.s * k, p.s * k, p.s * k)), noShadow: true }); });
    if (!P.veh && !P.inside && !P.roof) W.bldgs.forEach((b) => { if (Math.abs(b.door[0] - P.x) < 28 && Math.abs(b.door[1] - P.z) < 28) L.push({ m: doorMesh, M: mul(T(b.door[0], W.groundY(b.door[0], b.door[1]) + 0.02, b.door[1]), Ry(time)), noShadow: true }); });
    if (P.inside && P.inside.type === 'hotel' && !P.suite) { const r = roomOf(P.inside); L.push({ m: doorMesh, M: T(r.ox + W.ROOM.w / 2 - 6.5, 0.02, r.oz - W.ROOM.d / 2 + 1), noShadow: true }); }
    if (P.inside && !P.suite && W.LIFT(P.inside)) { const r = roomOf(P.inside); L.push({ m: doorMesh, M: T(r.ox + W.ROOM.w / 2 - 3, 0.02, r.oz - W.ROOM.d / 2 + 1), noShadow: true }); L.push({ m: doorMesh, M: T(r.ox, 0.02, r.oz + W.ROOM.d / 2 - 1.2), noShadow: true }); }
    if (P.roof) L.push({ m: doorMesh, M: T(P.roof.stairs[0], P.roof.h + 0.02, P.roof.stairs[1]), noShadow: true });
    if (waypoint && !P.inside) L.push({ m: beamMesh, M: T(waypoint[0], 0, waypoint[1]), noShadow: true });
    if (window.NCextra) window.NCextra(L);
    const cf = fwd(camYaw); cam.shadowAt = [P.x + cf[0] * 22, 0, P.z + cf[1] * 22];
    if (window.KM_CAM) { cam.eye = window.KM_CAM.eye.slice(); cam.at = window.KM_CAM.at.slice(); }
    R.render(cam, time, L);
  }
  const mm = $('mm').getContext('2d');
  function hud() {
    const wp = weapon();
    $('money').textContent = '$' + save.neon.money.toLocaleString('en-US');
    $('ammo').textContent = P.reload > 0 ? 'RELOAD' : P.ammo[P.wi] + ' / ∞'; const sg = selGun(wp.id), wn = sg ? sg.name : wp.name; $('wName').textContent = wn; $('bWeapName').textContent = wn;
    document.querySelectorAll('.gicon').forEach((g) => { g.style.display = g.dataset.g === wp.id ? 'block' : 'none'; });
    $('hp').style.width = Math.max(0, P.hp) + '%'; $('arm').style.width = Math.max(0, P.armor || 0) + '%'; $('hurt').style.opacity = P.hurtT > 0 ? 1 : 0;
    $('stars').innerHTML = [0, 1, 2, 3, 4, 5].map((i) => `<svg viewBox="0 0 24 24"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5L12 16.5 5.5 21l2-7.5L2 9h7z" fill="${i < P.wanted ? '#FFD24A' : 'rgba(0,0,0,.35)'}" stroke="${i < P.wanted ? '#7A4A00' : '#fff'}" stroke-width="1.3"/></svg>`).join('');
    const nv = nearVehicle(), act = $('bAct'); let sp1 = !P.veh && spot(); if (sp1 === 'ENTER' && nv) sp1 = null; const jk = !P.veh && !nv && !sp1 ? nearAICar() : null; act.style.display = P.veh || nv || sp1 || jk ? 'grid' : 'none'; act.textContent = P.veh ? 'GET OUT' : sp1 || (jk ? 'TAKE CAR' : 'GET IN');
    $('bNade').style.display = !P.veh && P.mode === 'foot' && !P.inside && GS.nades > 0 ? 'grid' : 'none'; $('bNadeN').textContent = GS.nades || 0;
    $('bPunch').style.display = !P.veh && P.mode === 'foot' && !P.inside && !P.roof && punchTarget(false) ? 'grid' : 'none';
    { const vh = $('vhp'); if (P.veh) { const hp = clamp(Math.round(P.veh.hp / (P.veh.hpMax || 100) * 100), 0, 100); vh.style.display = 'block'; vh.firstChild.textContent = (P.veh.heavy === 'airliner' ? 'PLANE ' : P.veh.air === 'jet' ? 'JET ' : P.veh.air ? 'HELI ' : P.veh.heavy === 'tank' ? 'TANK ' : P.veh.heavy ? 'ARMOUR ' : P.veh.type === 'boat' ? 'BOAT ' : P.veh.type === 'bike' ? 'BIKE ' : 'CAR ') + hp + '%' + (GOD() ? '' : ''); vh.lastChild.style.width = hp + '%'; vh.lastChild.style.background = hp > 60 ? '#3BFF7A' : hp > 30 ? '#FFD24A' : '#FF3B3B'; } else vh.style.display = 'none'; }
    $('hpNum').textContent = Math.max(0, Math.round(P.hp)) + (P.armor > 0 ? '  🛡' + Math.round(P.armor) : ''); $('wx').textContent = WXI[wxName] + ' ' + wxName; $('stars').style.opacity = P.wanted > 0 && !seen ? (Math.floor(time * 3) % 2 ? 0.35 : 1) : 1;
    $('search').style.display = P.wanted > 0 && !seen ? 'block' : 'none'; $('wpDist').style.display = waypoint ? 'block' : 'none'; if (waypoint) { const dd = Math.hypot(waypoint[0] - P.x, waypoint[1] - P.z); $('wpDist').textContent = 'WAYPOINT ' + Math.round(dd) + ' m'; if (dd < 8) waypoint = null; }
    overlay();
    $('speed').style.display = P.veh ? 'block' : 'none'; if (P.veh) $('speed').innerHTML = Math.round(Math.abs(P.veh.speed) * 3.6) + '<small>KM/H</small>';
    const onFoot = !P.veh && P.mode === 'foot';
    $('foc').style.width = (P.focus * 100) + '%'; $('bFocus').style.display = onFoot && P.aiming ? 'grid' : 'none'; $('bFocus').classList.toggle('on', slow); $('focusFx').style.opacity = slow ? 1 : 0;
    $('trHud').style.opacity = idleT > 6 ? 0.15 : 1; $('swFx').style.opacity = swT > 0 ? 1 : 0;
    $('av0').classList.toggle('on', cur === 0); $('av1').classList.toggle('on', cur === 1);
    document.querySelectorAll('.dbtn').forEach((b) => { b.style.display = P.veh ? 'grid' : 'none'; }); $('bHand').style.display = P.veh && P.veh.type !== 'boat' ? 'grid' : 'none';
    document.body.classList.toggle('driving', !!P.veh); $('joy').style.display = P.veh ? 'none' : 'block'; $('hint').style.display = P.veh || time > 8 ? 'none' : 'block'; if (P.veh) act.style.display = 'none';
    const hh = Math.floor(hour), mn = Math.floor((hour - hh) * 60); $('clock').textContent = String(hh).padStart(2, '0') + ':' + String(mn).padStart(2, '0');
    ['bFire', 'bFire2', 'bJump', 'bAim', 'bWeap'].forEach((id) => { $(id).style.display = onFoot ? 'grid' : 'none'; }); $('bVFire').style.display = P.veh && ARMED[P.veh.heavy] ? 'grid' : 'none';
    $('bUp').style.display = $('bDown').style.display = P.veh && P.veh.air ? 'grid' : 'none'; $('bFlyUp').style.display = $('bFlyDn').style.display = GOD() && !P.veh && !P.inside && P.mode === 'foot' ? 'grid' : 'none'; $('bHand').style.visibility = P.veh && P.veh.air ? 'hidden' : '';
    $('bAim').classList.toggle('on', P.aiming);
    const showX = footCam() && !scoped(); $('cross').style.display = showX ? 'block' : 'none'; if (showX) { $('cross').classList.toggle('hot', !!centerTarget(CFG.assist ? 0.075 : 0.03)); $('cross').classList.toggle('ads', P.aiming); if (!dotHint) { dotHint = 1; toast('RED DOT = WHERE YOUR BULLETS GO'); } } $('scope').style.display = scoped() ? 'block' : 'none';
    $('hitm').style.opacity = hitT > 0 ? 1 : 0;
    const s = 0.42, cx = 60, cy = 60, cc = Math.cos(camYaw), sc = Math.sin(camYaw);
    mm.save(); mm.clearRect(0, 0, 120, 120); mm.beginPath(); mm.arc(cx, cy, 58, 0, 7); mm.clip(); mm.fillStyle = '#1F5C8C'; mm.fillRect(0, 0, 120, 120);
    mm.setTransform(-s * cc, -s * sc, s * sc, -s * cc, cx, cy);
    const wx = (x) => x - P.x, wz = (z) => z - P.z;
    paintMap(mm, wx, wz, 1, false);
    W.IXR.forEach((x) => mm.fillRect(wx(x - 6), wz(-126), 12, 252)); W.IZR.forEach((z) => mm.fillRect(wx(262), wz(z - 6), 148, 12));
    mm.restore();
    const mmPt = (x, z, clampR) => { const dx = x - P.x, dz = z - P.z; let sx = s * (-cc * dx + sc * dz), sy = -s * (sc * dx + cc * dz); const l = Math.hypot(sx, sy); if (clampR && l > clampR) { sx *= clampR / l; sy *= clampR / l; } return [cx + sx, cy + sy]; };
    mm.save(); mm.beginPath(); mm.arc(cx, cy, 58, 0, 7); mm.clip();
    if (P.wanted > 0 && !seen) { const c0 = mmPt(lastSeen[0], lastSeen[1]); mm.fillStyle = Math.floor(time * 3) % 2 ? 'rgba(255,60,80,.22)' : 'rgba(60,120,255,.22)'; mm.beginPath(); mm.arc(c0[0], c0[1], (45 + P.wanted * 15) * s, 0, 7); mm.fill(); }
    if (waypoint) { const w0 = mmPt(waypoint[0], waypoint[1]); mm.strokeStyle = '#B04FFF'; mm.lineWidth = 3; mm.setLineDash([5, 4]); mm.beginPath(); mm.moveTo(cx, cy); mm.lineTo(w0[0], w0[1]); mm.stroke(); mm.setLineDash([]); }
    cops.forEach((c) => { if (c.dead) return; const q = mmPt(c.x, c.z, 54); mm.fillStyle = '#3A7BFF'; mm.beginPath(); mm.arc(q[0], q[1], 3, 0, 7); mm.fill(); });
    chasers.forEach((c) => { const q = mmPt(c.x, c.z, 54); mm.fillStyle = Math.floor(time * 4) % 2 ? '#FF3B3B' : '#3A7BFF'; mm.fillRect(q[0] - 3, q[1] - 3, 6, 6); });
    mapFeat(mm, mmPt); air.forEach((a) => { const q = mmPt(a.x, a.z, 54); mm.fillStyle = Math.floor(time * 4) % 2 ? '#FF3B3B' : '#FFFFFF'; mm.beginPath(); mm.arc(q[0], q[1], 4, 0, 6.3); mm.fill(); });
    mm.restore();
    if (waypoint) { const w0 = mmPt(waypoint[0], waypoint[1], 52); mm.fillStyle = '#B04FFF'; mm.strokeStyle = '#fff'; mm.beginPath(); mm.arc(w0[0], w0[1], 5, 0, 7); mm.fill(); mm.stroke(); }
    if (marker) { const dx = marker[0] - P.x, dz = marker[1] - P.z; let sx = s * (-cc * dx + sc * dz), sy = -s * (sc * dx + cc * dz); const l = Math.hypot(sx, sy); if (l > 50) { sx *= 50 / l; sy *= 50 / l; } mm.fillStyle = '#FFD24A'; mm.strokeStyle = '#000'; mm.beginPath(); mm.arc(cx + sx, cy + sy, 5, 0, 7); mm.fill(); mm.stroke(); }
    mm.fillStyle = '#FF4FD8'; mm.strokeStyle = '#fff'; mm.lineWidth = 1.5; mm.save(); mm.translate(cx, cy); mm.rotate(camYaw - (P.veh ? P.veh.yaw : P.yaw));
    mm.beginPath(); mm.moveTo(0, -8); mm.lineTo(6, 7); mm.lineTo(0, 3); mm.lineTo(-6, 7); mm.closePath(); mm.fill(); mm.stroke(); mm.restore();
  }
  // health bars, rain and lightning drawn over the 3D view
  function overlay() {
    const w = innerWidth, h = innerHeight; if (ov.width !== w) { ov.width = w; ov.height = h; } og.clearRect(0, 0, w, h);
    precip(og, w, h, frameDt);
    cops.forEach((c) => { if (c.dead) return; const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < 45 || c.barT > 0) bar(c.x, W.groundY(c.x, c.z) + 2.2, c.z, c.hp, 'POLICE'); });
    people.forEach((p) => { if (p.dead > 0 || !(p.barT > 0)) return; p.barT -= 1 / 60; const q = personPos(p); bar(q[0], W.groundY(q[0], q[1]) + 2.2, q[1], p.hp); });
    animals.forEach((a) => { if (a.dead > 0 || !(a.barT > 0)) return; bar(a.x, W.groundY(a.x, a.z) + a.A.h + 0.9, a.z, a.hp / a.A.hp * 100); });
    if (!P.veh) { const cr = $('cross'); cr.style.transform = `translate(-50%,-50%) scale(${(P.aiming ? 1 : 1.25) + spread * 14 + (P.moveSp > 0 && !P.aiming ? 0.25 : 0)})`; }
    const rn = P.inside ? 0 : wx[1]; if (rn > 0.05) { const n = Math.floor(rn * (wx[3] > 0.5 ? 340 : 200)); og.strokeStyle = 'rgba(200,215,255,.42)'; og.lineWidth = 1.2; og.beginPath();
      for (let k = 0; k < n; k++) { const x = Math.random() * w, y = Math.random() * h, l = 14 + Math.random() * 18; og.moveTo(x, y); og.lineTo(x - l * 0.25, y + l); } og.stroke(); }
    if (lightT > 0 && !P.inside) { og.fillStyle = `rgba(230,235,255,${Math.min(0.75, lightT * 2.2)})`; og.fillRect(0, 0, w, h); }
    if (boomT > 0) { og.fillStyle = `rgba(255,170,80,${boomT * 1.6})`; og.fillRect(0, 0, w, h); }
  }
  // full map: tap the mini-map, drag to move, tap a spot to set a waypoint
  let bmOpen = false, bmX = 40, bmZ = 0, bmS = 0.3, bmDrag = null;
  const bm = $('bmc'), bg = bm.getContext('2d');
  const DCOL = { downtown: '#B08A9C', casa: '#7FA86E', hills: '#8ABE78', forest: '#3E6E3E', docks: '#8A8E9A', industrial: '#8A7A6A' };
  function paintMap(c, X, Z, px, big) {
    const M = W.MAP; if (M && M.canvas) c.drawImage(M.canvas, X(M.x0), Z(M.z0), X(M.x0 + M.w) - X(M.x0), Z(M.z0 + M.h) - Z(M.z0));
    if (W.TRACK && W.TRACK.pts.length) { const T = W.TRACK.pts;      // the speedway, drawn over the map
      c.lineJoin = 'round'; c.lineCap = 'round';
      c.strokeStyle = 'rgba(18,20,28,.9)'; c.lineWidth = (big ? 7 : 5) * px;
      c.beginPath(); T.forEach((q, i) => i ? c.lineTo(X(q[0]), Z(q[2])) : c.moveTo(X(q[0]), Z(q[2]))); c.closePath(); c.stroke();
      c.strokeStyle = '#FFD24A'; c.lineWidth = (big ? 3.2 : 2.2) * px; c.stroke(); }
    (W.POI || []).forEach((q) => { c.fillStyle = q[3]; c.beginPath(); c.arc(X(q[1]), Z(q[2]), (big ? 5 : 3.5) * px, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.2 * px; c.stroke(); if (big) { c.font = `800 ${Math.round(8 * px)}px Inter, sans-serif`; c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText(q[0], X(q[1]) + 7 * px, Z(q[2]) + 3 * px); } });
    if (big) { c.font = `900 ${Math.round(13 * px)}px Inter, sans-serif`; c.textAlign = 'center'; W.MAP_LABELS.forEach((q) => { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(q[0], X(q[1]) + 2 * px, Z(q[2]) + 2 * px); c.fillStyle = '#fff'; c.fillText(q[0], X(q[1]), Z(q[2])); }); }
  }
  function drawBig() {
    const w = bm.width = bm.clientWidth * devicePixelRatio, h = bm.height = bm.clientHeight * devicePixelRatio, k = bmS * devicePixelRatio, X = (x) => w / 2 + (x - bmX) * k, Z = (z) => h / 2 + (z - bmZ) * k;
    bg.fillStyle = '#1F5C8C'; bg.fillRect(0, 0, w, h); bg.save(); bg.setTransform(k, 0, 0, k, w / 2 - bmX * k, h / 2 - bmZ * k); paintMap(bg, (x) => x, (z) => z, 1 / k, true); bg.restore();
    const dot = (x, z, c, r) => { bg.fillStyle = c; bg.strokeStyle = '#fff'; bg.lineWidth = 2 * devicePixelRatio; bg.beginPath(); bg.arc(X(x), Z(z), r * devicePixelRatio, 0, 7); bg.fill(); bg.stroke(); };
    if (waypoint) { bg.strokeStyle = '#B04FFF'; bg.lineWidth = 3 * devicePixelRatio; bg.setLineDash([8, 6]); bg.beginPath(); bg.moveTo(X(P.x), Z(P.z)); bg.lineTo(X(waypoint[0]), Z(waypoint[1])); bg.stroke(); bg.setLineDash([]); dot(waypoint[0], waypoint[1], '#B04FFF', 8); }
    if (marker) dot(marker[0], marker[1], '#FFD24A', 8); dot(Q.x, Q.z, cur ? '#22A6C8' : '#FF5FA2', 6); dot(P.x, P.z, cur ? '#FF5FA2' : '#22A6C8', 9);
  }
  function openBig(on) { bmOpen = on; $('bigMapW').hidden = !on; document.body.classList.toggle('menu', on); if (on) { bmX = P.x * 0.3 - 560; bmZ = P.z * 0.3; drawBig(); } }
  $('mm').addEventListener('pointerdown', (e) => { e.stopPropagation(); openBig(true); });
  $('bmClose').addEventListener('click', () => openBig(false));
  $('bmIn').addEventListener('click', () => { bmS = Math.min(4, bmS * 1.4); drawBig(); }); $('bmOut').addEventListener('click', () => { bmS = Math.max(0.08, bmS / 1.4); drawBig(); });
  $('bmClear').addEventListener('click', () => { waypoint = null; drawBig(); });
  // hidden switch: an invisible spot in the bottom-left corner of the big map makes you immortal (2 ticks = on, 1 tick = off)
  const gpsBtn = $('bmGps'), gpsShow = () => { gpsBtn.classList.toggle('on', GOD()); };
  gpsBtn.addEventListener('click', (e) => { e.stopPropagation(); save.neon.god = !GOD(); persist(); SND.tap && SND.tap(GOD() ? 2 : 1); vib(GOD() ? 30 : 12); }); gpsShow();
  bm.addEventListener('pointerdown', (e) => { bmDrag = { x: e.clientX, y: e.clientY, mx: bmX, mz: bmZ, moved: false }; });
  bm.addEventListener('pointermove', (e) => { if (!bmDrag) return; const dx = e.clientX - bmDrag.x, dy = e.clientY - bmDrag.y; if (Math.hypot(dx, dy) > 6) bmDrag.moved = true; bmX = bmDrag.mx - dx / bmS; bmZ = bmDrag.mz - dy / bmS; drawBig(); });
  bm.addEventListener('pointerup', (e) => { if (bmDrag && !bmDrag.moved) { const r = bm.getBoundingClientRect(); waypoint = [bmX + (e.clientX - r.left - r.width / 2) / bmS, bmZ + (e.clientY - r.top - r.height / 2) / bmS]; toast('Waypoint set'); drawBig(); } bmDrag = null; });
  // ---------- meta: focus bar, idle HUD, switching ----------
  function meta(rdt) {
    if (slow) { P.focus -= rdt / 4; if (P.focus <= 0 || !P.aiming) { P.focus = Math.max(0, P.focus); slow = false; } } else P.focus = Math.min(1, P.focus + rdt / 15);
    idleT += rdt; if (P.veh || P.aiming || P.wanted > 0 || save.neon.money !== lastMoney || fireCd > -1) idleT = 0; lastMoney = save.neon.money;
    if (swT > 0) swT -= rdt; if (smileT > 0) smileT -= rdt;
    const fast = P.veh && Math.abs(P.veh.speed) > 22, airborne = !P.veh && P.mode === 'foot' && P.y > W.groundY(P.x, P.z) + 0.25;
    expr = wardOpen || smileT > 0 ? 'smile' : P.hurtT > 0 ? 'shout' : airborne || P.mode === 'swim' ? 'surprised' : (P.aiming || fireCd > -0.8) ? 'angry'
      : P.wanted >= 3 ? 'shout' : P.wanted > 0 ? 'angry' : P.hp < 35 ? 'sad' : fast ? 'smile' : slow ? 'angry' : 'neutral';
    partnerExpr = P.wanted > 0 || fireCd > -1.5 ? 'surprised' : smileT > 0 ? 'smile' : 'neutral';
  }
  function switchHero() {
    if (swT > 0 || wardOpen || gunsOpen) return;
    if (Q.pass) { toast('Both in the same ride'); return; }
    if (P.veh && P.veh.type === 'bike') { toast('Get off the bike first'); return; }
    const far = Math.hypot(P.x - Q.x, P.z - Q.z);
    swFrom = [P.x, P.z]; P.aiming = false; slow = false; if (P.veh) P.veh.speed = 0;
    ['x', 'z', 'y', 'yaw', 'walk', 'hp', 'veh'].forEach((k) => { const t = P[k]; P[k] = Q[k]; Q[k] = t; }); Q.y = 0; Q.sp = 0;
    P.mode = P.veh ? P.veh.type : W.isLand(P.x, P.z) ? 'foot' : 'swim';
    cur = 1 - cur; save.neon.cur = cur; persist(); camYaw = P.veh ? P.veh.yaw : P.yaw; swT = 1.5;
    if (P.wanted > 0 && far > 40) { P.wanted--; P.wantedT = 25; toast('Split up! -1 star'); } else toast(HERO_NAMES[cur]);
  }
  $('heroSw').addEventListener('pointerdown', (e) => { e.stopPropagation(); switchHero(); });
  btn('bFocus', () => { if (P.aiming && P.focus > 0.1) slow = !slow; });
  addEventListener('keydown', (e) => { if (e.key === 'q') switchHero(); if (e.key === 'p') openPhone(!phoneOpen); if (e.key === 'm') openBig(!bmOpen); });
  // ---------- wardrobe ----------
  const SHIRTS = ['#22A6C8', '#FF5FA2', '#FFD24A', '#7CFF9A', '#FF7043', '#9B6BFF', '#F4F1EA', '#1E1E26'], HAIRS = ['#1E120A', '#3A1A0A', '#8A5A2A', '#E0C070', '#B0306A'];
  function chips(id, list, get, set, color) { const el = $(id); el.innerHTML = ''; list.forEach((v) => { const b = document.createElement('button'); b.className = color ? 'sw' : 'chip'; if (color) b.style.background = v; else b.textContent = v; if (get() === v) b.classList.add('on'); b.addEventListener('click', () => { set(v); buildWard(); }); el.appendChild(b); }); }
  let wHero = cur;
  function rebuild(i) { faceCache[i] = {}; persist(); }
  function buildWard() {
    const L = save.neon.looks[wHero];
    chips('wHero', HERO_NAMES, () => HERO_NAMES[wHero], (v) => { wHero = HERO_NAMES.indexOf(v); if (wHero !== cur) switchHero(); });
    chips('wShirt', SHIRTS, () => L.shirt, (v) => { L.shirt = v; rebuild(wHero); }, true);
    chips('wStyle', wHero ? ['FLORAL', 'CROP', 'DRESS'] : ['FLORAL', 'PLAIN', 'SUIT'], () => L.style, (v) => { L.style = v; rebuild(wHero); });
    chips('wPants', Object.keys(PANTS), () => L.pants, (v) => { L.pants = v; rebuild(wHero); });
    chips('wHair', HAIRS, () => L.hair, (v) => { L.hair = v; rebuild(wHero); }, true);
    const ex = wHero ? ['GLASSES', 'CAP', 'PONYTAIL'] : ['GLASSES', 'CAP'], key = { GLASSES: 'glasses', CAP: 'cap', PONYTAIL: 'pony' }, el = $('wExtra'); el.innerHTML = '';
    ex.forEach((v) => { const b = document.createElement('button'); b.className = 'chip' + (L[key[v]] ? ' on' : ''); b.textContent = v; b.addEventListener('click', () => { L[key[v]] = !L[key[v]]; rebuild(wHero); buildWard(); }); el.appendChild(b); });
  }
  // ---------- gun store: buy and pick the gun for each class ----------
  let gunsOpen = false, gTab = 'pistol';
  function openGuns(on) { if (!NG) { venueAct('AMMO $100'); return; } gunsOpen = on; $('guns').hidden = !on; document.body.classList.toggle('menu', on); if (on) { P.aiming = false; buildGuns(); } }
  function buildGuns() {
    const tabs = $('gTabs'); tabs.innerHTML = ''; [['pistol', 'PISTOLS'], ['smg', 'SMG'], ['shotgun', 'SHOTGUNS'], ['rifle', 'RIFLES'], ['sniper', 'SNIPER'], ['extra', 'EXTRAS']].forEach((t) => { const b = document.createElement('button'); b.className = 'chip' + (gTab === t[0] ? ' on' : ''); b.textContent = t[1]; b.onclick = () => { gTab = t[0]; buildGuns(); }; tabs.appendChild(b); });
    $('gCash').textContent = '$' + save.neon.money; const list = $('gList'); list.innerHTML = '';
    if (gTab === 'extra') { [['HAND GRENADES x3', 'Throw with the BOMB button &middot; you have ' + (GS.nades || 0), 150, () => { GS.nades = (GS.nades || 0) + 3; }], ['COMBAT KNIFE', 'Melee hits do 2.4x damage', 250, () => { GS.knife = true; }, () => GS.knife], ['BODY ARMOUR', 'Soaks 75% of the damage you take', 300, () => { P.armor = 100; }, () => P.armor >= 100], ['NEON UNDERGLOW', 'Your car glows pink, blue and purple', 500, () => { GS.neon = true; }, () => GS.neon]].forEach((q) => {
        const own = q[4] && q[4](), r = document.createElement('div'); r.className = 'grow' + (own ? ' on' : ''); r.innerHTML = '<div><b>' + q[0] + '</b><small>' + q[1] + '</small></div>'; const b = document.createElement('button'); b.className = 'chip' + (own ? ' on' : ''); b.textContent = own ? 'OWNED' : '$' + q[2];
        b.onclick = () => { if (own) return; if (save.neon.money < q[2]) { toast('NOT ENOUGH CASH'); return; } save.neon.money -= q[2]; q[3](); persist(); SND.cash(); toast(q[0] + ' BOUGHT'); buildGuns(); }; r.appendChild(b); list.appendChild(r); }); return; }
    NG.list.filter((g) => g.cls === gTab).forEach((g) => { const own = GS.own.indexOf(g.id) >= 0, on = GS.sel[g.cls] === g.id, r = document.createElement('div'); r.className = 'grow' + (on ? ' on' : '');
      r.innerHTML = '<div><b>' + g.name + '</b><small>' + g.cal + ' &middot; DMG ' + Math.round(DMG[g.cls] * g.dmg) + '</small></div>';
      const b = document.createElement('button'); b.className = 'chip' + (on ? ' on' : ''); b.textContent = on ? 'EQUIPPED' : own ? 'EQUIP' : '$' + g.price;
      b.onclick = () => { if (!own) { if (save.neon.money < g.price) { toast('NOT ENOUGH CASH'); return; } save.neon.money -= g.price; GS.own.push(g.id); SND.cash(); toast(g.name + ' BOUGHT'); }
        GS.sel[g.cls] = g.id; persist(); NG.preload(g.id); const wi = WEAPONS.findIndex((w) => w.id === g.cls); if (wi >= 0) { P.wi = wi; P.ammo[wi] = WEAPONS[wi].clip; P.reload = 0; } buildGuns(); };
      r.appendChild(b); list.appendChild(r); });
  }
  $('gDone').addEventListener('click', () => openGuns(false));
  $('gAmmo').addEventListener('click', () => { venueAct('AMMO $100'); buildGuns(); });
  function openWard(on, title) { if (on && P.veh) { toast('Get out first'); return; } wardOpen = on; wHero = cur; $('ward').hidden = !on; document.body.classList.toggle('menu', on); $('wTitle').textContent = title || 'WARDROBE'; if (on) { P.aiming = false; buildWard(); } }
  $('wDone').addEventListener('click', () => openWard(false));
  // ---------- phone ----------
  const DEST = [['Seaside Boulevard', 99.5, 16.5], ['The Beach', 136, -20], ['Marina Pier', 148, -66], ['Downtown', -120, -90], ['North Park', -60, 210], ['Palm Island', 300, 30]];
  function openPhone(on) { phoneOpen = on; $('phone').hidden = !on; document.body.classList.toggle('menu', on || wardOpen); document.querySelectorAll('#phone .view').forEach((v) => v.classList.remove('on')); if (on) { P.aiming = false; $('phTime').textContent = $('clock').textContent; } }
  $('bPhone').addEventListener('pointerdown', (e) => { e.stopPropagation(); openPhone(!phoneOpen); });
  $('phClose').addEventListener('click', () => openPhone(false));
  document.querySelectorAll('#phone [data-back]').forEach((b) => b.addEventListener('click', () => b.closest('.view').classList.remove('on')));
  document.querySelectorAll('#phone .app').forEach((a) => a.addEventListener('click', () => {
    const v = a.dataset.v; if (v === 'ward') { openPhone(false); openWard(true); return; }
    $(v).classList.add('on');
    if (v === 'vFeed') $('feed').innerHTML = feed.map((f) => `<div class="post"><b>${f[0]}</b><br>${f[1]}</div>`).join('');
    if (v === 'vMis') $('misList').innerHTML = `<div class="post"><b>NOW</b><br>${mission.text}</div>` + ['Get a ride', 'Seaside Boulevard run', 'Beach targets', 'Boat rings', 'Deliveries'].map((t, i) => `<div class="post">${i < save.neon.step ? '✅' : i === Math.min(4, save.neon.step) ? '▶️' : '🔒'} ${t}</div>`).join('') + `<div class="post"><b>CASH</b><br>$${save.neon.money.toLocaleString('en-US')}</div>`;
    if (v === 'vTaxi') { const el = $('taxi'); el.innerHTML = ''; DEST.forEach((d) => { const b = document.createElement('button'); b.className = 'dest'; b.innerHTML = d[0] + '<span>GO ›</span>'; b.addEventListener('click', () => taxi(d)); el.appendChild(b); }); }
    if (v === 'vMap') drawBigMap();
    if (v === 'vSet') $('sndState').textContent = SND.on === false ? 'OFF' : 'ON';
  }));
  $('sndTog').addEventListener('click', () => { if (SND.setOn) SND.setOn(SND.on === false); $('sndState').textContent = SND.on === false ? 'OFF' : 'ON'; });
  function taxi(d) { if (P.veh) action(); openPhone(false); swFrom = [P.x, P.z]; P.x = d[1]; P.z = d[2]; P.mode = 'foot'; Q.x = d[1] + 1.6; Q.z = d[2] + 1.2; Q.pass = null; swT = 1.5; toast('Taxi to ' + d[0]); }
  function drawBigMap() {
    const c = $('bigMap').getContext('2d'), M = W.MAP, sc = Math.min(420 / M.w, 460 / M.h), ox = 20 + (420 - M.w * sc) / 2, oy = 80, X = (x) => ox + (x - M.x0) * sc, Z = (z) => oy + (z - M.z0) * sc;
    c.fillStyle = '#1F5C8C'; c.fillRect(0, 0, 460, 560); if (M.canvas) c.drawImage(M.canvas, ox, oy, M.w * sc, M.h * sc);
    const dot = (x, z, col, r) => { c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(X(x), Z(z), r, 0, 7); c.fill(); c.stroke(); };
    if (marker) dot(marker[0], marker[1], '#FFD24A', 7); dot(Q.x, Q.z, cur ? '#22A6C8' : '#FF5FA2', 6); dot(P.x, P.z, cur ? '#FF5FA2' : '#22A6C8', 8);
    c.fillStyle = '#fff'; c.font = 'bold 22px Inter, sans-serif'; c.fillText('NEON CITY', 20, 40); c.font = 'bold 14px Inter, sans-serif'; c.fillText('● YOU   ● PARTNER   ● MISSION', 20, 64);
  }
  if (firstRun) setTimeout(() => openWard(true, 'CHOOSE YOUR HERO'), 300);
  if (window.KMTICK) await KMTICK(94, 'Starting the engine');
  window.addEventListener('resize', () => R.resize());
  requestAnimationFrame(frame);
  window.NCgame = { Q, people, angry, ram, fxCount: () => fx.length, air, chasers, HK, hold, openBig: (o) => openBig(o),  act: () => action(), vfire: () => vehFire(), throwNade: () => throwNade(), nades: () => nades, copList: () => cops, openGuns: (o) => openGuns(o !== false), GS: () => GS, plane: () => plane, animals: () => animals, P, vehicles, cam, setMission, people, addWanted, setCam: (y, p) => { camYaw = y; camPitch = p; }, fire, weapon, personPos, setHour: (h) => { hour = h; R.setTime(h); }, action, setCamMode: (m) => { camMode = m; }, Q, switchHero, openWard, R, W, heroM, heroFace, looks, drawChar: W.drawChar, cops, get copsArr() { return cops; }, spawnCop, crime, damageVeh, enterBldg, toRoof, exitBldg, suite: (on) => { P.suite = on; }, aerial: (o) => { ovr = o; }, setWeather: (n) => { wxName = n; wxNext = (hour + 3) % 24; for (let i = 0; i < 4; i++) wx[i] = WX[n][i]; applyEnv(); }, openBig, setWaypoint: (w) => { waypoint = w; }, hitPerson: (p) => { const q = personPos(p), d = K.norm([q[0] - P.x, 0, q[1] - P.z]); for (let k = 0; k < 16; k++) blood.push({ x: q[0], y: 1.3, z: q[1], vx: d[0] * 2.2 + (Math.random() - 0.5) * 2.4, vy: 0.8 + Math.random() * 2, vz: d[2] * 2.2 + (Math.random() - 0.5) * 2.4, t: 8, s: 0.6 + Math.random() * 0.9 }); p.hitDir = Math.atan2(d[0], d[2]); knockDown(p); }, openPhone, post, setSlow: (v) => { slow = v; } };
  if (window.KMDONE) setTimeout(KMDONE, 260);
})();
