// Search over Clawd's moves in a 2.5D level (look-test/walk/), with the engine's own step().
// Used by check-walk25d.js (what can be reached, soft-locks) and render-walk25d.js (the scripted run).
//
// A node is a place Clawd stands (grounded). From each node it tries a set of moves ("macros"): walk or
// run either way for a while, hop or full jump either way, with or without a double jump at a few
// moments, drop through a log bridge, all played through the real step() until he stands again.
// Wall clings and kicks happen inside these moves when a jump press lands while clinging.
'use strict';
const fs = require('fs'), path = require('path');

// the engine and a level, from the same files the page loads (look-test/walk/); scale multiplies TUNING values
function engineSource(scale) {
  let src = fs.readFileSync(path.join(__dirname, 'walk/engine.js'), 'utf8');
  for (const [key, k] of Object.entries(scale || {})) src = src.replace(new RegExp('(\\b' + key + ':\\s*)([-\\d./ ]+?)(,)'), (_, a, v, c) => a + '(' + v + ') * ' + k + c);
  const levels = fs.readdirSync(path.join(__dirname, 'walk/levels')).filter((f) => f.endsWith('.js')).sort().map((f) => fs.readFileSync(path.join(__dirname, 'walk/levels', f), 'utf8'));
  return src + '\n' + levels.join('\n');
}
function loadEngine(level, scale) {
  const root = {};
  return new Function('window', engineSource(scale) + `\nreturn makeEngine(window.CLAWDVANIA_LEVELS[${JSON.stringify(level || 'walk-home')}]);`)(root);
}

// a macro is a function of the frame number giving the input; it ends when he stands again (or after max frames)
function makeMacros(coarse) {
  const M = [];
  for (const dir of [-1, 1]) for (const n of coarse ? [8, 24] : [6, 14, 28]) M.push({ name: `walk${dir > 0 ? 'R' : 'L'}${n}`, max: n, walk: true, f: (k) => ({ right: dir > 0, left: dir < 0 }) });
  for (const dir of [-1, 0, 1]) for (const hold of coarse ? [6, 22] : [5, 11, 22]) for (const dj of coarse ? [0, 16, 30] : [0, 12, 20, 28, 36]) {
    M.push({ name: `jump${dir > 0 ? 'R' : dir < 0 ? 'L' : 'U'}${hold}${dj ? 'd' + dj : ''}`, max: 150, f: (k) => ({ right: dir > 0, left: dir < 0, jumpPressed: k === 0 || k === dj, jumpHeld: k < hold || (dj && k >= dj && k < dj + 18) }) });
  }
  // a jump into a wall: hold toward it, then press again to kick off, then steer back
  for (const dir of [-1, 1]) for (const kick of coarse ? [26, 42] : [24, 34, 46]) M.push({ name: `kick${dir > 0 ? 'R' : 'L'}${kick}`, max: 170, f: (k) => ({ right: k < kick + 1 ? dir > 0 : (k < kick + 8 ? dir < 0 : dir > 0), left: k < kick + 1 ? dir < 0 : (k < kick + 8 ? dir > 0 : dir < 0), jumpPressed: k === 0 || k === kick, jumpHeld: k < 22 || (k >= kick && k < kick + 20) }) });
  // with the leaf glide: jump, double jump, then keep holding jump all the way down
  for (const dir of [-1, 1]) for (const dj of [14, 30]) M.push({ name: `glide${dir > 0 ? 'R' : 'L'}${dj}`, max: 420, glide: true, f: (k) => ({ right: dir > 0, left: dir < 0, jumpPressed: k === 0 || k === dj, jumpHeld: k < 12 || k >= dj }) });
  // swimming: a stroke every so often while steering (only tried in water with the swim ability)
  for (const dir of [-1, 0, 1]) for (const every of [14, 30]) M.push({ name: `swim${dir > 0 ? 'R' : dir < 0 ? 'L' : 'U'}${every}`, max: 300, swim: true, f: (k) => ({ right: dir > 0, left: dir < 0, jumpPressed: k % every === 0, jumpHeld: k % every < 6 }) });
  for (const dir of [-1, 0, 1]) M.push({ name: `drop${dir}`, max: 150, f: (k) => ({ downPressed: k === 0, right: k > 6 && dir > 0, left: k > 6 && dir < 0 }) });
  return M;
}
const NOIN = { left: false, right: false, jumpHeld: false, jumpPressed: false, downPressed: false, mouseDir: 0 };
const keyOf = (P) => `${Math.round(P.x * 4)},${Math.round(P.y * 8)},${P.vx > 4 ? 2 : P.vx > 0.4 ? 1 : P.vx < -4 ? -2 : P.vx < -0.4 ? -1 : 0},${P.face}`;
const coarseKey = (P) => `${Math.round(P.x * 2)},${Math.round(P.y * 4)},${P.vx > 2 ? 1 : P.vx < -2 ? -1 : 0}`;
const snapP = (P) => JSON.parse(JSON.stringify(P));

// plays one macro from a stand state; returns the new stand state (or null) and the wisps passed close to
// g.world, when set, is the state of the keys and locks for the search: { has, opened } (copied fresh for every move)
function play(E, g, P0, mac, wantFrames) {
  g.p = snapP(P0); g.a = E.newGame('play').a; g.mode = 'play'; g.t = 0;
  const W0 = g.world || { has: {}, opened: {} };
  if (mac.glide && !W0.has.glide) return null;                 // no point gliding without the leaf
  if (mac.swim && !(W0.has.swim && E.WATER.length && E.waterAt(P0.x + E.TU.w / 2, P0.y + 0.3))) return null;   // swim moves only start in the water
  g.has = Object.assign({}, W0.has); g.opened = Object.assign({}, W0.opened);
  const hit = new Set(), frames = [], got = new Set(), opened = new Set();
  let left = false, bench = false, door = false;
  for (let k = 0; k < (mac.walk ? mac.max + 151 : mac.max); k++) {
    const inp = Object.assign({}, NOIN, k < mac.max ? mac.f(k) : {});
    if (wantFrames) frames.push(inp);
    E.step(g, inp);
    const P = g.p, cx = P.x + E.TU.w / 2, cy = P.y + E.TU.h / 2;
    E.WISPS.forEach(([wx, wy], i) => { if (Math.abs(wx - cx) < 0.8 && Math.abs(wy - cy) < 0.9) hit.add(i); });
    if (g.mode === 'end') { door = true; break; }
    for (const a in g.has) if (!W0.has[a]) got.add(a);
    for (const id in g.opened) if (!W0.opened[id]) opened.add(id);
    if (!P.grounded) left = true;
    if (mac.walk ? (k >= mac.max - 1 && P.grounded) || k >= mac.max + 150 : (left && P.grounded && k > 2)) {   // a walk off an edge ends where he lands
      // let him settle a few frames so the node is a calm place to start from
      if (E.onBench(P)) bench = true;
      return { P: snapP(P), hit, door, bench, frames, n: k + 1, got, opened };
    }
    if (P.y < E.KILL_Y + 0.5) return null;
  }
  return door ? { P: snapP(g.p), hit, door, bench, frames, n: mac.max, got, opened } : null;
}

// breadth-first over stand places; returns nodes, edges, wisps reached, whether the door and bench are reachable
function explore(E, P0, opts = {}) {
  const macros = opts.macros || makeMacros(true), g = E.newGame('play'), key = opts.key || coarseKey;
  if (opts.world) g.world = opts.world;
  const gotFrom = new Map(), openedFrom = new Map();          // ability or gate -> the node ids where a move reached it
  const nodes = [{ P: snapP(P0) }], index = new Map([[key(P0), 0]]), edges = [], wisps = new Set();
  let doorFrom = new Set(), benchAt = new Set();
  for (let q = 0; q < nodes.length; q++) {
    if (opts.limit && nodes.length > opts.limit) break;
    for (let mi = 0; mi < macros.length; mi++) {
      const r = play(E, g, nodes[q].P, macros[mi]);
      if (!r) continue;
      r.hit.forEach((w) => wisps.add(w));
      r.got.forEach((a) => { if (!gotFrom.has(a)) gotFrom.set(a, new Set()); gotFrom.get(a).add(q); });
      r.opened.forEach((id) => { if (!openedFrom.has(id)) openedFrom.set(id, new Set()); openedFrom.get(id).add(q); });
      if (r.door) { doorFrom.add(q); continue; }
      const k = key(r.P);
      let j = index.get(k);
      if (j === undefined) { j = nodes.length; index.set(k, j); nodes.push({ P: r.P, changed: r.got.size + r.opened.size > 0 }); }   // changed: reached only by getting a key or opening a gate
      if (r.bench) benchAt.add(j);
      edges.push([q, j, mi, r.n, [...r.hit], r.got.size + r.opened.size > 0]);
    }
  }
  return { nodes, edges, wisps, doorFrom, benchAt, macros, gotFrom, openedFrom };
}

// shortest (in frames) sequence of macros from a state to one that satisfies goal(result): A* over stand places,
// guided by how far the goal's x is at full run (opts.gx)
function planTo(E, P0, goal, opts = {}) {
  const macros = opts.macros || makeMacros(), g = E.newGame('play'), key = opts.key || keyOf;
  if (opts.world) g.world = opts.world;
  const h = (P) => opts.gx === undefined ? 0 : Math.abs(opts.gx - (P.x + E.TU.w / 2)) / E.TU.runMax * 60;
  const heap = [], push = (n) => { heap.push(n); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l].f < heap[m].f) m = l; if (r < heap.length && heap[r].f < heap[m].f) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const best = new Map([[key(P0), 0]]);
  push({ P: snapP(P0), cost: 0, f: h(P0), path: null });
  let pops = 0;
  while (heap.length) {
    const cur = pop();
    if (++pops > (opts.maxPops || 4000)) return null;
    for (let mi = 0; mi < macros.length; mi++) {
      const r = play(E, g, cur.P, macros[mi], true);
      if (!r) continue;
      const node = { prev: cur.path, frames: r.frames };
      if (goal(r, cur)) { const path = []; for (let n = node; n; n = n.prev) path.unshift(n.frames); return { P: r.P, path, cost: cur.cost + r.n, pops }; }
      if (r.door) continue;
      const k = key(r.P), c = cur.cost + r.n + 4;
      if (best.has(k) && best.get(k) <= c) continue;
      best.set(k, c); push({ P: r.P, cost: c, f: c + h(r.P), path: node });
    }
  }
  return null;
}
module.exports = { loadEngine, engineSource, makeMacros, explore, planTo, play, keyOf, coarseKey, snapP, NOIN };
