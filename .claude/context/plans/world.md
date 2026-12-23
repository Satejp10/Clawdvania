# Clawdvania as a world: level design and the game's skeleton (2026-12-23)

Asked by the owner on 2026-12-23: "should we plan levels? if so then take a look at the level design of
dark souls 1, hollow knight etc." and "this can be used as a skeleton/template for a proper game in future
and not just a cute clawd mascot demo." This page answers both. The walk home
(`plans/walk-25d.md`) is the first slice of the world described here. Everything below is a proposal;
calls marked *default* are mine and can change in one line.

## What the two games do (sources at the end)

**Dark Souls 1**
- One hub, Firelink Shrine, that early areas branch from and that the world keeps looping back to:
  the elevator from the Undead Parish lands you back at Firelink.
- Shortcuts you open from the far side (one-way doors, ladders, lifts) turn a long route into a short
  one, so the world shrinks as you learn it.
- No map: landmarks and memory do the navigating; bonfires are the fixed points.
- Several branches can be done in any order (the four Lord Souls).
- What critics name as its weak spots: the route to the second bell is hard to find, and warping
  between bonfires after Anor Londo makes the second half feel like separate levels and the
  interconnection pointless.

**Hollow Knight**
- A hub town (Dirtmouth) over a central zone (Forgotten Crossroads) that connects to most others.
- Abilities as keys: an early linear chain (Vengeful Spirit, Mothwing Cloak, Mantis Claw), then the world
  opens and several abilities can come in any order. Several "critical locks" instead of one, so a player
  is rarely stuck; sequence breaks were left in on purpose ("leave it in, unless there's a specific reason
  not to").
- Many routes to most places (the City of Tears can be reached four ways).
- A map you earn: a mapmaker sells rough maps, a quill fills them in, and the map updates when you rest
  on a bench; a charm shows where you are.
- Every zone has its own colour, creatures and one mechanic (bounce mushrooms, crystal lasers); teaser
  rooms in the hub show motifs from zones ahead.
- Team Cherry's process: the world's shape first, then abilities along a route through it; rooms blocked
  out in plain black tiles and checked for reachability before any art; areas split, merged or cut
  (Bone Forest) when the map got too big.
- Weak spots named by the same analysis: the corpse run discourages exploring after a death; the true
  ending is hard to find.

## What Clawdvania takes

1. **Home is the hub.** The cottage is the Firelink of this world: every region loops back to it, and
   the first slice ends there. Later the cottage holds the map table, the wisp jar and the bed (a save).
2. **Shortcuts opened from the far side.** Each region has one: a root lift from the ravine floor up to
   the meadow, a ladder from the overlook down to the cottage garden, a cellar door into the caves. Seen
   closed first (a teaser), opened from beyond.
3. **Landmarks visible from afar instead of early fast travel.** The cottage's smoke and lit windows from
   the overlook, the Old Oak over the grove, the lighthouse on the far cliffs. *Default:* no warping in
   the first act; if added later, only between benches, and late, so the loops keep their worth.
4. **Abilities as keys, several locks, many routes.** Clawd's abilities so far: run, jump, double jump,
   wall cling and kick, drop through bridges. Future keys (*default* list): wisp dash, leaf glide, swim,
   wisp light (reveals hidden paths in the dark caves). Two routes into most regions; sequence breaks kept
   unless they soft-lock.
5. **Benches are rest points and map points**, as in both games: sitting fills in the map and saves.
   The first slice has the bench; sitting already exists.
6. **One look, one creature set and one mechanic per region**, blended where regions meet (the walk's
   dusk to blue hour is that idea). Teasers of later regions in early ones (the root door in the ravine).
7. **Block out first, then check, then art.** The tools exist: levels are data, `check-walk25d.js`
   proves every place is reachable and nothing soft-locks before any art goes in.
8. **Not taken (for now):** combat and the corpse run. No combat stays the owner's current choice (lifted
   as a rule on 2026-11-30, so open later); without death there's nothing to lose by exploring.

## The world (first draft, *default*)

```
                         [Old Oak canopy]  (cling + double jump; zipline to the overlook)
                                |
 [Duskmeadow] -- [The Grove] -- [Ravine] -- [Bluepath] -- [Overlook] -- [HOME: cottage] -- [Lighthouse cliffs]
   start          first wisps     |  root lift back to the meadow          |  ladder down       (glide)
                                  |                                        |
                             [The Hollow: teal fungus caves] -------- cellar door
                                  |  (wisp light)
                             [Mirror Lake]  (swim)
```

- Act 1, the walk home (built in this PR): meadow, grove, ravine pocket, blue-hour path, overlook,
  cottage. Teaches every move, ends at the hub.
- Act 2: from home, three branches in any order: the Old Oak (up), the Hollow (down, through the
  cellar or the ravine's root door), the Lighthouse cliffs (east). Each gives one key.
- Act 3: Mirror Lake and a return through every region with the new keys, opening the remaining loops.

### Act 2, first branch: the Old Oak (built 2026-12-23, `look-test/walk/levels/old-oak.js`)

```
 cottage  bench    [Old Oak]              gorge (pit)        [cliff]  ledges down      high rock
   |  start  |    climb the boughs   ~~~~~~~~~~~~~~~~~~~~   top <-- glide --  log ledges   (glide only)
   |door     |    leaf glide on top   drawbridge (folded) |cave + lever|  floor east ... hedge
   '<----------------------- the drawbridge, lowered from the far side ------------------'
```

- Starts at the cottage, at blue hour (the night after act 1). The walk home in act 1 stays ungated.
- **The key** (Hollow Knight's ability gate): the leaf glide waits on top of the Old Oak, reached by a
  climb of boughs three tiles apart. The gorge east of the garden is too wide to jump. From the oak's east
  bough a glide carries Clawd onto the cliff beyond; without it he falls into the gorge and is put back.
- **The shortcut** (Dark Souls' door opened from the far side): the drawbridge stands folded up on the
  far bank, in plain view from the garden. Down the cliff's far side and back west through the cave under
  it (the Hollow's teal fungus as a teaser), a lever lowers it. The walk ends back at the cottage door.
- Optional: a high rock over the far bank that only a glide off the cliff or the ledges reaches.
- Checked by `check-walk25d.js` in three states of the world: no keys (the glide is reachable, nothing
  past the gorge is, no place is stuck short of it); the glide with the bridge up (the lever is reachable
  from every place); everything open (home from every place, all 14 wisps). With the glide given from
  the start, 803 places past the gorge open up, so the gorge really is the glide's lock.
- Engine support, all level data: `pickups` (abilities), `gates` (solid while closed, a lever opens
  them for good; a drawbridge or root gate drawn by the engine), `startHas`, `killY` (a pit that puts him
  back), `endWhen`, `messages`, `hidden` slabs and planks drawn by the level, `next` (the ending card
  offers the next level), `route` (the scripted run for videos). Not yet: a save between levels.

## The skeleton: engine apart from content

- `look-test/walk/engine.js`: everything that isn't a particular level, in sections: maths and
  meshes; **movement** (the `TUNING`-derived physics, fixed 60 Hz, collision against any level's tiles
  and bridges); **camera** (follow, rise, dive, zoom states); **Clawd** (rig and procedural animation);
  **looks** (palettes and the blend between them, shaders); the **world builder** (terrain, banks,
  terraces, trees, grass, moss, bridges, rocks, driven by a level's data); glow and frame assembly.
  `makeEngine(level)` returns the same API for any level.
- `look-test/walk/levels/walk-home.js`: the first level as **data**: ground as runs of columns, slabs,
  bridges, wisps, the bench, the door, regions (each with its look, undergrowth and sound), trees and
  light shafts, plus a `decorate()` hook for the one-off pieces (the bridge's ropes, the cottage, the
  valley). A new level is a new file of the same shape registered in `CLAWDVANIA_LEVELS`.
- `look-test/walk/page.js`: the WebGL2 player, input (keys, mouse, touch), sound and the title and
  ending cards. `walk-25d.html` is only the page around them, and still runs from `file://`.
- Tools load the same files (`walk-search.js`), so checks and videos always run the real code.
- Later, when there's more than one level: rooms joined by doors in the level data, a save (wisps,
  opened shortcuts, abilities) in `localStorage`, and a map drawn from the level data.

## Sources

- Boss Keys, "The World Design of Dark Souls" (transcript): https://amara.org/subtitles/4zZSGmv4Qxsz/en/1/download/The%20World%20Design%20of%20Dark%20Souls%20%20Boss%20Keys.en.txt
- Boss Keys, "The World Design of Hollow Knight" (transcript): https://amara.org/subtitles/1YBjcP2T6VPf/en/1/download/The%20World%20Design%20of%20Hollow%20Knight%20%20Boss%20Keys.en.txt
- PC Gamer, "How to design a great Metroidvania map" (Team Cherry interview): https://pcgamer.com/how-to-design-a-great-metroidvania-map
- Habr, Team Cherry on building Hollow Knight's world: https://habr.com/en/articles/339554
