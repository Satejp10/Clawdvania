// Checks for the 2.5D walk (index.html, the main page), in plain Node with nothing to install:
//
//   page      runs the whole page script with a fake page, WebGL2 and Web Audio for several addresses,
//             through the title card, a few seconds of keys and mouse, a restart and the sound switch
//   reach     searches every place Clawd can stand using the page's own step() (walk-search.js):
//             every wisp, the bench and the door must be reachable
//   softlock  from every place he can stand, he can still get home
//   handicap  the same with jump height and run speed at 85%, so nothing needed is a pixel-perfect jump
//   keys      for levels with abilities and gates (act 2): the key before the lock, the lever from the far side, home after
//   world     the acts joined at the cottage (walk/world.js), searched as one world: reach, soft-locks, keys before locks
//   route     the scripted run in .claude/context/review/walk-25d/route.json (if present) ends at the door
//
//   node look-test/check-walk25d.js            (about a minute)
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const PAGE = process.env.PAGE || '../index.html';
let failed = 0;
const report = (ok, name, msg) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + name.padEnd(20) + msg); };

if (process.argv[2] === 'page') {
  // ---- one run of the page script, for the address in argv[3] ----
  const h = fs.readFileSync(path.join(__dirname, PAGE), 'utf8');
  const s = [...h.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => fs.readFileSync(path.join(path.dirname(path.join(__dirname, PAGE)), m[1]), 'utf8')).join('\n;\n');
  const listeners = {};
  const el = () => ({ style: {}, dataset: {}, getContext: () => gl, classList: { toggle() {}, add() {}, remove() {} }, addEventListener() {}, querySelector: () => el(), appendChild() {}, insertBefore() {}, blur() {}, parentNode: null, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), textContent: '', value: '' });
  const els = {}; const document = { getElementById: (id) => (els[id] = els[id] || el()), querySelectorAll: () => [], querySelector: () => el(), createElement: () => el(), body: el(), addEventListener() {} };
  let Cn = 0x1000; const stats = {}; const consts = {};
  const gl = new Proxy({}, { get(t, k) {
    if (typeof k !== 'string') return undefined;
    if (/^[A-Z0-9_]+$/.test(k)) return consts[k] = consts[k] || ++Cn;
    if (k === 'shaderSource') return (sh, src) => { sh.src = src; };
    if (k === 'attachShader') return (p, sh) => { p.src = (p.src || '') + sh.src; };
    if (k === 'getShaderParameter') return () => true;
    if (k === 'getProgramParameter') return (p, q) => { if (q !== consts.ACTIVE_UNIFORMS) return true;
      const T = { float: 'FLOAT', vec2: 'FLOAT_VEC2', vec3: 'FLOAT_VEC3', vec4: 'FLOAT_VEC4', mat4: 'FLOAT_MAT4', int: 'INT', sampler2D: 'SAMPLER_2D' };
      const seen = {}; p.us = [];
      for (const m of p.src.matchAll(/uniform\s+(?:\w+p\s+)?(\w+)\s+([^;]+);/g)) for (const d of m[2].split(',')) { const n = d.trim().replace(/\[(\d+)\]/, ''); const sz = +(d.match(/\[(\d+)\]/) || [0, 1])[1];
        if (!T[m[1]]) throw new Error('unknown uniform type ' + m[1]); if (seen[n]) continue; seen[n] = 1; p.us.push({ name: sz > 1 ? n + '[0]' : n, type: gl[T[m[1]]], size: sz }); }
      return p.us.length; };
    if (k === 'getActiveUniform') return (p, i) => p.us[i];
    if (k === 'createShader' || k === 'createProgram') return () => ({});
    if (k.startsWith('uniform')) return (...a) => { const v = a[a.length - 1]; const bad = (x) => x === undefined || (typeof x === 'number' && !isFinite(x));
      if (bad(v) || (v && v.length !== undefined && Array.from(v).some(bad))) throw new Error(k + ' got bad value ' + JSON.stringify(v)); stats[k] = (stats[k] || 0) + 1; };
    return (...a) => { if (a.some((x) => x === undefined)) throw new Error(k + ' got undefined arg ' + JSON.stringify(a.map((x) => typeof x))); return {}; };
  } });
  // a fake Web Audio: every node takes any call; counts sounds started
  let sounds = 0;
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(v) { if (!(v > 0)) throw new Error('exponential ramp to ' + v); }, setTargetAtTime(v) { if (!isFinite(v)) throw new Error('bad target ' + v); } });
  const node = () => ({ connect() {}, start() { sounds++; }, stop() {}, gain: param(), frequency: param(), detune: param(), Q: param(), type: '' });
  class FakeAC { constructor() { this.sampleRate = 8000; this.currentTime = 0; this.destination = node(); }
    createGain() { return node(); } createOscillator() { return node(); } createBiquadFilter() { return node(); } createBufferSource() { return node(); }
    createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; } }
  const cv = el(); cv.getContext = () => gl; els.view = cv;
  let rafs = [], timeouts = [];
  const win = { devicePixelRatio: 2, AudioContext: FakeAC };
  const store = {}, localStorage = { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const ctx = { document, window: win, localStorage, navigator: { userAgent: 'node' }, location: { search: process.argv[3] || '' }, URLSearchParams, performance: { now: () => Date.now() },
    requestAnimationFrame: (f) => rafs.push(f), setTimeout: (f) => timeouts.push(f), matchMedia: () => ({ matches: false }),
    addEventListener: (type, f) => { (listeners[type] = listeners[type] || []).push(f); }, console };
  new Function(...Object.keys(ctx), s)(...Object.values(ctx));
  while (timeouts.length) timeouts.shift()();
  const fire = (type, e) => (listeners[type] || []).forEach((f) => f(Object.assign({ preventDefault() {}, repeat: false }, e)));
  let now = 1000;
  const tick = (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; const r = rafs; rafs = []; r.forEach((f) => f(now)); } };
  tick(30);
  fire('keydown', { code: 'ArrowRight' }); tick(90);
  fire('keydown', { code: 'Space' }); tick(10); fire('keyup', { code: 'Space' }); tick(30);
  fire('keydown', { code: 'Space' }); tick(5); fire('keyup', { code: 'Space' }); tick(5); fire('keydown', { code: 'Space' }); tick(5); fire('keyup', { code: 'Space' }); tick(40);
  fire('keyup', { code: 'ArrowRight' }); fire('keydown', { code: 'ArrowDown' }); tick(20);
  fire('keydown', { code: 'KeyL' }); tick(5); fire('keydown', { code: 'KeyM' }); tick(5); fire('keydown', { code: 'KeyM' }); tick(5);
  fire('pointerdown', { pointerType: 'mouse', clientX: 900, clientY: 300, buttons: 1, target: {} }); tick(30);
  fire('pointermove', { pointerType: 'mouse', clientX: 900, clientY: 300, buttons: 3, target: {} }); tick(10);
  fire('pointerup', { pointerType: 'mouse', clientX: 900, clientY: 300, buttons: 0, target: {} }); tick(10);
  fire('keydown', { code: 'Tab' }); tick(10); fire('keydown', { code: 'Tab' }); tick(10);
  fire('keydown', { code: 'KeyR' }); tick(30);
  // the save: a gate opened and a key got in this level come back in a new game of it, and survive a reload
  const pg = win.CLAWDVANIA_PAGE;
  if (pg && pg.level === 'old-oak') {
    pg.remember({ k: 'ability', a: 'glide' }, {}); pg.remember({ k: 'gate', id: 'bridge' }, {});
    const g2 = pg.newGame('play');
    if (!g2.has.glide || !g2.opened.bridge) throw new Error('save: a new game lost the glide or the bridge');
    if (!/bridge/.test(store['clawdvania.walk25d.save.v1'] || '')) throw new Error('save: nothing written to localStorage');
    console.log('save: the glide and the bridge come back in a new game');
  }
  // the world: walking off the east end of the walk home leads into the Old Oak's room, and back west leads home;
  // Down at the back gate leads to the Hollow; a wisp found in a room stays found when he comes back
  if (pg && pg.inWorld && !/room=/.test(process.argv[3] || '')) {
    const flush = () => { for (let k = 0; k < 9; k++) { while (timeouts.length) timeouts.shift()(); tick(2); } };
    const put = (x, y) => { const g = pg.game, P = g.p; g.mode = 'play'; P.x = P.px = P.safeX = x - 7 / 16; P.y = P.py = P.safeY = y; P.vx = P.vy = 0; P.grounded = true; };
    const walk = (code, n) => { fire('keydown', { code }); tick(n); fire('keyup', { code }); flush(); };
    if (pg.room !== 'walk-home') throw new Error('world: starts in ' + pg.room);
    put(298, 10); walk('ArrowRight', 40);
    if (pg.room !== 'old-oak') throw new Error('world: east of the cottage led to ' + pg.room);
    put(16, 6.0); pg.game.p.grounded = false; tick(2);
    if (!(pg.save.data.world.wisps['old-oak'] || []).includes(0)) throw new Error('world: the wisp in the garden was not saved');
    put(1.5, 4); walk('ArrowLeft', 40);
    if (pg.room !== 'walk-home') throw new Error('world: west of the Old Oak led to ' + pg.room);
    put(296, 10); fire('keydown', { code: 'ArrowDown' }); tick(3); flush();
    if (pg.room !== 'walk-home') throw new Error('world: the back gate opened without the glide');
    pg.game.has.glide = { t: 0 }; put(296, 10); fire('keydown', { code: 'ArrowDown' }); tick(3); flush();
    if (pg.room !== 'mirror-lake') throw new Error('world: Down at the back gate led to ' + pg.room);
    put(1.5, 4); walk('ArrowLeft', 40);
    if (pg.room !== 'walk-home') throw new Error('world: west of the Hollow led to ' + pg.room);
    put(298, 10); walk('ArrowRight', 40);
    if (!(pg.game.wisps[0].gone || pg.game.wisps[0].got >= 0)) throw new Error('world: the garden wisp came back');
    if (pg.game.count < 1) throw new Error('world: the count forgot the wisp');
    // the map: Q opens it (the game pauses) and draws every seen room; Q again closes it; what he saw is saved
    fire('keydown', { code: 'KeyQ' }); tick(20);
    if (!pg.mapOpen()) throw new Error('map: Q did not open it');
    const x0 = pg.game.p.x; tick(20); if (pg.game.p.x !== x0) throw new Error('map: the game ran under the map');
    fire('keydown', { code: 'KeyQ' }); tick(5);
    if (pg.mapOpen()) throw new Error('map: Q did not close it');
    if (!pg.save.data.world.seen || !pg.save.data.world.seen['walk-home'] || !pg.save.data.world.seen['old-oak']) throw new Error('map: what he saw was not saved');
    console.log('map: Q opens and closes it, the game waits under it, and the rooms seen are saved');
    console.log('world: east to the Old Oak, home, the back gate shut without the glide, with it down to the Hollow, home, and the wisp stays found');
  }
  console.log('played ~5 s; busy:', els.busy.style.display, 'sounds started:', sounds, 'uniform calls:', Object.values(stats).reduce((a, b) => a + b, 0));
  process.exit(0);
}

// ---- page, for several addresses ----
{
  let bad = 0, last = '';
  for (const search of ['', '?room=old-oak&has=glide', '?room=mirror-lake&entry=west', '?q=low', '?look=dusk', '?look=BLUE', '?look=auto&q=low', '?look=', '?look=x', '?mute=1', '?level=test-room', '?level=old-oak', '?level=mirror-lake', '?level=mirror-lake&has=glide,swim&open=all', '?level=lighthouse', '?room=lighthouse&has=glide,light', '?fresh=1']) {
    try { last = execFileSync(process.execPath, [__filename, 'page', search], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim().split('\n').pop(); }
    catch (e) { bad++; console.log('   page ' + JSON.stringify(search) + ': ' + ((e.stderr || '').split('\n').find((l) => /Error/.test(l)) || e.message)); }
  }
  report(!bad, 'page', bad ? bad + ' of 17 addresses failed' : '17 addresses; ' + last);
}

// ---- the map, drawn from the level data with every room seen, through a stand-in for Canvas 2D ----
{
  try { const out = JSON.parse(execFileSync(process.execPath, [path.join(__dirname, 'map-preview.js'), '--all'], { encoding: 'utf8', maxBuffer: 1 << 28 }));
    const texts = out.ops.filter((o) => o.k === 'text').map((o) => o.t), shapes = out.ops.length;
    const rooms = ['The walk home', 'The Old Oak', 'The Hollow and Mirror Lake', 'The lighthouse cliffs', 'The Undertow'].filter((r) => !texts.some((t) => t.startsWith(r)));
    report(!rooms.length && shapes > 500, 'map', rooms.length ? 'rooms missing on the map: ' + rooms.join(', ') : `${shapes} shapes for five rooms, every room named`); }
  catch (e) { report(false, 'map', (e.stderr || e.message || '').split('\n').find((l) => /Error/.test(l)) || e.message); }
}

// ---- reach and soft-lock, at full strength and handicapped ----
const S = require('./walk-search.js');
const engineScaled = (k) => S.loadEngine('walk-home', k === 1 ? null : { apex: k, runMax: k });
for (const [name, k] of (process.env.ONLY && process.env.ONLY !== 'walk-home') ? [] : [['reach', 1], ['handicap', 0.85]]) {
  const E = engineScaled(k), t0 = Date.now();
  const r = S.explore(E, E.newGame('play').p, {});
  const miss = E.WISPS.map((w, i) => i).filter((i) => !r.wisps.has(i));
  report(!miss.length && r.doorFrom.size > 0 && r.benchAt.size > 0, name,
    `${r.nodes.length} places; wisps ${E.WISPS.length - miss.length} of ${E.WISPS.length}${miss.length ? ' (missing ' + miss.map((i) => E.WISPS[i].join(',')).join(' ') + ')' : ''}; bench ${r.benchAt.size ? 'yes' : 'NO'}; door ${r.doorFrom.size ? 'yes' : 'NO'}; deepest ${Math.min(...r.nodes.map((n) => n.P.y))}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  // from every place, home is still reachable
  const rev = new Map(); for (const [a, b] of r.edges) { if (!rev.has(b)) rev.set(b, []); rev.get(b).push(a); }
  const ok = new Set(r.doorFrom), q = [...ok];
  while (q.length) { const n = q.pop(); for (const a of rev.get(n) || []) if (!ok.has(a)) { ok.add(a); q.push(a); } }
  const stuck = r.nodes.filter((n, i) => !ok.has(i));
  if (k === 1) report(!stuck.length, 'softlock', stuck.length ? stuck.length + ' places with no way home, e.g. ' + stuck.slice(0, 5).map((n) => n.P.x.toFixed(1) + ',' + n.P.y.toFixed(2)).join(' ') : `every one of ${r.nodes.length} places still gets home (ravine included)`);
}

// ---- keys and locks: every level with abilities or gates, checked in the order a player meets them ----
//   1. as he starts (no keys, gates shut): every key is reachable, nothing past checks.lockedX is, nothing soft-locks short of a key
//   2. with every key, gates still shut: every lever is reachable from where he got the keys, and from every place
//   3. with every key and every gate open: the door, and from every place; every wisp counts across 2 and 3
// the places he can stand in this state of the world: reached from the start without a move that got a key or opened a gate
function liveSet(r) {
  const fwd = new Map(); for (const [a, b, , , , ch] of r.edges) if (!ch) { if (!fwd.has(a)) fwd.set(a, []); fwd.get(a).push(b); }
  const live = new Set([0]), f = [0];
  while (f.length) { const n = f.pop(); for (const b of fwd.get(n) || []) if (!live.has(b)) { live.add(b); f.push(b); } }
  return live;
}
function softlock(r, goal) {
  const rev = new Map(); for (const [a, b] of r.edges) { if (!rev.has(b)) rev.set(b, []); rev.get(b).push(a); }
  const ok = new Set(goal), q = [...ok];
  while (q.length) { const n = q.pop(); for (const a of rev.get(n) || []) if (!ok.has(a)) { ok.add(a); q.push(a); } }
  const live = liveSet(r);
  return r.nodes.filter((n, i) => live.has(i) && !ok.has(i));
}
const fmt = (ns) => ns.slice(0, 5).map((n) => n.P.x.toFixed(1) + ',' + n.P.y.toFixed(2)).join(' ');
for (const key of ['old-oak', 'mirror-lake', 'lighthouse', 'undertow']) {
  if (process.env.ONLY && process.env.ONLY !== key) continue;
  const E = S.loadEngine(key), LV = E.LV, t0 = Date.now();
  const at = (x, y) => { const P = E.newGame('play').p; P.x = P.px = P.safeX = x - E.TU.w / 2; P.y = P.py = P.safeY = y; return P; };
  const startHas = Object.assign({}, LV.startHas), allHas = Object.assign({}, LV.startHas); for (const pk of E.PICKUPS) allHas[pk.ability] = { t: 0 };
  const locked = LV.checks.locked || ((x) => x > LV.checks.lockedX);
  const allOpen = {}; for (const gt of E.GATES) allOpen[gt.id] = { t: 0 };
  // 1
  const A = S.explore(E, E.newGame('play').p, { world: { has: startHas, opened: {} } });
  const missKeys = E.PICKUPS.filter((pk) => !A.gotFrom.has(pk.ability));
  const liveA = liveSet(A), past = A.nodes.filter((n, i) => liveA.has(i) && locked(n.P.x + E.TU.w / 2, n.P.y) && n.P.y > E.KILL_Y + 1);
  const keyGoal = new Set(); A.gotFrom.forEach((s) => s.forEach((i) => keyGoal.add(i)));
  const stuckA = softlock(A, keyGoal);
  report(!missKeys.length && !past.length && !stuckA.length, key + ':key', `${A.nodes.length} places before the key; key ${missKeys.length ? 'MISSING' : 'reachable'}; past the lock without it: ${past.length ? past.length + ', e.g. ' + fmt(past) : 'none'}; ${stuckA.length ? stuckA.length + ' stuck, e.g. ' + fmt(stuckA) : 'every place reaches the key'}`);
  // 2 (a level with no gates of its own to open (a grate's bolt can be in the next room), like the lighthouse whose lock is a ghost path, skips straight to 3 from the key)
  const pk0 = E.PICKUPS[0], B = S.explore(E, at(pk0.x, Math.floor(pk0.y - 0.6) + 0), { world: { has: allHas, opened: {} } });
  const levers = E.GATES.filter((gt) => gt.lever);
  if (levers.length) {
  const missLever = levers.filter((gt) => !B.openedFrom.has(gt.id));
  const leverGoal = new Set(); B.openedFrom.forEach((s) => s.forEach((i) => leverGoal.add(i)));
  const stuckB = softlock(B, leverGoal);
  report(!missLever.length && !stuckB.length, key + ':lever', `${B.nodes.length} places with the key; lever ${missLever.length ? 'MISSING' : 'reachable from the far side'}; ${stuckB.length ? stuckB.length + ' stuck, e.g. ' + fmt(stuckB) : 'every place reaches the lever'}`);
  }
  // 3
  const gt0 = levers[0], Cc = gt0 ? S.explore(E, at(gt0.lever[0], Math.floor(gt0.lever[1])), { world: { has: allHas, opened: allOpen } }) : B;
  const stuckC = softlock(Cc, Cc.doorFrom), wisps = new Set([...A.wisps, ...B.wisps, ...Cc.wisps]);
  const missW = E.WISPS.map((w, i) => i).filter((i) => !wisps.has(i));
  report(Cc.doorFrom.size > 0 && !stuckC.length && !missW.length, key + ':home', `${Cc.nodes.length} places with the gate open; door ${Cc.doorFrom.size ? 'yes' : 'NO'}; wisps ${E.WISPS.length - missW.length} of ${E.WISPS.length}${missW.length ? ' (missing ' + missW.map((i) => E.WISPS[i].join(',')).join(' ') + ')' : ''}; ${stuckC.length ? stuckC.length + ' stuck, e.g. ' + fmt(stuckC) : 'every place gets home'}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
// ---- the world (walk/world.js): the acts as rooms joined at the cottage, searched as one ----
//   world:reach     from the start of the walk home, in every state of the keys and locks a player can be in: the cottage
//                   door, both keys, both levers, every exit and every wisp of every room
//   world:softlock  from every place in every room, in every one of those states, the cottage door is still reachable
//   world:keys      in a state without a room's key, no place past that room's lock is reached (the key comes first)
async function world() {
  const t0 = Date.now(), Wd = await S.exploreWorld({ log: process.env.VERBOSE ? (m) => console.log('   ' + m) : undefined });
  const rooms = Object.keys(Wd.WD.rooms), missW = [], missKeys = [], missExits = [];
  for (const r of rooms) { const E = Wd.eng(r), got = Wd.wisps.get(r) || new Set(); E.WISPS.forEach((w, i) => { if (!got.has(i)) missW.push(r + ' ' + w.join(',')); });
    for (const pk of E.PICKUPS) if (!Wd.keysGot.has('ability:' + pk.ability)) missKeys.push(pk.ability);
    for (const gt of E.GATES) if (!Wd.keysGot.has('gate:' + gt.id)) missKeys.push(gt.id);
    for (const ex of E.EXITS) if (!ex.rest && !Wd.exitsUsed.has(r + ':' + ex.id)) missExits.push(r + ':' + ex.id); }
  const states = [...Wd.cache.keys()], total = rooms.reduce((n, r) => n + Wd.eng(r).WISPS.length, 0);
  report(Wd.home.size > 0 && !missW.length && !missKeys.length && !missExits.length, 'world:reach',
    `${Wd.fwd.length} places over ${states.length} room states (${states.join(', ')}); home ${Wd.home.size ? 'yes' : 'NO'}; wisps ${total - missW.length} of ${total}${missW.length ? ' (missing ' + missW.slice(0, 6).join('; ') + ')' : ''}; keys and levers ${missKeys.length ? 'MISSING ' + missKeys.join(', ') : 'all'}; exits ${missExits.length ? 'unused: ' + missExits.join(', ') : 'all used'}`);
  const byState = {}; for (const st of Wd.stuck) (byState[st.room + ' ' + st.state] = byState[st.room + ' ' + st.state] || []).push(st.P.x.toFixed(1) + ',' + st.P.y.toFixed(1));
  report(!Wd.stuck.length, 'world:softlock', Wd.stuck.length ? Wd.stuck.length + ' places with no way home: ' + Object.entries(byState).map(([k, v]) => k + ' (' + v.length + ', e.g. ' + v.slice(0, 4).join(' ') + ')').join('; ') : `every one of ${Wd.fwd.length} places in every state still gets home`);
  const early = [];
  for (const { r, i } of Wd.seen.values()) {
    const LV = r.E.LV, P = r.nodes[i].P, x = P.x + r.E.TU.w / 2;
    if (!LV.checks || r.E.PICKUPS.every((pk) => r.state.has[pk.ability])) continue;
    const locked = LV.checks.locked || ((xx) => xx > LV.checks.lockedX);
    if (locked(x, P.y) && P.y > r.E.KILL_Y + 1) early.push(r.room + ' ' + x.toFixed(1) + ',' + P.y.toFixed(1));
  }
  report(!early.length, 'world:keys', early.length ? early.length + ' places past a lock before its key, e.g. ' + early.slice(0, 5).join('; ') : `no place past the gorge before the glide, past the hanging wall before swimming, or over the sea before the light; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
// ---- the camera: along every act's scripted run he stays well inside the picture, and on a long way down there's ground in view ----
function camera() {
  const routes = { 'walk-home': 'walk-25d', 'old-oak': 'act2', 'mirror-lake': 'act3', lighthouse: 'act4', undertow: 'act5' }, out = []; let bad = 0;
  for (const level in routes) { const f = path.join(__dirname, '..', '.claude/context/review', routes[level], 'route.json'); if (!fs.existsSync(f)) continue;
    const E = S.loadEngine(level), g = E.newGame('title'); let lo = 1, hi = 0;
    for (const inp of JSON.parse(fs.readFileSync(f, 'utf8'))) { E.step(g, Object.assign({}, S.NOIN, inp)); if (g.mode !== 'play') continue; const V = E.view(g, 1280, 720, 1).VP, x = g.p.x + E.TU.w / 2, y = g.p.y + 0.35, sy = 1 - ((V[1] * x + V[5] * y + V[13]) / (V[3] * x + V[7] * y + V[15]) + 1) / 2; lo = Math.min(lo, sy); hi = Math.max(hi, sy); }
    if (g.mode !== 'end') { bad++; out.push(level + ': the scripted run no longer gets home'); }
    if (lo < 0.15 || hi > 0.86) bad++; out.push(level + ' ' + (lo * 100).toFixed(0) + ' to ' + (hi * 100).toFixed(0) + '%'); }
  report(!bad, 'camera', 'where he is between the top and the bottom of the picture: ' + out.join('; '));
}
// ---- the scripted run ----
function scripted() {
  const route = path.join(__dirname, '..', '.claude/context/review/walk-25d/route.json');
  if (fs.existsSync(route)) {
    try { const out = execFileSync(process.execPath, [path.join(__dirname, 'render-walk25d.js'), 'check'], { encoding: 'utf8' }).trim().split('\n').pop(); report(true, 'route', out); }
    catch (e) { report(false, 'route', (e.stdout || '').trim().split('\n').pop() || e.message); }
  } else console.log('skip route    no route.json yet (node look-test/render-walk25d.js plan)');
}
(async () => {
  if (!process.env.ONLY || process.env.ONLY === 'world') await world();
  camera(); scripted();
  console.log(failed ? failed + ' failed' : 'all passed');
  process.exit(failed ? 1 : 0);
})();
