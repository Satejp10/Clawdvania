# The look test (2026-12-17)

Step 1 of the metroidvania direction (Box: `metroidvania-direction-2026-12-04.md`,
`STATUS-2026-12-04.md`). One 8-second ravine shot, drawn in three looks, so the owner can pick
the game's look before any game code is written. No game code: `index.html` and
`tools/verify.js` are untouched.

- Page: `look-test/index.html` (self-contained, runs from `file://` and GitHub Pages).
  Buttons and keys 1, 2, 3 switch looks; space pauses; a scrubber; a quality switch.
- Videos and stills: `.claude/context/review/look-test/`, made by `look-test/render.js`.

## The room

The ravine from the V2 poster, seen from inside, at dusk.

- **Left wall** (x about −7) with two big roots growing out of it as ledges: the lower root
  ledge (top at y = −3, tip at x ≈ −0.6) and the upper ledge (top at y = 1.8, tip at x ≈ −0.8).
  Moss on top surfaces, roots hanging from the undersides. Trees on the left rim (y ≈ 9.4).
- **Right wall**: a sheer root-covered face at x = 2.6, leaning back above y ≈ 4 to a rim at
  y ≈ 8.8.
- **The gap**: back walls (parallax 0.75) and far walls (0.52) narrow the view to a V that
  opens onto a dusk valley (0.3) with the low sun just over the hills. The cottage sits on a
  rim hill (0.38) at the ravine's mouth, its window glowing.
- **Below**: the ravine falls away into dark; wisps drift up out of it.
- **Foreground** (parallax 1.4): dark, out-of-focus leaves and roots at the frame's edges.

Units: Clawd's body is 1.1 × 0.7, legs 0.32, so he stands about 1.02 tall. The frame is 10.8
units tall (16:9), so he's about 9.5% of the frame's height (today's game: about 4%). The
camera pans but never zooms, so all three looks share one framing.

## Clawd's beats

Every frame is a pure function of time `t` and one fixed seed: scrubbing and video give the
same frame.

| Time | Beat | Motion |
|---|---|---|
| 0–1.7 s | Walks right along the root ledge, eyes on the wisp above. | Legs plant and step (stride 0.5, diagonal pairs), body bob, arms swing. |
| 1.7–2.05 | Slows and crouches. | Squash to 0.76 high, 1.18 wide; eyes squint (effort). |
| 2.05–2.55 | Leaps to the right wall. | Ballistic arc (gravity 30 units/s²), stretch on launch, legs trail. |
| 2.55–4.0 | Clings, legs splayed, sliding 0.55 down with stutters. | Impact squash against the wall; right legs and arm grip and scrabble; left legs dangle; grit and moss fall from the claws. |
| 3.78–4.0 | Gathers. | Presses into the wall (squash), eyes squint. |
| 4.0–4.3 | Kicks off left. | Stretch, legs push then tuck. |
| 4.3 | Double jump. | A burst of light at his feet, a ring and sparks, and a forward flip (0.38 s). |
| ≈4.8 | Lands on the upper ledge. | Squash to 0.68 high, spring overshoot, dust puff. |
| 5.15–5.35 | Turns to face the wisp. | Eyes slide across, body narrows through the turn. |
| 5.35–5.95 | Steps toward it. | Slow walk, legs stepping. |
| 5.95–6.3 | Reaches up as it drifts down to him. | Stretch on tiptoe, arms up. |
| 6.3 | Takes it. | Flash and ring, the wisp joins two embers already in orbit, his glow widens from 1.7 to 4.2 over 1 s and lights the roots. Happy eyes. |
| 6.5–6.85 | A small happy hop. | Pre-squash, hop, land squash. |
| 6–8 | Camera eases up toward the cottage window. | Clawd breathes, then looks up toward the window. |

Camera keys (center x, y): 0 s (−3.6, −0.5); 1.9 (−1.4, −0.4); 3.0 (0.1, 0.1); 4.0 (0.2, 0.2);
4.8 (−0.9, 1.2); 6.0 (−1.0, 2.0); 8.0 (−0.3, 4.9). Hermite curve through the keys.

## The key light

One key light: the low sun in the valley, behind the ravine. It rim-lights edges and tops that
face the gap, throws soft shafts down into the ravine, and lights motes. Everything else is
dim. Clawd's glow (a warm point light), the wisps (pale gold points), the double-jump burst and
the pickup flash are the only other lights. Light pools where it matters; most of the frame is
dark.

## The looks

All three share the room, the beats, the camera, the seed and the light list. Only the drawing
differs.

### A. Painted dusk

The posters come alive.
- 2.5D by layered parallax: sky, valley, rim, far walls, back walls, the play layer and the
  foreground, each with its own depth haze.
- Every static layer is painted once at load with thousands of short brush daubs that follow
  the rock's flow, rim-lit on edges facing the sun, then run through a Kuwahara filter for the
  painted look.
- Clawd is a block figure, like the V4 poster, drawn from blocks with a lit top face, rim light
  from the sun and fill from his own glow.
- Dynamic light: a light buffer (Clawd, wisps, burst, flash) reveals a warm-lit copy of the
  play layer, so his glow lights the roots around him.
- Blurred foreground leaves, falling leaves, motes in the shafts, a bloom glow on lights, a
  vignette and paper grain.

### B. Lit pixel

- A 384 × 216 pixel scene, upscaled crisply, 20 pixels to a unit.
- A limited palette (32 colors) with ordered dithering.
- Rock, moss and roots are generated per pixel with a height map; their normals take real
  point lights (Clawd, wisps, burst, flash) and the sun's rim light, computed per pixel each
  frame.
- Clawd is a pixel sprite whose smooth motion snaps to the pixel grid; the flip rotates the
  sprite on the grid. Wisps are emissive pixels with trails.

### C. Paper cut

- Every layer is a sheet of cut paper with fibers, a slightly uneven cut edge, and a soft
  shadow on the sheet behind.
- Sheets near the sun glow, as thin paper does with light behind it; the play layer's edges
  facing the sun get a warm translucent rim.
- Clawd is a jointed paper puppet: a body piece, eye pieces, arms and legs pinned with brads,
  legs rotating (not stretching) toward the foot targets.
- Hanging roots and foreground leaves sway gently on their pins.

## In every look

Animated, not flip-booked: stepping legs, squash and stretch, anticipation, follow-through,
eyes that look. The world moves: wisp trails, falling leaves, swaying roots, drifting motes,
falling grit. Every frame depends only on time and a fixed seed. Everything is drawn in code,
with no image files. Reduced resolution with a quality switch for phones.

## How it's built and recorded

- Canvas 2D only, no library: the per-pixel and painting work happens once at load (caches),
  and each frame is mostly `drawImage` plus gradients. Look B's lighting is a per-pixel loop
  over 83k pixels.
- Planned for three.js in look A; built without it so one renderer can be recorded here.
  **Why:** this cloud machine can't download a headless browser (Playwright's browser download
  is switched off), so `render.js` records the page's own engine code in Node through
  `@napi-rs/canvas`, which is Skia, the same 2D engine Chrome uses. The videos are the page's
  frames, not a re-implementation. A real three.js 2.5D scene is step 2 if A wins.
- `render.js` writes A.mp4, B.mp4, C.mp4 (8 s, 30 fps, 1152 × 648), a still every second for
  review, `compare.jpg` (the three looks at 2 s, 5 s and 7.5 s) and `compare.gif`.

Motion reference for the lit-pixel Clawd: the clawd-400 GIFs ("Clawd 400 by 风花叶 — CC BY
4.0"), looked at only: a squint for effort, a wide squash, arms up. No frames copied.

## More looks (2026-12-17, after the owner picked painted dusk)

The owner said painted dusk was the best of the three and asked to explore more. Painted dusk
now runs from a theme object, so its variations share one painter:

- **G golden gouache:** `posterize` flattens each layer to four values, chosen from blurred
  light so the bands follow the rock's form, not its grain; the sky is drawn in nine bands.
- **N blue hour:** stars, no shafts, Clawd's and the wisps' light stronger and reaching
  further, a bright cottage window.
- **O thick oil:** no Kuwahara smoothing; bigger, denser daubs with four bristle streaks each;
  `impasto` embosses the paint's brightness as height, lit from the upper left.
- **W ink and wash:** `washLayer` lays pigment over paper with pooled edges, granulation,
  blooms and rim light; `inkPoly` draws brush-pen edges that swell and break; Clawd is a coral
  wash with an ink outline.

`node look-test/render.js explore` renders their videos and stills, `compare-explore.jpg` and
`explore-grid.mp4`.
