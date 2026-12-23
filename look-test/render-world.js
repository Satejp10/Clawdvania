// Feeds short clips of the world (walk/world.js) to look-test/render-walk25d.py, one room per clip, with the same
// JSON lines as render-walk25d.js. The clips show the joins between rooms; render-world.sh puts them together.
//
//   CLIP=<name> FEED=render-world.js OUT=<dir> xvfb-run -a python3 look-test/render-walk25d.py video auto
//
// Clips (each a room, an entry and a few seconds of keys):
//   rest        the walk home's last stretch from the bench: in at the cottage door (the first rest), out again, east
//   oak         the Old Oak's room from its west edge, into the garden
//   gate        the walk home from its east edge, back to the gate, Down: the back path
//   hollow      the Hollow's room from the back path, down into the valley
'use strict';
const S = require('./walk-search.js');
const NOIN = S.NOIN;
const CLIPS = {
  rest: { room: 'walk-home', entry: 'bench', script: (k, g) => ({ right: g.mode === 'play' || g.mode === 'exit' }), rest: true, len: 60 * 12 },
  oak: { room: 'old-oak', entry: 'west', night: true, script: (k) => ({ right: k > 10 && k < 150, jumpPressed: k === 120, jumpHeld: k >= 120 && k < 135 }), len: 60 * 5 },
  gate: { room: 'walk-home', entry: 'east', night: true, has: ['glide'], script: (k) => ({ left: k > 20 && k < 34, downPressed: k === 60 }), len: 60 * 3 },
  hollow: { room: 'mirror-lake', entry: 'west', night: true, has: ['glide'], script: (k) => ({ right: k > 10 && k < 230 }), len: 60 * 6 },
};
const clip = CLIPS[process.env.CLIP || 'rest'];
const E = S.loadRoom(clip.room, null, { night: clip.night });
const at = (k) => ({ x: E.ENTRIES[k][0], y: E.ENTRIES[k][1], face: E.ENTRIES[k][2] });
const start = () => { const g0 = E.newGame('play', at(clip.entry)); for (const a of clip.has || []) g0.has[a] = { t: -100 }; g0.autoRest = !!clip.rest; return g0; };
let g = start();
const [look, fps, W, H] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5]];
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const out = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const M = E.build(process.env.Q || 'high');
const meshes = {}; for (const k in M) meshes[k] = M[k].map((c) => ({ v: b64(c.v), i: b64(c.i) }));
out({ meshes, shaders: E.SH, draws: E.DRAWS, shadowDraws: E.SHADOW_DRAWS, shadowSize: E.SHADOW_SIZE });
const per = Math.round(60 / fps);
let k = 0, restT = 0;
for (let f = 0; f * per < clip.len; f++) {
  for (let s = 0; s < per; s++, k++) {
    if (g.mode === 'end') { restT++; if (restT > 60 * 4.2) { g = E.newGame('play', at('door')); g.a.wake = 1; } }
    E.step(g, Object.assign({}, NOIN, clip.script(k, g)));
  }
  const fr = E.frame(g, look, W, H, 1);
  const dyn = {}; for (const key in fr.dyn) dyn[key] = { v: b64(fr.dyn[key].v), i: b64(fr.dyn[key].i) };
  const V = fr.VP, px = g.p.x + E.TU.w / 2, py = g.p.y + 0.35, cw = V[3] * px + V[7] * py + V[15];
  const sx = ((V[0] * px + V[4] * py + V[12]) / cw + 1) / 2, sy = 1 - ((V[1] * px + V[5] * py + V[13]) / cw + 1) / 2;
  out({ t: f * per / 60, scene: fr.scene, shadow: fr.shadow, dyn, post: fr.post, vis: fr.vis, svis: fr.svis, x: g.p.x, mode: g.mode, sx, sy });
  if (g.mode === 'exit' && (g.exitT = (g.exitT || 0) + 1) > 20) break;
}
process.stderr.write(`clip ${process.env.CLIP}: ${clip.room} from ${clip.entry}, ended in mode ${g.mode} at x ${g.p.x.toFixed(1)}\n`);
