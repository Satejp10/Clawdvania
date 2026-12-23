#!/usr/bin/env node
"use strict";
/*
 * Clawdvania mouse checker. Pure Node, no browser.
 *
 *   node tools/mouse-check.js [v05.html]   (the 2D game; index.html is 2.5D since v0.6)
 *
 * Runs the game script with the browser stubbed out (as verify.js does), keeps the input
 * listeners it registers, and feeds them synthetic mouse pointer events while driving the
 * real steerMouse(), updatePlayer() and updateCamera(). Capture-phase listeners run first,
 * as they do in a browser for an event aimed at the page. It checks that the starting click
 * doesn't move Clawd, that he walks to the pointer and settles without rocking, that the
 * right button hops, jumps and double-jumps (also while the left is held), that touch
 * pointers are ignored, and that losing focus lets go.
 */
const fs = require("fs");
const html = fs.readFileSync(process.argv[2] || require("path").join(__dirname, "..", "v05.html"), "utf8");
const src = html.match(/<script>([\s\S]*?)<\/script>/)[1];
function sink() { const f = function () { return p; }; const p = new Proxy(f, { get(t, k) { return k === Symbol.toPrimitive ? () => 0 : p; }, set() { return true; }, apply() { return p; }, construct() { return p; } }); return p; }
const L = {};
const env = { document: sink(), navigator: sink(), localStorage: sink(), location: sink(),
  window: { devicePixelRatio: 1, screen: sink() },
  addEventListener(t, f, cap) { (L[t] = L[t] || []).push({ f, cap: !!cap }); }, matchMedia: () => ({ matches: false }),
  requestAnimationFrame() {}, setTimeout() {}, setInterval() {}, performance: { now: () => 0 },
  innerWidth: 1536, innerHeight: 864 };
const core = () => ({ player, input, game, cam, mouse, S, offX, tick() { steerMouse(); updatePlayer(STEP); collectWisps(); updateCamera(); }, STEP });
const g = new Function(...Object.keys(env), src + "\n;return (" + core.toString() + ")();")(...Object.values(env));
const fire = (type, buttons, clientX, pointerType = "mouse") =>
  [...(L[type] || []).filter((l) => l.cap), ...(L[type] || []).filter((l) => !l.cap)].forEach(({ f }) => f({ type, buttons, clientX, pointerType, target: {}, preventDefault() {} }));
const P = g.player;
const screenOf = (wx) => (wx - g.cam.x) * 3;   // S = 3, offX = 0 at 1536x864
let ok = true; const check = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) ok = false; };
const run = (n) => { for (let i = 0; i < n; i++) g.tick(); };
run(60);
const x0 = P.x;
// 1. the click that starts the walk doesn't move Clawd
fire("pointerdown", 1, screenOf(P.x + 200));
check(g.game.state === "play", "a click starts the game");
run(60); check(Math.abs(P.x - x0) < 0.01, "the starting click doesn't walk (moved " + (P.x - x0).toFixed(2) + ")");
fire("pointerup", 0, screenOf(P.x + 200));
// 2. hold left with the pointer 120 px to the right: walks there and settles, no rocking
let target = P.x + P.w / 2 + 120;
fire("pointerdown", 1, screenOf(target));
const cx = () => P.x + P.w / 2;
let flips = 0, last = 0;
for (let i = 0; i < 240; i++) { fire("pointermove", 1, screenOf(target)); g.tick(); const d = g.input.mouseDir; if (d && last && d !== last) flips++; if (d) last = d; }
check(Math.abs(cx() - target) < 8 && P.vx === 0, "walks to the pointer and stops (off by " + (cx() - target).toFixed(1) + " px, vx " + P.vx + ")");
check(flips === 0, "no back-and-forth (" + flips + " direction flips)");
// 3. move the pointer left: walks left
target = cx() - 90;
for (let i = 0; i < 240; i++) { fire("pointermove", 1, screenOf(target)); g.tick(); }
check(Math.abs(cx() - target) < 8, "follows the pointer left (off by " + (cx() - target).toFixed(1) + " px)");
fire("pointerup", 0, screenOf(target)); run(30);
// 4. right button: a tap is a hop, a hold is a full jump
const jumpPeak = (holdTicks) => {
  const y0 = P.y; let minY = P.y;
  fire("pointerdown", 2, screenOf(cx()));
  for (let i = 0; i < 90; i++) { if (i === holdTicks) fire("pointerup", 0, screenOf(cx())); g.tick(); minY = Math.min(minY, P.y); }
  fire("pointerup", 0, screenOf(cx())); run(60); return y0 - minY;
};
const hop = jumpPeak(2), full = jumpPeak(80);
check(hop > 3 && full > hop * 1.5, "right tap hops " + hop.toFixed(1) + " px, right hold jumps " + full.toFixed(1) + " px");
// 5. double jump: second right press in the air
fire("pointerdown", 2, screenOf(cx())); run(20); fire("pointerup", 0, screenOf(cx())); run(4);
const vyBefore = P.vy; fire("pointerdown", 2, screenOf(cx())); g.tick();
check(!P.grounded && P.vy < 0 && vyBefore > P.vy, "a second right press in the air double-jumps (vy " + vyBefore.toFixed(0) + " -> " + P.vy.toFixed(0) + ")");
fire("pointerup", 0, screenOf(cx())); run(90);
// 6. chord: left held, then right pressed (arrives as pointermove) jumps while walking
target = cx() + 150;
fire("pointerdown", 1, screenOf(target)); run(5);
const g0 = P.grounded; fire("pointermove", 3, screenOf(target)); g.tick();
check(g0 && P.vy < 0 && P.vx > 0, "right pressed while left is held jumps while walking");
fire("pointermove", 1, screenOf(target)); fire("pointerup", 0, screenOf(target)); run(90);
// 7. touch pointers are ignored by the mouse code
const xb = P.x; fire("pointerdown", 1, screenOf(cx() + 200), "touch"); run(60); fire("pointerup", 0, 0, "touch");
check(Math.abs(P.x - xb) < 0.01, "touch presses don't steer");
// 8. blur lets go
fire("pointerdown", 1, screenOf(cx() + 300)); run(5); (L.blur || []).forEach(({ f }) => f({})); run(60);
check(P.vx === 0 && g.input.mouseDir === 0, "losing focus stops the walk");
console.log(ok ? "RESULT: PASS" : "RESULT: FAIL"); process.exitCode = ok ? 0 : 1;
