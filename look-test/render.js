// Renders the look test to video and stills with the page's own engine.
// It reads look-test/index.html, takes the code between /*ENGINE-START*/ and /*ENGINE-END*/,
// and runs it in Node with @napi-rs/canvas (Skia, the 2D engine Chrome uses).
//
//   npm i @napi-rs/canvas          (once, anywhere on NODE_PATH)
//   node look-test/render.js video A        -> A.mp4 (needs ffmpeg)
//   node look-test/render.js stills A 0,1,2 -> A-0.0.png ...
//   node look-test/render.js all            -> every video, stills, compare.jpg, compare.gif
//   node look-test/render.js explore        -> G, N, O, W videos and stills, compare-explore.jpg, explore-grid.mp4
// Output goes to .claude/context/review/look-test/ unless OUT is set.
'use strict';
const fs = require('fs'), path = require('path'), { spawn, spawnSync } = require('child_process');
const { createCanvas } = require('@napi-rs/canvas');

const ROOT = path.resolve(__dirname, '..');
const OUT = process.env.OUT || path.join(ROOT, '.claude/context/review/look-test');
const W = 1152, H = 648, FPS = 30;
fs.mkdirSync(OUT, { recursive: true });

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const src = html.slice(html.indexOf('/*ENGINE-START*/'), html.indexOf('/*ENGINE-END*/'));
const makeLookTest = new Function(src + '\nreturn makeLookTest;')();
const E = makeLookTest((w, h) => createCanvas(w, h));

function frameAt(look, t) { return E.frame(look, t, W, H); }

function stills(look, times, w = W, h = H) {
  for (const t of times) {
    const c = E.frame(look, t, w, h);
    const png = look === 'B';   // pixels stay exact; the painted looks go to JPEG to keep the repo light
    const f = path.join(OUT, `${look}-${t.toFixed(1)}.${png ? 'png' : 'jpg'}`);
    fs.writeFileSync(f, png ? c.toBuffer('image/png') : c.toBuffer('image/jpeg', 90));
    console.log(f);
  }
}

function video(look) {
  return new Promise((resolve, reject) => {
    const file = path.join(OUT, `${look}.mp4`);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    ff.on('error', reject); ff.on('close', (c) => c ? reject(new Error('ffmpeg ' + c)) : resolve(file));
    const n = E.DUR * FPS, t0 = Date.now();
    let i = 0;
    const pump = () => {
      while (i < n) {
        const c = frameAt(look, i / FPS); i++;
        if (!ff.stdin.write(c.toBuffer('image/jpeg', 94))) { ff.stdin.once('drain', pump); return; }
      }
      ff.stdin.end();
      console.log(`${look}: ${n} frames, ${((Date.now() - t0) / n).toFixed(0)} ms a frame at ${W}x${H}`);
    };
    pump();
  });
}

function compareJpg() {
  const times = [2.0, 5.0, 7.5], cw = 576, ch = 324, pad = 6;
  const c = createCanvas(cw * 3 + pad * 4, ch * 3 + pad * 4), g = c.getContext('2d');
  g.fillStyle = '#0b0912'; g.fillRect(0, 0, c.width, c.height);
  ['A', 'B', 'C'].forEach((look, r) => times.forEach((t, k) => {
    g.drawImage(E.frame(look, t, W, H), pad + k * (cw + pad), pad + r * (ch + pad), cw, ch);
  }));
  g.font = '600 16px sans-serif'; g.fillStyle = '#fff';
  ['A painted dusk', 'B lit pixel', 'C paper cut'].forEach((s, r) => { g.fillText(s, pad + 10, pad + r * (ch + pad) + 22); });
  const f = path.join(OUT, 'compare.jpg'); fs.writeFileSync(f, c.toBuffer('image/jpeg', 88)); console.log(f);
}

function compareGif() {
  // three looks stacked, 384x216 each, 12 fps, from the mp4s (ffmpeg palette)
  const f = path.join(OUT, 'compare.gif');
  const args = ['-y', '-loglevel', 'error', '-i', path.join(OUT, 'A.mp4'), '-i', path.join(OUT, 'B.mp4'), '-i', path.join(OUT, 'C.mp4'),
    '-filter_complex', '[0]fps=10,scale=320:180:flags=lanczos[a];[1]fps=10,scale=320:180:flags=neighbor[b];[2]fps=10,scale=320:180:flags=lanczos[c];[a][b][c]vstack=3,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer:bayer_scale=4',
    '-loop', '0', f];
  const r = spawnSync('ffmpeg', args, { stdio: 'inherit' }); if (r.status) throw new Error('gif failed'); console.log(f);
}

const NAMES = { A: 'Painted dusk', B: 'Lit pixel', C: 'Paper cut', G: 'Golden gouache', N: 'Blue hour', O: 'Thick oil', W: 'Ink and wash' };
const KEYS = 'ABCGNOW';
const EXPLORE = ['A', 'G', 'N', 'O', 'W'];
const label = (look) => `${KEYS.indexOf(look) + 1} · ${NAMES[look]}`;

function tag(g, x, y, s) {
  g.font = '600 17px sans-serif'; const w = g.measureText(s).width;
  g.fillStyle = 'rgba(10,8,16,0.62)'; g.fillRect(x, y, w + 18, 28); g.fillStyle = '#fff'; g.fillText(s, x + 9, y + 20);
}

// painted dusk and the four explored looks, three moments each
function compareExplore() {
  const times = [2.0, 5.0, 7.5], cw = 576, ch = 324, pad = 6;
  const c = createCanvas(cw * 3 + pad * 4, ch * EXPLORE.length + pad * (EXPLORE.length + 1)), g = c.getContext('2d');
  g.fillStyle = '#0b0912'; g.fillRect(0, 0, c.width, c.height);
  EXPLORE.forEach((look, r) => times.forEach((t, k) => g.drawImage(E.frame(look, t, W, H), pad + k * (cw + pad), pad + r * (ch + pad), cw, ch)));
  EXPLORE.forEach((look, r) => tag(g, pad + 8, pad + r * (ch + pad) + 8, label(look)));
  const f = path.join(OUT, 'compare-explore.jpg'); fs.writeFileSync(f, c.toBuffer('image/jpeg', 86)); console.log(f);
}

// the same five looks playing side by side, labelled
function exploreGrid() {
  return new Promise((resolve, reject) => {
    const cw = 576, ch = 324, file = path.join(OUT, 'explore-grid.mp4');
    const c = createCanvas(cw * 3, ch * 2), g = c.getContext('2d');
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-preset', 'slow', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    ff.on('error', reject); ff.on('close', (code) => code ? reject(new Error('ffmpeg ' + code)) : resolve(file));
    const n = E.DUR * FPS; let i = 0;
    const pump = () => {
      while (i < n) {
        const t = i / FPS; i++;
        g.fillStyle = '#0b0912'; g.fillRect(0, 0, c.width, c.height);
        EXPLORE.forEach((look, k) => { const x = (k % 3) * cw, y = Math.floor(k / 3) * ch; g.drawImage(E.frame(look, t, W, H), x, y, cw, ch); tag(g, x + 8, y + 8, label(look)); });
        g.fillStyle = '#e9dcc8'; g.font = '600 22px sans-serif'; g.fillText('Clawdvania look test', 2 * cw + 30, ch + 120);
        g.fillStyle = '#9d8fae'; g.font = '16px sans-serif';
        ['Painted dusk, three variations on it,', 'and one new direction.', 'Same 8-second ravine shot.'].forEach((s, k) => g.fillText(s, 2 * cw + 30, ch + 156 + k * 24));
        if (!ff.stdin.write(c.toBuffer('image/jpeg', 92))) { ff.stdin.once('drain', pump); return; }
      }
      ff.stdin.end(); console.log(file);
    };
    pump();
  });
}

(async () => {
  const [cmd, look, ts] = process.argv.slice(2);
  if (cmd === 'stills') stills(look, (ts || '0,1,2,3,4,5,6,7,7.9').split(',').map(Number));
  else if (cmd === 'video') await video(look);
  else if (cmd === 'compare') { compareJpg(); compareGif(); }
  else if (cmd === 'all') {
    for (const l of ['A', 'B', 'C']) { await video(l); stills(l, [0, 1, 2, 3, 4, 5, 6, 7, 7.9]); }
    compareJpg(); compareGif();
  } else if (cmd === 'explore') {
    for (const l of ['G', 'N', 'O', 'W']) { await video(l); stills(l, [2, 5, 7.5]); }
    compareExplore(); await exploreGrid();
  } else console.log('usage: node look-test/render.js all | explore | video A | stills A 0,1,2 | compare');
})().catch((e) => { console.error(e); process.exit(1); });
