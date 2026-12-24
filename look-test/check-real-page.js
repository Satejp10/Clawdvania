// Checks the real page on a real WebGL2 context, in Node (look-test/real-page.js says how, and what it needs):
//
//   DEPS=/tmp/clawd-deps xvfb-run -a node look-test/check-real-page.js          all of it, four at a time, about a minute
//   DEPS=/tmp/clawd-deps xvfb-run -a node look-test/check-real-page.js keys     one of them
//
// It proves that the page starts, plays, changes rooms, saves and comes back without a script error, a shader error or
// a WebGL error. It doesn't prove a frame rate, a sound or how it feels: those need a browser and a person.
'use strict';
const { spawn } = require('child_process'), path = require('path');
const T = {};
const need = (ok, msg) => { if (!ok) throw new Error(msg); };
const lib = () => require('./real-page.js');
const open = (o) => lib().openPage(Object.assign({ width: 256, height: 144 }, o));
const clean = (pg) => { need(!pg.errors.length, 'script error: ' + (pg.errors[0] && pg.errors[0].stack)); need(!pg.glErrors.length, 'WebGL error: ' + JSON.stringify(pg.glErrors.slice(0, 3))); };
const G = (pg) => pg.page().game;
// puts him somewhere standing still (x is his centre)
function put(pg, x, y) { const g = G(pg), P = g.p; if (g.mode === 'title') { pg.tap('KeyD', 2); pg.run(3); } g.mode = 'play'; P.x = P.px = P.safeX = x - 7 / 16; P.y = P.py = P.safeY = y; P.vx = P.vy = 0; P.grounded = true; pg.run(2); }
// whether the picture has something on it, and Clawd's coral where he should be
function picture(pg) { const p = pg.pixels(); let lit = 0, coral = 0; const n = p.w * p.h; for (let i = 0; i < p.data.length; i += 4) { const r = p.data[i], g = p.data[i + 1], b = p.data[i + 2]; if (r + g + b > 60) lit++; if (r > 150 && r > g * 1.2 && r > b * 1.15) coral++; } return { lit: lit / n, coral }; }

const ADDRESSES = ['', '?room=old-oak&has=glide', '?room=mirror-lake&entry=west', '?q=low', '?look=dusk', '?look=BLUE', '?look=x', '?mute=1', '?level=test-room', '?level=old-oak', '?level=mirror-lake&has=glide,swim&open=all', '?level=lighthouse', '?room=lighthouse&has=glide,light', '?fresh=1', '?worker=0&q=low', '?room=undertow&has=glide,swim,light', '?level=undertow&has=dash&open=all'];
for (const half of [0, 1, 2]) T['address' + half] = () => {
  const mine = ADDRESSES.filter((_, i) => i % 3 === half);
  for (const search of mine) { const pg = open({ search }); pg.settle(); pg.key('ArrowRight'); pg.run(7, 180); pg.tap('Space', 2); pg.run(3, 100); pg.keyup('ArrowRight'); pg.run(1);
    clean(pg); const p = picture(pg); need(p.lit > 0.15, search + ': the picture is nearly black (' + (p.lit * 100).toFixed(0) + '% lit)'); need(G(pg).mode === 'play', search + ': a key did not start it'); need(pg.log.sounds > 3, search + ': no sound started'); pg.close(); }
  return mine.length + ' addresses start, play and draw: ' + mine.map((a) => a || '(main)').join(' ');
};
T.keys = () => {
  const pg = open({ search: '?room=old-oak&q=low&fresh=1' }), out = []; pg.settle(); pg.run(2); pg.blind = true; const x = () => G(pg).p.x;
  put(pg, 8, 4); pg.key('ArrowRight'); pg.run(10); pg.win.dispatchEvent(new pg.win.Event('blur')); pg.run(25); let a = x(); pg.run(30); need(x() - a < 0.02, 'he runs on after the window loses the focus'); pg.keyup('ArrowRight'); out.push('stops when the window loses the focus');
  for (const c of ['KeyR', 'KeyL', 'KeyF', 'KeyD', 'KeyS']) need(!pg.key(c, { ctrlKey: true }).defaultPrevented, 'Ctrl+' + c + ' is swallowed'); out.push('Ctrl keys left to the browser');
  need(pg.key('Space').defaultPrevented, 'Space would scroll the page'); pg.keyup('Space'); pg.run(60);
  put(pg, 6, 4); pg.key('ArrowRight'); pg.key('KeyD'); pg.run(10); pg.keyup('KeyD'); a = x(); pg.run(20); need(x() - a > 1.5, 'letting go of D stopped him while Right was down'); pg.keyup('ArrowRight'); pg.run(40); out.push('two keys for one move');
  const top = (n) => { put(pg, 8, 4); let m = 0; pg.key('Space'); for (let i = 0; i < n; i++) { pg.frame(); m = Math.max(m, G(pg).p.y); } pg.keyup('Space'); for (let i = 0; i < 60; i++) { pg.frame(); m = Math.max(m, G(pg).p.y); } return m - 4; };
  const tap = top(0), hop = top(3), full = top(40); need(tap < 1.2 && hop < 2 && full > 3, 'jump heights ' + [tap, hop, full].map((v) => v.toFixed(2))); out.push('tap, hop and full jump ' + [tap, hop, full].map((v) => v.toFixed(1)).join(', '));
  // the same jump at other frame rates (30, 144 and 240 a second) goes as high
  for (const hz of [30, 144, 240]) { put(pg, 8, 4); let m = 0; pg.key('Space'); for (let t = 0; t < 0.6; t += 1 / hz) { pg.frame(1000 / hz); m = Math.max(m, G(pg).p.y); } pg.keyup('Space'); pg.run(40); need(Math.abs(m - 4 - full) < 0.15, hz + ' Hz: a full jump is ' + (m - 4).toFixed(2) + ', not ' + full.toFixed(2)); } out.push('same jump at 30, 60, 144 and 240 Hz');
  // the mouse: walk to the pointer and stop; right button jumps; keys while the menu is open do nothing
  put(pg, 8, 4); pg.pointer('pointerdown', 220, 90, 1); pg.run(40); need(x() > 9.5, 'the mouse did not walk him: x ' + x().toFixed(1)); pg.pointer('pointermove', 118, 90, 1); pg.run(90); a = x(); pg.run(10); need(Math.abs(x() - a) < 0.05, 'he does not stop under the pointer'); pg.pointer('pointerdown', 118, 90, 3); pg.run(6); need(!G(pg).p.grounded, 'the right button did not jump'); pg.pointer('pointerup', 118, 90, 0); pg.run(60); out.push('mouse walks and jumps');
  pg.key('Tab'); pg.run(2); const y = G(pg).p.y; pg.key('Space'); pg.run(10); pg.keyup('Space'); pg.key('Tab'); pg.run(4); need(Math.abs(G(pg).p.y - y) < 0.01, 'a jump pressed under the menu happened when it closed'); out.push('nothing leaks through the menu');
  // a gamepad
  const pad = { connected: true, axes: [1, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) }; pg.win.navigator.getGamepads = () => [pad]; put(pg, 8, 4); a = x(); pg.run(20); need(x() - a > 1, 'the gamepad stick did not walk him'); pad.axes[0] = 0; pad.buttons[0].pressed = true; pg.run(4); need(!G(pg).p.grounded, 'the gamepad A did not jump'); pad.buttons[0].pressed = false; pg.run(50); out.push('gamepad');
  clean(pg); pg.close(); return out.join('; ');
};
T.rooms = () => {
  const pg = open({ workerMs: 400, search: '?q=low&fresh=1' }); pg.settle(); pg.tap('KeyD'); const seen = []; pg.blind = true;
  const go = (room, entry) => { const t0 = pg.t; pg.page().goThrough({ to: [room, entry] }); let n = 0; do { pg.frame(); n++; need(n < 600, 'never got to ' + room); } while (pg.page().room !== room || pg.page().busy()); return pg.t - t0; };
  pg.run(30, 100); for (const [r, e] of [['old-oak', 'west'], ['lighthouse', 'west'], ['undertow', 'top'], ['mirror-lake', 'east'], ['walk-home', 'gate'], ['old-oak', 'west'], ['walk-home', 'east']]) { seen.push(go(r, e)); pg.run(12, 100); }
  const m0 = JSON.stringify(Object.assign({}, pg.live, { bytes: 0 })), b0 = pg.live.bytes;
  for (let k = 0; k < 2; k++) for (const [r, e] of [['old-oak', 'west'], ['lighthouse', 'west'], ['undertow', 'top'], ['mirror-lake', 'east'], ['walk-home', 'gate'], ['old-oak', 'west'], ['walk-home', 'east']]) { seen.push(go(r, e)); pg.run(4, 100); }
  need(JSON.stringify(Object.assign({}, pg.live, { bytes: 0 })) === m0 && Math.abs(pg.live.bytes - b0) < 2e6, 'the graphics card holds more after every round: ' + m0 + ' then ' + JSON.stringify(pg.live));
  need(Math.max(...seen) < 420, 'a room change took ' + Math.max(...seen).toFixed(0) + ' ms: the next room was not ready'); clean(pg); pg.close();
  return `${seen.length} room changes, ${Math.min(...seen).toFixed(0)} to ${Math.max(...seen).toFixed(0)} ms of black each (the fade itself), ${(b0 / 1e6).toFixed(0)} MB on the card and no more after two more rounds`;
};
T.save = () => {
  const store = () => { const o = {}, ls = pg.win.localStorage; for (let i = 0; i < ls.length; i++) o[ls.key(i)] = ls.getItem(ls.key(i)); return o; };
  let pg = open({ search: '?q=low&room=old-oak' }); pg.blind = true; pg.settle(); pg.tap('KeyD'); put(pg, 16, 6); G(pg).p.grounded = false; pg.run(3); put(pg, 16, 4); pg.tap('ArrowDown'); pg.run(10); need(G(pg).a.sitting, 'Down on the bench did not sit');
  G(pg).p.x = 30.6; G(pg).p.y = 24.5; G(pg).a.sitting = false; pg.run(4); need(G(pg).has.glide, 'he did not get the glide'); pg.run(200); pg.key('KeyQ'); pg.run(3); need(pg.page().mapOpen(), 'Q did not open the map'); pg.key('Escape'); pg.run(3); need(!pg.page().mapOpen(), 'Esc did not close the map');
  const s = store(); pg.close(); pg = open({ search: '?q=low', save: s }); pg.blind = true; pg.settle(); pg.run(3);
  need(pg.page().room === 'old-oak', 'after a reload he is in ' + pg.page().room + ', not at the bench he sat on'); need(Math.abs(G(pg).p.x + 7 / 16 - 16) < 0.5, 'after a reload he is not at the bench'); need(G(pg).has.glide, 'the glide was lost in a reload'); need(G(pg).count === 1 && (G(pg).wisps[0].got >= 0), 'the wisp was lost in a reload'); need(pg.page().seenSets['old-oak'].size > 5, 'the map forgot the room');
  pg.tap('KeyD'); pg.run(3); pg.key('Tab'); pg.run(3); const btn = pg.doc.querySelector('#mCopy'); need(btn, 'the menu has no report button'); btn.click(); pg.run(2);
  const r = pg.page().reportText(); need(/The Old Oak: [\d.]+ ms average/.test(r) && /1 of \d+ wisps/.test(r), 'the report says nothing about the room: ' + r); pg.key('Tab'); clean(pg); pg.close();
  return 'a wisp, the glide, the bench and the map come back after a reload; the report covers rooms from before it';
};
T.falls = () => {
  const pg = open({ search: '?room=old-oak&q=low&fresh=1' }); pg.settle(); pg.blind = true; put(pg, 34, 4); pg.key('ArrowRight'); let t = 0, back = 0, dark = 0;
  for (let i = 0; i < 400 && !back; i++) { pg.frame(); if (G(pg).blink > 0) { t++; dark = Math.max(dark, 1); } else if (t) back = 1; } pg.keyup('ArrowRight');
  need(back, 'he never came back from the gorge'); need(t <= 38, 'it took ' + (t / 60).toFixed(2) + ' s to come back'); const x = G(pg).p.x + 14 / 16; need(x < 39.6 && G(pg).p.y === 4, 'he came back at the lip: x ' + x.toFixed(2)); need(/fell at x/.test(pg.page().reportText()), 'the report does not say where he fell');
  put(pg, 38.5, 4); const c0 = G(pg).cam.y; pg.key('ArrowDown'); pg.run(80); const down = c0 - G(pg).cam.y; pg.keyup('ArrowDown'); need(down > 2.5, 'holding Down does not look over the edge'); clean(pg); pg.close();
  return `back in ${(t / 60).toFixed(1)} s, ${(40 - x).toFixed(1)} tiles clear of the edge; holding Down looks ${down.toFixed(1)} tiles further down`;
};
// the wisp dash: nothing before he has it, 3 to 4 tiles with it, once in the air, through a veil that stops him otherwise; the grate
T.dash = () => {
  const pg = open({ search: '?room=undertow&has=glide,swim,light&q=low&fresh=1' }), out = []; pg.settle(); pg.blind = true; const x = () => G(pg).p.x + 7 / 16, P = () => G(pg).p;
  put(pg, 90, -6); G(pg).p.x = 88; let a = x(); pg.tap('KeyX'); pg.run(20); need(Math.abs(x() - a) < 0.05, 'he dashed without the dash');
  put(pg, 96.5, -6); pg.key('ArrowRight'); pg.run(60); need(x() < 99, 'he walked through the veil'); need(/curtain/.test(pg.doc.getElementById('toast').textContent), 'nothing was said at the veil'); pg.keyup('ArrowRight'); out.push('a veil stops him, and says so');
  pg.tap('KeyA'); G(pg).has.dash = { t: 0 }; put(pg, 87, -6); G(pg).p.face = 1; a = x(); pg.tap('KeyX'); pg.run(30); const far = x() - a; need(far > 3 && far < 4.6, 'a dash went ' + far.toFixed(1) + ' tiles'); out.push('a dash is ' + far.toFixed(1) + ' tiles');
  put(pg, 97, -6); G(pg).p.face = 1; pg.tap('ShiftLeft'); pg.run(30); need(x() > 100, 'the dash did not go through the veil: x ' + x().toFixed(1)); out.push('through a veil');
  put(pg, 118, -9); G(pg).p.face = 1; pg.key('Space'); pg.run(12); pg.tap('KeyC'); pg.run(4); const one = P().dashAt; need(one > 0, 'no dash in the air'); pg.run(12); need(!P().grounded, 'he landed too soon for the test'); pg.tap('KeyC'); pg.run(3); need(P().dashAt === one, 'he dashed twice in one jump'); pg.keyup('Space'); pg.run(60); out.push('once in the air');
  // the grate: shut until the bolt, then a way through both rooms
  put(pg, 108.4, 35); pg.tap('ArrowDown'); pg.run(3); need(pg.page().room === 'undertow' && G(pg).mode === 'play', 'the grate let him through with the bolt shut'); need(/bolt/.test(pg.doc.getElementById('hint').textContent), 'nothing said at the grate');
  put(pg, 111.5, 35); pg.run(3); need(G(pg).opened.grate, 'the bolt did not move'); put(pg, 108.4, 35); pg.tap('ArrowDown'); for (let i = 0; i < 200 && pg.page().room !== 'lighthouse'; i++) pg.frame(); need(pg.page().room === 'lighthouse', 'the grate did not lead to the lighthouse'); pg.run(30); need(G(pg).opened.grate, 'the grate is shut on the other side'); need(Math.abs(x() - 115.9) < 0.6, 'he is not in the sea cave: x ' + x().toFixed(1));
  pg.tap('ArrowDown'); for (let i = 0; i < 200 && pg.page().room !== 'undertow'; i++) pg.frame(); need(pg.page().room === 'undertow', 'the grate did not lead back down'); out.push('the grate opens from one side and joins both');
  clean(pg); pg.close(); return out.join('; ');
};
// what the wisps are for: the garden's lights after a rest, the ending on the bench once all are home, and the hour that turns after it
T.ending = () => {
  const pg = open({ search: '?q=low&fresh=1' }), out = []; pg.settle(); pg.blind = true; pg.tap('KeyD'); pg.run(3); const L = pg.win.CLAWDVANIA_LEVELS, PG = pg.page(), w = () => PG.save.data.world, ending = pg.doc.getElementById('ending'), text = (q) => ending.querySelector(q).textContent;
  const rest = () => { put(pg, 289, 10); pg.tap('ArrowDown'); pg.run(230); need(G(pg).mode === 'end' && ending.classList.contains('on'), 'Down at the cottage door is not a rest: ' + G(pg).mode); };
  w().rested = true; w().wisps = { 'walk-home': [0, 1, 2] }; w().carried = [['walk-home', 1], ['walk-home', 2]]; PG.game = PG.newGame('play', 'door'); pg.run(3); need(G(pg).home === 1, 'the garden has ' + G(pg).home + ' lights before the rest, not 1');
  rest(); need(/^3 of \d+ lights are in the garden now/.test(text('.sub')), 'the card says: ' + text('.sub')); pg.tap('KeyD'); pg.run(24); need(G(pg).mode === 'play' && G(pg).home === 3, 'the garden did not get the two he carried'); out.push('a rest puts what he carries in the garden');
  const all = {}; let n = 0; for (const k in pg.win.CLAWDVANIA_WORLD.rooms) { all[k] = L[k].wisps.map((_, i) => i); n += all[k].length; }
  w().wisps = all; w().carried = [['old-oak', 0]]; w().time = 3725; PG.game = PG.newGame('play', 'door'); pg.run(3); const sit = () => { put(pg, 262, 12); pg.tap('ArrowDown'); pg.run(20); };
  { const M = pg.win.CLAWDVANIA_MAP, d0 = M.draw; let last; M.draw = (c, a, b, st) => { last = st; return d0(c, a, b, st); }; const look = (left, more) => { w().wisps = JSON.parse(JSON.stringify(all)); w().wisps['old-oak'].splice(0, left); w().wisps.lighthouse.splice(0, more || 0); pg.key('KeyQ'); pg.run(3); pg.key('Escape'); pg.run(3); return last && last.lost; };
    need(!look(20, 10), 'the map shows the last wisps too soon'); const few = look(3); need(few && few['old-oak'].length === 3 && !few['walk-home'].length, 'late in the game the map does not show the wisps still out there'); w().wisps = all; M.draw = d0; out.push('the map shows the last of them'); }
  sit(); need(G(pg).a.sitting && !G(pg).finale, 'the ending came with a wisp still on his back'); rest(); need(/last light is home/.test(text('h1')), 'nothing said that the last light is home'); pg.tap('KeyD'); pg.run(24);
  sit(); need(G(pg).finale && G(pg).mode === 'end', 'every light is home and he sits on the bench, and nothing happens'); pg.run(400); need(!ending.classList.contains('on'), 'the card covers the sky too soon'); pg.key('ArrowRight'); pg.run(20); pg.keyup('ArrowRight'); need(G(pg).finale, 'a key broke off the ending');
  pg.blind = false; pg.run(1); pg.blind = true; pg.run(330); need(ending.classList.contains('on') && /Every light is home/.test(text('h1')) && text('.sub').startsWith('All ' + n + ' wisps, in 1:02:'), 'the last card says: ' + text('h1') + ' ' + text('.sub')); out.push('with all ' + n + ' home the bench is the ending, in ' + text('.sub').match(/in ([\d:]+)/)[1]);
  const looks = []; const E0 = PG.E(), f0 = E0.frame; E0.frame = function (g, look) { looks.push(look); return f0.apply(this, arguments); };
  const hour = () => { pg.blind = false; pg.run(1); pg.blind = true; return looks[looks.length - 1]; };
  pg.tap('KeyD'); pg.run(24); need(G(pg).mode === 'play' && G(pg).stars, 'he is not in the sky afterwards'); need(hour() === 'dusk', 'after the ending the valley is at ' + hour()); sit(); need(!G(pg).finale, 'the ending came twice'); rest(); pg.tap('KeyD'); pg.run(24); need(hour() === 'blue', 'a rest did not turn the hour: ' + hour()); rest(); pg.tap('KeyD'); pg.run(24); need(hour() === 'dusk', 'a second rest did not turn it back'); out.push('after it each rest turns dusk and blue hour');
  clean(pg); pg.close(); return out.join('; ');
};
// a graphics card that can't keep up gets a coarser picture, and only as coarse as it has to be; a screen that is just slow doesn't
T.keepup = () => {
  const pg = open({ search: '?room=old-oak&fresh=1&mute=1', width: 640, height: 360 }), PG = pg.page(), out = []; pg.settle(); pg.tap('KeyD', 2); pg.run(5); pg.blind = true; const w = () => pg.doc.getElementById('view').width, w0 = w();
  for (let i = 0; i < 900; i++) pg.frame(16.7); need(PG.fit.scale === 1 && w() === w0, 'the picture was turned down at 60 frames a second');
  const heavy = () => 11 + 20 * PG.fit.scale * PG.fit.scale; for (let i = 0; i < 1200; i++) pg.frame(heavy()); need(PG.fit.scale < 0.75 && PG.fit.scale >= 0.55 && w() < w0 * 0.76 && heavy() < 20, 'still slow after 20 seconds: ' + PG.fit.scale); out.push('31 ms a frame: down to ' + Math.round(PG.fit.scale * 100) + '% and ' + heavy().toFixed(0) + ' ms'); need(/turned down/.test(PG.reportText()), 'the report does not say so');
  const low = PG.fit.scale; for (let i = 0; i < 2000; i++) pg.frame(9); need(PG.fit.scale > low, 'it never went back up'); out.push('back up when there is room');
  clean(pg); pg.close(); const q = open({ search: '?room=old-oak&fresh=1&mute=1', width: 640, height: 360 }), Q = q.page(); q.settle(); q.tap('KeyD', 2); q.run(5); q.blind = true; for (let i = 0; i < 1200; i++) q.frame(33.3);
  need(Q.fit.scale === 1 && Q.fit.off, 'a 30 Hz screen was left with a coarse picture: ' + Q.fit.scale); out.push('a 30 Hz screen keeps its full picture'); clean(q); q.close(); return out.join('; ');
};
T.recover = async () => {
  const pg = open({ search: '?q=low&fresh=1' }), wait = () => new Promise((f) => setTimeout(f, 30)); pg.settle(); pg.tap('KeyD'); pg.run(4); need(picture(pg).lit > 0.15, 'nearly black before anything happened');
  const x = pg.gl.getExtension('WEBGL_lose_context'); x.loseContext(); await wait(); need(pg.gl.isContextLost(), 'the context was not lost'); pg.checkGL = false; pg.run(3); need(pg.doc.getElementById('busy').style.display === 'flex', 'nothing said that the picture was gone');
  x.restoreContext(); await wait(); need(!pg.gl.isContextLost(), 'the context did not come back'); while (pg.gl.getError()); pg.checkGL = true; pg.settle(); pg.run(3); clean(pg); need(picture(pg).lit > 0.15, 'black after the context came back'); pg.blind = true;
  Object.defineProperty(pg.doc, 'hidden', { value: true, configurable: true }); pg.key('ArrowRight'); pg.run(5); pg.doc.dispatchEvent(new pg.win.Event('visibilitychange')); need(pg.log.ac.state === 'suspended', 'a hidden tab still plays sound'); const p = G(pg).p.x; pg.run(40); need(G(pg).p.x - p < 0.6, 'he runs on in a hidden tab');
  Object.defineProperty(pg.doc, 'hidden', { value: false, configurable: true }); pg.doc.dispatchEvent(new pg.win.Event('visibilitychange')); need(pg.log.ac.state === 'running', 'the sound did not come back'); clean(pg); pg.close();
  const q = open({ search: '', noWebGL2: true }); need(/no WebGL2/.test(q.doc.getElementById('busy').textContent), 'no word about WebGL2'); q.close();
  return 'a lost graphics context comes back with its picture; a hidden tab goes quiet and lets go of the keys; no WebGL2 says so';
};

// what a player sees: along each act's scripted run, Clawd stays well inside the picture, isn't hidden, and stands out
for (const level of ['walk-home', 'old-oak', 'mirror-lake', 'lighthouse', 'undertow']) T['sight:' + level] = () => {
  const m = require('./eye.js').measure(level, { level, W: 384, H: 216 }, 90);
  need(m.lo > 0.12 && m.hi < 0.88, 'he leaves the picture: ' + m.text); need(m.hid <= m.looks * 0.05, 'he is hidden: ' + m.text); need(m.faint <= m.looks * 0.1, 'he does not stand out: ' + m.text); return m.text;
};

if (process.argv.length === 3 && T[process.argv[2]]) { Promise.resolve().then(T[process.argv[2]]).then((m) => { console.log('PASS ' + process.argv[2].padEnd(18) + m); process.exit(0); }).catch((e) => { console.log('FAIL ' + process.argv[2].padEnd(18) + e.message + (process.env.TRACE ? '\n' + e.stack : '')); process.exit(1); }); }
else {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(T); let next = 0, failed = 0, live = 0;
  const go = () => { while (live < 4 && next < names.length) { const n = names[next++]; live++; let out = ''; const p = spawn(process.execPath, [__filename, n], { stdio: ['ignore', 'pipe', 'pipe'] }); p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
    p.on('close', (c) => { live--; if (c) failed++; process.stdout.write(out || 'FAIL ' + n + ' (no answer)\n'); if (!live && next >= names.length) { console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0); } go(); }); } };
  go();
}
