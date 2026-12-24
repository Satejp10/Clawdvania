// The whole game, played: from the meadow to the ending with every wisp, through all the rooms, by key presses on the real
// page (look-test/real-page.js). The plan (which keys, when) is searched for by the machine from the same engine, a room visit
// at a time; playing it then proves that the game can be finished from a fresh save, and shows it.
//
//   node look-test/playthrough.js plan [n ...]                          plans the visits (or some of them), four at a time
//   DEPS=/tmp/clawd-deps xvfb-run -a node look-test/playthrough.js play plays them on the page, one after the other, from a fresh save
//
//   ... playthrough.js film <n> <out.mp4> [w] [h] [from] [to]          films one visit (after `play`), or seconds of it
//
// The plan is .claude/context/review/valley/plan.json: for each visit its frames, run-length coded. Plan again after a change
// to a level's rock, wisps or keys, or to the moves.
'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), S = require('./walk-search.js');
const DIR = path.join(__dirname, '..', '.claude/context/review/valley'), PLAN = path.join(DIR, 'plan.json');
const LV = (() => { const root = {}; new Function('window', S.engineSource())(root); return root.CLAWDVANIA_LEVELS; })();
const own = (k) => (LV[k].route || LV[k].wisps.slice(0, LV[k].own || 99).map((_, i) => ['wisp', i])).filter(([g]) => g !== 'door'), wi = (...a) => a.map((i) => ['wisp', i]), near = (...a) => a.map((x) => ['near', x]);   // (near: a way point on a long walk)
// room, where he comes in, what he does there, how he leaves (an exit's id, or 'rest' at the cottage, or 'sit' for the ending)
const VISITS = [
  ['walk-home', 'start', own('walk-home'), 'rest'],
  ['walk-home', 'door', [], 'east'], ['old-oak', 'west', own('old-oak'), 'west'], ['walk-home', 'east', [], 'rest'],
  ['walk-home', 'door', [], 'gate'], ['mirror-lake', 'west', [...wi(0, 1, 2, 3), ['ability', 'swim'], ...wi(4, 5, 6, 7, 8, 9, 10, 11, 12), ['gate', 'ladder'], ...wi(13)], 'west'], ['walk-home', 'gate', [], 'rest'],
  ['walk-home', 'door', [], 'east'], ['old-oak', 'west', [], 'east'],
  ['lighthouse', 'west', [...wi(0, 1, 2, 3, 4, 5, 7, 8, 9, 10), ['ability', 'light'], ...wi(16, 17, 14, 15, 12, 13, 11, 6)], 'west'],
  ['old-oak', 'east', wi(17, 16, 14, 15), 'west'], ['walk-home', 'east', [], 'rest'],
  ['walk-home', 'door', [], 'gate'], ['mirror-lake', 'west', wi(14, 16, 15, 19, 20, 21), 'east'], ['undertow', 'west', own('undertow'), 'top'],
  ['lighthouse', 'grotto', wi(18), 'west'], ['old-oak', 'east', wi(19, 18), 'west'], ['walk-home', 'east', [...wi(22), ...near(245, 215, 185, 160), ...wi(18, 17, 16), ...near(150, 120, 90, 65), ...wi(19, 20, 21), ...near(65, 90, 120, 150, 185, 215, 245, 270)], 'rest'],
  ['walk-home', 'door', [], 'gate'], ['mirror-lake', 'west', wi(18, 17), 'west'], ['walk-home', 'gate', [], 'rest'], ['walk-home', 'door', [], 'sit'],
];
// what he has, what is open and which wisps are gone when visit n begins
function before(n) {
  const has = {}, opened = {}, got = {}; let rested = false;
  for (const [room, , goals, end] of VISITS.slice(0, n)) { for (const [k, v] of goals) if (k === 'ability') has[v] = { t: 0 }; else if (k === 'wisp') (got[room] = got[room] || []).push(v); else if (k === 'gate') (opened[room] = opened[room] || {})[v] = { t: 0 };
    if (end === 'rest') rested = true; }
  if ((opened.undertow || {}).grate) (opened.lighthouse = opened.lighthouse || {}).grate = { t: 0 };
  return { has, opened, got, rested };
}
const pack = (frames) => { const out = []; let last = null; for (const f of frames) { const s = Object.keys(f).filter((k) => f[k]).sort().join('+'); if (last && last[0] === s) last[1]++; else out.push(last = [s, 1]); } return out; };
const unpack = (rle) => rle.flatMap(([s, n]) => Array.from({ length: n }, () => Object.fromEntries((s ? s.split('+') : []).map((k) => [k, true]))));

function plan(n) {
  const [room, entry, goals, end] = VISITS[n], st = before(n), E = S.loadRoom(room, undefined, { night: st.rested }), at = entry === 'start' ? undefined : (([x, y, face]) => ({ x, y, face }))(E.ENTRIES[entry]), g = E.newGame('play', at), frames = [], t0 = Date.now(), log = [];
  g.has = Object.assign({}, st.has); g.opened = Object.assign({}, st.opened[room]); for (const i of st.got[room] || []) g.wisps[i].gone = true;
  const push = (inp) => { frames.push(inp); E.step(g, Object.assign({}, S.NOIN, inp)); }, rest = (k) => { for (let i = 0; i < k; i++) push({}); };
  if (n === 0) { g.mode = 'title'; push({ start: true }); rest(40); } else rest(12);
  const X = (E.LV.exits || []).find((e) => (end === 'rest' ? e.rest : e.id === end)), macros = S.makeMacros(), few = S.makeMacros(true);
  const cx = () => g.p.x + E.TU.w / 2, inBox = (P) => { const x = P.x + E.TU.w / 2; return X && x > X.x0 + 0.4 && x < X.x1 - 0.4 && (X.y0 === undefined || (P.y + E.TU.h / 2 >= X.y0 && P.y + E.TU.h / 2 < X.y1)) && Math.abs(P.vx) < 6; };
  const steps = goals.map(([k, v]) => [k, v]); steps.push(end === 'sit' ? ['bench'] : [X.door ? 'stand' : 'exit', X.id]);
  for (const [kind, i] of steps) {
    if ((kind === 'wisp' && g.wisps[i].got >= 0) || (kind === 'ability' && g.has[i]) || (kind === 'gate' && g.opened[i])) continue;
    const goal = kind === 'wisp' ? (r) => r.hit.has(i) && !r.exit : kind === 'ability' ? (r) => r.got.has(i) : kind === 'gate' ? (r) => r.opened.has(i) : kind === 'near' ? (r) => Math.abs(r.P.x + E.TU.w / 2 - i) < 4 : kind === 'bench' ? (r) => r.bench && Math.abs(r.P.vx) < 0.5 : kind === 'exit' ? (r) => r.exit === i : (r) => !r.exit && !r.door && inBox(r.P);
    const gx = kind === 'near' ? i : kind === 'wisp' ? E.WISPS[i][0] : kind === 'ability' ? E.PICKUPS.find((p) => p.ability === i).x : kind === 'gate' ? E.GATES.find((q) => q.id === i).lever[0] : kind === 'bench' ? (E.BENCH.x0 + E.BENCH.x1) / 2 : Math.max(0.4, Math.min(E.LV.width - 0.4, (X.x0 + X.x1) / 2));
    if (kind === 'stand' && inBox(g.p)) continue;
    const world = { has: Object.assign({}, g.has), opened: Object.assign({}, g.opened) }, o = { gx, world };
    const r = S.planTo(E, g.p, goal, kind === 'bench' ? Object.assign({ macros: macros.filter((m) => !m.wind && !/^(glide|dash)/.test(m.name)), maxPops: 4000 }, o) : Object.assign({ macros: few, key: S.coarseKey, maxPops: 2500 }, o)) || S.planTo(E, g.p, goal, Object.assign({ macros, maxPops: 9000 }, o));
    if (!r) return { n, error: `no way to ${kind} ${i === undefined ? '' : i} from x ${cx().toFixed(1)} y ${g.p.y.toFixed(1)} (${((Date.now() - t0) / 1000).toFixed(0)} s)` };
    const a = frames.length; for (const seg of r.path) for (const inp of seg) { if (g.mode === 'play') push(inp); }
    if (process.env.VERBOSE) console.log(kind, i, cx().toFixed(1), g.p.y.toFixed(1), ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    log.push(`${kind} ${i === undefined ? '' : i} ${((frames.length - a) / 60).toFixed(1)}s`);
    if (kind === 'wisp' && !(g.wisps[i].got >= 0)) return { n, error: `wisp ${i} was not picked up (x ${cx().toFixed(1)} y ${g.p.y.toFixed(1)})` };
  }
  if (end === 'sit') { rest(20); push({ downPressed: true }); rest(3); if (!g.a.sitting) return { n, error: 'he does not sit' }; }
  else if (X.door && g.mode === 'play') { rest(10); push({ downPressed: true }); rest(2); }
  if (end !== 'sit' && g.mode === 'play') return { n, error: 'he did not leave: x ' + cx().toFixed(1) + ' y ' + g.p.y.toFixed(1) };
  return { n, room, frames: pack(frames), secs: +(frames.length / 60).toFixed(1), log: log.join(', '), took: Math.round((Date.now() - t0) / 1000) };
}

// ---- playing it on the page ----
function openGame(save, o) { const { openPage } = require('./real-page.js'), pg = openPage(Object.assign({ width: 256, height: 144, search: '?q=low' }, o, { save })); pg.settle(); return pg; }
// one visit's frames as key presses; onFrame(k) after each. A press while the key is still held uses the other jump key, as two thumbs would.
function press(pg, frames, onFrame) {
  const down = new Set(), set = (c, on) => { if (on && !down.has(c)) { pg.key(c); down.add(c); } else if (!on && down.has(c)) { pg.keyup(c); down.delete(c); } };
  const G = () => pg.page().game, E = pg.page().E(), step = E.step; let steps = 0; E.step = function () { steps++; return step.apply(this, arguments); };
  try {
    pg.frame(25);                                                     // half a step ahead, so that every frame is one step from here on
    for (let k = 0; k < frames.length; k++) { const f = frames[k];
      set('ArrowLeft', !!f.left); set('ArrowRight', !!f.right); if (!f.jumpHeld && !f.jumpPressed) { set('Space', false); set('ArrowUp', false); }
      if (f.jumpPressed) { const c = down.has('Space') ? 'ArrowUp' : 'Space'; if (down.has(c)) set(c, false); set(c, true); }
      set('KeyX', false); if (f.dashPressed) set('KeyX', true); set('ArrowDown', false); if (f.downPressed) set('ArrowDown', true); if (f.start && G().mode === 'title') { pg.tap('Enter', 1); if (onFrame) onFrame(k); continue; }
      steps = 0; pg.frame(); if (onFrame) onFrame(k); if (steps !== 1 && G().mode === 'play') throw new Error('a frame of ' + steps + ' steps at ' + k);
    }
  } finally { for (const c of [...down]) set(c, false); E.step = step; }
}
const storage = (pg) => { const o = {}, ls = pg.win.localStorage; for (let i = 0; i < ls.length; i++) o[ls.key(i)] = ls.getItem(ls.key(i)); return o; };
function play() {
  const P = JSON.parse(fs.readFileSync(PLAN, 'utf8')), pg = openGame(null); pg.blind = true; const G = () => pg.page().game, saves = []; let t = 0;
  for (let n = 0; n < VISITS.length; n++) { const [room, entry, goals, end] = VISITS[n], V = P[n]; if (!V || V.error) throw new Error('visit ' + n + ' has no plan');
    if (pg.page().room !== room) throw new Error(`visit ${n}: he is in ${pg.page().room}, not ${room}`);
    saves.push(storage(pg)); press(pg, unpack(V.frames)); t += V.secs; const seen = new Set();
    if (end === 'sit') { if (!G().finale) throw new Error('the ending did not come: ' + pg.page().worldCount() + ' wisps'); pg.run(800); }
    else if (end === 'rest') { if (G().mode !== 'end') throw new Error(`visit ${n}: he did not go in to rest (x ${G().p.x.toFixed(1)} y ${G().p.y.toFixed(1)}, ${G().mode})`); pg.run(240); }
    else { const to = VISITS[n + 1][0]; for (let i = 0; i < 240 && (pg.page().room !== to || pg.page().busy()); i++) pg.frame(); if (pg.page().room !== to) throw new Error(`visit ${n}: he did not get from ${room} to ${to} (x ${G().p.x.toFixed(1)} y ${G().p.y.toFixed(1)})`); pg.run(4); }
    const card = pg.doc.getElementById('ending'); let said = ''; if (end === 'rest' || end === 'sit') { if (!card.classList.contains('on')) throw new Error('no card after visit ' + n); said = card.querySelector('h1').textContent + ' ' + card.querySelector('.sub').textContent; pg.tap('Enter', 1); pg.run(24); }
    console.log(String(n).padStart(2), room.padEnd(12), entry.padEnd(7), 'to', end.padEnd(5), (V.secs + 's').padStart(6), ' wisps', pg.page().worldCount(), said ? ' "' + said + '"' : '');
  }
  if (pg.errors.length || pg.glErrors.length) throw new Error('errors on the page: ' + (pg.errors[0] || JSON.stringify(pg.glErrors[0])));
  fs.writeFileSync('/tmp/valley-saves.json', JSON.stringify(saves));
  console.log(`PASS the whole game by key presses: ${pg.page().worldCount()} wisps, ${VISITS.length} room visits, ${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')} of play, no error on the page`);
}
// films one visit as the page draws it (with its cards): out.mp4 at 30 frames a second. Needs the saves that `play` leaves in /tmp.
function film(n, out, W, H, from, to) {
  const { openPage } = require('./real-page.js'), save = JSON.parse(fs.readFileSync('/tmp/valley-saves.json', 'utf8'))[n], [room, entry, , end] = VISITS[n], key = Object.keys(save).find((k) => JSON.parse(save[k]).world);
  if (n) { const d = JSON.parse(save[key]); d.world.at = { room, entry }; if (process.env.HOUR) { d.world.done = { time: 1 }; d.world.hour = process.env.HOUR; } save[key] = JSON.stringify(d); }
  const pg = openPage({ width: W, height: H, search: '', save: n ? save : undefined }), pipe = out + '.pipe'; pg.settle();
  fs.rmSync(pipe, { force: true }); require('child_process').spawnSync('mkfifo', [pipe]);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', W + 'x' + H, '-r', '30', '-i', pipe, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'fast', out], { stdio: ['ignore', 'inherit', 'inherit'] }), fd = fs.openSync(pipe, 'w');
  const { Canvas } = require('./real-page.js'), sheet = Canvas.createCanvas(W, H), x = sheet.getContext('2d');   // one canvas for all of it: a new one a frame fills the memory
  let k = 0; const shoot = () => { const p = pg.pixels(); x.putImageData(new Canvas.ImageData(p.data, p.w, p.h), 0, 0); pg.overlay(x, W, H); const d = x.getImageData(0, 0, W, H).data; fs.writeSync(fd, Buffer.from(d.buffer, d.byteOffset, d.length)); };
  const f0 = pg.frame; let on = false; pg.frame = (ms) => { pg.blind = !on || k % 2 === 1; f0(ms); if (on && k % 2 === 0) shoot(); k++; };
  if (n) { pg.tap('Enter', 1); pg.run(90); } on = !from;
  press(pg, unpack(JSON.parse(fs.readFileSync(PLAN, 'utf8'))[n].frames).slice(0, to ? to * 60 : undefined), (i) => { if (i === Math.round(from * 60)) on = true; }); if (!to) pg.run(end === 'sit' ? 900 : end === 'rest' ? 300 : 8);
  if (end === 'sit' && !to) { pg.tap('Enter', 1); pg.run(240); }
  fs.closeSync(fd); ff.on('close', (c) => { fs.rmSync(pipe, { force: true }); process.exit(c ? 1 : 0); });
}
module.exports = { VISITS, PLAN, unpack, press, openGame, storage };
if (require.main === module) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'one') { fs.writeFileSync(args[1], JSON.stringify(plan(+args[0]))); process.exit(0); }
  else if (cmd === 'plan') { fs.mkdirSync(DIR, { recursive: true }); const P = fs.existsSync(PLAN) ? JSON.parse(fs.readFileSync(PLAN, 'utf8')) : [], todo = args.length ? args.map(Number) : VISITS.map((_, i) => i); let live = 0, bad = 0;
    todo.sort((a, b) => VISITS[b][2].length - VISITS[a][2].length);
    const go = () => { while (live < 4 && todo.length) { const n = todo.shift(), f = path.join(require('os').tmpdir(), 'visit-' + n + '.json'); live++;
      spawn(process.execPath, [__filename, 'one', n, f], { stdio: 'inherit' }).on('close', () => { live--; let r = { n, error: 'crashed' }; try { r = JSON.parse(fs.readFileSync(f, 'utf8')); fs.unlinkSync(f); } catch (e) { /* said below */ }
        if (r.error) bad++; P[n] = r; console.log(n, VISITS[n][0], r.error ? 'FAIL ' + r.error : `${r.secs}s of play, planned in ${r.took}s: ${r.log}`); fs.writeFileSync(PLAN, JSON.stringify(P)); if (!live && !todo.length) process.exit(bad ? 1 : 0); go(); }); } }; go(); }
  else if (cmd === 'film') { film(+args[0], args[1], +(args[2] || 1280), +(args[3] || 720), +(args[4] || 0), +(args[5] || 0)); }
  else { try { play(); process.exit(0); } catch (e) { console.log('FAIL ' + e.message); process.exit(1); } }
}
