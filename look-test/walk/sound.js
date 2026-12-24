// Clawdvania 2.5D: sound. Everything is generated with Web Audio, started by the first key or click.
//
//   const S = CLAWDVANIA_SOUND({ muted });   S.start(); S.event(e, g); S.tick(g, dt, E); S.toggle(); S.pause(true)
//
// event() plays the engine's events (walk/engine.js pushes them in step()); tick() moves the bed of sound (wind, water,
// birds, crickets, the pad's chord by region) with the walk.
(function (root) {
root.CLAWDVANIA_SOUND = function (opts) {
  let noiseBuf = null, ac = null, out = null, muted = !!opts.muted, amb = null;
  const AC = window.AudioContext || window.webkitAudioContext;
  function start() {
    if (ac || !AC) return;
    ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.8;
    // everything goes through one low-pass, wide open in the air and closing in under water
    const muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 18000; muffle.Q.value = 0.5; out.connect(muffle); muffle.connect(ac.destination);
    // a second of noise, reused by every noisy sound
    const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0);
    let b0 = 0; for (let i = 0; i < d.length; i++) { b0 = 0.985 * b0 + 0.15 * (Math.random() * 2 - 1); d[i] = b0; }
    noiseBuf = nb;
    // wind: brown noise through a slowly moving low-pass
    const wind = ac.createBufferSource(); wind.buffer = nb; wind.loop = true;
    const wf = ac.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 500;
    const wg = ac.createGain(); wg.gain.value = 0.0;
    wind.connect(wf); wf.connect(wg); wg.connect(out); wind.start();
    // a soft pad: two detuned triangles through a low-pass, the chord changing with the place
    const padG = ac.createGain(); padG.gain.value = 0; const padF = ac.createBiquadFilter(); padF.type = 'lowpass'; padF.frequency.value = 900; padF.Q.value = 0.3;
    const oscs = [0, 1, 2, 3].map((k) => { const o = ac.createOscillator(); o.type = 'triangle'; o.detune.value = (k % 2 ? 6 : -6); o.connect(padF); o.start(); return o; });
    padF.connect(padG); padG.connect(out);
    // the leaf glide: a soft rush of air while he floats, brighter the faster he goes
    const gsrc = ac.createBufferSource(); gsrc.buffer = nb; gsrc.loop = true;
    const gf = ac.createBiquadFilter(); gf.type = 'bandpass'; gf.frequency.value = 900; gf.Q.value = 0.7;
    const gg = ac.createGain(); gg.gain.value = 0; gsrc.connect(gf); gf.connect(gg); gg.connect(out); gsrc.start(0, 0.5);
    // water: a low lapping near the shore and on the surface, a dull hum under it
    const wsrc = ac.createBufferSource(); wsrc.buffer = nb; wsrc.loop = true;
    const lf = ac.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 420; lf.Q.value = 0.9;
    const lg = ac.createGain(); lg.gain.value = 0; wsrc.connect(lf); lf.connect(lg); lg.connect(out); wsrc.start(0, 1.1);
    amb = { wf, wg, padG, oscs, chord: -1, critT: 0, birdT: 0, gf, gg, lf, lg, muffle, blubT: 0 };
  }
  const now = () => ac.currentTime;
  function env(node, peak, a, d, t0) { const g = ac.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); node.connect(g); g.connect(out); return g; }
  function tone(freq, peak, a, d, type = 'sine', t0 = now()) { const o = ac.createOscillator(); o.type = type; o.frequency.value = freq; env(o, peak, a, d, t0); o.start(t0); o.stop(t0 + a + d + 0.05); return o; }
  function noise(peak, a, d, f, q = 1, type = 'bandpass', t0 = now()) { const s = ac.createBufferSource(); s.buffer = noiseBuf; const bf = ac.createBiquadFilter(); bf.type = type; bf.frequency.value = f; bf.Q.value = q; s.connect(bf); env(bf, peak, a, d, t0); s.start(t0, Math.random()); s.stop(t0 + a + d + 0.05); return { s, bf }; }
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36];
  const hz = (semi) => 440 * Math.pow(2, (semi - 9) / 12);   // semitones above middle C
  function event(e, g) {
    if (!ac) return;
    const t0 = now();
    switch (e.k) {
      case 'step': noise(0.05 + 0.05 * e.v, 0.002, 0.05, 1800 + Math.random() * 1400, 1.4); break;
      case 'jump': { const n = noise(0.07, 0.01, 0.2, 700, 0.8); n.bf.frequency.exponentialRampToValueAtTime(2400, t0 + 0.2); tone(hz(19 + Math.random()), 0.03, 0.005, 0.12, 'sine'); break; }
      case 'djump': { const n = noise(0.06, 0.01, 0.3, 1200, 0.8); n.bf.frequency.exponentialRampToValueAtTime(4200, t0 + 0.3); tone(hz(24), 0.035, 0.005, 0.3); tone(hz(31), 0.02, 0.02, 0.35); break; }
      case 'kick': noise(0.08, 0.002, 0.12, 900, 1.2); tone(hz(16), 0.03, 0.005, 0.1); break;
      case 'land': { const v = Math.min(1, e.v / 18); if (v < 0.15) break; noise(0.12 * v, 0.002, 0.12, 400, 0.9, 'lowpass'); const o = tone(120, 0.15 * v, 0.003, 0.12); o.frequency.exponentialRampToValueAtTime(55, t0 + 0.12); break; }
      case 'wisp': { const L = PENTA.length, k = (e.n - 1) % (2 * L - 2), r = PENTA[k < L ? k : 2 * L - 2 - k];   // up the scale and back down, however many he has
         tone(hz(24 + r), 0.06, 0.004, 1.4); tone(hz(36 + r), 0.025, 0.004, 0.9); tone(hz(31 + r), 0.02, 0.06, 1.6, 'triangle'); break; }
      case 'lantern': { const n = noise(0.05, 0.08, 0.5, 300, 0.7, 'lowpass'); n.bf.frequency.exponentialRampToValueAtTime(1400, t0 + 0.4); tone(hz(28), 0.03, 0.3, 1.5, 'triangle', t0 + 0.4); tone(hz(35), 0.02, 0.3, 1.5, 'sine', t0 + 0.5); break; }
      case 'drop': noise(0.05, 0.005, 0.15, 600, 1); break;
      case 'sit': [0, 4, 7].forEach((s, i) => tone(hz(12 + s), 0.025, 0.4, 2.2, 'triangle', t0 + i * 0.12)); break;
      case 'stand': tone(hz(19), 0.025, 0.01, 0.2); break;
      case 'start': [0, 7, 12, 16].forEach((s, i) => tone(hz(12 + s), 0.03, 0.05, 1.8, 'triangle', t0 + i * 0.18)); break;
      case 'stroke': { const n = noise(0.05, 0.01, 0.3, 500, 1.2, 'lowpass'); n.bf.frequency.exponentialRampToValueAtTime(1200, t0 + 0.25);
        for (let k = 0; k < 3; k++) { const o = tone(180 + Math.random() * 140, 0.025, 0.004, 0.09, 'sine', t0 + 0.05 + k * 0.07); o.frequency.exponentialRampToValueAtTime(420 + Math.random() * 200, t0 + 0.13 + k * 0.07); }   // bubbles
        break; }
      case 'splash': noise(0.12, 0.004, 0.5, 900, 0.6); noise(0.06, 0.02, 0.8, 2600, 0.8); break;
      case 'bounce': { const o = tone(150, 0.16, 0.004, 0.3, 'triangle'); o.frequency.exponentialRampToValueAtTime(520, t0 + 0.18); tone(hz(24), 0.03, 0.01, 0.4); noise(0.05, 0.004, 0.12, 500, 0.8, 'lowpass'); break; }
      case 'dash': { const n = noise(0.10, 0.006, 0.26, 900, 0.7); n.bf.frequency.exponentialRampToValueAtTime(5200, t0 + 0.12); tone(hz(31), 0.03, 0.004, 0.22); tone(hz(38), 0.018, 0.02, 0.35); break; }
      case 'veil': if (e.open) { [0, 3, 7, 10].forEach((s, i) => tone(hz(24 + s), 0.03, 0.01, 1.2, 'triangle', t0 + i * 0.05)); noise(0.06, 0.02, 0.7, 2200, 0.5); } else { const o = tone(110, 0.05, 0.05, 0.7, 'triangle'); o.frequency.exponentialRampToValueAtTime(82, t0 + 0.6); } break;
      case 'glide': { const n = noise(0.035, 0.08, 0.6, 500, 0.6, 'lowpass'); n.bf.frequency.exponentialRampToValueAtTime(1500, t0 + 0.5); break; }
      case 'ability': [0, 7, 12, 19, 24].forEach((s, i) => { tone(hz(19 + s), 0.04, 0.02, 2.4, 'triangle', t0 + i * 0.09); tone(hz(31 + s), 0.015, 0.02, 1.6, 'sine', t0 + i * 0.09); }); break;
      case 'gate': { const n = noise(0.14, 0.02, 1.6, 180, 0.7, 'lowpass'); n.bf.frequency.exponentialRampToValueAtTime(90, t0 + 1.4); const o = tone(70, 0.12, 0.05, 1.5, 'triangle'); o.frequency.exponentialRampToValueAtTime(42, t0 + 1.3); noise(0.2, 0.002, 0.35, 260, 0.8, 'lowpass', t0 + 1.25); [0, 7, 12].forEach((s, i) => tone(hz(12 + s), 0.03, 0.1, 2.4, 'triangle', t0 + 1.4 + i * 0.15)); break; }
      // every light rising from the garden, one small bell each, and a chord as the figure stands in the sky (the timing is glowMesh's)
      case 'finale': for (let i = 0; i < 48; i++) { const u = i / 47; tone(hz(24 + PENTA[(i * 5 + (i >> 2)) % 11]), 0.014 + 0.012 * u, 0.005, 1.6, 'sine', t0 + 2 + u * 5.4 + Math.random() * 0.06); }
        [0, 7, 12, 16, 19, 23, 28].forEach((s, i) => { tone(hz(7 + s), 0.04, 0.9, 6, 'triangle', t0 + 8.6 + i * 0.22); tone(hz(19 + s), 0.014, 0.9, 5, 'sine', t0 + 8.7 + i * 0.22); }); break;
      case 'end': [0, 4, 7, 11, 14, 19, 24].forEach((s, i) => { tone(hz(12 + s), 0.035, 0.08, 3.2, 'triangle', t0 + 0.4 + i * 0.32); tone(hz(24 + s), 0.012, 0.08, 2.4, 'sine', t0 + 0.4 + i * 0.32); }); break;
    }
  }
  // the bed of sound follows the walk: wind, birds at dusk, crickets at blue hour, the pad's chord by place
  function tick(g, dt, E) {
    if (!ac || !amb) return;
    const t0 = now(), x = g.p.x, blue = E.blueAt(x), reg = E.regionAt(x), deep = g.p.y < 2 && reg.deep ? 1 : 0;
    const gust = 0.5 + 0.5 * Math.sin(g.t * 0.23) * Math.sin(g.t * 0.071 + 1);
    amb.wg.gain.setTargetAtTime(g.mode === 'title' ? 0.05 : (0.05 + 0.07 * gust) * (1 - 0.6 * deep), t0, 0.5);
    amb.wf.frequency.setTargetAtTime(300 + 700 * gust, t0, 0.8);
    if (reg.id !== amb.chord) { amb.chord = reg.id; (reg.chord || [0, 4, 7, 12]).forEach((s, k) => amb.oscs[k].frequency.setTargetAtTime(hz(s - 12), t0, 1.5)); }
    amb.padG.gain.setTargetAtTime(g.mode === 'end' ? 0.0 : 0.022 + 0.01 * g.a.sit, t0, 1.2);
    // the glide's rush of air, and the water: lapping by how close he is to a surface, muffled once he's under
    const P = g.p, sp = Math.hypot(P.vx, P.vy);
    amb.gg.gain.setTargetAtTime((g.a.glide || 0) * (0.05 + 0.04 * Math.min(1, sp / 8)), t0, 0.12);
    amb.gf.frequency.setTargetAtTime(700 + 120 * sp, t0, 0.2);
    let near = 0; for (const w of E.WATER || []) { const dx = Math.max(w.x0 - x, 0, x - w.x1), dy = Math.abs(P.y - w.top); near = Math.max(near, Math.max(0, 1 - Math.hypot(dx, dy * 0.7) / 14)); }
    const under = g.cam.wet || 0;
    amb.lg.gain.setTargetAtTime(near * (0.045 + 0.025 * Math.sin(g.t * 1.3) * Math.sin(g.t * 0.47 + 1)) + under * 0.05, t0, 0.4);
    amb.lf.frequency.setTargetAtTime(under > 0.5 ? 160 : 420, t0, 0.5);
    amb.muffle.frequency.setTargetAtTime(under > 0.5 ? 650 : 18000, t0, 0.15);
    // birds: little falling chirps at dusk, rarer later
    amb.birdT -= dt;
    if (amb.birdT < 0 && g.mode !== 'end') { amb.birdT = 1.5 + Math.random() * 4; if (Math.random() < 1 - blue && !deep) { const f = 2400 + Math.random() * 1800; for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) { const o = tone(f, 0.012, 0.005, 0.08, 'sine', t0 + k * 0.11); o.frequency.exponentialRampToValueAtTime(f * 0.7, t0 + k * 0.11 + 0.08); } } }
    // crickets: pulsed high tones at blue hour
    amb.critT -= dt;
    if (amb.critT < 0) { amb.critT = 0.35 + Math.random() * 0.5; const k = blue * (deep ? 0.3 : 1); if (k > 0.1 && Math.random() < k) { const f = 4300 + Math.random() * 500; for (let j = 0; j < 3; j++) tone(f, 0.006 * k, 0.004, 0.03, 'sine', t0 + j * 0.045); } }
  }
  function toggle() { muted = !muted; if (out) out.gain.setTargetAtTime(muted ? 0 : 0.8, now(), 0.05); return muted; }
  // a hidden tab goes quiet, and picks up where it was when he comes back
  function pause(on) { if (!ac) return; const p = on ? ac.suspend && ac.suspend() : ac.resume && ac.resume(); if (p && p.catch) p.catch(() => {}); }
  return { start, event, tick, toggle, pause, get muted() { return muted; } };
};
})(typeof window !== 'undefined' ? window : globalThis);
