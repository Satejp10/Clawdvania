# Plan: the three picked looks in the game

**Status: prototype built 2026-12-17 as `looks.html` (see "What was built" at the end); not
yet seen running in a browser.** Plan written 2026-12-17. The owner kept three looks from
the look test, 1 painted dusk, 5 blue hour and 6 thick oil, "for different settings levels time
etc", and said "good idea lets see" to planning one room that switches between them.

## The idea in one paragraph

Each look is a setting of the walk home, so the walk tells the time of day and the place:

| Where | Look | Why it fits |
|---|---|---|
| The surface at the start of the walk | **Painted dusk** | The walk already starts at sunset with the glow low in the valley. |
| The surface near the cottage | **Blue hour** | The game already darkens toward home (`uDusk` goes 0 to 1 from the spawn to the cottage). Blue hour is where that ends: the sun has gone, and Clawd, the wisps and the window light the way. |
| Down in the ravine | **Thick oil** | The ravine is the one place that's different: enclosed, rocky, the secret. Heavier paint and orange-on-teal make it feel like another place. |

This mapping is a suggestion. The plan works the same for any mapping, because a look becomes
a set of numbers that the game blends between.

## Where it goes

In the live WebGL game, not the look test. The look test is Canvas 2D with every painting
baked once at load; the game draws its terrain from a distance field in GLSL every frame. So
the looks are ported as **GPU passes and palettes**, not copied.

Built first as a prototype beside the game, the way the WebGL renderer was:
`.claude/context/plans/looks/prototype.html`, a copy of `index.html` with only the drawing
changed. The game's simulation, level, camera and input stay exactly as they are.
`node tools/verify.js .claude/context/plans/looks/prototype.html --baseline index.html` proves
the walk plays the same. If the owner likes it, it replaces `index.html`, as v0.4 did.

"One room" is the stretch the look test showed: the last part of the surface walk, down into
the ravine and back out to the cottage. That one stretch crosses all three looks.

## Steps

1. **Pull the colours out of the shaders.** About 40 colours are written straight into the
   GLSL today (`LIN("#...")`), plus `SKY_AMB`, `RIM`, `NIGHT` and the grade in `SH_FINAL`.
   Move them into one `LOOKS` table (painted dusk, blue hour, thick oil) sent to the shaders as
   uniforms. With painted dusk set to today's numbers this must draw the same picture as now;
   check it with `check.js` screenshots before and after.
2. **Painted dusk's paint pass.** A Kuwahara filter on the scene buffer, before bloom: it is
   what turns noise into brush daubs in the look test, and it runs well on a GPU. Strength and
   radius are part of the look. Re-tune painted dusk's palette toward the look-test video.
3. **Blue hour.** A second palette, the stars the shader already has turned up, shafts off,
   Clawd's and the wisps' light stronger and reaching further, the cottage window brighter.
   The surface blends from painted dusk to blue hour with `uDusk`, so night falls as Clawd
   walks home.
4. **Thick oil's paint pass.** No Kuwahara; instead strokes along the image's edge direction
   with bristle streaks, and raised paint (an emboss of brightness lit from the upper left),
   as in the look test. Teal-and-orange palette. It fades in with `cam.dive`, the value that
   already tilts the camera into the ravine, so going down changes the look smoothly.
5. **A look switch for review.** A debug key cycles the three looks wherever Clawd is, and
   `?look=dusk|blue|oil` forces one, so each can be judged anywhere. `check.js` gets a shot of
   each.
6. **Judge it.** A side-by-side video of today's game and the prototype over the same
   scripted run (`plans/webgl/route.js` and `record.js` already do this), and the owner tries
   it on a phone.

Each step is its own commit, and steps 1 to 3 are worth looking at on their own.

## Costs and risks

- **Phone speed is the main risk.** A Kuwahara pass at full resolution is heavy. The plan is
  to run it at the scene buffer's resolution and a smaller radius on low quality (`QUAL` already
  lowers resolution on phones), and to measure frame time on the owner's phone after step 2.
  If it's too slow, painted dusk falls back to its palette and lighting without the filter.
- **Clawd stays the game's pixel Clawd.** The look test drew a blocky painted Clawd; the game's
  Clawd is per-pixel lit pixel art. The plan keeps the game's Clawd and only changes the light
  on him. Whether he should look painted too is an open question for the owner.
- **The look test's details won't all survive.** Baked effects (posterised bands, watercolour
  pooling) are cheap there and expensive per frame here. The three picked looks rely on
  palette, light, Kuwahara and impasto, which all port well.
- No new files are loaded at runtime and there's still no library or build step, so
  `verify.js` and `check.js` keep working as they are.

## Open for the owner

- Is the mapping right (dusk, then blue hour toward home, oil in the ravine)?
- Should Clawd stay pixel art, or be painted in the painted looks?
- After this stretch: the same three looks in new areas, or new areas with their own looks?

## What was built (2026-12-17)

The owner said "Build it" after merging this plan.

- **Where:** `looks.html` at the top of the repo, not `plans/looks/prototype.html`, so it can be
  opened on the live site and on a phone once merged (GitHub Pages doesn't serve the hidden
  `.claude` folder). It's generated from `index.html` by `plans/looks/make-looks.js`, a list of
  exact edits that fails if `index.html` no longer matches, so it can be rebuilt after the
  game changes: `node .claude/context/plans/looks/make-looks.js index.html looks.html`.
- **Step 1, done differently:** instead of all ~40 shader colours, the look controls the mood
  colours every shader shares (`SKY_AMB`, `RIM`, `NIGHT`, now uniforms), how far the dusk
  sinks to night, the sunset glow, the stars, the strength of Clawd's and the wisps' light,
  and the grade (shadow tint, split toning, gain, saturation, vignette, exposure). Painted
  dusk's numbers are v0.4's, so with `?paint=0` it should draw v0.4's picture. The other
  literal colours stay in the shaders and are moved by the grade. Moving them too is the next
  step if the looks need it.
- **Steps 2 to 4:** one new pass, `SH_PAINT`, runs on the world after the back grass and before
  Clawd, so Clawd, the wisps, the front grass and the foreground leaves stay crisp. Kuwahara
  (four quadrants of 3x3 taps, soft minimum) for all three looks; thick oil adds a stroke
  smear along the edge direction (7 taps), world-anchored bristle noise and an emboss lit
  from the upper left. Blue hour blends in with `uDusk` from 0.55 to 0.95; thick oil with
  `cam.dive`.
- **Step 5:** L key and `?look=`. The `check.js` shots aren't added, because no browser can run
  in the environment that built it.
- **Step 6:** not done for the same reason. The owner judges it on his phone and computer.
- **Checked:** `verify.js looks.html --baseline index.html` passes (6 checks, the walk is
  identical); the page script parses; every shader parses as GLSL ES 3.00 with no new
  warnings (`plans/looks/glsl-check.js`, needs `npm install @shaderfrog/glsl-parser`; a
  parse, not a full compile). Not checked: that it compiles on a real GPU, how it looks, and
  its speed.

## Made the main game (2026-12-22)

The owner tried `looks.html` on a computer ("theyre looking well") and said "Make it the main
game". `index.html` is now the three-looks game (v0.5), `v04.html` keeps v0.4, and `looks.html`
redirects to the main page. `make-looks.js` now turns `v04.html` into the three-looks game; it's
kept as the record of every change, not as a build step. Still unchecked: speed on a phone.
