// Clawdvania level: act 3, the Hollow and Mirror Lake (see .claude/context/plans/world.md). From the cottage,
// Clawd drops into the Hollow, a deep teal valley, and finds the lake that act 1 and 2 never reached.
//
//   - the key (Hollow Knight's ability gate): swim, on an island in Mirror Lake that only the leaf glide from
//     act 2 reaches. Without it deep water puts him back on the shore. A wall of rock hangs into the lake;
//     the only way past is to swim under it.
//   - the shortcut (Dark Souls' ladder kicked down from above): past the wall, log ledges climb to a high
//     path that runs back west over the whole valley. At its end, above the Hollow, a lever drops a root
//     ladder to the valley floor, so the Hollow is a short climb from home from now on.
//
// Same shape as walk-home.js and old-oak.js (read their headers), plus water: [{ x0, x1, top }].
(function (root) {
const HOLLOW = [30, 62], LAKE = [62, 124], WALL = { x0: 110, x1: 116, y0: -18, y1: 12 };
// the Hollow's great mushrooms: [x, z, height, violet or teal]
const BIG = [[35.5, -3.4, 4.6, 0], [37.8, -4.4, 2.6, 1], [47.6, -4.0, 5.8, 0], [50.4, -3.3, 2.4, 0], [57, -3.6, 4.2, 1], [59.4, -4.5, 6.2, 0], [128.6, -4.2, 3.4, 0], [145, -3.8, 5.4, 0], [148, -4.5, 3.0, 1], [156, -4.2, 6.4, 0]];
const FLOOR = -16, BED = -22, SURFACE = -17, HIGH = 12;
const rungs = []; for (let y = FLOOR + 3; y < HIGH; y += 3) rungs.push([44, 46, y - 1, y]);   // stand on y: -13, -10 ... 11
const ghost = (o) => Object.assign({ needs: 'light' }, o);
const WINDOW = { y0: 1, y1: 6 };                      // a hollow in the hanging wall, open to the far shore behind a veil
const L = {
  name: 'The Hollow and Mirror Lake',
  act: 3,
  subtitle: 'act 3: the Hollow and Mirror Lake',
  endTitle: 'Home, with the lake in reach.',
  next: { key: 'lighthouse', label: 'Go on to act 4: the lighthouse cliffs' },
  width: 160, zb: -5.2, zf: 1.4,
  killY: -40,
  startHas: { glide: { t: 0 } },                                 // he keeps act 2's key
  checks: { locked: (x, y) => x > WALL.x1 + 0.5 || y > 8 },       // check-walk25d.js: none of this before swimming
  ground: [[0, HOLLOW[0], 4], [HOLLOW[0], HOLLOW[1], FLOOR], [LAKE[0], 76, BED], [76, 80, -15], [80, LAKE[1], BED], [LAKE[1], 160, FLOOR]],
  water: [{ x0: LAKE[0], x1: 76, top: SURFACE }, { x0: 80, x1: LAKE[1], top: SURFACE }],
  slabs: [{ x0: WALL.x0, x1: WALL.x1, y0: WALL.y0, y1: WINDOW.y0, hidden: true }, { x0: WALL.x0, x1: WALL.x1, y0: WINDOW.y1, y1: WALL.y1, hidden: true, grass: true }, { x0: WALL.x0, x1: WALL.x0 + 1, y0: WINDOW.y0, y1: WINDOW.y1, hidden: true },
    { x0: WALL.x1, x1: WALL.x1 + 2.6, y0: WINDOW.y0 - 1, y1: WINDOW.y0, hidden: true }],   // the sill in front of the window
  veils: [{ x0: WALL.x1 - 1, x1: WALL.x1, y0: WINDOW.y0, y1: WINDOW.y1 }],
  bounces: [{ x0: 38.6, x1: 41.8, y: -13.5 }, { x0: 52.4, x1: 55.8, y: -13.1, col: [0.62, 0.42, 0.95] }],     // springy caps in the Hollow
  planks: [
    // up the far shore: log ledges
    { x0: 126, x1: 131, y: -12 }, { x0: 130, x1: 135, y: -8 }, { x0: 126, x1: 131, y: -4 }, { x0: 130, x1: 135, y: 0 },
    { x0: 126, x1: 131, y: 4 }, { x0: 130, x1: 135, y: 8 }, { x0: 120, x1: 126, y: HIGH },
    // the high path back west over the valley (the wall's top is part of it)
    { x0: 98, x1: 104, y: HIGH }, { x0: 85, x1: 91, y: HIGH }, { x0: 72, x1: 78, y: HIGH }, { x0: 58, x1: 64, y: HIGH }, { x0: 44, x1: 51, y: HIGH },
    // a ghost path over the high path, up to the moon
    ghost({ x0: 93, x1: 96, y: 15 }), ghost({ x0: 86, x1: 90, y: 18 }), ghost({ x0: 79, x1: 83, y: 21 }),
  ].map((p) => Object.assign({ hidden: !p.needs }, p)),
  pickups: [{ x: 78, y: -14, ability: 'swim' }],
  gates: [{ id: 'ladder', kind: 'ladder', closed: [], open: rungs, lever: [49.5, HIGH + 0.5], dir: -1 }],
  wisps: [[18, 6.4],                                               // the garden
    [36, -13.6], [48, -14.2], [56, -11.6],                         // the Hollow
    [77, -12.4], [95, -20.4], [113, -20.6],                        // the island, then under the water and the wall
    [128.5, -9.8], [132.5, 2.2], [113, 14.4], [88, 14.4], [61, 14.4], [47.5, 14.6], [40, -3],    // up the far shore and back west; one by the ladder
    [40.2, -6.4], [54.1, -6], [47.4, -5], [112.5, 2.5], [113.9, 2.5], [94.5, 16.6], [88, 19.6], [81, 22.6]],   // on the springy caps; behind the veil; up the ghost path
  own: 14,
  start: [12.5, 4],
  bench: { x0: 14.6, x1: 17.4, z: -0.55 },
  house: { x: 7, z: -3.95, y: 4 },
  endWhen: (g, P, TU) => !!g.opened.ladder && P.x + TU.w / 2 < 9.5,
  messages: {
    'ability:swim': '<b>Swim.</b> In deep water, press jump to stroke up.',
    'gate:ladder': '<b>The root ladder is down.</b> The Hollow is a short climb from home now.',
  },
  route: [['wisp', 0], ['wisp', 1], ['wisp', 2], ['wisp', 3], ['wisp', 4], ['ability', 'swim'], ['wisp', 5], ['wisp', 6],
    ['wisp', 7], ['wisp', 8], ['wisp', 9], ['wisp', 10], ['wisp', 11], ['wisp', 12], ['gate', 'ladder'], ['wisp', 13], ['door']],
  regions: [
    { id: 'garden', x1: HOLLOW[0], growth: 0.7, trees: 'cool', flowers: 0.35, chord: [0, 4, 7, 11] },
    { id: 'hollow', x1: HOLLOW[1], growth: 0.5, trees: 'cool', flowers: 0, chord: [-5, 2, 7, 10], deep: true },
    { id: 'lake', x1: LAKE[1], growth: 0.3, trees: 'cool', flowers: 0, chord: [-7, 0, 5, 9], deep: true },
    { id: 'farshore', x1: 160, growth: 0.5, trees: 'cool', flowers: 0.05, chord: [-3, 4, 9, 12], deep: true },
  ],
  lookBlend: [-20, -10],
  treesBack: [[3, -4.4, 1.0], [24, -4.5, 0.9], [40, -4.6, 1.0], [54, -4.4, 1.1], [140, -4.4, 1.0], [152, -4.5, 1.1]],
  shafts: [[38, -4], [92, -4.4], [140, -4]],
  clearForeground: [[0, 22], [56, 136]],
};
// a flat pad on the water with a notch cut out, glowing a little (material 6 takes its brightness from the last value)
function disc(M, x, y, z, rx, rz, col, glow, notch, quad) {
  const n = 12;
  for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2 + notch, a1 = (i + 1) / n * Math.PI * 2 + notch; if (i === 0) continue;
    quad(M, [x, y, z], [x + Math.cos(a1) * rx, y, z + Math.sin(a1) * rz], [x + Math.cos(a0) * rx, y, z + Math.sin(a0) * rz], [x, y, z], [0, 1, 0], col, 6, glow); }
}
L.critters = [[67, -19.5], [72, -20.4], [86, -19], [91, -20.6], [99, -19.4], [104, -20.8], [119, -19.6]].flatMap(([x, y], k) => [0, 1, 2].map((j) => ({ kind: 'fish', x: x + j * 0.7, y: y + (j % 2) * 0.5, z: -1.6 - j * 0.8, r: 2.2 + 0.4 * j, s: 0.8 + 0.25 * ((k + j) % 3), seed: k * 0.9 + j * 0.14, col: k % 3 === 0 ? [0.95, 0.62, 0.42] : undefined })));
L.decorate = function (B) {
  const { M, R, C, tube, ell, box, quad, leafClump, mossPad, shrooms, lo } = B;
  // the lake: a still surface with the sky in it, its edges lapping white, and a glow in the deep (cut away along the front of
  // his line, so he stays in view)
  const lap = (x) => { let f = 0; for (const e of [LAKE[0], 76, 80, LAKE[1], WALL.x0, WALL.x1]) f = Math.max(f, 0.75 * Math.exp(-Math.abs(x - e) * 1.6)); return f; };
  for (const w of L.water) {
    const zs = []; for (let z = 1.45; z > -5.6; z -= lo ? 0.7 : 0.35) zs.push(z); zs.push(-5.6);
    B.waterSheet(M, w.x0 - 0.3, w.x1 + 0.3, zs, w.top, 0, lap, lo ? 0.8 : 0.4);
    box(M, w.x0, BED - 0.5, -5.8, w.x1, w.top - 0.05, -5.5, [0.04, 0.24, 0.30], 6, 0);
  }
  // the far shore behind the water: a low bank, bushes and a few rocks, so the lake ends in land
  for (let x = LAKE[0] - 6; x < LAKE[1] + 6; x += 1.7) { const z = -6.5 - R() * 1.2; ell(M, [x, SURFACE - 0.35, z], 1.5 + R() * 0.8, 0.45 + R() * 0.2, 0.9, 1600 + Math.round(x), C.grass.map((v) => v * 0.8), 1, 5, 9, 0.2);
    if (R() < 0.22) leafClump(M, [x + R(), SURFACE + 0.4 + R() * 0.5, z - 0.5 - R()], 1.0 + R() * 0.7, 0.8 + R() * 0.5, 0.9, 1700 + Math.round(x), R() < 0.5 ? C.leafDeep : C.leafCool, lo ? 14 : 34);
    if (R() < 0.3) B.crag(M, x, z + 0.4, SURFACE - 0.8, SURFACE + 0.5 + R() * 1.6, 0.5 + R() * 0.6, 1800 + Math.round(x), true, { wet: SURFACE }); }
  // the shores and the surface: reeds where the water meets the land, lily pads with pale flowers on the still water
  // behind his line, a soft lip of foam along each edge (the front strip of water stays clear so he's seen)
  const shores = [[LAKE[0], 1], [76, -1], [80, 1], [LAKE[1], -1]];
  for (const [sx, side] of shores) {
    for (let k = 0; k < (lo ? 10 : 22); k++) { const x = sx - side * (0.2 + R() * 1.6), z = -5 + R() * 4.2, h = 1.1 + R() * 1.8, lean = side * (0.15 + R() * 0.3);
      tube(M, [[x, SURFACE - 0.6, z], [x + lean * 0.4, SURFACE + h * 0.6, z], [x + lean, SURFACE + h, z + 0.1]], [0.05, 0.035, 0.01], 3, k % 3 ? C.leafCool : C.leaf, 3, 1);
      if (k % 4 === 0) ell(M, [x + lean, SURFACE + h - 0.15, z + 0.1], 0.06, 0.24, 0.06, 1500 + k + sx, C.woodDark, 2, 4, 6, 0.1); }   // a bulrush head
    for (let k = 0; k < (lo ? 3 : 6); k++) { const x = sx - side * (0.4 + R() * 1.2), z = 1.05 + R() * 0.3;
      tube(M, [[x, SURFACE - 0.4, z], [x + side * 0.2, SURFACE + 0.8 + R() * 0.7, z]], [0.04, 0.01], 3, C.leafCool, 3, 1); }   // a few short ones in front
  }
  for (let k = 0; k < (lo ? 18 : 40); k++) {
    const x = LAKE[0] + 1.5 + R() * (LAKE[1] - LAKE[0] - 3), z = -1.3 - R() * 4;
    if ((x > 74.5 && x < 81.5) || (x > WALL.x0 - 0.5 && x < WALL.x1 + 0.5)) continue;
    const r = 0.3 + R() * 0.35;
    disc(M, x, SURFACE + 0.04, z, r, r * 0.85, [0.24, 0.5, 0.33], 0.55, 0.3 + R() * 5, quad);   // faintly lit from within, so they read on dark water
    if (k % 5 === 0) disc(M, x + 0.1, SURFACE + 0.07, z + 0.05, 0.12, 0.12, [1, 0.9, 1], 1, 0, quad);   // a pale flower that glows a little
  }
  for (let k = 0; k < (lo ? 30 : 70); k++) {                       // weed on the lake bed, swaying
    const x = LAKE[0] + R() * (LAKE[1] - LAKE[0]), z = -4.8 + R() * 5.8, h = 1.2 + R() * 3;
    if (x > 75.5 && x < 80.5) continue;
    tube(M, [[x, BED, z], [x + 0.2, BED + h * 0.5, z], [x - 0.1, BED + h, z]], [0.08, 0.06, 0.02], 4, C.leafCool, 3, 1);
  }
  // the wall of rock hanging into the lake
  B.rockMass(M, WALL.x0, WALL.x1, WALL.y0, WINDOW.y0, -5.7, 1.2, 1100, lo, { roots: false }); B.rockMass(M, WALL.x0, WALL.x1, WINDOW.y1, WALL.y1, -5.7, 1.2, 1110, lo, { roots: true });
  B.rockMass(M, WALL.x0, WALL.x0 + 1, WINDOW.y0 - 0.3, WINDOW.y1 + 0.3, -5.7, 1.15, 1120, lo, { roots: false, under: false, bare: true }); B.rockMass(M, WALL.x0 + 0.5, WALL.x1 - 0.2, WINDOW.y0 - 0.4, WINDOW.y1 + 0.4, -5.8, -4.6, 1130, lo, { roots: false, under: false, bare: true, col: C.rock.map((v) => v * 0.6) });
  B.rockMass(M, WALL.x1 - 0.6, WALL.x1 + 2.6, WINDOW.y0 - 1, WINDOW.y0, -2.6, 1.15, 1125, lo, { roots: true });   // its sill
  B.crystals(M, 112, WINDOW.y0, -3.6, [0, 1, 0], 1.5, lo ? 5 : 8, 1140, [0.62, 0.42, 1.0], 0.5);
  for (let k = 0; k < 16; k++) { const x = WALL.x0 + R() * 6, len = 0.6 + R() * 1.8;   // weed and roots trailing from its foot
    tube(M, [[x, WALL.y0 + 0.2, 0.2], [x + 0.15, WALL.y0 - len * 0.5, 0.25], [x, WALL.y0 - len, 0.2]], [0.06, 0.05, 0.02], 4, C.leafCool, 3, 1); }
  // logs for every ledge and the high path, with moss on top and vines hanging under
  for (const p of L.planks) { if (p.needs) continue;
    const y = p.y - 0.35, pts = [], rads = [];
    for (let u = 0; u <= 6; u++) { const t = u / 6; pts.push([p.x0 - 0.2 + t * (p.x1 - p.x0 + 0.4), y + Math.sin(t * Math.PI) * 0.06, -0.45]); rads.push(0.36); }
    tube(M, pts, rads, 8, C.wood, 2, 0);
    mossPad(M, [(p.x0 + p.x1) / 2, p.y - 0.04, -0.4], (p.x1 - p.x0) * 0.32, 0.25, 1200 + p.x0, C.moss);
    for (let k = 0; k < 3; k++) { const vx = p.x0 + 0.5 + R() * (p.x1 - p.x0 - 1), len = 1 + R() * 3;
      tube(M, [[vx, y - 0.2, -0.3], [vx + 0.15, y - len * 0.5, -0.25], [vx, y - len, -0.3]], [0.04, 0.035, 0.02], 3, C.leafDeep, 3, 1); }
    if (p.x0 > 119) for (const x of [p.x0 + 0.5, p.x1 - 0.5]) tube(M, [[x, FLOOR - 0.5, -1.6], [x, p.y - 0.3, -1.5]], [0.14, 0.12], 5, C.woodDark, 2, 0);   // the far shore's ledges stand on posts
  }
  for (const [x, z, h, k] of BIG) B.bigShroom(M, x, FLOOR, z, h, 1350 + x, k ? [0.62, 0.42, 0.95] : C.capTeal);   // the Hollow's own trees
  // the Hollow: teal fungus, roots hanging from the garden's cliff, the Old Oak's teaser leaves far above
  for (const [x, z] of [[33, -4.2], [38.5, -4.4], [44, -3.9], [51, -4.3], [58, -4], [127, -4.2], [139, -4.4], [150, -4]]) shrooms(M, x, FLOOR, z, 4 + Math.floor(R() * 4), 0.25 + R() * 0.2, 1300 + x, C.capTeal);
  for (let k = 0; k < (lo ? 12 : 26); k++) { const z = -4.6 + R() * 5.4, len = 2 + R() * 8, x = HOLLOW[0] + 0.1 + R() * 0.3, pts = [], rads = [];
    for (let u = 0; u <= 7; u++) { const t = u / 7; pts.push([x + Math.sin(t * 3 + k) * 0.25 + t * 0.4, 3.8 - t * len, z]); rads.push(0.05 * (1 - t * 0.5)); }
    tube(M, pts, rads, 4, C.barkDark, 10, 0); }
  for (let k = 0; k < 6; k++) leafClump(M, [HOLLOW[0] - 1 + R() * 2, 4.5 + R(), -4 + R() * 4], 1.2, 0.8, 1, 1400 + k, C.leafDeep, lo ? 30 : 70);
};
// the lake's surface at night: glints that come and go, a moon path far back, a faint line where the water meets the air in front
L.glow = function (spr, { t, camX }) {
  BIG.forEach(([x, z, h, k], i) => { if (Math.abs(x - camX) > 28) return; const c = k ? [0.66, 0.42, 1] : [0.25, 0.95, 0.9];   // spores drifting down from the great caps
    spr([x, FLOOR + h * 0.8, z + 0.3], h * 0.55, c, 0.11 + 0.02 * Math.sin(t * 0.8 + i), 0);
    for (let j = 0; j < 7; j++) { const u = (t * (0.05 + 0.03 * ((j * 0.37) % 1)) + j * 0.618 + i * 0.3) % 1, a = j * 2.4 + i; spr([x + Math.cos(a) * h * 0.36 + Math.sin(t * 0.5 + j) * 0.25, FLOOR + h * 0.8 * (1 - u) + 0.1, z + 0.5 + Math.sin(a) * h * 0.2], 0.045, c, 0.8 * Math.sin(u * Math.PI), 1); } });
  if (camX < LAKE[0] - 30 || camX > LAKE[1] + 30) return;
  for (const w of L.water) for (let x = w.x0 + 0.3; x < w.x1; x += 0.9) {
    if (Math.abs(x - camX) > 24) continue;
    const ph = Math.sin(x * 12.9898) * 43758.5453, r = ph - Math.floor(ph), tw = Math.max(0, Math.sin(t * (0.6 + r) + r * 40));
    spr([x + r * 0.6, w.top + 0.04, -1.2 - r * 4], 0.16 + 0.12 * r, [0.75, 0.92, 1], 0.8 * tw * tw, 1);
    spr([x + 0.2, w.top + 0.02, 0.95], 0.35, [0.55, 0.8, 0.95], 0.07 + 0.03 * Math.sin(t * 1.3 + x), 0);   // the water line in front
  }
  for (let k = 0; k < 18; k++) { const x = 96 + Math.sin(k * 1.7) * 1.2 + Math.sin(t * 0.9 + k) * 0.25, z = -4.6 - k * 0.05;
    if (Math.abs(x - camX) < 30) spr([x, SURFACE + 0.03, z], 0.4 + 0.15 * Math.sin(k), [0.8, 0.9, 1], 0.12 + 0.08 * Math.sin(t * 1.7 + k * 0.9), 0); }
};
L.lights = function ({ cam }) {
  const out = [];
  for (const [x, z, h, k] of BIG) if (h > 4 && Math.abs(cam.x - x) < 24) out.push([x, FLOOR + h * 0.72, z + 0.6, 6.5, ...(k ? [0.42, 0.22, 0.8] : [0.1, 0.62, 0.6])]);
  for (const [x, y] of [[40, FLOOR + 1.2], [55, FLOOR + 1.2], [95, BED + 1.5], [113, BED + 1.5], [138, FLOOR + 1.2]]) if (Math.abs(cam.x - x) < 26) out.push([x, y, -3.4, 6, 0.1, 0.55, 0.55]);
  return out;
};
(root.CLAWDVANIA_LEVELS = root.CLAWDVANIA_LEVELS || {})['mirror-lake'] = L;
})(typeof window !== 'undefined' ? window : globalThis);
