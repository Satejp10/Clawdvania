# The 2.5D engine: how to add things

The main page `index.html` (the game since v0.6; `look-test/walk-25d.html` redirects to it) runs one **engine** (`walk/engine.js`) on one **level**
(`walk/levels/*.js`), with the **page** (`walk/page.js`) around it. The engine knows nothing about a
particular place; a level is data plus a few hooks. The tools (`walk-search.js`, `check-walk25d.js`,
`render-walk25d.js`, `render-walk25d.py`) load the same files, so checks and videos run the real code.

Rules that hold everywhere: the simulation steps at a fixed 60 Hz in `step()` and never reads the
clock or the renderer; drawing (`frame()`) only reads state. 1 unit = 1 tile of the 2D game. Clawd
walks the plane z = 0; the walkway runs from `zb` (back) to `zf` (front). Anything with z above
Clawd's z + 1.6 thins to a screen door around him, so keep level faces at z <= 1.2.

## Add a level

1. Copy `levels/test-room.js` (the smallest) or `levels/old-oak.js` (keys and a gate). Give it a new
   key in `CLAWDVANIA_LEVELS`, a `name`, and an `act` number if it belongs in the Acts menu.
2. Lay it out as data (every field is optional except `width`, `ground`, `start`, `regions`,
   `lookBlend`):
   - `ground: [[x0, x1, top, kind]]` columns; `slabs: [{ x0, x1, y0, y1, hidden }]` solid rock;
     `planks: [{ x0, x1, y, hidden }]` one-way logs (Down drops through). `hidden` means solid for
     Clawd but drawn by your `decorate()`.
   - `wisps: [[x, y]]`, `bench`, `house` + `door` (or `endWhen(g, P, TU)`), `lanterns`, `killY`.
   - `regions: [{ id, x1, growth, trees, flowers, canopy, chord, deep }]` left to right: undergrowth,
     tree style (`lone`, `grove`, `cool`), the overhead canopy, the sound's chord.
   - `lookBlend: [x0, x1]` where painted dusk turns into blue hour (`[-20, -10]` = blue all the way).
   - `treesBack`, `shafts`, `clearForeground`, `vistaK(x)` for a view that opens up.
   - `subtitle`, `endTitle`, `next: { key, label }` for the title and ending cards.
3. One-off pieces go in `decorate(B)`, built with the engine's builders in `B`: `box`, `tube`, `ell`,
   `quad`, `card`, `leafClump`, `mossPad`, `shrooms`, `heightGrid`, and the cliff and cave kit
   `rockMass(M, x0, x1, y0, y1, z0, z1, seed, lo, { roots })`. Extra point lights go in
   `lights(ctx)`, extra glow sprites in `glow(spr, ctx)`.
4. Load it in `index.html` with a `<script src="look-test/walk/levels/<key>.js">` after the engine, open `index.html?level=<key>`.
5. Prove it: add the key to the keys loop in `check-walk25d.js` if it has keys or gates (otherwise
   copy the act 1 reach and soft-lock block), and run `ONLY=<key> node look-test/check-walk25d.js`.
6. Give it a scripted run for videos: `route: [['wisp', i], ['ability', a], ['gate', id], ['door']]`,
   then `LEVEL=<key> ROUTE=<file> node look-test/render-walk25d.js plan` and
   `LEVEL=<key> ROUTE=<file> OUT=<dir> xvfb-run -a python3 look-test/render-walk25d.py video auto`.

## Add an ability (a key) and a lock

An ability is a name in `g.has`. A level gives it with `pickups: [{ x, y, ability }]`, or starts with
it through `startHas`. The save carries every ability a player has picked up into every act.

1. Make it do something in `step()`, reading `g.has.<name>`, before gravity for movement changes.
   The leaf glide (`TU.glideFall`) and swimming (`water`) are the two examples; keep new tunings in `TU`.
2. Draw it: the glide leaf and the swim paddle live in `propsMesh()` and `clawdMesh()`, driven by a
   spring in `animate()` (`A.glide`, `A.swim`).
3. Give it a sound: push an event in `step()` (`g.events.push({ k: 'stroke' })`) and add a `case`
   in `page.js`'s sound `event()`. A message card for picking it up goes in the level's `messages`.
4. Teach the search to use it: add moves to `makeMacros()` in `walk-search.js` (see the `glide` and
   `swim` moves), and skip them when the world state doesn't have the ability (`play()` does this).
5. Build the lock in the level (a gap only the glide crosses, water only swimming passes) and say
   where nothing should be reachable without it: `checks: { locked: (x, y) => ... }`. The keys check
   then proves, in three states of the world, that the key comes before the lock, that the lever is
   reachable from the far side, and that every place still gets home.

Gates are the other half of a lock: `gates: [{ id, kind, closed, open, lever, dir }]`, solid
rectangles while closed and while open, a lever that opens them for good. Kinds drawn by the engine:
`drawbridge` (with `hinge`, `length`), `ladder` (rungs unroll from the top), anything else a root gate.

## Add a look

Looks are palettes in `LOOKS` in `engine.js` (`dusk`, `blue`): sun, fill, sky, fog, haze, grass,
grade and bloom. `frame()` blends the two by `blueAt(x)` from the level's `lookBlend`, then bends the
result for the ravine (`dive`) and for being under water (`wet`). To add one, add a palette with the
same keys, give `frame()` a weight for it (by region, height or a level field), and add it to
`LOOK_KEYS` and the page's look buttons if it should be pickable.

## Add an animation

Clawd is rebuilt every frame in `clawdMesh()` from his physics state and a few springs that
`animate()` steps at 60 Hz (`A.run`, `A.air`, `A.cling`, `A.sit`, `A.glide`, `A.swim`, the leg phase,
squash, blink), plus a few times `step()` records (`A.takeoff`, `A.flip`, `P.strokeT` for the swim stroke). To add one: add a spring or a timer in `animate()` from what `step()` knows, then pose
the body, claws or legs in `clawdMesh()` by that spring (`mixv` toward the new pose). Keep it
stepped, not timed by the renderer, so the page and the videos match. Check it close up with
`CROP=640x400` on the renderer and the test room.

## Run the checks and the videos

- `node look-test/check-walk25d.js` (about ten minutes; `ONLY=<level>` for one): the page for
  thirteen addresses (with the save, the Acts menu and the testing switches), act 1's reach,
  soft-locks, an 85% handicap and its scripted run, and each keyed level in three world states.
- The page's Acts menu (Tab) shows frame times for the last five seconds and copies a short report
  (level, detail, size, frame times, GPU, browser) to paste into a review.
