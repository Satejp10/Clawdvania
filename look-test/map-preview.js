// Draws the world map (walk/map.js) without a browser: a stand-in for Canvas 2D that writes each shape as a JSON line,
// which map-preview.py paints with Pillow. For the map's own pictures in a review; the page draws it with a real canvas.
//   node look-test/map-preview.js [state.json] | python3 look-test/map-preview.py out.png
'use strict';
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'walk');
const root = {};
const src = ['levels/cottage-model.js', 'levels/cottage.js', 'levels/walk-home.js', 'levels/old-oak.js', 'levels/mirror-lake.js', 'levels/lighthouse.js', 'levels/undertow.js', 'world.js', 'map.js'].map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n;\n');
new Function('window', src)(root);
const W = +(process.env.W || 1600), H = +(process.env.H || 900), SS = 2;
const ops = [];
function ctx2d() {
  let path = [], sub = null, T = [0, 0], stack = [];
  const st = { fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '12px sans-serif', textAlign: 'left', textBaseline: 'alphabetic', lineJoin: 'round', lineCap: 'round', dash: [] };
  const P = (x, y) => [(x + T[0]) * SS, (y + T[1]) * SS];
  const c = {
    save() { stack.push([Object.assign({}, st), T.slice()]); }, restore() { const [s, t] = stack.pop(); Object.assign(st, s); T = t; },
    translate(x, y) { T = [T[0] + x, T[1] + y]; },
    setLineDash(d) { st.dash = d; },
    beginPath() { path = []; sub = null; }, moveTo(x, y) { sub = [P(x, y)]; path.push(sub); }, lineTo(x, y) { if (!sub) { sub = []; path.push(sub); } sub.push(P(x, y)); },
    closePath() { if (sub && sub.length) sub.push(sub[0]); },
    arc(x, y, r, a0, a1) { const n = 24; if (!sub) { sub = []; path.push(sub); } for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; sub.push(P(x + Math.cos(a) * r, y + Math.sin(a) * r)); } },
    fill() { ops.push({ k: 'fill', c: st.fillStyle, p: path }); },
    stroke() { ops.push({ k: 'stroke', c: st.strokeStyle, w: st.lineWidth * SS, p: path, dash: st.dash.map((d) => d * SS) }); },
    fillRect(x, y, w, h) { ops.push({ k: 'fill', c: st.fillStyle, p: [[P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)]] }); },
    strokeRect(x, y, w, h) { ops.push({ k: 'stroke', c: st.strokeStyle, w: st.lineWidth * SS, dash: st.dash.map((d) => d * SS), p: [[P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h), P(x, y)]] }); },
    fillText(t, x, y) { ops.push({ k: 'text', c: st.fillStyle, t: String(t), at: P(x, y), font: st.font.replace(/(\d+)px/, (m, n) => n * SS + 'px'), align: st.textAlign }); },
  };
  for (const k of Object.keys(st)) Object.defineProperty(c, k, { get: () => st[k], set: (v) => { st[k] = v; } });
  return c;
}
const M = root.CLAWDVANIA_MAP, all = process.argv[2] === '--all', state = process.argv[2] && !all ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : null;
if (all) { const st = { at: { room: 'old-oak', x: 31, y: 25 }, seen: {}, has: { glide: true }, opened: { 'old-oak': { bridge: true } }, found: {}, rest: { room: 'walk-home', entry: 'door' }, t: 0.4 };
  for (const r in root.CLAWDVANIA_WORLD.rooms) { st.found[r] = 3; for (let x = 0; x <= root.CLAWDVANIA_LEVELS[r].width; x += 4) M.markSeen(st.seen, r, x); }
  M.draw(ctx2d(), W, H, st); fs.writeSync(1, JSON.stringify({ w: W * SS, h: H * SS, ss: SS, ops }) + '\n'); process.exit(0); }
const s = state || { at: { room: 'walk-home', x: 262, y: 12 }, seen: {}, has: {}, opened: {}, found: {}, t: 0 };
for (const r in s.seenRange || {}) for (const [a, b] of s.seenRange[r]) for (let x = a; x <= b; x += 4) M.markSeen(s.seen, r, x);
for (const r in s.seen) if (!(s.seen[r] instanceof Set)) s.seen[r] = s.seen[r] instanceof Array ? new Set(s.seen[r]) : s.seen[r];
M.draw(ctx2d(), W, H, s);
fs.writeSync(1, JSON.stringify({ w: W * SS, h: H * SS, ss: SS, ops }) + '\n');
