// Feeds the 2.5D room (look-test/room-25d.html, or another page with the same engine, named by PAGE) to look-test/render-room25d.py, which draws it
// with real OpenGL. It runs the page's own engine (between /*ENGINE-START*/ and /*ENGINE-END*/)
// with a scripted player, and prints JSON lines: first the meshes and shaders, then one a frame.
//
//   node look-test/render-room25d.js <look> <fps> <W> <H> [times]     look: auto | dusk | blue
//   node look-test/render-room25d.js check                            plays the script, prints where Clawd got to
'use strict';
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, process.env.PAGE || 'room-25d.html'), 'utf8');   // PAGE=grove-25d.html for the grove trial
const src = html.slice(html.indexOf('/*ENGINE-START*/'), html.indexOf('/*ENGINE-END*/'));
const E = new Function(src + '\nreturn makeRoom;')()();

// The scripted run: a short wait, then right all the way home, jumping at walls and gaps and
// taking the wisps that sit on the way. Each entry: [x where it starts, what to do].
function pilot(g, inp, held) {
  const P = g.p, t = g.t;
  inp.left = inp.right = false; inp.jumpPressed = false;
  if (t < 1.3) { inp.jumpHeld = false; return; }
  inp.right = true;
  const cx = Math.floor(P.x + E.TU.w / 2), feet = Math.round(P.y);
  const ahead = (k) => Math.floor(P.x + E.TU.w / 2 + k);
  const floorTop = (c) => { if (E.PLANKS.some((p) => c >= p.x0 && c < p.x1 && p.y <= P.y + 0.01)) return Math.max(E.TOP[c] || 0, E.PLANKS.find((p) => c >= p.x0 && c < p.x1).y); return E.TOP[c]; };
  const wallAhead = E.solidAt(ahead(0.9), feet) || E.solidAt(ahead(0.9), feet + 1);
  const gapAhead = P.grounded && floorTop(ahead(0.9)) < P.y - 1.5;
  // optional detours, timed by x: up onto the step and the first slab, onto the beam, onto the tower
  const want = [10.2, 13.6, 25.3, 31.8, 34.2, 37.2, 40.2].some((x) => Math.abs(P.x - x) < 0.12) && P.grounded;
  if (P.grounded && (wallAhead || gapAhead || want)) { inp.jumpPressed = true; held.t = 0.32; }
  // a second jump near the top when a wall is still above
  if (!P.grounded && P.vy < 1.5 && P.vy > -2 && P.air > 0 && (E.solidAt(ahead(1.2), Math.floor(P.y)) || E.solidAt(ahead(1.2), Math.floor(P.y) + 1))) { inp.jumpPressed = true; held.t = 0.3; }
  held.t -= E.DT; inp.jumpHeld = held.t > 0;
}

if (process.argv[2] === 'check') {
  const g = E.newGame(), inp = { mouseDir: 0 }, held = { t: 0 };
  let lastX = -1;
  for (let i = 0; i < 60 * 40; i++) {
    pilot(g, inp, held); E.step(g, inp);
    if (i % 30 === 0) { const s = `${g.t.toFixed(1)}s x ${g.p.x.toFixed(2)} y ${g.p.y.toFixed(2)} wisps ${g.count}`; if (Math.abs(g.p.x - lastX) > 0.05 || i % 120 === 0) console.log(s); lastX = g.p.x; }
    if (g.p.x > 79) { console.log('home at', g.t.toFixed(2), 's, wisps', g.count); break; }
  }
  process.exit(0);
}
const [look, fps, W, H, times] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], process.argv[6]];
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const out = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const M = E.build(process.env.Q || 'high');
const meshes = {}; for (const k in M) meshes[k] = { v: b64(M[k].v), i: b64(M[k].i) };
out({ meshes, shaders: E.SH, draws: E.DRAWS, shadowDraws: E.SHADOW_DRAWS, shadowSize: E.SHADOW_SIZE });
const DUR = +(process.env.DUR || 26);
const want = times ? times.split(',').map(Number) : null;
const g = E.newGame(), inp = { mouseDir: 0 }, held = { t: 0 };
const per = Math.round(60 / fps);
for (let f = 0; f * per / 60 < DUR; f++) {
  for (let k = 0; k < per; k++) { pilot(g, inp, held); E.step(g, inp); }
  const t = f * per / 60;
  if (want && !want.some((w) => Math.abs(w - t) < 0.5 / fps)) continue;
  const fr = E.frame(g, look, W, H, 1);
  const dyn = {}; for (const k in fr.dyn) dyn[k] = { v: b64(fr.dyn[k].v), i: b64(fr.dyn[k].i) };
  out({ t, scene: fr.scene, shadow: fr.shadow, dyn, post: fr.post, x: g.p.x });
  if (want && t > Math.max(...want)) break;
}
