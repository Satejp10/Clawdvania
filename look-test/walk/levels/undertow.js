// Clawdvania level: act 5, the Undertow (see .claude/context/plans/next-stretch.md): the caves under the valley, from
// Mirror Lake's far shore to the sea cave under the lighthouse. It turns the valley from branches into a ring, the way a
// lift in Dark Souls lands you back at Firelink.
//
//   - it needs both later keys: swimming, for the drowned passage, and the wisp light, for the ghost path over the dark.
//   - the last key (Hollow Knight's dash): the wisp dash, in a side hall past the dark. A veil bars the only way on,
//     and only the dash goes through one, so he learns it where he finds it; a second veil hangs over a gap.
//   - the shortcut: at the top of the long climb, the bolt of an iron grate. Drawn back, the lighthouse's sea cave and the
//     caves are joined for good, from both sides.
//
// Same shape as the other levels (read walk-home.js's and mirror-lake.js's headers), plus cave: true (no sky, no trees; the
// back wall is the level's own) and veils: [{ x0, x1, y0, y1 }].
(function (root) {
const h1 = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const ENTRY = -16, SHORE = -19, WATERLINE = -20, BED = -31, HALL = -6, FOOT = -9, TOPY = 35;
const ghost = (o) => Object.assign({ needs: 'light' }, o), rock = (x0, x1, y0, y1, o) => Object.assign({ x0, x1, y0, y1, hidden: true }, o);
// the rock overhead and the ledges: solid blocks, drawn by decorate()
const ROOF = [
  rock(0, 34, -9, 5), rock(34, 44, -27, 5), rock(44, 60, -9, 20), rock(60, 84, 6, 20),          // over the way in; the hanging wall he swims under; over the dark
  rock(84, 98, 2, 20), rock(98, 114, -1, TOPY), rock(94, 114, TOPY + 5, TOPY + 17), rock(114, 136, TOPY + 7, TOPY + 17),   // over the hall and the run; the shaft's west side, with the way out through it
  rock(94, 98, 20, TOPY + 5), rock(132, 136, FOOT, TOPY + 7),                                          // its east side
];
const LEDGES = [
  rock(80, 84, -8, HALL),                                                                              // the lip of the hall: no climbing up to it from the water
  rock(126, 132, -7, -5), rock(114, 119, -4, -2), rock(119, 132, 1, 3),                                // the shaft: a ledge each side, then a floor he goes up round
  rock(114, 127, 8, 10), rock(114, 118, 17, 19), rock(127, 132, 20, 22), rock(120, 124, 25, 27), rock(128, 132, 29, 31),
];
const L = {
  name: 'The Undertow',
  act: 5,
  subtitle: 'act 5: the Undertow',
  endTitle: 'Up into the sound of the sea.',
  width: 136, zb: -5.2, zf: 1.4, cave: true,
  killY: -44,
  startHas: { glide: { t: 0 }, swim: { t: 0 }, light: { t: 0 } },     // on its own, he starts with the keys it needs
  checks: { locked: (x, y) => x > 100.5 },                             // past the veil only with the dash
  ground: [[0, 10, ENTRY], [10, 16, -17], [16, 22, SHORE], [22, 56, BED], [56, 62, SHORE], [62, 84, BED], [84, 102, HALL], [102, 108, -10], [108, 114, HALL], [114, 136, FOOT]],
  water: [{ x0: 22, x1: 56, top: WATERLINE }, { x0: 62, x1: 84, top: WATERLINE }],
  slabs: [...ROOF, ...LEDGES],
  veils: [{ x0: 99, x1: 100, y0: HALL, y1: -1 }, { x0: 104, x1: 105, y0: -10, y1: -1 }, { x0: 124, x1: 125, y0: 3, y1: 8 }, { x0: 121, x1: 122, y0: 27, y1: 42 }],
  planks: [
    // the ghost path over the dark, and a branch of it up to the glow worms
    ghost({ x0: 64, x1: 68, y: -17 }), ghost({ x0: 70, x1: 74, y: -14 }), ghost({ x0: 76, x1: 79, y: -11 }), ghost({ x0: 70, x1: 74, y: -8 }), ghost({ x0: 75, x1: 79, y: -5 }), ghost({ x0: 63, x1: 67, y: -5 }), ghost({ x0: 62, x1: 65, y: -1 }),
    // the climb: old pit props wedged across the shaft, and a ghost path where they gave way
    { x0: 114, x1: 117, y: 1 }, { x0: 128, x1: 132, y: 6 }, ghost({ x0: 115, x1: 118, y: 13 }), ghost({ x0: 120, x1: 123, y: 16 }), { x0: 124, x1: 127, y: 25 }, { x0: 114, x1: 118, y: 24 }, { x0: 114, x1: 118, y: 31 }, { x0: 114, x1: 119, y: TOPY },
  ].map((p) => Object.assign({ hidden: !p.needs }, p)),
  pickups: [{ x: 91, y: HALL + 1.6, ability: 'dash' }],
  gates: [{ id: 'grate', kind: 'grate', closed: [], open: [], lever: [111.5, TOPY + 0.5], dir: -1, at: [108.4, TOPY] }],
  wisps: [[8, -13.4], [19, -16.4],                                     // the way in
    [30, -26], [39, -29.2], [50, -23],                                 // the drowned passage
    [72, -5.4], [63.5, 1.2], [81, -28.6],                              // over the dark, up by the glow worms, down in the corner
    [87, -3.6], [104.5, -3.1],                                           // the hall, and in the veil over the gap
    [129.5, -2.8], [130.5, 8.6], [116.5, 15.4], [129.5, 24.4], [118, 28.6], [130, 33.4]],   // up the shaft
  start: [5, ENTRY],
  bench: { x0: 120.6, x1: 123.4, z: -0.55 },
  endWhen: (g, P, TU) => !!g.opened.grate && P.x + TU.w / 2 < 109.5 && P.y > TOPY - 1,
  messages: {
    'ability:dash': '<b>Wisp dash.</b> Press X or Shift to shoot straight ahead, once in the air. The dark lets a light through.',
    'gate:grate': '<b>The bolt slides back.</b> The caves and the lighthouse are joined.',
  },
  route: [['wisp', 0], ['wisp', 1], ['wisp', 2], ['wisp', 3], ['wisp', 4], ['wisp', 7], ['wisp', 5], ['wisp', 6], ['wisp', 8], ['ability', 'dash'], ['wisp', 9], ['wisp', 10], ['wisp', 11], ['wisp', 12], ['wisp', 13], ['wisp', 14], ['wisp', 15], ['gate', 'grate'], ['door']],
  regions: [
    { id: 'drain', x1: 22, growth: 0.45, trees: 'cool', flowers: 0, chord: [-5, 2, 7, 10], deep: true },
    { id: 'sump', x1: 60, growth: 0.3, trees: 'cool', flowers: 0, chord: [-7, 0, 5, 9], deep: true },
    { id: 'dark', x1: 84, growth: 0.15, trees: 'cool', flowers: 0, chord: [-10, -3, 2, 9], deep: true },
    { id: 'hall', x1: 114, growth: 0.3, trees: 'cool', flowers: 0, chord: [-8, -1, 4, 11], deep: true },
    { id: 'shaft', x1: 136, growth: 0.45, trees: 'cool', flowers: 0, chord: [-3, 4, 9, 14], deep: true },
  ],
  lookBlend: [-20, -10],
  clearForeground: [[14, 26], [52, 66], [80, 88], [98, 136]],
};
const TEAL = [0.30, 0.95, 0.90], VIOLET = [0.62, 0.42, 1.0], PALE = [0.62, 0.85, 1.0];
// crystal clusters: [x, y, z, which way they grow, size, colour]; their light is in L.lights
const UPR = [0, 1, 0], DOWN = [0, -1, 0];
const CRYSTALS = [
  [13, -17, -3.8, UPR, 1.5, TEAL], [27, -31, -3.4, UPR, 2.2, TEAL], [38, -31, -4.2, UPR, 1.6, PALE], [48, -31, -3.0, UPR, 2.6, TEAL], [52, -9, -3.6, DOWN, 2.0, TEAL],
  [59, SHORE, -4.0, UPR, 1.4, PALE], [71, -31, -3.6, UPR, 2.8, TEAL],
  [87, HALL, -4.2, UPR, 1.8, VIOLET], [94.5, HALL, -3.8, UPR, 2.3, VIOLET], [91, 2, -4.2, DOWN, 1.8, VIOLET], [111, HALL, -4.0, UPR, 1.4, PALE],
  [117, FOOT, -4.2, UPR, 2.0, PALE], [129.8, -5, -3.6, UPR, 1.3, TEAL], [121.5, 3, -4.0, UPR, 1.6, VIOLET], [130.6, 1, -3.0, DOWN, 1.2, VIOLET], [116.4, 10, -3.8, UPR, 1.4, TEAL], [115.4, 19, -3.6, UPR, 1.3, PALE], [130.5, 22, -3.6, UPR, 1.7, TEAL], [122, 25, -2.8, DOWN, 1.4, PALE],
];
const BIG = [[4, ENTRY, -3.8, 3.2, 0], [18.6, SHORE, -4.4, 4.4, 0], [58.4, SHORE, -3.2, 2.2, 1], [128, FOOT, -4.0, 3.4, 0], [125, 3, -4.4, 2.6, 1], [120.5, 10, -4.2, 3.0, 0]];
L.decorate = function (B) {
  const { M, R, C, tube, ell, box, quad, mossPad, shrooms, lo } = B, dark = C.rock.map((v) => v * 0.95), dim = C.rock.map((v) => v * 0.72);
  // the back of the caves, and what's behind the water
  B.caveWall(M, -14, 60, -34, 6, -6.6, 3100, lo, dark); B.caveWall(M, 58, 100, -34, 21, -8.4, 3110, lo, dim); B.caveWall(M, 82, 116, -13, 4, -6.4, 3120, lo, dark); B.caveWall(M, 108, 146, -14, TOPY + 18, -6.8, 3130, lo, dark); B.caveWall(M, 92, 116, TOPY - 2, TOPY + 7, -6.2, 3140, lo, dark);
  // the rock overhead, the hanging wall, the ledges
  for (const s of ROOF) { const big = (s.x1 - s.x0) * (s.y1 - s.y0) > 120; B.rockMass(M, s.x0 - (s.x0 === 0 ? 14 : 0), s.x1 + (s.x1 === 136 ? 10 : 0), s.y0, s.y1, -6.4, 1.2, 3200 + s.x0 + s.y0, lo, { roots: s.x0 < 60 || s.x0 > 110, cell: big ? 0.62 : 0.42, col: dark, bare: false }); }
  for (const s of LEDGES) B.rockMass(M, s.x0 - (s.x0 === 114 ? 0.6 : 0), s.x1 + (s.x1 === 132 ? 0.6 : 0), s.y0, s.y1, -5.9, 1.0, 3300 + s.x0 + s.y0, lo, { roots: true });
  // where the floor steps up, a face of rock instead of a bank of earth
  L.ground.forEach(([a, , y], i) => { const p = L.ground[i - 1]; if (!p || Math.abs(y - p[2]) < 2.5) return; const hi = Math.max(y, p[2]), low = Math.min(y, p[2]), right = y > p[2]; B.rockMass(M, right ? a - 0.12 : a - 1.6, right ? a + 1.6 : a + 0.12, low - 0.5, hi - 0.06, -5.9, 1.25, 3350 + i, lo, { roots: false, under: false, bare: true, col: dark, wet: low < WATERLINE ? WATERLINE : undefined }); });
  // teeth of stone from the roof and the floor, behind his line
  for (let k = 0; k < (lo ? 40 : 90); k++) { const x = R() * 134, z = -2.4 - R() * 3.2; let top = null; for (const s of ROOF) if (x > s.x0 + 0.5 && x < s.x1 - 0.5 && (top === null || s.y0 < top) && s.y0 > -20) top = s.y0; if (top === null || (x > 98 && x < 114 && R() < 0.6)) continue;
    B.crag(M, x, z, top + 0.5, top - 0.8 - R() * R() * 4.5, 0.25 + R() * 0.5, 3400 + k, true, { col: dark, tip: 0.08 }); }
  for (let k = 0; k < (lo ? 16 : 34); k++) { const x = R() * 132, z = -3.6 - R() * 1.4, y = B.groundH(x, z); if (x > 118 && x < 126) continue; B.crag(M, x, z, y - 0.4, y + 0.6 + R() * 1.9, 0.3 + R() * 0.45, 3500 + k, true, { col: dark, tip: 0.1 }); }
  // the water, dark and still
  const zs = []; for (let z = 1.45; z > -6.4; z -= lo ? 0.8 : 0.4) zs.push(z); zs.push(-6.4);
  for (const [a, b] of [[22, 34], [44, 56], [62, 84]]) { B.waterSheet(M, a - 0.3, b + 0.3, zs, WATERLINE, 0, (x) => 0.6 * Math.exp(-Math.min(Math.abs(x - a), Math.abs(x - b)) * 2), lo ? 0.9 : 0.45); box(M, a - 0.4, BED - 0.5, -6.1, b + 0.4, WATERLINE - 0.05, -5.9, [0.015, 0.12, 0.17], 6, 0.9); }
  box(M, 34, BED - 0.5, -6.1, 44, -26, -5.9, [0.015, 0.12, 0.17], 6, 0.9);
  for (let k = 0; k < (lo ? 24 : 50); k++) { const x = R() < 0.6 ? 23 + R() * 32 : 63 + R() * 20, z = -4.8 + R() * 5.6, h = 0.8 + R() * 2.4; tube(M, [[x, BED, z], [x + 0.2, BED + h * 0.5, z], [x - 0.1, BED + h, z]], [0.07, 0.05, 0.02], 4, C.leafCool, 3, 1); }
  // crystals and great mushrooms: the caves' only light besides his own
  CRYSTALS.forEach(([x, y, z, up, s, col], k) => B.crystals(M, x, y, z, up, s, lo ? 5 : 8, 3600 + k, col, 0.5));
  for (const [x, y, z, h, v] of BIG) B.bigShroom(M, x, y, z, h, 3700 + x, v ? [0.62, 0.42, 0.95] : C.capTeal);
  for (const [x, y, z] of [[2, ENTRY, -4.3], [11, -17, -4.4], [57, SHORE, -4.6], [86, HALL, -3.0], [100.8, HALL, -4], [112, HALL, -3.4], [115.4, FOOT, -3.4], [131, FOOT, -4.2], [118, -2, -3.4], [128, 3, -3.6], [116, 10, -3.0], [131, 22, -3.0]]) shrooms(M, x, y, z, 4 + Math.floor(R() * 3), 0.2 + R() * 0.14, 3800 + x, C.capTeal);
  // the way in from the lake: roots of the valley's trees hanging through
  for (let k = 0; k < (lo ? 14 : 30); k++) { const x = R() * 20, z = -4.5 + R() * 4, len = 1 + R() * 3.4, pts = [], rads = []; for (let u = 0; u <= 6; u++) { const t = u / 6; pts.push([x + Math.sin(t * 3 + k) * 0.22, -8.9 - t * len, z]); rads.push(0.05 * (1 - t * 0.6)); } tube(M, pts, rads, 4, C.barkDark, 10, 0); }
  // the climb: pit props wedged across the shaft (a miner's or the keeper's), bound with rope
  for (const p of L.planks) if (!p.needs) { const pts = [], rads = []; for (let u = 0; u <= 6; u++) { const t = u / 6; pts.push([p.x0 - 0.25 + t * (p.x1 - p.x0 + 0.5), p.y - 0.33 + Math.sin(t * Math.PI) * 0.04, -0.4]); rads.push(0.33); } tube(M, pts, rads, 9, C.wood, 2, 0);
    tube(M, [[p.x0, p.y - 0.36, -1.2], [p.x1, p.y - 0.3, -1.2]], [0.26, 0.28], 8, C.woodDark, 2, 0); for (const u of [0.28, 0.72]) { const x = p.x0 + (p.x1 - p.x0) * u; tube(M, [[x, p.y - 0.02, 0.0], [x + 0.05, p.y - 0.35, 0.02], [x, p.y - 0.7, -0.4], [x, p.y - 0.35, -1.5], [x, p.y + 0.0, -0.9], [x, p.y - 0.02, 0.0]], [0.05, 0.05, 0.05, 0.05, 0.05, 0.05], 4, [0.62, 0.52, 0.36], 2, 0); }
    mossPad(M, [p.x0 + 0.8, p.y - 0.05, -0.4], 0.45, 0.2, 3900 + p.x0 + p.y); }
  // the top: the keeper's cellar, an iron rail, a hanging lamp and the arch of the grate (the grate itself is a gate)
  const iron = [0.17, 0.18, 0.21], stone = [0.55, 0.53, 0.52], ax = 108.4, az = -2.4;
  { const pts = []; for (let k = 0; k <= 12; k++) { const a = Math.PI * (1 - k / 12); pts.push([ax + Math.cos(a) * 1.5, TOPY + 1.7 + Math.sin(a) * 1.3, az]); } pts.unshift([ax - 1.5, TOPY - 0.1, az]); pts.push([ax + 1.5, TOPY - 0.1, az]); tube(M, pts, pts.map(() => 0.24), 7, stone, 9, 0); box(M, ax - 1.4, TOPY, az - 0.8, ax + 1.4, TOPY + 2.9, az - 0.6, [0.02, 0.06, 0.12], 6, 0.8); }
  for (let x = 114.4; x < 119; x += 1.1) tube(M, [[x, TOPY, -1.7], [x, TOPY + 1.05, -1.7]], [0.045, 0.04], 5, iron, 0, 0); for (const d of [0.55, 1.0]) tube(M, [[114, TOPY + d, -1.7], [119, TOPY + d, -1.7]], [0.03, 0.03], 4, iron, 0, 0);
  for (const [x, y] of LAMPS) { tube(M, [[x, y + 1.6, -1.6], [x, y + 0.35, -1.6]], [0.02, 0.02], 3, iron, 0, 0); box(M, x - 0.17, y - 0.2, -1.77, x + 0.17, y + 0.25, -1.43, [1, 0.72, 0.36], 6, 1.0); box(M, x - 0.24, y + 0.25, -1.84, x + 0.24, y + 0.35, -1.36, iron, 0, 0); }
};
const LAMPS = [[112.2, TOPY + 3.0], [118.4, TOPY + 3.4]];
L.critters = [[26, -26], [32, -29], [47, -27], [53, -24], [70, -27], [77, -25]].flatMap(([x, y], k) => [0, 1, 2].map((j) => ({ kind: 'fish', x: x + j * 0.7, y: y + (j % 2) * 0.5, z: -1.8 - j * 0.8, r: 2 + 0.5 * j, s: 0.7 + 0.3 * ((k + j) % 3), seed: k * 0.9 + j * 0.14, col: k % 2 ? [0.55, 0.9, 1] : [0.85, 0.75, 1] })))
  .concat([[8, -13], [58, -15], [90, -2.5], [122, -5], [118, 12], [129, 26]].map(([x, y], k) => ({ kind: 'moth', x, y, z: -1.6, r: 2.5, s: 1, seed: k + 3 })));
L.glow = function (spr, { t, camX, g, bar }) {
  const camY = g.cam.y, near = (x, y, d) => Math.abs(x - camX) < d && Math.abs(y - camY) < d * 0.8;
  // the glow worms over the dark: a ceiling of small lights on threads, thinning toward the way in
  for (let k = 0; k < 620; k++) { const x = 60 + h1(k * 1.7) * 24.5; if (Math.abs(x - camX) > 17) continue; const thread = h1(k * 4.3) < 0.3, tw = 0.6 + 0.4 * Math.sin(t * (0.5 + h1(k)) + k * 2.1);
    if (thread) { const y1 = 5.8, len = 1 + 9 * h1(k * 5.9) ** 2, y = y1 - len, z = -6 + h1(k * 2.9) * 4.5, sw = Math.sin(t * 0.6 + k) * 0.06 * len ** 0.5; if (y - camY > 9) continue; bar([x + sw, y, z], [x, y1, z], 0.02, 0.012, [0.35, 0.85, 0.95], 0.5); for (let j = 0; j < len * 1.6; j++) spr([x + sw * (1 - j / (len * 1.6)), y + j / 1.6, z], 0.032, [0.5, 1, 1], 0.7 * tw, 1); spr([x + sw, y, z], 0.08, [0.6, 1, 1], tw, 1); spr([x + sw, y, z], 0.35, [0.3, 0.8, 0.9], 0.18 * tw, 0); }
    else { const y = 5.5 - 19 * h1(k * 6.1) ** 1.8; if (Math.abs(y - camY) > 10) continue; spr([x, y, -7.2 + h1(k * 2.9)], 0.05 + 0.06 * h1(k * 3.3), [0.45, 0.95, 1], 0.85 * tw, 1); } }
  // crystals and caps breathe
  CRYSTALS.forEach(([x, y, z, up, s, col], k) => { if (near(x, y, 24)) spr([x, y + up[1] * s * 0.5, z + 0.5], s * 1.5, col, 0.16 + 0.04 * Math.sin(t * 0.9 + k * 2), 0); });
  BIG.forEach(([x, y, z, h, v], i) => { if (!near(x, y, 26)) return; const c = v ? VIOLET : TEAL; spr([x, y + h * 0.8, z + 0.3], h * 0.55, c, 0.11, 0); for (let j = 0; j < 6; j++) { const u = (t * (0.05 + 0.03 * ((j * 0.37) % 1)) + j * 0.618 + i * 0.3) % 1, a = j * 2.4 + i; spr([x + Math.cos(a) * h * 0.36 + Math.sin(t * 0.5 + j) * 0.25, y + h * 0.8 * (1 - u) + 0.1, z + 0.5], 0.045, c, 0.8 * Math.sin(u * Math.PI), 1); } });
  // drips from the roof into the water
  for (let k = 0; k < 9; k++) { const x = [25, 29, 32, 47, 51, 66, 71, 76, 81][k]; if (Math.abs(x - camX) > 20) continue; const top = x > 60 ? 5 : -9.5, H = top - WATERLINE, T = Math.sqrt(2 * H / 26), u = ((t * 0.55 + h1(k) * 9) % 2.6); if (u < T) spr([x, top - 13 * u * u, -1.2], 0.05, [0.7, 0.95, 1], 1.1, 1); else if (u < T + 0.6) { const a = (u - T) / 0.6; spr([x, WATERLINE + 0.05, -1.2], 0.2 + a * 1.1, [0.6, 0.9, 1], 0.35 * (1 - a), 0); } }
  // the shaft: water falling down its back wall all the way, mist at its foot, and the night coming in at the top
  if (camX > 100) { const wx = 123.2;
    for (let k = 0; k < 90; k++) { const v = 9 + 5 * h1(k * 1.3), H = 54, u = (t * v / H + h1(k * 2.7)) % 1, y = TOPY + 9 - u * H, x = wx + (h1(k * 3.9) - 0.5) * 1.6; if (Math.abs(y - camY) > 13) continue; bar([x, y, -5.3], [x + 0.02, y - 1.7, -5.3], 0.05, 0.05, [0.55, 0.85, 1], 0.55 * (0.5 + 0.5 * h1(k * 5.1))); }
    for (let y = -9; y < TOPY + 8; y += 3) if (Math.abs(y - camY) < 14) spr([wx, y, -5.4], 2.1, [0.35, 0.65, 0.95], 0.10, 0);
    for (let k = 0; k < 9; k++) spr([wx - 2 + k * 0.5 + Math.sin(t * 0.4 + k) * 0.5, FOOT + 0.5 + 0.35 * Math.sin(t * 0.7 + k * 2), -4.6], 1.3, [0.55, 0.8, 1], 0.09, 0);
    bar([117, TOPY + 8, -4], [125, 4, -4.5], 1.2, 4.5, [0.45, 0.65, 1], 0.16); bar([120, TOPY + 8, -3], [128, 12, -3.5], 0.7, 2.6, [0.5, 0.7, 1], 0.14); }
  for (const [x, y] of LAMPS) if (near(x, y, 24)) { spr([x, y, -1.4], 2.4, [1, 0.66, 0.32], 0.42 + 0.05 * Math.sin(t * 3.1 + x), 0); spr([x, y, -1.38], 0.6, [1, 0.85, 0.6], 0.6, 0); }
};
L.lights = function ({ cam }) {
  const out = [], add = (x, y, z, r, c) => { if (Math.hypot(cam.x - x, cam.y - y) < 24) out.push([x, y, z, r, c[0], c[1], c[2]]); };
  for (const [x, y, z, up, s, col] of CRYSTALS) if (s > 1.35) add(x, y + up[1] * s * 0.7, z + 1.4, 4 + 1.9 * s, col.map((v) => v * 0.62));
  for (const [x, y, z, h, v] of BIG) if (h > 3) add(x, y + h * 0.72, z + 0.8, 5.5, (v ? VIOLET : TEAL).map((c) => c * 0.5));
  for (const x of [66, 73, 80]) add(x, 3.6, -3, 10, [0.12, 0.42, 0.5]);
  for (const [x, y] of LAMPS) add(x, y, -1.2, 7, [1.2, 0.75, 0.36]);
  for (const y of [6, 18, 30]) add(122, y, -4, 9, [0.12, 0.24, 0.42]);
  return out;
};
(root.CLAWDVANIA_LEVELS = root.CLAWDVANIA_LEVELS || {}).undertow = L;
})(typeof window !== 'undefined' ? window : globalThis);
