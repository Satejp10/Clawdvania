// Feeds the 2.5D walk (index.html) to look-test/render-walk25d.py, which draws it with real OpenGL.
// It runs the page's own engine and level (look-test/walk/) with a scripted player, and prints
// JSON lines: first the world chunks and shaders, then one line a frame.
//
//   node look-test/render-walk25d.js plan                            finds the scripted run, writes route.json
//   node look-test/render-walk25d.js check                           plays route.json, prints where Clawd got to
//   node look-test/render-walk25d.js <look> <fps> <W> <H> [times]    look: auto | dusk | blue
//
// The scripted run: the title card for a few seconds, then every wisp in order (dropping into the
// ravine at the break in the bridge), a sit on the bench, and in at the cottage door. The moves come
// from walk-search.js, which plans them with the page's own step(), so the run is what a player could do.
'use strict';
const fs = require('fs'), path = require('path');
const S = require('./walk-search.js');
const E = S.loadEngine(process.env.LEVEL || 'walk-home');
const ROUTE = process.env.ROUTE || path.join(__dirname, '..', '.claude/context/review/walk-25d/route.json');
const NOIN = S.NOIN, TITLE = 150;   // frames on the title card

if (process.argv[2] === 'plan') {
  const real = E.newGame('title'), frames = [];
  const push = (inp) => { frames.push(inp); E.step(real, Object.assign({}, NOIN, inp)); };
  for (let k = 0; k < TITLE; k++) push({});
  push({ start: true });
  for (let k = 0; k < 40; k++) push({});                 // he wakes and looks around
  const order = E.WISPS.map((w, i) => i).sort((a, b) => E.WISPS[a][0] - E.WISPS[b][0]);
  const RAV = E.LV.ravine || [0, 0], rav = order.filter((i) => E.WISPS[i][0] > RAV[0] && E.WISPS[i][0] < RAV[1]);
  const lure = rav.find((i) => E.WISPS[i][1] > 3 && E.WISPS[i][1] < 5);
  const goals = [];
  if (E.LV.route) goals.push(...E.LV.route);            // a level can give its own order (keys and levers included)
  else for (const i of order) { if (rav.includes(i)) { if (i === lure) goals.push(['wisp', lure], ...rav.filter((j) => j !== lure).sort((a, b) => E.WISPS[a][1] - E.WISPS[b][1]).map((j) => ['wisp', j])); } else goals.push(['wisp', i]); }
  if (!E.LV.route) goals.push(['bench'], ['door']);
  const done = new Set();
  for (const [kind, i] of goals) {
    if (kind === 'wisp' && (done.has(i) || real.wisps[i].got >= 0)) continue;
    if ((kind === 'ability' && real.has[i]) || (kind === 'gate' && real.opened[i])) continue;   // already on the way
    const t0 = Date.now();
    const goal = kind === 'wisp' ? (res) => res.hit.has(i) : kind === 'bench' ? (res) => res.bench && Math.abs(res.P.vx) < 0.5
      : kind === 'ability' ? (res) => res.got.has(i) : kind === 'gate' ? (res) => res.opened.has(i) : (res) => res.door;
    const gx = kind === 'wisp' ? E.WISPS[i][0] : kind === 'bench' ? (E.BENCH.x0 + E.BENCH.x1) / 2 : kind === 'ability' ? E.PICKUPS.find((p) => p.ability === i).x
      : kind === 'gate' ? E.GATES.find((gt) => gt.id === i).lever[0] : E.LV.endWhen ? (E.HOUSE ? E.HOUSE.x : E.START[0]) : E.DOOR_X + 1;
    const r = S.planTo(E, real.p, goal, { maxPops: 6000, gx, world: { has: Object.assign({}, real.has), opened: Object.assign({}, real.opened) } });
    if (!r) { console.log('could not plan', kind, i, 'from x', real.p.x.toFixed(2)); continue; }
    for (const seg of r.path) for (const inp of seg) push(inp);
    real.wisps.forEach((w, j) => { if (w.got >= 0) done.add(j); });
    console.log(kind, i ?? '', 'at x', real.p.x.toFixed(2), 'y', real.p.y.toFixed(2), 't', (frames.length / 60).toFixed(1) + 's', 'wisps', real.count, (Date.now() - t0) + 'ms', r.pops + ' tries');
    if (kind === 'bench') {
      for (let k = 0; k < 20; k++) push({});
      push({ downPressed: true });
      for (let k = 0; k < 330; k++) push({});            // sitting, looking out over the valley
      push({ jumpPressed: true, jumpHeld: true }); push({});
    }
  }
  for (let k = 0; k < 60 * 6; k++) push({});            // the ending
  console.log('mode', real.mode, 'end at', ((frames.length - 360) / 60).toFixed(1) + 's', 'wisps', real.count, 'of', E.WISPS.length);
  fs.mkdirSync(path.dirname(ROUTE), { recursive: true });
  fs.writeFileSync(ROUTE, JSON.stringify(frames.map((f) => { const o = {}; for (const k in f) if (f[k]) o[k] = 1; return o; })));
  process.exit(0);
}
const route = JSON.parse(fs.readFileSync(ROUTE, 'utf8'));
const inputAt = (i) => Object.assign({}, NOIN, i < route.length ? route[i] : {});
if (process.argv[2] === 'check') {
  const g = E.newGame('title');
  for (let i = 0; i < route.length; i++) { E.step(g, inputAt(i)); if (i % 300 === 0) console.log((i / 60).toFixed(1) + 's', g.mode, 'x', g.p.x.toFixed(2), 'y', g.p.y.toFixed(2), 'wisps', g.count); }
  console.log('end:', g.mode, 'x', g.p.x.toFixed(2), 'wisps', g.count, 'of', E.WISPS.length, 'play time', g.playT.toFixed(1) + 's');
  process.exit(g.mode === 'end' ? 0 : 1);
}
const [look, fps, W, H, times] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], process.argv[6]];
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const out = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const M = E.build(process.env.Q || 'high');
const meshes = {}; for (const k in M) meshes[k] = M[k].map((c) => ({ v: b64(c.v), i: b64(c.i) }));
out({ meshes, shaders: E.SH, draws: E.DRAWS, shadowDraws: E.SHADOW_DRAWS, shadowSize: E.SHADOW_SIZE });
const DUR = +(process.env.DUR || route.length / 60), FROM = +(process.env.FROM || 0);
const want = times ? times.split(',').map(Number) : null;
const g = E.newGame('title');
const per = Math.round(60 / fps);
let i = 0;
for (let f = 0; f * per / 60 < DUR; f++) {
  for (let k = 0; k < per; k++) E.step(g, inputAt(i++));
  const t = f * per / 60;
  if (t < FROM) continue;
  if (want && !want.some((w) => Math.abs(w - t) < 0.5 / fps)) continue;
  const fr = E.frame(g, look, W, H, 1);
  const dyn = {}; for (const k in fr.dyn) dyn[k] = { v: b64(fr.dyn[k].v), i: b64(fr.dyn[k].i) };
  // where Clawd is on screen (0..1), for close-up crops of his animation
  const V = fr.VP, px = g.p.x + E.TU.w / 2, py = g.p.y + 0.35, cw = V[3] * px + V[7] * py + V[15];
  const sx = ((V[0] * px + V[4] * py + V[12]) / cw + 1) / 2, sy = 1 - ((V[1] * px + V[5] * py + V[13]) / cw + 1) / 2;
  out({ t, scene: fr.scene, shadow: fr.shadow, dyn, post: fr.post, vis: fr.vis, svis: fr.svis, x: g.p.x, mode: g.mode, sx, sy });
  if (want && t > Math.max(...want)) break;
}
