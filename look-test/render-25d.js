// Feeds the 2.5D trial's engine to look-test/render-25d.py, which draws it with real OpenGL.
// It reads look-test/25d.html, takes the code between /*ENGINE-START*/ and /*ENGINE-END*/,
// and prints JSON lines: first the meshes and shaders, then one line a frame.
//
//   node look-test/render-25d.js <look> <fps> <W> <H> [times]   (times: comma list; default every frame)
'use strict';
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '25d.html'), 'utf8');
const src = html.slice(html.indexOf('/*ENGINE-START*/'), html.indexOf('/*ENGINE-END*/'));
const E = new Function(src + '\nreturn make25D;')()();
const [look, fps, W, H, times] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], process.argv[6]];
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const out = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const M = E.build(process.env.Q || 'high');
const meshes = {}; for (const k in M) meshes[k] = { v: b64(M[k].v), i: b64(M[k].i) };
out({ meshes, shaders: E.SH, draws: E.DRAWS });
const ts = times ? times.split(',').map(Number) : Array.from({ length: Math.round(E.DUR * fps) }, (_, i) => i / fps);
for (const t of ts) {
  const f = E.frame(look, t, W, H);
  const dyn = {}; for (const k in f.dyn) dyn[k] = { v: b64(f.dyn[k].v), i: b64(f.dyn[k].i) };
  out({ t, scene: f.scene, dyn, post: f.post });
}
