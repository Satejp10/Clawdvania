# The 2.5D look trial (2026-12-17)

A trial, not a plan for the game. The owner remembered Swordigo (Touch Foo, an iOS game)
and asked whether Clawdvania could try that kind of 2.5D: a world built from 3D models, seen
side-on, where you still only move left, right, up and down. Swordigo is only the idea here;
none of its art, names or levels is used.

- Page: `look-test/25d.html` (self-contained, WebGL2). Keys 1 to 4 switch looks, space pauses,
  arrows step, a scrubber, and a detail switch (Full, or Light for phones). `?look=A|N|O|T` and
  `?q=low` start there.
- Videos and stills: `.claude/context/review/look-test-25d/` (`A.mp4`, `N.mp4`, `O.mp4`,
  `T.mp4`, stills at 2, 5 and 7.5 s, `compare.jpg`, `grid.mp4`).
- `look-test/index.html` and `looks.html` are untouched.

## The shot

The same 8 seconds as the look test (`plans/look-test.md`), with the same timing code: Clawd
walks the lower root ledge, jumps to the far wall, clings and slides, wall-kicks, double-jumps
onto the upper ledge, takes the wisp and lights up while the camera rises to the cottage.

What changed is that the ravine is now real geometry:

- **Camera:** a perspective camera 12 units in front of Clawd's path, looking straight in. It
  pans with the same moves as before; it never turns, so play stays side-on.
- **Depth:** each flat layer of the look test became a depth (parallax p maps to z = 12(1 − 1/p)).
  The walls narrow into the distance, so the gap and the far valley come from perspective, not
  from layers.
- **Models:** the canyon walls and the two root ledges are one signed-distance shape turned into
  a mesh (surface nets, about 150k triangles), with moss on top faces and dangling roots. The
  mesa with the cottage, the valley rows, the rim trees and the foreground leaves are meshes
  too. Clawd is a small 3D model (box body with eyes, arms and bending legs) rebuilt each frame
  from the shot's pose; he turns slightly toward his direction of travel.
- **Light:** a low sun from behind the gap, rim light, sky and ground ambient, and up to 16 point
  lights from the shot (Clawd's glow, the wisps, the window). Wisps, leaves, dust and light
  shafts are camera-facing sprites in depth.

## The four looks

- **A, painted dusk** and **N, blue hour:** the palettes from the look test on the 3D scene, then
  a paint pass (Kuwahara brush blur, daubs, warm soft light, grain, vignette).
- **O, thick oil:** the oil palette, then strokes smeared along the image's flow and a raised
  bristle emboss.
- **T, toon outline (new):** three bands of light and ink outlines from depth and colour edges.
  Picked as the fourth because it's how most 2.5D phone games of that era were drawn, it shows
  the 3D models most plainly, and it's the cheapest of the four to run on a phone.

## How it's built and rendered

The engine (between `/*ENGINE-START*/` and `/*ENGINE-END*/` in `25d.html`) makes all geometry,
each frame's uniforms and the draw list, and holds the GLSL ES 3.00 shaders. The page draws
them with WebGL2. `look-test/render-25d.js` runs the same engine in Node and
`look-test/render-25d.py` compiles the same shaders with OpenGL (moderngl; Mesa's software
renderer when there's no GPU) to make the videos:

    pip install moderngl numpy pillow
    xvfb-run -a python3 look-test/render-25d.py all

## Fix after merging (2026-12-21)

On the live site the page never left "Building the ravine…". The first lines of the page script
read `?look=` from the address and checked it with `'ANOT'.includes(...)`. With no `?look=`, that
check was on an empty string, which every string includes, so the script went on to read the
missing value and threw before anything was built. The videos were fine because they don't run
that part of the page. Fixed to accept exactly one letter, and the page now shows any error on
screen instead of the loading message. `node look-test/check-25d.js` runs the whole page script
in Node against a fake page and a fake WebGL2 for several start-up addresses; it catches errors
like this one, but it can't check the shaders or the picture.

## Not yet known

- The page hasn't been seen running in a browser: none could run where it was built. The videos
  come from the page's own engine and shaders through desktop OpenGL, so they show what the
  page should draw, but a WebGL2 bug could still keep it from running.
- Speed on a phone. Building the ravine takes about 3.5 s on one desktop core (less on Light).
  The paint passes are the heavy part.
- How the toon look and the 3D Clawd would sit with the rest of the game, and whether 2.5D is
  worth a rewrite at all. This is a trial to look at, nothing more.
