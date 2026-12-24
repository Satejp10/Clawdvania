# The cottage and its garden, in Blender

The design of the hub's cottage, and the script that turns it into the game's shapes. The game doesn't need any of this to run;
it loads `look-test/walk/levels/cottage-model.js`, which `export_game.py` writes.

The layout is the game's: 1 unit = 1 tile, X = the game's x - 290, Z = the game's y - 10, Y = minus the game's z.

## Change the cottage in the game

1. Python 3.13 with `pip install bpy==5.2.*` (it brings numpy), in a venv.
2. Change the design in `house.py` or `garden.py`.
3. `cd tools/cottage-blender && python export_game.py ../../look-test/walk/levels/cottage-model.js` (about 40 seconds on 4 cores).
4. `node look-test/check-walk25d.js`, and look at it in both hours: the Debug menu has a button for painted dusk and one for blue hour.

What stands where in the game (plants, crowns, pond, path, valley, the 100 wisp places, the door that opens) is in
`look-test/walk/levels/cottage.js`, in plain JavaScript. Changing that needs no Blender.

## The picture it started from

- `python cottage.py out.blend blue` (or `dusk`) builds the full scene, 29.6 million triangles, in about 15 seconds.
- `python shot.py out.blend prefix_ 2560 1440 72 1 final=1` renders it (width, height, samples, camera). Camera 1 is the picture,
  2 is the game's camera, 3 is the close-up of the door. `python count.py out.blend` counts triangles.

## Files

- `export_game.py`: runs the design with fewer sides on round things and no plants, drops every triangle the game's camera can
  never see, works out for each point how open it is to the sky (kept in its colour) and how much warm lamp light reaches it (kept
  beside its material), and packs it all as text.
- `house.py`: roof, walls, door, windows, room, chimney, firewood, ivy. `garden.py`: ground, grass, flowers, fence, gate, pond,
  trees, wisps, valley. `base.py`: materials, the tree builder, plants by name.
- `lib.py`, `mats.py`, `plan.py`, `props.py`, `growth.py`, `common.py`, `shot.py`: shared building blocks.
