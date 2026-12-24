<p align="center">
  <a href="https://satejp10.github.io/Clawdvania/">
    <img src="Resources/Clawdvania_Poster_V3_Wisps.png" width="480" alt="Clawdvania poster — a walk home at dusk: Clawd the orange pixel crab on a grassy hill at twilight, a trail of glowing wisps leading up to a lit cottage on the far hill.">
  </a>
</p>

# Clawdvania

### ▶ [**Play it in your browser**](https://satejp10.github.io/Clawdvania/)

No install, no build step, nothing to download: it runs in the browser from plain HTML and JavaScript.

[![Clawdvania in 2.5D — Clawd in the dusk meadow, under two leafy trees and a light shaft](docs/walk-25d.jpg)](https://satejp10.github.io/Clawdvania/)

Clawd the crab walks home at dusk, in 2.5D with real 3D light, in the spirit of *Ori*, through a small valley laid out after the level design of *Dark Souls* and *Hollow Knight*: each place gives Clawd a new ability that opens a new way, and a shortcut back home.

The main page plays the five acts as **one valley that joins up into a ring**: walk home through act 1, go in and rest, then head east past the cottage to the Old Oak and the lighthouse cliffs, or down the back path to the Hollow, Mirror Lake and the caves under the sea. There are **100 wisps** in it, and each new ability opens something in the places you already know. Every wisp you bring home lights the garden, and bringing them all home is the ending. What you find, open and collect stays found, and the cottage door and the benches are where you rest. Each act can still be played on its own:

- **[Act 1: the walk home](https://satejp10.github.io/Clawdvania/?level=walk-home)**: the meadow, the grove, an optional ravine, a lantern path into blue hour, the bench and the cottage.
- **[Act 2: the Old Oak](https://satejp10.github.io/Clawdvania/?level=old-oak)**: climb the oak for the leaf glide, cross the gorge, and lower the drawbridge home.
- **[Act 3: the Hollow and Mirror Lake](https://satejp10.github.io/Clawdvania/?level=mirror-lake)**: glide to an island to learn to swim, swim under the rock wall, and drop the root ladder home.
- **[Act 4: the lighthouse cliffs](https://satejp10.github.io/Clawdvania/?level=lighthouse)**: glide over the sea to the old lighthouse, take the lamp's spark, and walk home on the ghost bridge it shows.
- **[Act 5: the Undertow](https://satejp10.github.io/Clawdvania/?level=undertow)**: the caves under the valley, a drowned passage, a dark lake, the wisp dash, and a long climb to a grate under the lighthouse.

Arrows or A and D move, Space jumps (again in the air for the double jump), hold into a wall to cling, X or Shift is the wisp dash once you have found it, Down drops through a bridge, sits on a bench, and goes through a door or the back gate. Press **Q** for the map of the valley, **Tab** for the Acts menu: the valley, or any act on its own; your abilities, opened shortcuts and wisps are kept in the browser. Built for a computer for now, and still untested on phones. The code is in [`look-test/walk/`](look-test/walk/), and [`ENGINE.md`](look-test/walk/ENGINE.md) says how to add a level, an ability, a look or an animation.

## The 2D version (v0.5)

▶ [**Play v0.5**](https://satejp10.github.io/Clawdvania/v05.html), the game as it was before the 2.5D walk took the main page.

[![Clawdvania v0.5 — the title screen, dusk over the autumn hills](docs/screenshot.png)](https://satejp10.github.io/Clawdvania/v05.html)

**A five-minute walk home at dusk**, starring **Clawd**, the orange pixel-crab. Cross the autumn hills as the light fades, gather the wisps that drift along the way (they'll orbit you and light your path), rest on the bench at the overlook, and make it to the cottage before dark. Inspired by the quiet moments of *Ori* and *Hollow Knight*. There's no combat: the walk is all atmosphere.

**How it's built:** one self-contained `v05.html`, vanilla JS drawing the world with WebGL2 (real light from the wisps and Clawd's glow, bloom and tone mapping) and the text with Canvas 2D, with no engine, build step or asset files. The world is entirely procedural. Open the file in a browser and play. The earlier Canvas 2D version, v0.3, is kept at [`v03.html`](https://satejp10.github.io/Clawdvania/v03.html) for browsers without WebGL2. Since v0.5 the walk changes look as you go: painted dusk on the hills, blue hour near the cottage and thick oil down in the ravine (press **L** to switch by hand). v0.4, with its single look, is kept at [`v04.html`](https://satejp10.github.io/Clawdvania/v04.html).

**Look:** a painterly *Autumn Dusk* atmosphere (an indigo sky with an amber glow on the horizon where the sun has just set, three ranges of parallax hills and trees, the lit cottage waiting on the far hill from the very first screen, drifting leaves, soft turf) rendered smooth at the screen's own resolution, up to 2× (HiDPI/`devicePixelRatio`-aware, so it's sharp, not pixelated). Clawd himself stays crisp pixel art as a deliberate contrast, drawn at a whole number of screen pixels per sprite pixel so his pixels stay even as he moves.

### Controls

| Key | Action |
|---|---|
| Arrows / A D | Move |
| Space / W / Up | Jump (tap = short hop, hold = full jump) |
| Jump again in mid-air | **Double jump** — one extra beat, given back by landing or catching a wall |
| Hold direction into a wall | **Cling** — hang on, slide slowly |
| Jump while clinging | Kick off the wall |
| R | Restart the walk — back to spawn, wisps returned to where you found them, ending re-armed |
| M | Mute audio |
| L | Switch the look: Auto (it follows the walk), then painted dusk, blue hour and thick oil |
| ` (backtick) | Debug overlay (pos, vel, coyote/buffer/air-jump/wall timers, FPS) |

**Clinging** works like Hollow Knight's Mantis Claw: in the air, hold the direction *into* a
wall and Clawd hooks on and slides down slowly. Keep holding to stay on — let go of that
direction and he drops. Jump while hanging and he kicks off the other way; hold the direction
again on the way back and you can work your way up a wall a kick at a time. He only grabs on
the way *down*, so jumping straight up a wall you're already pressed against gives you the
full jump rather than sticking you to it.

**The double jump** is one extra beat in the air, lighter than a standing jump and with its own
sound and a ring of kicked-out air underfoot. It's set rather than added to your speed, so a late
press still lifts you — and the best time to use it is right at the top of the first jump, which
takes a 49px hop to **85px**. You get it back by landing *or* by catching a wall, so a
cling-and-kick chain never strands you without one.

There are **15 wisps** on the way home. Two are somewhere you'd only look if you were curious, and three are down the ravine under the third ditch: one for anybody, one for the double jump and one for the cling. Standing still in the right spot opens a view.

**Mouse:** the whole walk plays with a mouse alone. Hold the **left button** and Clawd walks
toward the pointer, slowing to a stop under it. The **right button** (or the middle one) is
jump: tap for a hop, hold for a full jump, press again in the air for the double jump. Hold the
left button with the pointer past a wall while you're in the air to cling. A click starts the
walk, and after the ending a click starts it again. Restart (R) and mute (M) are still keys.

**Mobile:** on-screen arrows + jump button appear automatically on touch devices (variable jump height works there too). The game plays in landscape — portrait shows a rotate prompt.

### Feel

All movement constants live in the `TUNING` object at the top of `v05.html`: run acceleration, jump apex/time, asymmetric gravity, variable jump height, **100ms coyote time**, **120ms jump buffer**, camera lerp/deadzone/lookahead. The cling has its own block — slide speed, kick-off push, a **130ms** input lock after a kick-off so you actually clear the wall, and **90ms of wall coyote** so sliding past the end of a wall doesn't cost you the jump. The double jump is two more: how many air jumps you get between wall/ground touches, and how strong the second beat is against the first. Fixed-timestep simulation at 60Hz.

The gaps in the ground are **ditches, not pits**: the first two bottom out in earth two tiles down, so step in and hop out, or cling your way up the side. The third opens into a ravine with ledges to climb back out by, and nothing down there can trap you.

## Status

**Version 0.6** (2026-12-23): the 2.5D walk in three acts is the main page. **v0.5** (the 2D WebGL game in three looks) is kept at `v05.html`, v0.4 at `v04.html` and v0.3 (Canvas 2D) at `v03.html`.

The 2D walk home is complete: title, wisps, an optional ravine, deepening dusk, bench vista, an ending where Clawd steps inside and the walk can start over, and fully synthesized audio (wind, footsteps, pentatonic chimes, an ending swell), all in one file with zero assets. Feel-tuning continues; whatever comes after the walk comes later.

## License

All rights reserved. See [`LICENSE`](LICENSE).
