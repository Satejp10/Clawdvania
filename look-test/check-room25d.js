// Runs look-test/room-25d.html's whole script in Node with a fake page and a fake WebGL2, for
// several start-up addresses, then plays a few seconds with keys held, to catch JavaScript errors
// that would leave the page on its loading screen or stop it mid-game. It can't check the shaders
// or what's drawn (look-test/render-room25d.py compiles and draws those with real OpenGL).
//
//   node look-test/check-room25d.js            (PAGE=grove-25d.html node look-test/check-room25d.js for the grove trial)
'use strict';
if (process.argv[2] === undefined) {
  const { execFileSync } = require('child_process');
  let bad = 0;
  for (const search of ['', '?q=low', '?look=dusk', '?look=BLUE', '?look=auto&q=low', '?look=', '?look=x']) {
    try { const out = execFileSync(process.execPath, [__filename, search], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); console.log('PASS', JSON.stringify(search), out.trim().split('\n').pop()); }
    catch (e) { bad++; console.log('FAIL', JSON.stringify(search), (e.stderr || '').split('\n').find((l) => /Error/.test(l)) || e.message); }
  }
  console.log(bad ? bad + ' failed' : 'all passed');
  process.exit(bad ? 1 : 0);
}
const fs = require('fs');
const h = fs.readFileSync(require('path').join(__dirname, process.env.PAGE || 'room-25d.html'), 'utf8');   // PAGE=grove-25d.html for the grove trial
const s = h.slice(h.indexOf('<script>') + 8, h.lastIndexOf('</script>'));
const listeners = {};
const el = () => ({ style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), textContent: '', value: '' });
const els = {}; const document = { getElementById: (id) => (els[id] = els[id] || el()), querySelectorAll: () => [] };
let C = 0x1000; const stats = {}; const consts = {};
const gl = new Proxy({}, { get(t, k) {
  if (typeof k !== 'string') return undefined;
  if (/^[A-Z0-9_]+$/.test(k)) return consts[k] = consts[k] || ++C;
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
const cv = el(); cv.getContext = () => gl; els.view = cv;
let rafs = [], timeouts = [];
const ctx = { document, window: { devicePixelRatio: 2 }, location: { search: process.argv[2] || '' }, URLSearchParams, performance: { now: () => Date.now() },
  requestAnimationFrame: (f) => rafs.push(f), setTimeout: (f) => timeouts.push(f), matchMedia: () => ({ matches: false }),
  addEventListener: (type, f) => { (listeners[type] = listeners[type] || []).push(f); }, console };
const fn = new Function(...Object.keys(ctx), s);
fn(...Object.values(ctx));
while (timeouts.length) timeouts.shift()();
const fire = (type, e) => (listeners[type] || []).forEach((f) => f(Object.assign({ preventDefault() {}, repeat: false }, e)));
let now = 1000;
const tick = (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; const r = rafs; rafs = []; r.forEach((f) => f(now)); } };
tick(3);
fire('keydown', { code: 'ArrowRight' }); tick(60);
fire('keydown', { code: 'Space' }); tick(10); fire('keyup', { code: 'Space' }); tick(30);
fire('keydown', { code: 'KeyL' }); tick(5);
fire('pointerdown', { pointerType: 'mouse', clientX: 900, clientY: 300, buttons: 1, target: {} }); tick(30);
fire('pointermove', { pointerType: 'mouse', clientX: 900, clientY: 300, buttons: 3, target: {} }); tick(10);
fire('pointerup', { pointerType: 'mouse', clientX: 900, clientY: 300, buttons: 0, target: {} }); tick(10);
fire('keydown', { code: 'KeyR' }); tick(5);
console.log('played ~2.5 s; busy display:', els.busy.style.display, 'wisps:', els.count.textContent, 'uniform calls:', Object.values(stats).reduce((a, b) => a + b, 0));
