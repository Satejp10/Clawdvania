# The 2.5D engine: how to add things

The main page `index.html` (the game since v0.6; `look-test/walk-25d.html` redirects to it) runs one **engine** (`walk/engine.js`) on one **level**
(`walk/levels/*.js`) at a time, with the **page** (`walk/page.js`) around it. In the world (`walk/world.js`), each level
is a room, and the page makes a new engine for the next room when Clawd goes through an exit. The engine knows nothing about a
particular place; a level is data plus a few hooks. The tools (`walk-search.js`, `check-walk25d.js`,
`render-walk25d.js`, `render-walk25d.py`) load the same files, so checks and videos run the real code.

The page's other parts: `walk/draw.js` draws the engine's frames with WebGL2 and keeps the built rooms on the graphics
card, `walk/sound.js` makes the sound, `walk/input.js` turns keys, mouse, touch and a gamepad into one input, and
`walk/build-worker.js` builds the rooms next door while he plays. New scripts for the engine or a level are picked up by the
worker from `index.html`'s own script tags.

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
   - `veils: [{ x0, x1, y0, y1 }]`: curtains only the wisp dash goes through; keep two free tiles either side.
   - `winds: [{ x0, x1, y0, y1, v }]`: rising air that lifts a glide (v tiles a second) and holds him near `y1`; put the
     ledge it leads to beside its top. `bounces: [{ x0, x1, y, col }]`: springy mushroom caps (`TU.bounce` times a jump;
     higher with jump held). `land: true` on a slab makes the back terrace rise with it, for solid ground over a cave.
   - `wisps: [[x, y]]`, `bench`, `house` + `door` (or `endWhen(g, P, TU)`), `lanterns`, `killY`. `own: 14` when some wisps need a
     key from a later room: the first 14 are what counts when the level is played on its own, so list those first.
   - `garden: [[x, y, z]]`: where the lights he brought home stand (the hub has 100, one for every wisp in the valley).
   - `regions: [{ id, x1, growth, trees, flowers, canopy, chord, deep }]` left to right: undergrowth,
     tree style (`lone`, `grove`, `cool`), the overhead canopy, the sound's chord.
   - `lookBlend: [x0, x1]` where painted dusk turns into blue hour (`[-20, -10]` = blue all the way).
   - `treesBack`, `shafts`, `clearForeground`, `vistaK(x)` for a view that opens up.
   - `subtitle`, `endTitle`, `next: { key, label }` for the title and ending cards.
3. One-off pieces go in `decorate(B)`, built with the engine's builders in `B`: `box`, `tube`, `ell`,
   `quad`, `card`, `leafClump`, `mossPad`, `shrooms`, `heightGrid`, and the cliff and cave kit
   `rockMass(M, x0, x1, y0, y1, z0, z1, seed, lo, { roots, wet, under, bare, col })`, a free-standing or hanging
   rock `crag(M, x, z, y0, y1, r, seed, lo, { wet, col, tip })`, moving water
   `waterSheet(M, x0, x1, zs, y, sea, foam(x, z), stepX)` (sea 0 = a still lake that mirrors, 1 = waves), a great
   mushroom `bigShroom(M, x, y, z, height, seed, cap)`, and `cottage(M, x, y, z)`. Extra point lights go in
   `lights(ctx)`, extra glow sprites in `glow(spr, ctx)`, where `ctx.bar(a, b, w0, w1, col, k)` is a shaft of light.
   `critters: [{ kind: 'gull' | 'fish' | 'moth', x, y, z, r, s, seed, col }]` is small life that keeps out of his way.
   In caves (`cave: true`: no sky, trees or far land): `caveWall(M, x0, x1, y0, y1, z, seed, lo, col)` for the back and
   `crystals(M, x, y, z, up, size, n, seed, col, glow)`.
   `grass: true` on a slab grows grass on its top. A level whose pit is a sea says `sea: { x0, x1, top }` (tint and
   splash), and `openSea: true` takes the far land away where `vistaK` opens the view.
   A place that is made by hand rather than scattered (the hub's garden, `levels/cottage.js`) has more to say:
   `bare(x, z)` true where the engine must scatter nothing; `dip(x, z)` how far the ground sinks (a pond, a path going down);
   `house: { own: true, windows, smoke, inside, lamp }` when `decorate()` builds the house; `lanternAt(M, x, y, z)` draws the
   level's own lantern; `openEnd: true` leaves out the hedge at the end; `ridgeDrop(x, z)` lowers the engine's far ridges;
   `openAt(x)` 0..1 where the view stands open (the haze starts later and ends far off, less blur behind him);
   `moonAt(x, lk, was)` where the sun or moon stands; `vistaCam(x)` the camera's own `vistaK`; `finish(M, tools)` a last pass over
   every vertex; `moving(M, ctx)` things that move, built each frame (the door).
   Lamp light can be worked out ahead: `lamplit(material, 0..1)` (in `finish`'s tools) puts a point's share of it beside its material number, and the
   shader adds it, brighter at blue hour. A path is the ground material (1) with `extra` as how trodden it is; `extra` 2 or 3 on
   wood is squared timber; material 18 is glass; a garden pond is water (16) with green 1.
   Ready-made shapes from Blender: see `tools/cottage-blender/README.md` and `stamp()` in `levels/cottage.js`.
4. Load it in `index.html` with a `<script src="look-test/walk/levels/<key>.js">` after the engine, open `index.html?level=<key>`.
5. Prove it: add the key to the keys loop in `check-walk25d.js` if it has keys or gates (otherwise
   copy the act 1 reach and soft-lock block), and run `ONLY=<key> node look-test/check-walk25d.js`.
6. Give it a scripted run for videos: `route: [['wisp', i], ['ability', a], ['gate', id], ['door']]`,
   then `LEVEL=<key> ROUTE=<file> node look-test/render-walk25d.js plan` and, with `eye.js`'s `ROUTES` naming the file,
   `xvfb-run -a node look-test/eye.js video <key> <out.mp4>`. (`render-walk25d.py` knows only the older pages.)

## Add a room to the world

The main page plays the levels as rooms of one world, joined at the cottage (`walk/world.js`; `?level=<key>` still
plays one level on its own). A room is a level plus a few fields in `CLAWDVANIA_WORLD.rooms`, which override the
level's own when it's played in the world:

- `exits: [{ id, x0, x1, y0, y1, to: [room, entry], door, rest, label }]`: a box on Clawd's centre. Walking into it
  leaves the room (the page fades, builds the next room and puts him at the entry). `door: true` needs Down while he
  stands in it; `rest: true` is the cottage door (he goes in, the ending plays as a rest, the game saves). `needs: 'glide'` keeps it shut until
  he has that ability, `gate: 'grate'` until that gate is open (`lockedLabel` says so at the door). `label` is
  the hint shown when he stands at a door. Use `x1: 0.75` for a room's west edge and `x0: width - 0.7` for its east edge.
- `entries: { id: [x, y, face] }`: where he arrives (x is his centre). Keep each one outside every exit's box.
  Every room with a bench also gets a `bench` entry, where he wakes after resting there.
- `house: null` takes the cottage out of a room that isn't the hub; `startHas: {}` (he has only what he found),
  `endWhen: null` and `door: undefined` make a room that never ends; `night` holds fields for after the first rest.
- `map: { x, y }` places the room on the world map (`walk/map.js` draws every room from its level data:
  ground, slabs, planks, water, gates, the bench, the exits). Keep rooms from overlapping there; check with
  `node look-test/map-preview.js --all | python3 look-test/map-preview.py /tmp/map.jpg`.

Then add the room to `index.html`'s scripts if it's a new level, give one of the existing rooms an exit to it, and run
`ONLY=world node look-test/check-walk25d.js`: it searches the whole world from the start in every state of the keys and
locks a player can be in, and checks that the cottage door, every key, lever, exit and wisp are reachable, that home is
reachable from every place in every state, and that no place past a room's lock is reached before its key (the room's
`checks`, as for a level). `VERBOSE=1` prints each room and state as it's searched.

The page's world state is in the save (`clawdvania.walk25d.save.v1`, field `world`): which wisps of each room were
found (they stay found), the ones not yet taken home (they follow him into other rooms until he rests), where he last
rested (a bench or the cottage; the game continues there), whether he has rested at home (after that the hub is at blue
hour), and which rooms he has seen; also the time played (`time`), and once the ending has
played `done` and the `hour` the valley is at. The ending waits for every wisp in every room, so a wisp added to any level is
part of it; give `garden` a place for it (and `FIGURE` in the engine a star). Abilities and opened gates are the same fields the acts use, so a key found in an
act played on its own is in the world too.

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

A passive key can work without new moves: a plank or slab with `needs: '<ability>'` is a ghost path, solid only
once he has that ability (the engine keeps it out of the static world, draws a shimmer before and a glowing log or
block after, and the map draws it dashed, then teal). Act 4's wisp light works this way.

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

- `DEPS=/tmp/clawd-deps xvfb-run -a node look-test/check-real-page.js` (about a minute): the real page on a real WebGL2
  context in Node: starts, plays, changes rooms, saves, comes back, with no script, shader or WebGL error. It needs three npm
  packages in a folder outside the repository; `look-test/real-page.js` names them and shows how to script the page yourself.
- `node look-test/check-walk25d.js` (about three minutes, nothing to install; `ONLY=<level>` or `ONLY=world` for one): the page for
  thirteen addresses (with the save, the Acts menu and the testing switches), act 1's reach,
  soft-locks, an 85% handicap and its scripted run, and each keyed level in three world states.
- `node look-test/playthrough.js plan`, then `DEPS=/tmp/clawd-deps xvfb-run -a node look-test/playthrough.js play`: the whole game by
  key presses on the real page, from a fresh save to the ending (the list of room visits is at the top of the file: a new room or
  a new wisp goes in there). `film <visit> <out.mp4>` makes a video of any visit from where a real run would be by then, which
  shows what a fresh save never does: many wisps carried, a full garden, the last rooms. Watch one after every change to the light.
- The page's Acts menu (Tab) copies a play report to paste into a review: every room walked through, with frame times, the
  graphics card's own time where the browser allows it, the worst frame's place, falls, the save and any errors.
