// Looks at the game without the page: the engine and the page's own renderer (walk/draw.js) on a real WebGL2 context in
// Node (see real-page.js for the three packages it needs). For stills, contact sheets, videos and for measuring what a
// player can see: how much of Clawd is hidden, how he stands out, where he is on the screen.
//
//   const eye = openEye({ room: 'old-oak', night: true, has: ['glide'], W: 640, H: 360 });
//   eye.put(20, 4); eye.step({ right: true }, 60); eye.save('/tmp/a.jpg'); eye.see() -> { sx, sy, shown, contrast }
//
//   xvfb-run -a node look-test/eye.js sheet <level> <out.jpg> [cols] [rows]     stills along a level's scripted run
//   xvfb-run -a node look-test/eye.js at <level> <out.jpg> x,y x,y ...           stills with Clawd standing at places
//   xvfb-run -a node look-test/eye.js video <level> <out.mp4> [from] [to] [fps]  a stretch of the scripted run (seconds)
//   xvfb-run -a node look-test/eye.js measure <level>                           what a player sees along the scripted run
//   Env: HAS=glide,swim  OPEN=bridge  ROOM=1 (as a room of the world)  DAY=1 (the hub before the first rest)  W, H, Q
'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { Canvas, need } = require('./real-page.js'), S = require('./walk-search.js');
const g0 = need('gl'), createGL = g0.default || g0;
const REVIEW = path.join(__dirname, '..', '.claude/context/review');
const ROUTES = { 'walk-home': 'walk-25d/route.json', 'old-oak': 'act2/route.json', 'mirror-lake': 'act3/route.json', lighthouse: 'act4/route.json', undertow: 'act5/route.json' };
const DRAW = (() => { const root = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'walk/draw.js'), 'utf8'))(root); return root.CLAWDVANIA_DRAW; })();

function openEye(o) {
  const W = o.W || 640, H = o.H || 360, low = o.Q === 'low';
  const E = o.E || (o.room ? S.loadRoom(o.room, null, { night: o.night !== false }) : S.loadEngine(o.level));
  const gl = createGL(W, H, { antialias: false, alpha: false }, Object.assign({ contextType: 'webgl2' }, process.env.BACKEND ? { backend: process.env.BACKEND } : {}));
  const world = E.build(low ? 'low' : 'high').world, D = DRAW(gl, E.SH, { shadow: low ? 1024 : E.SHADOW_SIZE });
  D.put('w', world, true); D.size(W, H, low);
  // a second set of shaders that paints only Clawd, white, with nothing after it: what's left is what a player sees of him
  const flat = Object.assign({}, E.SH, {
    world: { vs: E.SH.world.vs, fs: E.SH.world.fs.replace(/oC = vec4\(col, 1\. - mirror\);.*\s*}\s*$/, 'oC = vec4(vec3(mat > 3.5 && mat < 4.5 ? 1. : 0.), 1.); }') },
    sky: { vs: E.SH.sky.vs, fs: E.HEADFS + 'out vec4 oC; void main() { oC = vec4(0., 0., 0., 1.); }' }, glow: { vs: E.SH.glow.vs, fs: E.HEADFS + 'out vec4 oC; void main() { discard; }' },
    post: { vs: E.SH.post.vs, fs: E.HEADFS + 'in vec2 vUV; out vec4 oC; uniform sampler2D uTex; void main() { oC = texture(uTex, vUV); }' } });
  let F = null;
  const eye = { E, W, H, gl, D, g: E.newGame(o.mode || 'play', o.at), look: o.look || 'auto' };
  const grant = (g) => { for (const a of o.has || []) g.has[a] = { t: -100 }; for (const id of o.open || []) g.opened[id] = { t: -100 }; return g; }; grant(eye.g);
  eye.put = (x, y, face) => { const g = grant(E.newGame('play', { x, y, face: face || 1 })); eye.g = g; for (let i = 0; i < 2; i++) E.step(g, S.NOIN); g.cam.zoom = g.cam.pzoom = 1; for (let i = 0; i < 240; i++) E.step(g, S.NOIN); return eye; };
  eye.step = (inp, n) => { for (let i = 0; i < (n || 1); i++) E.step(eye.g, Object.assign({}, S.NOIN, inp)); return eye; };
  eye.frame = (a) => (eye.f = E.frame(eye.g, eye.look, W, H, a === undefined ? 1 : a));
  eye.pixels = () => { const a = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };   // bottom row first
  eye.picture = () => { D.draw('w', eye.frame(), E); return eye.pixels(); };
  eye.canvas = () => { const a = eye.picture(), o2 = new Uint8ClampedArray(a.length); for (let y = 0; y < H; y++) o2.set(a.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); for (let i = 3; i < o2.length; i += 4) o2[i] = 255; const c = Canvas.createCanvas(W, H); c.getContext('2d').putImageData(new Canvas.ImageData(o2, W, H), 0, 0); return c; };
  eye.save = (out, q) => { fs.writeFileSync(out, eye.canvas().toBuffer('image/jpeg', q || 88)); return out; };
  // where he is on the screen (0..1 from the top left)
  eye.where = (f) => { const V = f.VP, P = eye.g.p, x = P.x + E.TU.w / 2, y = P.y + 0.35, w = V[3] * x + V[7] * y + V[15]; return { sx: ((V[0] * x + V[4] * y + V[12]) / w + 1) / 2, sy: 1 - ((V[1] * x + V[5] * y + V[13]) / w + 1) / 2 }; };
  // what a player sees of him: the share of his outline that nothing hides, and how far his colour is from what's around him
  eye.see = () => {
    if (!F) { F = DRAW(gl, flat, { shadow: 16 }); F.put('w', world, true); F.size(W, H, false); }
    const pic = eye.picture(), f = eye.f, w = eye.where(f), only = (vis) => { F.draw('w', Object.assign({}, f, { vis, svis: [], dyn: f.dyn }), E); return eye.pixels(); };
    const all = only([]), seen = only(f.vis); let n = 0, m = 0; const inn = [0, 0, 0], out = [0, 0, 0]; let no = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let i = 0; i < all.length; i += 4) if (all[i] > 127) { n++; if (seen[i] > 127) { m++; for (let k = 0; k < 3; k++) inn[k] += pic[i + k]; } const p = i / 4, x = p % W, y = (p / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const r = Math.round((x1 - x0) * 0.6);
    for (let y = Math.max(0, y0 - r); y <= Math.min(H - 1, y1 + r); y++) for (let x = Math.max(0, x0 - r); x <= Math.min(W - 1, x1 + r); x++) { const i = (y * W + x) * 4; if (all[i] <= 127) { no++; for (let k = 0; k < 3; k++) out[k] += pic[i + k]; } }
    const lum = (c, d) => d ? (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / d / 255 : 0, dist = m && no ? Math.hypot(...inn.map((v, k) => v / m - out[k] / no)) / 441 : 0;
    return Object.assign(w, { shown: n ? m / n : 1, contrast: dist, light: lum(inn, m), around: lum(out, no), px: n });
  };
  eye.close = () => { const x = gl.getExtension('STACKGL_destroy_context'); if (x) x.destroy(); };
  return eye;
}
const env = (k) => (process.env[k] || '').split(',').filter(Boolean);
const options = (level) => Object.assign(process.env.ROOM ? { room: level, night: !process.env.DAY } : { level }, { has: env('HAS'), open: env('OPEN'), W: +(process.env.W || 640), H: +(process.env.H || 360), look: process.env.LOOK, Q: process.env.Q });
const routeOf = (level) => JSON.parse(fs.readFileSync(process.env.ROUTE || path.join(REVIEW, ROUTES[level]), 'utf8'));
function sheet(cells, cols, out, label) { const w = cells[0].width, h = cells[0].height, rows = Math.ceil(cells.length / cols), c = Canvas.createCanvas(w * cols, h * rows), x = c.getContext('2d'); cells.forEach((k, i) => { const px = (i % cols) * w, py = Math.floor(i / cols) * h; x.drawImage(k, px, py); if (label && label[i]) { x.font = '14px "DejaVu Sans"'; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(px, py, x.measureText(label[i]).width + 12, 21); x.fillStyle = '#fff'; x.fillText(label[i], px + 6, py + 15); } }); fs.writeFileSync(out, c.toBuffer('image/jpeg', 86)); return out; }
// what a player sees along a level's scripted run: a look every so many steps, and where he is on the screen at every step
function measure(level, opts, every) {
  const eye = openEye(Object.assign({}, opts, { mode: 'title', W: 384, H: 216 })), route = routeOf(level), bad = []; let n = 0, looks = 0, edge = 0, hid = 0, faint = 0, hi = 0, lo = 1;
  for (let i = 0; i < route.length; i++) { eye.step(route[i]); if (eye.g.mode !== 'play') continue; const w = eye.where(eye.E.view(eye.g, eye.W, eye.H, 1)), at = 'at x' + eye.g.p.x.toFixed(0) + ' y' + eye.g.p.y.toFixed(0); hi = Math.max(hi, w.sy); lo = Math.min(lo, w.sy); if (w.sy > 0.85 || w.sy < 0.15) edge++; n++;
    if (i % every) continue; const s = eye.see(); looks++; if (s.shown < 0.6) { hid++; bad.push('hidden ' + (100 - s.shown * 100).toFixed(0) + '% ' + at); } if (s.contrast < 0.09) { faint++; bad.push('faint ' + at); } }
  eye.close(); const text = `on the screen between ${(lo * 100).toFixed(0)}% and ${(hi * 100).toFixed(0)}% of its height; of ${looks} looks he is mostly hidden in ${hid} and faint in ${faint}${bad.length ? ' (' + bad.slice(0, 6).join(', ') + ')' : ''}`;
  return { lo, hi, edge: edge / n, looks, hid, faint, bad, text };
}
module.exports = { measure, openEye, sheet, routeOf, Canvas, options };

if (require.main === module) {
  const [cmd, level, out, ...rest] = process.argv.slice(2);
  if (cmd === 'at') { const eye = openEye(options(level)), cells = [], labels = []; for (const p of rest) { const [x, y, face] = p.split(',').map(Number); eye.put(x, y, face); cells.push(eye.canvas()); labels.push(p); } console.log(sheet(cells, Math.min(3, Math.ceil(Math.sqrt(cells.length))), out, labels)); }
  if (cmd === 'sheet') { const eye = openEye(Object.assign(options(level), { mode: 'title', W: +(process.env.W || 480), H: +(process.env.H || 270) })), route = routeOf(level), cols = +(rest[0] || 4), n = cols * +(rest[1] || 5), cells = [], labels = [];
    const from = +(process.env.FROM || 0) * 60, to = Math.min(route.length, +(process.env.TO || 1e9) * 60);
    for (let i = 0, k = 0; i < to; i++) { eye.step(route[i]); if (i >= from && i - from >= (k + 0.5) * (to - from) / n) { cells.push(eye.canvas()); labels.push((i / 60).toFixed(1) + 's x' + eye.g.p.x.toFixed(0) + ' y' + eye.g.p.y.toFixed(0)); k++; } } console.log(sheet(cells, cols, out, labels)); }
  if (cmd === 'measure') { const m = measure(level, options(level), 24); console.log(level.padEnd(12) + m.text); }
  if (cmd === 'video') { const eye = openEye(Object.assign(options(level), { mode: 'title', W: +(process.env.W || 1280), H: +(process.env.H || 720) })), route = routeOf(level), from = +(rest[0] || 0) * 60, to = Math.min(route.length, +(rest[1] || 1e9) * 60), fps = +(rest[2] || 30), per = 60 / fps;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', eye.W + 'x' + eye.H, '-r', String(fps), '-i', '-', '-vf', 'vflip', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', process.env.CRF || '21', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    (async () => { for (let i = 0; i < to; i++) { eye.step(route[i]); if (i >= from && (i - from) % per === 0) { const b = Buffer.from(eye.picture()); if (!ff.stdin.write(b)) await new Promise((f) => ff.stdin.once('drain', f)); } } ff.stdin.end(); ff.on('close', () => { console.log(out); process.exit(0); }); })(); }
  else process.exit(0);
}
