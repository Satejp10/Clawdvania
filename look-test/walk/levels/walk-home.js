// Clawdvania level: the walk home (act 1, the first slice of the world in .claude/context/plans/world.md).
//
// A level is data plus a few hooks; the engine (walk/engine.js) does the rest. To add a level, copy this
// file's shape, give it a new key in CLAWDVANIA_LEVELS and load it in the page (?level=key picks it).
//
//   width, zb, zf       how many columns, and the walkway's depth (back and front z)
//   ground              runs of columns [x0, x1, top] (top = the height Clawd stands on)
//   slabs               solid floating rocks { x0, x1, y0, y1 }
//   planks              one-way log bridges { x0, x1, y } (Down drops through)
//   wisps               [x, y] for each wisp
//   start               where Clawd wakes up
//   bench, house, door  the rest point, the cottage, and the x that ends the walk
//   lanterns            x of each stone lantern that lights as he passes
//   regions             { id, x1, growth, trees, tallGrass, flowers, canopy, chord, deep } from left to right
//   lookBlend           [x0, x1]: where the first look (painted dusk) turns into the second (blue hour)
//   treesBack, shafts   the big trees on the back of the walkway, the light shafts
//   clearForeground     x ranges kept free of the dark foreground trunks
//   vistaK(x)           0..1, where the back falls away into a view (the overlook)
//   decorate(B)         one-off pieces built with the engine's builders (B)
//   lights(ctx), glow(spr, ctx)   extra point lights and glow sprites
(function (root) {
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function h1(n) { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); }
const G0 = 64;                    // where the grove starts
const RAV = [152, 172], RAV_Y = -6;  // the ravine's columns and its floor
const valleyK = (x) => sstep(240, 254, x) * (1 - sstep(270, 286, x));
const grove = (list) => list.map(([x, ...r]) => [x + G0, ...r]);

const ghost = (o) => Object.assign({ needs: 'light' }, o);
const CAVE = { x0: 172, x1: 186, y0: -1, y1: 7 };     // a cave off the ravine's floor, behind a veil: this is its roof, the path runs over it
const L = {
  name: 'The walk home',
  act: 1,
  next: { key: 'old-oak', label: 'Go on to act 2: the Old Oak' },
  width: 300, zb: -5.2, zf: 1.4,
  ground: [[0, 12, 4], [12, 20, 5], [20, 28, 4], [28, 34, 5], [34, 41, 6], [41, 47, 5], [47, 73, 4],
    [73, 77, 6], [77, 82, 4], [82, 84, 5], [84, 87, 8, 'r'], [87, 97, 4], [97, 107, 1], [107, 109, 4], [109, 117, 5], [117, 123, 6], [123, 152, 7],
    [152, CAVE.x1, RAV_Y], [CAVE.x1, 196, 7], [196, 206, 8], [206, 218, 9], [218, 230, 10], [230, 242, 11], [242, 276, 12], [276, 280, 11], [280, 300, 10]],
  slabs: [
    { x0: 78, x1: 82, y0: 7, y1: 8 }, { x0: 111, x1: 115, y0: 8, y1: 9 },
    // the ravine's way back up: mossy rocks in a zigzag, three tiles apart
    { x0: 166, x1: 170, y0: -4, y1: -3 }, { x0: 160, x1: 164, y0: -1, y1: 0 }, { x0: 166, x1: 170, y0: 2, y1: 3 }, { x0: 160, x1: 164, y0: 5, y1: 6 },
    // an optional high rock on the path, for a wisp
    { x0: 222, x1: 225, y0: 13, y1: 14 },
    // for when he comes back with the later keys: the roof of the ravine's cave, and a rock high over the valley, up the wind
    Object.assign({ hidden: true, grass: true, land: true }, CAVE), { x0: 270, x1: 274, y0: 24, y1: 25 },
  ],
  veils: [{ x0: 173, x1: 174, y0: RAV_Y, y1: CAVE.y0 }],
  winds: [{ x0: 265.5, x1: 268.5, y0: 12, y1: 27, v: 6 }],
  planks: [{ x0: 89, x1: 94, y: 7 }, { x0: 99, x1: 101, y: 4 }, { x0: 102, x1: 104, y: 4 }, { x0: 105, x1: 107, y: 4 },
    { x0: 152, x1: 159, y: 7 }, { x0: 161, x1: 172, y: 7 },       // the ravine bridge, broken at 159-160
    // a ghost path up over the meadow, into the last of the sun
    ghost({ x0: 50, x1: 54, y: 7 }), ghost({ x0: 56, x1: 60, y: 10 }), ghost({ x0: 50, x1: 54, y: 13 }), ghost({ x0: 43, x1: 47, y: 16 }), ghost({ x0: 35, x1: 40, y: 18 })],
  wisps: [[16.5, 7.6], [31, 7.8], [44.5, 8.6],                     // meadow
    [79.9, 9.1], [85.5, 9.6], [91.5, 8.3], [100, 5.4], [103, 5.4], [112.9, 10.1], [135, 8.6],   // grove
    [159.9, 4.2], [155, -4.6], [162, 1.6], [168, 4.6],              // ravine: the lure under the break, then three inside
    [201, 10.2], [223.5, 15.4],                                     // path: one on the way, one on the high rock
    // for the later keys, in the valley only (new ones go at the end: the save counts them by their place in this list)
    [177.6, -4.6], [181, -4.6], [184.4, -4.6], [58, 11.6], [45, 17.6], [37, 19.6], [272, 26.6]],
  own: 16,                                                          // how many there are when the act is played on its own
  start: [6.2, 4],
  bench: { x0: 260.6, x1: 263.4, z: -0.55 },
  house: { x: 290, z: -3.95, y: 10 },
  door: 288.6,
  lanterns: [188, 198, 208, 216, 226, 236, 246, 266, 282],
  regions: [
    { id: 'meadow', x1: 64, growth: 0.55, trees: 'lone', tallGrass: true, flowers: 0.9, chord: [0, 4, 7, 14] },
    { id: 'grove', x1: 148, growth: 1, trees: 'grove', flowers: 0, canopy: 0.9, chord: [-3, 4, 9, 12] },
    { id: 'ravine', x1: 182, growth: 0.8, trees: 'grove', flowers: 0, canopy: 0.6, chord: [-5, 2, 7, 10], deep: true },
    { id: 'path', x1: 252, growth: 0.6, trees: 'cool', flowers: 0.05, canopy: 0.5, chord: [-7, 0, 4, 9] },
    { id: 'overlook', x1: 272, growth: 0.35, trees: 'cool', flowers: 0.08, chord: [-8, -1, 4, 7] },
    { id: 'cottage', x1: 300, growth: 0.7, trees: 'cool', flowers: 0.35, canopy: 0.3, chord: [0, 4, 7, 11] },
  ],
  lookBlend: [185, 235],
  shafts: [[20, -4], [43, -3.5], [58, -4.5],
    ...grove([[1, -3.5], [4, -2.5], [9, -4.5], [13, -3.5], [19, -3], [22.5, -4.5], [26.5, -3], [31, -2.5], [37, -5], [41, -3.5], [45, -4], [49, -3], [53, -4.5], [57.5, -3.5], [62, -4], [68, -4.5], [72, -3], [76, -3.5]]),
    [150, -4], [178, -3.5], [193, -4], [211, -3.5], [233, -4.5], [280, -4]],
  treesBack: [[9, -4.4, 1.15], [37, -4.6, 1.3], [55, -4.3, 0.95],
    ...grove([[2.2, -4.4, 1.0], [10.5, -4.6, 0.85], [17.5, -4.3, 1.15], [29, -4.5, 1.05], [45.5, -4.4, 0.95], [53.5, -4.6, 1.2], [63, -4.4, 0.9], [79.5, -4.5, 1.0]]),
    [149.5, -4.4, 1.0], [177, -4.5, 1.1], [191, -4.4, 0.9], [204, -4.6, 1.0], [219.5, -4.3, 0.85], [240, -4.5, 1.05], [278, -4.4, 0.95], [297, -4.6, 1.1]],
  clearForeground: [[166, 190], [250, 274], [283, 297]],
  ravine: RAV,
  vistaK: valleyK,
};
// the valley floor below the overlook: a broad dip, lowest along the river
const valleyFloor = (x, z) => 4.5 + 0.6 * (function () { let a = 0, m = .5, n = 0, xx = x * 0.2 + z * 0.3; for (let i = 0; i < 4; i++) { const s = 31 + i * 7.1, k = Math.floor(xx), f = xx - k, u = f * f * (3 - 2 * f); a += m * ((h1(k + s * 101.7) * (1 - u) + h1(k + 1 + s * 101.7) * u) * 2 - 1); n += m; xx *= 2.07; m *= .5; } return a / n; })() + 0.08 * Math.abs(z + 30) + sstep(-36, -46, z) * 3;

const CAVE_CRYSTALS = [[178.8, -4.2, 2.2, 0], [183.2, -4.4, 1.7, 1], [175.4, -4.4, 1.2, 1]];
// where each wisp settles when he brings it home: in the grass round the cottage, along its fence, on strings from its roof, and
// in the crown of the tree beside it (a hundred places, in that order)
L.garden = (() => { const P = [], H = L.house;
  for (let k = 0; k < 36; k++) { const x = 281 + 18 * h1(k * 2.7), z = h1(k * 5.1) < 0.75 ? -4.7 + 2.9 * h1(k * 3.9) : 0.85 + 0.35 * h1(k * 3.9); P.push([Math.abs(x - H.x) < 1.9 && z < 0 ? x + 4 : x, H.y + 0.35 + 0.35 * h1(k * 7.7), z]); }
  for (let k = 0; k < 20; k++) { const u = (Math.floor(k / 2) + 0.5) / 10; P.push([H.x + (k % 2 ? 1 : -1) * (2.4 + 2.7 * u), H.y + 0.98, H.z + 1.6]); }
  for (let k = 0; k < 28; k++) { const side = k % 2 ? 1 : -1, u = (Math.floor(k / 2) + 0.5) / 14; P.push([H.x + side * (1.7 + 7 * u), H.y + 3.3 - 0.9 * Math.sin(u * Math.PI) + 0.9 * u, H.z + 0.9 + 0.8 * u]); }
  for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 0.8 + 1.9 * Math.sqrt((k + 0.5) / 16); P.push([278.4 + Math.cos(a) * r, 20.2 + Math.sin(a) * r * 0.8, -2.6 + 0.5 * h1(k)]); }
  return P; })();
L.decorate = function (B) {
  const { M, R, lo, C, W, ZB, ZF, bh, groundH, box, tube, ell, quad, shrooms, heightGrid, lerp } = B;
    // the cave behind the veil: its roof under the path, its back and its end, crystals that light it
    B.rockMass(M, CAVE.x0, CAVE.x1 + 0.4, CAVE.y0, CAVE.y1, -5.7, 1.2, 1810, lo, { roots: true });
    B.caveWall(M, CAVE.x0 + 0.3, CAVE.x1 + 1, RAV_Y - 1, CAVE.y0 + 1, -5.9, 1820, lo, C.rock.map((v) => v * 0.8)); B.rockMass(M, CAVE.x1 - 0.12, CAVE.x1 + 1.5, RAV_Y - 0.5, CAVE.y0 + 0.4, -5.8, 1.2, 1830, lo, { roots: false, under: false, bare: true });
    for (const [x, z, s, v] of CAVE_CRYSTALS) B.crystals(M, x, RAV_Y, z, [0, 1, 0], s, lo ? 5 : 8, 1840 + x, v ? [0.62, 0.42, 1.0] : [0.30, 0.95, 0.90], 0.5);
    for (const [x, z] of [[176, -3.6], [180.6, -4.2], [185, -2.8]]) shrooms(M, x, RAV_Y, z, 5, 0.24, 1850 + x, C.capTeal);
    // the ravine bridge: rope rails, posts down into the gorge at each end, and a broken log hanging at the break
    for (const [x0, x1] of [[152, 159], [161, 172]]) {
      for (const xp of [x0, x1]) for (const zp of [-1.1, 0.75]) tube(M, [[xp, 6.2, zp], [xp, 8.3, zp]], [0.09, 0.07], 6, C.barkDark, 10, 0);
      for (const zp of [-1.1, 0.75]) { const pts = [], rads = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push([lerp(x0, x1, t), 8.15 - Math.sin(t * Math.PI) * 0.5, zp]); rads.push(0.03); } tube(M, pts, rads, 4, C.wood, 2, 0); }
    }
    tube(M, [[158.9, 6.75, -0.45], [159.5, 5.2, -0.3], [159.7, 3.9, -0.2]], [0.27, 0.25, 0.2], 7, C.bark, 10, 0);
    for (const x of [152.2, 171.7]) tube(M, [[x, RAV_Y, -0.2], [x + 0.1, 6.4, -0.2]], [0.32, 0.24], 8, C.barkDark, 10, 0);
    // the valley below the overlook: a river winding off toward the far ridges (material 14, water)
    { const vxs = []; for (let x = 232; x <= 304; x += 0.8) vxs.push(x); const vzs = []; for (let z = -44; z <= -16.9; z += 1.1) vzs.push(z);
      heightGrid(M, vxs, vzs, (x, z) => Math.min(bh(x, Math.max(z, -17)) + (z < -17 ? (1 - valleyK(x)) * 0 : 0), valleyFloor(x, z) + (1 - valleyK(x)) * 30), C.grass.map((c) => c * 0.7), 1);
      const pts = []; for (let k = 0; k <= 48; k++) { const t = k / 48; pts.push([246 + t * 44 + Math.sin(t * 7) * 3, -19 - t * 22 + Math.sin(t * 5) * 2.5]); }
      for (let k = 0; k < pts.length - 1; k++) { const [x0, z0] = pts[k], [x1, z1] = pts[k + 1], w0 = 0.5 + k * 0.035, w1 = 0.5 + (k + 1) * 0.035;
        const y0 = valleyFloor(x0, z0) + 0.08, y1 = valleyFloor(x1, z1) + 0.08;
        quad(M, [x0 - w0, y0, z0], [x0 + w0, y0, z0], [x1 + w1, y1, z1], [x1 - w1, y1, z1], [0, 1, 0], [0.5, 0.6, 0.8], 14, 0); } }
    for (let i = 0; i < 26; i++) { const x = RAV[0] + 0.5 + R() * (RAV[1] - RAV[0] - 1), z = R() < 0.5 ? lerp(ZB + 0.5, -1.5, R()) : lerp(0.6, ZF - 0.3, R());
      shrooms(M, x, groundH(x, z), z, 3 + Math.floor(R() * 6), 0.2 + R() * 0.25, 1700 + i, i % 3 ? C.capTeal : C.cap); }
    // the ravine's walls: roots hanging from the lips, glowing shelf fungi, moss; a stream across the floor
    for (const [wx, side] of [[RAV[0], 1], [RAV[1], -1]]) {
      for (let k = 0; k < 22; k++) { const z = lerp(ZB + 0.3, ZF - 0.2, R()), len = 2 + R() * 7, pts = [], rads = [];
        for (let u = 0; u <= 8; u++) { const t = u / 8; pts.push([wx + side * (0.06 + 0.25 * Math.sin(t * Math.PI) * R()), 7 - 0.1 - t * len, z + Math.sin(t * 4 + k) * 0.25]); rads.push(0.05 * (1 - t * 0.7)); }
        tube(M, pts, rads, 4, k % 3 ? C.barkDark : C.leafDeep, k % 3 ? 10 : 3, k % 3 ? 0 : 1); }
      for (let k = 0; k < 30; k++) { const y = side < 0 ? CAVE.y0 + 0.6 + R() * 6 : RAV_Y + 0.6 + R() * 11.5, z = lerp(ZB + 0.4, ZF - 0.4, R()), r = 0.2 + R() * 0.3;
        ell(M, [wx + side * r * 0.6, y, z], r, r * 0.22, r * 0.8, 7300 + k + wx, (k % 4 ? C.capTeal : C.cap).map((v) => v * (0.8 + 0.3 * R())), 11, 3, 7, 0.1, 0.6); }
      for (let k = 0; k < 14; k++) { const y = side < 0 ? CAVE.y0 + 1 + R() * 6 : RAV_Y + 1 + R() * 11, z = lerp(ZB + 0.4, ZF - 0.4, R());
        ell(M, [wx + side * 0.08, y, z], 0.18, 0.5 + R() * 0.7, 0.45 + R() * 0.5, 7400 + k + wx, C.mossDeep, 13, 4, 7, 0.35); }
    }
    { const pts = []; for (let k = 0; k <= 24; k++) { const t = k / 24; pts.push([162.5 + Math.sin(t * 6) * 1.2 + (t - 0.5) * 2, lerp(ZB - 0.2, ZF + 0.1, t)]); }
      for (let k = 0; k < pts.length - 1; k++) { const [x0, z0] = pts[k], [x1, z1] = pts[k + 1], w = 0.45;
        quad(M, [x0 - w, groundH(x0 - w, z0) + 0.04, z0], [x0 + w, groundH(x0 + w, z0) + 0.04, z0], [x1 + w, groundH(x1 + w, z1) + 0.04, z1], [x1 - w, groundH(x1 - w, z1) + 0.04, z1], [0, 1, 0], [0.5, 0.6, 0.8], 14, 0); } }
    // the back gate beside the cottage, where the back path goes down to the Hollow (an exit when it's played as part of the world)
    if (!L.house.own) { const gx = 296, gz = -2.2, gy = 10;      // (the cottage's own garden brings a gate with it)
      for (const dx of [-1.05, 1.05]) tube(M, [[gx + dx, gy - 0.3, gz], [gx + dx, gy + 2.5, gz]], [0.13, 0.11], 6, C.wood, 2, 0);
      { const pts = [], rads = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([gx - 1.05 + 2.1 * t, gy + 2.45 + Math.sin(t * Math.PI) * 0.55, gz]); rads.push(0.09); } tube(M, pts, rads, 5, C.wood, 2, 0); }
      for (const y of [0.45, 1.25]) box(M, gx - 0.95, gy + y, gz - 0.06, gx + 0.95, gy + y + 0.12, gz + 0.06, C.wood, 2, 0);
      for (let k = 0; k < 7; k++) box(M, gx - 0.85 + k * 0.28, gy, gz - 0.04, gx - 0.75 + k * 0.28, gy + 1.55, gz + 0.04, C.wood.map((v) => v * 0.85), 2, 0);
      for (let k = 0; k < 6; k++) ell(M, [gx - 1.3 + k * 0.52, gy + 2.6 + Math.sin(k) * 0.3, gz - 0.25], 0.45, 0.3, 0.35, 7900 + k, C.leafDeep || C.mossDeep, 3, 5, 8, 0.3); }
    // vines hanging under the bridge
    for (let x = RAV[0] + 0.5; x < RAV[1]; x += 0.7) { if (x > 158.8 && x < 161) continue; const len = 0.6 + R() * 2.4, z = -0.45 + (R() - 0.5) * 0.9, pts = [], rads = [];
      for (let u = 0; u <= 5; u++) { const t = u / 5; pts.push([x + Math.sin(t * 3 + x) * 0.1, 6.55 - t * len, z]); rads.push(0.03); } tube(M, pts, rads, 3, C.leafDeep, 3, 1); }
};

// the ravine's fungi light it from below; more the deeper the camera dives
L.lights = function ({ cam, dive }) {
  if (cam.x < RAV[0] - 20 || cam.x > RAV[1] + 20) return [];
  return [[154.5, -4.6, -1.8], [161, -5.2, 0.6], [167.5, -4.4, -2.6], [157, 0.5, -1.0], [170.5, 2, -1.5]].map(([x, y, z]) => [x, y, z, 5.5, 0.22 * (0.4 + dive), 0.75 * (0.4 + dive), 0.7 * (0.4 + dive)])
    .concat(cam.y < 4 ? CAVE_CRYSTALS.map(([x, z, h, v]) => [x, RAV_Y + h * 0.7, z + 1.4, 4 + 1.8 * h, ...(v ? [0.4, 0.26, 0.66] : [0.2, 0.6, 0.56])]) : []);
};
// far below the overlook: a village's lights in the valley, at blue hour
L.glow = function (spr, { t, lk, camX, g }) {
  if (g.cam.y < 4 && camX > 150 && camX < 200) for (const [x, z, h, v] of CAVE_CRYSTALS) spr([x, RAV_Y + h * 0.5, z + 0.5], h * 1.6, v ? [0.62, 0.42, 1.0] : [0.30, 0.95, 0.90], 0.20 + 0.04 * Math.sin(t * 0.9 + x), 0);
  if (lk <= 0.3 || camX < 236) return;
  for (let i = 0; i < 34; i++) { const vx = 258 + h1(i * 3.7) * 26, vz = -27 - h1(i * 5.1) * 9, vy = valleyFloor(vx, vz) + 0.25 + h1(i * 2.2) * 0.5;
    const fl = 0.75 + 0.25 * Math.sin(t * (0.7 + h1(i)) + i);
    spr([vx, vy, vz], 0.9 + 0.6 * h1(i * 7), [1, 0.72, 0.38], 0.45 * fl * (lk - 0.3), 0); spr([vx, vy, vz], 0.2, [1, 0.88, 0.6], 0.9 * fl * (lk - 0.3), 1); }
};

if (root.CLAWDVANIA_HOME) root.CLAWDVANIA_HOME(L);            // the cottage, its garden and the valley behind it (levels/cottage.js)
(root.CLAWDVANIA_LEVELS = root.CLAWDVANIA_LEVELS || {})['walk-home'] = L;
})(typeof window !== 'undefined' ? window : globalThis);
