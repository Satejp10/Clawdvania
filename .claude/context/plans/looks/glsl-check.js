// Pulls every shader out of a Clawdvania build (the game script run with the browser stubbed,
// as tools/verify.js does) and parses each as GLSL ES 3.00. Parsing catches syntax errors,
// and the parser's scope pass catches undeclared names; it is not a full type check.
"use strict";
const fs = require("fs");
const { parser } = require("@shaderfrog/glsl-parser");
const file = process.argv[2];
const html = fs.readFileSync(file, "utf8");
const src = html.match(/<script>([\s\S]*?)<\/script>/)[1];
function sink() {
  const f = function () { return sink(); };
  return new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : sink(), set: () => true, apply: () => sink(), construct: () => sink() });
}
const env = {
  document: sink(), navigator: sink(), localStorage: sink(), location: { search: "" },
  window: { devicePixelRatio: 1, screen: sink() },
  addEventListener() {}, matchMedia: () => ({ matches: false }),
  requestAnimationFrame() {}, setTimeout() {}, setInterval() {},
  performance: { now: () => 0 }, innerWidth: 1536, innerHeight: 864,
};
const names = Object.keys(env);
const grab = "return {" + ["GLSL_HEAD", "SH_FULL_VS", "SH_BG", "SH_LIGHT", "SH_WORLD", "SH_GRASS_VS", "SH_GRASS_FS", "SH_QUAD_VS", "SH_CLAWD", "SH_SPR_VS", "SH_SPR_FS", "SH_DOWN", "SH_UP", "SH_FINAL", "typeof SH_PAINT === 'string' ? SH_PAINT : null"].map((n, i) => (n.includes(" ") ? "PAINT: " + n : n)).join(",") + "};";
let out;
try { out = new Function(...names, src + "\n;" + grab)(...names.map((n) => env[n])); }
catch (e) { console.error("script failed: " + e.message); process.exit(2); }
const pairs = { bg: ["SH_FULL_VS", "SH_BG"], light: ["SH_FULL_VS", "SH_LIGHT"], world: ["SH_FULL_VS", "SH_WORLD"],
  grass: ["SH_GRASS_VS", "SH_GRASS_FS"], clawd: ["SH_QUAD_VS", "SH_CLAWD"], spr: ["SH_SPR_VS", "SH_SPR_FS"],
  down: ["SH_FULL_VS", "SH_DOWN"], up: ["SH_FULL_VS", "SH_UP"], final: ["SH_FULL_VS", "SH_FINAL"], paint: ["SH_FULL_VS", "PAINT"] };
let bad = 0; const W = []; console.warn = (...a) => W.push(a.join(" ").split("\n")[0]);
for (const [name, [vs, fs_]] of Object.entries(pairs)) {
  for (const k of [vs, fs_]) {
    if (out[k] == null) continue;
    const code = out.GLSL_HEAD.replace("#version 300 es\n", "") + out[k];
    try {
      const ast = parser.parse(code, { quiet: false, failOnWarn: false, includeLocation: false });
      console.log("ok   " + name + " " + k + (W.length ? "  warnings: " + [...new Set(W)].join(" ; ") : "")); W.length = 0;
    } catch (e) { bad++; console.log("FAIL " + name + " " + k + ": " + e.message.split("\n").slice(0, 3).join(" | ")); }
  }
}
process.exit(bad ? 1 : 0);
