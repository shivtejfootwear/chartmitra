// Neon City sound: everything synthesized with WebAudio (no sound files).
// Ocean waves by distance to water, sand/road footsteps, car/bike/boat engines, gunshots, horn, siren, city hum.
(function () {
  const S = { ready: false, on: true };
  let ac, master, noiseBuf;
  function noise(sec) { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); let br = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; br = (br + 0.02 * w) / 1.02; d[i] = w * 0.5 + br * 3.5; } return b; }
  function loopNoise(type, freq, q) { const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7; const g = ac.createGain(); g.gain.value = 0; src.connect(f); f.connect(g); g.connect(master); src.start(); return { f, g }; }
  S.setOn = function (on) { S.on = on; if (master) master.gain.setTargetAtTime(on ? 0.8 : 0, ac.currentTime, 0.05); };
  S.init = function () {
    if (S.ready) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = 0.8; const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    noiseBuf = noise(3);
    S.waves = loopNoise('lowpass', 420, 0.5); S.foam = loopNoise('highpass', 2400, 0.5);
    S.city = loopNoise('bandpass', 260, 0.6); S.wind = loopNoise('bandpass', 700, 0.4);
    S.water = loopNoise('lowpass', 900, 0.8); S.rainL = loopNoise('highpass', 1400, 0.4);
    // engine: two detuned saws + square sub through a lowpass
    const ef = ac.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 600; ef.Q.value = 3; const eg = ac.createGain(); eg.gain.value = 0; ef.connect(eg); eg.connect(master);
    S.eng = [['sawtooth', 1], ['sawtooth', 1.01], ['square', 0.5]].map((o) => { const os = ac.createOscillator(); os.type = o[0]; os.frequency.value = 50; os.connect(ef); os.start(); return { os, k: o[1] }; });
    S.engF = ef; S.engG = eg;
    S.siren = (() => { const os = ac.createOscillator(); os.type = 'triangle'; const g = ac.createGain(); g.gain.value = 0; os.connect(g); g.connect(master); os.start(); return { os, g }; })();
    S.ready = true; loadSamples();
  };
  // ---------- recorded samples (engine recording + Kenney RPG Audio CC0), decoded from embedded data ----------
  const SB = {};
  function loadSamples() { const A = (window.KM_ASSETS || {}).sounds; if (!A) return; Object.keys(A).forEach((k) => { try { const bin = atob(A[k].split(',')[1]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    ac.decodeAudioData(u.buffer, (buf) => { SB[k] = buf; if (k === 'engine') { const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; const g = ac.createGain(); g.gain.value = 0; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 4000; src.connect(f); f.connect(g); g.connect(master); src.start(); S.engS = { src, g, f }; } }, () => {}); } catch (e) {} }); }
  function play(k, vol, rate) { const b = SB[k]; if (!b || !S.ready) return false; const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate || 1; const g = ac.createGain(); g.gain.value = vol; s.connect(g); g.connect(master); s.start(); return true; }
  S.sample = play;
  S.door = function (open, car) { if (!S.ready) return; if (car) play('metalLatch', 0.7, 0.8); else play(open ? (Math.random() < 0.5 ? 'doorOpen_1' : 'doorOpen_2') : (Math.random() < 0.5 ? 'doorClose_1' : 'doorClose_2'), 0.7); };
  S.cloth = function () { play('cloth1', 0.6); };
  const now = () => ac.currentTime;
  function burst(dur, type, freq, q, vol, attack, rate) {
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = rate || 1; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(), t = now(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (attack || 0.004)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t, Math.random() * 2); src.stop(t + dur + 0.05); return g;
  }
  function thump(freq, dur, vol) { const os = ac.createOscillator(), g = ac.createGain(), t = now(); os.type = 'sine'; os.frequency.setValueAtTime(freq, t); os.frequency.exponentialRampToValueAtTime(freq * 0.35, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); os.connect(g); g.connect(master); os.start(t); os.stop(t + dur + 0.05); }
  S.step = function (surface, run) {
    if (!S.ready) return; const v = run ? 1.25 : 1;
    if (surface !== 'sand' && surface !== 'water' && play('step' + Math.floor(Math.random() * 10), (surface === 'grass' ? 0.32 : 0.48) * v, 0.92 + Math.random() * 0.16)) return;
    if (surface === 'sand') { burst(0.22, 'lowpass', 1100, 0.6, 0.22 * v, 0.03, 0.8); }
    else if (surface === 'water') { burst(0.3, 'bandpass', 700, 1, 0.25 * v, 0.02, 0.7); }
    else if (surface === 'grass') { burst(0.14, 'bandpass', 1600, 0.8, 0.14 * v, 0.01); }
    else { burst(0.08, 'bandpass', 2400, 1.4, 0.2 * v, 0.002); thump(140, 0.07, 0.25 * v); }
  };
  S.shot = function (id, dist) {
    if (!S.ready) return; const fall = 1 / (1 + (dist || 0) / 25);
    if (id === 'sniper') { burst(0.9, 'lowpass', 2600, 0.7, 1.0 * fall, 0.002); thump(90, 0.45, 0.9 * fall); setTimeout(() => S.ready && burst(0.8, 'lowpass', 900, 0.6, 0.18 * fall, 0.05), 260); }
    else if (id === 'shotgun') { burst(0.45, 'lowpass', 1700, 0.7, 0.95 * fall, 0.002); thump(75, 0.32, 0.9 * fall); }
    else if (id === 'smg') { burst(0.12, 'bandpass', 2300, 0.9, 0.55 * fall, 0.002); thump(150, 0.09, 0.4 * fall); }
    else if (id === 'rifle') { burst(0.2, 'bandpass', 1500, 0.8, 0.75 * fall, 0.002); thump(110, 0.14, 0.6 * fall); }
    else { burst(0.28, 'bandpass', 1900, 0.9, 0.7 * fall, 0.002); thump(160, 0.16, 0.5 * fall); }
  };
  S.horn = function () { if (!S.ready) return; const t = now(); [392, 494].forEach((f) => { const os = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; os.type = 'square'; os.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.02); g.gain.setValueAtTime(0.12, t + 0.4); g.gain.linearRampToValueAtTime(0, t + 0.48); os.connect(lp); lp.connect(g); g.connect(master); os.start(t); os.stop(t + 0.5); }); };
  // tiny UI tick: n clicks (the hidden map switch: 2 = on, 1 = off)
  S.tap = function (n) { if (!S.ready) return; const t0 = now(); for (let i = 0; i < (n || 1); i++) { const t = t0 + i * 0.11, os = ac.createOscillator(), g = ac.createGain(); os.type = 'square'; os.frequency.setValueAtTime(1800, t); os.frequency.exponentialRampToValueAtTime(700, t + 0.03);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045); os.connect(g); g.connect(master); os.start(t); os.stop(t + 0.06); } };
  S.splash = function () { if (S.ready) burst(0.7, 'lowpass', 1400, 0.5, 0.5, 0.01, 0.6); };
  S.crash = function (v) { if (S.ready) { burst(0.5, 'lowpass', 1800, 0.5, Math.min(1, v), 0.002); thump(70, 0.3, Math.min(1, v)); } };
  S.flesh = function (fem, dist) {
    if (!S.ready) return; const fall = 1 / (1 + (dist || 0) / 20); burst(0.14, 'lowpass', 700, 1, 0.7 * fall, 0.002); thump(85, 0.14, 0.6 * fall);
    const t = now() + 0.05, os = ac.createOscillator(), bp = ac.createBiquadFilter(), g = ac.createGain(), f0 = fem ? 330 : 145;
    os.type = 'sawtooth'; os.frequency.setValueAtTime(f0 * 1.15, t); os.frequency.exponentialRampToValueAtTime(f0 * 0.62, t + 0.38);
    bp.type = 'bandpass'; bp.frequency.value = fem ? 1100 : 750; bp.Q.value = 2.2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22 * fall, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    os.connect(bp); bp.connect(g); g.connect(master); os.start(t); os.stop(t + 0.45);
  };
  S.explode = function (dist) { if (!S.ready) return; const f = 1 / (1 + (dist || 0) / 30); burst(1.6, 'lowpass', 900, 0.6, 1.0 * f, 0.004, 0.6); thump(55, 0.9, 1.0 * f); burst(0.6, 'bandpass', 2400, 0.7, 0.4 * f, 0.002); };
  S.thunder = function () { if (!S.ready) return; burst(2.8, 'lowpass', 320, 0.5, 0.9, 0.08, 0.5); thump(40, 2.2, 0.6); };
  S.hit = function () { if (S.ready) burst(0.08, 'highpass', 3000, 1, 0.25, 0.002); };
  // called every frame with the world state around the listener
  S.update = function (st) {
    if (!S.ready) return; const t = now(), k = 0.15;
    const sea = Math.max(0, 1 - st.shore / 45), swell = 0.55 + 0.45 * Math.sin(t * 0.55) * Math.sin(t * 0.23 + 1);
    S.waves.g.gain.setTargetAtTime(sea * (0.35 + 0.45 * swell), t, k); S.foam.g.gain.setTargetAtTime(sea * sea * 0.12 * swell * swell, t, k);
    S.waves.f.frequency.setTargetAtTime(300 + swell * 380, t, k);
    S.city.g.gain.setTargetAtTime(st.land ? 0.07 * (1 - sea * 0.7) : 0.01, t, 0.5);
    S.wind.g.gain.setTargetAtTime(0.02 + (st.veh ? Math.min(0.12, Math.abs(st.speed) / 250) : 0), t, 0.3);
    S.rainL.g.gain.setTargetAtTime((st.rain || 0) * 0.22, t, 0.5);
    S.water.g.gain.setTargetAtTime(st.veh === 'boat' ? 0.1 + Math.abs(st.speed) / 80 : st.swim ? 0.12 : 0, t, 0.2);
    const sp = Math.abs(st.speed || 0), base = st.veh === 'bike' ? 70 : st.veh === 'boat' ? 38 : 45, gear = st.veh === 'boat' ? sp / 22 : (sp % 9) / 9;
    const f = base + sp * (st.veh === 'bike' ? 3.2 : 2.2) + gear * 25 + (st.gas ? 12 : 0);
    S.eng.forEach((e) => e.os.frequency.setTargetAtTime(f * e.k, t, 0.06));
    S.engF.frequency.setTargetAtTime(350 + sp * 22 + (st.gas ? 500 : 0), t, 0.08);
    const car = st.veh === 'car' && S.engS; S.engG.gain.setTargetAtTime(st.veh ? (car ? 0.018 : 0.07 + (st.gas ? 0.05 : 0)) : 0, t, 0.1);
    if (S.engS) { S.engS.g.gain.setTargetAtTime(car ? 0.3 + (st.gas ? 0.18 : 0) : 0, t, 0.12); S.engS.src.playbackRate.setTargetAtTime(0.72 + Math.min(1.3, sp / 30) + gear * 0.18 + (st.gas ? 0.06 : 0), t, 0.08); S.engS.f.frequency.setTargetAtTime(1800 + sp * 120 + (st.gas ? 1500 : 0), t, 0.1); }
    const sir = st.siren || 0; S.siren.g.gain.setTargetAtTime(sir * 0.06, t, 0.3); S.siren.os.frequency.setTargetAtTime(700 + 260 * Math.sign(Math.sin(t * 5)), t, 0.03);
  };

  // ---------- punches, cash, animals, jets ----------
  S.whoosh = function () { if (S.ready) burst(0.18, 'bandpass', 900, 1.2, 0.16, 0.03); };
  S.punch = function () { if (!S.ready) return; thump(120, 0.18, 0.7); burst(0.09, 'lowpass', 1300, 0.8, 0.45, 0.002); };
  S.cash = function () { if (!S.ready) return; play('handleCoins', 0.55); [1318, 1760].forEach((f, i) => { const os = ac.createOscillator(), g = ac.createGain(), t = now() + i * 0.07; os.type = 'square'; os.frequency.value = f; g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); os.connect(g); g.connect(master); os.start(t); os.stop(t + 0.17); }); };
  S.animal = function (kind, mood, dist) {
    if (!S.ready) return; const v = Math.min(1, 1.2 / (1 + (dist || 0) / 10)) * (mood ? 1 : 0.55), t = now(), k = mood === 2 ? 1.6 : mood === 1 ? 1.15 : 1;
    const voice = (f0, f1, dur, vib, vibR, bright) => { const os = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter(), l = ac.createOscillator(), lg = ac.createGain(); os.type = 'sawtooth'; os.frequency.setValueAtTime(f0, t); os.frequency.linearRampToValueAtTime(f1, t + dur);
      l.frequency.value = vibR; lg.gain.value = vib; l.connect(lg); lg.connect(os.frequency); fl.type = 'bandpass'; fl.frequency.value = f0 * (bright || 3); fl.Q.value = 1.1;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.4, t + 0.05); g.gain.setValueAtTime(v * 0.4, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + dur); os.connect(fl); fl.connect(g); g.connect(master); os.start(t); l.start(t); os.stop(t + dur + 0.05); l.stop(t + dur + 0.05); };
    if (kind === 'sheep') voice(330 * (mood ? 1.2 : 1), 280, 0.7 * k, 45, 23); else if (kind === 'goat') voice(430, 360, 0.6 * k, 75, 29, 4); else if (kind === 'cow') voice(150, 112, 1.4 * k, 6, 5, 2.5); else if (kind === 'camel') voice(110, 70, 1.0 * k, 30, 12, 2);
    else for (let i = 0; i < (mood ? 6 : 3); i++) { const os = ac.createOscillator(), g = ac.createGain(), tt = t + i * (mood ? 0.09 : 0.14); os.type = 'square'; os.frequency.setValueAtTime(mood ? 950 : 640, tt); os.frequency.exponentialRampToValueAtTime(mood ? 1600 : 420, tt + 0.08); g.gain.setValueAtTime(v * 0.12, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + 0.1); os.connect(g); g.connect(master); os.start(tt); os.stop(tt + 0.12); }
    if (mood) burst(0.12, 'lowpass', 700, 0.7, 0.45 * v, 0.002);
  };
  S.jet = function (lvl) { if (!S.ready) return; if (!S.jetL) { S.jetL = loopNoise('lowpass', 800, 0.6); const os = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); os.type = 'sawtooth'; os.frequency.value = 1900; f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = 6; g.gain.value = 0; os.connect(f); f.connect(g); g.connect(master); os.start(); S.jetW = g; }
    const t = now(); S.jetL.g.gain.setTargetAtTime(lvl * lvl * 0.9, t, 0.3); S.jetW.gain.setTargetAtTime(lvl * lvl * 0.04, t, 0.3); };
  // ---------- music: a small step sequencer for the club, the bar and the car radio ----------
  const MUS = {
    club: { bpm: 124, key: 57, kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', bass: [0, null, 12, 0, null, 0, 12, null, -2, null, 10, -2, 3, null, 15, 3], chords: [[0, 3, 7], [-2, 2, 5], [3, 7, 10], [-4, 0, 3]], chordAt: '..x...x...x...x.', lead: [12, null, 15, null, 19, 17, 15, null], wave: 'sawtooth' },
    lounge: { bpm: 86, key: 50, kick: 'x.........x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: [0, null, null, 7, null, null, 5, null, 3, null, null, 10, null, null, 7, null], chords: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]], chordAt: 'x.......x.......', lead: [], wave: 'triangle', soft: true },
    neon: { bpm: 108, key: 52, kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: [0, 0, 12, 0, 0, 0, 12, 0, -4, -4, 8, -4, -2, -2, 10, -2], chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2]], chordAt: 'x.......x.......', lead: [12, 15, 19, 24, 19, 15, 12, 15], wave: 'square' },
    beach: { bpm: 90, key: 55, kick: '..x.......x.....', snare: '........x.......', hat: '..x...x...x...x.', bass: [0, null, null, 0, 7, null, 5, null, 3, null, null, 3, 5, null, 7, null], chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]], chordAt: '..x...x...x...x.', lead: [], wave: 'square' },
    desi: { bpm: 100, key: 62, kick: 'x..x..x.x..x.x..', snare: '......x.......x.', hat: 'x.xx.xx.x.xx.xx.', bass: [0, null, null, 0, null, null, 7, null, 0, null, null, 0, null, 5, 7, null], chords: [], chordAt: '', lead: [12, 14, 16, 19, 21, 19, 16, 14, 12, null, 9, null, 12, 14, 12, null], wave: 'square', pluck: true }
  };
  let musG, musStyle = null, musStep = 0, musNext = 0;
  const nf = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function mNote(n, t, dur, type, vol, cut) { const os = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); os.type = type; os.frequency.value = nf(n); f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur); os.connect(f); f.connect(g); g.connect(musG); os.start(t); os.stop(t + dur + 0.05); }
  function mNoise(t, dur, type, freq, vol) { const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = noiseBuf; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); src.connect(f); f.connect(g); g.connect(musG); src.start(t, Math.random() * 2); src.stop(t + dur + 0.05); }
  function mKick(t, soft) { const os = ac.createOscillator(), g = ac.createGain(); os.frequency.setValueAtTime(soft ? 90 : 130, t); os.frequency.exponentialRampToValueAtTime(42, t + 0.22); g.gain.setValueAtTime(soft ? 0.5 : 0.95, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); os.connect(g); g.connect(musG); os.start(t); os.stop(t + 0.32); }
  S.music = function (style, vol) {
    if (!S.ready) return; if (!musG) { musG = ac.createGain(); musG.gain.value = 0; musG.connect(master); }
    musG.gain.setTargetAtTime(style ? vol * 0.32 : 0, now(), 0.4); if (!style) { musStyle = null; return; }
    const M = MUS[style]; if (style !== musStyle) { musStyle = style; musStep = 0; musNext = now() + 0.05; }
    const sd = 60 / M.bpm / 4;
    while (musNext < now() + 0.2) { const i = musStep % 16, t = musNext, bar = Math.floor(musStep / 16) % 4;
      if (M.kick[i] === 'x') mKick(t, M.soft); if (M.snare[i] === 'x') mNoise(t, M.soft ? 0.08 : 0.16, 'bandpass', 1900, M.soft ? 0.12 : 0.3); if (M.hat[i] === 'x') mNoise(t, 0.04, 'highpass', 7500, M.soft ? 0.05 : 0.1);
      const b = M.bass[i]; if (b != null) mNote(M.key - 12 + b + (M.chords.length ? M.chords[bar][0] : 0), t, sd * 1.8, 'sawtooth', 0.22, 500);
      if (M.chordAt[i] === 'x' && M.chords.length) M.chords[bar].forEach((c) => mNote(M.key + 12 + c, t, M.soft ? sd * 7 : sd * 1.4, M.wave === 'square' ? 'square' : 'triangle', M.soft ? 0.07 : 0.05, M.soft ? 1800 : 2600));
      if (M.lead.length && i % 2 === 0) { const ln = M.lead[(musStep / 2) % M.lead.length]; if (ln != null) mNote(M.key + 12 + ln, t, M.pluck ? sd * 1.2 : sd * 1.8, M.wave, M.pluck ? 0.09 : 0.05, M.pluck ? 3200 : 2200); }
      musStep++; musNext += sd; }
  };
  window.NCSound = S;
})();
