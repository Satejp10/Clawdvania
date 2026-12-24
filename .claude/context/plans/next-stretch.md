# The next stretch: a valley you can trust, then one worth going back through (2026-12-23)

Asked by the owner on 2026-12-23 at 22:18 and 22:22 UTC: plan the next steps and build them without his
monitoring. This page is the plan, written before the building; what changed on the way is at the end. Calls
marked *default* are mine and can change in one line. He merges; nothing here decides combat, Clawd's form or the
two looks he picked.

## What this stretch is for

Four acts are joined into one valley, but only act 1 has been played by a person, and the checks so far prove
where Clawd can stand, not what the game is like. So the first half makes what's live trustworthy, and the second
half gives the valley what a world in the Dark Souls and Hollow Knight sense still lacks: a loop, a reason to go
back with each key, and something the wisps are for.

## What an audit found first

The cloud browser still has no WebGL2, but the real page now runs in Node on a real WebGL2 context: the npm
package `gl` wraps ANGLE, the graphics layer Chrome uses, and `look-test/real-page.js` gives the page a DOM, key
and mouse events and a clock. No shader or WebGL error, and no leak over twelve room changes. It found these:

| Fault | What a player meets |
|---|---|
| The camera lags a fall | On every long drop (the Hollow, the gorge's far side, the lighthouse) Clawd sits at 92 to 96% of the screen's height, so where he will land is off the screen |
| Keys stick when the window loses focus | Alt-Tab while running and he runs on by himself |
| The page swallows Ctrl+R, Ctrl+L and the like | The page can't be reloaded from the keyboard; Ctrl+R restarts the walk instead |
| Arrow and letter keys fight | Letting go of D stops him though Right is still held |
| Every room change builds the next room from nothing | Half a second to a second of frozen black, both ways, every time |
| Black trunks stand in front of the action | A flat black bar crosses the middle of the view every few seconds, in every act |
| The Hollow, the lake and the sea are hard to read | Ledges and ground a shade away from their background |
| A hidden tab keeps playing sound; a lost graphics context never comes back | |

## Milestones, in order

1. **The real page, tested here.** `real-page.js` and `check-real-page.js`: the page's own code on real WebGL2,
   with keys, room changes, a reload, the map, the menu. Fix the input, sound, context and room-change faults. One
   report that covers every room he has walked through, so one paste tells us about the whole valley.
   *First because every later step leans on it.*
2. **See where you're going.** The camera looks down a fall and ahead of a glide; a pit puts him back with a
   blink, clear of the edge; foreground trunks frame the view instead of crossing it; the Hollow, the lake and the
   sea get enough light and edge to read. A check for each, measured from the picture, not only from the physics.
3. **The weakest rooms, drawn properly.** The lighthouse cliffs (sea, surf, headland, tower, stairs) and the ghost
   paths, which are flat boxes today.
4. **The loop.** A fifth room, the Undertow, under the valley between Mirror Lake's far shore and the lighthouse's sea
   cave. Today every branch is a dead end you walk back out of; this makes the valley a ring, the way Dark Souls'
   lifts land you back at Firelink. It needs both later keys, swim and the wisp light, and holds the last one on the
   world plan's list, the **wisp dash**.
5. **Reasons to go back.** Each key opens something in rooms he already knows: ghost paths and dash gaps in the walk
   home, the Old Oak and the Hollow, each with wisps, one with a shortcut.
6. **What the wisps are for.** The garden at the cottage lights up with the wisps he brings home, and bringing
   them all home ends the game properly. After that he can walk the valley at dusk or at blue hour, since the walk
   between the two is what the owner liked most.
7. **Whole-valley pass.** Every check on the final branch, one complete playthrough by key presses on the real page,
   videos, docs.

Each milestone is a commit that leaves the game whole, all on one branch and in one draft PR, because parallel
PRs collided in `LOG.md` and `FEATURES.md` on 2026-12-23.

## Why this order

Trust first: new rooms on top of a camera that hides the ground would only repeat the fault. Then reading and
art, because they change how every room feels and cost nothing in reach. The loop comes before the return paths,
because the dash is one of the keys they use. The ending is last because it counts everything before it.

## Left out, and why

- **Combat.** Not decided by the owner. The case for it, for later: the dash gives a dodge, benches give a rest
  point, and the rooms have flat stretches where a creature could stand. The case against: nothing in the valley
  asks for it yet, and a gentle game is a rare thing. This plan works either way.
- **Clawd's form.** Unchanged.
- **Phones.** "We can drop or adapt for mobile later."
- **A GPU-time readout** from the status file's list is in milestone 1, inside the report, where the browser allows it.
- **Warping between benches.** The loop makes it less needed; see `world.md`.

## Checked how

Reach, soft-locks and keys before locks as before (`check-walk25d.js`), over every room and state. New: the real
page on real WebGL2 (`check-real-page.js`), where Clawd sits on the screen through every scripted run, and how
much of him anything hides. Still only a person can say: how it feels, how it sounds, how fast it runs on a real
graphics card.

## What changed while building it (2026-12-23)

All seven milestones are built, on `claude/next-stretch` (PR #51).

- **Milestone 5 has no extra shortcut.** The plan said one of the return paths would hold one. The ring through the
  Undertow already joins the two far ends, and a second would have made the drawbridge or the ladder pointless.
- **The ending asks for all 100 wisps.** To keep the last few from being a hunt in the dark, the map shows the ones still
  out there once 75 are home.
- **The ending is on the bench, not at the cottage door.** The figure in the sky needed open sky, and at the cottage the
  trees stand in front of it.
- **Two bugs that only a late game shows.** Clawd's light grew with every wisp ever found (it is live on `main` since the
  rooms were joined), and the wisp chime stuck on its last note after sixteen. Checks from now on can start from any point
  of a real run (`playthrough.js`).

## What only a person can say now

How the dash, the winds and the caps feel; whether a hundred wisps is a pleasure or a chore; the sound; and how fast the two
heaviest rooms run on a real graphics card: the **lighthouse** (the sea) and the **Undertow** (all of it is lit rock). A play
report (Tab) from those two rooms would tell the most.

## Not planned further on purpose

What could come next (a sixth place, creatures or combat, a boss-like set piece, sound worth listening to on its own) all
stacks on how this plays. The next plan should start from the owner's play, not from another guess.
