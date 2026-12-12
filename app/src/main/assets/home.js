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
      R.render(wide ? { eye: [2.2, 1.6, 10.5], at: [0.8, 1.0, 2.4], fov: 0.7 } : { eye: [0.9, 1.35, 9.4], at: [0.8, 0.35, 2.4], fov: 0.82 }, 3.0);
    } catch (e) { console.warn('3D background off:', e.message); }
  }
  requestAnimationFrame(draw3d);
  window.addEventListener('resize', () => { clearTimeout(draw3d.t); draw3d.t = setTimeout(draw3d, 200); });
})();
