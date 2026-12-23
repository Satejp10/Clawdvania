// Clawdvania 2.5D page: plays a level with WebGL2 (the same way look-test/render-walk25d.py draws it offline),
// with keys, mouse and touch, generated sound, and the title and ending cards. Needs walk/engine.js and a level.
(function () {
  const qs0 = new URLSearchParams(location.search), levels = window.CLAWDVANIA_LEVELS || {}, WORLD = window.CLAWDVANIA_WORLD;
  // the world (walk/world.js) unless the address names one act (?level=old-oak plays that act on its own, as before);
  // in the world, LEVEL is the room Clawd is in, and E and LV change when he goes through an exit
  const inWorld = !!WORLD && !levels[qs0.get('level')];
  let LEVEL = inWorld ? WORLD.start[0] : levels[qs0.get('level')] ? qs0.get('level') : 'walk-home';
  let E = null, LV = null;

  // ---- the save: what Clawd carries between acts (abilities), the shortcuts opened in each act, the best run
  // of each act. Kept in this browser (localStorage); ?fresh=1 plays without it, the Acts menu can forget it.
  const SAVE_KEY = 'clawdvania.walk25d.save.v1';
  const Save = {
    data: (() => { if (qs0.get('fresh') === '1') return {}; try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (e) { return {}; } })(),
    write() { if (qs0.get('fresh') === '1') return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* private mode: play on without saving */ } },
    forget() { this.data = {}; try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } },
  };
  const W = () => (Save.data.world = Save.data.world || { wisps: {}, carried: [], rested: false, visited: {} });
  // the room as a level: its own data, the world's changes on top, the night look once he has rested at home
  function loadRoom(room) { LEVEL = room; LV = WORLD.roomLevel(levels, room, { night: W().rested }); E = makeEngine(LV); W().visited[room] = true; }
  if (inWorld) {
    const at = W().at, room = qs0.get('room');
    loadRoom(levels[room] && WORLD.rooms[room] ? room : at && WORLD.rooms[at.room] ? at.room : WORLD.start[0]);
  } else { E = makeEngine(levels[LEVEL]); LV = E.LV; }
  // where a new game in this room starts: ?entry=, the save's rest point in this room, or the world's start
  function startAt(entry) {
    if (!inWorld) return null;
    const pick = (k) => E.ENTRIES[k] ? { x: E.ENTRIES[k][0], y: E.ENTRIES[k][1], face: E.ENTRIES[k][2] } : null;
    const at = W().at;
    return pick(entry) || pick(qs0.get('entry')) || (at && at.room === LEVEL && pick(at.entry)) || pick(WORLD.start[0] === LEVEL ? WORLD.start[1] : Object.keys(E.ENTRIES)[0]);
  }
  // a new game of this level, with what the save holds (and ?has=glide,swim or ?open=all for testing)
  function newGame(mode, entry) {
    const g = E.newGame(mode, startAt(entry)), d = Save.data, long = { t: -100 };
    for (const a of Object.keys(d.has || {})) g.has[a] = long;
    for (const id of Object.keys((d.opened || {})[LEVEL] || {})) g.opened[id] = long;
    for (const a of (qs0.get('has') || '').split(',').filter(Boolean)) g.has[a] = long;
    if (qs0.get('open') === 'all') for (const gt of E.GATES) g.opened[gt.id] = long;
    if (inWorld) {                                           // wisps found in this room before stay found; the ones not yet taken home follow him
      const w = W(), mine = w.wisps[LEVEL] || [];
      for (const i of mine) if (g.wisps[i]) g.wisps[i].gone = true;
      g.carried = w.carried.filter(([r]) => r !== LEVEL).map(() => ({ x: g.p.x, y: g.p.y + 0.4, got: 0 }));
      for (const [r, i] of w.carried) if (r === LEVEL && g.wisps[i]) { g.wisps[i].gone = false; g.wisps[i].got = 0; }
      g.count = worldCount();
      g.autoRest = !w.rested;                                // the first time home, he walks in at the door as the walk home ends
    }
    return g;
  }
  function worldCount() { let n = 0; for (const k in W().wisps) n += W().wisps[k].length; return n; }
  function worldWisps() { let n = 0; for (const k in WORLD.rooms) n += (levels[k].wisps || []).length; return n; }
  function remember(e, g) {
    const d = Save.data;
    if (e.k === 'ability') { (d.has = d.has || {})[e.a] = true; Save.write(); }
    if (e.k === 'gate') { d.opened = d.opened || {}; (d.opened[LEVEL] = d.opened[LEVEL] || {})[e.id] = true; Save.write(); }
    if (inWorld) {
      const w = W();
      if (e.k === 'wisp' && e.i >= 0) { (w.wisps[LEVEL] = w.wisps[LEVEL] || []).push(e.i); w.carried.push([LEVEL, e.i]); Save.write(); }
      if (e.k === 'sit') { w.at = { room: LEVEL, entry: 'bench' }; Save.write(); }
      if (e.k === 'end') { w.carried = []; w.rested = true; w.at = { room: LEVEL, entry: 'door' }; w.rests = (w.rests || 0) + 1; Save.write(); }
      return;
    }
    if (e.k === 'end') { d.acts = d.acts || {}; const b = d.acts[LEVEL] || {};
      d.acts[LEVEL] = { done: true, wisps: Math.max(b.wisps || 0, g.count), of: E.WISPS.length, time: b.time ? Math.min(b.time, g.playT) : g.playT }; Save.write(); }
  }
  const cv = document.getElementById('view'), busy = document.getElementById('busy'), stage = document.getElementById('stage');
  const titleEl = document.getElementById('title'), endEl = document.getElementById('ending');
  // the cards and messages come from the level (a level may name the next one)
  if (inWorld) { titleEl.querySelector('.sub').textContent = W().rested ? 'the valley, at blue hour' : 'the walk home'; endEl.querySelector('.hint').textContent = 'Press any key or click to go back out'; }
  else if (LV.subtitle) titleEl.querySelector('.sub').textContent = LV.subtitle;
  if (!inWorld && LV.endTitle) endEl.querySelector('h1').textContent = LV.endTitle;
  if (!inWorld && LV.next) { const a = document.createElement('p'); a.className = 'hint'; a.innerHTML = '<a href="?level=' + encodeURIComponent(LV.next.key) + '" style="color:inherit">' + LV.next.label + '</a> (or press N)'; endEl.appendChild(a); }
  const toast = document.createElement('div');
  toast.style.cssText = 'position:absolute;left:50%;top:14%;transform:translateX(-50%);padding:10px 18px;border-radius:10px;background:rgba(10,14,30,.62);color:#fff3dc;font:15px/1.4 system-ui,sans-serif;text-align:center;opacity:0;transition:opacity .6s;pointer-events:none;max-width:80%';
  (titleEl.parentNode || document.body).appendChild(toast);
  let toastT = 0;
  function say(html, secs) { toast.innerHTML = html; toast.style.opacity = 1; toastT = secs; }
  addEventListener('error', (e) => { busy.style.display = 'flex'; busy.textContent = 'The trial stopped with an error: ' + (e.message || e.error) + '. A screenshot of this helps.'; });
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) { busy.innerHTML = 'This browser has no WebGL2, so Clawdvania cannot run here. <a href="v03.html" style="color:#ffcf8a">Play v0.3 instead</a>.'; return; }
  const qs = new URLSearchParams(location.search);
  const askedLook = (qs.get('look') || '').toLowerCase();
  let look = E.LOOK_KEYS.indexOf(askedLook) > 0 ? askedLook : 'auto';
  let quality = qs.get('q') === 'low' ? 'low' : 'high';
  document.getElementById('q').value = quality;

  const progs = {};
  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  for (const k in E.SH) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, E.SH[k].vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, E.SH[k].fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(k + ': ' + gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const info = gl.getActiveUniform(p, i), name = info.name.replace(/\[0\]$/, '');
      u[name] = { loc: gl.getUniformLocation(p, info.name), type: info.type, size: info.size };
    }
    progs[k] = { p, u };
  }
  const SETF = { [gl.FLOAT]: 'uniform1fv', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv' };
  function setUniforms(pr, vals) {
    for (const name in pr.u) {
      if (!(name in vals)) continue;
      const m = pr.u[name], v = vals[name];
      if (m.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(m.loc, false, v);
      else if (m.type === gl.INT || m.type === gl.SAMPLER_2D || m.type === gl.BOOL) gl.uniform1i(m.loc, v);
      else gl[SETF[m.type]](m.loc, typeof v === 'number' ? [v] : v);
    }
  }
  // meshes: 11 floats a vertex (position, normal, colour, material + extra), 32-bit indices
  function upload(m, vao) {
    vao = vao || { vao: gl.createVertexArray(), vb: gl.createBuffer(), ib: gl.createBuffer(), n: 0 };
    gl.bindVertexArray(vao.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vao.vb); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, vao.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.DYNAMIC_DRAW);
    for (const [loc, size, off] of [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 2, 36]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 44, off); }
    gl.bindVertexArray(null);
    vao.n = m.i.length;
    return vao;
  }
  const empty = gl.createVertexArray();
  let statics = null; const dyn = {};

  function tex(w, h, internal, format, type, filter) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  // the shadow map: depth only
  let SM = 0, shadowTex = null, shadowFbo = null;
  function makeShadow() {
    const want = quality === 'low' ? 1024 : E.SHADOW_SIZE; if (want === SM) return; SM = want;
    if (shadowTex) gl.deleteTexture(shadowTex);
    shadowTex = tex(SM, SM, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    shadowFbo = shadowFbo || gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
  }
  // the scene: colour texture + depth renderbuffer, then one post pass to the screen
  let Wp = 0, Hp = 0, sceneTex = null, sceneDepth = null, sceneFbo = null;
  function resize() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, quality === 'low' ? 1 : 1.5);
    let w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    const cap = quality === 'low' ? 960 : 1700; if (w > cap) { h = Math.round(h * cap / w); w = cap; }
    if (w === Wp && h === Hp) return;
    Wp = cv.width = w; Hp = cv.height = h;
    if (sceneTex) gl.deleteTexture(sceneTex); if (sceneDepth) gl.deleteTexture(sceneDepth);
    sceneTex = tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
    sceneDepth = tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    sceneFbo = sceneFbo || gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sceneDepth, 0);
  }
  let lastVP = null;
  // the static world comes in chunks; each frame names the ones in view (vis) and in the shadow map's view (svis)
  function drawMesh(d, f, shadow) {
    if (d.dyn) { const m = dyn[d.dyn]; if (m && m.n) { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); } return; }
    const list = statics[d.mesh]; if (!list) return;
    for (const i of (shadow ? f.svis : f.vis)) { const m = list[i]; if (!m || !m.n) continue; gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); }
  }
  function draw(game, alpha) {
    resize(); makeShadow();
    game.dof = quality !== 'low';
    const f = E.frame(game, look, Wp, Hp, alpha); lastVP = f.VP;
    for (const k in f.dyn) dyn[k] = upload(f.dyn[k], dyn[k]);
    // shadow pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo); gl.viewport(0, 0, SM, SM);
    gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(progs.shadow.p); setUniforms(progs.shadow, f.shadow);
    for (const d of E.SHADOW_DRAWS) drawMesh(d, f, true);
    // scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo); gl.viewport(0, 0, Wp, Hp);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.activeTexture(gl.TEXTURE0);
    for (const d of E.DRAWS) {
      const pr = progs[d.prog]; gl.useProgram(pr.p); setUniforms(pr, Object.assign({ uShadow: 2 }, f.scene));
      if (d.blend === 'add') { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); } else gl.disable(gl.BLEND);
      if (d.depthTest === false) gl.disable(gl.DEPTH_TEST); else gl.enable(gl.DEPTH_TEST);
      gl.depthMask(d.depthWrite !== false);
      if (d.count) { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, d.count); continue; }
      drawMesh(d, f, false);
    }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty);
    // post
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, Wp, Hp);
    for (const p of f.post) {
      const pr = progs[p.prog]; gl.useProgram(pr.p);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sceneDepth);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneTex);
      setUniforms(pr, Object.assign({}, p.u, { uTex: 0, uDepth: 1 }));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
    return f;
  }
  function build(done, quiet) {
    if (!quiet) { busy.style.display = 'flex'; busy.textContent = 'Building the walk…'; }
    setTimeout(() => {
      const M = E.build(quality);
      if (statics) for (const k in statics) for (const c of statics[k]) { gl.deleteBuffer(c.vb); gl.deleteBuffer(c.ib); gl.deleteVertexArray(c.vao); }
      statics = {}; for (const k in M) statics[k] = M[k].map((c) => upload(c));
      busy.style.display = 'none';
      if (done) done();
    }, 30);
  }

  // ---- sound: everything generated with Web Audio, started by the first key or click ----
  const S = (function () {
    let ac = null, out = null, muted = qs.get('mute') === '1', amb = null;
    const AC = window.AudioContext || window.webkitAudioContext;
    function start() {
      if (ac || !AC) return;
      ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.8;
      // everything goes through one low-pass, wide open in the air and closing in under water
      const muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 18000; muffle.Q.value = 0.5; out.connect(muffle); muffle.connect(ac.destination);
      // a second of noise, reused by every noisy sound
      const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0);
      let b0 = 0; for (let i = 0; i < d.length; i++) { b0 = 0.985 * b0 + 0.15 * (Math.random() * 2 - 1); d[i] = b0; }
      S.noise = nb;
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
    function noise(peak, a, d, f, q = 1, type = 'bandpass', t0 = now()) { const s = ac.createBufferSource(); s.buffer = S.noise; const bf = ac.createBiquadFilter(); bf.type = type; bf.frequency.value = f; bf.Q.value = q; s.connect(bf); env(bf, peak, a, d, t0); s.start(t0, Math.random()); s.stop(t0 + a + d + 0.05); return { s, bf }; }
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
        case 'wisp': { const r = PENTA[Math.min(PENTA.length - 1, e.n - 1)]; tone(hz(24 + r), 0.06, 0.004, 1.4); tone(hz(36 + r), 0.025, 0.004, 0.9); tone(hz(31 + r), 0.02, 0.06, 1.6, 'triangle'); break; }
        case 'lantern': { const n = noise(0.05, 0.08, 0.5, 300, 0.7, 'lowpass'); n.bf.frequency.exponentialRampToValueAtTime(1400, t0 + 0.4); tone(hz(28), 0.03, 0.3, 1.5, 'triangle', t0 + 0.4); tone(hz(35), 0.02, 0.3, 1.5, 'sine', t0 + 0.5); break; }
        case 'drop': noise(0.05, 0.005, 0.15, 600, 1); break;
        case 'sit': [0, 4, 7].forEach((s, i) => tone(hz(12 + s), 0.025, 0.4, 2.2, 'triangle', t0 + i * 0.12)); break;
        case 'stand': tone(hz(19), 0.025, 0.01, 0.2); break;
        case 'start': [0, 7, 12, 16].forEach((s, i) => tone(hz(12 + s), 0.03, 0.05, 1.8, 'triangle', t0 + i * 0.18)); break;
        case 'stroke': { const n = noise(0.05, 0.01, 0.3, 500, 1.2, 'lowpass'); n.bf.frequency.exponentialRampToValueAtTime(1200, t0 + 0.25);
          for (let k = 0; k < 3; k++) { const o = tone(180 + Math.random() * 140, 0.025, 0.004, 0.09, 'sine', t0 + 0.05 + k * 0.07); o.frequency.exponentialRampToValueAtTime(420 + Math.random() * 200, t0 + 0.13 + k * 0.07); }   // bubbles
          break; }
        case 'splash': noise(0.12, 0.004, 0.5, 900, 0.6); noise(0.06, 0.02, 0.8, 2600, 0.8); break;
        case 'glide': { const n = noise(0.035, 0.08, 0.6, 500, 0.6, 'lowpass'); n.bf.frequency.exponentialRampToValueAtTime(1500, t0 + 0.5); break; }
        case 'ability': [0, 7, 12, 19, 24].forEach((s, i) => { tone(hz(19 + s), 0.04, 0.02, 2.4, 'triangle', t0 + i * 0.09); tone(hz(31 + s), 0.015, 0.02, 1.6, 'sine', t0 + i * 0.09); }); break;
        case 'gate': { const n = noise(0.14, 0.02, 1.6, 180, 0.7, 'lowpass'); n.bf.frequency.exponentialRampToValueAtTime(90, t0 + 1.4); const o = tone(70, 0.12, 0.05, 1.5, 'triangle'); o.frequency.exponentialRampToValueAtTime(42, t0 + 1.3); noise(0.2, 0.002, 0.35, 260, 0.8, 'lowpass', t0 + 1.25); [0, 7, 12].forEach((s, i) => tone(hz(12 + s), 0.03, 0.1, 2.4, 'triangle', t0 + 1.4 + i * 0.15)); break; }
        case 'end': [0, 4, 7, 11, 14, 19, 24].forEach((s, i) => { tone(hz(12 + s), 0.035, 0.08, 3.2, 'triangle', t0 + 0.4 + i * 0.32); tone(hz(24 + s), 0.012, 0.08, 2.4, 'sine', t0 + 0.4 + i * 0.32); }); break;
      }
    }
    // the bed of sound follows the walk: wind, birds at dusk, crickets at blue hour, the pad's chord by place
    function tick(g, dt) {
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
    return { start, event, tick, toggle, get muted() { return muted; } };
  })();

  // ---- input: keys, touch buttons, and the mouse scheme from the live game ----
  const input = { left: false, right: false, jumpHeld: false, jumpPressed: false, downPressed: false, mouseDir: 0, start: false };
  const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'down', KeyS: 'down' };
  let game = newGame('title');
  const lookName = { auto: 'Follows the walk: painted dusk, then blue hour near home', dusk: 'Painted dusk', blue: 'Blue hour' };
  function setLook(k) { look = k; document.querySelectorAll('[data-look]').forEach((b) => b.classList.toggle('on', b.dataset.look === k)); document.getElementById('lookName').textContent = lookName[k]; }
  setLook(look);
  // R: a fresh walk of the act; in the world, back to where he came into this room (or, after resting, out of the cottage door)
  let cameIn;                                                 // the entry he came into this room by (in the world)
  function restart() {
    if (inWorld && game.mode === 'end') { cameIn = 'door'; game = newGame('play', 'door'); }
    else game = newGame('play', inWorld ? cameIn : undefined);
    endShown = false; endEl.classList.remove('on');
  }
  // going through an exit: a short fade to black, the next room is built, and he walks in at its entry
  const fadeEl = document.createElement('div');
  fadeEl.style.cssText = 'position:absolute;inset:0;background:#05050a;opacity:0;transition:opacity .28s ease;pointer-events:none;z-index:4';
  stage.appendChild(fadeEl);
  let moving = false, switching = false;
  function goThrough(exit) {
    if (moving || !exit.to) return; moving = true; fadeEl.style.opacity = 1;
    setTimeout(() => {
      const [room, entry] = exit.to;
      saveSeen(); switching = true; loadRoom(room); Save.write();
      cameIn = entry; game = newGame('play', entry);
      build(() => { switching = false; fadeEl.style.opacity = 0; moving = false; }, true);
    }, 300);
  }
  const hintEl = document.createElement('div');
  hintEl.style.cssText = 'position:absolute;left:50%;bottom:9%;transform:translateX(-50%);padding:6px 14px;border-radius:9px;background:rgba(10,14,30,.55);color:#fff3dc;font:14px/1.3 system-ui,sans-serif;opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap';
  stage.appendChild(hintEl);
  function begin() { S.start(); input.start = true; }
  addEventListener('keydown', (e) => {
    const act = KEYMAP[e.code];
    if (act || ['KeyR', 'KeyL', 'KeyM'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    begin();
    if (act === 'left') input.left = true;
    if (act === 'right') input.right = true;
    if (act === 'jump') { input.jumpHeld = true; input.jumpPressed = true; }
    if (act === 'down') input.downPressed = true;
    if (e.code === 'KeyR' || (inWorld && game.mode === 'end' && endShown && !['Tab', 'KeyM', 'KeyL'].includes(e.code))) restart();
    if (e.code === 'KeyN' && LV.next && game.mode === 'end') location.search = '?level=' + encodeURIComponent(LV.next.key);
    if (e.code === 'KeyL') setLook(E.LOOK_KEYS[(E.LOOK_KEYS.indexOf(look) + 1) % E.LOOK_KEYS.length]);
    if (e.code === 'KeyM') document.getElementById('mute').textContent = S.toggle() ? 'Sound off (M)' : 'Sound on (M)';
  });
  addEventListener('keyup', (e) => {
    const act = KEYMAP[e.code];
    if (act === 'left') input.left = false;
    if (act === 'right') input.right = false;
    if (act === 'jump') input.jumpHeld = false;
  });
  // mouse: hold the left button to walk toward the pointer, stopping under it; the right (or middle) button jumps
  const MOUSE_NEAR = 3 / 16, MOUSE_RESUME = 12 / 16;
  const mouse = { sx: 0, sy: 0, down: false, armed: true, walk: false, jump: false, arrived: false };
  function onMouse(e) {
    if (e.pointerType !== 'mouse') return;
    const r = cv.getBoundingClientRect(); mouse.sx = (e.clientX - r.left) / r.width * 2 - 1; mouse.sy = 1 - (e.clientY - r.top) / r.height * 2;
    const b = e.buttons;
    if (b === 0) mouse.armed = true;
    else if (!mouse.down && e.target.closest && (e.target.closest('.bar') || e.target.closest('.tbtn') || e.target.closest('#acts') || e.target.closest('#map'))) mouse.armed = false;
    if (b !== 0 && !mouse.down && mouse.armed && game.mode !== 'play') { begin(); if (game.mode === 'end' && endShown) restart(); mouse.armed = false; }
    mouse.down = b !== 0;
    const walk = mouse.armed && (b & 1) !== 0, jump = mouse.armed && (b & 6) !== 0;
    if (walk && !mouse.walk) mouse.arrived = false;
    if (jump && !mouse.jump) { input.jumpHeld = true; input.jumpPressed = true; }
    if (!jump && mouse.jump) input.jumpHeld = false;
    mouse.walk = walk; mouse.jump = jump;
  }
  function mouseLetGo() { if (mouse.jump) input.jumpHeld = false; mouse.down = mouse.walk = mouse.jump = false; mouse.armed = true; input.mouseDir = 0; }
  for (const t of ['pointerdown', 'pointermove', 'pointerup']) addEventListener(t, onMouse, true);
  addEventListener('pointercancel', (e) => { if (e.pointerType === 'mouse') mouseLetGo(); }, true);
  addEventListener('blur', mouseLetGo);
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  function steerMouse() {
    if (!mouse.walk || !lastVP) { input.mouseDir = 0; return; }
    const P = game.p, target = E.pointerX(lastVP, mouse.sx, mouse.sy), dx = target - (P.x + E.TU.w / 2);
    const slide = P.vx * P.vx / (2 * (P.grounded ? E.TU.groundFriction : E.TU.airFriction));
    if (mouse.arrived) { if (Math.abs(dx) > MOUSE_RESUME) mouse.arrived = false; }
    else if (Math.abs(dx) <= slide + MOUSE_NEAR && P.vx * dx >= 0) mouse.arrived = true;
    input.mouseDir = mouse.arrived ? 0 : Math.sign(dx);
  }
  const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const bindTouchBtn = (id, down, up) => {
    const el = document.getElementById(id);
    const press = (e) => { e.preventDefault(); el.classList.add('held'); begin(); down(); };
    const release = (e) => { e.preventDefault(); el.classList.remove('held'); up(); };
    el.addEventListener('pointerdown', press); el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release); el.addEventListener('pointerleave', release);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  };
  bindTouchBtn('tLeft', () => { input.left = true; }, () => { input.left = false; });
  bindTouchBtn('tRight', () => { input.right = true; }, () => { input.right = false; });
  bindTouchBtn('tJump', () => { input.jumpHeld = true; input.jumpPressed = true; }, () => { input.jumpHeld = false; });
  bindTouchBtn('tDown', () => { input.downPressed = true; }, () => {});
  if (isTouch) document.getElementById('touch').classList.add('on');
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { begin(); if (game.mode === 'end' && endShown) restart(); } });
  document.querySelectorAll('[data-look]').forEach((b) => b.addEventListener('click', () => setLook(b.dataset.look)));
  document.getElementById('restart').onclick = restart;
  document.getElementById('mute').onclick = () => { S.start(); document.getElementById('mute').textContent = S.toggle() ? 'Sound off (M)' : 'Sound on (M)'; };
  document.getElementById('q').onchange = (e) => { quality = e.target.value; Wp = 0; build(); };

  // ---- loop: fixed 60 Hz simulation, drawing in between ----
  const countEl = document.getElementById('count'), fpsEl = document.getElementById('fps');
  let acc = 0, last = performance.now(), frames = 0, fpsT = last, endShown = false;
  const ft = [];                                             // frame times (ms) of the last few seconds, for the readout and the report
  function loop(now) {
    requestAnimationFrame(loop);
    if (!statics || switching) { last = now; return; }
    ft.push(now - last); if (ft.length > 300) ft.shift();
    const dt = Math.min((now - last) / 1000, 0.25);
    acc = Math.min(acc + dt, 0.25); last = now;
    if (menu.style.display === 'flex' || mapOpen()) acc = 0;   // the Acts menu and the map pause the game
    if (mapOpen()) drawMap(now);
    while (acc >= E.DT) {
      steerMouse(); E.step(game, input); input.jumpPressed = false; input.downPressed = false; input.start = false; acc -= E.DT;
      for (const e of game.events) { S.event(e, game); remember(e, game); if (e.k === 'exit') goThrough(game.exit); const m = LV.messages && LV.messages[e.k === 'ability' ? 'ability:' + e.a : e.k === 'gate' ? 'gate:' + e.id : '']; if (m) say(m, 5); }
    }
    trackSeen(dt);
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) toast.style.opacity = 0; }
    S.tick(game, dt);
    draw(game, acc / E.DT);
    countEl.textContent = game.count;
    if (inWorld) { const ex = game.mode === 'play' ? E.exitAt(game.p, true) : null, shut = ex && ex.needs && !game.has[ex.needs];
      hintEl.style.opacity = ex ? 1 : 0; if (ex) hintEl.textContent = shut ? ex.lockedLabel || 'Shut for now.' : '▼ ' + ex.label; }
    titleEl.classList.toggle('on', game.mode === 'title');
    if (game.mode === 'end' && game.endT > 3.1 && !endShown) {
      endShown = true; const m = Math.floor(game.playT / 60), s = Math.round(game.playT % 60);
      document.getElementById('endWisps').textContent = inWorld ? game.count + ' of ' + worldWisps() : game.count + ' of ' + E.WISPS.length;
      if (inWorld) { const d = Save.data, all = (d.opened || {})['old-oak'] && d.opened['old-oak'].bridge && (d.opened || {})['mirror-lake'] && d.opened['mirror-lake'].ladder;
        endEl.querySelector('h1').textContent = all ? 'The valley is joined.' : W().rests > 1 ? 'Home again.' : 'Home.'; }
      document.getElementById('endTime').textContent = m + ':' + String(s).padStart(2, '0');
      endEl.classList.add('on');
    }
    frames++; if (now - fpsT > 1000) { const st = frameStats(60); fpsEl.textContent = Math.round(frames * 1000 / (now - fpsT)) + ' fps · ' + st.avg.toFixed(1) + ' ms, worst ' + st.worst.toFixed(0); frames = 0; fpsT = now; }
  }
  function frameStats(n) { const a = ft.slice(-n).sort((p, q) => p - q); if (!a.length) return { avg: 0, worst: 0, p95: 0 };
    return { avg: a.reduce((p, q) => p + q, 0) / a.length, worst: a[a.length - 1], p95: a[Math.floor(a.length * 0.95)] }; }

  // ---- the Acts menu (Tab or the Acts button): jump to any act, see what the save holds, and a few testing switches
  const menu = document.createElement('div');
  menu.id = 'acts';
  menu.style.cssText = 'position:absolute;inset:6% 12%;display:none;flex-direction:column;gap:10px;padding:18px 22px;border-radius:14px;background:rgba(12,10,22,.9);color:#efe3cf;font:14px/1.45 system-ui,sans-serif;overflow:auto;z-index:5';
  stage.appendChild(menu);
  const glInfo = (() => { try { const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(x && x.UNMASKED_RENDERER_WEBGL ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) { return 'unknown GPU'; } })();
  function act(key) { const q = new URLSearchParams(location.search); q.set('level', key); for (const k of ['has', 'open', 'room', 'entry']) q.delete(k); return '?' + q.toString(); }
  function worldLink(extra) { const q = new URLSearchParams(location.search); for (const k of ['level', 'has', 'open', 'room', 'entry', 'fresh']) q.delete(k); for (const k in extra || {}) q.set(k, extra[k]); const s = q.toString(); return s ? '?' + s : '?'; }
  function worldRow() {
    if (!WORLD) return '';
    const w = W(), d = Save.data, rooms = Object.keys(WORLD.rooms), keys = Object.keys(d.has || {});
    const opened = []; for (const k of rooms) for (const id of Object.keys((d.opened || {})[k] || {})) opened.push(id);
    return '<a href="' + worldLink() + '" style="display:block;padding:8px 12px;border-radius:9px;text-decoration:none;color:inherit;background:' + (inWorld ? '#d9775733' : '#ffffff0d') + '">'
      + '<b>The valley: every act joined at the cottage</b>' + (inWorld ? ' (playing, in ' + WORLD.rooms[LEVEL].label + ')' : '')
      + '<br><span style="color:#b9aac9">' + worldCount() + ' of ' + worldWisps() + ' wisps found; keys: ' + (keys.length ? keys.join(', ') : 'none yet') + '; shortcuts: ' + (opened.length ? opened.join(', ') : 'none yet')
      + '; ' + (w.rested ? 'rested at home ' + w.rests + (w.rests === 1 ? ' time' : ' times') : 'not home yet') + '</span></a>';
  }
  function drawMenu() {
    const d = Save.data, keys = Object.keys(levels).sort((a, b) => (levels[a].act || 99) - (levels[b].act || 99));
    const row = (k) => { const L = levels[k], a = (d.acts || {})[k], here = !inWorld && k === LEVEL;
      return '<a href="' + act(k) + '" style="display:block;padding:8px 12px;border-radius:9px;text-decoration:none;color:inherit;background:' + (here ? '#d9775733' : '#ffffff0d') + '">'
        + '<b>' + (L.act ? 'Act ' + L.act + ': ' : 'Test: ') + L.name + '</b>' + (L.act && WORLD ? ' (on its own)' : '') + (here ? ' (playing)' : '')
        + '<br><span style="color:#b9aac9">' + (a ? 'Done, best ' + a.wisps + ' of ' + a.of + ' wisps in ' + Math.floor(a.time / 60) + ':' + String(Math.round(a.time % 60)).padStart(2, '0') : 'Not finished yet') + '</span></a>'; };
    const st = frameStats(300), has = Object.keys(d.has || {});
    menu.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font:600 22px Georgia,serif">Acts</b><button id="mClose">Close (Tab)</button></div>'
      + worldRow() + (inWorld && MAP ? '<div><button id="mMap">Open the map (Q)</button></div>' : '') + keys.filter((k) => levels[k].act).map(row).join('')
      + '<div style="color:#b9aac9">Carried between acts: ' + (has.length ? has.join(', ') : 'nothing yet') + '. Shortcuts opened: ' + (Object.entries(d.opened || {}).map(([k, o]) => Object.keys(o).map((id) => id + ' (' + (levels[k] ? levels[k].name : k) + ')').join(', ')).filter(Boolean).join(', ') || 'none') + '.</div>'
      + '<details><summary style="cursor:pointer">Testing</summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">'
      + keys.filter((k) => !levels[k].act).map(row).join('')
      + (inWorld ? '<div>Rooms: ' + Object.keys(WORLD.rooms).map((k) => '<a href="' + worldLink({ room: k }) + '" style="color:#f0b48a">' + WORLD.rooms[k].label + '</a>').join(' · ') + '</div>'
        + '<div><a href="' + worldLink({ room: LEVEL, has: 'glide,swim' }) + '" style="color:#f0b48a">This room with every ability</a> · <a href="' + worldLink({ room: LEVEL, open: 'all' }) + '" style="color:#f0b48a">with every gate open</a> · <a href="' + worldLink({ fresh: 1 }) + '" style="color:#f0b48a">the world without the save</a></div>'
        : '<div><a href="' + act(LEVEL) + '&has=glide,swim" style="color:#f0b48a">Play this act with every ability</a> · <a href="' + act(LEVEL) + '&open=all" style="color:#f0b48a">with every gate open</a> · <a href="' + act(LEVEL) + '&fresh=1" style="color:#f0b48a">without the save</a></div>')
      + '<div style="font-variant-numeric:tabular-nums">Frame times, last 5 s: ' + st.avg.toFixed(1) + ' ms average, ' + st.p95.toFixed(1) + ' ms at 95%, worst ' + st.worst.toFixed(1) + ' ms; ' + quality + ' detail; ' + Wp + 'x' + Hp + ' pixels; ' + glInfo + '</div>'
      + '<div><button id="mCopy">Copy a report</button> <button id="mForget">Forget the save</button></div></div></details>';
    menu.querySelector('#mClose').onclick = toggleMenu;
    const mm = menu.querySelector('#mMap'); if (mm) mm.onclick = () => toggleMap(true);
    menu.querySelector('#mForget').onclick = () => { Save.forget(); drawMenu(); };
    menu.querySelector('#mCopy').onclick = () => { const r = ['Clawdvania 2.5D report', (inWorld ? 'world, room ' : 'level ') + LEVEL, 'quality ' + quality + ', ' + Wp + 'x' + Hp, 'frames: ' + st.avg.toFixed(1) + ' ms avg, ' + st.p95.toFixed(1) + ' ms p95, ' + st.worst.toFixed(1) + ' ms worst', 'GPU ' + glInfo, navigator.userAgent].join('\n');
      (navigator.clipboard ? navigator.clipboard.writeText(r) : Promise.reject()).then(() => say('Report copied.', 2), () => say(r.replace(/\n/g, '<br>'), 8)); };
  }
  function toggleMenu() { const on = menu.style.display !== 'flex'; if (on) drawMenu(); menu.style.display = on ? 'flex' : 'none'; }
  const actsBtn = document.createElement('button'); actsBtn.textContent = 'Acts (Tab)'; actsBtn.onclick = toggleMenu;
  const bar = document.querySelector && document.querySelector('.bar'); if (bar && bar.insertBefore) bar.insertBefore(actsBtn, bar.firstChild);
  addEventListener('keydown', (e) => { if (e.code === 'Tab') { e.preventDefault(); toggleMenu(); } });

  // ---- the map (Q or the Map button, also from the Acts menu): the rooms he has seen, drawn from the level data
  // (walk/map.js). What he has seen is kept in the save, a bit for every two tiles of every room.
  const MAP = window.CLAWDVANIA_MAP, seenSets = {};
  if (inWorld && MAP) for (const k in (W().seen || {})) seenSets[k] = MAP.unpack(W().seen[k]);
  let seenDirty = false, seenT = 0;
  function saveSeen() { if (!seenDirty) return; const o = W().seen = W().seen || {}; for (const k in seenSets) o[k] = MAP.pack(seenSets[k]); Save.write(); seenDirty = false; }
  function trackSeen(dt) {
    if (!inWorld || !MAP || game.mode !== 'play') return;
    if (MAP.markSeen(seenSets, LEVEL, game.p.x + E.TU.w / 2)) seenDirty = true;
    seenT += dt; if (seenT > 3) { seenT = 0; saveSeen(); }
  }
  const mapCv = document.createElement('canvas'); mapCv.id = 'map';
  mapCv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:none;z-index:5;cursor:pointer';
  stage.appendChild(mapCv);
  const mapOpen = () => mapCv.style.display === 'block';
  function drawMap(t) {
    const ctx = mapCv.getContext && mapCv.getContext('2d'); if (!ctx) return;
    const r = stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (mapCv.width !== w || mapCv.height !== h) { mapCv.width = w; mapCv.height = h; }
    const d = Save.data, found = {}; for (const k in WORLD.rooms) found[k] = ((W().wisps || {})[k] || []).length;
    const has = Object.assign({}, d.has || {}, game.has), opened = JSON.parse(JSON.stringify(d.opened || {}));
    for (const id in game.opened) (opened[LEVEL] = opened[LEVEL] || {})[id] = true;
    MAP.draw(ctx, w, h, { seen: seenSets, at: { room: LEVEL, x: game.p.x + E.TU.w / 2, y: game.p.y }, has, opened, found, rest: W().at, t: t / 1000 });
  }
  function toggleMap(force) {
    if (!inWorld || !MAP) return;
    const on = force === undefined ? !mapOpen() : force;
    if (on && menu.style.display === 'flex') toggleMenu();
    if (on) { saveSeen(); drawMap(performance.now()); }
    mapCv.style.display = on ? 'block' : 'none';
  }
  mapCv.addEventListener('pointerdown', (e) => { e.stopPropagation(); toggleMap(false); });
  addEventListener('keydown', (e) => { if (e.code === 'KeyQ' || (e.code === 'Escape' && mapOpen())) { e.preventDefault(); toggleMap(e.code === 'Escape' ? false : undefined); } });
  if (inWorld && MAP) { const mb = document.createElement('button'); mb.textContent = 'Map (Q)'; mb.onclick = () => toggleMap(); if (bar && bar.insertBefore) bar.insertBefore(mb, bar.firstChild); }

  window.CLAWDVANIA_PAGE = { save: Save, newGame, remember, frameStats, level: LEVEL, inWorld, get room() { return LEVEL; }, get game() { return game; }, set game(g) { game = g; }, E: () => E, goThrough, worldCount, toggleMap, mapOpen, seenSets };   // for checks and for poking at in the console
  build();
  requestAnimationFrame(loop);
})();
