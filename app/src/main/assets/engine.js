// Khel Mela shared game engine: canvas, loop, touch, HUD, results, coins, sound.
(function () {
  'use strict';
  const SAVE_KEY = 'khelmela_v1';
  let save = {};
  try { save = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch (e) { save = {}; }
  save.coins = save.coins || 0; save.best = save.best || {}; save.plays = save.plays || {};
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

  const registry = {};
  let cur = null, raf = 0, last = 0, audio = null;

  function sfx(type) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      const map = { tap: [520, 0.06, 'square'], coin: [880, 0.12, 'triangle'], hit: [180, 0.15, 'sawtooth'], win: [660, 0.3, 'triangle'], lose: [140, 0.35, 'sine'], pop: [400, 0.08, 'sine'] };
      const m = map[type] || map.tap;
      o.type = m[2]; o.frequency.value = m[0];
      if (type === 'coin' || type === 'win') o.frequency.exponentialRampToValueAtTime(m[0] * 1.6, audio.currentTime + m[1]);
      g.gain.setValueAtTime(0.08, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + m[1]);
      o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + m[1]);
    } catch (e) {}
  }
  function vibrate(ms) { try { if (window.Android && Android.vibrate) Android.vibrate(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  const KM = window.KM = {
    save, persist, sfx, vibrate,
    register(id, factory) { registry[id] = factory; },
    has(id) { return !!registry[id]; },
    addCoins(n) { save.coins += n; persist(); KM.onCoins && KM.onCoins(save.coins); },
    best(id) { return save.best[id] || 0; },
    open, close,
    isOpen() { return !!cur; }
  };

  // ---------- helpers for games ----------
  KM.util = {
    rand: (a, b) => a + Math.random() * (b - a),
    randi: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    lerp: (a, b, t) => a + (b - a) * t,
    rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); },
    // glossy 3D tile: light top, base, darker bottom edge
    tile(g, x, y, w, h, r, light, base, dark, depth) {
      depth = depth == null ? Math.max(3, h * 0.12) : depth;
      KM.util.rr(g, x, y + depth, w, h - depth, r); g.fillStyle = dark; g.fill();
      const gr = g.createLinearGradient(0, y, 0, y + h - depth);
      gr.addColorStop(0, light); gr.addColorStop(1, base);
      KM.util.rr(g, x, y, w, h - depth, r); g.fillStyle = gr; g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; KM.util.rr(g, x + w * 0.12, y + 2, w * 0.76, Math.max(2, (h - depth) * 0.16), r / 2); g.fill();
    },
    text(g, s, x, y, size, color, align, weight, shadow) {
      g.font = (weight || 800) + ' ' + size + 'px "Baloo 2", system-ui, sans-serif';
      g.textAlign = align || 'center'; g.textBaseline = 'middle';
      if (shadow) { g.fillStyle = shadow; g.fillText(s, x, y + size * 0.08); }
      g.fillStyle = color; g.fillText(s, x, y);
    },
    shade(hex, f) { // f>0 lighten, f<0 darken
      const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
      const t = f < 0 ? 0 : 255, p = Math.abs(f);
      r = Math.round((t - r) * p + r); gg = Math.round((t - gg) * p + gg); b = Math.round((t - b) * p + b);
      return '#' + ((1 << 24) + (r << 16) + (gg << 8) + b).toString(16).slice(1);
    }
  };

  // ---------- game screen ----------
  const el = (id) => document.getElementById(id);

  function open(id, meta) {
    if (!registry[id]) return false;
    close(true);
    const screen = el('game'); screen.hidden = false;
    el('gTitle').textContent = meta.name; el('gScore').textContent = '';
    el('gOver').hidden = true;
    document.body.classList.add('in-game');
    const canvas = el('gCanvas'), g = canvas.getContext('2d');
    const api = {
      id, meta, canvas, g, w: 0, h: 0, dpr: 1, util: KM.util,
      hud(t) { el('gScore').textContent = t; },
      sfx, vibrate,
      coins(n) { KM.addCoins(n); },
      over(o) { if (cur && cur.api === api && el('gOver').hidden) showOver(api, o); },
      best() { return KM.best(id); }
    };
    cur = { id, meta, api, game: null, down: null };
    resize();
    save.plays[id] = (save.plays[id] || 0) + 1; persist();
    cur.game = registry[id](api);
    if (window.Android && Android.keepAwake) Android.keepAwake(true);
    last = performance.now(); raf = requestAnimationFrame(loop);
    return true;
  }

  function close(silent) {
    if (!cur) return;
    cancelAnimationFrame(raf);
    try { cur.game && cur.game.destroy && cur.game.destroy(); } catch (e) {}
    cur = null;
    el('game').hidden = true; el('gOver').hidden = true;
    document.body.classList.remove('in-game');
    if (window.Android && Android.keepAwake) Android.keepAwake(false);
    if (!silent && KM.onClose) KM.onClose();
  }

  function restart() { if (!cur) return; const id = cur.id, meta = cur.meta; open(id, meta); }

  function showOver(api, o) {
    const id = api.id, score = o.score || 0;
    const isBest = score > (save.best[id] || 0);
    if (isBest) save.best[id] = score;
    const earned = o.coins == null ? Math.max(1, Math.round(score / 10)) : o.coins;
    save.coins += earned; persist(); KM.onCoins && KM.onCoins(save.coins);
    el('oTitle').textContent = o.title || (o.win ? 'You Won!' : 'Game Over');
    el('oScore').textContent = o.scoreText || score.toLocaleString('en-IN');
    el('oSub').textContent = (isBest && score > 0 ? 'New best! ' : 'Best ' + (save.best[id] || 0).toLocaleString('en-IN') + ' · ') + (o.sub || '');
    el('oCoins').textContent = '+' + earned;
    el('gOver').hidden = false;
    sfx(o.win ? 'win' : 'lose');
  }

  function resize() {
    if (!cur) return;
    const c = cur.api.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const r = c.getBoundingClientRect();
    cur.api.w = r.width; cur.api.h = r.height; cur.api.dpr = dpr;
    c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    cur.game && cur.game.resize && cur.game.resize(r.width, r.height);
  }

  function loop(t) {
    if (!cur) return;
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    const a = cur.api, g = a.g;
    try {
      cur.game.update && cur.game.update(dt);
      g.setTransform(a.dpr, 0, 0, a.dpr, 0, 0);
      cur.game.draw(g, a.w, a.h);
    } catch (e) { console.error(e); }
    raf = requestAnimationFrame(loop);
  }

  function pt(e) { const r = el('gCanvas').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  window.addEventListener('DOMContentLoaded', () => {
    const c = el('gCanvas');
    c.addEventListener('pointerdown', (e) => {
      if (!cur) return; const p = pt(e); cur.down = { x: p.x, y: p.y, t: performance.now() };
      try { c.setPointerCapture(e.pointerId); } catch (er) {}
      cur.game.down && cur.game.down(p.x, p.y);
    });
    c.addEventListener('pointermove', (e) => { if (!cur || !cur.down) return; const p = pt(e); cur.game.move && cur.game.move(p.x, p.y); });
    c.addEventListener('pointerup', (e) => {
      if (!cur || !cur.down) return; const p = pt(e), d = cur.down; cur.down = null;
      const dx = p.x - d.x, dy = p.y - d.y, dist = Math.hypot(dx, dy), dt = performance.now() - d.t;
      cur.game.up && cur.game.up(p.x, p.y, dx, dy, dt);
      if (dist > 28 && dt < 600) {
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        cur.game.swipe && cur.game.swipe(dir, dx, dy, dt);
      } else if (dist < 14) { cur.game.tap && cur.game.tap(p.x, p.y); }
    });
    el('gBack').addEventListener('click', () => close());
    el('oAgain').addEventListener('click', () => restart());
    el('oHome').addEventListener('click', () => close());
    window.addEventListener('resize', resize);
  });

  // Android back button
  window.kmBack = function () {
    if (cur) { close(); return true; }
    return KM.onBack ? KM.onBack() : false;
  };
})();
