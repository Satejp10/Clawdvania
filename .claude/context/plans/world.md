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

### Act 3: the Hollow and Mirror Lake (built 2026-12-23, `look-test/walk/levels/mirror-lake.js`)

```
 cottage  [garden]|cliff     the Hollow (teal)    Mirror Lake        |hanging| far shore   log ledges up
   door   start   |  drop   fungus, wisps      ~~~ island: SWIM ~~~  | wall  |  .........   to the high path
          lever  [ledge]============ the high path back west over the valley ==========[wall top]=====
                  root ladder (kicked down from the ledge) to the Hollow floor
```

- Starts at the cottage with act 2's glide. Clawd drops off the garden's cliff into the Hollow.
- **The key** (ability gate): swim waits on an island in Mirror Lake that only a glide reaches. Without
  it deep water puts him back on the shore. A wall of rock hangs into the lake, down below the surface;
  the only way past is to swim under it.
- **The shortcut** (Dark Souls' ladder kicked down from above): past the wall, log ledges climb to a high
  path that runs back west over the whole valley. At its end, above the Hollow, a lever drops a root
  ladder to the valley floor, so from now on the Hollow is a short climb from home. This stands in for
  the plan's "ladder from the overlook down to the cottage garden"; the plan's root lift from the
  ravine to the meadow isn't built, because act 1 stays ungated and has no save to carry it.
- The plan put Mirror Lake under the Hollow and the Hollow under the cellar. Here the Hollow is a deep
  valley beside the garden, because the engine's ground is a heightfield (no caves under the garden).
- Checked in three states: with the glide only, nothing past the wall or up on the high path is
  reachable, and every place reaches the swim; with swim, the lever is reachable from every place; with
  the ladder down, home from every place, 14 of 14 wisps. With swim given at the start, 557 places past
  the wall open up, so the water really is swim's lock.
- Engine support (level data): `water` (deep water; without swim it puts him back, with it he sinks
  slowly and each jump press strokes up, out at the surface), a `ladder` gate kind that unrolls rung by
  rung, `startHas`, `checks.locked(x, y)`.

### Act 4: the lighthouse cliffs (built 2026-12-23 evening, `look-test/walk/levels/lighthouse.js`)

```
 path    cliff (ledges up)   cliff top, bench          the sea (too rough to swim)          headland          lighthouse
 ____    __|‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾|  ~~~ glide across ~~~   . ghost bridge .  |‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾[ lamp: LIGHT ]
                                                    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ : [sea cave] |      stairs up the tower
```

- In the world: east of the Old Oak's far bank, so it needs the glide to reach. On its own: `?level=lighthouse`.
- **The key** (ability gate): the wisp light, the lamp's spark at the top of the lighthouse, up stone stairs on
  its face. It's passive: ghost paths (planks and blocks with `needs: 'light'`) are solid and glowing only once he
  has it; before, a faint shimmer shows where they'll be.
- **The lock and the way home:** a ghost bridge low over the sea, stepping up from the headland to the cliff top.
  Before the light, the only way over is a glide off the cliff top, and the only way back a glide off the
  lighthouse's gallery. A sea cave under the headland, with two wisps, is reached only down a ghost ladder.
- No lever this time: the ghost bridge is both the lock the key opens and the shortcut home.
- The sea is a pit, not water (so swimming can't get under the ghost paths).
- Checked: before the light, nothing over the sea or in the cave is reached and every place reaches the light;
  with it, every place gets home and all 14 wisps are reachable. In the world search, nothing over the sea is
  reached in any state without the light.

## WORLD-STATUS (2026-12-23)

| Act | Level | Holds | Key | Shortcut | Ends |
|---|---|---|---|---|---|
| 1 | `walk-home` | meadow, grove, optional ravine, lantern path, bench overlook, cottage; 16 wisps; dusk to blue hour | none (teaches run, jumps, cling, drop) | none (ungated by design) | at the cottage door |
| 2 | `old-oak` | the cottage garden, the Old Oak's climb, a gorge, a cliff with a cave, a far bank; 14 wisps; blue hour | leaf glide, on top of the oak; the gorge needs it | drawbridge over the gorge, lowered by a lever in the cave beyond | back at the cottage door |
| 3 | `mirror-lake` | the garden, the Hollow (teal valley), Mirror Lake with an island, a hanging wall, the far shore, a high path back; 14 wisps | swim, on the island (reached by glide); the wall needs it | root ladder from the high path's end to the Hollow floor | back at the cottage door |
| 4 | `lighthouse` | the cliff path, the cliff top and its bench, the sea, the headland, the lighthouse, a sea cave; 14 wisps; blue hour; the sea behind | the wisp light, at the lamp; the ghost bridge and the cave need it | the ghost bridge home over the sea (the lock is the shortcut) | back at the path's west end (in the world: west to the Old Oak) |
| 5 | `undertow` | (since the next stretch) the caves from Mirror Lake's far shore to the sea cave: a drowned passage, a dark lake, a hall behind a veil, a 44-tile shaft with a bench; 16 wisps | the wisp dash, in a side hall past the dark; needs swim and the light to reach | the grate up into the sea cave, bolted on the caves' side: the valley becomes a ring | up through the grate |

Each act's ending card offers the next. Each level is checked by `check-walk25d.js` (reach, soft-locks,
the key before the lock, the lever from the far side, home after) and has a scripted video run.

**One world, joined at the cottage** (2026-12-23 evening, draft PR on `claude/world-hub`). The main page now plays
the three acts as rooms of one world (`look-test/walk/world.js`); `?level=<key>` still plays one act on its own.

```
 [act 1: meadow ... grove ... ravine ... path ... overlook, COTTAGE] --east edge--> [the Old Oak's garden, oak, gorge, cliff ...]
                                                     |  back gate (Down; needs the glide)
                                                     v
                                     [the back garden, the Hollow, Mirror Lake ...]
```

- The hub is act 1's cottage. Its door (Down) is the rest point: he goes in, the game saves, the wisps he
  carries go into the house, and he comes out at blue hour (the walk home is at dusk only the first time,
  when he walks in by himself as act 1 ends). The benches in each garden are rest points too.
- East past the cottage is the Old Oak's room (its own cottage taken out); its west edge leads home. The
  drawbridge shortcut now saves the long way back west across the far bank.
- The back gate beside the cottage leads down the back path to the Hollow's room. It stays shut until he
  has the glide: the world search found that a player who drops into the Hollow without it has no way back
  (act 3 was built around the glide), so the Old Oak comes first. A hint at the gate says so.
- Wisps found stay found (per room), keys and opened shortcuts are kept (the same save the acts use), and
  the game continues where he last rested.
- Checked by `check-walk25d.js`'s world section: from the start, in every state of keys and gates a player
  can reach (21 room states), the cottage door, both keys, both levers, every exit and all 44 wisps are
  reachable; home is reachable from every place in every state; and no place past the gorge or the hanging
  wall is reached before its key.

**The ring, the way back and the ending** (2026-12-23 night, draft PR on `claude/next-stretch`; plan and story in
`next-stretch.md`). The Undertow joins the two far branches, which were dead ends. The first four rooms hold 26 more
wisps behind the keys found later (100 in all): veils, ghost paths, rising winds and springy caps. The hub's garden
fills with what he brings home; with all of it home, its bench is the ending. After that each rest turns the valley
from blue hour to dusk and back. Checked: 170,368 places in 27 room states, 100 of 100 wisps, home from everywhere;
and the whole game played from a fresh save to the ending by key presses on the real page (8 minutes of a machine's
play; a person will take far longer).

**The map** (2026-12-23, draft PR on `claude/world-map`): Q opens the valley drawn from the level data, rooms
revealed as seen, the orange dot for Clawd, benches and the cottage, exits and the lines between rooms, shortcuts
shut or open, wisps per room. No mapmaker or quill (Hollow Knight's way of earning the map): it fills in as he walks.

**Placeholder or rough:**
- In the world, the old act gardens are the "east garden" and the "back garden": their cottages are gone
  and their own ending rules are off. Each act on its own still starts at its cottage as before.
- Art made of boxes and blobs where the level draws its own pieces: act 2's cliff and cave, act 3's
  hanging wall and lake (the water is a surface behind Clawd's line plus a glow, no real underwater look),
  the oak's crown. The engine's ground, trees, grass and light are the finished part.
- Swimming has its own pose since 2026-12-23 evening (the body tips into the swim, bobs, and the claws do a
  breast stroke on each press), but no breath or current. Sound: a rush of air while gliding, lapping near
  water, everything muffled under it, bubbles on a stroke.
- Only act 1 has been played in a real browser (see item 2 below); the cloud browser here has no
  WebGL2. Since 2026-12-23 (draft PR #46) the 2.5D walk is the main page, `index.html`.
- The lighthouse cliffs and the wisp light are built (act 4); Mirror Lake's own region and the Old Oak's
  zipline to the overlook aren't. The light shows ghost paths only in act 4 so far; ghost paths in older
  rooms (a secret in the ravine, say) would give it a reason to go back.

**The three things to fix next** (worked on 2026-12-23, round 4, draft PR on top of #43):
1. A save: done for this browser (`localStorage`): abilities carry into every act, opened shortcuts
   stay open in their act, each act keeps its best run; the Acts menu (Tab) jumps to any act and can
   forget the save. One continuous world joined at the cottage: done 2026-12-23 evening (above).
2. A real-browser pass: the page shows average and worst frame times, and the Acts menu copies a
   report (level, detail, size, frame times, GPU, browser) to paste back. First report, 2026-12-23
   14:56 UTC, from the owner: act 1, Full detail, 1700 by 956, Brave on Windows (Chrome 159 engine):
   4.2 ms a frame on average, 4.3 ms at 95%, 8.4 ms at worst, so smooth and likely held to his
   screen's refresh rate (the page measures time between frames, not GPU time; Brave hides the GPU's
   name). Acts 2 and 3, the sound and phones are still unreported.
3. Art for the level-drawn pieces: an engine cliff and cave kit (`rockMass`: strata, boulders, a mossy
   lip, roots) now draws act 2's cliff and act 3's wall; under water the look turns (a close
   green-blue haze, dimmer key light, a cooler grade), bubbles rise from Clawd and his legs paddle.
   The lake's surface and the cave mouths had a pass on 2026-12-23 evening: reeds and foam along the shores,
   lily pads with pale flowers, glints and a moon path on the water, a soft water line in front; rock teeth,
   boulders, a darker throat and glowing drips at both mouths of act 2's cave. Videos in `review/rough-art/`.

How to add a level, an ability, a look or an animation: `look-test/walk/ENGINE.md`.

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
