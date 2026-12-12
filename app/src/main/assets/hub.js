// Khel Mela home: top games first, then every category; search and category chips.
(function () {
  const $ = (id) => document.getElementById(id);
  const games = window.KM_GAMES, cats = window.KM_CATS;
  const byId = {}; games.forEach((g) => { byId[g.id] = g; });
  let cat = 'all', query = '';
  const logoCache = {};
  const logo = (g) => logoCache[g.id] || (logoCache[g.id] = window.KM_LOGO(g));

  function coins(n) { $('coinCount').textContent = n.toLocaleString('en-IN'); }
  KM.onCoins = coins;

  function today() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function renderDaily() {
    const s = KM.save, done = s.daily === today();
    $('daily').classList.toggle('done', done);
    $('dailyTitle').textContent = 'Daily Reward' + (s.streak ? ': Day ' + s.streak : '');
    $('dailySub').textContent = done ? 'Come back tomorrow for more coins' : 'Tap to get 50 coins';
    $('dailyBtn').textContent = done ? 'Done' : 'Claim';
  }
  $('daily').addEventListener('click', () => {
    const s = KM.save; if (s.daily === today()) return;
    const y = new Date(Date.now() - 864e5), yk = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
    s.streak = s.daily === yk ? (s.streak || 0) + 1 : 1; s.daily = today();
    KM.addCoins(50); KM.sfx('coin'); renderDaily(); toast('+50 coins!');
  });

  function toast(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 1800); }

  function tile(g) {
    const soon = !g.play;
    return `<button class="tile${soon ? ' soon' : ''}" data-id="${g.id}" type="button"><div class="logo">${logo(g)}</div><span>${g.name}</span>${soon ? '<em class="badge">Soon</em>' : ''}</button>`;
  }

  function render() {
    const list = $('list'); let h = '';
    const q = query.trim().toLowerCase();
    if (q) {
      const found = games.filter((g) => g.name.toLowerCase().includes(q) || cats.find((c) => c.id === g.cat).name.toLowerCase().includes(q));
      found.sort((a, b) => (b.play - a.play) || ((a.top || 999) - (b.top || 999)));
      h = `<h2 class="sec">Results <small>${found.length} games</small></h2>` + (found.length ? `<div class="grid">${found.map(tile).join('')}</div>` : '<p class="empty">No game found. Try another name.</p>');
    } else if (cat !== 'all') {
      const c = cats.find((x) => x.id === cat);
      const list2 = games.filter((g) => g.cat === cat).sort((a, b) => (b.play - a.play) || ((a.top || 999) - (b.top || 999)));
      h = `<h2 class="sec">${c.name} <small>${list2.length} games</small></h2><div class="grid">${list2.map(tile).join('')}</div>`;
    } else {
      const top = games.filter((g) => g.top).sort((a, b) => a.top - b.top);
      h = `<h2 class="sec">Top Games <small>most played now</small></h2><div class="topRow">` +
        top.map((g) => `<button class="topCard" data-id="${g.id}" type="button"><span class="rank">${g.top}</span><div class="logo">${logo(g)}</div><b>${g.name}</b><small>${cats.find((c) => c.id === g.cat).name}<span class="play">Play</span></small></button>`).join('') + '</div>';
      const recent = Object.keys(KM.save.plays).filter((id) => byId[id]).sort((a, b) => KM.save.plays[b] - KM.save.plays[a]).slice(0, 4);
      if (recent.length) h += `<h2 class="sec">Continue Playing</h2><div class="grid">${recent.map((id) => tile(byId[id])).join('')}</div>`;
      cats.forEach((c) => {
        const list2 = games.filter((g) => g.cat === c.id).sort((a, b) => (b.play - a.play) || ((a.top || 999) - (b.top || 999)));
        h += `<h2 class="sec">${c.name} <small>${list2.length} games</small></h2><div class="grid">${list2.map(tile).join('')}</div>`;
      });
    }
    list.innerHTML = h;
  }

  function chips() {
    $('chips').innerHTML = [{ id: 'all', name: 'All' }].concat(cats).map((c) => `<button class="chip${c.id === cat ? ' on' : ''}" data-cat="${c.id}" type="button">${c.name}</button>`).join('');
  }

  $('chips').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (!b) return; cat = b.dataset.cat; KM.sfx('tap'); chips(); render(); });
  $('q').addEventListener('input', (e) => { query = e.target.value; render(); });
  $('list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const g = byId[b.dataset.id];
    if (g.play && (KM.has(g.id) || g.id === 'neon')) { KM.sfx('tap'); window.KM_PLAY ? window.KM_PLAY(g) : KM.open(g.id, g); }
    else toast(g.name + ' is coming soon');
  });
  KM.onClose = () => { render(); };
  KM.onBack = () => {
    if (query) { query = ''; $('q').value = ''; render(); return true; }
    if (cat !== 'all') { cat = 'all'; chips(); render(); return true; }
    return false;
  };

  const playable = games.filter((g) => g.play).length;
  $('subline').textContent = playable + ' games ready · ' + (games.length - playable) + ' coming';
  coins(KM.save.coins); renderDaily(); chips(); render();
})();
