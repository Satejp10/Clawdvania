// Checks for the 2.5D walk (look-test/walk-25d.html), in plain Node with nothing to install:
//
//   page      runs the whole page script with a fake page, WebGL2 and Web Audio for several addresses,
//             through the title card, a few seconds of keys and mouse, a restart and the sound switch
//   reach     searches every place Clawd can stand using the page's own step() (walk-search.js):
//             every wisp, the bench and the door must be reachable
//   softlock  from every place he can stand, he can still get home
//   handicap  the same with jump height and run speed at 85%, so nothing needed is a pixel-perfect jump
//   route     the scripted run in .claude/context/review/walk-25d/route.json (if present) ends at the door
//
//   node look-test/check-walk25d.js            (about a minute)
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const PAGE = process.env.PAGE || 'walk-25d.html';
let failed = 0;
const report = (ok, name, msg) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + name.padEnd(10) + msg); };

if (process.argv[2] === 'page') {
  // ---- one run of the page script, for the address in argv[3] ----
  const h = fs.readFileSync(path.join(__dirname, PAGE), 'utf8');
  const s = h.slice(h.indexOf('<script>') + 8, h.lastIndexOf('</script>'));
  const listeners = {};
  const el = () => ({ style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), textContent: '', value: '' });
  const els = {}; const document = { getElementById: (id) => (els[id] = els[id] || el()), querySelectorAll: () => [] };
  let Cn = 0x1000; const stats = {}; const consts = {};
  const gl = new Proxy({}, { get(t, k) {
    if (typeof k !== 'string') return undefined;
    if (/^[A-Z0-9_]+$/.test(k)) return consts[k] = consts[k] || ++Cn;
    if (k === 'shaderSource') return (sh, src) => { sh.src = src; };
    if (k === 'attachShader') return (p, sh) => { p.src = (p.src || '') + sh.src; };
    if (k === 'getShaderParameter') return () => true;
    if (k === 'getProgramParameter') return (p, q) => { if (q !== consts.ACTIVE_UNIFORMS) return true;
      const T = { float: 'FLOAT', vec2: 'FLOAT_VEC2', vec3: 'FLOAT_VEC3', vec4: 'FLOAT_VEC4', mat4: 'FLOAT_MAT4', int: 'INT', sampler2D: 'SAMPLER_2D' };
      const seen = {}; p.us = [];
      for (const m of p.src.matchAll(/uniform\s+(?:\w+p\s+)?(\w+)\s+([^;]+);/g)) for (const d of m[2].split(',')) { const n = d.trim().replace(/\[(\d+)\]/, ''); const sz = +(d.match(/\[(\d+)\]/) || [0, 1])[1];
        if (!T[m[1]]) throw new Error('unknown uniform type ' + m[1]); if (seen[n]) continue; seen[n] = 1; p.us.push({ name: sz > 1 ? n + '[0]' : n, type: gl[T[m[1]]], size: sz }); }
      return p.us.length; };
    if (k === 'getActiveUniform') return (p, i) => p.us[i];
    if (k === 'createShader' || k === 'createProgram') return () => ({});
    if (k.startsWith('uniform')) return (...a) => { const v = a[a.length - 1]; const bad = (x) => x === undefined || (typeof x === 'number' && !isFinite(x));
      if (bad(v) || (v && v.length !== undefined && Array.from(v).some(bad))) throw new Error(k + ' got bad value ' + JSON.stringify(v)); stats[k] = (stats[k] || 0) + 1; };
    return (...a) => { if (a.some((x) => x === undefined)) throw new Error(k + ' got undefined arg ' + JSON.stringify(a.map((x) => typeof x))); return {}; };
  } });
  // a fake Web Audio: every node takes any call; counts sounds started
  let sounds = 0;
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(v) { if (!(v > 0)) throw new Error('exponential ramp to ' + v); }, setTargetAtTime(v) { if (!isFinite(v)) throw new Error('bad target ' + v); } });
  const node = () => ({ connect() {}, start() { sounds++; }, stop() {}, gain: param(), frequency: param(), detune: param(), Q: param(), type: '' });
  class FakeAC { constructor() { this.sampleRate = 8000; this.currentTime = 0; this.destination = node(); }
    createGain() { return node(); } createOscillator() { return node(); } createBiquadFilter() { return node(); } createBufferSource() { return node(); }
    createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; } }
  const cv = el(); cv.getContext = () => gl; els.view = cv;
  let rafs = [], timeouts = [];
  const ctx = { document, window: { devicePixelRatio: 2, AudioContext: FakeAC }, location: { search: process.argv[3] || '' }, URLSearchParams, performance: { now: () => Date.now() },
    requestAnimationFrame: (f) => rafs.push(f), setTimeout: (f) => timeouts.push(f), matchMedia: () => ({ matches: false }),
    addEventListener: (type, f) => { (listeners[type] = listeners[type] || []).push(f); }, console };
  new Function(...Object.keys(ctx), s)(...Object.values(ctx));
  while (timeouts.length) timeouts.shift()();
  const fire = (type, e) => (listeners[type] || []).forEach((f) => f(Object.assign({ preventDefault() {}, repeat: false }, e)));
  let now = 1000;
  const tick = (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; const r = rafs; rafs = []; r.forEach((f) => f(now)); } };
  tick(30);
  fire('keydown', { code: 'ArrowRight' }); tick(90);
  fire('keydown', { code: 'Space' }); tick(10); fire('keyup', { code: 'Space' }); tick(30);
  fire('keydown', { code: 'Space' }); tick(5); fire('keyup', { code: 'Space' }); tick(5); fire('keydown', { code: 'Space' }); tick(5); fire('keyup', { code: 'Space' }); tick(40);
  fire('keyup', { code: 'ArrowRight' }); fire('keydown', { code: 'ArrowDown' }); tick(20);
  fire('keydown', { code: 'KeyL' }); tick(5); fire('keydown', { code: 'KeyM' }); tick(5); fire('keydown', { code: 'KeyM' }); tick(5);
  fire('pointerdown', { pointerType: 'mouse', clientX: 900, clientY: 300, buttons: 1, target: {} }); tick(30);
  fire('pointermove', { pointerType: 'mouse', clientX: 900, clientY: 300, buttons: 3, target: {} }); tick(10);
  fire('pointerup', { pointerType: 'mouse', clientX: 900, clientY: 300, buttons: 0, target: {} }); tick(10);
  fire('keydown', { code: 'KeyR' }); tick(30);
  console.log('played ~5 s; busy:', els.busy.style.display, 'sounds started:', sounds, 'uniform calls:', Object.values(stats).reduce((a, b) => a + b, 0));
  process.exit(0);
}

// ---- page, for several addresses ----
{
  let bad = 0, last = '';
  for (const search of ['', '?q=low', '?look=dusk', '?look=BLUE', '?look=auto&q=low', '?look=', '?look=x', '?mute=1']) {
    try { last = execFileSync(process.execPath, [__filename, 'page', search], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim().split('\n').pop(); }
    catch (e) { bad++; console.log('   page ' + JSON.stringify(search) + ': ' + ((e.stderr || '').split('\n').find((l) => /Error/.test(l)) || e.message)); }
  }
  report(!bad, 'page', bad ? bad + ' of 8 addresses failed' : '8 addresses; ' + last);
}

// ---- reach and soft-lock, at full strength and handicapped ----
const S = require('./walk-search.js');
function engineScaled(k) {
  const html = fs.readFileSync(path.join(__dirname, PAGE), 'utf8');
  let src = html.slice(html.indexOf('/*ENGINE-START*/'), html.indexOf('/*ENGINE-END*/'));
  if (k !== 1) for (const key of ['apex', 'runMax']) src = src.replace(new RegExp('(\\b' + key + ':\\s*)([-\\d./ ]+?)(,)'), (_, a, v, c) => a + '(' + v + ') * ' + k + c);
  return new Function(src + '\nreturn makeRoom;')()();
}
for (const [name, k] of [['reach', 1], ['handicap', 0.85]]) {
  const E = engineScaled(k), t0 = Date.now();
  const r = S.explore(E, E.newGame('play').p, {});
  const miss = E.WISPS.map((w, i) => i).filter((i) => !r.wisps.has(i));
  report(!miss.length && r.doorFrom.size > 0 && r.benchAt.size > 0, name,
    `${r.nodes.length} places; wisps ${E.WISPS.length - miss.length} of ${E.WISPS.length}${miss.length ? ' (missing ' + miss.map((i) => E.WISPS[i].join(',')).join(' ') + ')' : ''}; bench ${r.benchAt.size ? 'yes' : 'NO'}; door ${r.doorFrom.size ? 'yes' : 'NO'}; deepest ${Math.min(...r.nodes.map((n) => n.P.y))}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  // from every place, home is still reachable
  const rev = new Map(); for (const [a, b] of r.edges) { if (!rev.has(b)) rev.set(b, []); rev.get(b).push(a); }
  const ok = new Set(r.doorFrom), q = [...ok];
  while (q.length) { const n = q.pop(); for (const a of rev.get(n) || []) if (!ok.has(a)) { ok.add(a); q.push(a); } }
  const stuck = r.nodes.filter((n, i) => !ok.has(i));
  if (k === 1) report(!stuck.length, 'softlock', stuck.length ? stuck.length + ' places with no way home, e.g. ' + stuck.slice(0, 5).map((n) => n.P.x.toFixed(1) + ',' + n.P.y.toFixed(2)).join(' ') : `every one of ${r.nodes.length} places still gets home (ravine included)`);
}

// ---- the scripted run ----
{
  const route = path.join(__dirname, '..', '.claude/context/review/walk-25d/route.json');
  if (fs.existsSync(route)) {
    try { const out = execFileSync(process.execPath, [path.join(__dirname, 'render-walk25d.js'), 'check'], { encoding: 'utf8' }).trim().split('\n').pop(); report(true, 'route', out); }
    catch (e) { report(false, 'route', (e.stdout || '').trim().split('\n').pop() || e.message); }
  } else console.log('skip route    no route.json yet (node look-test/render-walk25d.js plan)');
}
console.log(failed ? failed + ' failed' : 'all passed');
process.exit(failed ? 1 : 0);
