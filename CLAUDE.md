# Working on Clawdvania

## How to end every response

**Finish every response with a TLDR.** Not a recap of what you just said — a
standalone executive summary. Someone who reads *only* the TLDR should come away
with the full picture and be able to make a decision from it.

It needs three things:

1. **State** — where things actually stand right now.
2. **Recommendation** — the single next step you'd take, named plainly.
3. **Why** — the reasoning, plus rough cost and risk, so the recommendation can
   be accepted or overruled on its merits.

Write it the way an engineer briefs an executive: decision-complete, not
exhaustive. Detail that wouldn't change the decision belongs in the body of the
response, not the TLDR. Have an opinion and say it — when there's a genuine
trade-off, recommend one option and note the fallback rather than laying out a
menu. Suggestions beyond what was asked are welcome, as long as they're flagged
as suggestions and don't get built unasked.

## The project

The current build, as facts rather than rules:

- **The main page** (`index.html`, v0.6, from PR #46) is the 2.5D walk in five acts, played as
  one valley joined at the cottage and in a ring under the sea, with 100 wisps, a garden that fills
  with them and an ending (`look-test/walk/world.js`; `?level=<key>` plays one act on its own): the page loads `look-test/walk/engine.js`, the levels in `look-test/walk/levels/`, the world
  and `look-test/walk/page.js` (how to extend it: `look-test/walk/ENGINE.md`; the world plan:
  `.claude/context/plans/world.md`). Its checks are `node look-test/check-walk25d.js` (`ONLY=world`
  for the joined world), `check-real-page.js` (the real page on a real WebGL2 context, in Node) and
  `playthrough.js` (the whole game by key presses, start to ending). After a change to a level's
  rock, wisps or keys, or to the moves, run all three (`playthrough.js plan` first). The hub's cottage and
  garden were designed in Blender: `tools/cottage-blender/README.md` says how to change them.
- **The 2D game** (v0.5, live 2026-12-22 to 2026-12-23) is now `v05.html`, one self-contained
  file: vanilla JS drawing the world with WebGL2 and the HUD with Canvas 2D, with no engine,
  library, build step or asset files, and it runs from `file://`. Playing it needs nothing
  installed, and there's no test suite. Its checks are `tools/verify.js`, a movement checker in
  plain Node (see below), and `.claude/context/plans/poster-pass/check.js`, which drives the game
  in headless Chromium; both default to `v05.html`.
- **The WebGL2 renderer** started as the prototype from Satejp10/Clawdvania#25
  (`.claude/context/plans/webgl.md`). The owner tried it on a phone and made it the main game
  on 2026-12-14. **v0.5** (2026-12-22) adds three looks that follow the walk, painted dusk,
  blue hour and thick oil (`.claude/context/plans/looks.md`); **v0.4**, with one look, is kept
  at `v04.html`. **v0.3**, the Canvas 2D build, is kept as a backup at `v03.html`, and the
  no-WebGL2 message links to it. `webgl.html` and `looks.html` only redirect to `v05.html`, and `look-test/walk-25d.html` to the main page. `check.js`
  skips its two sprite checks (pixels, poses) on the WebGL build; they still run on
  `v03.html`.
- **The game** is a walk home of about five minutes, in one area with an optional ravine
  under the third ditch (`.claude/context/plans/ravine.md`). It has no combat, fail state,
  timer or score.

Live at https://satejp10.github.io/Clawdvania/ (GitHub Pages, served from
`main`). Note the capital C — the lowercase path 404s.

**Decided 2026-11-30: no rules limit what Clawdvania can be or how it's built.** The owner
lifted all of them, including no combat. Each of these is now an open choice, decided per
change on its merits: one file with nothing loaded at runtime, no asset files and `file://`;
no engine, library or build step, and Canvas 2D first; 2D only; no combat; no fail state,
timer, score or backtracking; nothing gating the walk home, and the ravine optional; a
five-minute vignette with one area; polish over content. Smaller invariants written as
"never", "always" or "locked" (the two cottages never on screen together, say) describe the
current build; they aren't rules.

These habits stay, because they keep sessions honest rather than limit the game:

- End every response with a TLDR (above).
- Flag suggestions as suggestions, and don't build them unasked.
- Update `.claude/context/FEATURES.md` in the same commit as a feature change.
  `.claude/context/LOG.md` stays append-only.
- Use `tools/verify.js` for movement changes: `--baseline` when the walk shouldn't change,
  and update `EXPECT` in the same commit when it changes on purpose. Its checks, and
  `check.js`'s, test today's level; they change when a gameplay change lands.
- Keep the fixed 60 Hz simulation separate from rendering.
- Work on a branch and open a draft PR; the owner merges.
- If a change adds files, a library or a build step, keep `verify.js` and `check.js`
  working in the same PR.

Older plans, reports and log entries mention rules that were lifted on 2026-11-30. They're
history; this file and the 2026-11-30 log entry win.

Things worth knowing before changing it:

- **Movement constants live in the `TUNING` object** at the top of the file.
  Jump physics are *derived* from an intended apex and time-to-apex rather than
  hand-set, so change the intent and the gravity/velocity follow.
- **The simulation is fixed-timestep at 60Hz** with an accumulator. Rendering is
  separate and runs on whatever `dt` the browser gives. Don't move physics into
  the render pass.
- **Verify movement changes by simulation, not by eye.** `node tools/verify.js`
  runs the game's own physics headlessly and searches what each ability set can
  reach. That catches things playtesting misses, like a platform that quietly
  became unreachable or a wall that became climbable when it shouldn't be. It
  also checks for soft-locks and the ravine camera, and with `--baseline old.html`
  proves the unchanged parts of the walk play exactly as before. When the level
  or the wisps change on purpose, update its `EXPECT` table in the same commit.
- **Headless browser rendering is very slow** (single-digit FPS). To test game
  logic in a browser, drive the update function synchronously inside
  `page.evaluate` so the render loop can't interleave and make results
  nondeterministic.
- **The world is bounded by code, not by tiles.** Solidity outside the room is
  handled in `solidAt`; don't add boundary tiles to `LEVEL` to compensate.

`AUDIT.md` tracks known issues and what's still open.

`.claude/context/FEATURES.md` lists every feature: built, planned and ideas. When a
feature changes state, or the owner suggests a new one, update it in the same commit.
