# The 2.5D grove trial (2026-12-22)

A trial, not a plan for the game. After the room trial (`room-25d.html`, PR #38) the owner said
it took too much of Swordigo's lighting and atmosphere and asked for something more visually
pleasing, and shared an Ori and the Will of the Wisps clip. Ori is a reference for light,
atmosphere and shapes only; none of its art, characters or levels is used, and none of its
footage is in this repo (the comparison with an Ori frame lives in the project folder).

## What the clip shows (read from 6 fps bursts)

- Light from behind: a low sun or moon glowing through gaps in the trees, so trunks and leaves
  are rimmed and leaves and grass glow where the light comes through.
- Coloured haze: far trees fade into warm orange at sunset and saturated blue at night.
- Big rounded organic shapes: thick trunks with root flares, puffy canopies, mossy mounds, no
  hard blocks.
- Depth blur: the dark foreground frame and the far distance are soft; the character's plane is
  sharp.
- The character as a light: soft bloom, a trail, and moss lighting up around it. Fireflies.
- Shadows are soft and lifted, never near black, except the foreground frame.

## What changed from the room trial

Same level, movement, controls, camera (tilted down about 11 degrees) and depth layout. Changed:

- **Shapes:** the walkway is a heightfield of grass and moss with rounded corners and soft
  mounds away from Clawd's line (so his feet stay on the tile tops), and a dark earth bank in
  front with hanging roots. Pillars became trees: bent, tapering trunks with root flares,
  branches, puffy leaf clumps and vines. Slabs became floating mossy rocks, planks mossy logs.
  Mushrooms, mossy rocks and thick grass along the walkway.
- **Light:** the key light comes from behind and above (it was from the front), with a soft
  8-tap shadow map, a warm or cool front fill, backlit glow through leaves and grass, rim light,
  and haze that brightens toward the sun or moon. The near-black pool around Clawd is now a
  gentle brightening.
- **Post:** depth blur from the depth buffer (near foreground and far distance), a tight and a
  wide bloom, lifted shadows, more saturation.
- **Effects:** light shafts through the canopy, a trail behind Clawd, 90 fireflies and motes
  (gold at dusk, green-cyan at night), glowing mushroom caps at night.
- Looks: painted dusk on the walk out, blue hour near home, as before.

Built with the same tools as the room trial, pointed at this page:

    PAGE=grove-25d.html node look-test/check-room25d.js
    PAGE=grove-25d.html DUR=13 xvfb-run -a python3 look-test/render-room25d.py video auto

Output in `.claude/context/review/grove-25d/`: `auto.mp4`, stills in each look, and
`side-by-side.mp4` (the room trial and this grove, same run).

## Not yet known

- Not seen in a real browser; the video comes from the page's own shaders through desktop OpenGL.
- Phone speed: this page is heavier than the room trial (about 0.21 s a frame in software here,
  against 0.12). "Light" turns off the depth blur and halves the shadow map.
- Ori's detail (painted leaf cards, textured bark, dense layered grass) is far beyond this; here
  the shapes are clean and low-poly. If the direction is right, detail is the next step.
