# The 2.5D walk home (plan, 2026-12-23)

Asked by the owner on 2026-12-23: plan and build for about 30 hours without stopping for review;
build for a computer browser first (phones get adapted or dropped later). Direction from his
picks: the Ori-style grove (`look-test/grove-25d.html`, PR #40) and its walk from painted dusk
into blue hour. 2.5D stays a trial, so this is a new page, **`look-test/walk-25d.html`**;
`index.html` (v0.5) is not touched. Everything marked *default* below is a call I made that he
can change in one line.

## The route (x in tiles, about 300 long; nothing gates the walk home)

| x | Beat | What's there |
|---|---|---|
| 0–63 | **Dusk meadow** | Open, rolling grass and wildflowers, a few lone trees, the low sun in the haze. Title card here; three wisps. |
| 64–147 | **The grove** | The grove trial as it is (shifted along), seven wisps. |
| 148–181 | **The ravine** | A log bridge with a two-tile break across a 13-tile-deep gorge. Dropping in is optional: a lure wisp hangs below the break, three more inside, glowing mushrooms, and floating mossy rocks as steps back up to the bridge. |
| 182–251 | **Blue-hour path** | A gentle climb in steps; dusk turns to blue hour (x 185 to 235). Stone lanterns light up as Clawd passes, a spark flying to each from his wisps. Two wisps, one on an optional high rock. |
| 252–271 | **Bench overlook** | A high flat with a bench. Stop on it (or press Down) and Clawd sits with his back to you, and the camera pulls back over a valley with a river and the moon. Any move gets him up. |
| 272–299 | **Cottage** | Down a step to the cottage with lit windows. Reaching the door ends the walk: Clawd walks in, his wisps fly to the windows, ending card. |

16 wisps in all; collected ones orbit Clawd and add their light (*default*).

## Controls

Keys: arrows or A/D move, Space/W/Up jump (again in the air for the double jump), hold into a
wall in the air to cling and jump to kick off, Down/S drops through the log bridges or sits on
the bench. M mutes, L cycles the looks, R restarts. Mouse: hold left to walk to the pointer,
right or middle to jump (the v0.5 scheme). Touch: the on-screen buttons. Any key or click
starts from the title card.

## Movement and camera

- Movement is the game's `TUNING` in tiles, unchanged: fixed 60 Hz step, derived jump physics
  (apex 3.25 tiles in 0.32 s), coyote, buffer, hop or full jump, double jump, cling and kick.
  New: dropping through planks (Down).
- Camera *defaults*: follows with a lead in the facing direction; rises about half as much as a
  jump (more once Clawd is well above his last footing), dives with him into the ravine and
  tilts down there; pulls back and up at the bench; pushes in slowly at the cottage door; a
  wide establishing shot on the title card that eases in when the walk starts.

## Clawd's animation (3D, procedural, driven by the 60 Hz state)

Idle breathing, blinks and glances; a smooth turn when he changes direction (through a front
view); a scuttle with alternating legs that plant (feet stay put when slow) and claws pumping;
a squash before take-off and a stretch on the way up; at the apex legs spread and claws up;
falling legs reach down; landing squash scaled by speed with a springy recovery; a flip on the
double jump; legs gripping on a wall cling; sitting on the bench, legs swinging; walking in at
the door.

## Light: dusk turning into blue hour

The grove's two looks (`LOOKS.dusk`, `LOOKS.blue`) blend by x: dusk on the meadow, grove and
ravine; blue hour from about x 185 to 235 and after. The ravine floor is darker, with
mushrooms glowing. L or `?look=` force one look, as before.

## Life and sound

Wisps, fireflies, motes in the light shafts, wind in grass and leaves (with gusts), chimney
smoke at the cottage. Sound is generated with Web Audio, nothing loaded: wind, birds at dusk
and crickets at blue hour, steps, jump, land, wisp chimes rising in pitch, lantern hums, an
ending chord. It starts on the first key or click (browsers require that).

## How it's built

- Split after the owner's ask on 2026-12-23 to treat this as a skeleton (see `world.md`):
  `look-test/walk/engine.js` (everything that isn't a particular level), `look-test/walk/levels/`
  (`walk-home.js`, this walk, as data plus a few hooks; `test-room.js`, a small room for moves and
  animation, `?level=test-room`), and `look-test/walk/page.js` (WebGL2 player, input, sound, cards).
  `walk-25d.html` only loads them, and still runs from `file://`.
- The world is built once and cut into chunks of 16 tiles with bounding boxes; only chunks in view
  (and in the shadow map's view) are drawn, so the longer route costs about what the grove did per
  frame (about 230k of 690k triangles drawn on Full).
- `look-test/check-walk25d.js` (plain Node): runs the page with a fake page, WebGL2 and Web Audio for
  eight addresses; searches what Clawd can reach with the engine's own `step()` (every wisp, the bench,
  the door), checks for soft-locks, repeats the search at 85% jump and run, and plays the scripted run.
- Videos: `look-test/render-walk25d.js` (plans the scripted run with the same search, `plan`) and
  `render-walk25d.py`, which draws the page's own shaders with the system's OpenGL through a small
  ctypes layer (`glx.py`), so no extra package is needed. `CROP=640x400` follows Clawd for close-ups.

## Order of work (one branch, one draft PR, pushed after each step)

1. This plan.
2. Clawd playable on the new route: level, chunks, drop-through, camera, title and ending states.
3. Clawd's animation.
4. The route's art: meadow, ravine, path and lanterns, overlook, cottage.
5. Life and sound; walkthrough and before/after videos.
6. Merging to the live site waits for the owner's yes.

## Not known until someone plays it

Nobody will have seen it in a real browser: no browser runs where it's built. The videos come
from the page's own engine and shaders through desktop OpenGL in software. Phone speed is not a
target for now.
