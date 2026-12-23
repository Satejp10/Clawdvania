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
  return src + '\n' + levels.join('\n') + '\n' + fs.readFileSync(path.join(__dirname, 'walk/world.js'), 'utf8');
}
function loadEngine(level, scale) {
  const root = {};
  return new Function('window', engineSource(scale) + `\nreturn makeEngine(window.CLAWDVANIA_LEVELS[${JSON.stringify(level || 'walk-home')}]);`)(root);
}
// a level played as a room of the world (walk/world.js): its exits and entries, no cottage unless it's the hub
function loadRoom(room, scale, opts) {
  const root = {};
  return new Function('window', engineSource(scale) + `\nreturn makeEngine(window.CLAWDVANIA_WORLD.roomLevel(window.CLAWDVANIA_LEVELS, ${JSON.stringify(room)}, ${JSON.stringify(opts || {})}));`)(root);
}
function loadWorld() { const root = {}; new Function('window', engineSource())(root); return root.CLAWDVANIA_WORLD; }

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
  g.p = snapP(P0); g.a = E.newGame('play').a; g.mode = 'play'; g.t = 0; g.exit = null;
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
    if (g.mode === 'exit') return { P: snapP(g.p), hit, exit: g.exit.id, frames, n: k + 1, got, opened };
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
  return door ? { P: snapP(g.p), hit, door, bench, frames, n: mac.max, got, opened, rest: !!(g.exit && g.exit.rest) } : null;
}

// breadth-first over stand places; returns nodes, edges, wisps reached, whether the door and bench are reachable
function explore(E, P0, opts = {}) { return S_explore(E, P0, opts); }
function S_explore(E, P0, opts = {}) {
  const X = makeExplorer(E, opts), first = X.add(P0), startIdx = [first, ...(opts.starts || []).map((P) => X.add(P))];
  X.run(); X.r.startIdx = startIdx; return X.r;
}
// the search, resumable: add(P) puts a new place to start from (returns its node), run() searches until no new place
// turns up. The whole-world search adds a room's entries and key spots only when a player can get there.
function makeExplorer(E, opts = {}) {
  const macros = opts.macros || makeMacros(true), g = E.newGame('play'), key = opts.key || coarseKey;
  if (opts.world) g.world = opts.world;
  const gotFrom = new Map(), openedFrom = new Map();          // ability or gate -> the node ids where a move reached it
  const nodes = [], index = new Map(), edges = [], wisps = new Set(), exitFrom = new Map(), doorFrom = new Set(), benchAt = new Set();
  const r = { nodes, edges, wisps, doorFrom, benchAt, macros, gotFrom, openedFrom, exitFrom };
  let q = 0;
  function add(P) { const k = key(P); if (!index.has(k)) { index.set(k, nodes.length); nodes.push({ P: snapP(P) }); } return index.get(k); }
  function run() {
    for (; q < nodes.length; q++) {
      if (opts.limit && nodes.length > opts.limit) break;
      for (let mi = 0; mi < macros.length; mi++) {
        const res = play(E, g, nodes[q].P, macros[mi]);
        if (!res) continue;
        res.hit.forEach((w) => wisps.add(w));
        res.got.forEach((a) => { if (!gotFrom.has(a)) gotFrom.set(a, new Set()); gotFrom.get(a).add(q); });
        res.opened.forEach((id) => { if (!openedFrom.has(id)) openedFrom.set(id, new Set()); openedFrom.get(id).add(q); });
        if (res.door) { doorFrom.add(q); continue; }
        if (res.exit) { if (!exitFrom.has(res.exit)) exitFrom.set(res.exit, new Set()); exitFrom.get(res.exit).add(q); continue; }
        const k = key(res.P);
        let j = index.get(k);
        if (j === undefined) { j = nodes.length; index.set(k, j); nodes.push({ P: res.P, changed: res.got.size + res.opened.size > 0 }); }   // changed: reached only by getting a key or opening a gate
        if (res.bench) benchAt.add(j);
        edges.push([q, j, mi, res.n, [...res.hit], res.got.size + res.opened.size > 0, [...[...res.got].map((a) => 'ability:' + a), ...[...res.opened].map((id) => 'gate:' + id)]]);
      }
    }
    return r;
  }
  return { add, run, r };
}

// ---- the whole world (walk/world.js): every room in every state of the keys and locks that a player can reach ----
// A world node is (room, state, place). From the start, it follows moves inside a room, keys and levers (which change
// the state: the same room, now with the key), and exits (the same state, the next room at its entry). Each (room, state)
// is explored once, from every entry and from the spots under every key and lever, so the moves into it land on known
// places. Returns the reachable world nodes, the edges between them, where 'home' (the cottage door) is reached, and
// for each room and state its exploration (for the soft-lock and key-before-lock checks in check-walk25d.js).
function exploreWorld(opts = {}) {
  const WD = loadWorld(), engines = {}, cache = new Map(), log = opts.log || (() => {});
  const eng = (room) => engines[room] || (engines[room] = loadRoom(room));
  const sk = (st) => Object.keys(st.has).sort().join('+') + '|' + Object.keys(st.opened).sort().join('+');
  const spotP = (E, x, y) => { const P = E.newGame('play').p; P.x = P.px = P.safeX = x - E.TU.w / 2; P.y = P.py = P.safeY = y; return P; };
  // a room in a state of the world: the search is shared by every state that's the same for this room (the same
  // abilities and the same gates of its own open); the world node keeps the whole state
  const views = new Map();
  function roomState(room, st) {
    const full = room + '|' + sk(st);
    if (views.has(full)) return views.get(full);
    // swimming only does anything in water, so a room without water is searched once with or without it
    const own = new Set(eng(room).GATES.map((gt) => gt.id)), mine = { has: Object.assign({}, st.has), opened: {} };
    if (!eng(room).WATER.length) delete mine.has.swim;
    for (const id in st.opened) if (own.has(id)) mine.opened[id] = st.opened[id];
    const v = Object.create(roomSearch(room, mine)); v.id = full; v.state = st;
    views.set(full, v); return v;
  }
  function roomSearch(room, st) {
    const id = room + '|' + sk(st);
    if (cache.has(id)) return cache.get(id);
    const E = eng(room), spots = {};
    for (const [k, [x, y]] of Object.entries(E.ENTRIES)) spots['entry:' + k] = [x, y];
    for (const pk of E.PICKUPS) spots['ability:' + pk.ability] = [pk.x, Math.floor(pk.y - 0.6)];
    for (const gt of E.GATES) if (gt.lever) spots['gate:' + gt.id] = [gt.lever[0], Math.floor(gt.lever[1])];
    const X = makeExplorer(E, { world: { has: Object.assign({}, st.has), opened: Object.assign({}, st.opened) } }), r = X.r;
    Object.assign(r, { room, state: st, id, E, out: new Map(), exitsOf: new Map(), seenEdges: 0, seenExits: new Set(), time: 0 });
    // the node for a named spot (an entry, a key, a lever), searching on from it if it's new
    r.start = (name) => {
      const [x, y] = spots[name], j = X.add(spotP(E, x, y)), t0 = Date.now(), n0 = r.nodes.length;
      if (opts.trace) log(`searching ${id} from ${name}`);
      X.run();
      for (; r.seenEdges < r.edges.length; r.seenEdges++) { const e = r.edges[r.seenEdges]; if (!r.out.has(e[0])) r.out.set(e[0], []); r.out.get(e[0]).push(e); }
      for (const [ex, qs] of r.exitFrom) for (const q of qs) { const k = ex + '@' + q; if (r.seenExits.has(k)) continue; r.seenExits.add(k); if (!r.exitsOf.has(q)) r.exitsOf.set(q, []); r.exitsOf.get(q).push(ex); }
      r.time += Date.now() - t0;
      if (r.nodes.length > n0) log(`${id} from ${name}: ${r.nodes.length - n0} new places (${r.nodes.length} in all), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
      return j;
    };
    cache.set(id, r); return r;
  }
  const withName = (st, n) => { const s2 = { has: Object.assign({}, st.has), opened: Object.assign({}, st.opened) }; const [k, v] = n.split(':'); (k === 'ability' ? s2.has : s2.opened)[v] = { t: 0 }; return s2; };
  const [r0, e0] = WD.start, first = roomState(r0, { has: {}, opened: {} });
  const seen = new Map(), fwd = [], wisps = new Map(), home = new Set(), keysGot = new Set(), exitsUsed = new Set();
  const gid = (r, i) => r.id + '#' + i;
  const visit = (r, i) => { const id = gid(r, i); if (!seen.has(id)) { seen.set(id, { r, i }); fwd.push(id); } return id; };
  const edges = [];                                         // [from world id, to world id]
  visit(first, first.start('entry:' + e0));
  for (let q = 0; q < fwd.length; q++) {
    if (q % 20000 === 0 && q) log(`world: ${q} of ${fwd.length} places followed, ${views.size} room states`);
    const { r, i } = seen.get(fwd[q]), from = fwd[q];
    if (r.doorFrom.has(i)) home.add(from);
    for (const e of r.out.get(i) || []) {
      for (const w of e[4]) { if (!wisps.has(r.room)) wisps.set(r.room, new Set()); wisps.get(r.room).add(w); }
      if (e[6] && e[6].length) {                             // a key or a lever: the same room in the new state
        let st = r.state; for (const n of e[6]) { st = withName(st, n); keysGot.add(n); }
        const r2 = roomState(r.room, st), j = r2.start(e[6][e[6].length - 1]);
        edges.push([from, visit(r2, j)]);
      } else edges.push([from, visit(r, e[1])]);
    }
    for (const ex of r.exitsOf.get(i) || []) {
      const exit = r.E.EXITS.find((x) => x.id === ex); exitsUsed.add(r.room + ':' + ex);
      if (!exit.to) continue;
      const r2 = roomState(exit.to[0], r.state);
      edges.push([from, visit(r2, r2.start('entry:' + exit.to[1]))]);
    }
  }
  // from every place reached, home (the cottage door) is still reachable
  const rev = new Map(); for (const [a, b] of edges) { if (!rev.has(b)) rev.set(b, []); rev.get(b).push(a); }
  const ok = new Set(home), st = [...home];
  while (st.length) { const n = st.pop(); for (const a of rev.get(n) || []) if (!ok.has(a)) { ok.add(a); st.push(a); } }
  const stuck = fwd.filter((id) => !ok.has(id)).map((id) => { const { r, i } = seen.get(id); return { room: r.room, state: sk(r.state), P: r.nodes[i].P }; });
  return { WD, seen, fwd, edges, home, stuck, wisps, keysGot, exitsUsed, cache, eng, sk };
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
module.exports = { loadRoom, loadWorld, exploreWorld, loadEngine, engineSource, makeMacros, explore, planTo, play, keyOf, coarseKey, snapP, NOIN };
