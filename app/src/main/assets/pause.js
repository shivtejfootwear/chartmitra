// Pause the game and silence all sound when the app goes to the background; resume where it left off.
(function () {
  const A = window.AudioContext || window.webkitAudioContext; const list = [];
  if (A) { const P = function (o) { const c = new A(o); list.push(c); return c; }; P.prototype = A.prototype; window.AudioContext = P; window.webkitAudioContext = P; }
  window.kmPaused = false;
  window.kmPause = function (p) { window.kmPaused = !!p; list.forEach((c) => { try { if (p) c.suspend(); else c.resume(); } catch (e) {} }); document.querySelectorAll('audio,video').forEach((m) => { try { if (p) m.pause(); } catch (e) {} }); };
  document.addEventListener('visibilitychange', () => window.kmPause(document.hidden));
  window.addEventListener('pagehide', () => window.kmPause(true)); window.addEventListener('blur', () => { if (document.hidden) window.kmPause(true); });
})();
