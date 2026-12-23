// Clawdvania 2.5D: input. Keys, mouse, the on-screen buttons and a gamepad all end up in one object that the page hands
// to the engine's step() (walk/engine.js): { left, right, jumpHeld, jumpPressed, dashPressed, downPressed, downHeld, mouseDir, start }.
//
//   const I = CLAWDVANIA_INPUT({ stage, view, wake, command, paused, atRest, steer });
//     wake()            the first key or click (starts the sound and the walk)
//     command(name)     restart, look, mute, map, menu, close, next, fullscreen; returns false when it had nothing to do
//     paused()          a menu or the map is open: moves are not passed on
//     atRest()          the title or ending card is up: a click starts the walk rather than steering
//     steer(sx)         the way to walk (-1, 0, 1) for the pointer at sx (-1..1 across the view)
//   I.state             the object for step();  I.poll() once a frame (the gamepad and the mouse);  I.used() after a step
//   I.release()         lets go of everything (the window lost the focus, the tab was hidden)
(function (root) {
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'down', KeyS: 'down', KeyX: 'dash', KeyC: 'dash', KeyK: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash' };
const COMMANDS = { KeyR: 'restart', KeyL: 'look', KeyM: 'mute', KeyQ: 'map', Tab: 'menu', Escape: 'close', KeyN: 'next', KeyF: 'fullscreen' };
// the standard gamepad: A jumps, X or a right shoulder button dashes, B or down on the pad is Down, Y or Back opens the map, Start the menu
const PAD = { 0: 'jump', 1: 'down', 2: 'dash', 5: 'dash', 7: 'dash', 13: 'down', 14: 'left', 15: 'right' }, PAD_COMMANDS = { 3: 'map', 8: 'map', 9: 'menu' };
root.CLAWDVANIA_INPUT = function (o) {
  const state = { left: false, right: false, jumpHeld: false, jumpPressed: false, dashPressed: false, downPressed: false, downHeld: false, mouseDir: 0, start: false };
  // what is held down now, by where it comes from ('ArrowLeft', 'touch:left', 'pad:14' ...): letting go of D doesn't
  // stop him while Right is still down
  const held = new Map();
  const any = (act) => { for (const a of held.values()) if (a === act) return true; return false; };
  function sync() { state.left = any('left'); state.right = any('right'); state.jumpHeld = any('jump'); state.downHeld = any('down'); }
  function press(src, act) {
    held.set(src, act); sync();
    if (o.paused()) return;
    o.wake(); state.start = true;
    if (act === 'jump') state.jumpPressed = true;
    if (act === 'down') state.downPressed = true;
    if (act === 'dash') state.dashPressed = true;
  }
  function letGo(src) { if (held.delete(src)) sync(); }
  function release() { held.clear(); sync(); mouse.down = mouse.walk = mouse.jump = mouse.dash = false; mouse.armed = true; state.mouseDir = 0; }

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;           // Ctrl+R, Ctrl+L and the rest belong to the browser
    const act = KEYS[e.code], cmd = COMMANDS[e.code];
    if (o.paused() && !cmd && !act) return;                   // Enter on a button of the open menu
    if (act || (cmd && cmd !== 'close' && cmd !== 'next')) e.preventDefault();
    if (e.repeat) return;
    if (act) press(e.code, act);
    else if (cmd) { if (o.command(cmd) !== false && cmd === 'close') e.preventDefault(); }
    else { o.wake(); state.start = true; }
  });
  addEventListener('keyup', (e) => letGo(e.code));

  // mouse: hold the left button to walk toward the pointer, stopping under it; the right button jumps, the middle one dashes
  const mouse = { sx: 0, sy: 0, down: false, armed: true, walk: false, jump: false, dash: false };
  const onUI = (t) => !!(t && t.closest && (t.closest('.bar') || t.closest('.tbtn') || t.closest('#acts') || t.closest('#map') || t.closest('a')));
  function onMouse(e) {
    if (e.pointerType !== 'mouse') return;
    const r = o.view.getBoundingClientRect(); mouse.sx = (e.clientX - r.left) / r.width * 2 - 1; mouse.sy = 1 - (e.clientY - r.top) / r.height * 2;
    const b = e.buttons;
    if (b === 0) mouse.armed = true;
    else if (!mouse.down && (onUI(e.target) || o.paused())) mouse.armed = false;
    if (b !== 0 && !mouse.down && mouse.armed && o.atRest()) { o.wake(); state.start = true; o.command('click'); mouse.armed = false; }   // that click only starts the walk
    mouse.down = b !== 0;
    const jump = mouse.armed && (b & 2) !== 0, dash = mouse.armed && (b & 4) !== 0;
    mouse.walk = mouse.armed && (b & 1) !== 0;
    if (jump && !mouse.jump) press('mouse', 'jump');
    if (!jump && mouse.jump) letGo('mouse');
    mouse.jump = jump;
    if (dash && !mouse.dash) press('mouse:dash', 'dash');
    if (!dash && mouse.dash) letGo('mouse:dash');
    mouse.dash = dash;
  }
  for (const t of ['pointerdown', 'pointermove', 'pointerup']) addEventListener(t, onMouse, true);
  addEventListener('pointercancel', (e) => { if (e.pointerType === 'mouse') release(); }, true);
  addEventListener('blur', release);
  o.stage.addEventListener('contextmenu', (e) => e.preventDefault());

  // the on-screen buttons, and a tap anywhere on the title or ending card
  function touchButton(el, act) {
    const down = (e) => { e.preventDefault(); el.classList.add('held'); press('touch:' + act, act); };
    const up = (e) => { e.preventDefault(); el.classList.remove('held'); letGo('touch:' + act); };
    el.addEventListener('pointerdown', down); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(t, up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  o.stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && o.atRest() && !onUI(e.target)) { o.wake(); state.start = true; o.command('click'); } });

  // a gamepad, read once a frame: the stick or the pad walks
  const padWas = {};
  function pollPad() {
    const pads = root.navigator && root.navigator.getGamepads ? root.navigator.getGamepads() : []; let gp = null;
    for (const p of pads || []) if (p && p.connected !== false && p.buttons) { gp = p; break; }
    if (!gp) { for (const k in padWas) if (padWas[k]) { padWas[k] = false; letGo('pad:' + k); } return; }
    const set = (k, on, act, cmd) => { if (on === !!padWas[k]) return; padWas[k] = on; if (act) { if (on) press('pad:' + k, act); else letGo('pad:' + k); } else if (on && cmd) o.command(cmd); };
    for (const k in PAD) set(k, !!(gp.buttons[k] && gp.buttons[k].pressed), PAD[k]);
    for (const k in PAD_COMMANDS) set(k, !!(gp.buttons[k] && gp.buttons[k].pressed), null, PAD_COMMANDS[k]);
    const x = (gp.axes && gp.axes[0]) || 0; set('stickL', x < -0.35, 'left'); set('stickR', x > 0.35, 'right');
  }
  function poll() { pollPad(); state.mouseDir = mouse.walk && !o.paused() ? o.steer(mouse.sx, mouse.sy) : 0; }
  // a press counts for one step. A tap shorter than a frame still counts as held for that step, so it makes a hop, not a
  // full jump: step() cuts a jump short when it sees the button let go
  const forStep = () => (state.jumpPressed && !state.jumpHeld ? Object.assign({}, state, { jumpHeld: true }) : state);
  function used() { state.jumpPressed = state.dashPressed = state.downPressed = state.start = false; }
  return { state, poll, forStep, used, release, touchButton, get walking() { return mouse.walk; } };
};
})(typeof window !== 'undefined' ? window : globalThis);
