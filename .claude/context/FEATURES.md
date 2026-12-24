# Clawdvania: features

Every feature in one place: what's built, what's planned and what's only an idea. Nothing is
ruled out: on 2026-11-30 the owner lifted every rule on what the game can be and how it's
built, so each idea is judged on its merits. The details live in the linked plans,
[`LOG.md`](LOG.md) and [`AUDIT.md`](../../AUDIT.md); this file is the index. When a feature
changes state, or the owner suggests a new one, update this file in the same commit.

Last updated 2026-12-24, with the cottage and garden from Blender on a draft PR (`claude/cottage`): the five acts joined into one valley, 100 wisps and the ending are on `main` (PRs #47 to #51), v0.5 (the WebGL game in three looks) is at `v05.html`, v0.4 at `v04.html`.

## Built

"v0.1" means everything up to 2026-11-18, when the version label was added.

| Feature | Version |
|---|---|
| **The walk home.** From the start to the cottage in about five minutes, over three ditches you can drop into and climb out of. A welcome-home card appears at the door. | v0.1 |
| **Movement.** Run and jump: tap for a hop, hold for a full jump. 100 ms of coyote time and a 120 ms jump buffer. Every movement number is in `TUNING`. | v0.1 |
| **Double jump.** One extra jump in the air, given back by landing or catching a wall. | v0.1 |
| **Wall cling.** In the air, hold toward a wall to hang on and slide slowly. Jump to kick off. | v0.1 |
| **15 wisps.** They circle Clawd, and his glow grows with each one. Two sit on a secret ledge. Plain running and jumping reach 13; the 14th needs the double jump and the 15th the cling. | v0.1 |
| **The ravine.** An optional pocket under the third ditch with three wisps, a fixed camera that tilts down, and rungs to climb out by with plain jumps. Nobody needs it to finish. Plan: [`plans/ravine.md`](plans/ravine.md). | v0.1 |
| **Dusk and the bench.** The light fades as you walk. Stand still on the bench and Clawd sits while the camera looks out over the meadow. | v0.1 |
| **Sound.** Wind, footsteps, a chime for each wisp and a swell at the end, all made in code with no sound files. M mutes. | v0.1 |
| **Phones.** Touch buttons for left, right and jump, and a prompt to turn the phone sideways. | v0.1 |
| **Restart and debug.** R restarts the walk with every wisp back in place. The backtick key shows a debug overlay. | v0.1 |
| **Mouse.** Hold the left button and Clawd walks toward the pointer and stops under it; the right or middle button jumps (tap, hold, double jump), and holding toward a wall in the air clings. The click that starts the walk doesn't move him. The right-click menu is off over the game. Checked by `tools/mouse-check.js`. | v0.4 (2026-12-17) |
| **Version label** in the bottom-right corner, hidden on touch screens. | v0.1 |
| **The poster look.** An indigo sky with an amber horizon, three ranges of hills, the cottage on the far hill from the first screen, lights that stay bright as night falls, gold wisps, a soft shadow under Clawd, and the title on open sky. Plan: [`plans/poster-pass.md`](plans/poster-pass.md). | v0.2 |
| **An ending that closes.** Clawd stops at the door and steps inside, then a closing card appears. After 11 s any key, click or tap starts the walk again. | v0.2 |
| **Even pixels.** Clawd is drawn on whole screen pixels, and sharpness is capped at 2× to save work on phones (audit findings 4 and 5). | v0.2 |
| **Jump poses.** Clawd crouches for the first 3 ticks of a jump (the anticipation, shown while the jump is already under way, so it adds no delay), rises with his legs trailing and his eyes up, hangs at the top with his legs splayed (v0.2's one air pose), and falls with his arms flung up and his eyes on the ground. The pose follows his speed, so hops, wall kicks, the double jump and ledge drops all get it. Drawing only: the physics is unchanged. | v0.3 |
| **A credit line on the closing card:** "by Satej Patil · made with Claude Code", the owner's wording. | v0.3 |
| **The WebGL look.** The world drawn with WebGL2: wisps, Clawd's glow and the cottage window light the scene, clouds drift, grass and trees sway, Clawd is animated with stepping legs, plus bloom and tone mapping. Game logic unchanged from v0.3 (`verify.js --baseline v03.html`: 0 differences). Browsers without WebGL2 get a link to v0.3 at `v03.html`. Details under Ideas, "A WebGL pass". | v0.4 |
| **Three looks.** The walk changes look as Clawd goes: painted dusk on the hills, blue hour as he nears the cottage, thick oil down in the ravine, blended as he moves. A paint pass turns the world into brush daubs (strokes and raised paint in thick oil) while Clawd and the wisps stay crisp. L cycles Auto and each look; `?look=dusk\|blue\|oil` forces one, `?paint=0` turns the paint off. Walk unchanged (`verify.js --baseline v04.html`: 0 differences). v0.4, with one look, is kept at `v04.html`; `looks.html` redirects here. Plan: [`plans/looks.md`](plans/looks.md). | v0.5 (2026-12-22) |

## Planned

The owner accepted the four-item "stable" list on 2026-11-24: (1) the ravine, (2) per-frame
durations, then an anticipation frame and 2–3 `air` poses, (3) audit findings 4 and 5, and
(4) the smaller notes. Items 1–3 are built; item 2's poses came in v0.3. Only the smaller
notes are left, and once they're built the game is "stable".

| Feature | When |
|---|---|
| **The open smaller notes in `AUDIT.md`.** Count wisp pickups in the fixed 60 Hz step instead of the render pass, rename `const screen`, respect the reduced-motion setting, and add a LICENSE and a favicon. | Done 2026-12-15 in v0.4: wisp pickup, the rename, reduced motion, the favicon, and a LICENSE (all rights reserved, the owner's choice). The last item on the "stable" list. |
| **The claude-works submission.** | Paused until the game is "stable" (the owner's call, 2026-08-01). |

## Ideas

Not agreed and not planned. Each one needs the owner's yes, then a plan.

### A look test: one ravine shot in three looks

*Proposed 2026-12-04 (Box, `metroidvania-direction-2026-12-04.md`) as the first step of the
metroidvania direction: pick the look before building more.*

**Built 2026-12-17, in review as a draft PR.** One 8-second shot: Clawd walks the lower ledge,
jumps to the far wall, clings and slides, wall-kicks, double-jumps with a flip onto the upper
ledge, takes a wisp and lights up while the camera rises to the cottage on the rim. The same
shot in three looks, so only the look changes:

- **A, painted dusk:** brush daubs, rim light toward the low sun, warm light from Clawd and the
  wisps on the rock, light shafts, a blocky lit Clawd.
- **B, lit pixel:** 384×216 pixel art with per-pixel normal lighting, a 32-colour dusk palette
  and ordered dithering; Clawd is a pixel sprite.
- **C, paper cut:** layered paper sheets with fibres, cut-edge highlights and drop shadows, and
  Clawd as a pinned paper puppet.

The page is `look-test/index.html` (keys 1 to 7, pause, scrubber); videos and stills are in
`review/look-test/`; the shot is in `plans/look-test.md`. Merged 2026-12-17 (PR #30).

**More looks, built 2026-12-17, in review as a draft PR.** The owner called painted dusk the
best of the three and asked for more. Three variations on it and one new direction, same shot:

- **G, golden gouache:** earlier, warmer light; flat poster shapes with four values a layer and
  a banded sky.
- **N, blue hour:** the sun has set; a cold starry sky, and Clawd, the wisps and the cottage
  window light the ravine.
- **O, thick oil:** big loaded strokes with bristle marks and raised paint, orange light against
  teal shadow.
- **W, ink and wash:** watercolour washes on cream paper (pooled edges, granulation, blooms)
  with brush-pen ink lines and an inked Clawd.

`review/look-test/` has G, N, O and W videos and stills, `compare-explore.jpg` and
`explore-grid.mp4` (painted dusk and the four new looks playing side by side).

**Picked 2026-12-17:** the owner kept three, 1 painted dusk, 5 blue hour and 6 thick oil, "for
different settings levels time etc": each can dress a different part of the game, such as a
level or a time of day. Golden gouache, ink and wash, lit pixel and paper cut aren't planned.
**Built 2026-12-17 as a prototype (`looks.html`), the main game since 2026-12-22 (v0.5).**
The owner tried it on a computer ("theyre looking well") and said "Make it the main game".
See Built, "Three looks".

### A 2.5D look trial

*Asked 2026-12-17: the owner remembered Swordigo (an iOS game) and asked to try that kind of
2.5D, 3D models seen side-on, as four variants like the look test.*

**Built 2026-12-17, in review as a draft PR, not yet seen running in a browser**
(`look-test/25d.html`, plan in `plans/look-test-25d.md`): the same 8-second ravine shot with the
canyon, root ledges, mesa, valley and Clawd as 3D models under a side-on perspective camera, in
painted dusk, blue hour, thick oil and a new toon outline look. Videos, stills, `compare.jpg`
and `grid.mp4` are in `review/look-test-25d/`. Swordigo is only the idea; none of its art is
used. Merged 2026-12-21 (PR #35). The live page stuck on its loading screen because of a
start-up bug; fixed in PR #36 (merged 2026-12-21), checked by `look-test/check-25d.js`.
**Picked 2026-12-21:** "paited dusk and blue hour seems to be the waay" for 2.5D (thick oil and
toon outline are out for 2.5D). Asked whether 2.5D should become the main game: "Keep it a
trial". The game stays 2D.

### A playable 2.5D room in depth (second 2.5D trial)

*Asked 2026-12-22: the owner said v0.5 and the first 2.5D trial don't feel different from flat
2D, and shared a Swordigo clip to show what 2.5D means to him: real 3D blocks seen a little
from above, a deep walkway, pillars in front of and behind the character, hard light and a pool
of light around the character.*

**Built 2026-12-22, in review as a draft PR, not yet seen running in a browser**
(`look-test/room-25d.html`, plan in `plans/room-25d.md`): one playable room, start to cottage,
built from 3D blocks under a camera tilted down about 13 degrees, with a shadow map, a
colonnade on the back of the walkway, a second row further back, dark foreground pillars and a
light pool that follows Clawd. Painted dusk on the walk out turns into blue hour near home.
Keys, touch buttons and the mouse scheme from v0.5. Video, stills and `compare-v05.jpg` are in
`review/room-25d/`. A trial; the live game is unchanged. Swordigo is only the idea; none of its
art, characters or levels is used.

### A 2.5D grove lit from behind (third 2.5D trial)

*Asked 2026-12-22: the owner felt the room trial took too much of Swordigo's lighting and
atmosphere and wanted a more visually pleasing look, with an Ori and the Will of the Wisps clip as
the reference.*

**Built 2026-12-22, in review as a draft PR, not yet seen running in a browser**
(`look-test/grove-25d.html`, plan in `plans/grove-25d.md`): the same room and camera, rebuilt as
mossy rounded ground, big trees with puffy canopies, floating mossy rocks and log bridges, lit
from behind with coloured haze, backlit leaves and grass, depth blur, bloom, light shafts, a light
trail behind Clawd and fireflies. Painted dusk, then blue hour near home. Video, stills and
`side-by-side.mp4` (against the room trial) are in `review/grove-25d/`. Ori is only the
reference; none of its art or footage is used here.

**Detail pass, 2026-12-23, in review as a draft PR:** at the owner's ask, the canopy blobs became
leaf clusters (leaf cards cut out by the shader), bark got deep fissures, and moss cushions,
orange mushroom clusters, ferns and a near-black foreground of grass, fronds and roots were added.
One strong light per look: sun shafts with drifting dust at dusk, a cold glow at blue hour, with
Clawd always the brightest point. The dusk to blue hour walk is unchanged.
`review/grove-detail/before-after.mp4` shows the change.

### The whole walk home in 2.5D (fourth 2.5D trial)

*Asked 2026-12-23: the owner gave about 30 hours to build on the Ori-style grove without stopping
for review, for a computer browser first ("dont limit the game keeping mobile in mind").*

**Built 2026-12-23, PR #41, merged 2026-12-23**
(`look-test/walk-25d.html`, the main page `index.html` from v0.6, plans in `plans/walk-25d.md` and `plans/world.md`): a 300-tile walk in
six beats, the dusk meadow with wildflowers, the grove, a ravine under a broken log bridge (teal
fungi, a stream, rocks to climb out), a lantern path where dusk turns to blue hour, a bench
overlook above a valley with a river and village lights, and the cottage. Title card (Clawd naps
until a key or click), ending (he walks in, his wisps fly to the windows, a card with wisps and
time). 16 wisps that circle Clawd once collected; lanterns light as he passes; Down drops through
bridges or sits on the bench. Clawd is animated in 3D: planted feet, turns through a front view,
take-off squash, apex spread, a flip on the double jump, a springy landing, cling, sitting, idle
glances and a claw wave. Sound made in code (wind, birds, crickets, steps, chimes, a pad that
changes chord per region; M mutes). Checked by `look-test/check-walk25d.js` (every wisp, bench
and door reachable, no soft-locks, also at 85% jump and run). Videos in `review/walk-25d/`.

### The world: levels after Dark Souls 1 and Hollow Knight

*Asked 2026-12-23: "should we plan levels? if so then take a look at the level design of dark souls
1, hollow knight etc." and to treat the game as a skeleton for a proper game later.*

**Planned 2026-12-23, not agreed yet** (`plans/world.md`): home as the hub, shortcuts opened from
the far side, landmarks instead of early fast travel, abilities as keys with several locks and many
routes, benches as rest and map points, one look and mechanic per region; acts 1 to 3 with the
walk home as act 1. The 2.5D trial is split into an engine (`look-test/walk/engine.js`), levels as
data (`look-test/walk/levels/`, with a small `test-room` level) and the page (`look-test/walk/page.js`).

### Walk home quality pass (2.5D trial)

*Asked 2026-12-23, through the coordinator's next step for the 30-hour run: watch the walkthrough as
frame bursts against the Ori stills, fix the worst problems one at a time.*

**Built 2026-12-23, draft PR #42** (stacked on #41): Clawd 1.22 times bigger with a warm rim and a
softer halo, so he reads at dusk and isn't a blob at blue hour; trunks, rocks and grass between the
camera and Clawd thin to a screen door around him; an overhead leaf canopy frames the top of the view
in wooded regions; rounder terrace corners; denser front bushes and blades; gathered wisps on a loose
ring behind and above him, dimmer as there are more. Before/after: `review/walk-25d-q2/`.

### Act 2: the Old Oak (a key and a shortcut)

*Asked 2026-12-23, through the coordinator: build act 2 from `plans/world.md` with at least one
Dark Souls style shortcut that loops back and one Hollow Knight style ability gate, act 1 ungated.*

**Built 2026-12-23, PR #42, merged 2026-12-23** (`look-test/walk-25d.html?level=old-oak`, also
linked from act 1's ending card): from the cottage, climb the Old Oak for the **leaf glide** (hold jump
after the double jump); glide over the gorge to the cliff; go down its far side and back through the
cave under it to a lever that lowers the **drawbridge** home. The engine gained keys and locks as level
data (pickups, gates with levers, pits, an end condition, messages, the next level). `check-walk25d.js`
proves the glide is needed, the lever is reachable from the far side and nothing soft-locks.

### Act 3: the Hollow and Mirror Lake (swim and a root ladder)

*Asked 2026-12-23, through the coordinator: act 3 from `plans/world.md` with a loop-back shortcut,
the walk home ungated, and a world status in the plan.*

**Built 2026-12-23, PR #43, merged 2026-12-23 (through #45)** (`look-test/walk-25d.html?level=mirror-lake`,
offered on act 2's ending card): from the cottage with the glide, drop into the Hollow, glide to an
island in Mirror Lake for **swim** (jump presses stroke up; without it deep water puts him back),
swim under a hanging wall, climb the far shore to a high path back west, and kick down a **root
ladder** at its end. WORLD-STATUS in `plans/world.md` sums up all three acts.

### A save, an Acts menu, and the template side (2.5D trial)

*Asked 2026-12-23, through the coordinator: the three fixes from WORLD-STATUS starting with a save
between acts, an ENGINE.md, and a level select so the owner can jump to any act when he reviews.*

**Built 2026-12-23, PR #44, merged 2026-12-23 (through #45):** a save in this browser (abilities carry into every
act, opened shortcuts stay open, best run per act; `?fresh=1` plays without it); an Acts menu on Tab
(every act with its best run, testing links to play with every ability or every gate open, frame
times, a copyable report); frame times beside the fps; the engine's cliff and cave kit; an underwater
look with bubbles and a swim paddle; `look-test/walk/ENGINE.md` on adding a level, an ability, a look
and an animation.

### The 2.5D walk becomes the main page (v0.6)

*Asked 2026-12-23, 14:56 UTC, the owner's words: "make the 2.5 main branch/landing page version."
This replaces "Keep it a trial" (2026-12-21). He had just played act 1 on a computer (Brave on
Windows, Full detail, 1700 by 956: 4.2 ms a frame on average, 8.4 ms at worst).*

**Built 2026-12-23, PR #46, merged 2026-12-23:** `index.html` is the 2.5D walk in three acts
(the same page as the trial, loading `look-test/walk/`), with link previews from `docs/walk-25d.jpg`.
v0.5 moves to `v05.html`; `webgl.html` and `looks.html` now redirect there, and
`look-test/walk-25d.html` redirects to the main page, keeping its `?level=` and other settings. The
save stays (same site, same browser storage). The 2D checks (`verify.js`, `mouse-check.js`, the
poster-pass `check.js`) default to `v05.html`; `check-walk25d.js` checks `index.html`.

### One world joined at the cottage

*Asked 2026-12-23 (the owner, "whats next ? 24 hours to go", with the coordinator's plan): join acts 1 to
3 into one world with the cottage as the hub, keep the save and the Acts menu, and keep the old act links.*

**Built 2026-12-23, draft PR (branch `claude/world-hub`), not merged yet.** The main page plays the acts
as rooms of one world (`look-test/walk/world.js`): act 1's cottage is the hub; east past it is the Old Oak,
and the back gate (Down, once he has the glide) leads to the Hollow and Mirror Lake. A short fade between
rooms. The cottage door (Down) is a rest: the wisps he carries go in, the game saves, he comes back out at
blue hour; benches are rest points too. Wisps found stay found; keys and shortcuts carry, as in the acts.
The Acts menu (Tab) has the valley at the top and each act on its own below, with room links for testing;
`?level=` plays an act on its own, `?room=` and `?entry=` start the world in a room. Checked as one world by
`check-walk25d.js` (reach, soft-locks, keys before locks). Plan: `plans/world.md`.

### A map of the valley

*Asked 2026-12-23 (the 24-hour plan, milestone 2): a map drawn from the level data, Hollow Knight style:
rooms seen, where Clawd is, the bench.*

**Built 2026-12-23, draft PR (branch `claude/world-map`, after the world PR), not merged yet.** Q (or the
Map button, or the Tab menu) opens a map of the valley drawn straight from the levels: the ground, rocks, log
ledges, water and gates of every room, revealed as Clawd sees them (a bit for every two tiles, kept in the
save). It shows where he is (an orange dot with a ring), the cottage (always, as a landmark), the benches
(the one he last rested on lit), the exits and dotted lines between rooms, shortcuts shut (a red dash) or
open (teal), and the wisps found in each room. The game waits while it's open. `look-test/walk/map.js`;
`look-test/map-preview.js` draws it without a browser for reviews (`review/map/`).

### Rough pieces finished: the lake, the cave mouths, swimming, sounds

*Asked 2026-12-23 (the 24-hour plan, milestone 3): finish the rough pieces WORLD-STATUS lists.*

**Built 2026-12-23, draft PR (branch `claude/rough-art`), not merged yet.** Mirror Lake: reeds and bulrushes
along every shore, foam where water meets land, lily pads with pale glowing flowers, glints that come and go,
a moon path, and a soft water line in front of Clawd. The Old Oak's cave: rock teeth hanging at both mouths,
mossy boulders framing them, a darker throat and teal drips. Swimming: his body tips into the swim and bobs,
and his claws do a breast stroke on each press. Sound: a rush of air while gliding, lapping near water, a
muffle under it, bubbles on a stroke. Before and after videos in `review/rough-art/`.

### Act 4: the lighthouse cliffs and the wisp light

*Asked 2026-12-23 (the 24-hour plan, milestone 4, "if time remains"): the lighthouse cliffs branch from the plan.*

**Built 2026-12-23, draft PR (branch `claude/lighthouse`, after the world and map PRs), not merged yet.**
`look-test/walk/levels/lighthouse.js`, the room east of the Old Oak's far bank (`?level=lighthouse` on its own).
Up a cliff path to a cliff top with a bench, a glide over a rough sea to a headland, up the lighthouse's stairs
to the lamp for the **wisp light**: ghost paths (`needs: 'light'` on planks and blocks, an engine feature) glow
into being where there was a shimmer. A ghost bridge low over the sea is the way home and the lock; a ghost
ladder leads into a sea cave. The lighthouse's beam turns over the sea. 14 wisps. Checked like the other acts
and in the world search. Video in `review/act4/`.

### The next stretch: trust, then a loop and an ending

*Asked 2026-12-23, 22:18 and 22:22 UTC: "utilise it to plan next steps without needing my monitoring", then "Switched, go
ahead". Plan: [`plans/next-stretch.md`](plans/next-stretch.md). One draft PR (branch `claude/next-stretch`), a commit a milestone.*

**1. The real page, tested here (built 2026-12-23).** `look-test/real-page.js` runs `index.html` with all its scripts in Node on
a real WebGL2 context (ANGLE, the graphics layer Chrome uses), with key, mouse and gamepad events and a clock;
`look-test/check-real-page.js` checks fifteen addresses, input, room changes, a reload, a lost graphics context and a hidden
tab in about a minute. What it changed in the game:

- Room changes no longer freeze: the rooms next door are built in a worker while he plays and kept on the graphics card (up to
  five), so going through an exit is only the short fade. From disk (`file://`) rooms are built on the way in and kept.
- Keys: he stops when the window loses the focus, Ctrl+R and the like go to the browser, Right and D held together don't
  fight, a press shorter than a frame is a hop, nothing pressed under a menu happens when it closes. A gamepad works.
- Full screen (F). A hidden tab goes quiet. A graphics context the system takes away comes back.
- One play report for the whole valley (Tab, "Copy a play report"): frame times for every room he has walked through, the
  graphics card's own time where the browser allows it, where the worst frame was, where he fell, the save and any errors. It
  stays in the browser until he copies it.
- The page is split: `walk/draw.js` (renderer), `walk/sound.js`, `walk/input.js`, `walk/build-worker.js`, `walk/page.js`.

**2. See where you're going (built 2026-12-23).** Measured with the page's own renderer (`look-test/eye.js`):

- The camera goes ahead of a fall and hurries when he gets away from it, with a wider view on a long drop: he was at 92 to 96% of
  the picture's height on every long fall, now 83% at most, with the ground coming into view. Holding Down on firm ground looks
  over the edge (*default*).
- A pit or deep water puts him back with a short dip of the picture, where he last stood with footing on both sides, not on the lip.
- The dark trunks nearest the camera dissolve as they near the middle, so they frame the view instead of crossing it.
- Clawd at dusk: a deeper coral, a softer halo and a little shade behind him. He was hard to pick out in 33 of 105 looks along
  act 1, now in 1 of 28. The top of his shell no longer burns out to white at blue hour. The two looks themselves are unchanged.
- The Hollow, the lake and the ravine floor are teal and readable instead of near black; the earth bank has stones in it.

### A WebGL pass on the look and the animation

*Proposed 2026-11-18 (Box, `overhaul-direction-2026-11-18.md`) and held back until the Canvas 2D
look had been tried. On 2026-11-25 the owner judged v0.3 still too crude, and said it doesn't use
what Opus 5.5 can do with animation, so that condition is met.*

**Prototype built 2026-11-25 and merged in Satejp10/Clawdvania#25, but not live.** The owner
said go the same day, and on 2026-11-30 called it "a visible improvement". No rollout decision
yet. It's a separate file with v0.3's game logic untouched, polished on one screen (the title
and the first stretch of the walk) but playable to the end: `plans/webgl.md`. Judged from a
side-by-side video with v0.3 in `review/webgl-prototype/`. In it:

- **Light that lights things.** The wisps, Clawd's lantern and the cottage window light the
  ground, the trees and Clawd, and the dusk closes in around them.
- **A sky and a world that move.** Clouds drift and catch the last light; grass and trees sway,
  and the grass parts around Clawd.
- **Clawd animated properly.** Legs that step in turn instead of three flip-book frames, a body
  that bobs and leans, eyes that look at the wisps. Still pixel art unless the owner wants him
  smooth.
- **Finish:** bloom and tone mapping.

**Rolled out as v0.4 on 2026-12-14.** The owner tried it on a phone at `/webgl.html` (PR #27),
said it works, and said "replace it". It's now `index.html`; v0.3 stays at `v03.html` as a
backup, and `/webgl.html` redirects to the main page. Still open: whether Clawd stays pixel
art.

It took one session. Not yet known: its speed on real GPUs and phones (the recording machine
draws WebGL on the CPU). Open: roll it out, change it or drop it, and whether Clawd stays pixel
art.

### Breakable floors and a downward slam

*The owner's idea, 2026-11-23. On 2026-11-24 the owner kept it as an idea: a possible
mechanic, not planned.*

- Some floors crack and crumble when Clawd walks on them, but they never give way. That
  hints that something is underneath.
- A new move from the air: Clawd drives straight down, like Hollow Knight's Desolate Dive,
  and a cracked floor breaks under him to open a secret area.

Settled by the owner, 2026-11-24, for if it's ever planned. The first two rested on rules
lifted on 2026-11-30, so they're open again:

- **A slam, not a slash,** under the no-combat rule.
- **Small pockets, not a second area,** like the ravine's hollows, under the one-area rule.
- **Clawd has the move from the start,** like the double jump and the cling.

Still to settle before planning (suggestions):

- **Controls.** Down isn't used on the keyboard today, so Down in the air could trigger it.
  Phones only have left, right and jump, so they'd need a fourth button.
- **Safety.** Today every place Clawd can stand has a way home with plain jumps, and
  `tools/verify.js` checks it; a secret area would keep that or change the check on purpose.
  Broken floors come back on R and on "walk again". `tools/verify.js` has to learn the new
  move and the new tiles.

### Smaller ideas

- **Depth in the ravine.** The background moves up and down too, with roots and moss like
  the V2 poster. From the poster-pass plan.
- **Out-of-focus leaves** in the bottom corners, like the posters. From the poster-pass plan.
- **Move Clawd's start on phones.** He seemed to start under the right-arrow button on an
  emulated phone. The owner's playtest on a real phone (2026-11-25) found nothing off.
- **A third octave of wisp chimes.** Wisps 13–15 repeat the notes of 7–9. From the ravine
  plan.
- **A nudge toward the ravine** for players who never look down. Wisp 13 is the only lure.
  From the ravine plan.
- **A different sound below the ravine's lip,** such as muffled wind or a drip. From the
  ravine plan.

### Reopened 2026-11-30

These were ruled out until 2026-11-30, when the owner lifted every rule on what the game can
be and how it's built.

- **A second area** (reopened 2026-11-30). Ruled out on 2026-08-01, when the game was kept to
  a five-minute walk with one optional ravine.
- **Combat** (reopened 2026-11-30). Ruled out because the README promised "none of the
  combat".
- **Gating the walk home behind a move** (reopened 2026-11-30), like the raised wall of
  Satejp10/Clawdvania#12. Ruled out on 2026-11-16.
- **A 3D rewrite** (reopened 2026-11-30). Ruled out on 2026-11-18 as "a different game".
- **A fail state, a timer or score, or backtracking** (reopened 2026-11-30). Proposed on
  2026-08-01 and confirmed by the owner on 2026-11-24. Backtracking meant returning to earlier
  areas; a local trip like the ravine was fine.

**3. The weakest rooms, drawn properly (built 2026-12-23).**

- The sea at the lighthouse cliffs moves: waves, a horizon, the moon's path on it, foam and spray on the rocks, sea stacks,
  gulls, a splash when he falls in. The lighthouse has a door, lit windows, stone landings with rails, a lamp behind glass and
  a beam that sweeps the night. The keeper's cottage and a dinghy stand on the headland.
- Ghost paths are light: a bright tread with a glow under it that ripples where he stands, motes rising off it, and motes that
  come and go where one waits for the wisp light. They were flat teal boxes.
- Mirror Lake mirrors: what stands over the water shows in it. Fish that dart away from him, light rippling over the bed.
- The Hollow has its own trees: great glowing mushrooms, teal and violet.
- Cliffs, caves and overhangs are layered, cracked rock with ferns in it (they were blocks of lumps).
- The glow round bright things is a proper blur now. It used to be made of faint copies of whatever was bright, which showed as
  streaks and doubles near the moon, the ghost paths and Clawd.

**4. The loop: the Undertow and the wisp dash (built 2026-12-23).** A fifth room, `walk/levels/undertow.js`, act 5:

- The caves under the valley, from Mirror Lake's far shore to the sea cave under the lighthouse. The valley is a ring now, where
  every branch used to be a dead end. It needs both later keys: swimming for a drowned passage, the wisp light for a ghost path
  over a dark lake with glow worms on its roof.
- **The wisp dash** (X, C or Shift; X or a right shoulder button on a gamepad; the middle mouse button): a straight burst of 3 to
  4 tiles, once in the air until he touches ground, a wall or water. It waits in a side hall past the dark.
- **Veils**: curtains of dark that stop him and part for the dash. The first bars the way out of the hall where he finds it.
- A climb of 44 tiles up a shaft beside a waterfall, with a bench at its foot, to an iron grate. Its bolt is on the caves' side;
  drawn back, the grate is open from the lighthouse too.
- 16 wisps (74 in the valley). The map, the Acts menu and the play report know the room.
- *Default:* the dash cannot hurt anything and nothing here fights. Combat is still the owner's to decide.

**5. Reasons to go back (built 2026-12-23).** 26 more wisps (100 in the valley), all of them in rooms he already knows, each
behind something that room had no use for before:

- **The walk home** (7): a cave off the ravine's floor behind a veil, with crystals and a pool of light; a ghost path up over
  the meadow into the last of the sun; a rising wind at the overlook that lifts a glide to a rock in the sky.
- **The Old Oak** (6): ghost paths through the crown and off the high rock; a barrow on the far bank behind a veil.
- **The Hollow and Mirror Lake** (8): two springy mushroom caps that throw him up; a window in the hanging wall behind a veil,
  with a sill to stand on; a ghost path over the high path toward the moon.
- **The lighthouse** (5): wind by the keeper's cottage, ghost steps onto the lamp's roof, one low over the sea.
- New in the engine: rising **winds** (`winds`) and **springy caps** (`bounces`). A level played on its own from the Acts menu
  still counts only the wisps its own keys reach (`own`).

**6. What the wisps are for (built 2026-12-23).**

- Every wisp he brings home becomes a light in **the garden** round the cottage: in the grass, along the fence, on strings
  between the trees, in a tree's crown. The rest card says how many are there.
- **The ending.** With every light home, he sits on the bench above the valley: the lights rise from the garden one after the
  other, cross the sky and settle as Clawd himself, a constellation of a hundred. Then a last card with his time. The figure
  stays in the sky of every open room.
- **After it** the valley is at dusk, and each rest at the cottage turns it to blue hour and back, so every room can be seen in
  the painted dusk too. (Neither look changed.) The look buttons still win over it.
- The title knows where he is: "to carry on" when there is a save, and the hour the valley is in.
- *Default:* the ending needs all 100. So that the last few aren't a chore, the map shows where the wisps still out there are once
  75 are home (in the parts he has seen). The map also got a colour for each room, and rooms no longer lie over each other on it.

**7. The whole valley, played through (built 2026-12-23).**

- `look-test/playthrough.js` plays the whole game on the real page by key presses, from a fresh save to the ending: 22 room
  visits, 100 wisps, five rests, 8 minutes of a machine's play. It can film any part of it.
- **Clawd's own light counts the wisps he carries**, and stops growing at twelve. It used to count every wisp ever found, so
  the further a player got, the more he turned into a white blob on neon grass (live since the rooms were joined).
- The wisp chime climbs the scale and comes back down, however many he has (it stuck on the top note after sixteen). The ending
  has its own sound: a small bell for the lights as they rise, then a slow chord.
- The Acts menu, the README and the page's own note know five acts, 100 wisps and the ending. The play report starts afresh
  (v0.8), so old numbers don't mix with the new rooms.
- **It keeps up on slower graphics cards**: when frames stay slow the picture gets a little coarser, no further than it has to,
  instead of the game getting slower. The play report says so when it happens.
- Whatever stands in front of Clawd thins around him now, leaves and bushes too (he was lost in the oak's crown).

### The cottage and garden, designed in Blender

*Asked by the owner on 2026-12-24: "Try the cottage" (a picture made in Blender beside the game's), then "Bring it in".*

**Built 2026-12-24 (v0.9), in review as a draft PR.** The hub's cottage and garden follow the Blender design:

- **The cottage:** a crooked shingled roof with moss and ferns, a front gable with a round attic window, a wide stable door under a
  stone arch, a warm room behind it with shelves of wisp jars, window boxes, a stone chimney, firewood under a lean-to. The lower
  half of the door swings open when he goes in, and shuts behind him.
- **The garden:** flower beds with bell flowers that glow, a pond with lilies, a beehive, a stone lantern, a rose arch with a gate
  over the way down to the Hollow, a trodden path to the door, and an old tree over the roof.
- **The 100 lights** for the wisps he brings home have places in it: in the grass and on the posts, over the rose arch, on strings
  from the roof, and in the jars hanging from the old tree.
- **The valley behind:** hills, woods and a river under the sun or the moon, in place of the two rock ridges.
- Shade and lamp light are worked out ahead, so the lamps and windows light the walls and the grass round them at no cost per frame.
- The door, the bench, the ground he walks on, the exits and every wisp in the walk are where they were.
- How to change it: `tools/cottage-blender/README.md` (shapes) and `look-test/walk/levels/cottage.js` (what stands where).
