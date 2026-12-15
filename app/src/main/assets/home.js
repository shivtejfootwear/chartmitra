// Premium home: 3D city behind, level, coins, daily reward, top games strip and a big PLAY button.
(function () {
  const $ = (id) => document.getElementById(id);
  const games = window.KM_GAMES, byId = {}; games.forEach((g) => { byId[g.id] = g; });
  const TAGS = { neon: ['OPEN WORLD', '3D', 'CARS + BOATS', 'MISSIONS'], ludo: ['BOARD', '4 PLAYERS'], cricket: ['SPORTS', '2 OVERS'], blocks: ['PUZZLE', 'RELAX'], metro: ['RUNNER', 'ENDLESS'], arrow: ['PUZZLE', 'LEVELS'], penalty: ['FOOTBALL', 'SWIPE'], stack: ['ARCADE', 'TAP'] };
  const top = games.filter((g) => g.top && g.play).sort((a, b) => a.top - b.top);
  let sel = top[0];
  try { if (window.Android && Android.setLandscape) Android.setLandscape(false); } catch (e) {}

  function stats() {
    const c = KM.save.coins, lv = 1 + Math.floor(c / 500), xp = c % 500;
    $('hLv').textContent = 'LV ' + lv; $('hXp').textContent = xp + ' / 500 XP'; $('hXpBar').style.width = (xp / 5) + '%';
    document.querySelector('.ava').style.setProperty('--xp', (xp / 5) + '%');
    $('hCoins').textContent = c.toLocaleString('en-IN');
    const d = new Date(), k = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); $('hDot').hidden = KM.save.daily === k;
  }
  const prevCoins = KM.onCoins; KM.onCoins = (n) => { prevCoins && prevCoins(n); stats(); };
  function strip() {
    $('hGames').innerHTML = top.map((g) => `<button class="hgc${g === sel ? ' on' : ''}" data-id="${g.id}" type="button"><em>${g.top}</em><div class="logo">${window.KM_LOGO(g)}</div><span>${g.name}</span></button>`).join('');
    $('hTitle').textContent = sel.name.toUpperCase();
    $('hTags').innerHTML = (TAGS[sel.id] || []).map((t) => `<span>${t}</span>`).join('');
    // every game shows its own backdrop; the 3D city and hero belong to Neon City only
    const BG = { ludo: ['#5B3BEA', '#FF5FA2'], cricket: ['#0E5A2E', '#1D3E7A'], blocks: ['#0FA08A', '#6A3BEA'], metro: ['#FF7043', '#3A1A6A'], arrow: ['#FFB21F', '#E8407E'], penalty: ['#1B6E2A', '#0E2A4A'], stack: ['#2AB8E8', '#3A1A8A'] };
    const bg = $('hBg'), c3 = $('hc');
    // Neon City: a picture rendered from the game itself (RICO, MAYA and the Vortex GT at sunset) - no live 3D, so the home opens fast
    if (sel.id === 'neon') { bg.style.background = 'url(img/home_neon.webp) center 38% / cover no-repeat, #2A1450'; $('hBgLogo').innerHTML = ''; bg.querySelectorAll('.ghost').forEach((n) => n.remove()); bg.classList.add('photo'); bg.hidden = false; c3.style.visibility = 'hidden'; }
    else { bg.classList.remove('photo'); const cc = BG[sel.id] || ['#3A1A8A', '#E8407E']; bg.style.background = `linear-gradient(160deg,${cc[0]},${cc[1]})`; const logo = window.KM_LOGO(sel);
      $('hBgLogo').innerHTML = logo; bg.querySelectorAll('.ghost').forEach((n) => n.remove());
      [[6, 8, -14], [70, 4, 12], [78, 46, -8], [-4, 52, 16]].forEach((q) => { const d = document.createElement('div'); d.className = 'ghost'; d.style.left = q[0] + '%'; d.style.top = q[1] + '%'; d.style.transform = `rotate(${q[2]}deg)`; d.innerHTML = logo; bg.appendChild(d); });
      bg.hidden = false; c3.style.visibility = 'hidden'; }
  }
  $('hGames').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b) return; sel = byId[b.dataset.id]; KM.sfx('tap'); strip(); });
  function play(g) { if (g.id === 'neon') { location.href = 'neoncity.html'; return; } if (KM.has(g.id)) KM.open(g.id, g); }
  window.KM_PLAY = play;
  $('hPlay').addEventListener('click', () => { KM.sfx('tap'); play(sel); });
  const showHub = () => { $('home').hidden = true; $('hub').hidden = false; window.scrollTo(0, 0); };
  const showHome = () => { $('hub').hidden = true; $('home').hidden = false; stats(); };
  $('hAll').addEventListener('click', showHub); $('hNavGames').addEventListener('click', showHub); $('hubBack').addEventListener('click', showHome);
  $('hDaily').addEventListener('click', () => { $('daily').click(); stats(); });
  document.querySelectorAll('[data-soon]').forEach((b) => b.addEventListener('click', () => { const t = $('toast'); t.textContent = b.dataset.soon + ' is coming soon'; t.hidden = false; clearTimeout(t.tm); t.tm = setTimeout(() => { t.hidden = true; }, 1600); }));
  const oldBack = KM.onBack; KM.onBack = () => { if (!$('hub').hidden) { if (oldBack && oldBack()) return true; showHome(); return true; } return false; };
  const oldClose = KM.onClose; KM.onClose = () => { oldClose && oldClose(); stats(); };
  stats(); strip();
  // 3D background, drawn once (and again on resize) to save battery
  function draw3d() {
    try {
      if (!window.KM3D || !window.buildNeonCity) return;
      const R = draw3d.R || (draw3d.R = new KM3D.Renderer($('hc'), { ss: 1, maxDpr: 2 }));
      if (!draw3d.built) { R.env.sunDir = KM3D.norm([0.75, 0.14, -0.6]); buildNeonCity(R, { lobby: true }); draw3d.built = true; } else R.resize();
      const w = $('hc').clientWidth, h = $('hc').clientHeight, wide = w > h;
      let dyn = [];
      if (window.NC && NC.humanMeshes) {
        if (!draw3d.hero) { let L = null; try { L = JSON.parse(localStorage.getItem('khelmela_v1') || '{}').neon.looks[0]; } catch (e) {}
          L = L || { shirt: '#22A6C8', style: 'FLORAL', pants: 'JEANS', hair: '#1E120A' }; const PANTS = { JEANS: '#3E5F8F', WHITE: '#F2EEE6', BLACK: '#1E1E26' };
          const o = { build: 'athletic', skin: '#C98B62', hair: L.hair, hairStyle: 'quiff', beard: 'stub', glasses: L.glasses, cap: L.cap ? '#1E1E26' : null, expr: 'smile', hiRes: true, shirt: L.shirt, floral: L.style === 'FLORAL', pants: PANTS[L.pants] || '#3E5F8F', denim: L.pants === 'JEANS', collar: L.shirt, top: L.style === 'PLAIN' ? 'tee' : L.style === 'SUIT' ? 'long' : 'open' };
          if (L.style === 'SUIT') { o.shirt = '#F4F1EA'; o.pants = '#F4F1EA'; o.denim = false; }
          draw3d.hero = NC.humanMeshes(R, o); if (NC.gunMeshes) draw3d.hero.guns = NC.gunMeshes(R); }
        NC.drawChar(dyn, draw3d.hero, 0.5, 0, 3.0, 0.1, 0, 'idle', 'pistol', 0);
      }
      R.render(wide ? { eye: [2.2, 1.6, 10.5], at: [0.8, 1.0, 2.4], fov: 0.7 } : { eye: [0.9, 1.35, 9.4], at: [0.8, 0.35, 2.4], fov: 0.82 }, 3.0, dyn);
    } catch (e) { console.warn('3D background off:', e.message); }
  }
  // the old live 3D lobby is no longer drawn (the picture replaces it)
})();
