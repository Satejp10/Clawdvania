// Runs look-test/25d.html's whole script in Node with a fake page and a fake WebGL2, for each
// start-up address, to catch JavaScript errors that would leave the page on its loading screen.
// It can't check the shaders or what's drawn: only a real browser can.
//
//   node look-test/check-25d.js
'use strict';

// With no argument it checks a set of start-up addresses, each in its own process.
if (process.argv[2] === undefined) {
  const { execFileSync } = require('child_process');
  let bad = 0;
  for (const search of ['', '?q=low', '?look=N', '?look=o', '?look=T&q=low', '?look=', '?look=x']) {
    try { const out = execFileSync(process.execPath, [__filename, search], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); console.log('PASS', JSON.stringify(search), out.trim().split('\n').pop()); }
    catch (e) { bad++; console.log('FAIL', JSON.stringify(search), (e.stderr || '').split('\n').find((l) => /Error/.test(l)) || e.message); }
  }
  console.log(bad ? bad + ' failed' : 'all passed');
  process.exit(bad ? 1 : 0);
}
const fs = require('fs');
const h = fs.readFileSync(require('path').join(__dirname, '25d.html'), 'utf8');
const s = h.slice(h.indexOf('<script>') + 8, h.lastIndexOf('</script>'));
const el = () => ({ style: {}, classList: { toggle() {} }, addEventListener() {}, getBoundingClientRect: () => ({ width: 1280, height: 720 }), textContent: '', value: '' });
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
  requestAnimationFrame: (f) => rafs.push(f), setTimeout: (f) => timeouts.push(f), addEventListener() {}, console };
const fn = new Function(...Object.keys(ctx), s);
fn(...Object.values(ctx));
console.log('script ran; busy:', els.busy.textContent, els.busy.style.display);
while (timeouts.length) timeouts.shift()();
console.log('after build; busy display:', els.busy.style.display);
for (let i = 0; i < 3; i++) { const r = rafs; rafs = []; r.forEach((f) => f(Date.now() + i * 16)); }
console.log('3 frames ok; time', els.time.textContent, JSON.stringify(stats));
