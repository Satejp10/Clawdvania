// Clawdvania level: act 2, the Old Oak (see .claude/context/plans/world.md). It starts at the cottage, the hub
// where act 1 ended, and teaches the first key and the first shortcut:
//
//   - the key (Hollow Knight's ability gate): the leaf glide waits at the top of the Old Oak. The gorge east of
//     the garden is too wide to jump; from the oak's east bough a glide carries Clawd onto the cliff beyond.
//   - the shortcut (Dark Souls' door opened from the far side): the drawbridge over the gorge stands folded up
//     on the far bank, in plain view from the garden. Down the far side and back through the cave under the
//     cliff, a lever lowers it, and home is a few steps away. The walk ends back at the cottage door.
//
// Same shape as walk-home.js (read its header), plus the keys-and-locks data the engine reads:
//   pickups  [{ x, y, ability }]                          gates  [{ id, kind, closed, open, lever, ... }]
//   startHas abilities he starts with                     killY  below this he's put back where he last stood
//   endWhen(g, P, TU)  when the walk ends                 messages  what to say when he gets a key or opens a gate
//   hidden: true on a slab or plank: solid for Clawd, but drawn by decorate() (the oak's trunk and boughs, the cliff)
(function (root) {
const GORGE = [40, 54], CLIFF = { x0: 55, x1: 72, y0: 8, y1: 22 };
const TRUNK = { x0: 28, x1: 34, y0: 7, y1: 24 };      // it stands on its roots: a three-tile arch to walk under
const L = {
  name: 'The Old Oak',
  subtitle: 'act 2: the Old Oak',
  endTitle: 'Home again.',
  next: { key: 'mirror-lake', label: 'Go on to act 3: the Hollow and Mirror Lake' },
  width: 140, zb: -5.2, zf: 1.4,
  killY: -4,
  checks: { lockedX: 54.2 },                                    // check-walk25d.js: nothing past here before the glide
  ground: [[0, GORGE[0], 4], [GORGE[0], GORGE[1], -14], [GORGE[1], 140, 4]],
  slabs: [Object.assign({ hidden: true }, TRUNK), Object.assign({ hidden: true }, CLIFF),
    { x0: 104, x1: 108, y0: 15, y1: 16 }],                       // a rock high over the far bank: only a glide off the cliff reaches it
  planks: [
    // the oak's boughs, three tiles apart, either side of a climb up its west side
    { x0: 21, x1: 27, y: 7, hidden: true }, { x0: 24, x1: 28, y: 10, hidden: true }, { x0: 19, x1: 24, y: 13, hidden: true },
    { x0: 23, x1: 28, y: 16, hidden: true }, { x0: 18, x1: 23, y: 19, hidden: true }, { x0: 22, x1: 28, y: 22, hidden: true },
    { x0: 34, x1: 40, y: 24, hidden: true },                      // the east bough, out over the gorge's lip
    { x0: 30, x1: 35, y: 28, hidden: true },                      // a high twig in the crown, for a wisp
    // the way down the cliff's far side: old log ledges
    { x0: 72, x1: 78, y: 18 }, { x0: 77, x1: 83, y: 14 }, { x0: 82, x1: 88, y: 10 }, { x0: 87, x1: 92, y: 7 },
  ],
  pickups: [{ x: 31, y: 25, ability: 'glide' }],
  gates: [{ id: 'bridge', kind: 'drawbridge', hinge: [54.5, 4], length: 14.3, dir: -1,
    closed: [[54, 55, 4, 19]], open: [[GORGE[0], GORGE[1], 3, 4]], lever: [57, 4.5] }],
  wisps: [[16, 6.4], [24.5, 9.2], [21.5, 15.2], [25.5, 18.4], [20.5, 21.2], [32.5, 30.2], [38.5, 26.2],   // the garden and the oak
    [63.5, 23.6], [75, 20.2], [85, 12.2], [106, 17.6], [100, 5.6], [124, 6.4], [64, 5.4]],               // beyond the gorge
  start: [12.5, 4],
  // the scripted run for the videos (render-walk25d.js plan): up the oak, the glide, over the gorge, round and down, the lever, home
  route: [['wisp', 0], ['wisp', 1], ['wisp', 2], ['wisp', 3], ['wisp', 4], ['wisp', 5], ['ability', 'glide'], ['wisp', 6], ['wisp', 7], ['wisp', 8],
    ['wisp', 10], ['wisp', 12], ['wisp', 11], ['wisp', 9], ['wisp', 13], ['gate', 'bridge'], ['door']],
  bench: { x0: 14.6, x1: 17.4, z: -0.55 },
  house: { x: 7, z: -3.95, y: 4 },
  endWhen: (g, P, TU) => !!g.opened.bridge && P.x + TU.w / 2 < 9.5,
  messages: {
    'ability:glide': '<b>Leaf glide.</b> After the double jump, keep holding jump to float down.',
    'gate:bridge': '<b>The drawbridge is down.</b> Home is a short walk now.',
  },
  regions: [
    { id: 'garden', x1: GORGE[0], growth: 0.7, trees: 'cool', flowers: 0.35, chord: [0, 4, 7, 11] },
    { id: 'gorge', x1: CLIFF.x0, growth: 0.3, trees: 'cool', flowers: 0, chord: [-5, 2, 7, 10], deep: true },
    { id: 'cliffs', x1: 140, growth: 0.6, trees: 'cool', flowers: 0.1, chord: [-7, 0, 4, 9] },
  ],
  lookBlend: [-20, -10],                                          // blue hour all the way (the night after act 1)
  treesBack: [[3, -4.4, 1.0], [13, -4.5, 0.9], [80, -4.5, 1.1], [97, -4.4, 1.0], [121, -4.5, 1.1], [134, -4.4, 0.9]],
  shafts: [[24, -4], [64, -4.6], [102, -4]],
  clearForeground: [[0, 22], [26, 36], [GORGE[1], CLIFF.x1]],
};
L.decorate = function (B) {
  const { M, R, C, tube, ell, box, leafClump, mossPad, shrooms, lo, lerp } = B;
  // the Old Oak: a huge trunk with flared roots, boughs under each branch Clawd stands on, a crown above
  const tx = (TRUNK.x0 + TRUNK.x1) / 2, tz = -1.3;
  { const pts = [], rads = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push([tx + Math.sin(t * 2.2) * 0.35, TRUNK.y0 - 0.4 + t * (TRUNK.y1 - TRUNK.y0 + 1.0), tz]); rads.push(3.05 + 0.5 * Math.pow(1 - t, 4) - 0.35 * t); } tube(M, pts, rads, 18, C.bark, 10, 0); }
  // the roots it stands on: thick legs either side of the arch and behind it, and thinner ones over the garden
  for (const [x, z, r] of [[TRUNK.x0 - 0.6, tz, 1.1], [TRUNK.x1 + 0.6, tz, 1.1], [tx - 1.5, -4.2, 0.9], [tx + 1.6, -4.4, 0.9], [tx, -5, 1]]) {
    const pts = [], rads = []; for (let u = 0; u <= 7; u++) { const t = u / 7; pts.push([lerp(tx + (x - tx) * 0.4, x + (x - tx) * 0.5, t), TRUNK.y0 + 0.4 - t * 3.8, lerp(tz, z, t)]); rads.push(r * (1.3 - 0.4 * t)); }
    tube(M, pts, rads, 9, C.bark, 10, 0);
  }
  box(M, TRUNK.x0 + 0.6, 3.6, -5.2, TRUNK.x1 - 0.6, TRUNK.y0 + 0.2, -4.4, C.barkDark.map((v) => v * 0.5), 10, 0);   // dark hollow behind the arch
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2 + 0.3, len = 3 + R() * 3, pts = [], rads = [];
    for (let u = 0; u <= 6; u++) { const t = u / 6; pts.push([tx + Math.cos(a) * (3.4 + t * len), 3.7 + 0.8 * (1 - t) * (1 - t), tz + Math.sin(a) * (3.4 + t * len) * 0.8]); rads.push(0.55 * (1 - t * 0.8)); }
    if (Math.abs(Math.sin(a)) < 0.35) continue;      // none across the path through the arch
    tube(M, pts, rads, 7, C.barkDark, 10, 0);
  }
  for (const p of L.planks) if (p.hidden) {           // a bough under each branch, from the trunk out to its tip
    const west = p.x1 <= TRUNK.x0 + 0.5, east = p.x0 >= TRUNK.x1 - 0.5, y = p.y - 0.42;
    const from = west ? [TRUNK.x0 + 0.8, y - 1.2, tz + 0.6] : east ? [TRUNK.x1 - 0.8, y - 1.0, tz + 0.6] : [(p.x0 + p.x1) / 2, TRUNK.y1 - 0.5, tz];
    const tip = west ? [p.x0 - 0.4, y + 0.1, -0.3] : east ? [p.x1 + 0.4, y + 0.1, -0.3] : [p.x0 - 0.3, y, -0.3];
    const pts = [], rads = []; for (let u = 0; u <= 8; u++) { const t = u / 8; pts.push([from[0] + (tip[0] - from[0]) * t, from[1] + (tip[1] - from[1]) * Math.sqrt(t) + Math.sin(t * Math.PI) * 0.15, from[2] + (tip[2] - from[2]) * t]); rads.push(0.62 - 0.36 * t); }
    tube(M, pts, rads, 8, C.bark, 10, 0);
    mossPad(M, [(p.x0 + p.x1) / 2, p.y - 0.06, -0.4], (p.x1 - p.x0) * 0.35, 0.25, 600 + p.y);
    leafClump(M, [tip[0], tip[1] + 0.9, tip[2] - 0.6], 1.3, 0.9, 1.0, 610 + p.y, C.leafCool, lo ? 40 : 90);
  }
  ell(M, [tx, TRUNK.y1 - 0.15, tz], 3.0, 0.35, 3.0, 690, C.mossDeep, 13, 6, 14, 0.25, 0.5);    // moss over the top of the trunk
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; leafClump(M, [tx + Math.cos(a) * 3.2, TRUNK.y1 + 0.6, tz + Math.sin(a) * 2.6 - (Math.sin(a) > 0.3 ? 0.6 : 0)], 1.4, 0.9, 1.1, 695 + k, [C.leafCool, C.leafDeep][k % 2], lo ? 40 : 90); }
  for (let k = 0; k < 5; k++) { const a = -0.4 + k * 0.45, pts = [], rads = [];   // limbs rising from the top into the crown
    for (let u = 0; u <= 6; u++) { const t = u / 6; pts.push([tx + Math.sin(a) * t * 9, TRUNK.y1 - 0.6 + t * (6 + k), tz - 2.2 - t * 1.5]); rads.push(1.3 * (1 - t * 0.75)); }
    tube(M, pts, rads, 8, C.bark, 10, 0); }
  for (let k = 0; k < (lo ? 22 : 40); k++) {          // the crown: big clumps behind and above the climb
    const x = tx + (R() - 0.5) * 30, y = 23 + R() * 13, z = -2.5 - R() * 5;
    leafClump(M, [x, y, z], 2.2 + R() * 1.6, 1.5 + R() * 0.8, 1.6, 700 + k, [C.leafCool, C.leafDeep, C.leaf][k % 3], lo ? 70 : 150);
  }
  for (let k = 0; k < 10; k++) { const x = tx + (R() - 0.5) * 22, y = 31 + R() * 5; leafClump(M, [x, y, 1 + R() * 1.5], 2 + R(), 1.2, 1.2, 760 + k, C.leafDeep, lo ? 50 : 110); }
  // the cliff past the gorge: a block of rock with a cave under it, hanging roots and the Hollow's teal fungus (a teaser)
  box(M, CLIFF.x0, CLIFF.y0, -5.7, CLIFF.x1, CLIFF.y1, 0.6, C.rock, 0, 0);   // its front stays behind the see-through line, so it never thins
  box(M, CLIFF.x0, 2, -5.7, CLIFF.x1, CLIFF.y0 + 0.1, -4.9, C.rock.map((v) => v * 0.6), 0, 0);   // the cave's back wall
  for (let k = 0; k < (lo ? 50 : 110); k++) {         // boulders on the faces so it reads as rock, not a box (none under the cave's lip)
    const side = k % 4, x = side === 0 ? CLIFF.x0 + R() * 0.3 : side === 1 ? CLIFF.x1 - R() * 0.3 : CLIFF.x0 + 0.5 + R() * (CLIFF.x1 - CLIFF.x0 - 1);
    const y = CLIFF.y0 + 1.2 + R() * (CLIFF.y1 - CLIFF.y0 - 2.4), z = side < 2 ? -5 + R() * 6 : 0.7 + R() * 0.15;   // kept behind z 1.6, where the see-through starts
    const r = side < 2 ? 0.7 + R() * 1.1 : 0.5 + R() * 0.7;
    ell(M, [x, y, z], r * (side < 2 ? 0.6 : 1.1), r * 0.8, side < 2 ? r : 0.4, 800 + k, C.rock.map((v) => v * (0.5 + 0.3 * R())), 0, 6, 9, 0.35);
  }
  for (let x = CLIFF.x0 + 0.6; x < CLIFF.x1; x += 1.4 + R()) ell(M, [x, CLIFF.y1 - 0.3, 0.9], 0.9 + R() * 0.5, 0.45, 0.6, 880 + Math.round(x * 10), C.rock, 0, 5, 8, 0.3);   // a rounded lip
  for (let x = CLIFF.x0 + 0.4; x < CLIFF.x1; x += 1.3) ell(M, [x + R() * 0.4, CLIFF.y0 + 0.15, 0.9], 0.8, 0.22, 0.35, 890 + Math.round(x * 10), C.rock.map((v) => v * 0.45), 0, 4, 7, 0.3);   // the cave's lip
  // on top of the cliff: bushes and ferns along the back, a small tree, moss
  for (let k = 0; k < 9; k++) { const x = CLIFF.x0 + 1 + k * (CLIFF.x1 - CLIFF.x0 - 2) / 8 + (R() - 0.5); leafClump(M, [x, CLIFF.y1 + 0.5, -4.2 + R() * 0.8], 1.1 + R() * 0.6, 0.8, 0.9, 900 + k, [C.leafCool, C.leafDeep][k % 2], lo ? 30 : 70); }
  for (const [x, h] of [[59, 7], [68.5, 6]]) { tube(M, [[x, CLIFF.y1 - 0.3, -4.6], [x + 0.4, CLIFF.y1 + h * 0.6, -4.6], [x + 0.2, CLIFF.y1 + h, -4.6]], [0.45, 0.3, 0.15], 7, C.bark, 10, 0);
    for (let k = 0; k < 5; k++) leafClump(M, [x + (R() - 0.5) * 3, CLIFF.y1 + h + (R() - 0.3) * 1.6, -4.6 + (R() - 0.5) * 2], 1.5 + R() * 0.6, 1.1, 1.2, 920 + x + k, C.leafCool, lo ? 40 : 90); }
  for (let k = 0; k < 10; k++) mossPad(M, [CLIFF.x0 + 0.6 + R() * (CLIFF.x1 - CLIFF.x0 - 1.2), CLIFF.y1 - 0.03, -3.5 + R() * 4], 0.5 + R() * 0.4, 0.4, 960 + k, B.C.moss);
  for (let k = 0; k < (lo ? 16 : 34); k++) {          // roots hanging from the cave's ceiling
    const x = CLIFF.x0 + 0.5 + R() * (CLIFF.x1 - CLIFF.x0 - 1), z = -4.5 + R() * 5.5, len = 0.8 + R() * 2.2, pts = [], rads = [];
    for (let u = 0; u <= 6; u++) { const t = u / 6; pts.push([x + Math.sin(t * 3 + k) * 0.15, CLIFF.y0 - 0.1 - t * len, z]); rads.push(0.05 * (1 - t * 0.6)); }
    tube(M, pts, rads, 4, C.barkDark, 10, 0);
  }
  for (const [x, z] of [[58, -4.2], [61.5, -4.4], [66, -4], [70, -4.3], [63, -3.6]]) shrooms(M, x, 4, z, 4 + Math.round(R() * 3), 0.25 + R() * 0.2, 900 + Math.round(x * 10), C.capTeal);
};
L.lights = function ({ cam }) {
  const out = [];
  if (Math.abs(cam.x - 64) < 30) for (const x of [59, 66]) out.push([x, 5.2, -3.4, 5, 0.12, 0.6, 0.55]);   // the cave's fungus
  return out;
};
(root.CLAWDVANIA_LEVELS = root.CLAWDVANIA_LEVELS || {})['old-oak'] = L;
})(typeof window !== 'undefined' ? window : globalThis);
