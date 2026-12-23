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
  slabs: [Object.assign({ hidden: true }, LIP)],
  planks: [
    // the lighthouse's stairs, up its seaward side to the gallery (drawn with the tower)
    ...stairs.map((p) => Object.assign({ hidden: true }, p)), { x0: 134, x1: 155, y: 38, hidden: true },
    // the ghost bridge home, low over the sea, stepping up to the cliff top; and the ghost ladder down into the sea cave
    ghost({ x0: 98, x1: 104, y: 9 }), ghost({ x0: 91, x1: 96, y: 11 }), ghost({ x0: 84, x1: 89, y: 13 }), ghost({ x0: 77, x1: 82, y: 15 }),
    ghost({ x0: 99, x1: 103, y: 6 }), ghost({ x0: 99, x1: 103, y: 3 }), ghost({ x0: 99, x1: 103, y: 0 }),
    ghost({ x0: 105, x1: 113, y: -1 }),
  ],
  pickups: [{ x: TOWER.x, y: 39.2, ability: 'light' }],
  wisps: [[10, 6.4], [19, 6.6],                                    // the path
    [24, 9.6], [32, 15.4], [50, 19], [64, 18.6],                   // up the cliff and along its top
    [80, 19.2],                                                     // over the sea, on the glide across
    [124, 10.4], [140, 17.5], [146, 26.5], [140, 32.5],            // the headland and the stairs
    [92, 13.6], [108, 0.8], [112, 0.8]],                           // the ghost bridge, and the sea cave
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
  clearForeground: [[GAP[0] - 6, 180]],
  vistaK: (x) => sstep(18, 36, x),                                // the sea opens up behind, from the cliffs on
};
L.decorate = function (B) {
  const { M, R, C, tube, ell, box, quad, leafClump, mossPad, shrooms, lo, lerp } = B;
  // the sea: a wide plane out to the horizon behind, and its surface in the gap (the walkway's front is left open)
  quad(M, [-80, SEA, -5.4], [260, SEA, -5.4], [260, SEA, -140], [-80, SEA, -140], [0, 1, 0], [0.3, 0.44, 0.62], 14, 0);
  quad(M, [GAP[0], SEA, 1.6], [LIP.x1, SEA, 1.6], [LIP.x1, SEA, -5.4], [GAP[0], SEA, -5.4], [0, 1, 0], [0.32, 0.46, 0.64], 14, 0);
  // the cliff's sea face and the headland's overhang, with the engine's rock kit; rocks standing out of the sea
  B.rockMass(M, GAP[0] - 1.2, GAP[0] + 0.2, SEA - 2, TOPY, -5.7, 1.2, 2100, lo, { roots: false });
  B.rockMass(M, LIP.x0, LIP.x1, LIP.y0, LIP.y1, -5.7, 1.2, 2200, lo, { roots: true });
  box(M, LIP.x0 + 1, SEA, -5.7, LIP.x1, LIP.y0, -5.1, C.rock.map((v) => v * 0.35), 0, 0);      // the cave's back wall
  for (const [x, z, r] of [[80, -9, 1.6], [93, -14, 2.4], [60, -20, 3], [130, -16, 2.2], [150, -28, 3.5], [100, -35, 4]]) ell(M, [x, SEA + r * 0.2, z], r, r * 1.1, r * 0.9, 2300 + x, C.rock.map((v) => v * 0.6), 0, 6, 9, 0.35);
  // foam where the sea meets rock
  for (const x of [GAP[0] + 0.2, LIP.x0 - 0.1]) for (let z = -5.2; z < 1.4; z += 0.45) ell(M, [x, SEA + 0.03, z + R() * 0.3], 0.5 + R() * 0.4, 0.05, 0.35, 2350 + z * 10 + x, [0.8, 0.9, 0.95], 13, 3, 6, 0.2, 0.8);
  // the lighthouse: a tapering white tower with red bands, a gallery with a rail, the lamp room's glass, a red cap
  const tx = TOWER.x, tz = -5.4, h = TOWER.y1 - TOWER.y0;
  for (let k = 0; k < 6; k++) { const ya = TOWER.y0 + k * h / 6, yb = ya + h / 6;
    tube(M, [[tx, ya - 0.05, tz], [tx, yb, tz]], [lerp(3.6, 2.6, k / 6), lerp(3.6, 2.6, (k + 1) / 6)], 16, k % 2 ? [0.72, 0.22, 0.2] : [0.92, 0.9, 0.86], 9, 0); }
  tube(M, [[tx, TOWER.y1 - 0.2, tz], [tx, TOWER.y1 + 0.15, tz]], [4.4, 4.4], 18, [0.3, 0.3, 0.33], 0, 0);   // the gallery floor
  for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; tube(M, [[tx + Math.cos(a) * 4.3, TOWER.y1 + 0.1, tz + Math.sin(a) * 4.3], [tx + Math.cos(a) * 4.3, TOWER.y1 + 1.1, tz + Math.sin(a) * 4.3]], [0.05, 0.05], 4, [0.2, 0.2, 0.22], 0, 0); }
  tube(M, [[tx, TOWER.y1 + 0.2, tz], [tx, TOWER.y1 + 3, tz]], [2.2, 2.2], 14, [1, 0.92, 0.7], 6, 1);          // the lamp room, glowing
  tube(M, [[tx, TOWER.y1 + 3, tz], [tx, TOWER.y1 + 4.4, tz], [tx, TOWER.y1 + 5.2, tz]], [2.6, 1.2, 0.15], 14, [0.6, 0.18, 0.16], 8, 0);
  // the stairs: stone treads out from the tower's face under each step Clawd stands on
  for (const p of L.planks) if (p.hidden && p.y < TOWER.y1) { box(M, p.x0, p.y - 0.4, -1.2, p.x1, p.y, 0.6, [0.62, 0.6, 0.58], 0, 0);
    tube(M, [[(p.x0 + p.x1) / 2, p.y - 0.4, -0.3], [(p.x0 + p.x1) / 2, p.y - 1.6, -1.4]], [0.25, 0.1], 6, [0.5, 0.48, 0.46], 0, 0); }
  box(M, 134, TOWER.y1 - 0.35, -1.2, 155, TOWER.y1, 0.6, [0.32, 0.32, 0.35], 0, 0);                         // the gallery's front, where he stands
  box(M, tx - 1.3, TOWER.y0, tz + 3.9, tx + 1.3, TOWER.y0 + 3.2, tz + 4.15, C.woodDark, 2, 0);                  // the keeper's door
  // the keeper's cottage of a shed, grass and thrift on the headland, a weathered fence along the cliff top
  box(M, 158, 8, -4.6, 164, 11, -2.6, [0.74, 0.7, 0.64], 9, 0); tube(M, [[157.6, 11, -3.6], [164.4, 11, -3.6]], [0.1, 0.1], 4, C.woodDark, 2, 0);
  for (let x = 36; x < 70; x += 2.2) { tube(M, [[x, TOPY - 0.2, -2.8], [x, TOPY + 1.1, -2.8]], [0.07, 0.06], 4, C.wood, 2, 0); }
  tube(M, [[36, TOPY + 0.9, -2.8], [70, TOPY + 0.9, -2.8]], [0.04, 0.04], 3, C.wood, 2, 0);
  for (let k = 0; k < (lo ? 20 : 45); k++) { const x = HEAD + 15 + R() * 60, z = -4.5 + R() * 5; if (Math.abs(x - tx) < 5) continue; shrooms(M, x, 8, z, 2 + Math.floor(R() * 3), 0.12 + R() * 0.1, 2400 + k, [1, 0.6, 0.7]); }
  for (let k = 0; k < 8; k++) leafClump(M, [CLIFF[0] - 4 + R() * 6, 5 + R() * 2, -4.2 + R() * 1.5], 1.2, 0.9, 1.0, 2500 + k, C.leafCool, lo ? 30 : 70);
  // the sea cave: teal fungus on its walls, a shine of wet stone
  for (const [x, z] of [[107, -4.4], [111, -4.6], [115, -4.2]]) shrooms(M, x, -0.6, z, 4, 0.22, 2600 + x, C.capTeal);
};
// the lighthouse's beam, turning; a shimmer on the sea; the lamp's glow
L.glow = function (spr, { t, camX, g }) {
  const lx = TOWER.x, ly = TOWER.y1 + 1.6, lz = -5.4, a = t * 0.55;
  if (Math.abs(camX - lx) < 120) {
    spr([lx, ly, lz], 4.5, [1, 0.88, 0.6], 0.55, 0); spr([lx, ly, lz], 1.4, [1, 0.97, 0.85], 0.9, 1);
    for (let k = 1; k <= 26; k++) { const d = k * 2.4, f = 1 - k / 27, toward = 0.5 + 0.5 * Math.sin(a);
      spr([lx + Math.cos(a) * d, ly + 0.15 * k * 0.1, lz + Math.sin(a) * d * 0.6], 1.2 + k * 0.35, [1, 0.92, 0.7], 0.11 * f * (0.4 + 0.6 * toward), 0); }
  }
  for (let x = Math.floor(camX - 30); x < camX + 30; x += 1.3) { const r = Math.sin(x * 12.9898) * 43758.5453 % 1, tw = Math.max(0, Math.sin(t * (0.5 + Math.abs(r)) + x));
    spr([x, SEA + 0.05, -6 - Math.abs(r) * 30], 0.18 + Math.abs(r) * 0.2, [0.7, 0.85, 1], 0.4 * tw * tw, 1); }
};
L.lights = function ({ cam }) {
  const out = [];
  if (Math.abs(cam.x - TOWER.x) < 40) out.push([TOWER.x, TOWER.y1 + 1.6, -1.5, 14, 0.9, 0.75, 0.5]);
  if (Math.abs(cam.x - 110) < 26) out.push([110, 0.6, -3, 5, 0.1, 0.55, 0.5]);
  return out;
};
(root.CLAWDVANIA_LEVELS = root.CLAWDVANIA_LEVELS || {}).lighthouse = L;
})(typeof window !== 'undefined' ? window : globalThis);
