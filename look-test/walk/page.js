// Clawdvania 2.5D page: plays the levels with the engine (walk/engine.js), the renderer (walk/draw.js), sound
// (walk/sound.js) and input (walk/input.js), and looks after everything around them: the save, the rooms of the world
// and moving between them, the cards, the map, the Acts menu and the play report.
//
// Sections, top to bottom: the address and the save; the level or room being played; the cards and messages; building
// and drawing (the rooms already built, the next ones made in a worker); moving between rooms; input; the loop; the
// play report; the Acts menu; the map; leaving and coming back (a hidden tab, a lost graphics context).
(function () {
  const VERSION = 'v0.9';
  const $ = (id) => document.getElementById(id);
  const qs = new URLSearchParams(location.search), levels = window.CLAWDVANIA_LEVELS || {}, WORLD = window.CLAWDVANIA_WORLD, MAP = window.CLAWDVANIA_MAP;
  // the world (walk/world.js) unless the address names one act (?level=old-oak plays that act on its own, as before);
  // in the world, LEVEL is the room Clawd is in, and E and LV change when he goes through an exit
  const inWorld = !!WORLD && !levels[qs.get('level')], fresh = qs.get('fresh') === '1';
  let LEVEL = inWorld ? WORLD.start[0] : levels[qs.get('level')] ? qs.get('level') : 'walk-home';
  let E = null, LV = null;

  // ---- the save: what Clawd carries between acts (abilities), the shortcuts opened in each act, the best run
  // of each act. Kept in this browser (localStorage); ?fresh=1 plays without it, the Acts menu can forget it.
  const SAVE_KEY = 'clawdvania.walk25d.save.v1';
  const Save = {
    data: (() => { if (fresh) return {}; try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (e) { return {}; } })(),
    write() { if (fresh) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* private mode: play on without saving */ } },
    forget() { this.data = {}; try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } },
  };
  const W = () => (Save.data.world = Save.data.world || { wisps: {}, carried: [], rested: false, visited: {} });

  // ---- the level or room being played ----
  // each room's engine is kept once made, by its look (the hub changes to blue hour after the first rest)
  const engines = new Map();
  function engineFor(level) {
    const night = inWorld && !!W().rested, k = level + (night ? ':night' : '');
    if (!engines.has(k)) engines.set(k, makeEngine(inWorld ? WORLD.roomLevel(levels, level, { night }) : levels[level]));
    return engines.get(k);
  }
  function loadRoom(room) { LEVEL = room; E = engineFor(room); LV = E.LV; if (inWorld) W().visited[room] = true; }
  { const at = inWorld && W().at, room = qs.get('room');
    loadRoom(!inWorld ? LEVEL : levels[room] && WORLD.rooms[room] ? room : at && WORLD.rooms[at.room] ? at.room : WORLD.start[0]); }
  // where a new game in this room starts: ?entry=, the save's rest point in this room, or the world's start
  function startAt(entry) {
    if (!inWorld) return null;
    const pick = (k) => E.ENTRIES[k] ? { x: E.ENTRIES[k][0], y: E.ENTRIES[k][1], face: E.ENTRIES[k][2] } : null;
    const at = W().at;
    return pick(entry) || pick(qs.get('entry')) || (at && at.room === LEVEL && pick(at.entry)) || pick(WORLD.start[0] === LEVEL ? WORLD.start[1] : Object.keys(E.ENTRIES)[0]);
  }
  // a new game of this level, with what the save holds (and ?has=glide,swim or ?open=all for testing)
  function newGame(mode, entry) {
    const g = E.newGame(mode, startAt(entry)), d = Save.data, long = { t: -100 };
    for (const a of Object.keys(d.has || {})) g.has[a] = long;
    for (const id of Object.keys((d.opened || {})[LEVEL] || {})) g.opened[id] = long;
    for (const a of (qs.get('has') || '').split(',').filter(Boolean)) g.has[a] = long;
    if (qs.get('open') === 'all') for (const gt of E.GATES) g.opened[gt.id] = long;
    if (inWorld) {                                           // wisps found in this room before stay found; the ones not yet taken home follow him
      const w = W(), mine = w.wisps[LEVEL] || [];
      for (const i of mine) if (g.wisps[i]) g.wisps[i].gone = true;
      g.carried = w.carried.filter(([r]) => r !== LEVEL).map(() => ({ x: g.p.x, y: g.p.y + 0.4, got: 0 }));
      for (const [r, i] of w.carried) if (r === LEVEL && g.wisps[i]) { g.wisps[i].gone = false; g.wisps[i].got = 0; }
      g.count = worldCount(); g.home = g.count - w.carried.length; g.stars = !!w.done;     // the lights in the garden; Clawd in the sky once they were all home
      g.autoRest = !w.rested;                                // the first time home, he walks in at the door as the walk home ends
    }
    return g;
  }
  function worldCount() { let n = 0; for (const k in W().wisps) n += W().wisps[k].length; return n; }
  // once three quarters of the lights are home the map shows the ones still out there: { room: [index] }, or nothing
  const LATE = 0.75;
  function lostWisps() { const w = W(), n = worldWisps(); if (w.done || worldCount() - w.carried.length < n * LATE) return null; const o = {}; for (const k in WORLD.rooms) o[k] = levels[k].wisps.map((_, i) => i).filter((i) => !(w.wisps[k] || []).includes(i)); return o; }
  function worldWisps() { let n = 0; for (const k in WORLD.rooms) n += (levels[k].wisps || []).length; return n; }
  function remember(e, g) {
    const d = Save.data;
    if (e.k === 'ability') { (d.has = d.has || {})[e.a] = true; Save.write(); }
    if (e.k === 'gate') {                                    // a gate that stands in two rooms opens in both
      d.opened = d.opened || {}; for (const k in levels) if (k === LEVEL || (levels[k].gates || []).some((gt) => gt.id === e.id)) (d.opened[k] = d.opened[k] || {})[e.id] = true; Save.write(); }
    if (inWorld) {
      const w = W();
      if (e.k === 'wisp' && e.i >= 0) { (w.wisps[LEVEL] = w.wisps[LEVEL] || []).push(e.i); w.carried.push([LEVEL, e.i]); Save.write(); }
      if (e.k === 'sit') { w.at = { room: LEVEL, entry: 'bench' };
        if (LEVEL === WORLD.home[0] && !w.done && g.home >= worldWisps()) { g.mode = 'end'; g.endT = 0; g.finale = true; S.event({ k: 'finale' }, g); w.done = { time: Math.round(w.time || 0) }; } Save.write(); }   // every light is home: the finale
      if (e.k === 'end') { w.carried = []; w.rested = true; w.at = { room: LEVEL, entry: 'door' }; w.rests = (w.rests || 0) + 1; Save.write(); }
      return;
    }
    if (e.k === 'end') { d.acts = d.acts || {}; const b = d.acts[LEVEL] || {};
      d.acts[LEVEL] = { done: true, wisps: Math.max(b.wisps || 0, g.count), of: E.WISPS.length, time: b.time ? Math.min(b.time, g.playT) : g.playT }; Save.write(); }
  }

  // ---- the cards and messages (a level may name the next one) ----
  const cv = $('view'), busyEl = $('busy'), stage = $('stage'), titleEl = $('title'), endEl = $('ending');
  function el(tag, css, parent) { const n = document.createElement(tag); if (css) n.style.cssText = css; (parent || stage).appendChild(n); return n; }
  function busy(text) { busyEl.style.display = text ? 'flex' : 'none'; if (text) busyEl.textContent = text; }
  if (inWorld) { const w = W(); titleEl.querySelector('.sub').textContent = w.done ? 'the valley, at ' + (w.hour === 'dusk' ? 'dusk' : 'blue hour') : w.rested ? 'the valley, at blue hour' : 'the walk home'; if (w.at || worldCount()) titleEl.querySelector('.hint').textContent = 'Press any key or click to carry on'; endEl.querySelector('.hint').textContent = 'Press any key or click to go back out'; }
  else if (LV.subtitle) titleEl.querySelector('.sub').textContent = LV.subtitle;
  if (!inWorld && LV.endTitle) endEl.querySelector('h1').textContent = LV.endTitle;
  if (!inWorld && LV.next) { const a = document.createElement('p'); a.className = 'hint'; a.innerHTML = '<a href="?level=' + encodeURIComponent(LV.next.key) + '" style="color:inherit;pointer-events:auto">' + LV.next.label + '</a> (or press N)'; endEl.appendChild(a); }
  const toast = el('div', 'position:absolute;left:50%;top:14%;transform:translateX(-50%);padding:10px 18px;border-radius:10px;background:rgba(10,14,30,.62);color:#fff3dc;font:15px/1.4 system-ui,sans-serif;text-align:center;opacity:0;transition:opacity .6s;pointer-events:none;max-width:80%;z-index:6'); toast.id = 'toast';
  toast.dataset.pill = '0.16'; let toastT = 0;
  function say(html, secs) { toast.innerHTML = html; toast.style.opacity = 1; toastT = secs; }
  const hintEl = el('div', 'position:absolute;left:50%;bottom:9%;transform:translateX(-50%);padding:6px 14px;border-radius:9px;background:rgba(10,14,30,.55);color:#fff3dc;font:14px/1.3 system-ui,sans-serif;opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap'); hintEl.id = 'hint';
  hintEl.dataset.pill = '0.9'; hintEl.style.opacity = 0;
  const problems = [];                                       // errors, for the play report
  addEventListener('error', (e) => { const m = String(e.message || e.error); problems.push(m); busy('Clawdvania stopped with an error: ' + m + '. A screenshot of this helps.'); });

  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  if (!gl) { busyEl.innerHTML = 'This browser has no WebGL2, so Clawdvania cannot run here. <a href="v03.html" style="color:#ffcf8a;margin-left:.4em">Play v0.3 instead</a>.'; return; }
  const askedLook = (qs.get('look') || '').toLowerCase();
  let look = E.LOOK_KEYS.indexOf(askedLook) > 0 ? askedLook : 'auto';
  let quality = qs.get('q') === 'low' ? 'low' : 'high';
  $('q').value = quality;

  // ---- building and drawing ----
  // A room's world takes most of a second to build, so it's built once and kept (up to KEEP rooms on the graphics card),
  // and while he plays, the rooms his exits lead to are made in a worker and sent to the card a piece at a time. A page
  // opened from disk (file://) has no worker: there each room is built when he first goes in, and kept from then on.
  const KEEP = 5, boxes = new Map(), asked = new Set();
  let D = window.CLAWDVANIA_DRAW(gl, E.SH, { shadow: E.SHADOW_SIZE }), Wp = 0, Hp = 0, lost = false;
  const keyOf = (level) => level + ':' + quality;
  let worker = null;
  try {
    const src = [...document.querySelectorAll('script[src]')].map((s) => s.src).filter((u) => /walk\/(engine|world)\.js|walk\/levels\//.test(u)), base = src.find((u) => /engine\.js/.test(u));
    if (window.Worker && base && qs.get('worker') !== '0') {
      worker = new Worker(base.replace('engine.js', 'build-worker.js'));
      worker.onmessage = (e) => { asked.delete(e.data.key); take(e.data.key, e.data.world, false); };
      worker.onerror = (e) => { if (e.preventDefault) e.preventDefault(); worker = null; asked.clear(); };   // no worker here: rooms are built on the way in instead
      worker.postMessage({ scripts: src });
    }
  } catch (e) { worker = null; }
  function take(key, world, now) { boxes.set(key, world.map((c) => ({ box: c.box }))); D.put(key, world, now); }
  // has the room been built and is it all on the card? if not, get on with it: in the worker, or (now) right here
  function want(level, now) {
    const key = keyOf(level);
    if (D.ready(key)) return true;
    if (now && D.rooms.has(key)) { D.finish(key); return true; }
    if (worker) { if (!asked.has(key) && !D.rooms.has(key)) { asked.add(key); worker.postMessage({ key, level, room: inWorld, night: inWorld && !!W().rested, quality }); } return false; }
    if (now) { take(key, engineFor(level).build(quality).world, true); return true; }
    return false;
  }
  // the rooms next door, one at a time, while he plays
  function prefetch() {
    if (!worker || asked.size) return;
    for (const e of E.EXITS) if (e.to && !D.rooms.has(keyOf(e.to[0]))) { D.trim(KEEP - 1, near()); want(e.to[0]); return; }
  }
  const near = () => [LEVEL, ...E.EXITS.filter((e) => e.to).map((e) => e.to[0])].map(keyOf);
  let drawn = null;                                          // the room whose world the engine has now
  // the room he is in, as soon as it's built (done is called once it can be drawn)
  let waiting = null;
  function enter(done) { waiting = { done, tries: 0 }; }
  function waitForRoom() {
    if (!waiting || lost) return;
    waiting.tries++;
    if (!want(LEVEL, !worker || (waiting.tries > 1 && D.rooms.has(keyOf(LEVEL))))) return;
    E.adopt(boxes.get(keyOf(LEVEL))); drawn = LEVEL; D.trim(KEEP, near()); const f = waiting.done; waiting = null; busy(null); if (f) f();
  }
  // ---- keeping up: when the graphics card can't, the picture gets a little coarser instead of the game slower ----
  // Looks at the middle frame time of each second and a half. Two slow ones in a row: a step coarser. If that brought nothing
  // (a 30 or 50 Hz screen, a battery saver), it wasn't the picture: back to full, and never again. After a good while: a step back up.
  const fit = { scale: 1, ms: [], slow: 0, good: 0, was: 0, off: false, wait: 20 };
  function keepUp(ms) {
    if (fit.off || ms > 250) return; fit.ms.push(ms); if (fit.ms.length < 90) return;
    const mid = fit.ms.sort((a, b) => a - b)[45]; fit.ms = [];
    if (fit.was) { if (mid > fit.was * 0.93) { fit.fails = (fit.fails || 0) + 1; if (fit.fails > 1) { fit.scale = 1; fit.off = true; return; } } else fit.fails = 0; fit.was = 0; }
    if (mid > 19.5) { fit.good = 0; if (++fit.slow > 1 && fit.scale > 0.55) { fit.slow = 0; fit.was = mid; fit.scale = Math.max(0.55, fit.scale * 0.84); if (fit.raised) fit.wait *= 3; fit.raised = false; } }
    else { fit.slow = 0; if (fit.scale < 1 && ++fit.good > fit.wait) { fit.good = 0; fit.raised = true; fit.scale = Math.min(1, fit.scale / 0.84); } }
  }
  function resize() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, quality === 'low' ? 1 : 1.5);
    let w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    const cap = quality === 'low' ? 960 : 1700; if (w > cap) { h = Math.round(h * cap / w); w = cap; }
    if (fit.scale < 1) { w = Math.round(w * fit.scale); h = Math.round(h * fit.scale); }
    if (w !== Wp || h !== Hp) { Wp = cv.width = w; Hp = cv.height = h; }
    D.size(Wp, Hp, quality === 'low');
  }
  let lastVP = null;
  // the look asked for; once every wisp is home the valley is at dusk or at blue hour by turns (never in the caves)
  function lookNow() { const w = inWorld && W(); return look === 'auto' && w && w.done && w.hour && !LV.cave ? w.hour : look; }
  function draw(game, alpha) { resize(); game.dof = quality !== 'low'; const f = E.frame(game, lookNow(), Wp, Hp, alpha); lastVP = f.VP; D.draw(keyOf(LEVEL), f, E); }

  const S = window.CLAWDVANIA_SOUND({ muted: qs.get('mute') === '1' });
  let game = newGame('title'), endShown = false;
  const lookName = { auto: 'Follows the walk: painted dusk, then blue hour near home', dusk: 'Painted dusk', blue: 'Blue hour' };
  function setLook(k) { look = k; document.querySelectorAll('[data-look]').forEach((b) => b.classList.toggle('on', b.dataset.look === k)); $('lookName').textContent = lookName[k]; }
  setLook(look);
  // R: a fresh walk of the act; in the world, back to where he came into this room (or, after resting, out of the cottage door)
  let cameIn;                                                // the entry he came into this room by (in the world)
  function restart() {
    if (switching || moving) return;
    // after a rest or the ending: through a short dark, because the light may have changed outside
    if (inWorld && game.mode === 'end' && endShown) { moving = true; fadeEl.style.opacity = 1; setTimeout(() => { moving = false; again(); fadeEl.style.opacity = 0; }, 260); }
    else again();
  }
  function again() {
    if (inWorld && game.mode === 'end') { const w = W(); cameIn = game.finale ? 'bench' : 'door'; if (w.done) { w.hour = game.finale || w.hour !== 'dusk' ? 'dusk' : 'blue'; Save.write(); }   // a rest turns the hour, once every light is home
      loadRoom(LEVEL); if (drawn === LEVEL) E.adopt(boxes.get(keyOf(LEVEL))); game = newGame('play', cameIn); }
    else game = newGame('play', inWorld ? cameIn : undefined);
    endShown = false; endEl.classList.remove('on', 'finale');
  }

  // ---- moving between rooms: a short fade to black, and he walks in at the next room's entry ----
  const fadeEl = el('div', 'position:absolute;inset:0;background:#05050a;opacity:0;transition:opacity .24s ease;pointer-events:none;z-index:4');
  fadeEl.style.opacity = 0; fadeEl.id = 'fade';
  let moving = false, switching = false;
  function goThrough(exit) {
    if (moving || !exit.to) return; moving = true; fadeEl.style.opacity = 1; want(exit.to[0]);
    setTimeout(() => {
      const [room, entry] = exit.to;
      saveSeen(); switching = true; loadRoom(room); Save.write(); cameIn = entry; game = newGame('play', entry);
      enter(() => { switching = false; fadeEl.style.opacity = 0; moving = false; skipFrames = 3; });
    }, 250);
  }

  // ---- input ----
  function wake() { S.start(); if (inWorld && game.mode === 'end' && endShown) restart(); }
  function fullscreen() { if (document.fullscreenElement) document.exitFullscreen(); else if (stage.requestFullscreen) { const p = stage.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } }
  function sound() { S.start(); $('mute').textContent = S.toggle() ? 'Sound off (M)' : 'Sound on (M)'; }
  const COMMANDS = {
    restart, mute: sound, fullscreen, menu: () => toggleMenu(), map: () => toggleMap(),
    look: () => setLook(E.LOOK_KEYS[(E.LOOK_KEYS.indexOf(look) + 1) % E.LOOK_KEYS.length]),
    close: () => { if (mapOpen()) return toggleMap(false); if (menuOpen()) return toggleMenu(); return false; },
    next: () => { if (LV.next && game.mode === 'end') location.search = '?level=' + encodeURIComponent(LV.next.key); },
    click: () => { if (game.mode === 'end' && endShown) restart(); },
  };
  const MOUSE_NEAR = 3 / 16, MOUSE_RESUME = 12 / 16; let arrived = false, wasWalking = false;
  const I = window.CLAWDVANIA_INPUT({
    stage, view: cv, wake, paused: () => menuOpen() || mapOpen(), atRest: () => game.mode !== 'play', command: (name) => COMMANDS[name] && COMMANDS[name](),
    // walking to the pointer: stop under it, and set off again once it has moved well away
    steer(sx, sy) {
      if (!lastVP) return 0;
      if (!wasWalking) arrived = false;
      const P = game.p, dx = E.pointerX(lastVP, sx, sy) - (P.x + E.TU.w / 2), slide = P.vx * P.vx / (2 * (P.grounded ? E.TU.groundFriction : E.TU.airFriction));
      if (arrived) { if (Math.abs(dx) > MOUSE_RESUME) arrived = false; } else if (Math.abs(dx) <= slide + MOUSE_NEAR && P.vx * dx >= 0) arrived = true;
      return arrived ? 0 : Math.sign(dx);
    },
  });
  for (const [id, act] of [['tLeft', 'left'], ['tRight', 'right'], ['tJump', 'jump'], ['tDown', 'down'], ['tDash', 'dash']]) I.touchButton($(id), act);
  if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) $('touch').classList.add('on');
  // the bar's buttons give the focus back, so Space and the arrows go on playing rather than pressing the button again
  const bar = document.querySelector('.bar');
  function button(text, f, first) { const b = document.createElement('button'); b.textContent = text; b.onclick = () => { f(); if (b.blur) b.blur(); }; if (first) bar.insertBefore(b, bar.firstChild); else bar.appendChild(b); return b; }
  document.querySelectorAll('[data-look]').forEach((b) => b.addEventListener('click', () => { setLook(b.dataset.look); b.blur(); }));
  $('restart').onclick = () => { restart(); if ($('restart').blur) $('restart').blur(); };
  $('mute').onclick = () => { sound(); if ($('mute').blur) $('mute').blur(); };
  $('q').onchange = (e) => { quality = e.target.value; if (e.target.blur) e.target.blur(); switching = true; busy('Building the walk…'); enter(() => { switching = false; skipFrames = 3; }); };

  // ---- the loop: fixed 60 Hz simulation, drawing in between ----
  const countEl = $('count'), fpsEl = $('fps');
  let acc = 0, last = performance.now(), frames = 0, fpsT = last, skipFrames = 0;
  const ft = [];                                             // frame times (ms) of the last few seconds, for the readout
  function loop(now) {
    requestAnimationFrame(loop);
    if (lost) { last = now; return; }
    waitForRoom();
    if (drawn !== LEVEL || switching || waiting) { last = now; return; }
    const ms = now - last, dt = Math.min(ms / 1000, 0.25); last = now;
    const paused = menuOpen() || mapOpen();
    if (skipFrames > 0) skipFrames--; else { ft.push(ms); if (ft.length > 300) ft.shift(); if (!paused && game.mode === 'play') { note(ms); keepUp(ms); } }
    acc = Math.min(acc + dt, 0.25);
    I.poll(); wasWalking = I.walking;
    if (paused) { acc = 0; I.used(); }
    if (mapOpen()) drawMap(now);
    while (acc >= E.DT) {
      E.step(game, I.forStep()); I.used(); acc -= E.DT;
      for (const e of game.events) { S.event(e, game); remember(e, game); noteEvent(e, game); if (e.k === 'exit') goThrough(game.exit); const m = e.k === 'veil' ? !e.open && !game.has.dash && 'A curtain of dark. It gives a little, then holds.' : LV.messages && LV.messages[e.k === 'ability' ? 'ability:' + e.a : e.k === 'gate' ? 'gate:' + e.id : '']; if (m) say(m, 5); }
      if (acc >= E.DT) I.poll();
    }
    trackSeen(dt);
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) toast.style.opacity = 0; }
    S.tick(game, dt, E);
    draw(game, acc / E.DT);
    if (!D.feed()) prefetch();                               // the next room, a piece a frame
    countEl.textContent = game.count; $('tDash').style.visibility = game.has.dash ? 'visible' : 'hidden';
    if (inWorld) { const ex = game.mode === 'play' ? E.exitAt(game.p, true) : null, shut = ex && ((ex.needs && !game.has[ex.needs]) || (ex.gate && !game.opened[ex.gate]));
      hintEl.style.opacity = ex ? 1 : 0; if (ex) hintEl.textContent = shut ? ex.lockedLabel || 'Shut for now.' : '▼ ' + ex.label; }
    titleEl.classList.toggle('on', game.mode === 'title');
    if (game.mode === 'end' && game.endT > (game.finale ? 11.5 : 3.1) && !endShown) {
      endShown = true; const clock = (t) => { const s = Math.round(t), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); }, h1 = endEl.querySelector('h1'), sub = endEl.querySelector('.sub'), hint = endEl.querySelector('.hint');
      if (inWorld) { const w = W(), n = worldWisps(), home = worldCount() - w.carried.length;
        if (game.finale) { h1.textContent = 'Every light is home.'; sub.textContent = 'All ' + n + ' wisps, in ' + clock(w.time || 0) + '.'; hint.textContent = 'The sky is turning gold. Press any key or click to walk on'; }
        else { h1.textContent = home >= n && !w.done ? 'The last light is home.' : w.rests > 1 ? 'Home again.' : 'Home.';
          sub.textContent = w.done ? 'When he goes back out it will be ' + (w.hour === 'dusk' ? 'blue hour' : 'dusk') + '.' : home >= n ? 'All ' + n + ' are in the garden. Go and sit on the bench above the valley.' : home + ' of ' + n + ' lights are in the garden now.' + (home >= n * LATE ? ' The map (Q) shows the rest.' : ''); hint.textContent = 'Press any key or click to go back out'; }
      } else { $('endWisps').textContent = game.count + ' of ' + E.WISPS.length; $('endTime').textContent = clock(game.playT); }
      endEl.classList.toggle('finale', !!game.finale); endEl.classList.add('on');
    }
    frames++; if (now - fpsT > 1000) { const st = frameStats(60); fpsEl.textContent = Math.round(frames * 1000 / (now - fpsT)) + ' fps · ' + st.avg.toFixed(1) + ' ms, worst ' + st.worst.toFixed(0); frames = 0; fpsT = now; }
  }
  function frameStats(n) { const a = ft.slice(-n).sort((p, q) => p - q); if (!a.length) return { avg: 0, worst: 0, p95: 0 };
    return { avg: a.reduce((p, q) => p + q, 0) / a.length, worst: a[a.length - 1], p95: a[Math.floor(a.length * 0.95)] }; }

  // ---- the play report: how each room ran and where he fell, kept in this browser and sent nowhere. The Acts menu
  // copies it, so one paste after a walk tells about every room of it.
  const REPORT_KEY = 'clawdvania.report.v1', EDGES = [5, 7, 9, 12, 17, 21, 34, 50, 100, 1e9];
  let Report = { v: VERSION, rooms: {} };
  if (!fresh) try { const r = JSON.parse(localStorage.getItem(REPORT_KEY) || 'null'); if (r && r.v === VERSION && r.rooms) Report = r; } catch (e) { /* start a new one */ }
  const roomNotes = () => (Report.rooms[LEVEL] = Report.rooms[LEVEL] || { n: 0, sum: 0, worst: 0, at: null, hist: EDGES.map(() => 0), gpuN: 0, gpu: 0, gpuWorst: 0, tris: 0, falls: {}, q: quality });
  let gpuSeen = null, reportT = 0;
  function note(ms) {
    if (ms > 1000) return;                                   // the tab was asleep
    const r = roomNotes(); r.n++; r.sum += ms; r.hist[EDGES.findIndex((e) => ms <= e)]++; r.q = quality; r.tris = Math.max(r.tris, Math.round(D.stats.tris));
    if (ms > r.worst) { r.worst = ms; r.at = [Math.round(game.p.x), Math.round(game.p.y)]; }
    if (D.gpu !== null && D.gpu !== gpuSeen) { gpuSeen = D.gpu; r.gpuN++; r.gpu += D.gpu; r.gpuWorst = Math.max(r.gpuWorst, D.gpu); }
    reportT += ms; if (reportT > 5000) { reportT = 0; saveReport(); }
  }
  function noteEvent(e, g) { if (e.k === 'fall') { const f = roomNotes().falls, k = Math.round(e.x / 5) * 5 + ',' + Math.round(e.y); f[k] = (f[k] || 0) + 1; } }
  function saveReport() { if (fresh) return; try { localStorage.setItem(REPORT_KEY, JSON.stringify(Report)); } catch (e) { /* no room or private mode */ } }
  function reportText() {
    const out = ['Clawdvania ' + VERSION + ' play report', quality + ' detail, ' + Wp + 'x' + Hp + ' pixels' + (fit.scale < 1 ? ' (turned down to ' + Math.round(fit.scale * 100) + '% to keep up)' : fit.off ? ' (slow frames, and a coarser picture did not help)' : '') + ', ' + glInfo()];
    const p95 = (r) => { let n = 0; for (let i = 0; i < EDGES.length; i++) { n += r.hist[i]; if (n >= r.n * 0.95) return i < EDGES.length - 1 ? 'under ' + EDGES[i] : 'over 100'; } return '?'; };
    for (const k of Object.keys(levels)) { const r = Report.rooms[k]; if (!r || !r.n) continue;
      out.push(levels[k].name + ': ' + (r.sum / r.n).toFixed(1) + ' ms average, 95% ' + p95(r) + ' ms, worst ' + r.worst.toFixed(0) + (r.at ? ' at x ' + r.at[0] + ' y ' + r.at[1] : '') + ' (' + Math.round(r.sum / 1000) + ' s, ' + r.q + ')'
        + (r.gpuN ? '; graphics card ' + (r.gpu / r.gpuN).toFixed(1) + ' ms, worst ' + r.gpuWorst.toFixed(1) : '') + '; ' + Math.round(r.tris / 1000) + 'k triangles'
        + (Object.keys(r.falls).length ? '; fell at ' + Object.entries(r.falls).map(([p, n]) => 'x ' + p.replace(',', ' y ') + (n > 1 ? ' (' + n + ' times)' : '')).join(', ') : '')); }
    const d = Save.data; if (inWorld) out.push('Save: ' + worldCount() + ' of ' + worldWisps() + ' wisps, keys ' + (Object.keys(d.has || {}).join(', ') || 'none') + ', rests ' + (W().rests || 0));
    if (problems.length) out.push('Errors: ' + problems.slice(-5).join(' | '));
    out.push(navigator.userAgent); return out.join('\n');
  }
  let glName = null;
  function glInfo() { if (glName === null) { try { const x = gl.getExtension('WEBGL_debug_renderer_info'); glName = String(x && x.UNMASKED_RENDERER_WEBGL ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) { glName = 'unknown GPU'; } } return glName; }

  // ---- the Acts menu (Tab or the Acts button): jump to any act, see what the save holds, and a few testing switches
  const menu = el('div', 'position:absolute;inset:6% 12%;display:none;flex-direction:column;gap:10px;padding:18px 22px;border-radius:14px;background:rgba(12,10,22,.9);color:#efe3cf;font:14px/1.45 system-ui,sans-serif;overflow:auto;z-index:5');
  menu.id = 'acts';
  function menuOpen() { return menu.style.display === 'flex'; }
  function act(key) { const q = new URLSearchParams(location.search); q.set('level', key); for (const k of ['has', 'open', 'room', 'entry']) q.delete(k); return '?' + q.toString(); }
  function worldLink(extra) { const q = new URLSearchParams(location.search); for (const k of ['level', 'has', 'open', 'room', 'entry', 'fresh']) q.delete(k); for (const k in extra || {}) q.set(k, extra[k]); const s = q.toString(); return s ? '?' + s : '?'; }
  const allKeys = () => { const s = new Set(); for (const k in levels) for (const p of levels[k].pickups || []) s.add(p.ability); return [...s].join(','); };
  const cardCss = (here) => 'display:block;padding:8px 12px;border-radius:9px;text-decoration:none;color:inherit;background:' + (here ? '#d9775733' : '#ffffff0d');
  function worldRow() {
    if (!WORLD) return '';
    const w = W(), d = Save.data, rooms = Object.keys(WORLD.rooms), keys = Object.keys(d.has || {});
    const opened = []; for (const k of rooms) for (const id of Object.keys((d.opened || {})[k] || {})) if (!opened.includes(id)) opened.push(id);
    return '<a href="' + worldLink() + '" style="' + cardCss(inWorld) + '">'
      + '<b>The valley: every act joined at the cottage</b>' + (inWorld ? ' (playing, in ' + WORLD.rooms[LEVEL].label + ')' : '')
      + '<br><span style="color:#b9aac9">' + worldCount() + ' of ' + worldWisps() + ' wisps found; keys: ' + (keys.length ? keys.join(', ') : 'none yet') + '; shortcuts: ' + (opened.length ? opened.join(', ') : 'none yet')
      + '; ' + (w.rested ? 'rested at home ' + (w.rests || 1) + (w.rests > 1 ? ' times' : ' time') : 'not home yet') + '</span></a>';
  }
  function drawMenu() {
    const d = Save.data, keys = Object.keys(levels).sort((a, b) => (levels[a].act || 99) - (levels[b].act || 99));
    const row = (k) => { const L = levels[k], a = (d.acts || {})[k], here = !inWorld && k === LEVEL;
      return '<a href="' + act(k) + '" style="' + cardCss(here) + '"><b>' + (L.act ? 'Act ' + L.act + ': ' : 'Test: ') + L.name + '</b>' + (L.act && WORLD ? ' (on its own)' : '') + (here ? ' (playing)' : '')
        + '<br><span style="color:#b9aac9">' + (a ? 'Done, best ' + a.wisps + ' of ' + a.of + ' wisps in ' + Math.floor(a.time / 60) + ':' + String(Math.round(a.time % 60)).padStart(2, '0') : 'Not finished yet') + '</span></a>'; };
    const link = (href, text) => '<a href="' + href + '" style="color:#f0b48a">' + text + '</a>', has = Object.keys(d.has || {});
    menu.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font:600 22px Georgia,serif">Acts</b><button id="mClose">Close (Tab)</button></div>'
      + worldRow() + '<div>' + (inWorld && MAP ? '<button id="mMap">Open the map (Q)</button> ' : '') + '<button id="mCopy">Copy a play report</button></div>' + keys.filter((k) => levels[k].act).map(row).join('')
      + '<div style="color:#b9aac9">Carried between acts: ' + (has.length ? has.join(', ') : 'nothing yet') + '. Shortcuts opened: ' + (Object.entries(d.opened || {}).map(([k, o]) => Object.keys(o).map((id) => id + ' (' + (levels[k] ? levels[k].name : k) + ')').join(', ')).filter(Boolean).join(', ') || 'none') + '.</div>'
      + '<details><summary style="cursor:pointer">Testing</summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">'
      + keys.filter((k) => !levels[k].act).map(row).join('')
      + (inWorld ? '<div>Rooms: ' + Object.keys(WORLD.rooms).map((k) => link(worldLink({ room: k }), WORLD.rooms[k].label)).join(' · ') + '</div>'
        + '<div>' + link(worldLink({ room: LEVEL, has: allKeys() }), 'This room with every ability') + ' · ' + link(worldLink({ room: LEVEL, open: 'all' }), 'with every gate open') + ' · ' + link(worldLink({ fresh: 1 }), 'the world without the save') + '</div>'
        : '<div>' + link(act(LEVEL) + '&has=' + allKeys(), 'Play this act with every ability') + ' · ' + link(act(LEVEL) + '&open=all', 'with every gate open') + ' · ' + link(act(LEVEL) + '&fresh=1', 'without the save') + '</div>')
      + '<pre style="margin:0;white-space:pre-wrap;font:12px/1.5 ui-monospace,Menlo,monospace;color:#b9aac9"></pre>'
      + '<div><button id="mForget">Forget the save</button> <button id="mNew">Start the report again</button></div></div></details>';
    const pre = menu.querySelector('pre'); if (pre) pre.textContent = reportText();
    menu.querySelector('#mClose').onclick = () => toggleMenu();
    const mm = menu.querySelector('#mMap'); if (mm) mm.onclick = () => toggleMap(true);
    menu.querySelector('#mForget').onclick = () => { Save.forget(); for (const k in seenSets) delete seenSets[k]; seenDirty = false; toggleMenu(); say('Forgotten. Clawd wakes in the meadow again.', 3); if (inWorld) { cameIn = undefined; goThrough({ to: WORLD.start.slice() }); } else restart(); };
    menu.querySelector('#mNew').onclick = () => { Report = { v: VERSION, rooms: {} }; saveReport(); drawMenu(); };
    menu.querySelector('#mCopy').onclick = () => { const r = reportText(); (navigator.clipboard ? navigator.clipboard.writeText(r) : Promise.reject(new Error('no clipboard'))).then(() => say('Play report copied.', 2), () => { const d2 = menu.querySelector('details'); if (d2) d2.open = true; say('Copying was refused; the report is under Testing.', 4); }); };
  }
  function toggleMenu() { const on = !menuOpen(); if (on && mapOpen()) toggleMap(false); if (on) drawMenu(); menu.style.display = on ? 'flex' : 'none'; }
  button('Acts (Tab)', () => toggleMenu(), true);

  // ---- the map (Q or the Map button, also from the Acts menu): the rooms he has seen, drawn from the level data
  // (walk/map.js). What he has seen is kept in the save, a bit for every two tiles of every room.
  const seenSets = {};
  if (inWorld && MAP) for (const k in (W().seen || {})) seenSets[k] = MAP.unpack(W().seen[k]);
  let seenDirty = false, seenT = 0;
  function saveSeen() { if (!seenDirty) return; const o = W().seen = W().seen || {}; for (const k in seenSets) o[k] = MAP.pack(seenSets[k]); Save.write(); seenDirty = false; }
  function trackSeen(dt) {
    if (!inWorld || !MAP || game.mode !== 'play') return;
    W().time = (W().time || 0) + dt;
    if (MAP.markSeen(seenSets, LEVEL, game.p.x + E.TU.w / 2)) seenDirty = true;
    seenT += dt; if (seenT > 3) { seenT = 0; saveSeen(); }
  }
  const mapCv = el('canvas', 'position:absolute;inset:0;width:100%;height:100%;display:none;z-index:5;cursor:pointer'); mapCv.id = 'map';
  function mapOpen() { return mapCv.style.display === 'block'; }
  function drawMap(t) {
    const ctx = mapCv.getContext && mapCv.getContext('2d'); if (!ctx) return;
    const r = stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (mapCv.width !== w || mapCv.height !== h) { mapCv.width = w; mapCv.height = h; }
    const d = Save.data, found = {}; for (const k in WORLD.rooms) found[k] = ((W().wisps || {})[k] || []).length;
    const has = Object.assign({}, d.has || {}, game.has), opened = JSON.parse(JSON.stringify(d.opened || {}));
    for (const id in game.opened) (opened[LEVEL] = opened[LEVEL] || {})[id] = true;
    MAP.draw(ctx, w, h, { seen: seenSets, at: { room: LEVEL, x: game.p.x + E.TU.w / 2, y: game.p.y }, has, opened, found, lost: lostWisps(), rest: W().at, t: t / 1000 });
  }
  function toggleMap(force) {
    if (!inWorld || !MAP) return;
    const on = force === undefined ? !mapOpen() : force;
    if (on && menuOpen()) toggleMenu();
    if (on) { saveSeen(); drawMap(performance.now()); }
    mapCv.style.display = on ? 'block' : 'none';
  }
  mapCv.addEventListener('pointerdown', (e) => { e.stopPropagation(); toggleMap(false); });
  if (inWorld && MAP) button('Map (Q)', () => toggleMap(), true);
  if (stage.requestFullscreen) button('Full screen (F)', fullscreen);

  // ---- leaving and coming back: a hidden tab goes quiet, lets go of the keys and saves; a graphics context the
  // system took away (a sleeping laptop, a driver update) is made again
  document.addEventListener('visibilitychange', () => { S.pause(!!document.hidden); if (document.hidden) { I.release(); saveSeen(); saveReport(); } last = performance.now(); skipFrames = 3; });
  addEventListener('pagehide', () => { saveSeen(); saveReport(); });
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; busy('The graphics card dropped the picture. Bringing it back…'); });
  cv.addEventListener('webglcontextrestored', () => { lost = false; boxes.clear(); asked.clear(); Wp = Hp = 0; D = window.CLAWDVANIA_DRAW(gl, E.SH, { shadow: E.SHADOW_SIZE }); switching = true; enter(() => { switching = false; skipFrames = 3; }); });

  window.CLAWDVANIA_PAGE = { save: Save, newGame, remember, frameStats, level: LEVEL, inWorld, get room() { return LEVEL; }, get game() { return game; }, set game(g) { game = g; }, E: () => E, D: () => D, goThrough, worldCount, toggleMap, mapOpen, seenSets, reportText, fit, busy: () => moving || switching || !!waiting || drawn !== LEVEL };   // for checks and for poking at in the console
  busy('Building the walk…');
  enter();
  setTimeout(() => requestAnimationFrame(loop), 30);
})();
