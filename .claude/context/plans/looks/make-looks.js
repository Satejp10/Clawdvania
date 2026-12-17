// Builds looks.html (the three-looks prototype) from index.html. Every edit must match
// exactly the expected number of times, so a change to index.html can't slip through.
"use strict";
const fs = require("fs");
const [src, dst] = process.argv.slice(2);
let h = fs.readFileSync(src, "utf8");
const edit = (from, to, n = 1) => {
  if (from instanceof RegExp) {
    const m = h.match(new RegExp(from.source, "g")) || [];
    if (m.length !== n) throw new Error("expected " + n + " of " + from + " (found " + m.length + ")");
    h = h.replace(from, to); return;
  }
  const parts = h.split(from);
  if (parts.length - 1 !== n) throw new Error("expected " + n + " of: " + from.slice(0, 70) + " (found " + (parts.length - 1) + ")");
  h = parts.join(to);
};

// ---- page text --------------------------------------------------------------
edit("<title>Clawdvania</title>", "<title>Clawdvania — three looks (prototype)</title>");

// ---- the shared shader block: the mood colours become uniforms --------------
edit("const vec3 SKY_AMB = vec3(.50, .48, .66);   // light from the dusk sky, on a surface open to it\n", `// The look (LOOKS, below): painted dusk sets these to v0.4's constants.
uniform vec3 SKY_AMB;   // light from the sky, on a surface open to it
uniform float uNightK;  // how far the dusk sinks toward NIGHT by the cottage
uniform float uSunK;    // how much of the sunset glow is left
uniform float uStarK;   // how bright the stars are
`);
edit(/const vec3 RIM = .*\n/, "uniform vec3 RIM;       // the glow behind the hills, catching edges\n");
edit(/const vec3 NIGHT = .*\n/, "uniform vec3 NIGHT;     // what the dusk sinks toward\n");
edit("float sunAt(vec2 s) { vec2 d = (s - vec2(260., 206.)) / vec2(250., 115.); return exp(-dot(d, d) * 2.); }",
     "float sunAt(vec2 s) { vec2 d = (s - vec2(260., 206.)) / vec2(250., 115.); return uSunK * exp(-dot(d, d) * 2.); }");
edit(".34 * uDusk", "uNightK * uDusk", 4);
edit("vec3 base = mix(alb * lit, NIGHT, .22 * uDusk);", "vec3 base = mix(alb * lit, NIGHT, uNightK * .647 * uDusk);");
edit("* tw * (.12 + .88 * uDusk) * smoothstep(165., 40., s.y);", "* tw * (.12 + .88 * uDusk) * uStarK * smoothstep(165., 40., s.y);");
edit("col += ${LIN(\"#ffb066\")} * .38 * exp(", "col += ${LIN(\"#ffb066\")} * .38 * (.3 + .7 * uSunK) * exp(");

// ---- the grade: the look's colour treatment ---------------------------------
edit(`uniform float uBloomK, uExpo, uGrain;
uniform vec2 uRes;`,
`uniform float uBloomK, uExpo, uGrain;
uniform vec2 uRes;
uniform vec3 uShTint, uVig, uGain, uSplitLo, uSplitHi;   // the look's grade (LOOKS)
uniform float uShK, uSat, uSplitK;`);
edit(`  c = mix(c, c * vec3(.86, .88, 1.14), (1. - smoothstep(0., .22, l)) * .35);   // shadows toward indigo
  vec2 q = (vUv - .5) * vec2(1.15, 1.45);
  c *= mix(vec3(.5, .52, .7), vec3(1.), clamp(1.25 - dot(q, q) * 1.1, 0., 1.)); // vignette`,
`  c = mix(c, c * uShTint, (1. - smoothstep(0., .22, l)) * uShK);   // shadows toward the look's tint
  c = mix(c, c * mix(uSplitLo, uSplitHi, smoothstep(.04, .5, l)), uSplitK);   // split toning (thick oil)
  c *= uGain;
  c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, uSat);
  vec2 q = (vUv - .5) * vec2(1.15, 1.45);
  c *= mix(uVig, vec3(1.), clamp(1.25 - dot(q, q) * 1.1, 0., 1.)); // vignette`);

// ---- the paint pass ---------------------------------------------------------
edit("const SH_FINAL = SH_COMMON + `", `// ---- the paint pass: the world (not Clawd or the wisps) as paint ----------------
// Kuwahara: of the four quadrants around a pixel, take the mean of the calmest one. Flat
// areas become daubs and edges stay sharp. Thick oil adds strokes along the picture's
// edges, bristle streaks inside them, and raised paint lit from the upper left.
const SH_PAINT = SH_COMMON + \`
uniform sampler2D uSrc;
uniform vec2 uTexel;     // 1 / buffer size
uniform float uRad;      // daub radius, buffer px
uniform float uKuw;      // 0 = untouched, 1 = Kuwahara
uniform float uOil;      // 0..1 thick oil's strokes and impasto
uniform float uSR;       // buffer px per design px
in vec2 vUv;
out vec4 o;
float lum(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
vec3 tx(vec2 d) { return texture(uSrc, vUv + d * uTexel).rgb; }
void quad(vec2 sgn, float r, out vec3 m, out float v) {
  vec3 s = vec3(0.); float s1 = 0., s2 = 0.;
  for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) {
    vec3 c = tx(sgn * vec2(float(i), float(j)) * r * .5);
    float l = lum(c);
    s += c; s1 += l; s2 += l * l;
  }
  m = s / 9.; s1 /= 9.;
  v = s2 / 9. - s1 * s1;
}
vec3 kuwahara(float r) {
  vec3 m0, m1, m2, m3; float v0, v1, v2, v3;
  quad(vec2(-1., -1.), r, m0, v0); quad(vec2(1., -1.), r, m1, v1);
  quad(vec2(-1., 1.), r, m2, v2); quad(vec2(1., 1.), r, m3, v3);
  // a soft minimum, so the choice doesn't flicker between two quadrants
  float k = 1. / max(1e-5, min(min(v0, v1), min(v2, v3)) * 4. + 1e-4);
  vec4 w = exp(-vec4(v0, v1, v2, v3) * k);
  return (m0 * w.x + m1 * w.y + m2 * w.z + m3 * w.w) / (w.x + w.y + w.z + w.w);
}
void main() {
  vec3 c = tx(vec2(0.));
  vec3 p = c;
  if (uKuw > 0.) p = mix(c, kuwahara(uRad), uKuw);
  if (uOil > 0.) {
    vec2 wp = uCam + vec2(vUv.x, 1. - vUv.y) * VIEW;          // world px: strokes stay put on the world
    float e = uRad;
    vec2 g = vec2(lum(tx(vec2(e, 0.))) - lum(tx(vec2(-e, 0.))), lum(tx(vec2(0., e))) - lum(tx(vec2(0., -e))));
    float a = hash12(floor(wp / 7.)) * 6.2832;               // flat areas get a stroke direction of their own
    vec2 fall = vec2(cos(a), sin(a));
    float gs = length(g);
    vec2 t = normalize(mix(fall, vec2(-g.y, g.x) / max(gs, 1e-5), smoothstep(.004, .03, gs)) + vec2(1e-4, 0.));
    vec3 sm = vec3(0.);
    for (int i = -3; i <= 3; i++) sm += tx(t * float(i) * uRad * .7);
    sm /= 7.;
    vec3 stroke = mix(p, sm, .55);
    // bristles: fine streaks along the stroke, in world space
    vec2 n = vec2(-t.y, t.x);
    vec2 sp = vec2(dot(wp, t) * .18, dot(wp, n) * 1.6);
    float br = vnoise(sp) * .6 + vnoise(sp * 2.3 + 5.1) * .4;
    stroke *= 1. + (br - .5) * .16;
    // impasto: light from the upper left on a height made of the paint's brightness
    float d = max(1., uSR * .6);
    float hA = lum(tx(vec2(-d, d))), hB = lum(tx(vec2(d, -d)));
    float hl = clamp((hB - hA) * 3. + (br - .5) * .25, -.5, .5);   // a face toward the light is lit
    stroke *= 1. + hl * .45;
    p = mix(p, stroke, uOil);
  }
  o = vec4(p, 1.);
}
\`;

const SH_FINAL = SH_COMMON + \``);
edit('G.progs.final = glProgram("final", SH_FULL_VS, SH_FINAL);',
     'G.progs.final = glProgram("final", SH_FULL_VS, SH_FINAL);\n  G.progs.paint = glProgram("paint", SH_FULL_VS, SH_PAINT);');
edit("function glTargets() {\n  freeRT(G.scene); G.scene = makeRT(VW, VH);",
     "function glTargets() {\n  freeRT(G.scene); G.scene = makeRT(VW, VH);\n  freeRT(G.paint); G.paint = makeRT(VW, VH);");

// ---- the look table and its uniforms ----------------------------------------
edit("const MAXL = 24;", `// ---------------------------------------------------------------------------
// The three looks the owner kept from the look test (2026-12-17): painted dusk on the
// surface, blue hour as the walk nears the cottage, thick oil down in the ravine. The game
// blends between them (lookAt below); L cycles them by hand and ?look=dusk|blue|oil forces
// one. Painted dusk's colours and grade are v0.4's own; only its paint pass is new.
// ---------------------------------------------------------------------------
const LOOK_KEYS = ["dusk", "blue", "oil"];
const LOOK_NAMES = { dusk: "Painted dusk", blue: "Blue hour", oil: "Thick oil" };
const LOOKS = {
  dusk: {
    skyAmb: [0.50, 0.48, 0.66], rim: toLinear("#ffb27a"), night: toLinear("#100d2a"),
    nightK: 0.34, sunK: 1, starK: 1, lightK: 1, duskMin: 0,
    shTint: [0.86, 0.88, 1.14], shK: 0.35, vig: [0.5, 0.52, 0.7], gain: [1, 1, 1], sat: 1,
    splitLo: [1, 1, 1], splitHi: [1, 1, 1], splitK: 0, expo: 1,
    kuw: 1, rad: 1.3, oil: 0,
  },
  blue: {   // the sun has gone: cool sky light, more stars, Clawd and the wisps light the way
    skyAmb: [0.26, 0.33, 0.62], rim: toLinear("#7f93d6"), night: toLinear("#0a0f30"),
    nightK: 0.5, sunK: 0.3, starK: 2.4, lightK: 1.7, duskMin: 1,
    shTint: [0.8, 0.9, 1.3], shK: 0.5, vig: [0.32, 0.4, 0.66], gain: [0.88, 0.95, 1.12], sat: 0.92,
    splitLo: [1, 1, 1], splitHi: [1, 1, 1], splitK: 0, expo: 0.96,
    kuw: 0.75, rad: 1.1, oil: 0,
  },
  oil: {    // orange on teal, heavy strokes and raised paint
    skyAmb: [0.28, 0.5, 0.52], rim: toLinear("#ff9a48"), night: toLinear("#07211f"),
    nightK: 0.3, sunK: 1.15, starK: 0.8, lightK: 1.35, duskMin: 0,
    shTint: [1, 1, 1], shK: 0, vig: [0.34, 0.5, 0.5], gain: [1.03, 1, 0.95], sat: 1.2,
    splitLo: [0.72, 1.02, 1.08], splitHi: [1.16, 0.96, 0.74], splitK: 0.6, expo: 1.06,
    kuw: 1, rad: 2.0, oil: 1,
  },
};
const lerpLook = (a, b, t) => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => v + (b[k][i] - v) * t) : a[k] + (b[k] - a[k]) * t;
  return o;
};
const lookForced = { key: (/[?&]look=(dusk|blue|oil)\\b/.exec(String(location.search || "")) || [])[1] || null };
const paintOff = /[?&]paint=0\\b/.test(String(location.search || ""));
// Where Clawd is decides the look: blue hour takes over the surface as the dusk deepens
// toward home, and thick oil takes over as the camera tilts down into the ravine.
function lookAt(dusk, dive) {
  if (lookForced.key) return LOOKS[lookForced.key];
  const b = dusk < 0.55 ? 0 : dusk > 0.95 ? 1 : ((dusk - 0.55) / 0.4) ** 2 * (3 - 2 * (dusk - 0.55) / 0.4);
  const o = dive * dive * (3 - 2 * dive);
  return lerpLook(lerpLook(LOOKS.dusk, LOOKS.blue, b), LOOKS.oil, o);
}
let LOOK = LOOKS.dusk;

const MAXL = 24;`);
edit("  if (u.uDusk) gl.uniform1f(u.uDusk, w.dusk);\n  return u;",
`  if (u.uDusk) gl.uniform1f(u.uDusk, w.dusk);
  if (u.SKY_AMB) gl.uniform3fv(u.SKY_AMB, LOOK.skyAmb);
  if (u.RIM) gl.uniform3fv(u.RIM, LOOK.rim);
  if (u.NIGHT) gl.uniform3fv(u.NIGHT, LOOK.night);
  if (u.uNightK) gl.uniform1f(u.uNightK, LOOK.nightK);
  if (u.uSunK) gl.uniform1f(u.uSunK, LOOK.sunK);
  if (u.uStarK) gl.uniform1f(u.uStarK, LOOK.starK);
  return u;`);

// ---- per frame: pick the look, scale the lights, run the paint pass ----------
edit("function drawGL(w) {\n  const camX = w.camX, camY = w.camY;",
     "function drawGL(w) {\n  const camX = w.camX, camY = w.camY;\n  LOOK = lookAt(w.dusk, cam.dive);\n  w.dusk = Math.max(w.dusk, LOOK.duskMin);");
edit("lightP.set([x, y, r, z || 0], nL * 4); lightC.set([c[0] * k, c[1] * k, c[2] * k, 0], nL * 4); nL++;",
     "k *= LOOK.lightK;\n    lightP.set([x, y, r, z || 0], nL * 4); lightC.set([c[0] * k, c[1] * k, c[2] * k, 0], nL * 4); nL++;");
edit(`  grassPass(GRASS.back);
  sprites("under", false);
  sprites("wispsBehind", true);`,
`  grassPass(GRASS.back);
  sprites("under", false);
  // the world so far becomes paint; Clawd, the wisps and the front grass are drawn on top, crisp
  let SC = G.scene;
  if (!paintOff && (LOOK.kuw > 0.01 || LOOK.oil > 0.01)) {
    gl.disable(gl.BLEND);
    useRT(G.paint);
    u = useProg("paint", w);
    bindTex(0, G.scene.tex); gl.uniform1i(u.uSrc, 0);
    gl.uniform2f(u.uTexel, 1 / VW, 1 / VH);
    gl.uniform1f(u.uRad, LOOK.rad * SR * (LOWQ ? 0.8 : 1));
    gl.uniform1f(u.uKuw, LOOK.kuw);
    gl.uniform1f(u.uOil, LOOK.oil);
    gl.uniform1f(u.uSR, SR);
    fullScreen();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    SC = G.paint;
  }
  sprites("wispsBehind", true);`);
edit("    let src = G.scene;\n    for (let i = 0; i < B.length; i++) {", "    let src = SC;\n    for (let i = 0; i < B.length; i++) {");
edit(`  bindTex(0, G.scene.tex); gl.uniform1i(u.uScene, 0);
  bindTex(1, B.length ? B[0].tex : G.scene.tex); gl.uniform1i(u.uBloom, 1);`,
`  bindTex(0, SC.tex); gl.uniform1i(u.uScene, 0);
  bindTex(1, B.length ? B[0].tex : SC.tex); gl.uniform1i(u.uBloom, 1);
  gl.uniform3fv(u.uShTint, LOOK.shTint); gl.uniform1f(u.uShK, LOOK.shK);
  gl.uniform3fv(u.uVig, LOOK.vig); gl.uniform3fv(u.uGain, LOOK.gain); gl.uniform1f(u.uSat, LOOK.sat);
  gl.uniform3fv(u.uSplitLo, LOOK.splitLo); gl.uniform3fv(u.uSplitHi, LOOK.splitHi); gl.uniform1f(u.uSplitK, LOOK.splitK);`);
edit("  gl.uniform1f(u.uExpo, 1.0);", "  gl.uniform1f(u.uExpo, LOOK.expo);");

// ---- the L key, and a label while a look is forced ---------------------------
edit(`  if (e.code === "Backquote") debugOn = !debugOn;`,
`  if (e.code === "KeyL") {   // cycle: the walk's own looks, then each look by itself
    const i = LOOK_KEYS.indexOf(lookForced.key);
    lookForced.key = i < LOOK_KEYS.length - 1 ? LOOK_KEYS[i + 1] : null;
  }
  if (e.code === "Backquote") debugOn = !debugOn;`);
edit(`  if (debugOn) {
    sctx.fillStyle = "rgba(0,0,0,0.6)";`,
`  if (lookForced.key || debugOn) {   // which look is showing
    sctx.font = PS(7) + "px monospace";
    sctx.fillStyle = "rgba(255,233,196,0.75)";
    sctx.textAlign = "right";
    sctx.fillText((lookForced.key ? LOOK_NAMES[lookForced.key] : "Auto") + "  (L to change)", PX(VIEW_W - 6), PY(6));
    sctx.textAlign = "left";
  }
  if (debugOn) {
    sctx.fillStyle = "rgba(0,0,0,0.6)";`);

fs.writeFileSync(dst, h);
console.log("wrote " + dst + " (" + h.length + " bytes)");
