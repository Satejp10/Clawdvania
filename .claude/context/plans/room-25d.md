# The 2.5D room trial (2026-12-22)

A trial, not a plan for the game. The owner said the live game (v0.5) and the first 2.5D trial
(`look-test/25d.html`) don't feel different enough from flat 2D, and shared a Swordigo clip
(Touch Foo, iOS) to show what he means by 2.5D. Swordigo is only the reference for depth and
camera; none of its art, characters or levels is used.

## What the clip shows, and what this room copies

Read from stills and 6 fps bursts of the clip (`references/swordigo/` in the project folder):

- **A camera above and in front, tilted down.** Tops of blocks show as lit bands, front faces
  are darker. The first 2.5D trial looked straight in, so tops never showed; that's the main
  reason it read as flat. Here: perspective camera 19.5 units out, 4.6 above Clawd's line,
  tilted down about 13 degrees, 38 degree field of view.
- **A deep walkway.** Clawd walks near the front edge of a floor that runs back 6.6 units
  (z from -5.2 to 1.4); a lower back terrace sits behind it.
- **Rows of pillars at real depth.** A colonnade with lintels and hanging lanterns stands on the
  back of the walkway, a taller row further back, and dark pillars and a beam stand between the
  camera and Clawd. As the camera pans they slide past at different speeds.
- **Hard light and a pool of light.** A low key light from the upper left and in front, a
  2048 shadow map with soft edges, and a pool of light around Clawd that lets the rest fall
  toward dark (`uPool`).
- **Foreground goes near black**, with a thin rim, as in the clip.
- **The camera follows smoothly**, leads in the facing direction, rises with the ground and only
  partly with jumps, so Clawd sits low with sky above.

## The room

Start on the left, end at the cottage, about 84 tiles: a step and a floating slab, a ruin
tower, a wooden beam, a dip with plank bridges, a rising path, a second slab, then the meadow
and the cottage. Seven wisps. Painted dusk on the walk out turns into blue hour between x 48 and
64 (Satej's 2.5D pick on 2026-12-21: painted dusk on the surface, blue hour near home). L or the
buttons force one look.

Movement is the game's `TUNING` in tiles: run, coyote time, jump buffer, hop or full jump,
double jump, wall cling and kick. Fixed 60 Hz simulation, drawing in between. Controls: keys,
the on-screen touch buttons, and the v0.5 mouse scheme (hold left to walk to the pointer, right
or middle to jump). Falling below the room puts Clawd back where he last stood.

## How it's built and rendered

One self-contained page. The engine (between `/*ENGINE-START*/` and `/*ENGINE-END*/`) holds the
level, the movement, the meshes (blocks, grass blades, props, a 3D Clawd rebuilt each frame,
glow sprites), each frame's uniforms and the GLSL ES 3.00 shaders. The page draws a shadow pass,
the sky, the world, the glows, and one post pass (edge smoothing, soft bloom, grade, grain,
vignette). The paint pass of the first trial is left out so the blocks read.

    node look-test/check-room25d.js                         # runs the page script with a fake WebGL2
    node look-test/render-room25d.js check                  # plays the scripted run, prints positions
    pip install moderngl numpy pillow
    DUR=13 xvfb-run -a python3 look-test/render-room25d.py video auto
    xvfb-run -a python3 look-test/render-room25d.py stills dusk 3,4.3,9

Output in `.claude/context/review/room-25d/`: `auto.mp4` (the scripted run, 13 s),
stills in each look, and `compare-v05.jpg` (the owner's v0.5 screenshot beside this room).

## Not yet known

- The page hasn't been seen running in a browser: none runs where it was built. The video comes
  from the page's own engine and shaders through desktop OpenGL (Mesa's software renderer), so
  it shows what the page should draw, but a WebGL2 difference could still stop it.
- Speed on a phone. Frames take about 0.12 s each on one CPU core in software. The shadow map
  and the stone shader are the heavy parts; "Light" halves the shadow map and caps the size.
- How the feel compares with the live game in the hand: the camera numbers and the light pool
  are first guesses.
