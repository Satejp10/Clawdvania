// Clawdvania: the cottage and its garden, the heart of the valley (the right end of the walk home, x 270 to 306).
//
// The shapes were designed as a Blender picture first, then made light for the game (tools/cottage-blender/): the house, the gate and
// fence, the old tree and the garden's trees, the bell flowers, jars and the stone lantern come ready made in cottage-model.js, with
// their shade in their colours and the lamp light that reaches each point beside it. What grows is drawn here with the engine's own
// cards and blades, at the places the picture has it, and so are the ground behind the house, the river valley, the haze and the lights.
//
//   CLAWDVANIA_HOME(L)   dresses the level L (levels/walk-home.js): sets its house, garden, hooks and the pieces it draws
//
// Where things are, in the picture's own numbers: x from the middle of the walk (290), y from the lawn (10), z as in the game.
(function (root) {
const X0 = 290, Y0 = 10, TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function h1(n) { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); }
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const wave = (x, z, s) => (Math.sin(x * 1.3 + s) * Math.cos(z * 1.7 - s * 2) + 0.5 * Math.sin(x * 2.9 - z * 2.1 + s * 3)) / 1.5;

root.CLAWDVANIA_HOME = function (L) {
  const D = root.CLAWDVANIA_COTTAGE; if (!D) return;                     // the shapes aren't loaded (a tool that only needs the level)
  const DOOR = X0 + D.door[0], GATE = [X0 + D.gate[0], D.gate[1]], POND = [X0 - 7.45, -2.05, 1.55, 0.86];
  const OLD = [X0 - 4.85, -6.7], TREES = [[X0 - 12.2, -4.3, 0.8], [X0 + 8.9, -5.8, 0.9], [X0 + 12.6, -9.5, 0.7]];

  // ---- the level's own fields ----
  L.house = { x: DOOR, y: Y0, z: -3.95, own: true, inside: -3.5, windows: [[X0 - 2.02, Y0 + 1.45, -2.62], [X0 + 1.86, Y0 + 1.45, -2.62], [DOOR + 0.02, Y0 + 3.42, -2.2]],
    smoke: [X0 + 3.55, Y0 + 7.35, -4.5], lamp: [DOOR - 0.2, Y0 + 1.5, -1.5] };
  L.treesBack = L.treesBack.filter(([x]) => x < 270);
  L.shafts = L.shafts.filter(([x]) => x < 276);
  L.openEnd = true;
  const pondD = (x, z) => { const u = (x - POND[0]) / POND[2], v = -(z - POND[1]) / POND[3], a = Math.atan2(v, u); return Math.hypot(u, v) / (1 + 0.10 * Math.sin(3 * a + 1) + 0.06 * Math.sin(5 * a)); };
  L.dip = (x, z) => { if (x < 279 || z > -1) return 0;
    if (x > X0 - 2.85 && x < X0 + 2.85 && z < -2.95) return 0.4;                                  // the room's own floor lies over it
    const g = Math.exp(-Math.pow((x - GATE[0] - 0.25 * (GATE[1] - z)) / 1.0, 2)) * sstep(GATE[1] - 0.1, GATE[1] - 4, z) * 1.7;      // the back path goes down behind the gate
    return g + (Math.abs(x - POND[0]) < 2.4 ? 0.46 * sstep(1.12, 0.72, pondD(x, z)) : 0); };
  const inHouse = (x, z) => x > X0 - 3.2 && x < X0 + 4.5 && z < -2.5;
  L.bare = (x) => x > 277.6;                                              // everything that grows here is planted below, not scattered by the engine
  const taken = (x, z) => inHouse(x, z) || pondD(x, z) < 1.12 || Math.hypot(x - OLD[0], z - OLD[1]) < 1.6 || (z < -0.7 && L.pathAt(x, z) > 0.35);
  // how trodden the ground is: along the walk, up to the door, and out through the gate
  L.pathAt = (x, z) => { if (x < 276.5) return 0;
    const w = 0.40 + 0.10 * wave(x * 0.5, 0, 2), a = sstep(w + 0.42, w - 0.12, Math.abs(z - 0.05 + 0.10 * wave(x * 0.35, 1, 6))) * sstep(277, 281, x);
    const b = sstep(0.86, 0.42, Math.abs(x - DOOR + 0.10 * Math.sin(z * 1.7))) * sstep(0.4, -0.2, z) * sstep(-3.0, -2.4, z);
    const c = sstep(0.78, 0.36, Math.abs(x - GATE[0] - 0.12 * Math.sin(z * 2) - 0.25 * Math.max(GATE[1] - z, 0))) * sstep(0.4, -0.2, z) * sstep(-8.5, -6, z);
    return Math.max(0.85 * a, b, 0.95 * c); };
  // the valley stands open behind the house, the haze begins far off, and the moon hangs over the river
  const vista0 = L.vistaK, open = (x) => sstep(268, 282, x);
  L.vistaK = (x) => Math.max(vista0(x), sstep(258, 268, x));
  L.vistaCam = vista0;
  L.openAt = open;
  L.moonAt = (x, lk, was) => { const k = open(x), to = [-0.30, lerp(0.07, 0.085, lk), -1]; return was.map((v, i) => lerp(v, to[i], k)); };
  L.ridgeDrop = (x, z) => z > -60 ? 40 * sstep(262, 285, x) : 40 * sstep(222, 262, x);

  // ---- where each wisp settles when he brings it home (a hundred, in this order) ----
  const string = (a, b, drop, n) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return [X0 + lerp(a[0], b[0], t), Y0 + lerp(a[1], b[1], t) - drop * 4 * t * (1 - t), lerp(a[2], b[2], t)]; });
  const STRINGS = [string([-3.55, 2.55, -2.05], [-11.9, 5.2, -3.75], 1.05, 48), string([3.75, 2.55, -2.05], [D.gate[0] - 0.75, 2.95, D.gate[1]], 0.35, 24), string([D.gate[0] + 0.85, 2.95, D.gate[1]], [9.45, 4.7, -4.75], 0.75, 30)];
  const along = (P, t) => { const f = clamp(t, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)); return P[i].map((v, c) => lerp(v, P[i + 1][c], f - i)); };
  // jars hang in the old tree, on the long limb over the garden and the one over the roof: [x, y, z of the limb, how far down, size]
  const JARS = [[0.30, 1.5, 1.25], [0.38, 2.6, 1.1], [0.45, 1.9, 1.15], [0.52, 3.3, 1.2], [0.58, 1.4, 1.2], [0.65, 2.4, 1.1], [0.72, 3.4, 1.3], [0.79, 1.8, 1.1], [0.86, 2.9, 1.2], [0.94, 2.0, 1.1]].map(([t, d, s]) => [D.limbs.left, t, d, s])
    .concat([[0.34, 0.9, 1.0], [0.46, 1.5, 1.05], [0.58, 0.8, 1.1], [0.70, 1.4, 1.0], [0.82, 1.1, 1.1], [0.94, 1.6, 1.05]].map(([t, d, s]) => [D.limbs.over, t, d, s]))
    .map(([limb, t, d, s]) => { const p = along(limb, t); return [X0 + p[0], Y0 + p[1] - 0.08, p[2] + (limb === D.limbs.over ? 0.25 : 0.05), d, s]; });
  const POSTJARS = [[-5.75, -2.30], [-4.02, -2.30], [4.62, -2.30]];
  L.garden = (() => { const P = [];
    for (let k = 0; k < 36; k++) { const x = 279.5 + 20.5 * h1(k * 2.7), z = h1(k * 5.1) < 0.75 ? -5.2 + 3.6 * h1(k * 3.9) : 0.85 + 0.35 * h1(k * 3.9); P.push([inHouse(x, z - 0.5) ? (k % 2 ? x - 6 : x + 6) : x, Y0 + 0.4 + 0.55 * h1(k * 7.7), z]); }
    for (const [x, z] of POSTJARS) P.push([X0 + x, Y0 + 1.09, z]);                                                  // the jars on the fence posts
    for (let k = 0; k < 17; k++) { const a = Math.PI * (k + 0.5) / 17; P.push([GATE[0] + 1.12 * Math.cos(a), Y0 + 2.15 + 0.98 * Math.sin(a) - (k < 3 || k > 13 ? 0.35 : 0), GATE[1] + 0.22 + 0.1 * h1(k)]); }   // in the roses over the gate
    for (const [i, n] of [[0, 14], [1, 5], [2, 9]]) for (let k = 0; k < n; k++) { const p = along(STRINGS[i], (k + 0.5) / n); P.push([p[0], p[1] - 0.1, p[2]]); }   // on the strings from the roof
    for (const [x, y, z, d, s] of JARS) P.push([x, y - d - 0.27 * s * 0.62, z]);                                      // in the jars in the old tree
    return P; })();

  // ---- unpacking the shapes ----
  const cache = {};
  const bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a; };
  function part(name) {
    if (cache[name]) return cache[name];
    const p = D.parts[name], P = new Uint16Array(bytes(p.p).buffer), A = bytes(p.a), I = new Uint16Array(bytes(p.i).buffer), v = [];
    for (let k = 0; k < p.n; k++) {
      let nx = A[k * 8] / 127.5 - 1, nz = A[k * 8 + 1] / 127.5 - 1, ny = 1 - Math.abs(nx) - Math.abs(nz);
      if (ny < 0) [nx, nz] = [(1 - Math.abs(nz)) * (nx >= 0 ? 1 : -1), (1 - Math.abs(nx)) * (nz >= 0 ? 1 : -1)];
      const l = Math.hypot(nx, ny, nz), at = (c) => p.lo[c] + P[k * 3 + c] / 65535 * (p.hi[c] - p.lo[c]);
      v.push([at(0), at(1), at(2), nx / l, ny / l, nz / l, A[k * 8 + 2] / 255, A[k * 8 + 3] / 255, A[k * 8 + 4] / 255, A[k * 8 + 5] + 0.45 * A[k * 8 + 6] / 255, A[k * 8 + 7] / 100]);
    }
    return (cache[name] = { v, I });
  }
  // puts a shape into a mesh, turned by yaw about its origin, s times its size; tint multiplies its colours
  function stamp(M, VS, name, x, y, z, yaw = 0, s = 1, tint) {
    const { v, I } = part(name), base = M.v.length / VS, c = Math.cos(yaw), q = Math.sin(yaw);
    for (const p of v) M.v.push(x + (p[0] * c + p[2] * q) * s, y + p[1] * s, z + (p[2] * c - p[0] * q) * s, p[3] * c + p[5] * q, p[4], p[5] * c - p[3] * q, tint ? p[6] * tint[0] : p[6], tint ? p[7] * tint[1] : p[7], tint ? p[8] * tint[2] : p[8], p[9], p[10]);
    for (let i = 0; i < I.length; i++) M.i.push(base + I[i]);
  }

  // ---- what stands still ----
  const decorate0 = L.decorate;
  L.lanternAt = (M, x, y, z) => { if (x < 276) return false; stamp(M, 11, 'lantern', x, y, z + 0.05, 0.12); return true; };
  L.decorate = function (B) {
    decorate0(B);
    const { M, lo, C, ZB, bh, groundH, heightGrid, tube, card, ell, leafClump, mossPad, shrooms, vtx, tri, quad, norm, cross } = B, VS = 11, R = rng(4242);
    // the lawn goes on behind the walkway, then drops into the valley
    const lawnH = (x, z) => { const a = groundH(x, Math.max(z, ZB)) + 0.10 * wave(x * 0.6, z * 0.6, 3) * sstep(ZB, ZB - 2, z), e = -7.4 - 0.7 * wave(x * 0.35, 0, 8), d = sstep(e, e - 7, z) * 6 + sstep(e - 5, e - 24, z) * 6;
      return lerp(bh(x, z) - 0.6, a - d, sstep(268.5, 274.5, x)); };
    const H = (x, z) => z >= ZB ? groundH(x, z) : lawnH(x, z);
    { const xs = [], zs = []; for (let x = 268.5; x <= 314; x += lo ? 0.6 : 0.35) xs.push(x); for (let z = -17; z < -9; z += 0.9) zs.push(z); for (let z = -9; z < ZB; z += 0.45) zs.push(z); zs.push(ZB + 0.02); heightGrid(M, xs, zs, lawnH, C.grass, 1); }
    for (const p of ['house', 'garden', 'oldtree', 'trees']) stamp(M, VS, p, X0, Y0, 0);
    for (const [v, rose, x, z, yaw, s] of D.bells) stamp(M, VS, 'bell' + v, X0 + x, H(X0 + x, z) - 0.03, z, yaw, s, rose ? [1, 0.80, 1.45] : null);
    for (const [x, y, z, d, s] of JARS) { stamp(M, VS, 'jar', x, y - d - 0.27 * s, z, x, s); tube(M, [[x, y, z], [x, y - d, z]], [0.013, 0.013], 3, C.barkDark, 9, 0); }
    for (const [x, z] of POSTJARS) stamp(M, VS, 'jar', X0 + x, Y0 + 0.98, z, x, 0.85);
    for (const P of STRINGS) { const Q = P.filter((_, i) => i % 2 === 0); tube(M, Q, Q.map(() => 0.012), 3, C.woodDark, 9, 0); }
    for (const p of L.garden.slice(56, 84)) ell(M, [p[0], p[1] + 0.07, p[2]], 0.035, 0.03, 0.035, 5, C.wood, 9, 3, 5, 0);
    pond(B, H); leaves(B); plants(B, H); lawn(B, H); bank(B, H); valley(B);
  };
  function pond({ M, vtx, ell, card, C, lo }, H) {
    const n = 40, y = Y0 - 0.02, c = vtx(M, [POND[0], y, POND[1]], [0, 1, 0], [0, 1, 0], 16, 0), ring = [];
    const at = (a, k) => { const w = k * (1 + 0.10 * Math.sin(3 * a + 1) + 0.06 * Math.sin(5 * a)); return [POND[0] + POND[2] * w * Math.cos(a), POND[1] - POND[3] * w * Math.sin(a)]; };
    for (let i = 0; i < n; i++) { const [x, z] = at(i / n * TAU, 1.02); ring.push(vtx(M, [x, y, z], [0, 1, 0], [0.12, 1, 0], 16, 0)); }
    for (let i = 0; i < n; i++) M.i.push(c, ring[i], ring[(i + 1) % n]);
    for (let i = 0; i < 24; i++) { const a = (i + 0.5 * h1(i)) / 24 * TAU, [x, z] = at(a, 1.09), r = (0.13 + 0.12 * h1(i * 3.3)) * (Math.sin(a) < 0 ? 0.8 : 1.15); ell(M, [x, y + 0.02, z], r * 1.25, r * 0.75, r * 0.95, 9100 + i, C.rock.map((v) => v * (0.8 + 0.35 * h1(i * 7))), 0, lo ? 4 : 5, lo ? 6 : 8, 0.25); }
    for (let i = 0; i < 13; i++) { const a = h1(i * 5.7) * TAU, r = Math.sqrt(h1(i * 2.3) * 0.6), [x, z] = at(a, r), s = 0.08 + 0.08 * h1(i * 9.1), m = vtx(M, [x, y + 0.045, z], [0, 1, 0], [0.30, 0.52, 0.24], 9, 0), k0 = []; for (let k = 0; k <= 8; k++) { const b = 0.25 + k / 8 * (TAU - 0.5) + i; k0.push(vtx(M, [x + s * Math.cos(b), y + 0.055, z + s * Math.sin(b)], [0, 1, 0], [0.24, 0.44, 0.20], 9, 0)); } for (let k = 0; k < 8; k++) M.i.push(m, k0[k], k0[k + 1]);
      if (i % 4 === 0) for (let k = 0; k < 7; k++) { const b = k / 7 * TAU; card(M, [x, y + 0.06, z], [-Math.sin(b), 0, Math.cos(b)], [Math.cos(b) * 0.75, 0.66, Math.sin(b) * 0.75], 0.06, 0.12, [0, 1, 0.3], [0.98, 0.78, 0.86], 0); } }
  }
  // the crowns: a clump of leaf cards wherever the picture's trees carry a bough
  function leaves({ M, leafClump, C, lo }) {
    D.boughs.forEach(([x, y, z, s], i) => { if (lo && i % 2) return; const k = lo ? 1.25 : 1, c = [C.leafCool, C.leafDeep, C.leafCool, C.leaf][i % 4], t = 0.8 + 0.35 * h1(i * 3.7);
      leafClump(M, [X0 + x, Y0 + y + 0.45 * s, z], 0.86 * s * k, 0.66 * s * k, 0.80 * s * k, 9300 + i, c.map((v) => v * t), lo ? 26 : 46); });
    for (const [x, y, z, s] of [[-12.5, 14.2, -4.0, 2.0], [-10.6, 13.2, -4.3, 1.7], [-14.1, 13.0, -4.4, 1.8], [-12.0, 15.6, -4.6, 1.7]]) leafClump(M, [X0 + x, Y0 + y, z], s, s * 0.74, s * 0.9, 9400 + Math.round(x * 10), C.leafCool.map((v) => v * 0.9), lo ? 40 : 80);      // the near tree's own crown, seen only when the view opens at the bench
  }
  const PETAL = { daisy: [[0.74, 0.71, 0.66], [0.70, 0.68, 0.68]], pink: [[0.90, 0.40, 0.50], [0.86, 0.62, 0.70]], marigold: [[1.0, 0.62, 0.20], [1.0, 0.74, 0.28]] };
  function plants(B, H) {
    const { M, C, card, leafClump, mossPad, vtx, tri, norm, cross, lo } = B, up = [0, 1, 0];
    // one flower head: petals round a yellow eye, tipped a little toward the viewer
    const head = (x, y, z, r, col, n, a0) => { const N = norm([0.15 * Math.sin(a0 * 7), 0.8, 0.6]), u = norm(cross(N, [0, 0, 1])), v = cross(N, u), P = (a, q) => [x + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * q, y + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * q, z + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * q];
      const w = 0.5 * TAU / n, deep = [col[0] * 0.80, col[1] * 0.62, col[2] * 0.70], at = (p, up, c) => vtx(M, [p[0] + N[0] * up, p[1] + N[1] * up, p[2] + N[2] * up], N, c, 15, 1), eye = [0.86, 0.56, 0.13], m = at([x, y, z], 0, deep);
      for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU, p = at(P(a - w * 0.98, r * 0.66), 0, col), t = at(P(a - w * 0.42, r), 0.1 * r, col), t1 = at(P(a + w * 0.42, r), 0.1 * r, col), q = at(P(a + w * 0.98, r * 0.66), 0, col); M.i.push(m, p, t, m, t, t1, m, t1, q); }
      M.i.push(at(P(a0, r * 0.32), r * 0.16, eye), at(P(a0 + 2.1, r * 0.32), r * 0.16, eye), at(P(a0 + 4.2, r * 0.32), r * 0.16, eye)); };
    const stem = (x, y, z, h, lx, lz, w = 0.012) => { const a = vtx(M, [x - w, y - 0.02, z], [0, 0.4, 1], C.grass, 5, 0), b = vtx(M, [x + w, y - 0.02, z], [0, 0.4, 1], C.grass, 5, 0), c = vtx(M, [x + lx, y + h, z + lz], [0, 0.4, 1], C.grass, 5, 1); M.i.push(a, b, c); };
    const leafy = (x, y, z, r, seed, col, n) => leafClump(M, [x, y + r * 0.55, z], r, r * 0.72, r * 0.9, seed, col, lo ? n >> 1 : n);
    D.plants.forEach(([kd, px, py, z, s, on], i) => {
      const kind = D.kinds[kd], x = X0 + px, y = on ? H(x, z) + py : Y0 + py, q = rng(9700 + i); if (lo && i % 3 === 2 && on) return;
      const spread = (r) => { const a = q() * TAU, d = r * Math.sqrt(q()); return [Math.cos(a) * d, Math.sin(a) * d * 0.7]; };
      if (kind === 'fern') { const n = lo ? 5 : 8; for (let k = 0; k < n; k++) { const a = (k / (n - 1) - 0.5) * 2.7 + (q() - 0.5) * 0.3, uu = norm([Math.sin(a), 0.75 + 0.3 * q(), 0.35 * (q() - 0.2)]), h = s * (0.42 + 0.22 * q()); card(M, [x, y, z], norm(cross(uu, [0, 0, 1])), uu, h * 0.42, h, [0, 0.8, 0.5], C.fern.map((v) => v * (0.9 + 0.5 * q())), 2); } }
      else if (PETAL[kind]) { const n = Math.round((lo ? 3 : 5) + 2 * q()); for (let k = 0; k < n; k++) { const [dx, dz] = spread(0.17 * s), h = (0.17 + 0.17 * q()) * s, lx = dx * 0.5, col = PETAL[kind][q() < 0.6 ? 0 : 1].map((v) => v * (0.85 + 0.2 * q())); stem(x + dx, y, z + dz, h, lx, 0.02); head(x + dx + lx, y + h, z + dz + 0.03, (0.050 + 0.018 * q()) * s, col, kind === 'daisy' ? 6 : 5, q() * 6); } }
      else if (kind === 'lavender' || kind === 'salvia') { const n = lo ? 5 : 9, col = kind === 'lavender' ? [0.56, 0.46, 0.98] : [0.86, 0.36, 0.86]; for (let k = 0; k < n; k++) { const [dx, dz] = spread(0.16 * s), h = (0.20 + 0.16 * q()) * s, lx = dx * 0.7, uu = norm([lx, h, 0.05]); stem(x + dx, y, z + dz, h, lx, 0.02);
        const c = col.map((v) => v * (0.8 + 0.4 * q())), w = 0.055 * s, l = (0.15 + 0.08 * q()) * s; card(M, [x + dx + lx * 0.8, y + h * 0.75, z + dz + 0.02], norm(cross(uu, [0, 0, 1])), uu, w, l, [0, 0.6, 0.8], c, 0, 12); card(M, [x + dx + lx * 0.8, y + h * 0.75, z + dz + 0.02], [0, 0, 1], uu, w, l, [0.6, 0.6, 0.5], c, 0, 12); } }
      else if (kind === 'broad') { for (let k = 0; k < 7; k++) { const a = q() * TAU, uu = norm([Math.cos(a), 0.9, Math.sin(a) * 0.6]), h = (0.40 + 0.22 * q()) * s; card(M, [x, y, z], norm(cross(uu, [0.1, 0, 1])), uu, h * 0.5, h, norm([Math.cos(a) * 0.4, 1, 0.4]), C.leafCool.map((v) => v * (0.8 + 0.5 * q())), 0); } }
      else if ((kind === 'moss' || kind === 'sedum') && !on) { for (let k = 0; k < (lo ? 4 : 9); k++) { const a = q() * TAU, d = 0.17 * s * Math.sqrt(q()), dx = Math.cos(a) * d, dv = Math.sin(a) * d, uu = norm([Math.cos(a) * 0.8, 0.75 + 0.5 * Math.sin(a), 0.66 - 0.5 * Math.sin(a)]), h = 0.10 + 0.05 * q(); card(M, [x + dx, y + 0.03 + dv * 0.66, z + 0.04 - dv * 0.75], norm(cross(uu, [0, 0, 1])), uu, h * 0.8, h, [0, 0.75, 0.66], C.leaf.map((v) => v * (0.7 + 0.6 * q())), 0); } }   // leaves in the roof's moss
      else if (kind === 'moss') { if (s > 0.42) mossPad(M, [x, y - 0.04, z], 0.26 * s, 0.22 * s, 9800 + i); }
      else if (kind === 'mound' || kind === 'mounddark' || kind === 'rosebush' || kind === 'whitebush') { const r = 0.30 * s, col = kind === 'mound' ? C.leaf : C.leafCool; leafy(x, y, z, r, 9900 + i, col.map((v) => v * (0.85 + 0.3 * q())), 22);
        if (kind.endsWith('bush')) for (let k = 0; k < (lo ? 5 : 11); k++) { const a = q() * TAU, e = q() * 1.4, d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.abs(Math.sin(a)) * Math.cos(e)]; head(x + d[0] * r * 1.02, y + r * 0.55 + d[1] * r * 0.78, z + d[2] * r, 0.052, kind === 'whitebush' ? PETAL.daisy[0] : PETAL.pink[q() < 0.6 ? 0 : 1], 5, q() * 6); } }
      else { const long = kind === 'ivylong' ? 1.7 : kind === 'ivyshort' ? 0.42 : 0.85, n = lo ? 3 : 6, bloom = kind === 'nasturt' ? PETAL.marigold[0] : kind === 'jasmine' ? PETAL.daisy[0] : null;      // trailing: strands of small leaves hanging down
        for (let k = 0; k < n; k++) { const dx = (q() - 0.5) * 0.62 * s, len = long * s * (0.45 + 0.6 * q()), m = Math.max(3, Math.round(len / (lo ? 0.13 : 0.08))); for (let j = 0; j < m; j++) { const t = j / m, sd = j % 2 ? 1 : -1, w = 0.085 + 0.045 * q(), uu = norm([sd * 0.8, -0.75, 0.3]);
          card(M, [x + dx + Math.sin(t * 5 + k) * 0.05, y + 0.02 - t * len, z + 0.05 + 0.06 * q()], norm(cross(uu, [0, 0, 1])), uu, w, w * 1.25, [0, 0.45, 0.9], C.leafCool.map((v) => v * (0.75 + 0.6 * q())), 0);
          if (bloom && q() < 0.16) head(x + dx, y - t * len, z + 0.14, 0.04, bloom, 5, q() * 6); } } }
    });
    for (const [px, py, pz, n, s] of [[-2.55, 0, -1.35, 6, 0.24], [1.95, 0, -2.25, 5, 0.22], [-9.25, 0, -1.35, 5, 0.24], [5.15, 0, -1.25, 5, 0.22], [8.0, 0, -1.2, 5, 0.2]]) B.shrooms(M, X0 + px, H(X0 + px, pz), pz, n, s, 9950 + Math.round(px * 10), C.cap);
    for (let i = 0; i < 18; i++) { const z = GATE[1] - 0.6 - 3.8 * h1(i * 3.1), x = GATE[0] + 0.25 * (GATE[1] - z) + (i % 2 ? 1 : -1) * (0.65 + 0.6 * h1(i * 1.7)); B.shrooms(M, x, H(x, z), z, 3 + i % 4, 0.22 + 0.12 * h1(i), 9960 + i, C.capTeal); }   // the Hollow's own light comes up the back path
  }
  // the bank under the walk: boulders bedded in the earth, ivy over the lip, small lit mushrooms on the ledges
  function bank(B, H) {
    const { M, C, ell, card, norm, cross, lo, ZF } = B, q = rng(515);
    for (const [dy, r0, r1, st] of [[-0.75, 0.34, 0.60, 1.15], [-1.75, 0.45, 0.85, 1.5], [-2.9, 0.55, 1.05, 1.9]]) for (let x = 277.5; x < 304; x += st * (0.7 + 0.6 * q())) { const r = lerp(r0, r1, q()), y = H(x, 1.0) + dy + 0.3 * (q() - 0.5); if (q() < 0.82) ell(M, [x, y, ZF - 0.12 - 0.1 * q()], r * 1.35, r * 0.72, r * 0.62, 8300 + Math.round(x * 10), C.rock.map((v) => v * (0.5 + 0.15 * q())), 0, lo ? 4 : 6, lo ? 7 : 10, 0.3); }
    for (let i = 0; i < (lo ? 20 : 46); i++) { const x = 278 + 25.5 * q(), len = 0.35 + 0.9 * q() * q(), n = Math.round(len / 0.09), y = H(x, ZF) + 0.08; for (let j = 0; j < n; j++) { const t = j / n, sd = j % 2 ? 1 : -1, uu = norm([sd * 0.8, -0.7, 0.35]), w = 0.09 + 0.05 * q(); card(M, [x + 0.07 * Math.sin(t * 6 + i), y - t * len, ZF + 0.10 + 0.05 * q()], norm(cross(uu, [0, 0, 1])), uu, w, w * 1.25, [0, 0.45, 0.9], C.leafCool.map((v) => v * (0.6 + 0.5 * q())), 0); } }
    for (const [x, d] of [[281.8, 0.62], [285.8, 0.78], [287.1, 0.6], [291.2, 0.72], [294.4, 0.6], [297.4, 0.8], [300.3, 0.62]]) B.shrooms(M, x, H(x, 1) - d, ZF + 0.28, 5, 0.17, 8700 + Math.round(x), C.capTeal);
  }
  // thicker grass round the house, on the lawn behind it, and along the edges of the path
  function lawn({ M, C, vtx, lo, ZF }, H) {
    const R = rng(777), n = lo ? 7000 : 26000;
    for (let i = 0; i < n; i++) { const x = 277.2 + R() * 27, u = R(), z = u < 0.62 ? lerp(-8.2, -0.55, Math.pow(R(), 0.8)) : u < 0.9 ? lerp(0.5, ZF - 0.25, R()) : lerp(ZF - 0.35, ZF + 0.02, R()), hgt0 = R(), lean = (R() - 0.5) * 0.32, w = 0.022 + 0.03 * R(), tone = 0.72 + 0.5 * R(), dz = (R() - 0.5) * 0.12;
      if (taken(x, z) || (Math.abs(z) < 0.75 && L.pathAt(x, z) > 0.25)) continue;
      const edge = sstep(ZF - 0.5, ZF, z), h = lerp(0.12, 0.40, hgt0) * (z > -0.9 && edge < 0.5 ? 0.6 : 1) * (1 + 0.5 * sstep(-2.5, -5, z) + 0.5 * edge), y = H(x, z), col = C.grass.map((c) => c * tone);
      const a = vtx(M, [x - w, y - 0.02, z], [0, 0.4, 1], col, 5, 0), b = vtx(M, [x + w, y - 0.02, z], [0, 0.4, 1], col, 5, 0), c = vtx(M, [x + lean, y + h * (1 - edge * 0.4), z + edge * h * 0.8 + dz], [0, 0.4, 1], col, 5, 1); M.i.push(a, b, c); }
  }
  // the river valley: a floor that falls away behind the garden, a river winding off under the moon, wooded hills
  const floorY = (x, z) => 4.0 - 2.4 * sstep(-22, -62, z) + 0.5 * wave(x * 0.09, z * 0.07, 5);
  const RIVER = (() => { const K = [[262, -26], [268, -34], [279, -42], [281, -52], [270, -64], [258, -80], [254, -100], [259, -125], [256, -155], [250, -190]], P = []; for (let i = 0; i < K.length - 1; i++) { const p = K[Math.max(0, i - 1)], a = K[i], b = K[i + 1], q = K[Math.min(K.length - 1, i + 2)]; for (let j = 0; j < 7; j++) { const t = j / 7, c = (k) => 0.5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * t * t * t); P.push([c(0), c(1)]); } } return P; })();
  const gap = (x, z) => Math.exp(-Math.pow((x - (288 - 0.31 * (16.5 - z))) / (0.16 * (16.5 - z)), 2));     // where the hills open for the moon, as seen from the door
  const HILLS = [[-70, 1.0, 5.0, 0.05, 3], [-104, 2.0, 8.5, 0.036, 4], [-146, 3.5, 13, 0.026, 5], [-200, 6, 22, 0.018, 6]];
  const hillY = (x, [z, base, amp, f, s]) => { const w = 30 - z, ends = sstep(0, 0.34 * w, x - 262 + 0.8 * w) * sstep(0, 0.2 * w, 288 + 0.85 * (16 - z) - x);      // they run out into the valley floor at both ends
    return lerp(-9, base + amp * (0.62 + 0.55 * wave(x * f, 0.4, s) + 0.16 * wave(x * f * 3.1, 1.7, s + 2)) * (1 - 0.92 * gap(x, z)), ends); };
  function valley({ M, C, vtx, quad, ell, heightGrid, lo }) {
    const xs = [], zs = []; for (let x = 200; x <= 390; x += lo ? 5 : 3) xs.push(x); for (let z = -205; z < -60; z += 9) zs.push(z); for (let z = -60; z <= -17; z += 2.5) zs.push(z);
    heightGrid(M, xs, zs, (x, z) => lerp(-5.6, floorY(x, z), z > -60 ? sstep(238, 278, x) : 1), C.grass.map((c) => c * 0.7), 1);
    RIVER.slice(0, -1).forEach(([x0, z0], k) => { const [x1, z1] = RIVER[k + 1], w = (z) => 1.5 + 5.5 * sstep(-26, -150, z), y0 = floorY(x0, z0) + 0.55, y1 = floorY(x1, z1) + 0.55; quad(M, [x0 - w(z0), y0, z0], [x0 + w(z0), y0, z0], [x1 + w(z1), y1, z1], [x1 - w(z1), y1, z1], [0, 1, 0], [0.5, 0.6, 0.8], 14, 0); });
    HILLS.forEach((h, i) => { const z = h[0], x0 = 262 - 0.8 * (30 - z), x1 = 288 + 0.85 * (16 - z), step = [2.5, 3.5, 5, 7][i], col = [C.far1, C.far2, C.far3, C.far3][i], dark = col.map((v) => v * 0.55); let prev = null;
      for (let x = x0; x <= x1; x += step) { const y = hillY(x, h), d = 0.35 * -z * 0.12; if (prev) { quad(M, [prev[0], -8, z + d], [x, -8, z + d], [x, y, z], [prev[0], prev[1], z], [0, 0.45, 0.9], col, 7, 0); quad(M, [prev[0], prev[1], z], [x, y, z], [x, y - 1, z - 6], [prev[0], prev[1] - 1, z - 6], [0, 0.95, 0.3], col, 7, 0); } prev = [x, y]; }
      const n = Math.round((lo ? 0.5 : 1) * [110, 120, 110, 60][i]), s0 = [0.8, 1.15, 1.6, 2.3][i];
      for (let k = 0; k < n; k++) { const x = lerp(x0, x1, h1(k * 3.3 + i * 17)), u = h1(k * 5.1 + i), s = s0 * (0.7 + 0.7 * h1(k * 7.7 + i)), y = hillY(x, h); if (gap(x, z) > 0.5 && i < 3) continue; const zz = z + 1 + u * 0.05 * -z, yy = lerp(y, y * 0.6, u); if (k % 3 === 0) fir(M, vtx, x, yy - 0.3 * s, zz, s, dark, k); else { ell(M, [x, yy + 0.30 * s, zz], s * 0.95, s * 0.72, s * 0.7, 9000 + k + i * 100, dark, 7, i ? 3 : 4, i > 1 ? 5 : 6, 0.32); if (i < 2) ell(M, [x + s * 0.75, yy + 0.12 * s, zz + 0.3], s * 0.7, s * 0.55, s * 0.5, 9050 + k + i * 100, dark, 7, 3, 5, 0.32); } } });
    // the nearer woods on the valley floor, to both sides of the river
    for (let k = 0; k < (lo ? 40 : 90); k++) { const z = lerp(-24, -62, h1(k * 2.9)), x = lerp(266, 330, h1(k * 4.7)); if (RIVER.some(([rx, rz]) => Math.abs(rz - z) < 5 && Math.abs(rx - x) < 4.5)) continue; const s = 0.9 + 1.1 * h1(k * 6.1), y = floorY(x, z); if (k % 3 === 1) fir(M, vtx, x, y, z, s * 1.2, C.far1, k + 40); else { for (let j = 0; j < 4; j++) { const q = 0.52 + 0.3 * h1(k * 3 + j); ell(M, [x + (h1(k + j * 1.7) - 0.5) * 1.5 * s, y + (0.45 + 0.75 * h1(k * 1.3 + j * 2.9)) * s, z + 0.3 * j], s * q, s * q * 0.85, s * q * 0.8, 8800 + k * 4 + j, C.far1.map((v) => v * (0.72 + 0.4 * h1(k + j))), 3, z < -40 ? 3 : 4, z < -40 ? 5 : 7, 0.34); } } }
  }
  function fir(M, vtx, x, y, z, s, col, seed) { for (let t = 0; t < 4; t++) { const y0 = y + s * (0.25 + 0.62 * t), r = s * (0.72 - 0.16 * t), top = vtx(M, [x, y0 + s * 1.05, z], [0, 0.6, 0.8], col, 7, 0), ring = []; for (let k = 0; k <= 7; k++) { const a = k / 7 * TAU + seed, q = r * (0.85 + 0.3 * h1(seed * 3 + t * 7 + k % 7)); ring.push(vtx(M, [x + Math.cos(a) * q, y0 - 0.1 * s * h1(k % 7 + t), z + Math.sin(a) * q], [Math.cos(a) * 0.8, 0.35, Math.sin(a) * 0.8], col.map((v) => v * 0.8), 7, 0)); } for (let k = 0; k < 7; k++) M.i.push(top, ring[k], ring[k + 1]); } }

  // ---- the last pass: the path in the ground, and the lamps' light on everything round the house that isn't ready made ----
  const LAMPS = D.lamps.map(([x, y, z, r, k]) => [X0 + x, Y0 + y, z, r, k]);
  L.finish = function (M, { VS, lamplit }) {
    const v = M.v;
    for (let i = 0; i < v.length; i += VS) { const x = v[i]; if (x < 276 || x > 304) continue; const y = v[i + 1], z = v[i + 2], m = Math.floor(v[i + 9] + 0.02); if (z < -11 || z > 2.4 || y > 18) continue;
      if (m === 1 && v[i + 10] === 0) v[i + 10] = L.pathAt(x, z);
      if (v[i + 9] !== m || m === 6 || m === 16 || m === 18) continue;            // it brought its own light
      let s = 0; for (const [lx, ly, lz, r, k] of LAMPS) { const dx = lx - x, dy = ly - y, dz = lz - z, d = Math.hypot(dx, dy, dz); if (d >= r) continue; const lam = Math.max(0, (v[i + 3] * dx + v[i + 4] * dy + v[i + 5] * dz) / d) * 0.75 + 0.25; s += k * (1 - d / r) ** 2 * lam * (z < -2.75 && lz > -2.5 && Math.abs(lx - x) < 3 ? 0.1 : 1); }
      if (s > 0.004) v[i + 9] = lamplit(m, s); }
  };

  // ---- what moves, and what glows ----
  // the door's lower half: it swings into the room as he comes home, and shuts behind him
  L.moving = function (M, { g, vtx, clamp, easeIO }) {
    if (Math.abs(g.cam.x - DOOR) > 26) return;
    const u = g.mode === 'end' && !g.finale ? easeIO((g.endT - 0.9) / 0.6) * (1 - easeIO((g.endT - 3.2) / 0.7)) : 0;
    stamp(M, 11, 'door', X0 + D.hinge[0], Y0, D.hinge[2], u * 1.65);
  };
  const lights0 = L.lights, glow0 = L.glow;
  L.lights = function (c) { const out = lights0(c); if (c.cam.x > 262) out.push([GATE[0] + 0.6, Y0 + 0.4, GATE[1] - 2.4, 5, 0.10 + 0.12 * c.lk, 0.42 + 0.5 * c.lk, 0.40 + 0.45 * c.lk]); return out; };
  L.glow = function (spr, c) {
    glow0(spr, c); const { t, lk, camX, bar } = c; if (camX < 258) return;
    const lamp = [1, 0.70, 0.38];
    for (const [x, y, z, r, k] of [[DOOR, Y0 + 1.83, -2.25, 0.8, 0.5], [GATE[0], Y0 + 2.35, GATE[1] + 0.15, 0.75, 0.5]]) { const f = 0.94 + 0.06 * Math.sin(t * 7 + x) * Math.sin(t * 3.7); spr([x, y, z], r, lamp, k * (0.4 + 0.6 * lk) * f, 0); }
    D.bells.forEach(([, rose, x, z, , s], i) => spr([X0 + x, Y0 + 0.85 * s, z + 0.2], 0.75 * s, rose ? [1, 0.5, 0.5] : [1, 0.64, 0.32], (0.06 + 0.22 * lk) * (0.85 + 0.15 * Math.sin(t * 0.9 + i * 1.7)), 0));
    // mist lying in the valley, in long soft bands, and the teal breath of the Hollow behind the gate
    const mist = [lerp(1.0, 0.34, lk), lerp(0.58, 0.62, lk), lerp(0.42, 1.0, lk)], k0 = L.openAt(camX);
    if (k0 > 0.02) for (let i = 0; i < 9; i++) { const z = -14 - i * i * 2.0, y = [6.6, 5.2, 4.6, 4.2, 3.8, 3.4, 3.2, 3.2, 3.4][i], w = 1.3 + 0.45 * i, x = 286 + 6 * Math.sin(i * 2.4) + 2.2 * Math.sin(t * 0.05 + i), h = 24 + 7 * i; bar([x - h, y, z], [x + h, y + 0.4 * Math.sin(i), z], w, w, mist, (0.10 - 0.035 * lk) * k0); }
    for (let i = 0; i < 3; i++) spr([GATE[0] + 0.3 + 0.35 * i, Y0 - 0.1 - 0.35 * i, GATE[1] - 1.2 - 1.3 * i], 1.0 + 0.45 * i, [0.16, 0.85, 0.78], (0.10 + 0.14 * lk) * (0.9 + 0.1 * Math.sin(t * 0.7 + i)), 0);
  };
};
})(typeof window !== 'undefined' ? window : globalThis);
