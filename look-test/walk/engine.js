// Clawdvania 2.5D engine: everything that isn't a particular level.
//
//   makeEngine(level) -> { newGame, step, build, frame, ... } for any level in CLAWDVANIA_LEVELS (see levels/).
//
// Sections, top to bottom: small maths; the level, read from its data; MOVEMENT (the game's TUNING in
// tiles, fixed 60 Hz step, collision with tiles, slabs and one-way bridges, the title/play/end modes);
// the CAMERA (in step(), after movement); MESHES and the WORLD BUILDER (terrain, banks, terraces,
// trees, grass, moss, rocks, bridges, the bench, lanterns and the cottage, from the level's data, cut
// into chunks for culling); CLAWD (his rig and procedural animation); GLOWS (wisps, fireflies, shafts);
// LOOKS (palettes blended along the walk) and FRAME (everything a renderer needs for one frame);
// SHADERS (GLSL ES 3.00, shared by the page and the offline renderer).
//
// It has no page or browser code: look-test/walk/page.js plays it with WebGL2, and the tools in
// look-test/ (walk-search.js, check-walk25d.js, render-walk25d.js) run the very same file in Node.
function makeEngine(LV) {
'use strict';
// ---------------------------------------------------------------------------
// small helpers
// ---------------------------------------------------------------------------
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mixv = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function h1(n) { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); }
function vn1(x, s) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h1(i + s * 101.7), h1(i + 1 + s * 101.7), u) * 2 - 1; }
function fbm1(x, s, o = 4) { let a = 0, m = .5, n = 0; for (let i = 0; i < o; i++) { a += m * vn1(x, s + i * 7.1); n += m; x *= 2.07; m *= .5; } return a / n; }

// 4x4 matrices, column-major like GL
function mul4(a, b) { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; }
function persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
function ortho(l, r, b, t, n, f) { return [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]; }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function lookAt(eye, at, up) {
  const z = norm(sub(eye, at)), x = norm(cross(up, z)), y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}
function inv4(m) {
  const a = m, o = new Array(16);
  o[0] = a[5] * a[10] * a[15] - a[5] * a[11] * a[14] - a[9] * a[6] * a[15] + a[9] * a[7] * a[14] + a[13] * a[6] * a[11] - a[13] * a[7] * a[10];
  o[4] = -a[4] * a[10] * a[15] + a[4] * a[11] * a[14] + a[8] * a[6] * a[15] - a[8] * a[7] * a[14] - a[12] * a[6] * a[11] + a[12] * a[7] * a[10];
  o[8] = a[4] * a[9] * a[15] - a[4] * a[11] * a[13] - a[8] * a[5] * a[15] + a[8] * a[7] * a[13] + a[12] * a[5] * a[11] - a[12] * a[7] * a[9];
  o[12] = -a[4] * a[9] * a[14] + a[4] * a[10] * a[13] + a[8] * a[5] * a[14] - a[8] * a[6] * a[13] - a[12] * a[5] * a[10] + a[12] * a[6] * a[9];
  o[1] = -a[1] * a[10] * a[15] + a[1] * a[11] * a[14] + a[9] * a[2] * a[15] - a[9] * a[3] * a[14] - a[13] * a[2] * a[11] + a[13] * a[3] * a[10];
  o[5] = a[0] * a[10] * a[15] - a[0] * a[11] * a[14] - a[8] * a[2] * a[15] + a[8] * a[3] * a[14] + a[12] * a[2] * a[11] - a[12] * a[3] * a[10];
  o[9] = -a[0] * a[9] * a[15] + a[0] * a[11] * a[13] + a[8] * a[1] * a[15] - a[8] * a[3] * a[13] - a[12] * a[1] * a[11] + a[12] * a[3] * a[9];
  o[13] = a[0] * a[9] * a[14] - a[0] * a[10] * a[13] - a[8] * a[1] * a[14] + a[8] * a[2] * a[13] + a[12] * a[1] * a[10] - a[12] * a[2] * a[9];
  o[2] = a[1] * a[6] * a[15] - a[1] * a[7] * a[14] - a[5] * a[2] * a[15] + a[5] * a[3] * a[14] + a[13] * a[2] * a[7] - a[13] * a[3] * a[6];
  o[6] = -a[0] * a[6] * a[15] + a[0] * a[7] * a[14] + a[4] * a[2] * a[15] - a[4] * a[3] * a[14] - a[12] * a[2] * a[7] + a[12] * a[3] * a[6];
  o[10] = a[0] * a[5] * a[15] - a[0] * a[7] * a[13] - a[4] * a[1] * a[15] + a[4] * a[3] * a[13] + a[12] * a[1] * a[7] - a[12] * a[3] * a[5];
  o[14] = -a[0] * a[5] * a[14] + a[0] * a[6] * a[13] + a[4] * a[1] * a[14] - a[4] * a[2] * a[13] - a[12] * a[1] * a[6] + a[12] * a[2] * a[5];
  o[3] = -a[1] * a[6] * a[11] + a[1] * a[7] * a[10] + a[5] * a[2] * a[11] - a[5] * a[3] * a[10] - a[9] * a[2] * a[7] + a[9] * a[3] * a[6];
  o[7] = a[0] * a[6] * a[11] - a[0] * a[7] * a[10] - a[4] * a[2] * a[11] + a[4] * a[3] * a[10] + a[8] * a[2] * a[7] - a[8] * a[3] * a[6];
  o[11] = -a[0] * a[5] * a[11] + a[0] * a[7] * a[9] + a[4] * a[1] * a[11] - a[4] * a[3] * a[9] - a[8] * a[1] * a[7] + a[8] * a[3] * a[5];
  o[15] = a[0] * a[5] * a[10] - a[0] * a[6] * a[9] - a[4] * a[1] * a[10] + a[4] * a[2] * a[9] + a[8] * a[1] * a[6] - a[8] * a[2] * a[5];
  let det = a[0] * o[0] + a[1] * o[4] + a[2] * o[8] + a[3] * o[12]; det = 1 / det;
  for (let i = 0; i < 16; i++) o[i] *= det;
  return o;
}
function xf(M, p) { const w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [(M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w, (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w, (M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14]) / w]; }

// ---------------------------------------------------------------------------
// the level, read from its data (see walk/levels/*.js): 1 unit = 1 tile of the 2D game. Clawd walks the
// plane z = 0; the walkway runs from z = ZB (back) to z = ZF (front), so its top shows as a band.
// ---------------------------------------------------------------------------
const W = LV.width, ZB = LV.zb, ZF = LV.zf;
const TOP = new Array(W).fill(0), KIND = new Array(W).fill('g');
for (const [x0, x1, top, kind] of LV.ground) for (let x = x0; x < x1; x++) { TOP[x] = top; KIND[x] = kind || 'g'; }
const SLABS = LV.slabs || [], PLANKS = LV.planks || [], WISPS = LV.exits || LV.own === undefined ? LV.wisps || [] : LV.wisps.slice(0, LV.own), START = LV.start;
const BENCH = LV.bench || null, HOUSE = LV.house || null, DOOR_X = LV.door === undefined ? Infinity : LV.door, LANTERNS = LV.lanterns || [];
//   house: { x, y, z }   the cottage where the walk ends (x is its door). With own: true the level builds it in decorate() and says where
//            things are: windows [[x, y, z], ...], smoke [x, y, z] (the chimney's top), inside (the z he walks to), lamp [x, y, z, reach, k]
const WINDOWS = HOUSE ? HOUSE.windows || [-1.15, 1.15].map((d) => [HOUSE.x + d, HOUSE.y + 1.2, HOUSE.z + 1.35]) : [];
const SHAFTS = LV.shafts || [], TREES_BACK = LV.treesBack || [];
// keys and locks (Hollow Knight's abilities and Dark Souls' shortcuts), as level data:
//   pickups: [{ x, y, ability }]   gives an ability (so far 'glide') when he touches it
//   gates:   [{ id, closed: [[x0, x1, y0, y1], ...], open: [...], lever: [x, y], kind }]   solid tiles while closed and
//            once open; touching the lever opens it for good (put the lever on the far side for a shortcut)
const PICKUPS = LV.pickups || [], GATES = LV.gates || [];
//   water:   [{ x0, x1, top }]   deep water from the ground up to top: without 'swim' it puts him back where he last
//            stood (like a pit); with it he sinks slowly and each jump press is a stroke up (out at the surface)
const WATER = LV.water || [];
const waterAt = (x, y) => { for (const w of WATER) if (x >= w.x0 && x < w.x1 && y < w.top) return w; return null; };
// rooms of one world (walk/world.js): a level played as a room of the world has
//   exits:   [{ id, x0, x1, y0, y1, to: [room, entry], door, rest, label }]   walking into the box (on Clawd's centre) leaves
//            the room; door: true needs Down while standing in it (or g.autoDoors); rest: true is the cottage door (he goes in
//            and the walk 'ends' for a rest) instead of leaving
//   entries: { id: [x, y, face] }   where he arrives (x is his centre)
const EXITS = LV.exits || [], ENTRIES = LV.entries || {};
//            needs: 'glide' keeps an exit shut until he has that ability, gate: 'grate' until that gate is open (the page shows
//            its lockedLabel instead). A gate can stand in two rooms under one id: opened in one, it's open in both
const exitAt = (P, doors, has) => { const cx = P.x + 14 / 32, cy = P.y + 10 / 32;
  for (const e of EXITS) if (cx >= e.x0 && cx < e.x1 && cy >= (e.y0 ?? -1e9) && cy < (e.y1 ?? 1e9) && (doors === undefined || !!e.door === doors) && (!has || ((!e.needs || has[e.needs]) && (!e.gate || OPEN[e.gate])))) return e; return null; };
let OPEN = {};                                               // the opened gates of the game being stepped (set in step())
// ghost paths: a slab or plank with needs: 'light' is there only once he has that ability (and drawn by the engine,
// faint before, glowing after); HAS is the abilities of the game being stepped (set in step())
let HAS = {};
// veils: curtains of dark that only the wisp dash goes through: [{ x0, x1, y0, y1 }], solid otherwise. Keep two free tiles on
// each side. DASHING is whether the game being stepped is in a dash (set in step())
// winds: [{ x0, x1, y0, y1, v }], columns of rising air: they carry him up while he glides, and hold him at the top
// bounces: [{ x0, x1, y }], springy mushroom caps: landing on one throws him up, twice as high as a jump
const WINDS = LV.winds || [], BOUNCES = LV.bounces || [];
const windAt = (x, y) => { for (const w of WINDS) if (x >= w.x0 && x < w.x1 && y >= w.y0 && y < w.y1) return w; return null; };
const VEILS = LV.veils || []; let DASHING = false;
const inVeil = (x, y, w, h) => { for (const v of VEILS) if (x + w > v.x0 && x < v.x1 && y + h > v.y0 && y < v.y1) return v; return null; };
const KILL_Y = LV.killY ?? Math.min(...TOP) - 4;                         // fall below this and he's put back where he last stood
// garden: [[x, y, z], ...], where each wisp he has brought home settles, in this order (g.home of them; the page counts them)
// The finale (g.finale: once every wisp is home, he sits on the bench over the valley): a light rises from each, and they stay
// in the sky as Clawd himself (g.stars)
const GARDEN = LV.garden || [];
const FIGURE = (() => { const P = [], line = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) P.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); };
  line(-1, 0.55, 1, 0.55, 14); line(1, 0.55, 1, -0.55, 8); line(1, -0.55, -1, -0.55, 14); line(-1, -0.55, -1, 0.55, 8);                  // the block
  for (const s of [-1, 1]) { line(s * 1.12, 0.12, s * 1.5, 0.12, 3); line(s * 1.5, 0.12, s * 1.5, -0.2, 3); line(s * 1.5, -0.2, s * 1.12, -0.2, 3); }   // his claws
  for (const x of [-0.72, -0.26, 0.26, 0.72]) line(x, -0.62, x * 1.06, -1.02, 5);                                                      // four legs
  for (const x of [-0.42, 0.42]) { line(x - 0.16, 0.24, x + 0.17, -0.09, 5); line(x - 0.16, -0.08, x + 0.10, 0.18, 4); }                     // and his eyes, crossed
  return P; })();
// regions: each has an id, an x range and its own feel (undergrowth, trees, grass, flowers, sound)
const REGIONS = LV.regions;
const regionAt = (x) => { for (const r of REGIONS) if (x < r.x1) return r; return REGIONS[REGIONS.length - 1]; };
const segAt = (x) => regionAt(x).id;
const growth = (x) => regionAt(x).growth ?? 1;
const vistaK = LV.vistaK || (() => 0);                       // where the back falls away into a view (0..1)
const blueAt = (x) => sstep(LV.lookBlend[0], LV.lookBlend[1], x);   // 0 = the first look, 1 = the second
// the solid rock that never changes, as one bit per tile (gates and ghost blocks are looked up as they stand now)
const GY0 = Math.floor(Math.min(...TOP)) - 2, GY1 = Math.ceil(Math.max(...TOP, ...SLABS.map((s) => s.y1))) + 1, GRID = new Uint8Array(W * (GY1 - GY0));
for (let cx = 0; cx < W; cx++) for (let cy = GY0; cy < GY1; cy++) if (cy < TOP[cx] || SLABS.some((s) => !s.needs && cx >= s.x0 && cx < s.x1 && cy >= s.y0 && cy < s.y1)) GRID[(cy - GY0) * W + cx] = 1;
const GHOSTS = SLABS.filter((s) => s.needs);
function solidAt(cx, cy) {
  if (cx < 0 || cx >= W) return true;
  if (cy < GY0) return true;
  if (cy < GY1 && GRID[(cy - GY0) * W + cx]) return true;
  for (const s of GHOSTS) if (HAS[s.needs] && cx >= s.x0 && cx < s.x1 && cy >= s.y0 && cy < s.y1) return true;
  if (!DASHING) for (const v of VEILS) if (cx >= v.x0 && cx < v.x1 && cy >= v.y0 && cy < v.y1) return true;
  for (const gt of GATES) for (const r of (OPEN[gt.id] ? gt.open : gt.closed) || []) if (cx >= r[0] && cx < r[1] && cy >= r[2] && cy < r[3]) return true;
  return false;
}
function plankAt(cx, cy) { for (const p of PLANKS) if (cx >= p.x0 && cx < p.x1 && cy === p.y - 1 && (!p.needs || HAS[p.needs])) return p; return null; }

// ---------------------------------------------------------------------------
// movement: the game's TUNING, in tiles (16 px = 1 tile)
// ---------------------------------------------------------------------------
const TU = {
  runMax: 140 / 16, accelTime: 0.10, airControl: 0.75, groundFriction: 1600 / 16, airFriction: 350 / 16,
  apex: 3.25, tApex: 0.32, fallMult: 1.7, jumpCut: 0.4, maxFall: 300 / 16,
  wallSlide: 40 / 16, wallJumpMult: 0.98, wallJumpVx: 155 / 16, wallLock: 0.13, wallCoyote: 0.09,
  airJumps: 1, airJumpMult: 0.86, coyote: 0.10, buffer: 0.12, w: 14 / 16, h: 10 / 16,
  dashSpeed: 23, dashTime: 0.15, dashRest: 0.26,   // the wisp dash: straight ahead, once in the air until he touches ground, a wall or water
  bounce: 1.5,
  glideFall: 2.0,   // with the leaf glide: hold jump after the double jump and he falls this slowly (tiles/s)
};
const GRAV = 2 * TU.apex / (TU.tApex * TU.tApex), JUMPV = 2 * TU.apex / TU.tApex, DT = 1 / 60;

function newGame(mode, at) {
  // at: { x, y, face } to start somewhere else than the level's start (x is Clawd's centre), e.g. a room's entry
  const g = {
    t: 0, count: 0, mode: mode || 'title', endT: 0, playT: 0, events: [],
    has: Object.assign({}, LV.startHas), opened: {},          // abilities he carries and gates he has opened: { id: { t } }
    p: { x: START[0], y: START[1], px: START[0], py: START[1], vx: 0, vy: 0, grounded: true, face: 1, coyote: 0, buffer: 0, air: TU.airJumps, dashT: 0, dashes: 1, dashRest: 0, dashBuf: 0, dashDir: 1,
      wall: 0, wallT: 0, lock: 0, phase: 0, land: 0, safeX: START[0], safeY: START[1], squash: 0, drop: 0, fallV: 0 },
    // Clawd's animation state, stepped with the simulation (see animate())
    a: { yaw: 0.55, legPh: 0, stride: 0, blink: 2.5, blinkT: 0, glance: 0, glanceT: 4, flip: -1, takeoff: -1, land: 0, landV: 0, sq: 0, sqV: 0,
      lean: 0, sit: 0, sitT: 0, sitting: false, idle: 0, cling: 0, run: 0, air: 0, wake: 0, glide: 0 },
    cam: { x: START[0] + 6, y: START[1] + 1, px: START[0] + 6, py: START[1] + 1, zoom: 1.75, pzoom: 1.75, dive: 0, pdive: 0, lift: 2.5, plift: 2.5, wet: 0, pwet: 0 },
    wisps: WISPS.map(([x, y]) => ({ x, y, got: -1 })),
    lanterns: LANTERNS.map((x) => ({ x, lit: -1 })),
    bursts: [], trail: [], sparks: [],
  };
  if (at) { const P = g.p, x = at.x - TU.w / 2; P.x = P.px = P.safeX = x; P.y = P.py = P.safeY = at.y; P.face = at.face || 1;
    Object.assign(g.cam, { x: at.x + 1.6 * P.face, px: at.x + 1.6 * P.face, y: at.y + 1.6, py: at.y + 1.6, zoom: 1, pzoom: 1, lift: 0, plift: 0 }); g.a.yaw = P.face > 0 ? 0.55 : Math.PI - 0.55; }
  return g;
}
// how far down he is, 0..1: the light and the haze turn; all the way in a cave (a level with cave: true)
const diveAt = (y) => (LV.cave ? 1 : sstep(3.5, -3.5, y));
// puts the camera somewhere at once (a cut, not a move)
function cameraTo(g, x, y) { const C = g.cam; x = clamp(x, 6.5, W - 6.5); Object.assign(C, { x, px: x, y, py: y, zoom: 1, pzoom: 1, lift: 0, plift: 0 }); C.dive = C.pdive = diveAt(g.p.y); C.wet = C.pwet = 0; }
// leaving the room (the page loads the next one) or, at the cottage door, going in to rest (the walk's 'end')
function leave(g, e) {
  g.exit = e;
  if (e.rest) { g.mode = 'end'; g.endT = 0; g.events.push({ k: 'end', rest: true }); }
  else { g.mode = 'exit'; g.events.push({ k: 'exit', id: e.id, to: e.to }); }
}
function overlaps(x, y, w, h) {
  for (let cx = Math.floor(x); cx <= Math.floor(x + w - 1e-6); cx++) for (let cy = Math.floor(y); cy <= Math.floor(y + h - 1e-6); cy++) if (solidAt(cx, cy)) return true;
  return false;
}
const onBench = (P) => !!BENCH && P.grounded && P.x + TU.w / 2 > BENCH.x0 && P.x + TU.w / 2 < BENCH.x1;
const onPlank = (P) => P.grounded && PLANKS.some((pl) => (!pl.needs || HAS[pl.needs]) && P.x + TU.w > pl.x0 && P.x < pl.x1 && Math.abs(P.y - pl.y) < 1e-3) && !overlaps(P.x, P.y - 0.05, TU.w, 0.05);
// is there something to stand on at x, at the height y (rock, or a log)?
const footing = (x, y) => { const cx = Math.floor(x), cy = Math.round(y); return Math.abs(cy - y) < 0.02 && (solidAt(cx, cy - 1) || !!plankAt(cx, cy - 1)) && !solidAt(cx, cy); };
const BLINK = 0.6;                                           // seconds: the picture dips, he is put back, the picture returns
function step(g, inp) {
  const P = g.p, A = g.a; g.t += DT; OPEN = g.opened; HAS = g.has; DASHING = P.dashT > 0;
  P.px = P.x; P.py = P.y; g.cam.px = g.cam.x; g.cam.py = g.cam.y; g.cam.pzoom = g.cam.zoom; g.cam.pdive = g.cam.dive; g.cam.plift = g.cam.lift; g.cam.pwet = g.cam.wet || 0;
  g.events.length = 0;
  if (g.blink > 0) {                                           // put back after a fall: nothing moves, and keys count again once the picture is back
    const was = g.blink; g.blink = Math.max(0, was - DT);
    if (was > BLINK / 2 && g.blink <= BLINK / 2) { P.x = P.px = P.safeX; P.y = P.py = P.safeY; P.vx = P.vy = 0; P.grounded = true; P.wet = null; P.swimming = P.gliding = false; P.wall = 0; P.air = TU.airJumps; P.buffer = P.coyote = 0; P.dashT = P.dashBuf = 0; P.dashes = 1; DASHING = false; P.footY = P.y; g.trail.length = 0; if (!g.bare) { cameraTo(g, P.x + TU.w / 2 + P.face * 1.6, P.y + 1.6); g.a.air = g.a.glide = 0; } }
    if (!g.bare) animate(g, 0);
    return;
  }
  // title: Clawd naps in the meadow until any key or click; the end: he walks in at the door by himself
  if (g.mode === 'title') {
    if (inp.start || inp.jumpPressed || inp.left || inp.right) { g.mode = 'play'; g.events.push({ k: 'start' }); A.wake = 1; inp = { left: false, right: false, jumpHeld: false, jumpPressed: false, mouseDir: 0 }; }
    else inp = { left: false, right: false, jumpHeld: false, jumpPressed: false, mouseDir: 0 };
  } else if (g.mode === 'end') {
    g.endT += DT;
    const cx = P.x + TU.w / 2, dx = (HOUSE && !g.finale ? HOUSE.x : cx) - cx;
    inp = { left: dx < -0.12, right: dx > 0.12, jumpHeld: false, jumpPressed: false, mouseDir: 0 };
    if (Math.abs(dx) < 0.3) inp.left = inp.right = false;
  } else if (g.mode === 'exit') {
    inp = { left: g.p.face < 0, right: g.p.face > 0, jumpHeld: false, jumpPressed: false, mouseDir: 0 };
    if (g.exit && g.exit.door) inp.left = inp.right = false;
  } else g.playT += DT;
  let dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0); if (!dir && inp.mouseDir) dir = inp.mouseDir;
  // sitting on the bench: any move or jump gets him up (that press doesn't jump)
  if (A.sitting) {
    if (dir || inp.jumpPressed) { A.sitting = false; A.sitT = 0; g.events.push({ k: 'stand' }); inp = Object.assign({}, inp, { jumpPressed: false }); }
    else { dir = 0; const to = clamp(P.x, BENCH.x0 + 0.45, BENCH.x1 - 0.45 - TU.w); P.x += clamp(to - P.x, -3 * DT, 3 * DT); }   // he shuffles in from the bench's end
  }
  if (P.lock > 0) { P.lock -= DT; dir = 0; }
  if (inp.jumpPressed) P.buffer = TU.buffer;
  // the wisp dash: a straight burst the way he's going (off a wall: away from it), and through veils
  P.dashRest = Math.max(0, P.dashRest - DT); P.dashBuf = inp.dashPressed && g.has.dash ? TU.buffer : P.dashBuf - DT;
  if (P.grounded || P.wall || P.swimming) P.dashes = 1;
  if (P.dashBuf > 0 && P.dashT <= 0 && P.dashRest <= 0 && P.dashes > 0 && g.mode === 'play') {
    P.dashDir = P.wall && !P.grounded ? -P.wall : dir || P.face; P.face = P.dashDir; P.dashT = TU.dashTime; P.dashBuf = 0; P.dashes--; P.wall = 0; P.wallT = 0; P.lock = 0; P.dashAt = g.t; DASHING = true;
    g.bursts.push({ x: P.x + TU.w / 2, y: P.y + 0.35, t: g.t, kind: 'dash', dir: P.dashDir }); g.events.push({ k: 'dash' });
  }
  const dashing = P.dashT > 0;
  // Down: drop through a log bridge, or sit on the bench
  const doorHere = g.mode === 'play' && P.grounded ? exitAt(P, true, g.has) : null;
  if (doorHere && (inp.downPressed || g.autoDoors || (doorHere.rest && g.autoRest))) leave(g, doorHere);
  else if (inp.downPressed && g.mode === 'play') {
    if (onBench(P)) { A.sitting = true; g.events.push({ k: 'sit' }); }
    else if (onPlank(P)) { P.drop = 0.22; P.grounded = false; P.coyote = 0; g.events.push({ k: 'drop' }); }
  }
  P.drop = Math.max(0, P.drop - DT);
  // swimming: in deep water with the swim ability, the jump press is a stroke and there's no clinging
  const wet = WATER.length ? waterAt(P.x + TU.w / 2, P.y + TU.h * 0.4) : null, swim = !!wet && !!g.has.swim && g.mode === 'play';
  if (swim) {
    P.air = TU.airJumps; P.wall = 0; P.wallT = 0;
    if (P.buffer > 0 && !P.grounded) {
      const atTop = P.y + TU.h > wet.top - 0.45;
      P.vy = atTop ? JUMPV * 0.85 : Math.min(5.2, Math.max(P.vy, 0) + 4.2); P.buffer = 0; P.coyote = 0; P.strokeT = g.t;
      g.bursts.push({ x: P.x + TU.w / 2, y: P.y + 0.3, t: g.t, kind: 'puff' }); g.events.push({ k: atTop ? 'jump' : 'stroke' });
    }
  }
  if (LV.sea && P.x > LV.sea.x0 && P.x < LV.sea.x1 && P.y >= LV.sea.top && P.y + P.vy * DT < LV.sea.top) { g.events.push({ k: 'splash' }); g.bursts.push({ x: P.x + TU.w / 2, y: LV.sea.top, t: g.t, kind: 'splash' }); }
  if (!!wet !== !!P.wet && WATER.length) { g.events.push({ k: 'splash' }); g.bursts.push({ x: P.x + TU.w / 2, y: (wet || P.wet).top, t: g.t, kind: 'splash' }); }
  P.wet = wet; P.swimming = swim;
  // horizontal
  const accel = TU.runMax / TU.accelTime * (P.grounded ? 1 : TU.airControl);
  if (dir) { P.vx = clamp(P.vx + dir * accel * DT, -TU.runMax, TU.runMax); P.face = dir; }
  else { const f = (P.grounded ? TU.groundFriction : TU.airFriction) * DT; P.vx = Math.abs(P.vx) <= f ? 0 : P.vx - Math.sign(P.vx) * f; }
  if (g.mode === 'end') P.vx = clamp(P.vx, -2.2, 2.2);      // he walks the last steps
  if (swim) P.vx = clamp(P.vx, -TU.runMax * 0.6, TU.runMax * 0.6);
  if (dashing) P.vx = P.dashDir * TU.dashSpeed;
  // wall cling: airborne, falling, holding into a wall
  const touchL = overlaps(P.x - 0.06, P.y + 0.05, 0.06, TU.h - 0.1), touchR = overlaps(P.x + TU.w, P.y + 0.05, 0.06, TU.h - 0.1);
  const into = (dir < 0 && touchL) ? -1 : (dir > 0 && touchR) ? 1 : 0;
  if (!P.grounded && into && P.vy <= 0 && !swim && !dashing) { P.wall = into; P.wallT = TU.wallCoyote; P.air = TU.airJumps; } else { P.wallT -= DT; if (P.wallT <= 0) P.wall = 0; }
  // jumps
  P.coyote = P.grounded ? TU.coyote : P.coyote - (dashing ? 0 : DT);
  if (P.buffer > 0 && !dashing) {
    if (P.coyote > 0) { P.vy = JUMPV; P.coyote = 0; P.buffer = 0; P.grounded = false; P.squash = 1; A.takeoff = g.t; g.events.push({ k: 'jump' }); }
    else if (P.wall && P.wallT > 0) { P.vy = JUMPV * TU.wallJumpMult; P.vx = -P.wall * TU.wallJumpVx; P.face = -P.wall; P.lock = TU.wallLock; P.wall = 0; P.wallT = 0; P.buffer = 0; A.takeoff = g.t; g.events.push({ k: 'kick' }); }
    else if (P.air > 0) { P.vy = JUMPV * TU.airJumpMult; P.air--; P.buffer = 0; P.squash = 1; A.flip = g.t; g.bursts.push({ x: P.x + TU.w / 2, y: P.y, t: g.t, kind: 'puff' }); g.events.push({ k: 'djump' }); }
  }
  if (!dashing) P.buffer -= DT;                                // a jump pressed during a dash comes right after it
  if (!inp.jumpHeld && P.held && P.vy > 0) P.vy *= TU.jumpCut;   // let go early: a shorter hop
  P.held = !!inp.jumpHeld;
  // gravity
  let gr = GRAV * (P.vy < 0 ? TU.fallMult : 1);
  if (swim) gr = GRAV * 0.12;                                  // he sinks slowly
  P.vy -= gr * DT;
  if (swim) P.vy = clamp(P.vy * 0.985, -2.2, JUMPV);
  if (P.wall && P.vy < -TU.wallSlide) P.vy = -TU.wallSlide;
  // the leaf glide: holding jump on the way down once the double jump is spent
  const wind = WINDS.length ? windAt(P.x + TU.w / 2, P.y) : null;
  const glide = !!g.has.glide && !P.grounded && !P.wall && (P.vy < 0 || (P.gliding && !!wind)) && P.air === 0 && inp.jumpHeld && g.mode === 'play';
  if (glide && wind) P.vy += (wind.v * Math.min(1, (wind.y1 - P.y) / 2.5) - P.vy) * 0.09 + gr * DT;
  else if (glide && P.vy < -TU.glideFall) P.vy = Math.max(P.vy * 0.82, -TU.glideFall);   // eases into the float in a few frames
  if (glide && !P.gliding) g.events.push({ k: 'glide' });
  P.gliding = glide;
  if (P.vy < -TU.maxFall) P.vy = -TU.maxFall;
  if (dashing) P.vy = 0;
  // move x
  P.x += P.vx * DT;
  if (overlaps(P.x, P.y, TU.w, TU.h)) {
    if (P.vx > 0) P.x = Math.floor(P.x + TU.w) - TU.w - 1e-4; else if (P.vx < 0) P.x = Math.floor(P.x) + 1 + 1e-4;
    P.vx = 0; if (dashing) { if (inVeil(P.x, P.y, TU.w, TU.h)) P.dashDir = -P.dashDir; else P.dashT = 0; }   // a wall ends a dash; inside a veil he comes back out
  }
  if (dashing) {
    const v = inVeil(P.x, P.y, TU.w, TU.h); P.dashT -= DT;
    if (v) { if (!g.veils || g.t - (g.veils[VEILS.indexOf(v)] ?? -9) > 0.6) g.events.push({ k: 'veil', open: true }); (g.veils = g.veils || {})[VEILS.indexOf(v)] = g.t; if (P.dashT <= 0) P.dashT = 1e-3; }   // never left standing inside one
    if (P.dashT <= 0) { P.dashT = 0; P.vx = clamp(P.vx, -TU.runMax, TU.runMax); P.dashRest = TU.dashRest; }
    DASHING = P.dashT > 0;
  } else if (VEILS.length && !g.bare && dir) {                  // pushing against one
    const v = inVeil(P.x + dir * 0.1, P.y + 0.05, TU.w, TU.h - 0.1); if (v && !(g.t - g.veilTouch < 6)) { g.veilTouch = g.t; g.events.push({ k: 'veil', open: false }); }
  }
  // move y (with one-way planks, which Down drops through)
  const oldY = P.y, vyIn = P.vy; P.y += P.vy * DT; const wasGrounded = P.grounded; P.grounded = false;
  if (overlaps(P.x, P.y, TU.w, TU.h)) {
    if (P.vy < 0) { P.y = Math.floor(P.y) + 1; P.grounded = true; } else P.y = Math.floor(P.y + TU.h) - TU.h - 1e-4;
    P.vy = 0;
  } else if (P.vy <= 0 && P.drop <= 0) {
    for (let i = 0; i < BOUNCES.length; i++) { const b = BOUNCES[i]; if (P.x + TU.w > b.x0 && P.x < b.x1 && oldY >= b.y - 1e-4 && P.y < b.y) { P.y = b.y; P.vy = JUMPV * TU.bounce; P.air = TU.airJumps; P.dashes = 1; P.buffer = 0; P.held = false; P.gliding = false; P.footY = b.y; A.sqV += 7; A.takeoff = g.t; (g.sprung = g.sprung || {})[i] = g.t; g.bursts.push({ x: P.x + TU.w / 2, y: P.y, t: g.t, kind: 'puff' }); g.events.push({ k: 'bounce' }); break; } }
    for (const pl of PLANKS) if ((!pl.needs || HAS[pl.needs]) && P.x + TU.w > pl.x0 && P.x < pl.x1 && oldY >= pl.y - 1e-4 && P.y < pl.y) { P.y = pl.y; P.vy = 0; P.grounded = true; }
  }
  if (P.grounded) {
    P.air = TU.airJumps;
    if (!wasGrounded) { P.land = 1; A.land = g.t; A.landV = -vyIn; A.sqV -= Math.min(9, -vyIn * 0.55); if (oldY - P.y > 0) g.bursts.push({ x: P.x + TU.w / 2, y: P.y, t: g.t, kind: 'dust' }); g.events.push({ k: 'land', v: -vyIn }); }
    P.footY = P.y;
    // where a fall puts him back: the last place with footing on both sides of him, so he doesn't come back teetering on the
    // lip he fell off (a ledge too narrow for that counts once he's well away from the last one); never under water he can't swim in
    if (!(WATER.length && !g.has.swim && waterAt(P.x + TU.w / 2, P.y + 0.15)) && (Math.abs(P.safeY - P.y) > 0.5 || Math.abs(P.safeX - P.x) > 3 || (footing(P.x - 0.7, P.y) && footing(P.x + TU.w + 0.7, P.y)))) { P.safeX = P.x; P.safeY = P.y; }
  }
  P.land = Math.max(0, P.land - DT * 5); P.squash = Math.max(0, P.squash - DT * 5);
  // a pit, or deep water he can't swim in yet: a blink, and he's back where he last stood firm
  if (P.y < KILL_Y || (WATER.length && !g.has.swim && g.mode === 'play' && waterAt(P.x + TU.w / 2, P.y + 0.15))) { g.blink = BLINK; g.events.push({ k: 'fall', x: P.x, y: P.footY ?? P.safeY }); }
  P.phase += Math.abs(P.vx) * DT * 2.2;
  // wisps join Clawd and circle him
  for (const w of g.wisps) if (w.got < 0 && !w.gone && Math.abs(w.x - (P.x + TU.w / 2)) < 0.8 && Math.abs(w.y - (P.y + TU.h / 2)) < 0.9) {
    w.got = g.t; g.count++; g.bursts.push({ x: w.x, y: w.y, t: g.t, kind: 'wisp' }); g.events.push({ k: 'wisp', n: g.count, i: g.wisps.indexOf(w) });
  }
  if (!g.bare) {                                               // g.bare: the search (walk-search.js) needs only the physics
  // lanterns light as he passes, with a spark from his light
  for (const l of g.lanterns) if (l.lit < 0 && Math.abs(l.x - (P.x + TU.w / 2)) < 2.6) { l.lit = g.t; g.sparks.push({ x0: P.x + TU.w / 2, y0: P.y + 0.6, x1: l.x, y1: TOP[Math.floor(l.x)] + 1.25, z1: -3.6, t: g.t }); g.events.push({ k: 'lantern' }); }
  g.sparks = g.sparks.filter((s) => g.t - s.t < 1.2);
  g.bursts = g.bursts.filter((b) => g.t - b.t < 1.2);
  if ((Math.abs(P.vx) > 3 || !P.grounded) && Math.round(g.t * 60) % 2 === 0) g.trail.push([P.x + TU.w / 2, P.y, g.t]);
  while (g.trail.length && g.t - g.trail[0][2] > 0.45) g.trail.shift();
  } else if (g.bursts.length > 40) g.bursts.length = 0;
  // abilities to pick up; levers that open gates for good
  const pcx = P.x + TU.w / 2, pcy = P.y + TU.h / 2;
  for (const pk of PICKUPS) if (!g.has[pk.ability] && Math.abs(pk.x - pcx) < 0.9 && Math.abs(pk.y - pcy) < 1.1) {
    g.has[pk.ability] = { t: g.t }; g.bursts.push({ x: pk.x, y: pk.y, t: g.t, kind: 'wisp' }); g.events.push({ k: 'ability', a: pk.ability });
  }
  for (const gt of GATES) if (gt.lever && !g.opened[gt.id] && Math.abs(gt.lever[0] - pcx) < 0.9 && Math.abs(gt.lever[1] - pcy) < 1.2) {
    g.opened[gt.id] = { t: g.t }; g.events.push({ k: 'gate', id: gt.id });
  }
  // the door ends the walk (a level can say otherwise, e.g. "back at the door with the gate open")
  if (g.mode === 'play' && P.grounded && (LV.endWhen ? LV.endWhen(g, P, TU) : P.x + TU.w / 2 > DOOR_X)) { g.mode = 'end'; g.endT = 0; g.events.push({ k: 'end' }); }
  if (g.mode === 'play' && EXITS.length) { const e = exitAt(P, false, g.has); if (e) leave(g, e); }
  if (g.bare) return;
  animate(g, dir);
  // camera: a lead in the facing direction; rises about half as much as a jump (more once he's well above his footing),
  // pulls back at the bench, pushes in at the door, wide on the title card. On the way down it goes ahead of him, further the
  // longer he falls or glides, so where he will land is in view; and it hurries when he gets away from it. Holding Down
  // while he stands still looks over the edge.
  const C = g.cam, ref = P.footY ?? P.safeY, below = ref - P.y;
  g.peek = inp.downHeld && P.grounded && !A.sitting && g.mode === 'play' && Math.abs(P.vx) < 0.5 ? (g.peek || 0) + DT : 0;
  const look = (P.grounded || P.wall ? 0 : sstep(0.8, 6, below) * (P.gliding ? 3.4 : 4.6)) + sstep(0.35, 0.7, g.peek) * 4.2;
  let fy;
  if (P.grounded || P.wall || below > 0.8) fy = P.y + 1.6 - look;
  else { const up = Math.max(0, P.y - ref); fy = ref + 1.6 + 0.45 * up + 0.45 * Math.max(0, up - 2.6); }
  const lead = A.sitting ? 0 : g.mode === 'title' ? 3 : P.face * 1.6 + P.vx * (P.gliding ? 0.3 : 0.12);
  const fx = P.x + TU.w / 2 + lead;
  const dx = fx - C.x; if (Math.abs(dx) > 0.6) C.x += (dx - Math.sign(dx) * 0.6) * 0.09;
  const ey = fy - C.y, falling = !P.grounded && !P.wall && below > 0.8;
  C.y += ey * Math.min(0.3, (P.grounded ? 0.06 : falling ? 0.085 : 0.05) + 0.05 * Math.max(0, Math.abs(ey) - 1.5));
  C.x = clamp(C.x, 6.5, W - 6.5);
  if (g.finale && g.mode === 'end') C.y += (P.y + 1.6 + 3 * sstep(1.2, 7, g.endT) - C.y) * 0.05;   // he looks up, and so do we
  const zoomT = g.finale && g.mode === 'end' ? 1.9 : g.mode === 'title' ? 1.75 : A.sitting ? 1.9 : g.mode === 'end' ? 0.82 : 1 + 0.16 * sstep(3, 12, falling ? below : 0);   // a long way down: a wider view
  C.zoom += (zoomT - C.zoom) * (A.sitting ? 0.012 : g.mode === 'end' ? 0.01 : 0.03);
  C.lift += ((g.mode === 'title' ? 2.5 : A.sitting ? 3.2 : 0) - C.lift) * 0.02;
  C.dive += (diveAt(P.y) - C.dive) * 0.04;
  C.wet = (C.wet || 0) + ((P.swimming && P.wet && P.y + TU.h < P.wet.top ? 1 : 0) - (C.wet || 0)) * 0.08;   // under water: the look turns
}

// ---------------------------------------------------------------------------
// meshes: 11 floats a vertex: position, normal, colour, material, extra
// materials: 0 stone, 1 ground (extra: how trodden), 2 wood, 3 foliage, 4 Clawd, 5 grass blade, 6 glowing, 7 far land,
//            8 roof tiles, 9 plaster, 10 bark, 11 mushroom cap, 12 leaf card, 13 moss, 14 stream, 15 flower, 16 water, 17 veil, 18 glass
// a point's share of lamp light that was worked out ahead (0..1, see lamplit()) rides on its material number, as LAMP_K of it
// ---------------------------------------------------------------------------
const VS = 11, LAMP_K = 0.45;
const lamplit = (m, k) => m + LAMP_K * Math.max(0, Math.min(1, k));
function Mesh() { return { v: [], i: [] }; }
function vtx(M, p, n, c, m, e) { M.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m, e); return M.v.length / VS - 1; }
function quad(M, a, b, c, d, n, col, m, e) { const i = vtx(M, a, n, col, m, e), j = vtx(M, b, n, col, m, e), k = vtx(M, c, n, col, m, e), l = vtx(M, d, n, col, m, e); M.i.push(i, j, k, i, k, l); }
function tri(M, a, b, c, col, m, e, n) { n = n || norm(cross(sub(b, a), sub(c, a))); const i = vtx(M, a, n, col, m, e), j = vtx(M, b, n, col, m, e), k = vtx(M, c, n, col, m, e); M.i.push(i, j, k); }
// axis-aligned box; faces: string of the faces to make (t b f k l r = top bottom front back left right)
function box(M, x0, y0, z0, x1, y1, z1, col, m, e, faces = 'tbfklr') {
  if (faces.includes('t')) quad(M, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], col, m, e);
  if (faces.includes('b')) quad(M, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], col, m, e);
  if (faces.includes('f')) quad(M, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col, m, e);
  if (faces.includes('k')) quad(M, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], col, m, e);
  if (faces.includes('l')) quad(M, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col, m, e);
  if (faces.includes('r')) quad(M, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], col, m, e);
}
// a box turned about its own vertical axis and centred on c
function obox(M, c, sx, sy, sz, yaw, col, m, e, roll = 0) {
  const cy = Math.cos(yaw), sy_ = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll);
  const R = (p) => { let [x, y, z] = p; [x, y] = [x * cr - y * sr, x * sr + y * cr]; return [c[0] + x * cy + z * sy_, c[1] + y, c[2] - x * sy_ + z * cy]; };
  const Rn = (n) => { let [x, y, z] = n; [x, y] = [x * cr - y * sr, x * sr + y * cr]; return [x * cy + z * sy_, y, -x * sy_ + z * cy]; };
  const hx = sx / 2, hy = sy / 2, hz = sz / 2;
  const F = [[[0, 1, 0], [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]]], [[0, -1, 0], [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]]],
    [[0, 0, 1], [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]]], [[0, 0, -1], [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]]],
    [[-1, 0, 0], [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]]], [[1, 0, 0], [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]]]];
  for (const [n, ps] of F) quad(M, ...ps.map(R), Rn(n), col, m, e);
}
// a lumpy ball (low-poly, smooth normals) for bushes, tree crowns, rocks
function blob(M, c, r, sy, seed, col, m, rows = 6, cols = 9, lump = 0.22) {
  const R = rng(seed), ph = [R() * 9, R() * 9, R() * 9], base = M.v.length / VS;
  const pt = (i, j) => { const th = i / rows * Math.PI, ps = j / cols * Math.PI * 2; const d = [Math.sin(th) * Math.cos(ps), Math.cos(th), Math.sin(th) * Math.sin(ps)];
    const k = 1 + lump * (Math.sin(d[0] * 3 + ph[0]) * Math.sin(d[1] * 3.3 + ph[1]) * Math.sin(d[2] * 2.7 + ph[2])); return [d, k]; };
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const [d, k] = pt(i, j); vtx(M, [c[0] + d[0] * r * k, c[1] + d[1] * r * sy * k, c[2] + d[2] * r * k], d, col.map((x) => x * (0.85 + 0.3 * R())), m, 1); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = base + i * (cols + 1) + j, b = a + cols + 1; M.i.push(a, b, a + 1, a + 1, b, b + 1); }
}
function packMesh(M) { return { v: new Float32Array(M.v), i: new Uint32Array(M.i) }; }

// ---------------------------------------------------------------------------
// colours (the light and the look do the rest)
// ---------------------------------------------------------------------------
const C = {
  rock: [0.46, 0.42, 0.46], earth: [0.36, 0.26, 0.24], wood: [0.46, 0.31, 0.22], woodDark: [0.33, 0.22, 0.17],
  bark: [0.40, 0.30, 0.28], barkDark: [0.30, 0.23, 0.24], leaf: [0.36, 0.50, 0.22], leafDeep: [0.22, 0.36, 0.20], leafWarm: [0.55, 0.50, 0.20], leafCool: [0.24, 0.42, 0.30], capTeal: [0.25, 0.85, 0.80],
  grass: [0.60, 0.72, 0.26], plaster: [0.80, 0.72, 0.62], roof: [0.46, 0.27, 0.27], clawd: [0.88, 0.48, 0.34], eye: [0.08, 0.05, 0.07],
  cap: [0.98, 0.46, 0.16], stem: [0.85, 0.78, 0.66], moss: [0.62, 0.74, 0.20], mossDeep: [0.36, 0.50, 0.16], fern: [0.30, 0.42, 0.18], far1: [0.30, 0.40, 0.30], far2: [0.36, 0.40, 0.40], far3: [0.44, 0.42, 0.50],
};
// a mass of rock for a level's cliffs, walls and overhangs (the cliff and cave kit): one weathered block whose layers
// step in and out, with a mossy top and roots under any overhang. It stays true to its rectangle near Clawd's line (within
// a tenth of a tile), so what he stands on and clings to is where it looks; the front face is free to be rough.
// Keep z1 at or below 1.2 so the face never thins in the see-through around Clawd.
//   opts: roots: false, col, wet: y (below it the rock is dark and slick, for the sea), under: false (no underside)
function rockMass(M, x0, x1, y0, y1, z0, z1, seed, lo, opts = {}) {
  const R = rng(seed), rock = opts.col || C.rock, wide = x1 - x0, tall = y1 - y0, mid = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], half = [wide / 2, tall / 2, (z1 - z0) / 2];
  const layer = (x, y, z) => { const w = y + 0.55 * fbm1(x * 0.22 + z * 0.3, seed) + 0.2 * fbm1(x * 1.1 - z, seed + 3), l = Math.floor(w / 1.15); return [l, w / 1.15 - l]; };
  // a point of the plain block, pushed in along a normal that turns smoothly round its edges, so the faces meet without gaps
  const push = (p) => {
    const q = p.map((v, i) => clamp((v - mid[i]) / Math.max(half[i], 0.01), -1, 1)), far = Math.max(0, 1 - half[0]);
    const n = norm(q.map((v) => Math.sign(v) * Math.pow(Math.abs(v), 10)));
    const [l, f] = layer(...p), step = h1(l * 1.7 + seed), seam = 1 - sstep(0, 0.16, Math.min(f, 1 - f));
    const lump = fbm1(p[0] * 0.8 + p[1] * 1.4 + seed, 5) * 0.5 + fbm1(p[2] * 0.9 - p[1] * 0.8 + p[0] * 0.45, seed + 9) * 0.5;
    const near = 1 - sstep(0.7, 1.15, Math.abs(p[2] + 0.1)), soft = Math.max(Math.abs(n[0]), Math.abs(n[1])) > 0.5 ? near : 0;   // near his line, on the sides and the top and the underside: hardly at all
    const d = lerp(0.12 + 0.42 * step + 0.22 * seam + 0.3 * lump, 0.05 * step + 0.05 * seam, soft) * (1 - 0.6 * far);
    return { p: [p[0] - n[0] * d, p[1] - Math.max(n[1], 0) * d * (soft || 0.35) - Math.min(n[1], 0) * d, p[2] - n[2] * d], tone: (0.58 + 0.34 * step) * (1 - 0.35 * seam) };
  };
  const cell = (opts.cell || 0.36) * (lo ? 2 : 1), face = (o, u, v, nu, nv) => {
    const base = M.v.length / VS, P = [], N = [], T = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const s = i / nu, t = j / nv, r = push([0, 1, 2].map((k) => o[k] + u[k] * s + v[k] * t)); P.push(r.p); N.push([0, 0, 0]); T.push(r.tone); }
    const at = (i, j) => j * (nu + 1) + i, I = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (const [p, q, r] of [[at(i, j), at(i + 1, j), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i, j + 1)]]) { const n = cross(sub(P[q], P[p]), sub(P[r], P[p])); for (const k of [p, q, r]) for (let x = 0; x < 3; x++) N[k][x] += n[x]; I.push(p, q, r); }
    P.forEach((p, k) => { const slick = opts.wet !== undefined ? sstep(opts.wet + 1.2, opts.wet - 0.4, p[1]) : 0; vtx(M, p, norm(N[k]), rock.map((c, i) => c * T[k] * lerp(1, [0.4, 0.5, 0.58][i], slick)), 0, 1); });
    for (const k of I) M.i.push(base + k);
  };
  const nx = Math.max(2, Math.round(wide / cell)), ny = Math.max(2, Math.round(tall / cell)), nz = Math.max(4, Math.round((z1 - z0) / cell / 1.3));
  face([x0, y0, z1], [wide, 0, 0], [0, tall, 0], nx, ny);                                       // front
  face([x0, y0, z0], [0, 0, z1 - z0], [0, tall, 0], nz, ny); face([x1, y0, z1], [0, 0, z0 - z1], [0, tall, 0], nz, ny);   // the sides
  face([x0, y1, z1], [wide, 0, 0], [0, 0, z0 - z1], nx, nz);                                    // the top
  if (opts.under !== false) face([x0, y0, z0], [wide, 0, 0], [0, 0, z1 - z0], nx, nz);          // the underside
  for (let i = 0; !opts.bare && i < Math.round(wide * tall / (lo ? 40 : 16)); i++) {                          // ferns and tufts in the cracks of the face
    const x = x0 + 0.5 + R() * Math.max(0, wide - 1), y = y0 + 0.8 + R() * Math.max(0, tall - 1.6), z = z1 - 0.35;
    if (opts.wet !== undefined && y < opts.wet + 1.5) continue;
    for (let k = 0; k < 5; k++) { const a2 = (k / 4 - 0.5) * 2.2, uu = norm([Math.sin(a2) * 0.9, 0.3 + 0.4 * R(), 0.6]); card(M, [x, y, z], norm(cross(uu, [0, 0, 1])), uu, 0.16 + R() * 0.08, 0.5 + R() * 0.45, [0, 0.6, 0.8], C.fern.map((v) => v * (0.8 + 0.4 * R())), 2); }
  }
  if (opts.bare) return;
  for (let x = x0 + 0.3; x < x1; x += 1.1 + R() * 0.8) if (R() < 0.75) mossPad(M, [x, y1 - 0.06, z1 - 0.5 + R() * 0.15], 0.5 + R() * 0.4, 0.3, seed + 400 + Math.round(x * 10));   // the lip
  for (let k = 0; k < Math.round(wide * 1.3); k++) mossPad(M, [x0 + 0.4 + R() * (wide - 0.8), y1 - 0.03, z0 + 0.6 + R() * (z1 - z0 - 1)], 0.4 + R() * 0.4, 0.35, seed + 600 + k);
  if (opts.roots !== false) for (let k = 0; k < Math.round(wide * (lo ? 1 : 2)); k++) {   // roots hanging from the underside
    const x = x0 + 0.3 + R() * (wide - 0.6), z = z0 + 0.5 + R() * (z1 - z0 - 0.6), len = 0.5 + R() * 2.2, pts = [], rads = [];
    for (let u = 0; u <= 6; u++) { const t = u / 6; pts.push([x + Math.sin(t * 3 + k) * 0.15, y0 - 0.05 - t * len, z]); rads.push(0.045 * (1 - t * 0.6)); }
    tube(M, pts, rads, 4, C.barkDark, 10, 0);
  }
}
// the back of a cave: one wide sheet of layered rock, deeper between its ribs
function caveWall(M, x0, x1, y0, y1, z, seed, lo, col) {
  const cw = lo ? 1.3 : 0.75, nx = Math.max(2, Math.round((x1 - x0) / cw)), ny = Math.max(2, Math.round((y1 - y0) / cw)), base = M.v.length / VS, P = [], N = [], T = []; col = col || C.rock;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), y = lerp(y0, y1, j / ny), w = (y + 0.9 * fbm1(x * 0.14, seed) + 0.25 * fbm1(x * 0.8, seed + 3)) / 1.6, l = Math.floor(w), f = w - l, st = h1(l * 1.7 + seed), seam = 1 - sstep(0, 0.2, Math.min(f, 1 - f));
    const rib = fbm1(x * 0.23 + Math.sin(y * 0.18 + seed) * 0.5, seed + 11), d = 1.1 * rib + 0.55 * st - 0.35 * seam + 0.5 * fbm1(x * 0.7 + y * 0.5, seed + 17);
    P.push([x + 0.2 * fbm1(y * 0.9 + x, seed + 5), y, z + d]); N.push([0, 0, 0]); T.push((0.55 + 0.3 * st) * (1 - 0.35 * seam) * (0.75 + 0.35 * rib)); }
  const I = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = j * (nx + 1) + i, q = p + nx + 1; for (const tr of [[p, p + 1, q + 1], [p, q + 1, q]]) { const nn = cross(sub(P[tr[1]], P[tr[0]]), sub(P[tr[2]], P[tr[0]])); for (const k of tr) { for (let c = 0; c < 3; c++) N[k][c] += nn[c]; I.push(k); } } }
  P.forEach((p, k) => vtx(M, p, norm(N[k]), col.map((c) => c * T[k]), 0, 1)); for (const k of I) M.i.push(base + k);
}
// a cluster of n crystals growing from [x, y, z] along up (a unit vector), the longest s tiles long; they glow (k)
function crystals(M, x, y, z, up, s, n, seed, col, k = 0.55) {
  const R = rng(seed), sd = norm(cross(up, [0, 0, 1])), fw = norm(cross(sd, up));
  for (let i = 0; i < n; i++) { const a = R() * 6.283, t = i ? 0.25 + R() * 0.45 : 0.08, d = norm([0, 1, 2].map((c) => up[c] + (sd[c] * Math.cos(a) + fw[c] * Math.sin(a)) * t)), len = s * (i ? 0.35 + 0.5 * R() : 1), r = len * (0.10 + 0.05 * R());
    const u = norm(cross(d, [0.3, 0.2, 1])), v = cross(d, u), o = [x + (R() - 0.5) * s * 0.4, y, z + (R() - 0.5) * s * 0.3], ring = (h, rr) => Array.from({ length: 6 }, (_, j) => { const b = j / 6 * 6.283; return [0, 1, 2].map((c) => o[c] + d[c] * h + (u[c] * Math.cos(b) + v[c] * Math.sin(b)) * rr); });
    const A = ring(-0.1, r), B = ring(len * 0.78, r * 0.86), tip = [0, 1, 2].map((c) => o[c] + d[c] * len);
    for (let j = 0; j < 6; j++) { const j2 = (j + 1) % 6, b = (j + 0.5) / 6 * 6.283, nn = [0, 1, 2].map((c) => u[c] * Math.cos(b) + v[c] * Math.sin(b)), sh = 0.45 + 0.55 * Math.abs(Math.cos(b * 1.5 + i));
      quad(M, A[j], A[j2], B[j2], B[j], nn, col.map((c) => c * sh * 0.8), 6, k); tri(M, B[j], B[j2], tip, col.map((c) => Math.min(1, c * (sh * 0.7 + 0.5))), 6, k, nn); } }
}
// a crag: a free-standing rock from y0 up to y1, layered like the cliffs and narrower as it rises (down, for y1 < y0)
function crag(M, x, z, y0, y1, r, seed, lo, opts = {}) {
  const R = rng(seed), H = Math.abs(y1 - y0), up = Math.sign(y1 - y0), n = lo ? 9 : 16, m = Math.max(4, Math.round(H / (lo ? 0.7 : 0.38))), base = M.v.length / VS, col = opts.col || C.rock, ph = R() * 50, lean = [(R() - 0.5) * r * 0.9, (R() - 0.5) * r * 0.5], tip = opts.tip === undefined ? 0.34 : opts.tip, P = [], N = [], T = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, a = i / n * Math.PI * 2, y = y0 + up * t * H, ca = Math.cos(a), sa = Math.sin(a);
    const w = y / 1.15 + 0.35 * fbm1(ca * 1.3 + sa * 0.9 + ph, seed), l = Math.floor(w), f = w - l, st = h1(l * 1.7 + seed), seam = 1 - sstep(0, 0.18, Math.min(f, 1 - f));
    const rr = r * lerp(1, tip, Math.pow(t, 0.8)) * (0.86 + 0.28 * st - 0.10 * seam + 0.30 * fbm1(ca * 1.9 + ph, 7 + l * 0.6) * (0.6 + 0.4 * sa)) * (j === m ? 0.05 : 1), top = j === m ? 0.12 * r * up : 0;
    P.push([x + ca * rr + lean[0] * t, y + top, z + sa * rr * 0.85 + lean[1] * t]); N.push([0, 0, 0]); T.push((0.6 + 0.35 * st) * (1 - 0.35 * seam)); }
  const I = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i, q = p + n + 1; for (const tr of up > 0 ? [[p, q, p + 1], [p + 1, q, q + 1]] : [[p, p + 1, q], [p + 1, q + 1, q]]) { const nn = cross(sub(P[tr[1]], P[tr[0]]), sub(P[tr[2]], P[tr[0]])); for (const k of tr) { for (let c = 0; c < 3; c++) N[k][c] += nn[c]; I.push(k); } } }
  for (let j = 0; j <= m; j++) { const p = j * (n + 1), q = p + n; for (let c = 0; c < 3; c++) N[p][c] = N[q][c] = N[p][c] + N[q][c]; }
  P.forEach((p, k) => { const slick = opts.wet !== undefined ? sstep(opts.wet + 1.2, opts.wet - 0.4, p[1]) : 0; vtx(M, p, norm(N[k]), col.map((c, i) => c * T[k] * lerp(1, [0.4, 0.5, 0.58][i], slick)), 0, 1); });
  for (const k of I) M.i.push(base + k);
}
// a sheet of water at the height y: a calm lake (sea: 0) or a rough sea (sea: 1). It moves in the shader (material 16).
// foam(x, z), 0..1, says where it breaks white: near rocks and shores
function waterSheet(M, x0, x1, zs, y, sea, foam, stepX) {
  const base = M.v.length / VS, xs = []; for (let x = x0; x < x1 - 1e-6; x += stepX || 0.6) xs.push(x); xs.push(x1);
  for (const z of zs) for (const x of xs) vtx(M, [x, y, z], [0, 1, 0], [foam ? clamp(foam(x, z), 0, 1) : 0, 0, 0], 16, sea);
  const nx = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const p = base + j * nx + i, q = p + nx; M.i.push(p, q, p + 1, p + 1, q, q + 1); }
}
// a tube along a path, with a radius at each point: trunks, branches, roots and vines
function tube(M, pts, rads, sides, col, m, e = 0) {
  const base = M.v.length / VS;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = norm(sub(b, a));
    const up = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = norm(cross(t, up)), v = cross(u, t);
    for (let j = 0; j <= sides; j++) {
      const an = j / sides * Math.PI * 2, n = [u[0] * Math.cos(an) + v[0] * Math.sin(an), u[1] * Math.cos(an) + v[1] * Math.sin(an), u[2] * Math.cos(an) + v[2] * Math.sin(an)];
      vtx(M, [pts[i][0] + n[0] * rads[i], pts[i][1] + n[1] * rads[i], pts[i][2] + n[2] * rads[i]], n, col, m, e);
    }
  }
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) { const a = base + i * (sides + 1) + j, b = a + sides + 1; M.i.push(a, b, a + 1, a + 1, b, b + 1); }
}
// a lumpy ellipsoid; flat > 0 squashes the top flat (for platforms you stand on)
function ell(M, c, rx, ry, rz, seed, col, m, rows = 8, cols = 12, lump = 0.18, flat = 0) {
  const R = rng(seed), ph = [R() * 9, R() * 9, R() * 9], base = M.v.length / VS;
  const P = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const th = i / rows * Math.PI, ps = j / cols * Math.PI * 2, d = [Math.sin(th) * Math.cos(ps), Math.cos(th), Math.sin(th) * Math.sin(ps)];
    const k = 1 + lump * Math.sin(d[0] * 3 + ph[0]) * Math.sin(d[1] * 3.3 + ph[1]) * Math.sin(d[2] * 2.7 + ph[2]);
    let y = d[1] * ry * k; if (flat && y > 0) y *= 1 - flat;
    P.push([c[0] + d[0] * rx * k, c[1] + y, c[2] + d[2] * rz * k]);
  }
  const N = P.map(() => [0, 0, 0]);
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + cols + 1;
    for (const [p, q, r] of [[a, b, a + 1], [a + 1, b, b + 1]]) { const n = cross(sub(P[q], P[p]), sub(P[r], P[p])); for (const k of [p, q, r]) for (let x = 0; x < 3; x++) N[k][x] += n[x]; }
  }
  for (let k = 0; k < P.length; k++) { const n = norm(N[k]); vtx(M, P[k], n[1] === 0 && n[0] === 0 && n[2] === 0 ? [0, 1, 0] : n, col.map((x) => x * (0.9 + 0.2 * R())), m, 0); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = base + i * (cols + 1) + j, b = a + cols + 1; M.i.push(a, b, a + 1, a + 1, b, b + 1); }
}
// a leaf card: a quad whose shape the shader cuts out (shape 0 leaf, 1 grass blade, 2 fern frond).
// The corner number rides in the extra slot (corner + 4 * shape), and the normal is whatever the
// caller gives, usually the direction out of the clump, so a clump of cards shades like a soft ball.
function card(M, c, r, u, w, h, n, col, shape = 0, m = 12) {
  const p = (a, b) => [c[0] + r[0] * a * w + u[0] * b * h, c[1] + r[1] * a * w + u[1] * b * h, c[2] + r[2] * a * w + u[2] * b * h];
  const e = shape * 4, i = vtx(M, p(-0.5, 0), n, col, m, e), j = vtx(M, p(0.5, 0), n, col, m, e + 1), k = vtx(M, p(0.5, 1), n, col, m, e + 2), l = vtx(M, p(-0.5, 1), n, col, m, e + 3);
  M.i.push(i, j, k, i, k, l);
}
const rdir = (R) => { const z = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - z * z); return [s * Math.cos(a), z, s * Math.sin(a)]; };
// a clump of leaves: a dark core with leaf cards all over it, lit like one rounded mass
function leafClump(M, c, rx, ry, rz, seed, col, n) {
  const R = rng(seed);
  ell(M, c, rx * 0.68, ry * 0.68, rz * 0.68, seed, col.map((x) => x * 0.35), 3, 5, 8, 0.25);
  for (let i = 0; i < n; i++) {
    let d = rdir(R); d = norm([d[0], d[1] * 0.8 + 0.25, d[2]]);
    const k = 0.78 + 0.35 * R(), pos = [c[0] + d[0] * rx * k, c[1] + d[1] * ry * k, c[2] + d[2] * rz * k];
    const t0 = norm(cross(d, Math.abs(d[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0])), t1 = cross(d, t0), a = R() * Math.PI * 2;
    const r = [t0[0] * Math.cos(a) + t1[0] * Math.sin(a), t0[1] * Math.cos(a) + t1[1] * Math.sin(a), t0[2] * Math.cos(a) + t1[2] * Math.sin(a)];
    const u = norm([d[0] * 0.5 + (t1[0] * Math.cos(a) - t0[0] * Math.sin(a)), d[1] * 0.5 + (t1[1] * Math.cos(a) - t0[1] * Math.sin(a)) + 0.3, d[2] * 0.5 + (t1[2] * Math.cos(a) - t0[2] * Math.sin(a))]);
    const sz = ((0.32 + 0.3 * R()) * Math.min(rx, ry) * 0.55 + 0.18) * 1.35;
    const tint = R(), cc = col.map((x, j) => x * (0.75 + 0.5 * tint) + (j === 0 ? 0.08 : j === 1 ? 0.05 : 0) * tint * tint);
    card(M, [pos[0] - u[0] * sz * 0.4, pos[1] - u[1] * sz * 0.4, pos[2] - u[2] * sz * 0.4], r, u, sz * 0.6, sz, d, cc, 0);
  }
}
// moss: a low fuzzy cushion
function mossPad(M, c, rx, rz, seed, col) { ell(M, c, rx, 0.18 + rx * 0.12, rz, seed, col || C.moss, 13, 5, 9, 0.35, 0.35); }
// a cluster of mushrooms, biggest in the middle
function shrooms(M, x, y, z, n, s, seed, cap) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = R() * s * 1.6 * (i ? 1 : 0), k = (i ? 0.45 + 0.45 * R() : 1) * s, h = k * (0.9 + 0.8 * R());
    const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d * 0.7, lean = (R() - 0.5) * 0.4;
    tube(M, [[px, y - 0.05, pz], [px + lean * h * 0.5, y + h * 0.6, pz], [px + lean * h, y + h, pz]], [k * 0.16, k * 0.13, k * 0.11], 5, C.stem, 9, 0);
    ell(M, [px + lean * h, y + h + k * 0.05, pz], k * 0.55, k * 0.3, k * 0.55, seed * 7 + i, (cap || C.cap).map((v) => v * (0.85 + 0.3 * R())), 11, 4, 8, 0.08, 0.55);
  }
}
// a mushroom taller than Clawd, s tiles high: a bent stem with a skirt, a drooping cap that glows and lit gills under it
function bigShroom(M, x, y, z, s, seed, cap) {
  const R = rng(seed), lean = (R() - 0.5) * 0.5 * s, col = cap || C.capTeal, cr = s * (0.42 + 0.14 * R()), n = 26, path = [], rads = [];
  for (let k = 0; k <= 9; k++) { const t = k / 9; path.push([x + lean * t * t, y - 0.1 + t * s * 0.86, z + Math.sin(t * 2.6) * 0.05 * s]); rads.push(s * (0.085 - 0.03 * t + 0.05 * Math.pow(1 - t, 4))); }
  tube(M, path, rads, 9, C.stem, 9, 0);
  const top = path[9], ring = (pts, m, e, shade) => { const base = M.v.length / VS;   // turned round the stem's top: [radius, height, shade]
    pts.forEach(([r, h], j) => { const q = pts[Math.min(pts.length - 1, j + 1)], o = pts[Math.max(0, j - 1)], dr = q[0] - o[0], dh = q[1] - o[1], l = Math.hypot(dr, dh) || 1;
      for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, wob = 1 + 0.05 * Math.sin(a * 3 + seed) + 0.03 * Math.sin(a * 7), c = shade(j, i); vtx(M, [top[0] + Math.cos(a) * r * wob, top[1] + h - 0.05 * s * Math.max(0, Math.sin(a * 2 + seed)) * (r / cr) ** 3, top[2] + Math.sin(a) * r * wob * 0.9], [-dh / l * Math.cos(a) * (m === 6 ? -1 : 1), dr / l * (m === 6 ? 1 : -1), -dh / l * Math.sin(a) * (m === 6 ? -1 : 1)], c, m, e); } });
    for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < n; i++) { const p = base + j * (n + 1) + i, q = p + n + 1; M.i.push(p, q, p + 1, p + 1, q, q + 1); } };
  const dome = []; for (let j = 0; j <= 9; j++) { const u = j / 9, a = u * Math.PI * 0.5; dome.push([cr * Math.sin(a) * (1 + 0.06 * u) + 0.001, s * 0.30 * Math.cos(a) - s * 0.10 * Math.pow(u, 3)]); }
  ring(dome.reverse(), 11, 0, (j, i) => { const spot = h1(j * 7.3 + i * 3.1 + seed) > 0.88 ? 1.5 : 1; return col.map((v) => Math.min(1, v * spot * (0.34 + 0.36 * (j / 9)))); });
  ring([[s * 0.06, s * 0.04], [cr * 0.5, s * 0.02], [cr * 1.05, -s * 0.10]], 6, 0.55, (j, i) => col.map((v) => v * (i % 2 ? 1.0 : 0.45) * (1.1 - 0.35 * j)));
  tube(M, [[path[6][0], path[6][1], path[6][2]], [path[6][0], path[6][1] - 0.05 * s, path[6][2]]], [s * 0.05, s * 0.11], 10, C.stem, 9, 0);
  return [top[0], top[1], top[2]];
}
// beyond the ends the land rises in soft terraces (Clawd is stopped at the edge by code, not by these)
const colTopG = (x) => (x < 0 ? TOP[0] + Math.min(9, Math.floor(-x / 2.2)) : x >= W ? TOP[W - 1] + Math.min(9, Math.floor((x - W + 1) / 2.2)) : TOP[x]);
// a slab with land: true is ground with a cave under it: the land behind it stands as high as its top
const LAND = SLABS.filter((s) => s.land), landTop = (x) => { for (const s of LAND) if (x >= s.x0 && x < s.x1) return s.y1; return colTopG(x); };
const backTopG = (x) => Math.min(landTop(x - 1), landTop(x), landTop(x + 1)) - 1.3;
// the ground's height: the tile tops, with rounded upper corners and filleted lower corners,
// and soft mounds away from Clawd's line (z = 0), where they can't throw his feet off
function groundH(x, z) {
  const c = Math.floor(x), dl = x - c, dr = c + 1 - x; let t = colTopG(c);
  const r = 0.45, f = 0.4;   // soft corners so steps read as banks, not boxes
  const tl = colTopG(c - 1), tr = colTopG(c + 1);
  if (tl < t && dl < r) t -= r - Math.sqrt(r * r - (r - dl) * (r - dl));
  if (tr < t && dr < r) t -= r - Math.sqrt(r * r - (r - dr) * (r - dr));
  if (tl > t && dl < f) t += f - Math.sqrt(Math.max(0, f * f - (f - dl) * (f - dl))) * 1;
  if (tr > t && dr < f) t += f - Math.sqrt(Math.max(0, f * f - (f - dr) * (f - dr))) * 1;
  const amp = 0.04 + 0.32 * sstep(1.0, 3.2, Math.abs(z + 0.3));
  t += amp * (0.5 + 0.5 * fbm1(x * 0.7 + z * 1.3, 4)) * (0.6 + 0.4 * Math.sin(z * 1.7 + x * 0.4));
  if (LV.dip) t -= LV.dip(x, z);
  const fe = ZF - z; if (fe < 0.55) t -= 0.55 - Math.sqrt(Math.max(0, 0.3025 - (0.55 - fe) * (0.55 - fe)));   // the rounded front lip
  return t;
}
function heightGrid(M, xs, zs, hf, col, m) {
  const base = M.v.length / VS, nx = xs.length, nz = zs.length;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i], z = zs[j], h = hf(x, z);
    const dx = (hf(xs[Math.min(nx - 1, i + 1)], z) - hf(xs[Math.max(0, i - 1)], z)) / Math.max(1e-3, xs[Math.min(nx - 1, i + 1)] - xs[Math.max(0, i - 1)]);
    const dz = (hf(x, zs[Math.min(nz - 1, j + 1)]) - hf(x, zs[Math.max(0, j - 1)])) / Math.max(1e-3, zs[Math.min(nz - 1, j + 1)] - zs[Math.max(0, j - 1)]);
    vtx(M, [x, h, z], norm([-dx, 1, -dz]), col, m, 0);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = base + j * nx + i, b = a + nx; M.i.push(a, b, a + 1, a + 1, b, b + 1); }
}
// a world mesh cut into chunks of CH tiles, the near land, the valley and the far hills apart, each with its bounding box, so only what's in view is drawn
const CH = 16;
function chunkMesh(M) {
  const buckets = new Map();
  for (let t = 0; t < M.i.length; t += 3) {
    const a = M.i[t] * VS, b = M.i[t + 1] * VS, c = M.i[t + 2] * VS;
    const k = Math.floor(((M.v[a] + M.v[b] + M.v[c]) / 3 + 80) / CH) * 3, zs = (M.v[a + 2] + M.v[b + 2] + M.v[c + 2]) / 3, kz = k + (zs < -60 ? 2 : zs < -20 ? 1 : 0);
    let B = buckets.get(kz); if (!B) buckets.set(kz, B = []); B.push(M.i[t], M.i[t + 1], M.i[t + 2]);
  }
  const out = [];
  for (const k of [...buckets.keys()].sort((p, q) => p - q)) {
    const idx = buckets.get(k), map = new Map(), v = [], i = [], box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const o of idx) {
      let n = map.get(o);
      if (n === undefined) { n = v.length / VS; map.set(o, n); for (let j = 0; j < VS; j++) v.push(M.v[o * VS + j]);
        for (let j = 0; j < 3; j++) { const p = M.v[o * VS + j]; if (p < box[j]) box[j] = p; if (p > box[j + 3]) box[j + 3] = p; } }
      i.push(n);
    }
    // leaves and grass sway a little in the wind: pad the box
    for (let j = 0; j < 3; j++) { box[j] -= 0.3; box[j + 3] += 0.3; }
    out.push({ v: new Float32Array(v), i: new Uint32Array(i), box });
  }
  return out;
}
// is a box (any part) inside a view? tests its 8 corners against each clip plane
function inView(VP, b) {
  let o = [0, 0, 0, 0, 0, 0];
  for (let k = 0; k < 8; k++) {
    const x = b[k & 1 ? 3 : 0], y = b[k & 2 ? 4 : 1], z = b[k & 4 ? 5 : 2];
    const cx = VP[0] * x + VP[4] * y + VP[8] * z + VP[12], cy = VP[1] * x + VP[5] * y + VP[9] * z + VP[13];
    const cz = VP[2] * x + VP[6] * y + VP[10] * z + VP[14], cw = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
    if (cx < -cw) o[0]++; if (cx > cw) o[1]++; if (cy < -cw) o[2]++; if (cy > cw) o[3]++; if (cz < -cw) o[4]++; if (cz > cw) o[5]++;
  }
  return o.every((n) => n < 8);
}
// a cottage with lit windows, its front to the walkway (home; a level can build another in decorate())
function cottageMesh(M, hx, hb, hz) {
  box(M, hx - 1.8, hb - 0.3, hz - 1.25, hx + 1.8, hb + 2.2, hz + 1.25, C.plaster, 9, 0);
  const rf = (a, b, c, d) => quad(M, a, b, c, d, norm(cross(sub(b, a), sub(d, a))), C.roof, 8, 0);
  rf([hx - 2.05, hb + 2.1, hz + 1.5], [hx + 2.05, hb + 2.1, hz + 1.5], [hx + 2.05, hb + 3.7, hz], [hx - 2.05, hb + 3.7, hz]);
  rf([hx + 2.05, hb + 2.1, hz - 1.5], [hx - 2.05, hb + 2.1, hz - 1.5], [hx - 2.05, hb + 3.7, hz], [hx + 2.05, hb + 3.7, hz]);
  tri(M, [hx - 1.8, hb + 2.2, hz + 1.25], [hx - 1.8, hb + 3.6, hz], [hx - 1.8, hb + 2.2, hz - 1.25], C.plaster, 9, 0);
  tri(M, [hx + 1.8, hb + 2.2, hz - 1.25], [hx + 1.8, hb + 3.6, hz], [hx + 1.8, hb + 2.2, hz + 1.25], C.plaster, 9, 0);
  box(M, hx + 0.8, hb + 2.8, hz - 0.5, hx + 1.25, hb + 4.1, hz - 0.05, C.rock, 0, 0);
  box(M, hx - 0.3, hb, hz + 1.26, hx + 0.3, hb + 1.3, hz + 1.3, C.woodDark, 2, 1);
  for (const wx of [hx - 1.15, hx + 1.15]) box(M, wx - 0.32, hb + 0.85, hz + 1.26, wx + 0.32, hb + 1.55, hz + 1.31, [1.0, 0.60, 0.24], 6, 1.05, 'f');
}
let CHUNKS = [];
// a world built elsewhere (walk/build-worker.js, or this room's own from an earlier visit): only the boxes matter here
function adopt(chunks) { CHUNKS = chunks.map((c) => ({ box: c.box })); }
function buildWorld(q) {
  const M = Mesh(), R = rng(7);
  const lo = q === 'low';
  // x samples: fine, with a pair at every column edge so steps stand as walls
  const xs = [];
  for (let x = -14; x <= W + 14; x += lo ? 0.25 : 0.18) xs.push(x);
  for (let b = -13; b <= W + 13; b++) xs.push(b - 0.002, b + 0.002, b - 0.15, b + 0.15);
  xs.sort((a, b) => a - b);
  const zs = []; for (let z = ZB; z <= ZF - 0.6; z += lo ? 0.5 : 0.35) zs.push(z); for (let k = 0; k <= 6; k++) zs.push(ZF - 0.6 + 0.6 * Math.sin(k / 6 * Math.PI / 2));
  heightGrid(M, xs, zs, groundH, C.grass, 1);
  // the walkway's front: a dark earth bank down from the rounded lip, with roots
  const BANK_LOW = Math.min(-16, KILL_Y - 12);   // deep enough to close off the lowest ground (a valley floor, a lake bed)
  const fxs = xs.filter((_, i) => i % 2 === 0);
  for (let i = 0; i < fxs.length - 1; i++) {
    const x0 = fxs[i], x1 = fxs[i + 1], b0 = 0.18 * fbm1(x0 * 0.9, 6), b1 = 0.18 * fbm1(x1 * 0.9, 6);
    quad(M, [x0, BANK_LOW, ZF + b0], [x1, BANK_LOW, ZF + b1], [x1, groundH(x1, ZF), ZF + b1], [x0, groundH(x0, ZF), ZF + b0], [0, 0, 1], C.earth, 0, 100 + groundH((x0 + x1) / 2, ZF));
    quad(M, [x0, groundH(x0, ZF), ZF + b0], [x1, groundH(x1, ZF), ZF + b1], [x1, groundH(x1, ZF) + 0.01, ZF - 0.12], [x0, groundH(x0, ZF) + 0.01, ZF - 0.12], [0, 0.8, 0.6], C.grass.map((c) => c * 0.5), 1, 0);   // closes the lip: the sky showed through as thin bright dashes
  }
  for (let i = 0; i < (lo ? 110 : 250); i++) {
    const x = -10 + R() * (W + 20), y0 = groundH(x, ZF) - 0.2, len = 0.6 + R() * 1.8, pts = [], rads = [];
    for (let k = 0; k <= 6; k++) { const s = k / 6; pts.push([x + Math.sin(s * 3 + i) * 0.25, y0 - s * len, ZF + 0.12 + 0.1 * Math.sin(s * 5 + i)]); rads.push(0.06 * (1 - s * 0.8)); }
    tube(M, pts, rads, 4, C.barkDark, 10, 0);
  }
  // the back terrace, a step down behind the walkway, for the back rows to stand on; at the overlook it falls away into a valley
  const bxs = []; for (let x = -14; x <= W + 14; x += 0.5) bxs.push(x);
  const bzs = []; for (let z = LV.cave ? ZB - 1.6 : -17; z <= ZB + 0.01; z += 0.8) bzs.push(z);
  const bh = (x, z) => { const c = Math.floor(x), f = x - c, a = backTopG(c), b = backTopG(c + 1);
    return lerp(a, b, sstep(0, 1, f)) + 0.6 * fbm1(x * 0.3 + z * 0.5, 9) - sstep(ZB - 0.8, ZB, z) * 0.6 - vistaK(x) * sstep(ZB - 1, -13, z) * 15; };
  heightGrid(M, bxs, bzs, bh, C.grass.map((c) => c * 0.8), 1);
  // floating mossy rocks for the slabs, with roots hanging under them
  for (const s of SLABS) {
    if (s.hidden || s.needs) continue;           // drawn by the level itself (an oak trunk, a cliff), or a ghost path (in propsMesh)
    const cx = (s.x0 + s.x1) / 2, w = (s.x1 - s.x0) / 2 + 0.25;
    ell(M, [cx, s.y1 - 0.5, -0.2], w, 1.25, 1.5, 40 + s.x0, C.rock, 0, 9, 14, 0.16, 0.6);
    for (let k = 0; k < 5; k++) { const x = s.x0 + (k + 0.5 + (R() - 0.5) * 0.6) / 5 * (s.x1 - s.x0), z = -0.6 + R() * 1.0, len = 1.2 + R() * 2.2, pts = [], rads = [];
      for (let u = 0; u <= 6; u++) { const t = u / 6; pts.push([x + Math.sin(t * 4 + k) * 0.2, s.y1 - 1.3 - t * len, z + Math.sin(t * 3 + k) * 0.15]); rads.push(0.035 * (1 - t * 0.6)); }
      tube(M, pts, rads, 4, C.leafDeep, 3, 0); }
  }
  // planks: mossy log bridges with posts behind the play plane
  for (const p of PLANKS) {
    if (p.hidden || p.needs) continue;
    for (const [lz, lr] of [[-0.45, 0.3], [0.22, 0.27]]) { const pts = [], rads = [], n = Math.max(8, Math.round((p.x1 - p.x0) * 1.5));
      for (let k = 0; k <= n; k++) { const t = k / n; pts.push([p.x0 - 0.25 + t * (p.x1 - p.x0 + 0.5), p.y - lr + 0.02 + Math.sin(t * Math.PI) * -0.04 * (p.x1 - p.x0) / 5, lz]); rads.push(lr * (0.9 + 0.1 * Math.sin(t * 9 + p.x0))); }
      tube(M, pts, rads, 8, C.bark, 10, 0); }
  }
  // the level's own pieces (bridges' ropes, a valley, a ravine's walls ...), built with the same tools
  if (LV.decorate) LV.decorate({ M, R, lo, C, W, ZB, ZF, TOP, bh, groundH, colTopG, box, tube, ell, quad, tri, card, mossPad, shrooms, bigShroom, heightGrid, leafClump, rockMass, crag, caveWall, crystals, waterSheet, cottage: cottageMesh, rng, vtx, h1, fbm1, lerp, sstep, clamp, norm, cross, sub });
  // trees: a bent, tapering trunk with a flared root base, a few branches and a cloud of leaf clumps
  const tree = (x, z, base, s, seed, opt = {}) => {
    const Rt = rng(seed), h = (opt.h || 9) * s, r = 0.55 * s, pts = [], rads = [];
    const bend = (Rt() - 0.5) * 1.6 * s;
    for (let k = 0; k <= 14; k++) { const t = k / 14, y = base - 1 + t * (h + 1);
      pts.push([x + bend * t * t + Math.sin(t * 5 + seed) * 0.12 * s, y, z + Math.sin(t * 3 + seed) * 0.2]);
      rads.push(r * (1 - 0.45 * t) * (1 + 1.4 * Math.exp(-Math.max(0, y - base) * 2.2))); }
    tube(M, pts, rads, lo ? 8 : 12, opt.dark ? C.barkDark : C.bark, 10, 0);
    // roots
    for (let k = 0; k < 4; k++) { const an = k / 4 * Math.PI * 2 + Rt(), rp = [], rr = [];
      for (let u = 0; u <= 4; u++) { const t = u / 4; rp.push([x + Math.cos(an) * (0.3 + t * 1.3) * s, base + 0.5 * s * (1 - t) - 0.15, z + Math.sin(an) * (0.3 + t * 1.0) * s]); rr.push(0.22 * s * (1 - t * 0.8)); }
      tube(M, rp, rr, 5, C.bark, 10, 0); }
    const top = pts[pts.length - 1];
    if (opt.canopy !== false) { for (let k = 0; k < 3; k++) { const an = Rt() * Math.PI * 2; mossPad(M, [x + Math.cos(an) * 0.7 * s, base + 0.1, z + Math.sin(an) * 0.6 * s], 0.5 * s, 0.4 * s, seed + k * 31); }
      if (Rt() < 0.7) shrooms(M, x + 0.6 * s, base + 0.05, z + 0.5, 3 + Math.floor(Rt() * 4), 0.22 * s, seed + 77); }
    // branches
    const nb = opt.branches === undefined ? 3 : opt.branches, lcol = opt.cool ? [C.leafCool, C.leafDeep, C.leafCool] : [C.leaf, C.leafDeep, C.leafWarm];
    for (let k = 0; k < nb; k++) { const t0 = 0.55 + k * 0.12, i0 = Math.round(t0 * 14), p0 = pts[i0], dir = (k % 2 ? 1 : -1), bp = [], br = [];
      for (let u = 0; u <= 5; u++) { const t = u / 5; bp.push([p0[0] + dir * t * 2.6 * s, p0[1] + t * 1.6 * s - t * t * 0.5, p0[2] + (Rt() - 0.5) * 0.4]); br.push(rads[i0] * 0.45 * (1 - t * 0.7)); }
      tube(M, bp, br, 6, C.bark, 10, 0);
      if (opt.canopy !== false) leafClump(M, bp[5], 1.4 * s, 1.2 * s, 1.3 * s, seed * 7 + k, k % 2 ? lcol[0] : lcol[2], Math.round((lo ? 55 : 130) * (opt.cards || 1))); }
    if (opt.canopy !== false) {
      const n = opt.clumps || 10;
      for (let k = 0; k < n; k++) { const an = Rt() * Math.PI * 2, d = Rt() * 2.4 * s;
        leafClump(M, [top[0] + Math.cos(an) * d, top[1] - 0.4 * s + Rt() * 2.2 * s, top[2] + Math.sin(an) * d * 0.6], (1.3 + Rt() * 0.9) * s, (1.15 + Rt() * 0.6) * s, (1.3 + Rt() * 0.8) * s, seed * 13 + k, lcol[k % 3], Math.round((lo ? 70 : 170) * (opt.cards || 1))); }
      // vines hanging from the crown
      for (let k = 0; k < (opt.vines || 4); k++) { const vx = top[0] + (Rt() - 0.5) * 3 * s, vz = top[2] + (Rt() - 0.5) * 1.2, len = 1.5 + Rt() * 3, vp = [], vr = [];
        for (let u = 0; u <= 6; u++) { const t = u / 6; vp.push([vx + Math.sin(t * 2 + k) * 0.2, top[1] - 0.8 * s - t * len, vz]); vr.push(0.035); }
        tube(M, vp, vr, 3, C.leafDeep, 3, 1); }
    }
    return top;
  };
  // where things grow: the ground, or the top of a slab with grass: true over it
  const TURF = SLABS.filter((s) => s.grass), plantH = (x, z) => { for (const s of TURF) if (x > s.x0 && x < s.x1) return s.y1 - 0.06; return groundH(x, z); };
  // back row of big trees on the back of the walkway: the row that slides past behind Clawd
  for (const [x, z, s] of TREES_BACK) {
    const style = regionAt(x).trees; tree(x, z, plantH(x, z) - 0.2, s, Math.round(x * 10), style === 'lone' ? { h: 8, clumps: 14, vines: 1 } : style === 'cool' ? { h: 9, cool: true, vines: 2, clumps: 8 } : { h: 10 }); }
  // a second row further back on the terrace (none where the valley opens at the overlook), and a third in the haze
  if (!LV.cave) for (let x = -8; x < W + 10; x += 9.5) { const xx = x + h1(x * 3) * 3, z = -10.5 - h1(x) * 3;
    if (vistaK(xx) > 0.2 || (regionAt(xx).trees === 'lone' && h1(x * 7) > 0.45)) continue;
    tree(xx, z, bh(xx, z) - 0.2, 1.1 + h1(x * 5) * 0.4, 300 + Math.round(x), { h: 11, vines: 2, cards: 0.8, cool: regionAt(xx).trees === 'cool' }); }
  // far land: ridges with rounded tree crowns, going back into the haze
  const ridgeY = (x, base, amp, seed) => base + amp * (0.55 + 0.45 * fbm1(x * 0.035, seed)) + 0.6 * fbm1(x * 0.3, seed + 5);
  const ridge = (z, base, amp, seed, col, step = 1.5) => {
    let prev = null;
    for (let x = -60; x <= W + 70; x += step) {
      const y = ridgeY(x, base, amp, seed) - vistaK(x) * (LV.openSea ? 40 : z > -30 ? 14 : 0) - (LV.ridgeDrop ? LV.ridgeDrop(x, z) : 0);   // over an open sea there's no land to the horizon
      if (prev) quad(M, [prev[0], -24, z], [x, -24, z], [x, y, z], [prev[0], prev[1], z], [0, 0.35, 0.94], col, 7, 0);
      if (prev) quad(M, [prev[0], prev[1], z], [x, y, z], [x, y - 0.5, z - 3], [prev[0], prev[1] - 0.5, z - 3], [0, 0.9, 0.4], col, 7, 0);
      prev = [x, y];
    }
  };
  if (!LV.cave) {
  ridge(-24, -1, 4, 21, C.far1); ridge(-42, -3, 9, 22, C.far2, 2.5); ridge(-75, -5, 16, 23, C.far3, 4);
  for (let x = -40; x < W + 50; x += (lo ? 3.2 : 2.1) * (0.6 + h1(x * 1.7) * 0.9)) { if (vistaK(x) > 0.3) continue; const y = ridgeY(x, -1, 4, 21); ell(M, [x, y + 0.6 + h1(x * 3.1) * 1.6, -24 - h1(x * 4.3) * 2], 1.2 + h1(x) * 1.4, 1.4 + h1(x * 2) * 1.8, 1.2, 800 + Math.round(x * 3), C.far1, 7, 7, 10, 0.2); }
  for (let x = -60; x < W + 70; x += (lo ? 5 : 3.4) * (0.6 + 0.8 * h1(x * 2.3))) { if ((LV.openSea && vistaK(x) > 0.1) || (LV.ridgeDrop && LV.ridgeDrop(x, -42) > 2)) continue; const y = ridgeY(x, -3, 9, 22); ell(M, [x, y + 0.6 + h1(x * 4.1) * 1.8, -42.5 - h1(x * 1.3) * 2], 1.8 + h1(x * 3.3) * 1.6, 1.8 + h1(x) * 2.6, 1.5, 900 + Math.round(x * 3), C.far2, 7, 6, 9, 0.22); }
  }
  // where a level wants nothing scattered (LV.bare: under a house, in a pond, on a path) things are still made, but thrown away, so
  // the same random numbers go to the same things everywhere else
  const VOID = Mesh(), on = LV.bare ? (x, z) => (LV.bare(x, z) ? VOID : M) : () => M;
  // mossy rocks and mushrooms along the walkway
  for (let i = 0; i < (lo ? 60 : 120); i++) {
    const x = R() * W, z = R() < 0.6 ? lerp(ZB + 0.4, -1.5, R()) : lerp(0.9, ZF - 0.3, R()), s = 0.25 + R() * 0.45;
    if (R() > growth(x) + 0.2) continue;
    ell(on(x, z), [x, groundH(x, z) + s * 0.25, z], s * 1.3, s * 0.7, s, 1000 + i, C.rock, 0, 5, 8, 0.2);
  }
  // orange mushroom clusters, mostly at the back of the walkway and along the front lip; many on the ravine floor
  for (let i = 0; i < (lo ? 50 : 110); i++) {
    const x = R() * W, z = R() < 0.6 ? lerp(ZB + 0.5, -1.6, R()) : lerp(0.8, ZF - 0.35, R());
    if (R() > growth(x)) continue;
    shrooms(on(x, z), x, groundH(x, z), z, 3 + Math.floor(R() * 5), 0.18 + R() * 0.18, 1500 + i);
  }
  // moss cushions: on the front lip, at the back edge, on the floating rocks and on the log bridges
  for (let x = -10; x < W + 10; x += lo ? 1.6 : 0.9) { const z = ZF - 0.35 - R() * 0.3; if (R() > growth(x) + 0.3) continue; mossPad(on(x, z), [x + R() * 0.6, groundH(x, z) - 0.05, z], 0.35 + R() * 0.4, 0.22 + R() * 0.15, 3000 + Math.round(x * 10)); }
  for (let x = -10; x < W + 10; x += lo ? 2.2 : 1.3) { const z = ZB + 0.3 + R() * 0.9; if (R() > growth(x) + 0.3) continue; mossPad(on(x, z), [x + R() * 0.6, groundH(x, z) - 0.05, z], 0.45 + R() * 0.5, 0.35 + R() * 0.3, 3500 + Math.round(x * 10), C.mossDeep); }
  for (const sl of SLABS) { if (sl.hidden || sl.needs) continue; for (let k = 0; k < 6; k++) { const x = sl.x0 + 0.3 + R() * (sl.x1 - sl.x0 - 0.6), z = -1.2 + R() * 2; mossPad(M, [x, sl.y1 - 0.05, z], 0.4 + R() * 0.3, 0.3 + R() * 0.2, 4000 + sl.x0 * 10 + k); }
    shrooms(M, sl.x1 - 0.5, sl.y1 - 0.02, -0.9, 4, 0.16, 4100 + sl.x0); }
  for (const p of PLANKS) if (!p.hidden && !p.needs) for (let x = p.x0; x < p.x1; x += 0.8) mossPad(M, [x + R() * 0.4, p.y - 0.06, -0.55 + R() * 0.2], 0.22 + R() * 0.15, 0.16, 4200 + Math.round(x * 10));
  const drowned = (x, y) => !!LV.sea && x > LV.sea.x0 && x < LV.sea.x1 && y < LV.sea.top;
  // ferns: fronds fanning out at the back of the walkway
  for (let i = 0; i < (lo ? 70 : 160); i++) {
    const x = R() * W, z = lerp(ZB + 0.4, -2.0, R()), y = plantH(x, z), nf = 5 + Math.floor(R() * 4), sz = 0.6 + R() * 0.6;
    if (R() > growth(x) || drowned(x, y)) continue;
    const Q = on(x, z);
    for (let k = 0; k < nf; k++) { const a = (k / (nf - 1) - 0.5) * 2.4 + (R() - 0.5) * 0.3, uu = norm([Math.sin(a) * 0.9, 0.75, 0.25]);
      card(Q, [x, y, z], norm(cross(uu, [0, 0, 1])), uu, sz * 0.38, sz * (0.9 + 0.3 * R()), [0, 1, 0.3], C.fern.map((v) => v * (0.8 + 0.4 * R())), 2); }
  }
  // grass blades: thick tufts, longer at the back and front edges, leaning over the front lip; tall in the meadow
  const blades = Math.round((lo ? 2600 : 7000) * (W + 20) / 104 * 0.85);
  for (let i = 0; i < blades * 1.25; i++) {
    const x = -10 + R() * (W + 20), r = R(), meadow = regionAt(x).tallGrass ? 1 : 0;
    if (!meadow && i >= blades) continue;          // the extra quarter goes to tall-grass regions
    const z = r < 0.5 ? lerp(ZB + 0.05, -0.9, Math.pow(R(), 0.8)) : r < 0.8 ? lerp(0.55, ZF - 0.2, R()) : lerp(ZF - 0.35, ZF + 0.02, R());
    const y = plantH(x, z), edge = sstep(ZF - 0.5, ZF, z); if (drowned(x, y)) continue; const Q = on(x, z);
    // in front of Clawd's line the grass stays short so it never hides him; tall at the back, taller in the meadow
    const front = z > -0.9 && edge < 0.5 ? 0.55 : 1;
    const hgt = lerp(0.12, 0.55, R()) * (1 + 0.7 * sstep(-2, -4.5, z) + 0.6 * edge) * (1 + meadow * 0.7 * (z < -0.9 ? 1 : 0)) * front, lean = (R() - 0.5) * 0.3, w = 0.03 + R() * 0.035;
    const col = C.grass.map((c) => c * (0.7 + 0.45 * R()));
    const a = [x - w, y - 0.02, z], b = [x + w, y - 0.02, z], c = [x + lean, y + hgt * (1 - edge * 0.4), z + edge * hgt * 0.8 + (R() - 0.5) * 0.1];
    const ia = vtx(Q, a, [0, 0.4, 1], col, 5, 0), ib = vtx(Q, b, [0, 0.4, 1], col, 5, 0), ic = vtx(Q, c, [0, 0.4, 1], col, 5, 1);
    Q.i.push(ia, ib, ic);
  }
  // wildflowers where a region has them: small heads on thin stems
  const FLOWER = [[1.0, 0.92, 0.78], [1.0, 0.82, 0.36], [0.78, 0.62, 1.0], [1.0, 0.56, 0.62]];
  for (let i = 0; i < (lo ? 1600 : 4400); i++) {
    const x = R() * W, z = R() < 0.65 ? lerp(ZB + 0.2, -1.2, R()) : lerp(0.6, ZF - 0.2, R());
    if (R() > (regionAt(x).flowers || 0)) continue;
    if (Math.abs(z) < 0.5) continue;
    const Q = on(x, z);
    // in front of Clawd's line they stay low, so they never cover him
    const y = plantH(x, z), h = (z > 0 ? 0.12 + R() * 0.12 : 0.25 + R() * 0.45), col = FLOWER[Math.floor(R() * 4)], lean = (R() - 0.5) * 0.15;
    const ia = vtx(Q, [x - 0.012, y - 0.02, z], [0, 0.4, 1], C.grass, 5, 0), ib = vtx(Q, [x + 0.012, y - 0.02, z], [0, 0.4, 1], C.grass, 5, 0), ic = vtx(Q, [x + lean, y + h, z], [0, 0.4, 1], C.grass, 5, 1);
    Q.i.push(ia, ib, ic);
    const hs = 0.08 + R() * 0.06; ell(Q, [x + lean, y + h + 0.03, z], hs, hs * 0.7, hs, 6000 + i, col, 15, 2, 5, 0.2);
  }
  // the stone lanterns along the path: a post, a lamp box with a lit window (the light itself is a glow), a cap
  for (const lx of LANTERNS) {
    const lz = -3.6, ly = groundH(lx, lz) - 0.1; if (LV.lanternAt && LV.lanternAt(M, lx, ly, lz)) continue;   // a level's own lantern
    box(M, lx - 0.16, ly, lz - 0.16, lx + 0.16, ly + 0.85, lz + 0.16, C.rock, 0, 0);
    box(M, lx - 0.3, ly + 0.85, lz - 0.3, lx + 0.3, ly + 1.0, lz + 0.3, C.rock, 0, 0);
    box(M, lx - 0.22, ly + 1.0, lz - 0.22, lx + 0.22, ly + 1.45, lz + 0.22, [0.25, 0.22, 0.24], 0, 0);
    box(M, lx - 0.14, ly + 1.07, lz + 0.22, lx + 0.14, ly + 1.38, lz + 0.235, [1.0, 0.8, 0.5], 6, 0.05, 'f');
    const rf = (a, b, c, d) => quad(M, a, b, c, d, norm(cross(sub(b, a), sub(d, a))), C.roof.map((v) => v * 0.7), 0, 0);
    rf([lx - 0.42, ly + 1.45, lz + 0.42], [lx + 0.42, ly + 1.45, lz + 0.42], [lx, ly + 1.8, lz], [lx, ly + 1.8, lz]);
    rf([lx + 0.42, ly + 1.45, lz + 0.42], [lx + 0.42, ly + 1.45, lz - 0.42], [lx, ly + 1.8, lz], [lx, ly + 1.8, lz]);
    rf([lx - 0.42, ly + 1.45, lz - 0.42], [lx - 0.42, ly + 1.45, lz + 0.42], [lx, ly + 1.8, lz], [lx, ly + 1.8, lz]);
    mossPad(M, [lx - 0.25, ly + 0.05, lz + 0.2], 0.35, 0.3, 7000 + lx);
  }
  // the bench: two legs, a seat of planks and a back rail
  if (BENCH) { const b0 = BENCH.x0 - 0.15, b1 = BENCH.x1 + 0.15, bz = BENCH.z, gy = groundH((b0 + b1) / 2, bz);
    for (const xl of [b0 + 0.2, b1 - 0.2]) { box(M, xl - 0.08, gy - 0.2, bz - 0.5, xl + 0.08, gy + 0.42, bz - 0.36, C.woodDark, 2, 1); box(M, xl - 0.08, gy - 0.2, bz + 0.36, xl + 0.08, gy + 0.42, bz + 0.5, C.woodDark, 2, 1); }
    for (let k = 0; k < 3; k++) box(M, b0, gy + 0.42, bz - 0.5 + k * 0.34, b1, gy + 0.48, bz - 0.22 + k * 0.34, C.wood, 2, 0);
    for (const xl of [b0 + 0.2, b1 - 0.2]) box(M, xl - 0.07, gy + 0.42, bz - 0.56, xl + 0.07, gy + 1.15, bz - 0.44, C.woodDark, 2, 1);
    box(M, b0, gy + 0.85, bz - 0.58, b1, gy + 1.08, bz - 0.5, C.wood, 2, 0); }
  // the cottage (home), on the back of the walkway
  if (HOUSE && !HOUSE.own) {                       // own: the level builds the house itself, in decorate()
  const hx = HOUSE.x, hz = HOUSE.z, hb = HOUSE.y; cottageMesh(M, hx, hb, hz);
  // a stepping-stone path from the walkway to the door, and a low fence
  for (let k = 0; k < 4; k++) ell(M, [hx + Math.sin(k) * 0.15, groundH(hx, hz + 1.6 + k * 0.7) + 0.02, hz + 1.6 + k * 0.7], 0.32, 0.06, 0.24, 7100 + k, C.rock, 0, 4, 8, 0.1);
  for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const fx = hx + sd * (2.4 + k * 0.9), fz = hz + 1.6; box(M, fx - 0.05, groundH(fx, fz) - 0.1, fz - 0.05, fx + 0.05, groundH(fx, fz) + 0.75, fz + 0.05, C.woodDark, 2, 1); }
  for (const sd of [-1, 1]) box(M, Math.min(hx + sd * 2.4, hx + sd * 5.1), groundH(hx + sd * 3.6, hz + 1.6) + 0.45, hz + 1.57, Math.max(hx + sd * 2.4, hx + sd * 5.1), groundH(hx + sd * 3.6, hz + 1.6) + 0.55, hz + 1.63, C.wood, 2, 0);
  }
  // hedge at the end of the walk
  if (!LV.openEnd) for (let z = ZB; z < ZF + 0.5; z += 1.1) ell(M, [W + 1.2, colTopG(W - 1) + 2.6, z], 1.5, 1.6, 1.2, 1900 + Math.round(z * 10), C.leafDeep, 3, 6, 9, 0.3);
  // foreground: dark trunks between the camera and Clawd, and leafy bushes along the bottom edge
  if (!LV.cave) for (let x = 6; x < W; x += 19 + h1(x) * 4) { if ((regionAt(x).trees === 'lone' && h1(x * 3) > 0.4) || (LV.clearForeground || []).some(([a, b]) => x > a && x < b)) continue; tree(x, 5, colTopG(Math.min(W - 1, Math.floor(x))) - 10, 1.3, 2000 + Math.round(x), { h: 26, canopy: false, branches: 0, dark: true }); }
  // an overhead canopy between the camera and Clawd, framing the top of the view in wooded regions (Ori's dark leafy frame)
  for (let x = -6; x < W + 6; x += 3.2 + R() * 3) {
    const reg = regionAt(x); if (!reg.canopy || R() > reg.canopy) continue;
    let top = -99; for (let k = -7; k <= 7; k++) top = Math.max(top, colTopG(Math.max(0, Math.min(W - 1, Math.floor(x + k)))));
    const y = top + 8.3 + R() * 1.6, z = 1.8 + R() * 2.4, Q = on(x, z);
    leafClump(Q, [x, y, z], 1.8 + R() * 1.4, 1.1 + R() * 0.6, 1.0, 8000 + Math.round(x * 10), [C.leafDeep, C.leaf, C.leafDeep][Math.floor(R() * 3)], lo ? 60 : 140);
    if (R() < 0.6) { const pts = [], rads = []; for (let u = 0; u <= 6; u++) { const t = u / 6; pts.push([x - 3 + t * 6, y + 0.9 + Math.sin(t * Math.PI) * 0.4, z - 0.3]); rads.push(0.12 * (1 - Math.abs(t - 0.5))); } tube(Q, pts, rads, 5, C.barkDark, 10, 0); }
    for (let k = 0; k < 3; k++) { const vx = x + (R() - 0.5) * 3, len = 1 + R() * 2.5, vp = [], vr = []; for (let u = 0; u <= 5; u++) { const t = u / 5; vp.push([vx + Math.sin(t * 2 + k) * 0.15, y - 0.6 - t * len, z]); vr.push(0.03); } tube(Q, vp, vr, 3, C.leafDeep, 3, 1); }
  }
  // the bushes in front sit as low as the lowest ground close by, so a bush on high ground doesn't hide a step or a pit beside it
  const FGB = TOP.map((_, x) => { let m = 1e9; for (let k = -4; k <= 4; k++) m = Math.min(m, TOP[clamp(x + k, 0, W - 1)]); return Math.max(m, TOP[x] - 7); }), fgBase = (x) => FGB[clamp(Math.floor(x), 0, W - 1)] - 3.7;
  for (let i = 0; i < (lo ? 90 : 170); i++) { const x = -8 + i * (W + 16) / (lo ? 90 : 170) + R() * 2, y = fgBase(x) + 0.8 + R() * 1.2;
    ell(M, [x, y, 4.0 + R() * 1.6], 1.4 + R() * 1.0, 1.0 + R() * 0.6, 1.0, 2100 + i, C.leafDeep, 3, 6, 9, 0.35); }
  for (let i = 0; i < (lo ? 2800 : 8400); i++) {   // tall blades and fronds
    const x = -10 + R() * (W + 20), z = 3.4 + R() * 2.6, y = fgBase(x) + R() * 0.8, fern = R() < 0.3;
    const h = fern ? 1.6 + R() * 1.8 : 1.4 + R() * 3.0, lean = (R() - 0.5) * 0.9, uu = norm([lean, 1, 0.1]);
    card(M, [x, y, z], [1, 0, 0], uu, fern ? 0.55 + R() * 0.3 : 0.12 + R() * 0.12, h, [0, 0.3, 1], C.leafDeep, fern ? 2 : 1);
  }
  for (let i = 0; i < (lo ? 35 : 84); i++) {     // arching roots
    const x = -8 + R() * (W + 16), z = 3.6 + R() * 1.8, y = fgBase(x) + 0.4, span = 1.5 + R() * 2.5, hgt = 0.8 + R() * 1.4, pts = [], rads = [];
    for (let u = 0; u <= 8; u++) { const t = u / 8; pts.push([x + t * span, y + Math.sin(t * Math.PI) * hgt, z + Math.sin(t * 5 + i) * 0.2]); rads.push(0.12 * (1 - Math.abs(t - 0.5))); }
    tube(M, pts, rads, 5, C.barkDark, 10, 0);
  }
  if (LV.finish) LV.finish(M, { VS, groundH, clamp, sstep, lamplit });      // a last pass over every vertex: light worked out ahead, a trodden path
  CHUNKS = chunkMesh(M);
  return { world: CHUNKS };
}

// ---------------------------------------------------------------------------
// Clawd's animation: stepped at 60 Hz with the simulation, so it's the same in the page and the videos
// ---------------------------------------------------------------------------
const STRIDE = 0.42;                  // how far the body travels while one foot stays planted
function animate(g, dir) {
  const P = g.p, A = g.a, t = g.t;
  const speed = Math.abs(P.vx), runK = speed / TU.runMax;
  A.run += (runK - A.run) * 0.2;
  A.air += ((P.grounded || A.sitting ? 0 : 1) - A.air) * 0.25;
  A.cling += ((P.wall && !P.grounded ? 1 : 0) - A.cling) * 0.3;
  A.sit += ((A.sitting ? 1 : 0) - A.sit) * 0.07;
  A.glide += ((P.gliding ? 1 : 0) - A.glide) * 0.2;
  A.dash = (A.dash || 0) + ((P.dashT > 0 ? 1 : 0) - (A.dash || 0)) * (P.dashT > 0 ? 0.55 : 0.16);
  A.swim = (A.swim || 0) + ((P.swimming && !P.grounded ? 1 : 0) - (A.swim || 0)) * 0.15;
  // which way he faces: a three-quarter view toward where he's going; his back to you on the bench and at the door
  let yawT = P.face * 0.55;
  if (g.mode === 'title') yawT = 0.25;
  if (A.idle > 2.2 && g.mode === 'play') yawT = P.face * 0.22 + Math.sin(A.idle * 0.35) * 0.12;   // he turns to look at you
  if (P.wall && !P.grounded) yawT = -P.wall * 0.95;
  if (A.sitting) yawT = Math.PI - 0.3;
  if (g.mode === 'end' && HOUSE && !g.finale && Math.abs(HOUSE.x - (P.x + TU.w / 2)) < 0.4) yawT = Math.PI;
  let dy = yawT - A.yaw; if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
  A.yaw += dy * (P.grounded ? 0.16 : 0.1);
  // the legs: a phase that advances with distance, so planted feet don't slide; steps make a sound
  const before = Math.floor(A.legPh / Math.PI);
  if (P.grounded && !A.sitting) A.legPh += speed * DT * Math.PI / STRIDE;
  if (P.grounded && Math.floor(A.legPh / Math.PI) !== before && speed > 0.6) {
    g.events.push({ k: 'step', v: runK });
    if (runK > 0.75 && Math.floor(A.legPh / Math.PI) % 2) g.bursts.push({ x: P.x + TU.w / 2 - P.face * 0.35, y: P.y, t: g.t, kind: 'kick' });   // little puffs behind a run
  }
  A.stride += ((P.grounded && speed > 0.15 ? 1 : 0) - A.stride) * (speed > 0.15 ? 0.3 : 0.12);
  // squash and stretch: a spring, kicked by take-offs and landings
  A.sqV += (-170 * A.sq - 11 * A.sqV) * DT; A.sq += A.sqV * DT;
  if (A.takeoff > 0 && Math.abs(t - A.takeoff - 0.05) < DT / 2) A.sqV += 5.5;
  // idling: breathing, blinks, glances
  A.idle = (P.grounded && speed < 0.05 && !dir && g.mode === 'play' && !A.sitting) ? A.idle + DT : 0;
  A.blink -= DT; A.blinkT = Math.max(0, A.blinkT - DT);
  if (A.blink < 0) { A.blinkT = 0.14; A.blink = 2.2 + 3.5 * h1(Math.floor(t * 7)); }
  A.glanceT -= DT; if (A.glanceT < 0) { A.glance = A.idle > 1 ? (h1(t) - 0.5) * 2 : 0; A.glanceT = 1.2 + 2 * h1(t * 3.1); }
  if (A.wake > 0) A.wake = Math.max(0, A.wake - DT * 1.6);
}

// a box with a full rotation (columns of R are the box's x, y and z axes)
function rbox(M, c, sx, sy, sz, R, col, m, e) {
  const ax = (v, s) => [R[0][0] * v[0] * s[0] + R[1][0] * v[1] * s[1] + R[2][0] * v[2] * s[2], R[0][1] * v[0] * s[0] + R[1][1] * v[1] * s[1] + R[2][1] * v[2] * s[2], R[0][2] * v[0] * s[0] + R[1][2] * v[1] * s[1] + R[2][2] * v[2] * s[2]];
  const h = [sx / 2, sy / 2, sz / 2], one = [1, 1, 1];
  const P = (x, y, z) => { const d = ax([x, y, z], h); return [c[0] + d[0], c[1] + d[1], c[2] + d[2]]; };
  const F = [[[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
    [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]],
    [[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]]];
  for (const [n, q] of F) quad(M, P(...q[0]), P(...q[1]), P(...q[2]), P(...q[3]), norm(ax(n, one)), col, m, e);
}
const rotY = (a) => [[Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]];       // columns: x, y, z axes
const rotZ = (a) => [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
const mulR = (A, B) => B.map((col) => [A[0][0] * col[0] + A[1][0] * col[1] + A[2][0] * col[2], A[0][1] * col[0] + A[1][1] * col[1] + A[2][1] * col[2], A[0][2] * col[0] + A[1][2] * col[1] + A[2][2] * col[2]]);
const appR = (R, v) => [R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2], R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2], R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2]];
// a basis whose y axis runs along d (for limbs from hip to foot)
function alongY(d, hint) { const y = norm(d); let x = cross(y, hint); if (Math.hypot(...x) < 1e-3) x = cross(y, [1, 0, 0]); x = norm(x); return [x, y, cross(x, y)]; }
const easeIO = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

const CLAWD_SCALE = 1.22;   // how big he's drawn (his physics box is unchanged); was 1.08 in the grove trial
// where Clawd is drawn: his physics box, plus the walk into the cottage at the end
function clawdPos(g, a) {
  const P = g.p, x = lerp(P.px, P.x, a) + TU.w / 2, y = lerp(P.py, P.y, a);
  const inK = g.mode === 'end' && !g.finale ? easeIO((g.endT - 1.3) / 1.6) : 0;
  return { x, y, z: HOUSE ? lerp(0, HOUSE.inside ?? HOUSE.z + 1.05, inK) : 0, fade: g.mode === 'end' && !g.finale ? 1 - easeIO((g.endT - 2.4) / 0.7) : 1 };
}
// the ghost paths, and how far each has come into being since he got what shows it (0..1, one after the other from the left)
const GHOSTLY = PLANKS.concat(SLABS).filter((p) => p.needs);
const ghostK = (g, p) => easeIO((g.t - (g.has[p.needs].t ?? -100) - (p.x0 % 17) * 0.06) / 1.1);
// small life that keeps out of his way: { kind: 'gull' | 'fish' | 'moth', x, y, z, r: how far it ranges, s: size, seed }
function critter(M, g, c) {
  const t = g.t, camX = g.cam.x; if (Math.abs(c.x - camX) > 34 + c.r) return;
  const ph = (c.seed || 0) * 2.4, s = c.s || 1, P = g.p, cx = P.x + TU.w / 2, cy = P.y + 0.4;
  if (c.kind === 'fish') {
    const w = 0.25 + 0.12 * h1(ph), a = t * w + ph; let x = c.x + Math.sin(a) * c.r, y = c.y + Math.sin(t * 0.7 + ph) * 0.35, z = c.z + Math.cos(a) * 0.5; let dir = Math.cos(a) >= 0 ? 1 : -1;
    const dx = x - cx, dy = y - cy, near = Math.max(0, 1 - Math.hypot(dx, dy) / 3.2); if (near > 0) { x += Math.sign(dx || 1) * near * 2.2; y += Math.sign(dy || 1) * near * 0.7; if (near > 0.15) dir = Math.sign(dx || 1); }
    const sw = Math.sin(t * (7 + near * 14) + ph) * 0.09 * s, L = 0.34 * s, H = 0.13 * s, col = c.col || [0.45, 0.75, 0.85], n = [0, 0.3, 0.95];
    quad(M, [x + dir * L, y, z], [x, y + H, z + sw * 0.3], [x - dir * L * 0.8, y, z + sw], [x, y - H, z + sw * 0.3], n, col, 6, 0.5);
    tri(M, [x - dir * L * 0.7, y, z + sw], [x - dir * L * 1.35, y + H, z + sw * 2.4], [x - dir * L * 1.35, y - H, z + sw * 2.4], col.map((v) => v * 0.8), 6, 0.45, n);
  } else {
    const gull = c.kind === 'gull', w = gull ? 0.16 : 0.5, a = t * w + ph, x = c.x + Math.sin(a) * c.r + (gull ? 0 : Math.sin(t * 2.3 + ph) * 0.4), y = c.y + Math.sin(t * (gull ? 0.5 : 1.9) + ph * 2) * (gull ? 0.9 : 0.6), z = c.z + Math.cos(a) * c.r * 0.35, dir = Math.cos(a) >= 0 ? 1 : -1;
    const beat = gull ? Math.sin(t * 5.5 + ph) * (0.35 + 0.65 * sstep(-0.2, 0.5, Math.sin(t * 0.45 + ph))) : Math.sin(t * 16 + ph), span = (gull ? 0.75 : 0.22) * s, col = c.col || (gull ? [0.86, 0.88, 0.92] : [0.75, 0.9, 0.85]), up = beat * span * 0.7, body = 0.3 * s * (gull ? 1 : 0.4);
    const m = gull ? 9 : 6, e2 = gull ? 0 : 0.7;
    for (const sd of [-1, 1]) { const mid = [x - dir * 0.05 * s, y + up * 0.55 + span * 0.12, z + sd * span * 0.5], tip = [x - dir * 0.2 * s, y + up - span * 0.05, z + sd * span];   // wings out toward and away from the camera, seen from a little above
      quad(M, [x + dir * body * 0.5, y, z], [x - dir * body * 0.5, y, z], [mid[0] - dir * 0.16 * s, mid[1], mid[2]], [mid[0] + dir * 0.14 * s, mid[1], mid[2]], [0, 0.8, 0.6], col, m, e2);
      tri(M, [mid[0] + dir * 0.14 * s, mid[1], mid[2]], [mid[0] - dir * 0.16 * s, mid[1], mid[2]], tip, col.map((v) => v * 0.85), m, e2, [0, 0.8, 0.6]); }
    if (gull) quad(M, [x + dir * body, y + 0.02, z], [x, y + 0.08 * s, z], [x - dir * body, y, z], [x, y - 0.07 * s, z], [0, 0.4, 0.9], col, m, 0);
  }
}
// what moves in the level besides Clawd: gates and drawbridges, levers, abilities waiting to be picked up
// a springy mushroom from the ground at y0 with the top of its cap at y1; q: how far it is pressed (1) or drawn up (-1)
function springCap(M, x, y0, y1, r, q, col, seed) {
  const dome = r * (0.5 - 0.2 * q), rr = r * (1 + 0.14 * q), yc = y1 - dome, n = 20, pts = [], rads = [];
  for (let k = 0; k <= 6; k++) { const u = k / 6; pts.push([x + Math.sin(u * 2.4 + seed) * 0.12 + 0.05 * q * Math.sin(u * 3), lerp(y0 - 0.1, yc + 0.1, u), -0.7]); rads.push(r * (0.2 + 0.12 * (1 - u) ** 3) * (1 + 0.12 * q)); }
  tube(M, pts, rads, 8, C.stem, 9, 0);
  const ring = (P, m, e, shade, out) => { const base = M.v.length / VS; P.forEach(([pr, h], j) => { for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, up = out * (j / (P.length - 1)); vtx(M, [x + Math.cos(a) * pr, yc + h, -0.7 + Math.sin(a) * pr * 0.9], norm([Math.cos(a) * (1 - Math.abs(up)), up || 0.01, Math.sin(a) * (1 - Math.abs(up))]), shade(j, i), m, e); } });
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) { const p = base + j * (n + 1) + i, k = p + n + 1; M.i.push(p, k, p + 1, p + 1, k, k + 1); } };
  const D = []; for (let j = 0; j <= 7; j++) { const a = j / 7 * Math.PI / 2; D.push([rr * Math.cos(a) + 0.001, dome * Math.sin(a) - 0.12 * r * (1 - Math.sin(a))]); }
  ring(D, 11, 0, (j, i) => { const spot = h1(j * 7.3 + i * 3.1 + seed) > 0.84 ? 1.6 : 1; return col.map((v) => Math.min(1, v * spot * (0.42 + 0.06 * j))); }, 1);
  ring([[rr * 1.02, -0.12 * r], [rr * 0.5, 0.05], [r * 0.18, 0.08]], 6, 0.6, (j, i) => col.map((v) => v * (i % 2 ? 1 : 0.45) * (1 - 0.25 * j)), -1);
}
function propsMesh(M, g, a) {
  const t = g.t;
  for (const gt of GATES) {
    const op = g.opened[gt.id], u = op ? easeIO((t - op.t) / 1.3) : 0;
    if (gt.kind === 'drawbridge') {   // hinged at its foot; stands up while closed, swings down across the gap
      const [hx, hy] = gt.hinge, L = gt.length, ang = lerp(Math.PI / 2, gt.dir < 0 ? Math.PI : 0, u * u * (1 + 0.12 * Math.sin(u * 9) * (1 - u)));
      const d = [Math.cos(ang), Math.sin(ang), 0], R = rotZ(ang - Math.PI / 2);
      for (let k = 0; k < Math.floor(L / 0.55); k++) {   // boards across the walkway, with a gap between each
        const c = [hx + d[0] * (0.3 + k * 0.55), hy + d[1] * (0.3 + k * 0.55) - 0.18 * Math.abs(d[0]), -1.6];
        rbox(M, c, 0.5, 0.48, 3.4, R, C.wood.map((v) => v * (0.85 + 0.25 * h1(k + hx))), 2, 0);
      }
      for (const z of [-3.1, -0.1]) rbox(M, [hx + d[0] * L / 2, hy + d[1] * L / 2 - 0.05, z], 0.22, L, 0.2, R, C.woodDark, 2, 0);   // the stringers
      for (const z of [-3.3, 0.1]) {                                          // posts and chains from the post tops to the far end
        box(M, hx - 0.18 - gt.dir * 0.2, hy - 0.2, z - 0.18, hx + 0.18 - gt.dir * 0.2, hy + 3.2, z + 0.18, C.woodDark, 2, 0);
        const top = [hx - gt.dir * 0.2, hy + 3.1, z], end = [hx + d[0] * (L - 0.3), hy + d[1] * (L - 0.3), z], pts = [], rads = [];
        for (let i = 0; i <= 8; i++) { const v = i / 8; pts.push([lerp(top[0], end[0], v), lerp(top[1], end[1], v) - Math.sin(v * Math.PI) * 0.35 * u, z]); rads.push(0.035); }
        tube(M, pts, rads, 3, C.rock.map((v) => v * 0.6), 0, 0);
      }
    } else if (gt.kind === 'ladder') {   // a root ladder: unrolls down from its top, rung by rung
      const rs = (gt.open || []).slice().sort((p, q) => q[3] - p[3]), n = rs.length, top = rs.length ? rs[0][3] + 1 : 0;
      rs.forEach((r, k) => { const v = clamp(u * (n + 1) - k, 0, 1); if (v <= 0) return;
        const cx = (r[0] + r[1]) / 2, y = r[3] - 0.3 + (1 - v) * 2.5;
        tube(M, [[r[0] - 0.1, y, -0.6], [cx, y - 0.12, -0.6], [r[1] + 0.1, y, -0.6]], [0.22, 0.28, 0.22], 6, C.bark, 10, 0); });
      if (n && u > 0) { const bot = lerp(top, rs[n - 1][2], clamp(u * 1.08, 0, 1));
        for (const sx of [rs[0][0] - 0.05, rs[0][1] + 0.05]) tube(M, [[sx, top, -0.7], [sx + 0.1, (top + bot) / 2, -0.75], [sx, bot, -0.7]], [0.09, 0.08, 0.06], 5, C.barkDark, 10, 0); }
    } else if (gt.kind === 'grate') {   // an iron grate in an arch: its bars go up into the rock; one stands in each room it joins
      const ex = EXITS.find((x) => x.gate === gt.id), gx = ex ? (ex.x0 + ex.x1) / 2 : gt.at ? gt.at[0] : null, gy = ex ? Math.round(ex.y0 + (ex.y0 < 0 ? 0.5 : 1)) : gt.at ? gt.at[1] : 0; if (gx === null) continue;
      for (let k = -3; k <= 3; k++) { const h = 1.55 + Math.sqrt(Math.max(0, 1 - (k / 3.4) ** 2)) * 1.1, lift = u * h; if (h - lift > 0.05) box(M, gx + k * 0.36 - 0.045, gy + lift, -2.55, gx + k * 0.36 + 0.045, gy + h, -2.46, [0.2, 0.21, 0.25], 0, 0); }
      for (const y of [0.5, 1.4]) if (y + u * 3 < 2.4) box(M, gx - 1.2, gy + y + u * 2.6, -2.5, gx + 1.2, gy + y + 0.09 + u * 2.6, -2.42, [0.2, 0.21, 0.25], 0, 0);
    } else for (const r of gt.closed || []) {   // a root gate: sinks into the ground
      for (let x = r[0]; x < r[1]; x += 0.5) tube(M, [[x + 0.25, r[2] - 0.2 - u * (r[3] - r[2]), -1.6], [x + 0.25 + Math.sin(x * 3) * 0.15, r[2] + (r[3] - r[2]) * 0.55 - u * (r[3] - r[2]), -1.4], [x + 0.25, r[3] - u * (r[3] - r[2]), -1.6]], [0.28, 0.22, 0.08], 6, C.barkDark, 10, 0);
    }
    if (gt.lever) {                    // a lever on a stump: tips over when he touches it
      const [lx, ly] = gt.lever, base = [lx, Math.floor(ly - 0.5), -0.9];
      box(M, lx - 0.3, base[1] - 0.2, -1.2, lx + 0.3, base[1] + 0.35, -0.6, C.woodDark, 2, 0);
      const la = lerp(-0.5, 0.9, op ? easeIO((t - op.t) / 0.25) : 0) * (gt.dir || 1);
      const ld = [Math.sin(la), Math.cos(la), 0];
      rbox(M, [lx + ld[0] * 0.45, base[1] + 0.35 + ld[1] * 0.45, -0.9], 0.09, 0.9, 0.09, alongY(ld, [0, 0, 1]), C.wood, 2, 0);
      rbox(M, [lx + ld[0] * 0.92, base[1] + 0.35 + ld[1] * 0.92, -0.9], 0.2, 0.2, 0.2, rotZ(-la), C.cap, 6, 0);
    }
  }
  // springy caps: pressed flat as he lands, then wobbling back
  BOUNCES.forEach((b, i) => { const x = (b.x0 + b.x1) / 2; if (Math.abs(x - g.cam.x) > 30) return; const s = t - ((g.sprung || {})[i] ?? -99), q = s < 1.4 ? Math.cos(s * 21) * Math.exp(-s * 4.2) : 0.025 * Math.sin(t * 1.4 + i * 2); springCap(M, x, TOP[Math.floor(x)], b.y - 0.16 * Math.max(0, q), (b.x1 - b.x0) / 2 + 0.25, q, b.col || C.capTeal, i); });
  // veils: a few sheets of drifting dark, thinning out at the sides; they part where he goes through (material 17 in the shader)
  VEILS.forEach((v, i) => { const since = t - ((g.veils || {})[i] ?? -99), k = since < 0.06 ? since / 0.06 : 1 - sstep(0.35, 1.5, since), mid = (v.x0 + v.x1) / 2, w = (v.x1 - v.x0) / 2 + 1.1;
    for (let j = 0; j < 7; j++) { const z = -4.4 + j * 0.62, o = Math.sin(j * 2.1) * 0.3, id = i * 7 + j, y0 = v.y0 - 0.1, y1 = v.y1 + 0.2, b = [[mid - w + o, y0, z], [mid + w + o, y0, z], [mid + w + o, y1, z], [mid - w + o, y1, z]].map((p, q) => vtx(M, p, [0, 0, 1], [k, q === 1 || q === 2 ? 1 : 0, j / 6], 17, id + (q > 1 ? 0.9 : 0))); M.i.push(b[0], b[1], b[2], b[0], b[2], b[3]); } });
  for (const pk of PICKUPS) if (!g.has[pk.ability]) {   // the ability waits on a mossy stump, turning slowly
    const yb = Math.floor(pk.y - 0.6), sp = t * 0.8, bob = Math.sin(t * 1.7) * 0.08;
    tube(M, [[pk.x, yb - 0.1, -0.6], [pk.x, yb + 0.25, -0.6]], [0.42, 0.36], 8, C.bark, 10, 0);
    if (pk.ability === 'glide') card(M, [pk.x, pk.y - 0.35 + bob, -0.4], [Math.cos(sp), 0, Math.sin(sp)], [0, 1, 0], 0.8, 1.3, [Math.sin(sp), 0, -Math.cos(sp)], C.leafWarm.map((v) => v * 1.5), 0, 12);
    if (pk.ability === 'dash') box(M, pk.x - 0.12, pk.y - 0.2 + bob, -0.5, pk.x + 0.12, pk.y + 0.04 + bob, -0.26, [1, 0.86, 0.95], 6, 1.2);
    if (pk.ability === 'light') box(M, pk.x - 0.16, pk.y - 0.26 + bob, -0.56, pk.x + 0.16, pk.y + 0.06 + bob, -0.24, [1, 0.95, 0.75], 6, 1.2);   // the lamp's spark (it glows by its sprites too)
  }
  // ghost paths: once he has the light, a thin bright tread to stand on; the rest of each one is light (glowMesh)
  for (const p of GHOSTLY) if (g.has[p.needs]) {
    const k = ghostK(g, p), y1 = p.y !== undefined ? p.y : p.y1; if (k <= 0.02) continue;
    const mid = (p.x0 + p.x1) / 2, half = (p.x1 - p.x0) / 2 * k; box(M, mid - half + 0.05, y1 - 0.07, -0.85, mid + half - 0.05, y1, 0.25, [0.34, 0.92, 0.98], 6, 0.80 + 0.08 * Math.sin(t * 1.6 + p.x0));
  }
  if (LV.critters) for (const c of LV.critters) critter(M, g, c);
  if (LV.moving) LV.moving(M, { g, t, vtx, clamp, easeIO });       // a level's own moving things (the cottage's door)
  // the leaf he glides under, held over his head like an umbrella
  const A = g.a, P = g.p;
  if (A.glide > 0.03 && g.has.glide) {
    const pos = clawdPos(g, a), k = A.glide, f = P.face, wob = Math.sin(t * 7) * 0.06;
    const base = [pos.x - f * 0.9 * k, pos.y + 0.8 + 0.45 * k, pos.z - 0.1];
    card(M, base, norm([0, 0.55, 1]), norm([f, 0.15 + wob, 0]), 1.7 * k, 2.2 * k, norm([0, 0.8, 0.6]), C.leafWarm.map((v) => v * 1.4), 0, 12);   // tipped toward the camera so its face shows
    tube(M, [[pos.x + f * 0.2, pos.y + 0.45, pos.z + 0.25], [base[0] + f * 0.6 * k, base[1] + 0.05, pos.z]], [0.03, 0.025], 3, C.leafDeep, 3, 0);
  }
}
// Clawd, rebuilt each frame from his state and pose: a coral block with dark eyes, stubby claws and four legs
function clawdMesh(g, a) {
  const M = Mesh(), P = g.p, A = g.a, t = g.t, s = CLAWD_SCALE;
  propsMesh(M, g, a);
  const pos = clawdPos(g, a); if (pos.fade <= 0.02) return packMesh(M);
  const { x, y } = pos, z0 = pos.z;
  const vy = P.vy, kv = clamp(vy / JUMPV, -1, 1), air = A.air * (1 - A.sit), stride = A.stride * (1 - A.sit);
  const nap = g.mode === 'title' ? 1 : A.wake;
  const sw = A.swim || 0, su = P.strokeT !== undefined ? (t - P.strokeT) / 0.6 : 9, stroke = su < 1 ? Math.sin(su * Math.PI) : 0;
  // squash and stretch: the spring, a quick crouch just after take-off (his anticipation), a stretch on the way up
  const since = t - A.takeoff;
  let sq = A.sq + (since >= 0 && since < 0.06 ? -0.22 * Math.sin(since / 0.06 * Math.PI) : 0) + air * clamp(kv, -0.3, 1) * 0.1;
  sq += Math.sin(t * (nap ? 1.4 : 2.3)) * (nap ? 0.03 : 0.012) * (1 - air);           // breathing
  sq -= nap * 0.12;                                                                     // curled up for his nap
  sq -= 0.42 * (A.dash || 0);                                                           // drawn out long and low in a dash
  const bw = 0.92 * s * (1 - sq * 0.5), bh = 0.5 * s * (1 + sq), bd = 0.62 * s * (1 - sq * 0.3);
  const legH = 0.17 * s * (1 - nap * 0.6);
  // the body's height: bobbing with the scuttle, on the bench seat when sitting
  const bob = stride * Math.abs(Math.sin(A.legPh)) * 0.045 * (0.5 + A.run);
  const seat = A.sit * 0.42;
  const by = y + legH * (1 - A.sit) + seat + bh / 2 + bob - nap * 0.04 + sw * Math.sin(t * 2.2) * 0.05;
  // tilt in the screen plane: leaning into the run, the double-jump flip, a lean off the wall
  const flipU = A.flip > 0 ? (t - A.flip) / 0.4 : 2;
  const flip = flipU < 1 ? -P.face * 2 * Math.PI * easeIO(flipU) : 0;
  // swimming: the body tips forward toward where he swims (more as he moves), bobs, and dips into each stroke
  const swimLean = sw * (-P.face * (0.22 + 0.22 * clamp(Math.abs(P.vx) / (TU.runMax * 0.6), 0, 1)) + P.face * 0.18 * stroke);
  const lean = -P.face * (A.run * 0.16 * (1 - air) + air * clamp(P.vx / TU.runMax, -1, 1) * P.face * 0.1) * (1 - sw) + (P.wall ? P.wall * 0.18 * A.cling : 0) + swimLean - P.dashDir * 0.12 * (A.dash || 0);
  const R = mulR(rotZ(lean + flip), rotY(A.yaw));
  const ctr = [x, by, z0];
  const at = (lx, ly, lz) => { const d = appR(R, [lx, ly, lz]); return [ctr[0] + d[0], ctr[1] + d[1], ctr[2] + d[2]]; };
  const fadeCol = (c) => c.map((v) => v * pos.fade);
  const coral = fadeCol(C.clawd), coralDk = fadeCol(C.clawd.map((c) => c * 0.8)), eye = fadeCol(C.eye);
  rbox(M, ctr, bw, bh, bd, R, coral, 4, 0);
  // a slightly smaller top so the block reads with soft edges
  rbox(M, at(0, bh * 0.08, 0), bw * 1.02, bh * 0.82, bd * 0.9, R, coral, 4, 0);
  // eyes: blink, glance, shut for the nap, wide when falling fast
  const open = nap > 0.5 ? 0.12 : A.blinkT > 0 ? 0.15 : 1, wide = 1 + Math.max(0, -kv) * air * 0.25;
  for (const ex of [-0.2, 0.2]) {
    const gx = A.glance * 0.04 + (A.idle > 2.2 ? 0 : P.face * 0.03);
    rbox(M, at(ex * s + gx, 0.06 * s, bd / 2 + 0.01), 0.09 * s * wide, 0.14 * s * open * wide, 0.03, R, eye, 4, 1);
  }
  // claws: pumping with the scuttle, up in the air, braced on landing, resting on the knees when sitting
  const landK = Math.max(0, 1 - (t - A.land) / 0.18) * clamp(A.landV / 14, 0, 1);
  for (const sd of [-1, 1]) {
    const pump = Math.sin(A.legPh + (sd > 0 ? 0 : Math.PI)) * 0.05 * stride;
    // idle fidget: every few seconds one claw gives a little wave (two clacks)
    const fid = A.idle > 3 ? (A.idle - 3) % 5.5 : 9, wave = sd === P.face && fid < 0.9 ? Math.sin(fid / 0.9 * Math.PI) * (0.6 + 0.4 * Math.sin(fid * 22)) : 0;
    // a breast stroke: both claws reach up and out, then sweep down and back; between strokes they scull gently
    const scull = Math.sin(t * 3.1 + (sd > 0 ? 0 : 1.7)) * 0.04;
    const swimUp = su < 1 ? lerp(0.2, -0.14, easeIO(su)) : scull, swimOut = su < 1 ? 0.04 + 0.1 * Math.sin(su * Math.PI) : 0.03;
    const up = (air * (0.08 + 0.1 * Math.max(0, -kv)) - landK * 0.08 + A.sit * -0.05 + (A.cling ? 0.06 : 0)) * (1 - sw) + sw * swimUp;
    const out = (air * 0.04 + landK * 0.05) * (1 - sw) + sw * swimOut;
    const cl = at(sd * (bw / 2 + 0.07 + out + wave * 0.06), -0.02 + up + pump + wave * 0.22, 0.02 + A.sit * 0.12 + wave * 0.08);
    rbox(M, cl, 0.17 * s, 0.14 * s, 0.22 * s, R, coral, 4, 0);
    // a little pincer notch on top
    rbox(M, appR(R, [sd * 0.05, 0.08, 0.06]).map((v, i) => v + cl[i]), 0.06 * s, 0.05 * s, 0.1 * s, R, coralDk, 4, 0);
  }
  // legs: four in a row; on the ground each foot stays planted through its stance, then swings forward
  const hipsX = [-0.33, -0.12, 0.12, 0.33];
  const md = P.vx >= 0 ? 1 : -1;
  for (let i = 0; i < 4; i++) {
    const hip = at(hipsX[i] * s, -bh / 2 + 0.02, 0.05);
    let foot;
    if (A.sit > 0.5) {                                  // dangling over the seat edge, swinging
      const sw = Math.sin(t * 2.1 + i * 1.3) * 0.06;
      foot = [hip[0] + sw * 0.4, hip[1] - 0.26, hip[2] + 0.12 + sw];
    } else {
      // ground: stance sweeps back under the body, swing lifts forward
      const ph = (A.legPh + (i % 2) * Math.PI) % (2 * Math.PI), u = ph / Math.PI;
      const off = u < 1 ? STRIDE / 2 - STRIDE * u : -STRIDE / 2 + STRIDE * (u - 1);
      const lift = u < 1 ? 0 : Math.sin((u - 1) * Math.PI) * 0.09 * (0.6 + A.run * 0.6);
      const gnd = [hip[0] + md * off * stride * 0.5 + (hipsX[i] * 0.15) * landK, y + lift * stride + 0.02, z0 + 0.05];
      // air: tucked on the way up, spread at the apex, reaching down when falling; gripping the wall on a cling
      const spread = hipsX[i] * (0.5 + 0.6 * (1 - Math.abs(kv)));
      const airF = [hip[0] + spread - P.vx * 0.012, hip[1] - legH * (kv > 0 ? 0.55 : 0.9 + 0.7 * -kv), hip[2] + (kv > 0 ? -0.05 : 0.05)];
      const sw = A.swim || 0;          // swimming: the legs paddle in pairs, quicker on a stroke
      if (sw > 0.01) { const ph = t * (7 + 5 * clamp(P.vy / 4, 0, 1)) + (i % 2) * Math.PI + (i > 1 ? 0.6 : 0);
        airF[0] += Math.sin(ph) * 0.16 * sw * (hipsX[i] < 0 ? -1 : 1); airF[1] += (Math.cos(ph) * 0.07 - 0.05) * sw; }
      foot = mixv(gnd, airF, air);
      if (A.cling > 0.05) {
        const wx = P.wall > 0 ? P.x + TU.w + 0.02 : P.x - 0.02;
        const wf = [wx, hip[1] - 0.05 + ((i % 2) ? 0.08 : -0.08) + Math.sin(t * 18 + i) * 0.03, z0 + 0.05 + (i - 1.5) * 0.08];
        foot = mixv(foot, wf, A.cling);
      }
      if (nap) foot = mixv(foot, [hip[0] + hipsX[i] * 0.3, y + 0.02, z0 + 0.1], nap);
    }
    const d = sub(foot, hip), len = Math.max(0.04, Math.hypot(...d));
    const mid = [(hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2, (hip[2] + foot[2]) / 2];
    rbox(M, mid, 0.09 * s, len, 0.12 * s, alongY(d, appR(R, [0, 0, 1])), coralDk, 4, 0);
    rbox(M, foot, 0.11 * s, 0.05, 0.14 * s, rotY(A.yaw), coralDk, 4, 0);
  }
  return packMesh(M);
}

// camera-facing glow sprites: wisps, Clawd's glow and trail, fireflies, lanterns, bursts, light shafts
// where a collected wisp is: circling Clawd, a little behind him, each on its own orbit
function followerPos(g, k, n, cx, cy, cz) {
  // a loose ring behind and above him, so they frame him rather than crowd his outline
  const t = g.t, an = t * (0.55 + 0.07 * (k % 3)) + k * 2.39996, r = 0.95 + 0.16 * (k % 5) + 0.06 * Math.sin(t * 1.3 + k);
  const lag = 0.45 * clamp(-g.p.vx / TU.runMax, -1, 1);
  return [cx + Math.cos(an) * r * 1.15 + lag, cy + 0.75 + Math.sin(an * 1.3) * 0.45 + 0.1 * Math.sin(t * 2.3 + k), cz - 1.1 - 0.5 * (0.5 + 0.5 * Math.sin(an))];
}
function glowMesh(g, a, camR, camU, lk, eye) {
  const M = Mesh();
  const spr = (p, r, col, k, core = 0) => {
    const R = camR.map((v) => v * r), U = camU.map((v) => v * r);
    const c = (sx, sy) => [p[0] + R[0] * sx + U[0] * sy, p[1] + R[1] * sx + U[1] * sy, p[2] + R[2] * sx + U[2] * sy];
    const i = vtx(M, c(-1, -1), [-1, -1, 0], col, k, core), j = vtx(M, c(1, -1), [1, -1, 0], col, k, core), l = vtx(M, c(1, 1), [1, 1, 0], col, k, core), m = vtx(M, c(-1, 1), [-1, 1, 0], col, k, core);
    M.i.push(i, j, l, i, l, m);
  };
  // a bar of light from a to b, w0 and w1 wide at its ends; kind 2 is a soft shaft, 3 a ghost path's body (bright along its top)
  const camN = cross(camR, camU);
  const bar = (p, q, w0, w1, col, k, kind = 2) => { const d = sub(q, p), side = norm(cross(camN, d)), v = (o, w, sx, sy) => vtx(M, [o[0] + side[0] * w, o[1] + side[1] * w, o[2] + side[2] * w], [sx, sy, 0], col, k, kind);
    const i0 = v(p, -w0, -1, -1), i1 = v(p, w0, 1, -1), i2 = v(q, w1, 1, 1), i3 = v(q, -w1, -1, 1); M.i.push(i0, i1, i2, i0, i2, i3); };
  const t = g.t, P = g.p, camX = lerp(g.cam.px, g.cam.x, a);
  const wispCol = mixv([1.0, 0.8, 0.48], [0.62, 0.9, 1.0], lk), wispCore = mixv([1, 0.95, 0.8], [0.9, 1, 1], lk);
  for (const w of g.wisps) {
    if (w.got >= 0 || w.gone || Math.abs(w.x - camX) > 26) continue;
    const y = w.y + Math.sin(t * 2 + w.x) * 0.12;
    spr([w.x, y, 0.1], 1.1, wispCol, 0.45, 0); spr([w.x, y, 0.12], 0.18, wispCore, 0.95, 1);
    for (let k = 0; k < 4; k++) { const an = t * 1.6 + k * 1.6 + w.x; spr([w.x + Math.cos(an) * 0.5, y + Math.sin(an * 1.3) * 0.35, 0.1 + Math.sin(an) * 0.3], 0.07, wispCore, 1.3, 1); }
  }
  // Clawd's glow and a short trail of light behind him
  const pos = clawdPos(g, a), cx = pos.x, cy = pos.y + 0.38 + g.a.sit * 0.4, cz = pos.z, fd = pos.fade;
  // the glow sits just behind him, so his body stands against it with a lit rim
  spr([cx, cy, cz - 0.7], 2.9, [1.0, 0.6, 0.38], (0.14 + 0.30 * lk) * fd, 0);   // softer at dusk, where a bright halo is as bright as he is
  spr([cx, cy + 0.05, cz - 0.6], 1.05, [1.0, 0.82, 0.62], (0.32 + 0.43 * lk) * fd, 0);
  for (let k = 0; k < g.trail.length; k++) { const [x, y, age] = g.trail[k], f = Math.max(0, 1 - (t - age) / 0.45); if (f <= 0) continue;
    spr([x, y + 0.3, 0.3], 0.28 * f + 0.05, [1.0, 0.72, 0.45], 0.55 * f, 0); }
  // the garden's lights, one for each wisp brought home; at the finale they rise, and stay in the sky as he is
  const fin = g.mode === 'end' && g.finale, camF = cross(camU, camR), starAt = (i) => { const [u, v] = FIGURE[i]; if (fin) return [0, 1, 2].map((c) => eye[c] + camF[c] * 92 + camR[c] * (-9 + u * 11.5) + camU[c] * (13 + v * 11.5)); return [eye[0] - 14 + u * 8.8, eye[1] + 8.4 + v * 8.8, eye[2] - 92]; };
  const nHome = Math.min(g.home || 0, GARDEN.length, FIGURE.length);
  if (GARDEN.length) for (let i = 0; i < nHome; i++) { let p = GARDEN[i]; const tw = 0.75 + 0.25 * Math.sin(t * (0.8 + 0.7 * h1(i)) + i * 2.4), c = mixv([1, 0.76, 0.40], wispCol, 0.1 + 0.35 * h1(i * 3.1));
    if (Math.abs(p[0] - camX) < 34) { spr(p, 0.62, c, 0.34 * tw, 0); spr(p, 0.085, mixv(c, [1, 1, 1], 0.5), 1.1 * tw, 1); }
    if (!fin) continue;
    p = [p[0], p[1] + 0.05 * Math.sin(t * 1.1 + i), p[2]]; let far = 0;
    const u = easeIO((g.endT - 2 - (i * 37 % 100) * 0.055) / 4.4); if (u <= 0) continue; { const s = starAt(i), w = u * u * (3 - 2 * u), an = i * 0.7 + u * 7, r = 3.2 * Math.sin(u * Math.PI); p = [lerp(p[0], s[0], w) + Math.cos(an) * r, lerp(p[1], s[1], u) + Math.sin(an) * r * 0.5 + 3 * Math.sin(u * Math.PI), lerp(p[2], s[2], w * w * w)]; far = w * w * w; }
    spr(p, lerp(0.7, 2.2, far), c, 0.34 * tw, 0); spr(p, lerp(0.10, 0.55, far), mixv(c, [1, 1, 1], 0.6), 1.2 * tw, 1); }
  if (g.stars && !fin && !LV.cave && lk > 0.05) { const k = lk;   // (at dusk the sky is too bright for it)
    for (let i = 0; i < FIGURE.length; i++) { const tw = 0.7 + 0.3 * Math.sin(t * (0.6 + h1(i)) + i * 1.7), p = starAt(i); spr(p, 0.48, [0.88, 0.95, 1], 1.1 * tw * k, 1); spr(p, 1.5, [0.5, 0.7, 1], 0.14 * tw * k, 0); } }
  // the wisp dash: a comet's tail of his own light
  const dk = g.a.dash || 0, dd = P.dashDir || 1;
  if (dk > 0.02) { bar([cx - dd * (0.6 + 3.4 * dk), cy, cz - 0.25], [cx + dd * 0.9, cy, cz - 0.25], 0.12, 0.75, [1, 0.66, 0.36], 0.85 * dk * fd); bar([cx - dd * (0.4 + 2.4 * dk), cy + 0.02, cz - 0.2], [cx + dd * 0.7, cy + 0.02, cz - 0.2], 0.05, 0.34, [1, 0.93, 0.8], 1.0 * dk * fd); spr([cx + dd * 0.3, cy, cz - 0.5], 1.5, [1, 0.8, 0.6], 0.5 * dk * fd, 0); }
  // rising air: streaks and seeds going up, slower and fading at the top
  for (const w of WINDS) { const mid = (w.x0 + w.x1) / 2, wd = w.x1 - w.x0, H = w.y1 - w.y0; if (Math.abs(mid - camX) > 28) continue;
    for (let k = 0; k < H * 2.2; k++) { const u = (t * (w.v * 0.9 / H) * (0.7 + 0.6 * h1(k)) + h1(k * 3.7)) % 1, y = w.y0 + H * (1 - (1 - u) ** 1.25), x = mid + (h1(k * 1.9) - 0.5) * wd + Math.sin(u * 9 + k) * 0.3, z = -2.6 + h1(k * 5.3) * 3, f = Math.sin(u * Math.PI);
      if (k % 3 === 0) spr([x, y, z], 0.055, [0.85, 0.95, 1], 0.9 * f, 1); else bar([x, y, z], [x + 0.2 * Math.sin(k + t), y + 2.2, z], 0.07, 0.05, mixv([1, 0.9, 0.75], [0.65, 0.88, 1], lk), 0.75 * f); } }
  BOUNCES.forEach((b, i) => { const x = (b.x0 + b.x1) / 2; if (Math.abs(x - camX) > 28) return; const s = t - ((g.sprung || {})[i] ?? -99); spr([x, b.y - 0.4, 0.1], (b.x1 - b.x0) * 0.8, b.col || [0.3, 0.95, 0.9], 0.14 + (s < 0.8 ? 0.4 * (1 - s / 0.8) : 0), 0); });
  // motes along the veils
  VEILS.forEach((v, i) => { const mid = (v.x0 + v.x1) / 2; if (Math.abs(mid - camX) > 26) return; for (let j = 0; j < 10; j++) { const u = (t * (0.07 + 0.05 * h1(j + i)) + h1(j * 3.7 + i)) % 1; spr([mid + (h1(j * 1.9 + i) - 0.5) * 2.4 + Math.sin(t + j) * 0.15, v.y0 + u * (v.y1 - v.y0), 0.2], 0.05, [0.72, 0.5, 1], 0.9 * Math.sin(u * Math.PI), 1); } spr([mid, (v.y0 + v.y1) / 2, -1], (v.y1 - v.y0) * 0.5, [0.4, 0.2, 0.9], 0.10, 0); });
  // the wisps he has gathered circle him; at the end they drift to the cottage windows
  const got = g.wisps.filter((w) => w.got >= 0 && !w.gone).concat(g.carried || []).sort((u, v) => u.got - v.got);
  got.forEach((w, k) => {
    let p = followerPos(g, k, got.length, cx, cy - 0.38, cz);
    const join = clamp((t - w.got) / 0.6, 0, 1); p = mixv([w.x, w.y, 0.1], p, easeIO(join));
    let fadeW = 1;
    if (g.mode === 'end' && HOUSE) { const u = easeIO((g.endT - 0.6 - (k * 0.12) / Math.max(1, got.length / 16)) / 1.8); const win = WINDOWS[k % WINDOWS.length]; p = mixv(p, win, u); fadeW = 1 - 0.9 * u; }
    const crowd = 1 / Math.sqrt(Math.max(1, got.length / 5));   // the more he carries, the softer each one
    spr(p, 0.34, wispCol, 0.14 * fadeW * crowd, 0); spr(p, 0.065, wispCore, (0.55 + 0.3 * crowd) * fadeW, 1);
  });
  // cottage windows, brighter as the wisps arrive; lit lanterns along the path
  const endGlow = g.mode === 'end' ? easeIO((g.endT - 1.5) / 1.5) : 0;
  for (const w of WINDOWS) spr([w[0], w[1], w[2] + 0.15], 0.9 + 0.4 * endGlow, [1, 0.7, 0.36], 0.25 + 0.35 * lk + endGlow * 0.35, 0);
  if (HOUSE && endGlow > 0) spr([HOUSE.x, HOUSE.y + 0.65, HOUSE.z + 1.4], 0.8 * endGlow, [1, 0.75, 0.42], 0.5 * endGlow, 0);
  if (LV.glow) LV.glow(spr, { g, t, lk, camX, bar });
  // ghost paths: a shimmer of motes where one waits; once he has the light, a body of light under the tread that brightens and
  // ripples where he stands, and motes rising off it
  for (const p of GHOSTLY) { if (Math.abs((p.x0 + p.x1) / 2 - camX) > 30) continue;
    const y = p.y !== undefined ? p.y : p.y1, y0 = p.y !== undefined ? p.y - 0.62 : p.y0, k = g.has[p.needs] ? ghostK(g, p) : 0, len = p.x1 - p.x0, mid = (p.x0 + p.x1) / 2, half = len / 2 * k, col = [0.30, 0.95, 0.90];
    if (k > 0.02) {
      const on = P.grounded && Math.abs(P.y - y) < 0.05 && P.x + TU.w > p.x0 && P.x < p.x1 ? 1 : 0, hw = Math.max((y - y0) / 2, 0.42);
      bar([mid - half, y - hw - 0.04, 0.27], [mid + half, y - hw - 0.04, 0.27], hw, hw, col, (0.80 + 0.10 * Math.sin(t * 1.3 + p.x0) + 0.3 * on) * k, 3);
      spr([mid, y - 0.2, -0.5], len * 0.55, col, 0.10 * k, 0);
      if (on) { const u = (t * 1.4) % 1; for (const sd of [-1, 1]) { const x = clamp(P.x + TU.w / 2 + sd * u * 2.2, p.x0, p.x1); spr([x, y, 0.05], 0.28, [0.6, 1, 0.95], 0.5 * (1 - u), 0); } }
      for (let i = 0; i < len * 1.2; i++) { const u = (t * (0.16 + 0.1 * h1(i + p.x0)) + h1(i * 3.1 + p.x0)) % 1, x = p.x0 + 0.2 + h1(i * 7.7 + p.x0) * (len - 0.4) + Math.sin(t * 0.9 + i) * 0.15; spr([x, y + u * 1.3, -0.5 + h1(i * 1.9) * 0.8], 0.05, [0.6, 1, 0.95], 0.9 * Math.sin(u * Math.PI) * k, 1); }
    }
    if (k < 0.98) for (let i = 0; i < len * 2.2; i++) { const x = p.x0 + 0.2 + h1(i * 5.3 + p.x0) * (len - 0.4), tw = Math.max(0, Math.sin(t * (0.6 + 0.5 * h1(i)) + i * 2.1)); spr([x, y - 0.1 + 0.12 * Math.sin(t * 0.8 + i), -0.3], 0.10 + 0.06 * h1(i * 2.7), [0.45, 1, 0.92], 0.55 * tw * tw * (1 - k), 1); if (i % 3 === 0) spr([x, y - 0.1, -0.35], 0.5, col, 0.10 * tw * (1 - k), 0); }
  }
  for (const pk of PICKUPS) if (pk.ability === 'dash' && !g.has.dash && Math.abs(pk.x - camX) < 26) for (let k = 0; k < 14; k++) { const an = t * 3.2 - k * 0.2; spr([pk.x + Math.cos(an) * 0.75, pk.y - 0.08 + Math.sin(an) * 0.28, -0.4 + Math.sin(an) * 0.5], 0.14 * (1 - k / 15), [1, 0.8, 0.95], 1.1 * (1 - k / 15), 1); }
  for (const pk of PICKUPS) if (!g.has[pk.ability] && Math.abs(pk.x - camX) < 26) { spr([pk.x, pk.y, -0.2], 1.8, [1, 0.85, 0.45], 0.45 + 0.1 * Math.sin(t * 2), 0); spr([pk.x, pk.y, -0.1], 0.25, [1, 0.95, 0.8], 0.9, 1); }
  for (const gt of GATES) if (gt.lever && !g.opened[gt.id] && Math.abs(gt.lever[0] - camX) < 26) spr([gt.lever[0] + 0.4 * (gt.dir || 1), Math.floor(gt.lever[1] - 0.5) + 1.2, -0.8], 0.7, [1, 0.6, 0.3], 0.35 + 0.15 * Math.sin(t * 3), 0);
  for (const l of g.lanterns) { if (Math.abs(l.x - camX) > 26) continue; const ly = groundH(l.x, -3.6) + 1.12;
    const on = l.lit < 0 ? 0 : easeIO((t - l.lit - 0.5) / 0.6), fl = 0.9 + 0.1 * Math.sin(t * 9 + l.x) * Math.sin(t * 5.3 + l.x * 2);
    if (on > 0) { spr([l.x, ly + 0.1, -3.3], 1.6, [1, 0.72, 0.4], 0.5 * on * fl, 0); spr([l.x, ly + 0.1, -3.32], 0.22, [1, 0.92, 0.75], 1.1 * on * fl, 1); } }
  // sparks flying from Clawd to the lanterns
  for (const s of g.sparks) { const u = easeIO((t - s.t) / 0.55); if (u >= 1) continue; const p = [lerp(s.x0, s.x1, u), lerp(s.y0, s.y1, u) + Math.sin(u * Math.PI) * 1.4, lerp(0.2, s.z1, u)];
    spr(p, 0.35, wispCol, 0.6, 0); spr(p, 0.08, wispCore, 1.2, 1); }
  // chimney smoke: soft puffs drifting up from the cottage
  if (HOUSE) for (let k = 0; k < 10; k++) { const u = (t * 0.12 + k / 10) % 1, sm = HOUSE.smoke || [HOUSE.x + 1.02, HOUSE.y + 4.2, HOUSE.z - 0.3], p = [sm[0] + u * 1.2 + Math.sin(t * 0.7 + k) * 0.2 * u, sm[1] + u * 4.5, sm[2]];
    if (Math.abs(p[0] - camX) < 26) spr(p, 0.3 + u * 1.1, mixv([0.6, 0.5, 0.5], [0.35, 0.45, 0.65], lk), 0.08 * (1 - u) * Math.min(1, u * 6), 0); }
  // fireflies and motes in depth: gold at dusk, green-cyan at night; more in the grove, the ravine and on the path
  const fcol = mixv([1, 0.82, 0.5], [0.55, 1.0, 0.75], lk);
  for (let i = 0; i < 330; i++) {
    const x0 = h1(i * 7.7) * (W + 10) - 5; if (Math.abs(x0 - camX) > 20) continue;
    if (h1(i * 2.9) > growth(x0) + 0.25) continue;
    const z = lerp(-9, 3.5, h1(i * 3.3)), sp = 0.12 + 0.3 * h1(i);
    const base = h1(i * 6.1) < 0.6 ? Math.min(3, colTopG(Math.max(0, Math.min(W - 1, Math.floor(x0))))) : 3;
    const x = x0 + Math.sin(t * sp + i) * 1.4, y = base + ((h1(i * 1.9) * 13 + t * sp * 0.5) % 13) + Math.sin(t * 1.3 + i) * 0.3;
    const blink = 0.5 + 0.5 * Math.sin(t * (1.2 + h1(i) * 2) + i);
    spr([x, y, z], 0.06 + 0.05 * h1(i * 5), fcol, (0.6 + 0.9 * lk) * blink, 1);
    if (h1(i * 9) > 0.7) spr([x, y, z], 0.45, fcol, 0.15 * blink * (0.5 + lk), 0);
  }
  // light shafts through the canopy gaps: long soft quads leaning away from the light
  const shaftCol = mixv([1.0, 0.72, 0.42], [0.45, 0.7, 1.0], lk);
  for (const [sx, sz] of SHAFTS) {
    if (Math.abs(sx - camX) > 22) continue;
    const top = [sx - 2.2, 17 + TOP[Math.max(0, Math.min(W - 1, Math.round(sx)))] - 4, sz], bot = [sx + 2.6, Math.max(TOP[Math.max(0, Math.min(W - 1, Math.round(sx + 2.6)))], 1) - 0.2, sz + 1.5];
    const k = (0.32 + 0.12 * Math.sin(t * 0.5 + sx * 1.7)) * (1 - 0.55 * lk) * (0.6 + 0.8 * h1(sx * 2.3)), w = 0.7 + 0.9 * h1(sx);
    const d = sub(bot, top), side = norm(cross(d, [0, 0, 1])).map((v) => v * w);
    const i0 = vtx(M, [top[0] - side[0] * 0.6, top[1] - side[1] * 0.6, top[2]], [-1, -1, 0], shaftCol, k, 2), i1 = vtx(M, [top[0] + side[0] * 0.6, top[1] + side[1] * 0.6, top[2]], [1, -1, 0], shaftCol, k, 2);
    const i2 = vtx(M, [bot[0] + side[0] * 1.4, bot[1] + side[1] * 1.4, bot[2]], [1, 1, 0], shaftCol, k, 2), i3 = vtx(M, [bot[0] - side[0] * 1.4, bot[1] - side[1] * 1.4, bot[2]], [-1, 1, 0], shaftCol, k, 2);
    M.i.push(i0, i1, i2, i0, i2, i3);
  }
  for (let i = 0; i < 60 * (1 - lk); i++) { const [sx, sz] = SHAFTS[i % SHAFTS.length]; if (Math.abs(sx - camX) > 20) continue;
    const ty = 17 + TOP[Math.max(0, Math.min(W - 1, Math.round(sx)))] - 4;
    const f = (h1(i * 4.1) + t * 0.03 * (0.5 + h1(i))) % 1, px = sx - 2.2 + f * 4.8 + Math.sin(t + i) * 0.2, py = ty - f * 12;
    spr([px, py, sz + f * 1.5], 0.04, [1, 0.85, 0.6], 0.9 * (1 - lk) * (0.5 + 0.5 * Math.sin(t * 2 + i)), 1); }
  // bursts: wisp pick-ups, double-jump puffs, landing dust
  // bubbles: a thin stream from Clawd while he swims under the surface
  if (g.p.swimming && g.p.wet) for (let k = 0; k < 6; k++) { const u = ((t * 0.7 + k / 6) % 1), bx = cx + Math.sin(k * 2.3 + t * 3) * 0.15 + u * 0.2 * g.p.face, by = cy + 0.3 + u * 2.2;
    if (by < g.p.wet.top) spr([bx, by, cz + 0.2], 0.05 + 0.03 * (k % 2), [0.7, 0.95, 1], 0.9 * (1 - u), 1); }
  for (const b of g.bursts) {
    const age = t - b.t;
    if (b.kind === 'wisp') { for (let k = 0; k < 14; k++) { const an = k / 14 * Math.PI * 2, r = age * 3.4; spr([b.x + Math.cos(an) * r, b.y + Math.sin(an) * r, 0.2], 0.13 * (1 - age), wispCore, 1.4 * Math.max(0, 1 - age), 1); } spr([b.x, b.y, 0.2], 2.2 * (1 - age), wispCol, 0.8 * Math.max(0, 1 - age), 0); }
    else if (b.kind === 'splash') { for (let k = 0; k < 16; k++) { const an = Math.PI * (0.18 + 0.64 * h1(k * 3.3)), v = 3.5 + 4 * h1(k * 5.1), u = age * 1.1, y = b.y + Math.sin(an) * v * u - 6.5 * u * u; if (y > b.y - 0.1) spr([b.x + Math.cos(an) * v * u * 0.7, y, 0.3 * h1(k)], 0.09 + 0.05 * h1(k * 2), [0.75, 0.92, 1], 0.9 * Math.max(0, 1 - age), 1); } spr([b.x, b.y + 0.3, 0.2], 1.2 + age * 1.6, [0.6, 0.85, 1], 0.35 * Math.max(0, 1 - age * 1.4), 0); }
    else if (b.kind === 'dash') { for (let k = 0; k < 12; k++) { const r = age * (3 + 4 * h1(k)), f = Math.max(0, 1 - age * 2.4); spr([b.x - b.dir * r, b.y + (h1(k * 3) - 0.5) * (0.5 + age * 1.6), 0.1], 0.07 + 0.04 * h1(k * 5), [1, 0.86, 0.62], 1.1 * f, 1); } spr([b.x, b.y, 0], 0.5 + age * 3, [1, 0.75, 0.5], 0.5 * Math.max(0, 1 - age * 4), 0); }
    else if (b.kind === 'puff') { for (let k = 0; k < 8; k++) { const an = Math.PI * (1.1 + k / 7 * 0.8), r = age * 2.4; spr([b.x + Math.cos(an) * r, b.y + Math.sin(an) * r * 0.5, 0.1], 0.12 * Math.max(0, 1 - age * 2), [1, 0.85, 0.7], 1.0 * Math.max(0, 1 - age * 2), 1); } }
    else if (b.kind === 'kick') { for (let k = 0; k < 4; k++) { const r = age * 1.2 * (0.5 + k * 0.2); spr([b.x - g.p.face * r * 0.5, b.y + 0.06 + age * 0.5 + k * 0.03, 0.15 * k - 0.2], 0.05, fcol, 0.5 * Math.max(0, 1 - age * 3), 1); } }
    else { for (let k = 0; k < 8; k++) { const d = k < 4 ? -1 : 1, r = age * 1.6 * (0.4 + (k % 4) * 0.25); spr([b.x + d * r, b.y + 0.08 + age * 0.4, 0.2 * (k % 4) - 0.3], 0.07, fcol, 0.8 * Math.max(0, 1 - age * 2.5), 1); } }
  }
  return packMesh(M);
}

// ---------------------------------------------------------------------------
// the two looks Satej picked for 2.5D, lit the Ori way: light from behind, haze, glow
// ---------------------------------------------------------------------------
const LOOKS = {
  dusk: {
    sunCol: [1.6, 1.02, 0.55], fill: [0.30, 0.20, 0.24], sky: [0.40, 0.34, 0.48], gnd: [0.22, 0.15, 0.12], shade: [0.10, 0.07, 0.10], rim: [1.0, 0.66, 0.38],
    fog: [0.88, 0.54, 0.40], fogHi: [0.58, 0.44, 0.62], fogNF: [14, 72], glowFog: [1.0, 0.62, 0.36],
    skyTop: [0.24, 0.18, 0.42], skyHor: [0.98, 0.60, 0.36], skyLow: [0.85, 0.48, 0.40], cloud: [1.0, 0.62, 0.55], sunSky: [-0.3, 0.07, -1], glow: [1.0, 0.58, 0.26], disc: [1.25, 1.05, 0.75], stars: 0.15,
    grassA: [0.30, 0.40, 0.12], grassB: [0.70, 0.76, 0.26], leafK: [1.0, 0.95, 0.85], pool: 0.88, lightK: 1.0, capGlow: 0.0,
    gain: [1.03, 1.0, 0.96], lift: [0.035, 0.02, 0.04], vig: [0.62, 0.52, 0.62], sat: 1.12, bloom: 0.9,
  },
  blue: {
    sunCol: [0.6, 0.85, 1.45], fill: [0.08, 0.15, 0.32], sky: [0.16, 0.26, 0.54], gnd: [0.04, 0.09, 0.13], shade: [0.02, 0.05, 0.10], rim: [0.45, 0.75, 1.1],
    fog: [0.16, 0.32, 0.78], fogHi: [0.08, 0.16, 0.48], fogNF: [12, 70], glowFog: [0.26, 0.48, 0.98],
    skyTop: [0.03, 0.06, 0.24], skyHor: [0.12, 0.28, 0.74], skyLow: [0.10, 0.22, 0.56], cloud: [0.24, 0.40, 0.82], sunSky: [0.32, 0.16, -1], glow: [0.3, 0.48, 0.95], disc: [0.9, 0.97, 1.1], stars: 1.0,
    grassA: [0.05, 0.22, 0.16], grassB: [0.16, 0.62, 0.42], leafK: [0.55, 0.85, 0.85], pool: 0.8, lightK: 1.9, capGlow: 1.0,
    gain: [0.92, 1.0, 1.08], lift: [0.01, 0.02, 0.05], vig: [0.45, 0.52, 0.72], sat: 1.15, bloom: 1.25,
  },
};
const CAM_DIST = 16.5;   // the grove trial used 19.5; closer, so his animation reads (default, change freely)
const SUNDIR = norm([-0.38, 0.62, -0.69]);   // the key light comes from behind, low and to the left: rims and backlit leaves

// the camera of one frame: where it is and its matrices (frame() uses it, and the tools that only need the view)
function view(g, Wpx, Hpx, a) {
  const Cm = g.cam, cam = { x: lerp(Cm.px, Cm.x, a), y: lerp(Cm.py, Cm.y, a) };
  const zoom = lerp(Cm.pzoom, Cm.zoom, a), dive = lerp(Cm.pdive, Cm.dive, a), lift = lerp(Cm.plift, Cm.lift, a);
  const wide = clamp((zoom - 1) / 0.9, 0, 1), vista = wide * (LV.vistaCam || vistaK)(cam.x);
  const sway = Math.sin(g.t * 0.35) * 0.15;
  // at the overlook the camera climbs and looks down over the valley
  const eye = [cam.x - 0.4 + sway, cam.y + 3.4 + lift + 2.2 * wide + dive * 2.2 + 3.5 * vista, CAM_DIST * zoom];
  const at = [cam.x, cam.y + 0.45 + lift * 0.85 + 1.2 * wide - dive * 1.4 - 7 * vista, -1.2 - 7 * wide - 14 * vista];
  const NEAR = 0.3, FAR = 300;
  const V = lookAt(eye, at, [0, 1, 0]), Pm = persp(38 * Math.PI / 180, Wpx / Hpx, NEAR, FAR), VP = mul4(Pm, V);
  return { cam, zoom, dive, lift, wide, vista, eye, at, V, VP, NEAR, FAR };
}
function frame(g, lookKey, Wpx, Hpx, a) {
  const P = g.p, Cm = g.cam, { cam, zoom, dive, wide, vista, eye, V, VP, NEAR, FAR } = view(g, Wpx, Hpx, a);
  const lk = lookKey === 'dusk' ? 0 : lookKey === 'blue' ? 1 : blueAt(cam.x);
  const L = {}; for (const k in LOOKS.dusk) L[k] = typeof LOOKS.dusk[k] === 'number' ? lerp(LOOKS.dusk[k], LOOKS.blue[k], lk) : mixv(LOOKS.dusk[k], LOOKS.blue[k], lk);
  // down in the ravine: darker, and the mushrooms glow
  L.capGlow = Math.max(L.capGlow, dive * 0.9); L.pool = lerp(L.pool, 0.8, dive); L.sunCol = L.sunCol.map((c) => c * (1 - 0.35 * dive));
  if (LV.cave) { L.fill = L.fill.map((c) => c * 1.7); L.sky = L.sky.map((c, i) => c * [1.5, 1.9, 1.9][i]); L.gnd = L.gnd.map((c) => c * 1.7); }   // no moon down here: more light from all round, so the rock reads
  // under water: a thick green-blue haze close in, dimmer key light, a cooler grade and more bloom on what glows
  const wet = lerp(Cm.pwet || 0, Cm.wet || 0, a);
  if (wet > 0.001) {
    L.fog = mixv(L.fog, [0.02, 0.2, 0.24], 0.8 * wet); L.fogHi = mixv(L.fogHi, [0.02, 0.14, 0.2], 0.8 * wet); L.glowFog = mixv(L.glowFog, [0.1, 0.5, 0.5], 0.6 * wet);
    L.fogNF = [lerp(L.fogNF[0], 12, wet), lerp(L.fogNF[1], 42, wet)]; L.sunCol = L.sunCol.map((c) => c * (1 - 0.55 * wet));
    L.gain = mixv(L.gain, [0.82, 1.04, 1.1], wet); L.bloom = lerp(L.bloom, L.bloom * 1.4, wet); L.capGlow = Math.max(L.capGlow, wet);
  }
  // a view that stands open (LV.openAt(x), 0..1): the haze begins later and ends far off; and the level can say where the moon stands
  const open = LV.openAt ? LV.openAt(cam.x) * (1 - wet) * (1 - dive) : 0;
  if (LV.moonAt) L.sunSky = LV.moonAt(cam.x, lk, L.sunSky);
  const camR = [V[0], V[4], V[8]], camU = [V[1], V[5], V[9]];
  const SM = g.dof === false ? 1024 : 2048, ext = 28 * Math.max(1, 0.75 * zoom);
  const lc = [cam.x, cam.y + 2, -2];
  const LV0 = lookAt([lc[0] + SUNDIR[0] * 60, lc[1] + SUNDIR[1] * 60, lc[2] + SUNDIR[2] * 60], lc, [0, 1, 0]);
  const tx = 2 * ext / SM, o = xf(LV0, [0, 0, 0]);
  const snapX = o[0] - Math.round(o[0] / tx) * tx, snapY = o[1] - Math.round(o[1] / tx) * tx;
  const LP = ortho(-ext + snapX, ext + snapX, -ext * 0.8 + snapY, ext * 0.8 + snapY, 1, 140), LVP = mul4(LP, LV0);
  const pos = clawdPos(g, a), cx = pos.x, cy = pos.y + 0.4 + g.a.sit * 0.4;
  const nW = Math.min(12, (g.carried || []).length + g.wisps.reduce((n, w) => n + (w.got >= 0 && !w.gone ? 1 : 0), 0)), lightK = Math.sqrt(L.lightK) * pos.fade;   // his own light: brighter at blue hour, but not so much that it bleaches what's near
  let pls = [[cx, cy + 0.7, pos.z - 0.2, 6.5 + 0.2 * nW, (1.05 + 0.025 * nW) * lightK, (0.62 + 0.022 * nW) * lightK, (0.38 + 0.02 * nW) * lightK]];
  const wl = mixv([1.1, 0.82, 0.5], [0.55, 0.95, 1.2], lk);
  for (const w of g.wisps) if (w.got < 0 && !w.gone && Math.abs(w.x - cam.x) < 30) pls.push([w.x, w.y, 0.4, 3.2, wl[0] * 0.6 * L.lightK, wl[1] * 0.6 * L.lightK, wl[2] * 0.6 * L.lightK]);
  for (const l of g.lanterns) if (l.lit >= 0 && Math.abs(l.x - cam.x) < 30) { const on = clamp((g.t - l.lit - 0.5) / 0.6, 0, 1); pls.push([l.x, groundH(l.x, -3.6) + 1.2, -3.0, 4.2, 1.1 * on, 0.75 * on, 0.42 * on]); }
  if (LV.lights) for (const p of LV.lights({ g, cam, lk, dive })) pls.push(p);
  const endGlow = g.mode === 'end' ? clamp((g.endT - 1.5) / 1.5, 0, 1) : 0;
  if (GARDEN.length && g.home && Math.abs(cam.x - HOUSE.x) < 34) { const k = Math.min(1, g.home / GARDEN.length); for (const [dx, dy, dz] of [[-7, 1, -1.5], [6, 1, -1.5], [-12, 5, -2.5]]) pls.push([HOUSE.x + dx, HOUSE.y + dy, dz, 5 + 3 * k, 1.0 * k, 0.72 * k, 0.42 * k]); }
  if (HOUSE) pls.push([...(HOUSE.lamp || [HOUSE.x, HOUSE.y + 0.8, HOUSE.z + 2.6]), 4.5 + 2 * endGlow, (0.75 + 0.35 * endGlow) * (0.4 + 0.6 * lk), (0.5 + 0.28 * endGlow) * (0.4 + 0.6 * lk), (0.26 + 0.12 * endGlow) * (0.4 + 0.6 * lk)]);
  pls = pls.map((p, i) => [i ? Math.hypot(p[0] - cam.x, (p[1] - cam.y) * 1.2) : 0, p]).sort((u, v) => u[0] - v[0]).slice(0, 8).map((u) => u[1]);
  const PL = [], PC = [];
  for (let i = 0; i < 8; i++) { const p = pls[i] || [0, -99, 0, 0, 0, 0, 0]; PL.push(p[0], p[1], p[2], p[3]); PC.push(p[4], p[5], p[6], 0); }
  const scene = {
    uVP: VP, uLVP: LVP, uInvVP: inv4(VP), uCam: eye, uTime: g.t, uTexel: 1 / SM,
    uSunDir: SUNDIR, uSunCol: L.sunCol, uFill: L.fill, uSkyCol: L.sky, uGndCol: L.gnd, uShade: L.shade, uRim: L.rim, uFogCol: L.fog, uFogHi: L.fogHi,
    uFog: [L.fogNF[0] + (CAM_DIST * zoom - 19.5) + 10 * Math.max(vista, open), L.fogNF[1] + (CAM_DIST * zoom - 19.5) + Math.max(55 * vista, 125 * open)], uGlowFog: L.glowFog,
    uGrassA: L.grassA, uGrassB: L.grassB, uLeafK: L.leafK, uCapGlow: L.capGlow, uDive: dive, uCave: LV.cave ? 1 : 0, uLamp: [1.40, 0.86, 0.42].map((c) => c * lerp(0.55, 1, lk) * (1 + 0.03 * Math.sin(g.t * 7.3) * Math.sin(g.t * 3.1))), uMist: LV.sea ? 0.08 : 0.5, uWarm: 1 - lk, uPool: [cx, cy, pos.z, L.pool], uPL: PL, uPC: PC,
    uWater: (() => { const s = LV.sea || (WATER.length ? { x0: Math.min(...WATER.map((w) => w.x0)), x1: Math.max(...WATER.map((w) => w.x1)), top: WATER[0].top } : null); return s ? [s.x0, s.x1, s.top, 1] : [0, 0, 0, 0]; })(),
    uSkyTop: L.skyTop, uSkyHor: L.skyHor, uSkyLow: L.skyLow, uCloud: L.cloud, uSunSky: norm(L.sunSky), uGlow: L.glow, uDisc: L.disc, uStars: L.stars, uMoon: open * lk,
  };
  const dip = g.blink > 0 ? sstep(0, 1, Math.abs(g.blink / BLINK - 0.5) * 2) : 1;   // the picture goes dark and back while he's put back
  const focus = Math.hypot(eye[0] - cx, eye[1] - cy, eye[2] - pos.z);
  const vis = [], svis = [];
  CHUNKS.forEach((c, i) => { if (inView(VP, c.box)) vis.push(i); if (c.box[5] > -58 && inView(LVP, c.box)) svis.push(i); });      // the far hills throw no shadow he could see
  return {
    lk, VP, vis, svis, shadow: { uLVP: LVP }, scene,
    dyn: { clawd: clawdMesh(g, a), glow: glowMesh(g, a, camR, camU, lk, eye) },
    post: [{ prog: 'post', u: { uRes: [Wpx, Hpx], uGain: L.gain.map((v) => v * dip), uLift: L.lift.map((v) => v * dip), uVig: L.vig, uSat: L.sat, uBloom: L.bloom, uTime: g.t, uNF: [NEAR, FAR], uVP: VP, uInvVP: scene.uInvVP, uCam: eye, uFocus: focus, uDof: g.dof === false ? 0 : 1 - 0.7 * open,
      uHold: (() => { const w = VP[3] * cx + VP[7] * cy + VP[15], q = [(VP[0] * cx + VP[4] * cy + VP[12]) / w, (VP[1] * cx + VP[5] * cy + VP[13]) / w]; return [q[0] / 2 + 0.5, q[1] / 2 + 0.5, 0.19 / zoom, 0.55 * (1 - lk) * (g.mode === 'title' ? 0.4 : 1) * pos.fade]; })() } }],
  };
}
// the world x under a screen point, on Clawd's plane (for the mouse)
function pointerX(VP, sx, sy) {
  const I = inv4(VP), n = xf(I, [sx, sy, -1]), f = xf(I, [sx, sy, 1]), k = n[2] / (n[2] - f[2]);
  return n[0] + (f[0] - n[0]) * k;
}

// ---------------------------------------------------------------------------
// shaders (GLSL ES 3.00, for WebGL2; the same text runs in the video renderer)
// ---------------------------------------------------------------------------
const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
float door(vec2 p) { return fract(52.9829189 * fract(dot(floor(p), vec2(.06711056, .00583715)))); }   // an even screen-door pattern
float fbm(vec2 p) { float a = 0., m = .5; for (int i = 0; i < 4; i++) { a += m * noise(p); p *= 2.03; m *= .5; } return a; }
`;
const HEAD = '#version 300 es\nprecision highp float;\n';
const FULL = HEAD + `out vec2 vUV; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUV = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const SH = {
  shadow: {
    vs: HEAD + `layout(location = 0) in vec3 aP; layout(location = 3) in vec2 aM;
uniform mat4 uLVP; out vec2 vUV; out vec2 vM;
void main() { float ck = mod(aM.y, 4.); vUV = vec2((ck > .5 && ck < 2.5) ? 1. : 0., ck > 1.5 ? 1. : 0.); vM = aM; gl_Position = uLVP * vec4(aP, 1.); }`,
    fs: HEAD + `in vec2 vUV; in vec2 vM; out vec4 oC;
void main() {
  if (vM.x > 11.5 && vM.x < 12.5) { float shape = floor(vM.y / 4.), w;
    if (shape < .5) w = .5 * pow(sin(3.14159 * vUV.y), .75); else if (shape < 1.5) w = .5 * pow(1. - vUV.y, 1.3); else w = .3 * (1. - vUV.y);
    if (abs(vUV.x - .5) > w) discard; }
  oC = vec4(1.);
}`,
  },
  sky: {
    vs: FULL,
    fs: HEAD + NOISE + `in vec2 vUV; out vec4 oC;
uniform mat4 uInvVP; uniform vec3 uCam, uSkyTop, uSkyHor, uSkyLow, uCloud, uSunSky, uGlow, uDisc; uniform float uStars, uTime, uDive, uMoon;
void main() {
  vec4 a = uInvVP * vec4(vUV * 2. - 1., 1., 1.); vec3 d = normalize(a.xyz / a.w - uCam);
  float e = d.y;
  vec3 c = mix(uSkyHor, uSkyTop, smoothstep(-.06, .2, e)); c = mix(c, uSkyLow, smoothstep(-.05, -.2, e));
  float az = atan(d.x, -d.z);
  float cl = smoothstep(.48, .8, fbm(vec2(az * 3.5 + uTime * .004, e * 18.))) * smoothstep(-.04, .03, e) * smoothstep(.26, .05, e);
  c = mix(c, uCloud, cl * .5);
  float sd = max(dot(d, uSunSky), 0.);
  c += uGlow * (pow(sd, 60.) * .55 + pow(sd, 8.) * .3 + pow(sd, 2.) * .08);
  float disc = smoothstep(.9975, .9982, sd); c = mix(c, uDisc, disc);
  float lum = dot(c, vec3(.299, .587, .114)); c *= min(1., .82 / max(lum, .001));   // Clawd stays the brightest point
  if (uMoon > .01) { vec2 q = vec2(d.x / -d.z - uSunSky.x / -uSunSky.z, d.y - uSunSky.y) * 17.; c *= 1. - disc * uMoon * vec3(.42, .30, .16) * smoothstep(.40, .66, fbm(q * 1.4 + 3.)); }   // seas on the moon's face
  vec2 sp = vec2(az, e) * 140.; vec2 id = floor(sp);
  float st = step(.986, hash(id)) * smoothstep(-.02, .12, e) * (.55 + .45 * sin(uTime * 2. + hash(id + 3.) * 40.));
  st *= smoothstep(.35, .0, length(fract(sp) - .5));
  c += st * uStars * (1. - cl);
  c = mix(c, vec3(.05, .21, .27), uDive * smoothstep(.1, .0, e));   // down in the Hollow or the ravine the haze stands in front of the horizon
  oC = vec4(c, 1.);
}`,
  },
  world: {
    vs: HEAD + `layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec3 aC; layout(location = 3) in vec2 aM;
uniform mat4 uVP, uLVP; uniform float uTime;
out vec3 vW; out vec3 vN; out vec3 vC; out vec2 vM; out vec4 vL; out vec2 vUV; out float vLamp;
void main() {
  vec3 p = aP;
  float id = floor(aM.x + .02); vLamp = clamp((aM.x - id) / .45, 0., 1.);
  float ck = mod(aM.y, 4.); vUV = vec2((ck > .5 && ck < 2.5) ? 1. : 0., ck > 1.5 ? 1. : 0.);
  if (aM.x > 11.5 && aM.x < 12.5) { float s = sin(uTime * 1.2 + p.x * .6 + p.y * .4); p.x += s * .05 * vUV.y; }
  if (aM.x > 4.5 && aM.x < 5.5) { float s = sin(uTime * 1.5 + p.x * .7 + p.z * .5) * .6 + sin(uTime * 3.1 + p.x * 2.1) * .2; p.x += s * .11 * aM.y; p.z += s * .03 * aM.y; }
  if (aM.x > 2.5 && aM.x < 3.5) { float s = sin(uTime * .9 + p.x * .35 + p.y * .25); p.x += s * .06 * (aM.y > .5 ? 3. : 1.); }
  vec3 nn = aN;
  if (aM.x > 15.5 && aM.x < 16.5) {     // water: three waves crossing, small on a lake, tall on the sea (and flatter far off, where they'd shimmer)
    float amp = mix(.025, .30, aM.y) * smoothstep(-70., -14., p.z), T = uTime * mix(.7, 1., aM.y);
    vec3 a = vec3(p.x * .52 + p.z * .22 - T * 1.15, p.x * .21 - p.z * .55 + T * .85, p.x * 1.25 + p.z * .8 - T * 2.1);
    p.y += amp * (sin(a.x) * .55 + sin(a.y) * .35 + sin(a.z) * .2);
    vec2 g = amp * (cos(a.x) * .55 * vec2(.52, .22) + cos(a.y) * .35 * vec2(.21, -.55) + cos(a.z) * .2 * vec2(1.25, .8));
    nn = normalize(vec3(-g.x, 1., -g.y)); vUV = vec2(sin(a.x) * .5 + sin(a.z) * .3, 0.);
  }
  vW = p; vN = nn; vC = aC; vM = vec2(id, aM.y);
  vL = uLVP * vec4(p + nn * .06, 1.);
  gl_Position = uVP * vec4(p, 1.);
}`,
    fs: HEAD + NOISE + `in vec3 vW; in vec3 vN; in vec3 vC; in vec2 vM; in vec4 vL; in vec2 vUV; in float vLamp; out vec4 oC;
uniform sampler2D uShadow; uniform vec3 uLamp;
// the cut-out shapes of the cards: 0 a leaf, 1 a grass blade, 2 a fern frond
bool cutOut(vec2 uv, float shape) {
  float w;
  if (shape < .5) w = .5 * pow(sin(3.14159 * uv.y), .75) * (1. - .15 * uv.y);
  else if (shape < 1.5) w = .5 * pow(1. - uv.y, 1.3);
  else { float lobe = abs(sin(uv.y * 26.)); w = (.08 + .42 * (1. - uv.y) * (.35 + .65 * lobe)) * smoothstep(0., .08, uv.y); }
  return abs(uv.x - .5) > w;
}
uniform vec3 uSunDir, uSunCol, uFill, uSkyCol, uGndCol, uShade, uRim, uFogCol, uFogHi, uGlowFog, uCam, uGrassA, uGrassB, uLeafK, uSunSky, uSkyTop, uSkyHor, uDisc; uniform vec4 uWater;
uniform vec2 uFog; uniform vec4 uPool; uniform float uTexel, uTime, uCapGlow, uDive, uWarm, uCave, uMist;
uniform vec4 uPL[8]; uniform vec4 uPC[8];
float shadowAt() {
  vec3 p = vL.xyz / vL.w * .5 + .5;
  if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1. || p.z > 1.) return 1.;
  float s = 0.;
  vec2 o[8] = vec2[8](vec2(-.94, -.4), vec2(.94, -.77), vec2(-.1, -.93), vec2(.34, .9), vec2(-.6, .55), vec2(.72, .2), vec2(.1, .05), vec2(-.35, -.1));
  for (int i = 0; i < 8; i++) s += (p.z - .0007 > texture(uShadow, p.xy + o[i] * uTexel * 2.6).r) ? 0. : 1.;
  return s * .125;
}
void main() {
  vec3 n = normalize(vN); float mat = vM.x; vec3 alb = vC; float ao = 1., wrap = 0., spec = 0., trans = 0.;
  if (mat > 11.5 && mat < 12.5 && cutOut(vUV, floor(vM.y / 4.))) discard;
  if (vW.z > max(uPool.z, 0.) + (mat > 2.5 && mat < 3.5 || mat > 11.5 ? .6 : 1.6) && (mat < 3.5 || mat > 9.5 && mat < 10.5 || mat > 11.5 && mat < 12.5)) {   // see-through: whatever stands between the camera and Clawd thins to a screen door around him
    float t = (vW.z - uCam.z) / (uPool.z - uCam.z); vec2 q = uCam.xy + (uPool.xy - uCam.xy) * t;
    float d = length((vW.xy - q) * vec2(.8, 1.)) / max(t, .05);
    if (door(gl_FragCoord.xy) < smoothstep(3., 1.9, d) * 1.02) discard;
  }
  if (vW.z > 3.6 && mat > 9.5 && mat < 10.5) {   // the dark trunks nearest the camera frame the view: they dissolve, whole, as they near its middle
    float at = (vW.x - uCam.x) * uCam.z / max(uCam.z - vW.z, .1);                 // where they cross Clawd's plane, seen from the camera
    if (door(gl_FragCoord.xy) < (1. - smoothstep(5.2, 8.6, abs(at))) * 1.02) discard;
  }
  vec3 V = normalize(uCam - vW);
  if (mat < .5) {                       // mossy rock: moss on whatever faces up
    alb *= mix(.75, 1.12, fbm(vW.xy * 2.3 + vW.z));
    if (vM.y > .5 && vM.y < 1.5) {      // the cliff kit: fine layers across it, cracks down it, worn pale edges
      vec2 r2 = vec2(vW.x + vW.z * .7, vW.y); float ly = noise(vec2(r2.x * .6, r2.y * 7.)), ck2 = abs(noise(r2 * vec2(1.6, .5) + 4.) - .5);
      alb *= mix(.72, 1.14, ly) * mix(.55, 1., smoothstep(0., .035, ck2)); alb += .06 * smoothstep(.62, .8, noise(r2 * 5.)) * vec3(.9, .95, 1.);
    }
    float moss = smoothstep(.2, .65, n.y + (fbm(vW.xz * 3.) - .5) * .5);
    if (vM.y > 50.) {                   // the walkway's earth bank: darker the further below the lip
      float below = vM.y - 100. - vW.y;
      alb *= mix(.7, 1.05, fbm(vec2(vW.x * 1.5, vW.y * 4.)));
      float stone = smoothstep(.56, .66, fbm(vW.xy * vec2(.55, .8) + 11.)), seam = abs(fbm(vec2(vW.x * .35, vW.y * 1.1) + 3.) - .5);   // stones set in the earth, and darker seams between the layers
      alb = mix(alb * mix(.6, 1., smoothstep(.0, .05, seam)), vec3(.34, .32, .36) * mix(.75, 1.15, noise(vW.xy * 3.)), stone * .8);
      ao = clamp(1. - below * .3, .2, 1.);
      alb = mix(alb, uGrassA * .8, smoothstep(.45, .05, below) * .8);
    } else {
      alb = mix(alb, mix(uGrassA, uGrassB, fbm(vW.xz * 4.)) * .7, moss);
      trans = moss * .12;
    }
  } else if (mat < 1.5) {               // ground: grass and moss on top, earth on slopes
    vec3 grass = mix(uGrassA, uGrassB, fbm(vW.xz * 1.4) * .7 + fbm(vW.xz * 6.) * .3);
    float steep = smoothstep(.72, .45, n.y);
    vec3 earth = vec3(.26, .20, .20) * mix(.7, 1.1, fbm(vec2(vW.x * 2., vW.y * 5.)));
    alb = mix(grass, earth, steep * .75 * smoothstep(.35, .6, fbm(vW.xz * 2.5 + vW.y)));
    alb *= 1. - steep * .3;
    alb *= 1. - .18 * smoothstep(.55, .8, fbm(vW.xz * .8 + 7.));
    trans = (1. - steep) * .35; wrap = .3;
    if (vM.y > .01) {                   // a trodden path: bare earth where feet go, ragged at its edges
      float tr = smoothstep(.30, .62, vM.y + (fbm(vW.xz * 4.5) - .5) * .7);
      alb = mix(alb, vec3(.44, .33, .25) * mix(.70, 1.12, fbm(vW.xz * vec2(3., 6.))), tr); trans *= 1. - tr;
    }
  } else if (mat < 2.5) {               // wood
    vec2 uv = abs(n.y) > .5 ? vW.xz : (abs(n.z) > .5 ? vW.xy : vW.zy);
    float own = step(1.5, vM.y);        // extra 2 and 3: squared timber (along x, along y), in one piece and only a little mossy
    if (vM.y - 2. * own > .5) uv = uv.yx;
    float gr = noise(vec2(uv.x * 1.3, uv.y * 26.)) * .6 + noise(vec2(uv.x * 4., uv.y * 60.)) * .4;
    alb *= mix(.62, 1.15, gr);
    alb *= mix(1. - .45 * (1. - smoothstep(.0, .025, abs(fract(uv.x * .9) - .5) - .47)), .85, own);
    if (n.y > .5) alb = mix(alb, uGrassA * 1.1, smoothstep(.5, .75, fbm(vW.xz * 3.)) * mix(.8, .3, own));
  } else if (mat < 3.5) {               // leaves: clumps of leaves with dark gaps, light comes through from behind
    vec3 an = abs(n); an /= an.x + an.y + an.z;
    float cl = (fbm(vW.xy * 4.) * an.z + fbm(vW.zy * 4.) * an.x + fbm(vW.xz * 4.) * an.y) * .65
             + (noise(vW.xy * 13.) * an.z + noise(vW.zy * 13.) * an.x + noise(vW.xz * 13.) * an.y) * .35;
    float leafy = smoothstep(.28, .62, cl);
    alb *= mix(.62, 1.12, leafy) * uLeafK;
    alb *= 1. + .25 * smoothstep(.2, .9, n.y);
    wrap = .6; trans = .8 * leafy;
  } else if (mat < 4.5) {               // Clawd: deeper coral at dusk, where everything around him glows orange
    wrap = .35; spec = .25; alb *= mix(vec3(1.), vec3(.90, .70, .62), uWarm);
  } else if (mat < 5.5) {               // grass blades
    alb = mix(uGrassA * .55, uGrassB * 1.15, vM.y) * (alb / vec3(.6, .72, .26));
    n = normalize(vec3(0., 1., .5)); ao = mix(.5, 1., vM.y); wrap = .5; trans = vM.y;
  } else if (mat > 6.5 && mat < 7.5) {  // far land
    alb *= mix(.85, 1.1, fbm(vW.xy * .25));
  } else if (mat > 7.5 && mat < 8.5) {  // roof tiles
    vec2 q = vec2(vW.x, vW.y * 1.4 + vW.z) / vec2(.45, .25); q.x += step(1., mod(floor(q.y), 2.)) * .5;
    vec2 f = fract(q); float m = 1. - smoothstep(.02, .08, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)) * .45);
    alb *= mix(.75, 1.1, hash(floor(q))); alb = mix(alb, alb * .5, m);
    alb = mix(alb, uGrassA, smoothstep(.55, .8, fbm(vW.xy * 2.)) * .6);
  } else if (mat > 8.5 && mat < 9.5) {  // plaster, stems
    alb *= mix(.86, 1.06, fbm(vW.xy * 2.5));
  } else if (mat > 11.5 && mat < 12.5) { // leaf cards, grass and fern cards: veins, darker at the base, light through them
    float shape = floor(vM.y / 4.);
    alb *= mix(.55, 1.15, vUV.y) * (1. - .25 * smoothstep(.04, 0., abs(vUV.x - .5)) * step(shape, .5));
    alb *= uLeafK; wrap = .6; trans = 1.;
  } else if (mat > 12.5 && mat < 13.5) { // moss: fuzzy, bright where the light catches its rim
    float fz = noise(vW.xz * 28. + vW.y * 9.) * .6 + noise(vW.xz * 70.) * .4;
    alb = mix(uGrassA, uGrassB * 1.15, fz) * (alb / vec3(.62, .74, .2));
    wrap = .6; trans = .7; spec = .05;
  } else if (mat > 9.5 && mat < 10.5) { // bark: deep fissures up the trunk, moss on the sunny side
    vec2 bu = vec2(atan(n.z, n.x) * 2.2, vW.y * .28);
    float fis = 1. - abs(noise(bu * vec2(3., 1.)) * 2. - 1.);
    float ridge = pow(fis, 2.2) * .75 + noise(bu * vec2(9., 4.)) * .25;
    alb *= mix(.32, 1.2, ridge);
    ao *= mix(.6, 1., fis);
    alb = mix(alb, uGrassA * 1.2, smoothstep(.15, .7, dot(n, vec3(-.4, .5, -.2)) + (fbm(vW.xy * 2.) - .5)) * .55);
  } else if (mat > 13.5 && mat < 14.5) { // water: the sky and the haze in a slow ripple
    float rp = noise(vec2(vW.x * 2., vW.z * 6. + uTime * .4)) * .5 + noise(vec2(vW.x * 7., vW.z * 15. - uTime * .7)) * .5;
    alb = mix(mix(uFogCol, uGlowFog, .35), vec3(.08, .32, .38), smoothstep(1.5, -5., vW.y) * uDive) * (.75 + .5 * rp); wrap = 1.;
  } else if (mat > 14.5 && mat < 15.5) { // flower heads: soft, light coming through
    wrap = .6; trans = .7;
  }
  if (mat > 17.5 && mat < 18.5) {       // glass: mostly what's behind it, more of it toward its edges
    float e = 1. - abs(dot(n, normalize(uCam - vW))); if (door(gl_FragCoord.xy) > .16 + .75 * e * e) discard;
    spec = .6; wrap = .5;
  }
  float sh = shadowAt();
  vec3 L = uSunDir;
  float nl = dot(n, L);
  float dif = max((nl + wrap) / (1. + wrap), 0.) * sh;
  float hem = n.y * .5 + .5;
  vec3 amb = mix(uGndCol, uSkyCol, hem) * ao;
  vec3 fillD = normalize(vec3(.25, .45, 1.));
  vec3 col = alb * (amb * .8 + uSunCol * dif * .85 + uFill * max(dot(n, fillD), 0.) * ao);
  // light coming through leaves and grass from behind
  float back = pow(max(dot(-V, L), 0.), 3.);
  col += alb * uSunCol * trans * (.22 + .8 * back) * (.35 + .65 * sh);
  // a little warmth around Clawd, rather than darkness elsewhere
  float pd = length((vW.xy - uPool.xy) * vec2(1., 1.3)) + abs(vW.z) * .25;
  col *= mix(uPool.w, 1.05, smoothstep(12., 3., pd));
  vec3 H = normalize(L + V);
  col += uSunCol * pow(max(dot(n, H), 0.), 20.) * spec * sh;
  vec3 petal = alb * 1.3 + .04;         // the most a flower head may show: light close by would bleach it
  for (int i = 0; i < 8; i++) {
    vec3 d = uPL[i].xyz - vW; float r = uPL[i].w; float dd = length(d);
    float k = max(0., 1. - dd / max(r, .001)); k *= k;
    float lam = max(dot(n, d / max(dd, .001)), 0.) * .8 + .2;
    col += alb * uPC[i].rgb * k * lam * (1. + trans * .6);
  }
  col += alb * uLamp * vLamp * (1. + trans * .5);   // lamp light worked out ahead
  // rim light from the sky behind
  float rim = pow(1. - max(dot(n, V), 0.), 2.5) * (.4 + .6 * max(dot(n, vec3(L.x, 0., L.z) * -1. + vec3(0., .3, 0.)), 0.) + .3);
  col += uRim * rim * (mat > 3.5 && mat < 4.5 ? .5 : .22) * (.4 + .6 * sh) * ao;
  // Clawd gets a bright warm-white rim all round, so he reads against the dusk's oranges and the blue hour
  if (mat > 3.5 && mat < 4.5) col += vec3(1., .82, .62) * pow(1. - max(dot(n, V), 0.), 3.) * (1.1 - .75 * max(n.y, 0.));
  if (mat > 5.5 && mat < 6.5) col = alb * vM.y;
  if (mat > 10.5 && mat < 11.5) col += alb * uCapGlow * .9;      // mushroom caps glow at night
  if (mat > 3.5 && mat < 4.5) col += alb * mix(.2, .1, uWarm);
  if (mat > 13.5 && mat < 14.5) col = alb * .85 + uGlowFog * pow(max(dot(reflect(-V, vec3(0., 1., 0.)), uSunSky), 0.), 30.) * .9;
  if (mat > 14.5 && mat < 15.5) { col += alb * uCapGlow * .25; if (vM.y > .5) col = min(col, petal); }
  float mirror = 0.;
  if (mat > 16.5 && mat < 17.5) {       // a veil: rising strands of dark, violet light in their veins (colour: how open, across, which sheet; extra: sheet + up)
    float id = floor(vM.y), up = fract(vM.y) / .9, across = pow(max(sin(vC.g * 3.1416), 0.), .8), sx = vW.x + sin(vW.y * .7 + uTime * .8 + id) * .22 + (noise(vec2(vW.y * .9 - uTime * 1.1, id)) - .5) * .5;
    float strand = noise(vec2(sx * 4.2 + id * 7., vW.y * .16 - uTime * .30)) * .65 + noise(vec2(sx * 11. + id * 3., vW.y * .3 - uTime * .55)) * .35;
    float a = smoothstep(.34, .72, strand) * across * smoothstep(0., .07, up) * smoothstep(1., .93, up) * (1. - vC.r);
    if (a * 1.35 < door(gl_FragCoord.xy + id * 3.)) discard;
    float vein = smoothstep(.10, .0, abs(strand - .56)) * (.35 + .65 * noise(vec2(id, vW.y * .5 - uTime * 1.4)));
    col = mix(vec3(.010, .006, .030), vec3(.055, .025, .13), strand) + vec3(.46, .22, 1.) * vein * (.30 + .55 * vC.b);
  }
  if (mat > 15.5 && mat < 16.5) {       // water: the sky in it, the moon's path, light through the crests, foam where it breaks
    float far = smoothstep(18., 70., length(uCam - vW));
    vec2 rp = vec2(noise(vW.xz * vec2(1.7, 3.4) + uTime * vec2(.5, .3)) - .5, noise(vW.xz * vec2(2.3, 4.1) - uTime * vec2(.35, .45) + 9.) - .5) + (vec2(noise(vW.xz * vec2(5., 9.) + uTime * .9) - .5, noise(vW.xz * vec2(6., 8.) - uTime * .8 + 5.) - .5)) * .6;
    float cd = length(vW.xz - uPool.xz), ring = sin(cd * 7. - uTime * 6.) * exp(-cd * .8) * smoothstep(1.6, .2, abs(uPool.y - vW.y));   // rings round him when he's at the surface
    vec3 wn = normalize(n + vec3(rp.x, 0., rp.y) * mix(.045, .34, vM.y) * (1. - .7 * far) + vec3(ring * .25, 0., ring * .15));
    vec3 R = reflect(-V, wn); R.y = abs(R.y);
    float F = .05 + .95 * pow(1. - max(dot(wn, V), 0.), 4.);
    vec3 skyc = mix(uSkyHor, uSkyTop, smoothstep(-.02, .42, R.y)); skyc = mix(skyc, vec3(.09, .34, .44), uDive * (1. - vM.y) * max(smoothstep(1.5, -5., vW.y), uCave) * (1. - .6 * uCave));   // down in the Hollow it's the haze that shows in it
    vec3 deep = mix(vec3(.012, .05, .10), vec3(.03, .20, .24), mix(.8, clamp(vUV.x * .6 + .25, 0., 1.), vM.y)) + uSkyCol * .05;
    F = max(F, vC.g * (.42 + .3 * rp.x));     // a garden pond (green): mostly sky, in soft patches
    col = mix(deep, skyc * mix(.95, .75, vM.y), F);
    float mn = max(dot(R, uSunSky), 0.); col += uDisc * (min(pow(mn, 300.) * 4.5, 1.6) * (.35 + .65 * smoothstep(.35, .65, noise(vW.xz * vec2(1.3, 2.6) * mix(1., .35, far) + uTime * vec2(.4, -.3)))) * mix(1., .55, far) + pow(mn, 40.) * .22);
    for (int i = 0; i < 8; i++) { vec3 d = uPL[i].xyz - vW; float dd = length(d), k = max(0., 1. - dd / max(uPL[i].w * 1.8, .001)); col += uPC[i].rgb * k * k * (pow(max(dot(R, d / max(dd, .001)), 0.), 24.) * 1.6 + .05); }
    col *= 1. - .35 * vM.y * smoothstep(.35, .7, noise(vec2(vW.x * .05 + uTime * .05, vW.z * .16)));   // wind darkens the sea in long bands
    float lace = noise(vW.xz * 2.2 + rp * 2. + vec2(uTime * .25, 0.)) * .6 + noise(vW.xz * 5.5 - uTime * .3) * .4;
    float crest = smoothstep(.52, .8, vUV.x + (lace - .5) * .9) * vM.y * (1. - far) * .5;
    float surf = vC.r * smoothstep(.75 - .55 * vC.r, .95 - .35 * vC.r, lace + .18 * sin(uTime * 1.3 + vW.x * .8 + vW.z * .5));
    float froth = clamp(max(crest, surf), 0., 1.) * .85; col = mix(col, (uSkyCol * 1.3 + vec3(.34, .42, .48)) * (.75 + .5 * lace), froth);
    mirror = clamp(.25 + F, 0., 1.) * mix(.92, .5, vM.y) * (1. - froth) * (1. - .6 * far) * (1. - vC.g);
  }
  // foreground: dark and soft (the depth blur does the rest), not black
  float fg = smoothstep(2.6, 3.6, vW.z);
  col = mix(col, uShade * (.35 + rim * .7), fg * .96);
  // under the surface, seen from the side: the water's own colour thickens with depth, and light ripples over the bed
  if (uWater.w > .001 && vW.x > uWater.x && vW.x < uWater.y && vW.y < uWater.z && vW.z > -6.3 && mat < 15.5) {
    float dp = uWater.z - vW.y, back = smoothstep(1.4, -5.5, vW.z);
    float ca = noise(vec2(vW.x * 1.1 + uTime * .35, vW.z * 1.6 - uTime * .2 + vW.y * .4)), cb = noise(vec2(vW.x * 1.7 - uTime * .4, vW.z * 1.2 + uTime * .25 - vW.y * .3));
    float caus = pow(1. - abs(ca - cb), 14.) * max(n.y, 0.) * exp(-dp * .12);
    vec3 wc = mix(vec3(.03, .26, .33), vec3(.01, .10, .20), smoothstep(0., 9., dp));
    float body = mat > 3.5 && mat < 4.5 ? .12 : uWater.w * (.28 + .42 * back + .12 * smoothstep(0., 6., dp));
    col = mix(col, wc, body * (1. - fg)) + vec3(.35, .75, .8) * caus * .5 * uWater.w * (1. - fg);
  }
  // coloured haze with distance, brightest toward the light
  float dist = length(uCam - vW);
  float f = smoothstep(uFog.x, uFog.y, dist);
  if (mat > 15.5 && mat < 16.5) f *= mix(.35, .62, smoothstep(50., 150., dist));   // open water keeps its own dark, so there's a horizon
  vec3 fogc = mix(uFogCol, uFogHi, clamp((vW.y - 2.) / 24., 0., 1.));
  fogc = mix(fogc, uGlowFog, pow(max(dot(-V, uSunSky), 0.), 6.) * .5);
  // down in a ravine: the haze turns deep teal and the light drops, so its fungi and Clawd carry the scene
  float deepK = max(smoothstep(1.5, -5., vW.y), uCave) * uDive;
  fogc = mix(fogc, mix(vec3(.05, .21, .27), vec3(.018, .088, .135), uCave), deepK * mix(.85, 1., uCave)); col *= 1. - .18 * deepK * (1. - fg) * (1. - uCave);
  if (uCave > .5) col = col * 1.16 + alb * (1. - fg) * vec3(.10, .24, .28) * smoothstep(.45, .95, n.y);   // in the caves a cool light from above picks out whatever he can stand on
  col = mix(col, fogc, f * (1. - fg) * .92);
  // low mist in the dip and over the back terrace
  float mist = (1. - uCave) * smoothstep(2.5, -.5, vW.y) * smoothstep(-1., -6., vW.z) * (mat > 15.5 && mat < 16.5 ? .12 : uMist);
  col = mix(col, fogc, mist * (1. - fg));
  oC = vec4(col, 1. - mirror);                 // on water, how much of what stands over it shows in it (the post pass draws that)
}`,
  },
  glow: {
    vs: HEAD + `layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec3 aC; layout(location = 3) in vec2 aM;
uniform mat4 uVP; out vec2 vQ; out vec3 vC; out vec2 vM;
void main() { vQ = aN.xy; vC = aC; vM = aM; gl_Position = uVP * vec4(aP, 1.); }`,
    fs: HEAD + `in vec2 vQ; in vec3 vC; in vec2 vM; out vec4 oC; uniform float uTime; const float uUp = -1.;
void main() {
  float a;
  if (vM.y > 2.5) { float u = vQ.y, v = vQ.x;      // a ghost path: v runs down its height, u along it
    float ends = smoothstep(1., .86, abs(u)), top = smoothstep(.55, .98, -v * uUp), body = .5 + .5 * sin(u * 9. + sin(u * 4. + uTime * .6) * 2. - uTime * .8);
    a = ends * (top * .9 + (.16 + .22 * body) * smoothstep(-1.05, -.2, -v * uUp) * smoothstep(1., .9, abs(v))); }
  else if (vM.y > 1.5) { a = pow(1. - vQ.x * vQ.x, 2.) * smoothstep(-1., -.6, vQ.y) * (1. - smoothstep(.2, 1., vQ.y)) ; }
  else { float r = length(vQ); if (r > 1.) discard; a = vM.y > .5 ? smoothstep(1., .15, r) : exp(-r * r * 3.2) * (1. - r); }
  oC = vec4(vC * a * vM.x, 0.);
}`,
  },
  // the bright parts of the scene at a quarter of its size (times 3, to use the whole range), and a soft blur one way at a time
  bright: {
    vs: FULL,
    fs: HEAD + `in vec2 vUV; out vec4 oC; uniform sampler2D uTex; uniform vec2 uPx;
vec3 B(vec2 o) { return max(texture(uTex, vUV + o * uPx).rgb - .60, 0.); }
void main() { oC = vec4((B(vec2(-1, -1)) + B(vec2(1, -1)) + B(vec2(-1, 1)) + B(vec2(1, 1))) * .75, 1.); }`,
  },
  blur: {
    vs: FULL,
    fs: HEAD + `in vec2 vUV; out vec4 oC; uniform sampler2D uTex; uniform vec2 uDir; uniform float uSigma;
void main() {
  vec3 c = texture(uTex, vUV).rgb; float w = 1.;
  for (int i = 0; i < 8; i++) { float o = float(i) * 2. + 1.5, k = exp(-o * o / (2. * uSigma * uSigma)) * 2.; c += (texture(uTex, vUV + uDir * o).rgb + texture(uTex, vUV - uDir * o).rgb) * k; w += 2. * k; }
  oC = vec4(c / w, 1.);
}`,
  },
  post: {
    vs: FULL,
    fs: HEAD + NOISE + `in vec2 vUV; out vec4 oC;
uniform sampler2D uTex, uDepth, uBloomA, uBloomB; uniform vec2 uRes, uNF; uniform vec3 uGain, uLift, uVig; uniform float uSat, uBloom, uTime, uFocus, uDof; uniform vec4 uHold; uniform mat4 uVP, uInvVP; uniform vec3 uCam;
vec3 T(vec2 p) { return texture(uTex, p).rgb; }
float lu(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
float dist(vec2 p) { float d = texture(uDepth, p).r * 2. - 1.; return 2. * uNF.x * uNF.y / (uNF.y + uNF.x - d * (uNF.y - uNF.x)); }
float coc(float z) { return max(smoothstep(uFocus - 3.5, uFocus - 8., z), smoothstep(uFocus + 14., uFocus + 60., z) * .75); }
void main() {
  vec2 px = 1. / uRes, uv = vUV;
  // edge smoothing (FXAA-style)
  vec3 cM = T(uv), cNW = T(uv + vec2(-1, -1) * px), cNE = T(uv + vec2(1, -1) * px), cSW = T(uv + vec2(-1, 1) * px), cSE = T(uv + vec2(1, 1) * px);
  float lM = lu(cM), lNW = lu(cNW), lNE = lu(cNE), lSW = lu(cSW), lSE = lu(cSE);
  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));
  float red = max((lNW + lNE + lSW + lSE) * .03125, 1. / 128.);
  dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + red), -8., 8.) * px;
  vec3 A = .5 * (T(uv + dir * (1. / 3. - .5)) + T(uv + dir * (2. / 3. - .5)));
  vec3 B = A * .5 + .25 * (T(uv - dir * .5) + T(uv + dir * .5));
  float lB = lu(B);
  vec3 c = (lB < lMin || lB > lMax) ? A : B;
  // still water mirrors what stands over it: follow the reflected ray through the picture until something is in its way
  float wet = 1. - texture(uTex, uv).a;
  if (wet > .02) {
    vec4 wp = uInvVP * vec4(uv * 2. - 1., texture(uDepth, uv).r * 2. - 1., 1.); vec3 W = wp.xyz / wp.w, V = normalize(W - uCam);
    vec2 rp = vec2(noise(W.xz * vec2(1.6, 4.5) + uTime * vec2(.4, .25)), noise(W.xz * vec2(2.1, 3.7) - uTime * vec2(.3, .4) + 7.)) - .5;
    vec3 R = reflect(V, normalize(vec3(rp.x * .024, 1., rp.y * .014))); R.y = abs(R.y);
    float s = .18, prev = 0.; bool hit = false; vec2 at = uv;
    for (int i = 0; i < 26; i++) {
      vec4 q = uVP * vec4(W + R * s, 1.); vec2 qu = q.xy / q.w * .5 + .5; if (q.w < .1 || qu.y > .995 || qu.x < .002 || qu.x > .998) break;
      float over = q.w - dist(qu);
      if (over > 0. && over < .5 + s * .28) { float a = prev, b = s; for (int j = 0; j < 5; j++) { float m = (a + b) * .5; vec4 r = uVP * vec4(W + R * m, 1.); vec2 ru = r.xy / r.w * .5 + .5; if (r.w - dist(ru) > 0.) { b = m; at = ru; } else a = m; } if (at != uv) { hit = true; } break; }
      prev = s; s += .16 + s * .17;
    }
    if (hit && texture(uTex, at).a > .98) { float edge = smoothstep(0., .06, at.x) * smoothstep(1., .94, at.x) * smoothstep(1., .9, at.y); c = mix(c, T(at) * vec3(.80, .90, .96), wet * edge); }
  }
  // depth blur: the near foreground and the far distance go soft, Clawd's plane stays sharp
  float k = coc(dist(uv)) * uDof;
  if (k > .02) {
    float rad = k * 9. * uRes.y / 720.; vec3 acc = c; float wsum = 1.;
    for (int i = 0; i < 16; i++) { float an = float(i) * 2.39996, r = sqrt(float(i) + .5) / 4.; vec2 o = vec2(cos(an), sin(an)) * r * rad * px;
      float kk = coc(dist(uv + o)); float w = clamp(kk * 1.5, .1, 1.); acc += T(uv + o) * w; wsum += w; }
    c = mix(c, acc / wsum, smoothstep(.02, .25, k));
  }
  // at dusk what lies behind Clawd darkens a little round him, so he stands out from the glow
  if (uHold.w > .001) { vec2 hd = (uv - uHold.xy) * vec2(uRes.x / uRes.y, 1.); float hk = exp(-dot(hd, hd) / (uHold.z * uHold.z)) * smoothstep(uFocus + .4, uFocus + 2.5, dist(uv)); c *= 1. - uHold.w * hk * vec3(1., .8, .55); }
  // bloom: a tight glow and a wide one, blurred beforehand at a quarter and an eighth of the size (SH.bright, SH.blur; draw.js)
  c += (texture(uBloomA, uv).rgb * .43 + texture(uBloomB, uv).rgb * .30) * uBloom;
  // grade: gain, lifted shadows, saturation, a gentle painted grain, soft vignette
  c = c * uGain + uLift;
  float l = lu(c); c = mix(vec3(l), c, uSat);
  c *= 1. + (fbm(uv * uRes / 80.) - .5) * .05;
  float v = smoothstep(1.2, .3, length((uv - .5) * vec2(1.2, 1.)));
  c *= mix(uVig, vec3(1.), v);
  c += (hash(uv * uRes + fract(uTime * 7.) * 100.) - .5) * .02;
  c = c / (1. + max(c - 1., 0.) * .6);
  oC = vec4(c, 1.);
}`,
  },
};
// the draw list: the shadow pass first, then the scene, then the post pass
const SHADOW_DRAWS = [{ mesh: 'world' }, { dyn: 'clawd' }];
const DRAWS = [
  { prog: 'sky', count: 3, depthTest: false, depthWrite: false },
  { prog: 'world', mesh: 'world' },
  { prog: 'world', dyn: 'clawd' },
  { prog: 'glow', dyn: 'glow', blend: 'add', depthWrite: false },
];
return { LV, W, TOP, TU, DT, VS, LOOKS, LOOK_KEYS: ['auto', 'dusk', 'blue'], SH, DRAWS, SHADOW_DRAWS, SHADOW_SIZE: 2048, solidAt, plankAt, PLANKS, SLABS, WISPS, BENCH, HOUSE, DOOR_X, KILL_Y, REGIONS, LANTERNS, START, newGame, step, build: buildWorld, adopt, frame, view, HEADFS: HEAD, pointerX, blueAt, onBench, onPlank, segAt, regionAt, PICKUPS, GATES, VEILS, WINDS, BOUNCES, WATER, waterAt, EXITS, ENTRIES, exitAt };
}
