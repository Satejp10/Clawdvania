// Runs the real page (index.html with all its scripts) in Node on a real WebGL2 context, with real key and mouse
// events, so faults that the fake page in check-walk25d.js can't see show up: shaders that Chrome's own GLSL checker
// refuses, WebGL errors, leaks across room changes, keys that stick, what is really on the screen.
//
// WebGL2 comes from the npm package `gl` (headless-gl), which wraps ANGLE, the graphics layer Chrome and Edge use;
// the page's DOM is jsdom and the map's Canvas 2D is @napi-rs/canvas. None of them is needed to play or to run
// check-walk25d.js, so they aren't in the repository; put them in any folder and name it in DEPS:
//
//   npm install --prefix /tmp/clawd-deps gl@10.0.0-rc.3 jsdom @napi-rs/canvas
//   DEPS=/tmp/clawd-deps xvfb-run -a node look-test/check-real-page.js
//
// What it still isn't: a browser. No layout, no CSS, no real sound, no GPU timing, and the graphics run on the CPU
// (Mesa's llvmpipe, or SwiftShader with BACKEND=swiftshader).
//
//   const { openPage } = require('./real-page.js');
//   const pg = openPage({ search: '?room=old-oak', width: 640, height: 360 });
//   pg.key('ArrowRight'); pg.run(120); pg.keyup('ArrowRight'); pg.shot('/tmp/a.jpg');
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { createRequire } = require('module');
const DEPS = process.env.DEPS || '/tmp/clawd-deps';
const need = createRequire(path.join(path.resolve(DEPS), 'package.json'));
let createGL, JSDOM, Canvas;
try { const g = need('gl'); createGL = g.default || g; JSDOM = need('jsdom').JSDOM; Canvas = need('@napi-rs/canvas'); }
catch (e) { console.error('This needs gl, jsdom and @napi-rs/canvas: npm install --prefix /tmp/clawd-deps gl@10.0.0-rc.3 jsdom @napi-rs/canvas, then DEPS=/tmp/clawd-deps\n' + e.message.split('\n')[0]); process.exit(2); }

const ROOT = path.join(__dirname, '..');

// a Web Audio stand-in that keeps count and refuses the values real nodes refuse
function fakeAudio(log) {
  const num = (v, what) => { if (typeof v !== 'number' || !isFinite(v)) throw new TypeError('audio: ' + what + ' got ' + v); return v; };
  const param = (v0) => { let v = v0 || 0; return { get value() { return v; }, set value(x) { v = num(x, 'value'); }, setValueAtTime(x, t) { v = num(x, 'setValueAtTime'); num(t, 'time'); return this; }, linearRampToValueAtTime(x, t) { v = num(x, 'linearRamp'); num(t, 'time'); return this; },
    exponentialRampToValueAtTime(x, t) { if (!(num(x, 'exponentialRamp') > 0)) throw new RangeError('audio: exponential ramp to ' + x); num(t, 'time'); v = x; return this; }, setTargetAtTime(x, t, k) { v = num(x, 'setTarget'); num(t, 'time'); num(k, 'timeConstant'); return this; }, cancelScheduledValues() { return this; } }; };
  const node = (kind) => ({ kind, connect(n) { if (!n) throw new TypeError('audio: connect to nothing'); return n; }, disconnect() {}, start(t) { if (this.started) throw new Error('audio: started twice'); this.started = true; log.sounds++; }, stop() {}, gain: param(1), frequency: param(440), detune: param(), Q: param(1), playbackRate: param(1), pan: param(), delayTime: param(), type: '' });
  return class { constructor() { this.sampleRate = 8000; this.destination = node('out'); this.state = 'running'; log.contexts++; log.ac = this; }
    get currentTime() { return log.now() / 1000; }
    suspend() { this.state = 'suspended'; return Promise.resolve(); } resume() { this.state = 'running'; return Promise.resolve(); }
    createGain() { return node('gain'); } createOscillator() { return node('osc'); } createBiquadFilter() { return node('filter'); } createBufferSource() { return node('source'); } createStereoPanner() { return node('pan'); } createDelay() { return node('delay'); } createConvolver() { return node('convolver'); }
    createBuffer(c, n) { const d = Array.from({ length: c }, () => new Float32Array(n)); return { getChannelData: (i) => d[i], length: n }; } };
}

function openPage(opts = {}) {
  const page = opts.page || 'index.html', file = path.join(ROOT, page), W = opts.width || 640, H = opts.height || 360;
  let html = fs.readFileSync(file, 'utf8'); const srcs = [];
  for (const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)) srcs.push(m[1]);        // jsdom leaves them alone; they're run below, in order
  const dom = new JSDOM(html, { url: 'https://clawdvania.test/' + (opts.search || ''), runScripts: 'outside-only', pretendToBeVisual: false });
  const win = dom.window, doc = win.document;
  const P = { win, doc, dom, W, H, checkGL: opts.checkGL !== false, blind: false, errors: [], glErrors: [], frames: 0, t: 1000, gl: null, log: { sounds: 0, contexts: 0, now: () => P.t }, stats: {} };
  // ---- time: a clock the harness moves, one queue of timers and one of animation frames ----
  let timers = [], rafs = [], nid = 1;
  win.performance.now = () => P.t; win.Date.now = () => 1.7e12 + P.t;
  win.setTimeout = (f, ms) => { timers.push({ f, at: P.t + (ms || 0), id: nid }); return nid++; }; win.clearTimeout = (id) => { timers = timers.filter((x) => x.id !== id); };
  win.requestIdleCallback = opts.noIdle ? undefined : (f) => win.setTimeout(() => f({ timeRemaining: () => 8, didTimeout: false }), 4); win.cancelIdleCallback = win.clearTimeout;
  win.requestAnimationFrame = (f) => { rafs.push(f); return nid++; };
  const guard = (f, a) => { try { f(a); } catch (e) { P.errors.push(e); win.dispatchEvent(new win.ErrorEvent('error', { message: e.message, error: e })); if (!opts.keepGoing) throw e; } };
  const runTimers = () => { for (;;) { const due = timers.filter((x) => x.at <= P.t).sort((a, b) => a.at - b.at); if (!due.length) return; timers = timers.filter((x) => x.at > P.t); due.forEach((x) => guard(x.f)); } };
  // ---- the page's surroundings ----
  win.matchMedia = () => ({ matches: !!opts.touch, addEventListener() {} }); win.devicePixelRatio = opts.dpr || 1;
  win.AudioContext = fakeAudio(P.log); win.navigator.clipboard = undefined;
  // the worker that builds rooms runs here too, in its own context; its answers arrive a few frames later
  if (opts.worker !== false) win.Worker = class { constructor(url) {
    const fileOf = (u) => path.join(ROOT, new URL(u, win.location.href).pathname), box = { console, setTimeout }; box.self = box; box.globalThis = box; vm.createContext(box); this.box = box; P.workers = (P.workers || 0) + 1;
    box.importScripts = (...us) => us.forEach((u) => vm.runInContext(fs.readFileSync(fileOf(u), 'utf8'), box, { filename: u }));
    box.postMessage = (d) => win.setTimeout(() => this.onmessage && this.onmessage({ data: d }), opts.workerMs === undefined ? 200 : opts.workerMs);
    vm.runInContext(fs.readFileSync(fileOf(url), 'utf8'), box, { filename: url }); }
    postMessage(d) { win.setTimeout(() => this.box.onmessage({ data: d }), 0); } terminate() {} };
  if (opts.save) for (const k in opts.save) win.localStorage.setItem(k, opts.save[k]);
  if (opts.setup) opts.setup(win, P);
  win.Element.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, right: P.W, bottom: P.H, width: P.W, height: P.H, x: 0, y: 0 }; };
  const ctx2d = new WeakMap(), glOf = new WeakMap();
  win.HTMLCanvasElement.prototype.getContext = function (kind, attrs) {
    const el = this;
    if (kind === '2d') { if (!ctx2d.has(el)) { const c = Canvas.createCanvas(el.width || 300, el.height || 150); ctx2d.set(el, c.getContext('2d')); P.canvas2d = c;
      for (const k of ['width', 'height']) { let v = c[k]; Object.defineProperty(el, k, { get: () => v, set: (x) => { v = x; c[k] = x; } }); } } return ctx2d.get(el); }
    if (kind !== 'webgl2' || opts.noWebGL2) return null;
    if (!glOf.has(el)) {
      const gl = createGL(16, 16, Object.assign({}, attrs), Object.assign({ contextType: 'webgl2' }, process.env.BACKEND ? { backend: process.env.BACKEND } : {}));
      for (const k of ['width', 'height']) Object.defineProperty(el, k, { get: () => gl.canvas[k], set: (x) => { gl.canvas[k] = x; } });
      // the system taking the graphics context away, and giving it back, reach the page as in a browser
      for (const t of ['webglcontextlost', 'webglcontextrestored']) if (gl.canvas.addEventListener) gl.canvas.addEventListener(t, (e) => { const c = new win.Event(t, { cancelable: true }); el.dispatchEvent(c); if (c.defaultPrevented) e.preventDefault(); });
      glOf.set(el, gl); P.gl = gl; P.view = el; watch(gl, P);
    }
    return glOf.get(el);
  };
  for (const s of srcs) win.eval(fs.readFileSync(path.join(path.dirname(file), s), 'utf8') + '\n//# sourceURL=' + s);
  // ---- driving it ----
  P.frame = (ms) => { P.t += ms === undefined ? 1000 / 60 : ms; runTimers(); const r = rafs; rafs = []; r.forEach((f) => guard(f, P.t)); P.frames++;
    if (P.gl && P.checkGL) { let e; while ((e = P.gl.getError())) P.glErrors.push({ frame: P.frames, code: '0x' + e.toString(16) }); } };
  P.run = (n, ms) => { for (let i = 0; i < n; i++) P.frame(ms); return P; };
  const ev = (type, code, more) => { const e = new win.KeyboardEvent(type, Object.assign({ code, key: code.replace(/^Key/, '').toLowerCase(), bubbles: true, cancelable: true }, more)); win.document.body.dispatchEvent(e); return e; };
  P.key = (code, more) => ev('keydown', code, more); P.keyup = (code, more) => ev('keyup', code, more);
  P.tap = (code, n) => { P.key(code); P.run(n || 3); P.keyup(code); };
  P.pointer = (type, x, y, buttons, target) => { const e = new win.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, buttons }); Object.defineProperty(e, 'pointerType', { value: opts.touch ? 'touch' : 'mouse' }); Object.defineProperty(e, 'pointerId', { value: 1 }); (target || P.view || doc.body).dispatchEvent(e); };
  P.page = () => win.CLAWDVANIA_PAGE;
  // waits until the world is built and any room change is over
  P.settle = (max) => { for (let i = 0; i < (max || 400); i++) { P.frame(); const b = doc.getElementById('busy'); if (b.style.display === 'none' && !(P.page().busy && P.page().busy())) return P; } throw new Error('the page never settled: ' + doc.getElementById('busy').textContent); };
  P.pixels = () => { const gl = P.gl, w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a);
    const o = new Uint8ClampedArray(a.length); for (let y = 0; y < h; y++) o.set(a.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < o.length; i += 4) o[i] = 255; return { w, h, data: o }; };
  // the picture with the page's own text on top (placed roughly as the CSS places it; jsdom has no layout)
  P.compose = () => { const p = P.pixels(), c = Canvas.createCanvas(p.w, p.h), x = c.getContext('2d'); x.putImageData(new Canvas.ImageData(p.data, p.w, p.h), 0, 0); P.overlay(x, p.w, p.h); return c; };
  P.overlay = (x, w, h) => overlay(x, w, h, P);
  P.shot = (out, q) => { fs.writeFileSync(out, P.compose().toBuffer('image/jpeg', q || 88)); return out; };
  P.close = () => { const x = P.gl && P.gl.getExtension('STACKGL_destroy_context'); if (x) x.destroy(); win.close(); };
  return P;
}
// counts what the page makes and frees on the graphics card, and what it draws
function watch(gl, P) {
  const live = P.live = { Buffer: 0, Texture: 0, VertexArray: 0, Framebuffer: 0, Program: 0, bytes: 0 }, size = new Map(); let bound = {};
  P.draws = { calls: 0, tris: 0 };
  for (const k of ['Buffer', 'Texture', 'VertexArray', 'Framebuffer', 'Program']) {
    const mk = gl['create' + k].bind(gl), del = gl['delete' + k].bind(gl);
    gl['create' + k] = () => { live[k]++; return mk(); }; gl['delete' + k] = (o) => { if (o) { live[k]--; live.bytes -= size.get(o) || 0; size.delete(o); } return del(o); };
  }
  const bb = gl.bindBuffer.bind(gl), bd = gl.bufferData.bind(gl);
  gl.bindBuffer = (t, b) => { bound[t] = b; return bb(t, b); };
  gl.bufferData = (t, d, u) => { const b = bound[t], n = typeof d === 'number' ? d : d.byteLength; live.bytes += n - (size.get(b) || 0); size.set(b, n); return bd(t, d, u); };
  const de = gl.drawElements.bind(gl), da = gl.drawArrays.bind(gl);
  // P.blind: skip the drawing itself (it runs on the CPU here), for checks that only look at the game
  gl.drawElements = (m, n, t, o) => { if (P.blind) return; P.draws.calls++; P.draws.tris += n / 3; return de(m, n, t, o); };
  gl.drawArrays = (m, f, n) => { if (P.blind) return; P.draws.calls++; P.draws.tris += n / 3; return da(m, f, n); };
}
const plain = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
function overlay(x, w, h, P) {
  const d = P.doc, k = h / 720, shade = () => { x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 10 * k; };
  const text = (s, px, py, size, o = {}) => { x.save(); shade(); x.globalAlpha = o.a === undefined ? 1 : o.a; x.fillStyle = o.col || '#fff3dc'; x.textAlign = o.align || 'center'; x.textBaseline = 'middle'; x.font = (o.font || '') + ' ' + Math.round(size * k) + 'px ' + (o.serif ? 'Georgia, "DejaVu Serif", serif' : 'system-ui, "DejaVu Sans", sans-serif'); x.fillText(s, px, py); x.restore(); };
  const pill = (s, cx, cy, size) => { x.save(); x.font = Math.round(size * k) + 'px "DejaVu Sans", sans-serif'; const tw = x.measureText(s).width; x.fillStyle = 'rgba(10,14,30,.6)'; x.beginPath(); x.roundRect(cx - tw / 2 - 14 * k, cy - size * k * 0.95, tw + 28 * k, size * k * 1.9, 9 * k); x.fill(); x.restore(); text(s, cx, cy, size); };
  const F = d.getElementById('fade'); if (F) { const to = +F.style.opacity || 0, v = P.fade = (P.fade || 0) + Math.max(-1 / 7, Math.min(1 / 7, to - (P.fade || 0))); if (v > 0) { x.fillStyle = `rgba(5,5,10,${v})`; x.fillRect(0, 0, w, h); } }   // (its quarter of a second, at 30 pictures a second)
  text('✦ ' + plain(d.getElementById('count')), w - 16 * k, 24 * k, 20, { align: 'right' });
  const T = d.getElementById('title'), E = d.getElementById('ending');
  if (T.classList.contains('on')) { text(plain(T.querySelector('h1')), w / 2, h * 0.42, 60, { serif: true, font: '600' }); text(plain(T.querySelector('.sub')), w / 2, h * 0.52, 22, { serif: true, font: 'italic' }); text(plain(T.querySelector('.hint')), w / 2, h * 0.6, 14, { a: 0.7 }); }
  if (E.classList.contains('finale')) { const s = x.createLinearGradient(0, h * 0.62, 0, h); s.addColorStop(0, 'rgba(5,6,12,0)'); s.addColorStop(1, 'rgba(5,6,12,.8)'); x.fillStyle = s; x.fillRect(0, h * 0.62, w, h * 0.38);
    text(plain(E.querySelector('h1')), w / 2, h * 0.81, 50, { serif: true, font: '600' }); text(plain(E.querySelector('.sub')), w / 2, h * 0.88, 20, { serif: true, font: 'italic' }); text(plain(E.querySelector('.hint')), w / 2, h * 0.93, 13, { a: 0.7 }); }
  else if (E.classList.contains('on')) { x.fillStyle = 'rgba(6,8,18,.5)'; x.fillRect(0, 0, w, h); text(plain(E.querySelector('h1')), w / 2, h * 0.42, 54, { serif: true, font: '600' }); text(plain(E.querySelector('.sub')), w / 2, h * 0.52, 20, { serif: true, font: 'italic' }); }
  for (const n of d.querySelectorAll('[data-pill]')) if (+n.style.opacity > 0 && n.textContent) pill(plain(n), w / 2, (+n.dataset.pill) * h, 15);
  if (P.canvas2d && P.page() && P.page().mapOpen && P.page().mapOpen()) x.drawImage(P.canvas2d, 0, 0, w, h);
}
module.exports = { openPage, Canvas, need };
