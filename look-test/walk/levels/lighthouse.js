// Clawdvania level: act 4, the lighthouse cliffs (the plan's east branch; see .claude/context/plans/world.md). Past
// the Old Oak's far bank, a cliff path climbs to a headland over the sea, where the old lighthouse still turns its
// beam. In the world it's the room east of the Old Oak, so it needs the glide to reach.
//
//   - the key (Hollow Knight's ability gate): the wisp light, the lamp's own spark, at the top of the lighthouse.
//     With it, ghost paths (planks and blocks with needs: 'light') glow into being where there was only a shimmer.
//   - the lock and the shortcut home: a ghost bridge low over the sea, from the headland back to the cliffs. Before
//     the light, the only way across is a glide off the cliff top, and the only way back a glide off the lighthouse.
//     A sea cave under the headland, with wisps, is reached only down a ghost ladder.
//   - the sea is too rough to swim: falling in puts him back where he last stood (no water here, only a pit).
//
// Same shape as the other levels (read walk-home.js's header).
(function (root) {
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const CLIFF = [22, 72], TOPY = 16, GAP = [72, 104], HEAD = 104, SEA = -4, TOWER = { x: 144, y0: 8, y1: 38 };
const h1 = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
const LIP = { x0: HEAD, x1: 118, y0: 3, y1: 8 };          // the headland's overhang; the sea cave is under it
const ghost = (o) => Object.assign({ needs: 'light' }, o);
const stairs = []; for (let y = 11, k = 0; y <= 35; y += 3, k++) stairs.push(k % 2 ? { x0: 142, x1: 148, y } : { x0: 137, x1: 143, y });
const L = {
  name: 'The lighthouse cliffs',
  act: 4,
  subtitle: 'act 4: the lighthouse cliffs',
  endTitle: 'Back with the light.',
  width: 180, zb: -5.2, zf: 1.4,
  killY: -6,
  startHas: { glide: { t: 0 } },                                  // on its own, he starts with the Old Oak's key
  checks: { locked: (x, y) => (x > GAP[0] + 0.5 && x < HEAD - 0.5) || (x >= HEAD - 0.5 && x < LIP.x1 && y < LIP.y0) },   // over the sea or in the cave: only with the light
  ground: [[0, CLIFF[0], 4], [CLIFF[0], 26, 7], [26, 30, 10], [30, 34, 13], [34, CLIFF[1], TOPY], [GAP[0], LIP.x1, -14], [LIP.x1, 180, 8]],
  slabs: [Object.assign({ hidden: true, grass: true }, LIP), { x0: 113, x1: 118, y0: SEA, y1: -1, hidden: true }, { x0: 172, x1: 176, y0: 24, y1: 25 }],   // a rock in the sky up the wind by the keeper's cottage; and a ledge at the back of the sea cave, with an old grate (gates)
  gates: [{ id: 'grate', kind: 'grate', closed: [], open: [] }],
  planks: [
    // the lighthouse's stairs, up its seaward side to the gallery (drawn with the tower)
    ...stairs.map((p) => Object.assign({ hidden: true }, p)), { x0: 134, x1: 155, y: 38, hidden: true },
    // the ghost bridge home, low over the sea, stepping up to the cliff top; and the ghost ladder down into the sea cave
    ghost({ x0: 98, x1: 104, y: 9 }), ghost({ x0: 91, x1: 96, y: 11 }), ghost({ x0: 84, x1: 89, y: 13 }), ghost({ x0: 77, x1: 82, y: 15 }),
    ghost({ x0: 99, x1: 103, y: 6 }), ghost({ x0: 99, x1: 103, y: 3 }), ghost({ x0: 99, x1: 103, y: 0 }),
    ghost({ x0: 105, x1: 113, y: -1 }),
    // from the gallery up onto the lamp's roof
    ghost({ x0: 149, x1: 153, y: 41 }), ghost({ x0: 143, x1: 147, y: 44 }),
  ],
  pickups: [{ x: TOWER.x, y: 39.2, ability: 'light' }],
  wisps: [[10, 6.4], [19, 6.6],                                    // the path
    [24, 9.6], [32, 15.4], [50, 19], [64, 18.6],                   // up the cliff and along its top
    [80, 19.2],                                                     // over the sea, on the glide across
    [124, 10.4], [140, 17.5], [146, 26.5], [140, 32.5],            // the headland and the stairs
    [92, 13.6], [108, 0.8], [112, 0.8],                            // the ghost bridge, and the sea cave
    [169.5, 17], [174, 26.6], [151, 42.6], [145, 45.6], [96.6, 3.8]],   // up the wind by the cottage, on the lamp's roof, low over the sea
  winds: [{ x0: 168, x1: 171, y0: 8, y1: 27, v: 6 }],
  start: [6, 4],
  bench: { x0: 44.6, x1: 47.4, z: -0.55 },
  endWhen: (g, P, TU) => !!g.has.light && P.x + TU.w / 2 < 4,
  messages: { 'ability:light': '<b>Wisp light.</b> Ghost paths glow into being where you saw a shimmer. The way home is low over the sea.' },
  route: [['wisp', 0], ['wisp', 1], ['wisp', 2], ['wisp', 3], ['wisp', 4], ['wisp', 5], ['wisp', 6], ['wisp', 7], ['wisp', 8], ['wisp', 9], ['wisp', 10],
    ['ability', 'light'], ['wisp', 12], ['wisp', 13], ['wisp', 11], ['door']],
  regions: [
    { id: 'path', x1: CLIFF[0], growth: 0.6, trees: 'cool', flowers: 0.1, chord: [-3, 4, 9, 12] },
    { id: 'cliffs', x1: GAP[0], growth: 0.45, trees: 'cool', flowers: 0.15, chord: [-5, 2, 7, 12] },
    { id: 'sea', x1: HEAD, growth: 0.2, trees: 'cool', flowers: 0, chord: [-8, -1, 4, 11], deep: true },
    { id: 'headland', x1: 180, growth: 0.4, trees: 'cool', flowers: 0.2, chord: [-7, 0, 5, 9] },
  ],
  lookBlend: [-20, -10],
  treesBack: [[4, -4.4, 1.0], [15, -4.6, 0.9], [40, -4.5, 0.85], [60, -4.4, 0.9], [168, -4.5, 0.9]],
  shafts: [[12, -4], [52, -4.4]],
  clearForeground: [[GAP[0] - 16, 180]],
  openSea: true, sea: { x0: GAP[0], x1: LIP.x1, top: SEA },         // no land to the horizon; the water his line crosses
  vistaK: (x) => sstep(18, 36, x),                                // the sea opens up behind, from the cliffs on
};
// the rocks standing out of the sea behind: [x, z, half width, height over the water]
const STACKS = [[79, -10, 1.5, 3.4], [83, -13, 1.0, 1.6], [94, -17, 2.4, 7.5], [98, -15.5, 1.2, 2.2], [58, -24, 2.6, 5], [126, -19, 2.0, 4.2], [131, -22, 2.8, 9], [170, -20, 2.2, 5], [36, -30, 3, 6]];
const towerR = (y) => 3.6 - (y - TOWER.y0) / (TOWER.y1 - TOWER.y0), TZ = -5.4;
L.decorate = function (B) {
  const { M, R, C, tube, ell, box, quad, tri, leafClump, mossPad, shrooms, lo, lerp } = B;
  // the sea: out to the horizon behind, and in the gap his line crosses. It breaks white on the cliffs and the rocks
  const near = (x, z) => { let f = 0;
    for (const [sx, sz, r] of STACKS) { const d = Math.hypot(x - sx, (z - sz) * 1.1) - r; f = Math.max(f, Math.exp(-Math.max(d, 0) * 0.75)); }
    if (z > -12 && (x < GAP[0] || x > HEAD)) f = Math.max(f, Math.exp((z + 5.6) * 0.7));                    // along the back of the cliffs
    return f; };
  const back = [-5.4]; for (let z = -6, d = 0.6; z > -150; z -= d, d *= lo ? 1.22 : 1.12) back.push(z); back.push(-160);
  B.waterSheet(M, -80, 260, back, SEA, 1, near, lo ? 2.4 : 1.1);
  const gap = []; for (let z = 1.9; z > -5.4; z -= lo ? 0.9 : 0.45) gap.push(z); gap.push(-5.4);
  B.waterSheet(M, GAP[0] - 0.6, LIP.x1 + 0.4, gap, SEA, 1, (x, z) => Math.max(Math.exp(-(x - GAP[0]) * 0.8), 0.85 * Math.exp(-Math.abs(x - LIP.x0) * 0.9), x > LIP.x0 ? 0.5 * Math.exp((z + 5) * -1.2) + 0.7 * Math.exp((x - LIP.x1) * 1.1) : 0), lo ? 0.9 : 0.4);
  box(M, GAP[0] - 0.5, SEA - 12, -5.9, LIP.x1 + 0.5, SEA - 0.35, -5.6, [0.012, 0.075, 0.17], 6, 1);   // the deep, where the surface is cut away in front
  // the cliff's sea face, the headland's overhang and the cave under it; stacks of rock out in the water
  const wetRock = { roots: false, wet: SEA };
  B.rockMass(M, GAP[0] - 1.4, GAP[0] + 0.15, SEA - 2, TOPY, -5.7, 1.2, 2100, lo, wetRock);
  B.rockMass(M, LIP.x0, LIP.x1, LIP.y0, LIP.y1, -5.7, 1.2, 2200, lo, { roots: true, col: C.rock });
  B.rockMass(M, LIP.x0 + 0.8, LIP.x1 + 0.6, SEA - 1.5, LIP.y0 + 0.5, -6.6, -4.7, 2250, lo, { roots: false, under: false, wet: SEA, col: C.rock.map((v) => v * 0.62) });
  STACKS.forEach(([x, z, r, h], k) => { B.crag(M, x, z, SEA - 1.5, SEA + h, r * 1.15, 2300 + k * 7, lo, { wet: SEA }); if (h > 3) B.crag(M, x + r * (k % 2 ? 1.1 : -1.05), z + 0.6, SEA - 1.5, SEA + h * 0.42, r * 0.7, 2370 + k, lo, { wet: SEA }); });
  for (let k = 0; k < (lo ? 10 : 24); k++) { const s = k % 3, x = s === 0 ? GAP[0] + 0.3 + R() * 1.6 : s === 1 ? LIP.x0 + 1 + R() * 12 : LIP.x0 - 0.6 - R() * 1.4, z = s === 1 ? -4.4 + R() * 1.0 : -5 + R() * 4, r = 0.3 + R() * 0.55;   // boulders at their feet
    ell(M, [x, SEA + r * 0.15, z], r * 1.2, r, r, 2340 + k, C.rock.map((v) => v * (0.38 + 0.2 * R())), 0, 6, 9, 0.3); }
  // the lighthouse: a tapering white tower with red bands on a stone foot, lit windows, a gallery, the lamp behind glass, a red cap
  const tx = TOWER.x, h = TOWER.y1 - TOWER.y0, iron = [0.17, 0.18, 0.21], stone = [0.55, 0.53, 0.52], side = lo ? 16 : 28;
  tube(M, [[tx, TOWER.y0 - 0.3, TZ], [tx, TOWER.y0 + 0.9, TZ], [tx, TOWER.y0 + 1.15, TZ]], [4.25, 4.05, 3.65], side, stone, 9, 0);
  for (let k = 0; k < 6; k++) { const ya = TOWER.y0 + k * h / 6, yb = ya + h / 6;
    tube(M, [[tx, ya - 0.05, TZ], [tx, (ya + yb) / 2, TZ], [tx, yb, TZ]], [towerR(ya), towerR((ya + yb) / 2), towerR(yb)], side, k % 2 ? [0.70, 0.20, 0.18] : [0.90, 0.88, 0.84], 9, 0);
    if (k) tube(M, [[tx, ya - 0.12, TZ], [tx, ya + 0.12, TZ]], [towerR(ya) + 0.09, towerR(ya) + 0.09], side, stone, 9, 0); }
  // an arch of stone round something in the tower's face: a window that is lit, or the keeper's door
  const arch = (x, y, w, hh, lit) => { const r = towerR(y + hh / 2), z = TZ + Math.sqrt(Math.max(0.1, r * r - (x - tx) * (x - tx))) + 0.04, n = lo ? 5 : 9, pts = [[x - w, y, z], [x - w, y + hh, z]];
    for (let k = 1; k < n; k++) { const a = Math.PI * (1 - k / n); pts.push([x + Math.cos(a) * w, y + hh + Math.sin(a) * w, z]); } pts.push([x + w, y + hh, z], [x + w, y, z]);
    tube(M, pts, pts.map(() => 0.11), 5, stone, 9, 0); tube(M, [[x - w - 0.2, y - 0.06, z + 0.03], [x + w + 0.2, y - 0.06, z + 0.03]], [0.11, 0.11], 5, stone, 9, 0);
    for (let k = 0; k < pts.length - 1; k++) tri(M, [x, y + hh * 0.5, z + 0.01], pts[k + 1], pts[k], lit ? [1, 0.66, 0.30] : C.woodDark, lit ? 6 : 2, lit ? 0.85 : 0, [0, 0, 1]);
    if (lit) { box(M, x - 0.03, y, z, x + 0.03, y + hh + w, z + 0.05, C.woodDark, 2, 0); box(M, x - w, y + hh * 0.6, z, x + w, y + hh * 0.6 + 0.06, z + 0.05, C.woodDark, 2, 0); }
    else ell(M, [x + w * 0.6, y + hh * 0.5, z + 0.06], 0.07, 0.07, 0.07, 2390, [0.8, 0.6, 0.3], 9, 4, 6, 0); };
  arch(tx - 1.4, TOWER.y0 + 1.15, 0.62, 1.5, false); for (const y of [13.0, 19.0, 25.0, 31.0]) arch(tx + 0.9, y, 0.36, 0.8, true); for (const y of [16.0, 22.0, 28.0, 34.0]) arch(tx - 0.9, y, 0.36, 0.8, true);
  // the lamp room: a stone drum, glass between iron bars with the lamp burning inside, the red cap and its ball
  const L0 = TOWER.y1 + 0.15;
  tube(M, [[tx, TOWER.y1 - 1.1, TZ], [tx, TOWER.y1 - 0.25, TZ], [tx, L0, TZ]], [2.6, 3.6, 4.4], side, stone, 9, 0);
  tube(M, [[tx, L0, TZ], [tx, L0 + 0.02, TZ]], [4.4, 0.1], side, iron, 0, 0);
  tube(M, [[tx, L0, TZ], [tx, L0 + 0.7, TZ]], [2.25, 2.25], side, [0.86, 0.84, 0.8], 9, 0);
  tube(M, [[tx, L0 + 0.7, TZ], [tx, L0 + 3.1, TZ]], [2.0, 2.0], side, [1, 0.74, 0.40], 6, 0.42);
  for (const [y, r] of [[0.75, 0.55], [1.2, 0.85], [1.9, 1.0], [2.6, 0.8]]) ell(M, [tx, L0 + y, TZ + 1.45], r * 0.62, 0.32, 0.6, 2395 + y * 10, [1, 0.92, 0.72], 6, 6, 10, 0.02);   // the lens: rings of bright glass
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, x = tx + Math.cos(a) * 2.12, z = TZ + Math.sin(a) * 2.12; tube(M, [[x, L0 + 0.65, z], [x, L0 + 3.15, z]], [0.055, 0.055], 4, iron, 0, 0); }
  for (const y of [0.7, 1.9, 3.1]) tube(M, Array.from({ length: 25 }, (_, k) => [tx + Math.cos(k / 24 * 6.2832) * 2.14, L0 + y, TZ + Math.sin(k / 24 * 6.2832) * 2.14]), Array(25).fill(y === 1.9 ? 0.04 : 0.08), 4, iron, 0, 0);
  tube(M, [[tx, L0 + 3.1, TZ], [tx, L0 + 3.3, TZ], [tx, L0 + 4.1, TZ], [tx, L0 + 4.7, TZ], [tx, L0 + 4.95, TZ]], [2.75, 2.6, 1.7, 0.7, 0.2], side, [0.62, 0.17, 0.15], 9, 0);
  ell(M, [tx, L0 + 5.15, TZ], 0.24, 0.24, 0.24, 2399, [0.75, 0.6, 0.35], 9, 6, 8, 0); tube(M, [[tx, L0 + 5.3, TZ], [tx, L0 + 6.5, TZ]], [0.04, 0.015], 4, iron, 0, 0);
  // iron rails: posts and two bars along a line from a to b
  const rail = (xa, xb, y, z, zb = z) => { const n = Math.max(1, Math.round((xb - xa) / 1.1)); for (let k = 0; k <= n; k++) { const u = k / n, x = lerp(xa, xb, u), zz = lerp(z, zb, u); tube(M, [[x, y, zz], [x, y + 1.05, zz]], [0.04, 0.035], 4, iron, 0, 0); ell(M, [x, y + 1.09, zz], 0.06, 0.06, 0.06, 2410 + k, iron, 0, 3, 5, 0); }
    for (const d of [0.55, 1.0]) tube(M, [[xa, y + d, z], [xb, y + d, zb]], [0.028, 0.028], 4, iron, 0, 0); };
  // the stairs: stone landings on brackets, held to the tower, with a rail behind each
  for (const p of L.planks) if (p.hidden && p.y < TOWER.y1) { const y = p.y;
    for (let x = p.x0; x < p.x1 - 0.01; x += 1) box(M, x + 0.02, y - 0.34 + 0.03 * h1(x + y), -1.75 + 0.1 * h1(x * 3 + y), x + 0.98, y, 0.5 + 0.12 * h1(x * 7 + y), stone.map((v) => v * (0.86 + 0.24 * h1(x * 5.3 + y))), 9, 0);   // slabs, each a little its own
    for (const x of [p.x0 + 0.8, p.x1 - 0.8]) { const r = towerR(y) * 0.94, hx = clampTo(x, tx - r * 0.9, tx + r * 0.9), zt = TZ + Math.sqrt(r * r - (hx - tx) ** 2); tube(M, [[x, y - 0.3, 0.1], [lerp(x, hx, 0.3), y - 0.8, -0.9], [hx, y - 2.0, zt]], [0.13, 0.15, 0.2], 6, stone.map((v) => v * 0.8), 9, 0); }
    rail(p.x0 + 0.15, p.x1 - 0.15, y, -1.62);
    mossPad(M, [p.x0 + 0.6, y - 0.05, 0.42], 0.5, 0.2, 2420 + y); }
  // the gallery's front, where he stands: iron planks on braces, a rail behind that runs round to the lamp
  for (let x = 134; x < 155; x += 1.5) box(M, x + 0.02, TOWER.y1 - 0.16, -1.9, x + 1.48, TOWER.y1, 0.55, iron.map((v) => v * (1.5 + 0.5 * h1(x))), 0, 0);
  box(M, 134, TOWER.y1 - 0.42, 0.3, 155, TOWER.y1 - 0.14, 0.52, iron, 0, 0); box(M, 134, TOWER.y1 - 0.42, -1.85, 155, TOWER.y1 - 0.14, -1.65, iron, 0, 0);
  for (const [xa, xb] of [[134.4, 141.6], [154.6, 146.4], [138, 142], [150.5, 146]]) tube(M, [[xa, TOWER.y1 - 0.3, -0.6], [xb, TOWER.y1 - 5, -2.8]], [0.11, 0.13], 6, iron, 0, 0);
  rail(134.2, 141.4, TOWER.y1, -1.75); rail(146.6, 154.8, TOWER.y1, -1.75);
  for (let k = 0; k < 22; k++) { const a = -0.15 - (k / 21) * (Math.PI - 0.3), x = tx + Math.cos(a) * 4.3, z = TZ + Math.sin(a) * 4.3; tube(M, [[x, L0, z], [x, L0 + 1.05, z]], [0.04, 0.035], 4, iron, 0, 0); }
  // the keeper's cottage, a dinghy pulled up on the grass, thrift and grass on the headland, a weathered fence along the cliff top
  B.cottage(M, 164, 8, -4.1);
  { const bx = 122, by = 8.15, bz = -3.6, hull = (u, v) => { const w = Math.sin(Math.min(1, u * 1.25 + 0.08) * Math.PI * 0.5) * (1 - Math.pow(u, 6) * 0.35), a = (v - 0.5) * Math.PI; return [bx + (u - 0.5) * 4.2, by + 0.75 - Math.cos(a) * 0.7 * (0.75 + 0.25 * w) + 0.12 * (u - 0.5) ** 2 * 4, bz + Math.sin(a) * 0.85 * w]; };
    for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) { const p = hull(i / 10, j / 8), q = hull((i + 1) / 10, j / 8), r = hull((i + 1) / 10, (j + 1) / 8), s2 = hull(i / 10, (j + 1) / 8); const n = [0, j < 4 ? 0.1 : 0.2, j < 4 ? -1 : 1]; quad(M, p, q, r, s2, n, j % 4 === 0 || j === 7 ? [0.72, 0.24, 0.2] : [0.70, 0.72, 0.74], 9, 0); }
    for (const u of [0.35, 0.65]) box(M, bx + (u - 0.5) * 4.2 - 0.15, by + 0.6, bz - 0.7, bx + (u - 0.5) * 4.2 + 0.15, by + 0.66, bz + 0.7, C.wood, 2, 0);
    tube(M, [[bx - 1.8, by + 0.85, bz + 0.9], [bx + 1.6, by + 0.75, bz + 0.95]], [0.04, 0.04], 4, C.wood, 2, 0); }
  for (let x = 36; x < 70; x += 2.2) { const lean = (h1(x * 3.7) - 0.5) * 0.28; if (h1(x * 1.9) < 0.12) continue; tube(M, [[x, TOPY - 0.2, -2.8], [x + lean, TOPY + 1.0 + 0.2 * h1(x), -2.8]], [0.08, 0.06], 5, C.wood, 2, 0); }
  for (const y of [0.45, 0.88]) { const pts = [], n = 34; for (let k = 0; k <= n; k++) { const x = 36 + k; pts.push([x, TOPY + y - 0.05 * Math.sin(k * Math.PI / 2.2) ** 2, -2.78]); } tube(M, pts, pts.map(() => 0.03), 3, C.wood, 2, 0); }
  for (let k = 0; k < (lo ? 20 : 45); k++) { const x = HEAD + 15 + R() * 60, z = -4.5 + R() * 5; if (Math.abs(x - tx) < 5 || Math.abs(x - 122) < 3) continue; shrooms(M, x, 8, z, 2 + Math.floor(R() * 3), 0.12 + R() * 0.1, 2400 + k, [1, 0.6, 0.7]); }
  for (let k = 0; k < 8; k++) leafClump(M, [CLIFF[0] - 4 + R() * 6, 5 + R() * 2, -4.2 + R() * 1.5], 1.2, 0.9, 1.0, 2500 + k, C.leafCool, lo ? 30 : 70);
  // the ledge at the back of the sea cave, and the arch of the grate that leads down (the bars are a gate, drawn by the engine)
  B.rockMass(M, 113, LIP.x1 + 0.4, SEA - 1.5, -1, -4.6, 1.15, 2280, lo, { roots: false, under: false, wet: SEA });
  { const ax = 115.9, az = -2.6, pts = []; for (let k = 0; k <= 12; k++) { const a = Math.PI * (1 - k / 12); pts.push([ax + Math.cos(a) * 1.4, 0.6 + Math.sin(a) * 1.2, az]); } pts.unshift([ax - 1.4, -1.1, az]); pts.push([ax + 1.4, -1.1, az]); tube(M, pts, pts.map(() => 0.22), 7, stone, 9, 0); box(M, ax - 1.3, -1, az - 0.8, ax + 1.3, 1.7, az - 0.6, [0.02, 0.06, 0.12], 6, 0.8); }
  // the sea cave: teal fungus on its walls
  for (const [x, z] of [[107, -4.3], [111, -4.5], [113.9, -4.1]]) shrooms(M, x, x > 113 ? -1 : SEA + 0.4, z, 4, 0.24, 2600 + x, C.capTeal);
};
L.critters = [[66, 21, -6], [88, 22, -9], [96, 15, -7], [120, 18, -8], [152, 30, -9], [136, 24, -12], [78, 9, -11]].map(([x, y, z], k) => ({ kind: 'gull', x, y, z, r: 9 + 3 * (k % 3), s: 0.9 + 0.15 * (k % 2), seed: k + 1 }));
// the lighthouse's beam, turning; the windows' and the lamp's glow; surf bursting on the rocks; the moon's shimmer comes with the water
L.glow = function (spr, { t, camX, g, bar }) {
  const lx = TOWER.x, ly = TOWER.y1 + 2.0, lz = TZ, a = t * 0.42;
  if (Math.abs(camX - lx) < 130) {
    for (const o of [0, Math.PI]) { const dx = Math.cos(a + o), dz = Math.sin(a + o), toward = Math.max(0, dz), k = 0.24 * (1 - sstep(0.4, 0.85, toward)) * (1 - sstep(0.5, 0.9, -dz)), len = 80, s = 1.9;   // it fades as it swings over his head toward us; the lamp flares then
      bar([lx + dx * s, ly, lz + dz * s], [lx + dx * len, ly + 1.5, lz + dz * (dz > 0 ? 9 : len)], 0.45, 7, [1, 0.90, 0.66], k);
      bar([lx + dx * s, ly, lz + dz * s], [lx + dx * len * 0.7, ly + 1, lz + dz * (dz > 0 ? 7 : len * 0.7)], 0.22, 2.4, [1, 0.95, 0.80], k * 0.9); }
    const face = Math.pow(Math.abs(Math.sin(a)), 24); spr([lx, ly, lz + 2.2], 5.5, [1, 0.80, 0.50], 0.20 + 0.16 * face, 0); spr([lx, ly, lz + 2.3], 2.2, [1, 0.92, 0.75], 0.25 + 0.5 * face, 0);
    for (let k = 0; k < 8; k++) { const y = 13.6 + k * 3; spr([lx + (k % 2 ? -0.9 : 0.9), y, lz + towerR(y) + 0.3], 1.1, [1, 0.62, 0.28], 0.30 + 0.04 * Math.sin(t * 2.1 + k * 2), 0); }
  }
  // surf: every few seconds a wave breaks at the foot of a rock and throws up spray
  const surf = [[GAP[0] + 0.5, -1.2, 1.0], [GAP[0] + 0.4, -4, 1.2], [LIP.x0 - 0.3, -3.6, 0.8], [LIP.x1 - 0.6, -2, 0.7]].concat(STACKS.map(([x, z, r, h]) => [x - r * 0.4, z + r, 0.7 + h * 0.12]));
  surf.forEach(([x, z, s], k) => { if (Math.abs(x - camX) > 34) return; const T = 4.2 + 1.7 * h1(k * 3.3), u = ((t + k * 1.37) % T) / 1.5; if (u > 1) return;
    spr([x + 0.2, SEA + 0.4 + u * 0.8 * s, z], (0.8 + 1.5 * u) * s, [0.72, 0.86, 1], 0.26 * Math.sin(Math.min(1, u * 1.15) * Math.PI) , 0);
    for (let i = 0; i < 16; i++) { const an = Math.PI * (0.22 + 0.56 * h1(i * 3.1 + k)), v = (4 + 4.5 * h1(i * 5.7 + k)) * Math.sqrt(s), tt = u * 1.35, y = SEA + Math.sin(an) * v * tt - 5.2 * tt * tt; if (y < SEA) continue; spr([x + Math.cos(an) * v * tt * 0.5, y, z + 0.4 * h1(i)], 0.06 + 0.07 * h1(i * 2.3), [0.82, 0.93, 1], 0.85 * (1 - u), 1); } });
  for (let k = 0; k < 14; k++) { const u = (t * 0.03 + k / 14) % 1, x = camX - 24 + ((k * 7.3 + t * 0.5) % 48); if (x < GAP[0] - 2 || x > LIP.x0 + 2) continue; spr([x, SEA + 0.5 + 0.4 * Math.sin(k), -5 - k * 0.6], 3.2, [0.5, 0.65, 0.95], 0.05 * Math.sin(u * Math.PI), 0); }   // mist low over the water
};
L.lights = function ({ cam }) {
  const out = [];
  if (Math.abs(cam.x - TOWER.x) < 40) out.push([TOWER.x, TOWER.y1 + 1.6, -1.5, 14, 0.9, 0.75, 0.5]);
  if (Math.abs(cam.x - 110) < 26) out.push([110, 0.6, -3, 5, 0.1, 0.55, 0.5]);
  return out;
};
(root.CLAWDVANIA_LEVELS = root.CLAWDVANIA_LEVELS || {}).lighthouse = L;
})(typeof window !== 'undefined' ? window : globalThis);
