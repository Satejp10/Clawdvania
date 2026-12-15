# Clawdvania — project audit

Fresh review of `index.html` (1512 lines) at `02f1e02`. Every finding below was
verified by running the code, not by reading it: a headless replica of the physics
(`updatePlayer` / `moveAxis` extracted verbatim) for simulation and reachability,
and Chromium via Playwright for rendering and state-machine probes.

**Verdict:** the game is in good shape. The feel layer is well built — derived jump
physics, coyote/buffer forgiveness, fixed timestep with an accumulator, a camera with
deadzone and lookahead — and the art holds up. The level is fully solvable. Two real
defects are worth fixing, both in the "the walk breaks" category rather than the
"crashes" category.

---

## What was verified as sound

Stated up front because it's most of the file.

| Check | Method | Result |
|---|---|---|
| Level integrity | parse all rows | 26 rows, all exactly 112 chars |
| Wisp reachability | BFS over 16,054 grounded states | **12/12 reachable**, including both secret-ledge wisps |
| Bench sit-trigger | same BFS | reachable |
| Cottage door / ending trigger | same BFS | reachable |
| Collision resolver correctness | 12,696,380 brute-forced resolutions from every legal position at every realistic speed, compared against a nearest-blocking-tile reference | **0 disagreements** |
| Anti-tunneling | `maxFallSpeed` 300 → 5px/step; `runMax` 140 → 2.3px/step vs `TILE` 16 | safe margin |
| Load health | Chromium console + `pageerror` | no errors, no warnings |
| Audio autoplay policy | `AudioContext` constructed inside a user-gesture handler | correct |
| Low-framerate behaviour | forced ~4.5 FPS (software render) | degrades to slow-motion, no spiral of death |
| Security surface | no external requests, no `eval`, no dynamic `innerHTML` | nothing to flag; works from `file://` |

`moveAxis` deserves a specific note: it keeps iterating candidate tiles after
resolving a hit instead of breaking, which *looks* like it could snap the player to
the wrong tile. It cannot, in this level, at these speeds — the hitbox (14×10) can
only ever span two tiles per axis, and the brute-force sweep above found zero cases
where it differs from a correct nearest-tile resolver. It is worth a comment, not a
rewrite.

---

## Findings

### 1. The three floor gaps are invisible-floored traps — not holes · **high** · ✅ FIXED

> **Resolved.** The level gained a fully solid bottom row, so the gaps now bottom out in drawn
> earth two tiles down and read as ditches. Collision is byte-identical (the player still rests
> at `y = 406`); what changed is that there is now terrain under him and 16px more camera
> headroom (`cam.y` clamps to 144 instead of 128). The `y > ROOM_H + 64` respawn is still
> unreachable, but that is now correct rather than a gap — the world is floored everywhere.
> Kept below for the record.


`solidAt` treats everything below the room as solid (`index.html:155`), and the level
has three gaps in the floor rows (`index.html:138-139`) at columns 20–23, 46–49 and
68–72. Nothing is drawn below row 25, so Clawd falls 32px through what looks like a
hole and lands on invisible geometry at `y = 406` — feet at exactly `y = 416` = `ROOM_H`
— pinned to the very bottom edge of the frame with parallax hills visible behind him.

The first of these is **17 tiles from spawn**. Simulating "hold Right, never jump" from
spawn: falls in at t≈2s, then sits wedged against the pit's right wall at `x = 370`
indefinitely.

Two aggravating details:

- The safety net at `index.html:630` (`if (player.y > ROOM_H + 64) resetPlayer()`) is
  **dead code**. `y` tops out at 406, so it can never fire.
- It isn't a soft-lock — a jump escapes in 0.45s — so it reads purely as a graphical
  fault rather than a hazard.

**Fix options**, cheapest first:

- Return `false` for `py >= ROOM_H` in `solidAt` and let the existing respawn catch it.
  Turns the gaps into a gentle reset. Costs the game its no-fail-state feel.
- Bake earth below the floor rows so the gaps read as shallow ditches you hop out of.
  Preserves the tone; the jump distance already supports it (a 4-tile gap needs ~64px,
  a full-speed jump carries ~79px).
- Fill the gaps and move the challenge to the platforms above.

The middle option best matched the README's line at the time, "none of the combat, all of the
atmosphere".

### 2. `R` after the ending leaves the game unfinishable until reload · **high** · ✅ FIXED

> **Resolved.** `resetPlayer()` is now position-only (still what the out-of-bounds net wants) and
> `R` calls a new `resetRun()` that also restores `game.state`/`ended`/`endT`, zeroes `wispCount`,
> resets `playT`, and returns every wisp to `idle` at its home spot. Verified in-browser: collect
> 3 wisps → reach the door → ending fires → `R` → `{state: "play", ended: false, endT: 0,
> wispCount: 0, 12 idle, player at [49, 374]}`, and walking back to the door fires the ending a
> second time (`canReplayEnding` went from `false` to `true`). Kept below for the record.


`resetPlayer` (`index.html:546-556`) resets the player and camera and nothing else.
After the ending has fired, pressing `R` leaves `game.state === "ending"`,
`game.ended === true`, `game.endT` still counting, `wispCount` un-zeroed, and every
collected wisp still in `orbit` or `lantern` state.

Verified in-browser: after `R`, Clawd returns to spawn while already-delivered wisps
stay parked at the cottage eave, and walking back to the door does **not** re-trigger
the ending (guard at `index.html:660`). The player replays the entire walk with no
ending, no window-lighting and no swell.

The README documents `R` as "Reset to spawn", which is literally accurate — the bug is
that after the ending, resetting the player alone isn't a coherent state.

**Fix:** split `resetPlayer()` (position only, used by the pit safety net) from a
`resetRun()` that also restores `game.state`/`ended`/`endT`, zeroes `wispCount`, and
returns every wisp to `idle` at its home spot. Bind `R` to `resetRun`.

### 3. Room boundary walls render as dark pillars in the sky · **medium** · ✅ FIXED

> **Resolved, with a correction to the fix below.** Blanking *every* row, as originally written,
> was wrong on two counts once the ditches and the cling had landed:
>
> - The bottom three rows are floor. Blanking those would open a one-tile-wide, three-tile-deep
>   well at each end of the world, escapable only by a pixel-perfect jump (48px needed against a
>   49.3px apex). Cols 0 and 111 are now empty in the **sky rows only** (0–23); the floor rows
>   keep theirs.
> - `wallAt` probes `player.x - 1`, and `solidAt` returns `true` for anything outside the room —
>   so the cling grabbed the *invisible* boundary. Simulated: 6 kick-offs put the player at
>   `y = -41`, above the top of the room, hanging on nothing. Blanking the tiles alone would have
>   made this worse, not better, by removing the thing you appeared to be holding. `wallAt` now
>   returns `false` for `px < 0 || px >= ROOM_W`.
>
> Verified after: BFS still finds **12/12 wisps**, the bench and the door (16,237 states, up from
> 16,054 — the extra states are the reclaimed tile at each end); running into either edge stops at
> `x = 0` / `x = 1778` still grounded; and a cling probe swept across the whole room at sky height
> finds nothing to hang from. Kept below for the record.


Columns 0 and 111 are `#` in all 26 rows, so they bake into `tileCv` as full-height
earth columns. Both are on-camera: `cam.x` clamps to `[0, 1264]`, and column 0 is
visible **at spawn** — it's in frame on the title screen as an unexplained dark strip
running floor to sky.

They're also redundant. `solidAt` already returns `true` for `px < 0 || px >= ROOM_W`
(`index.html:153`), so the room is bounded whether or not those tiles exist.

**Fix:** change the first and last character of every `LEVEL` row to `.`. Collision is
unchanged (verified: the player still snaps at `x = 0` and `x = ROOM_W - w`) and it
reclaims a tile of walkable space at each end.

### 4. Fractional render scale makes Clawd's pixels uneven · **low** · ✅ FIXED

> **Resolved in v0.2.** Clawd is drawn at a whole-number scale, `k = Math.max(1, Math.round(S))`,
> and placed on a whole device pixel; the world keeps the fractional scale. Measured at S = 2.5:
> every eye pixel is now 3 device px wide, where it was 2 or 3. The trade-off is size: he's drawn
> at `k / S` times his old size, which is 1.2× in a 1280×720 window and 1.07× at 1920×1080. Kept
> below for the record.


`S = Math.min(pw / VIEW_W, ph / VIEW_H)` (`index.html:1181`) is fractional at
essentially every common resolution — 2.5 at 1280×720, 3.75 at 1920×1080 — and the
sprite is drawn with `imageSmoothingEnabled = false` at that scale
(`index.html:1326-1332`).

Measured directly from the rendered canvas at S=2.5: the same 1-px eye feature
rasterizes **2 device px wide at one sub-pixel phase and 3 px at another**. Since the
phase shifts as Clawd walks, his eyes visibly change width while moving.

**Fix:** draw the sprite at `Math.round(S)` (or pre-scale the baked frames by an integer
factor) and position it on a whole device pixel, while leaving the painterly world on
the fractional scale. The deliberate crisp-mascot-against-smooth-world contrast is the
right call; it just needs an integer scale to actually land.

### 5. `devicePixelRatio` is uncapped · **low** · ✅ FIXED

> **Resolved in v0.2** with the one-liner suggested below:
> `dpr = Math.min(window.devicePixelRatio || 1, 2)`. A 3× phone now draws less than half the
> pixels it did. Kept below for the record.


`screen.width = Math.round(innerWidth * dpr)` (`index.html:1173-1174`) has no ceiling,
and `render()` performs roughly a dozen full-viewport composite passes per frame (sky,
stars, three parallax layers, tiles, dusk fill, foreground, vignette). On a 4K panel at
`dpr` 2 that is ~33 Mpx × ~12 ≈ 400 Mpx of fill per frame, ~24 Gpx/s at 60Hz — enough
to cost frames on integrated graphics.

The source art is 512×288 and is upscaled regardless, so past roughly 2× there is no
detail to recover. `dpr = Math.min(window.devicePixelRatio || 1, 2)` is close to free.
Tradeoff: HUD text is drawn at native resolution (`index.html:1394-1395`), so a cap
softens it slightly.

---

## Smaller notes

- ~~**`wispCount >= 12` is hardcoded** in the end card (`index.html:1469`). Should be
  `WISP_SPOTS.length` — add a thirteenth wisp and the "every last wisp" line silently
  stops being reachable.~~ ✅ **Fixed** — now reads `WISP_SPOTS.length`.
- ~~**Gameplay state lives in the render pass.** `updateWisps` (`index.html:1335`) sets
  `wispCount` and gates the ending, but runs from `render()` on variable `dt` rather
  than in the fixed-step loop. The margin is comfortable today (~7px of player movement
  per render frame at 20 FPS against a 15px pickup radius), but collection is
  framerate-dependent, which the rest of the sim carefully isn't.~~ ✅ **Fixed** in v0.4
  (2026-12-15): pickup is `collectWisps()`, run every fixed step after `updatePlayer`. The
  wisps' bob is still visual, in `updateWisps`. v0.3 (`v03.html`) keeps the old way.
- **`render()` mutates `game.t`, `playT`, `game.tfade`, `game.endT`.** Documented and
  coherent, but the sim/render split is leakier than the comments imply.
- ~~**`const screen` shadows `window.screen`** (`index.html:1165`). There's already a
  comment and a `window.screen` workaround at the orientation lock — rename it (`cvs`)
  rather than keep working around it.~~ ✅ **Fixed** in v0.4: renamed `cvs`.
- ~~**After the ending you can walk right past the cottage** to the boundary wall.~~ ✅ **Fixed**
  in v0.2: input is ignored once the ending starts, so Clawd stays at the door and goes inside.
- ~~**No `prefers-reduced-motion` handling.** The whole game is motion, so a full
  accommodation isn't realistic, but the title card's `tilt` keyframe animation and the
  drifting leaves are cheap to gate.~~ ✅ **Fixed** in v0.4: with reduce motion on, the
  rotate-your-phone card doesn't animate and no leaves fall. Grass, clouds, wisps and
  fireflies still move.
- ~~**No LICENSE file** on a public repo.~~ ✅ **Fixed** 2026-12-15: `LICENSE`, all rights
  reserved (the owner's choice).
- ~~**No favicon**, so anything serving this over HTTP takes a 404 per load. A one-line
  emoji data-URI fixes it without adding a file.~~ ✅ **Fixed**: a 🦀 data-URI icon in
  `index.html` and `v03.html`.

---

## Suggested order

1. ~~Finding 2 (`resetRun`) — smallest diff, removes a dead-end state.~~ ✅ done
2. ~~Finding 1 (the pits) — biggest impact on first-play impression; needs an art call.~~ ✅ done
3. ~~Finding 3 (boundary columns) — one-line edit to the level strings.~~ ✅ done (it was not
   a one-line edit — see the correction above)
4. ~~Findings 4 and 5 — polish, best done together in the resize/draw path.~~ ✅ done in v0.2,
   as part of the poster pass (`.claude/context/plans/poster-pass.md`)

## Still open

- ~~**Finding 4** — fractional render scale makes Clawd's pixels uneven.~~ ✅ fixed in v0.2
- ~~**Finding 5** — `devicePixelRatio` is uncapped.~~ ✅ fixed in v0.2
- The smaller notes above that aren't struck through.
- ~~**The abilities have nowhere to matter — now doubly so.**~~ ✅ **Resolved by the ravine**
  (2026-11-16), after a first attempt that didn't do what it claimed.

  > **Fixed by an optional pocket dug under the third ditch** (`.claude/context/plans/ravine.md`):
  > an open gorge with one-tile rungs to climb back out by, and two roofed hollows off its left
  > side. Measured with `node tools/verify.js --baseline <pre-ravine build> --deep`, which runs
  > the game's own `updatePlayer`: plain running and jumping collects **13 of 15** wisps, the
  > double jump **14** and the cling all **15**, and every ability set reaches the bench and the
  > door. From all **714** places Clawd can stand, plain running and jumping still gets home,
  > and still does with jump and run cut to 85%. Trying every input on every tick inside the
  > hollows, plain moves get no closer than **32px** to wisp 14, and the double jump
  > alone no closer than **44px** to wisp 15, against a 15px pickup. Each ability now opens
  > something plain running and jumping can't reach, and neither is needed to finish.
  >
  > **Correction.** The first attempt (PR #12, merged 2026-11-16 and taken out the same day)
  > raised the far side of the ditch into a 64px wall, and this note said that made an ability
  > necessary: "a single jump (49.3px apex) can't clear it" and "with no abilities you now reach
  > 10/12 wisps and neither the bench nor the door". That was wrong. A running jump pressed 2–6
  > frames after leaving the left ledge, inside the 100ms coyote window, lands on the corner of
  > col 73 and carries on to the bench and the door. The search behind those numbers ran a
  > hand-written copy of the physics and never found that jump; `tools/verify.js` did. Kept
  > below for the record.

  With the boundary columns gone, the
  tallest grabbable faces in the level are the two-column tower at 44–45 and the platform edges,
  all three tiles or less. Measured cling climb rate is **24.5px of net gain per kick-off** (the
  arc peaks 47.3px up, but you spend the back half falling as you return to the wall), so no wall
  in the game takes more than two cycles. The double jump sharpens the same point from the other
  side: it clears **85.5px** in one go against a 49.3px single jump, and a BFS with it enabled
  stands on exactly the same nine surface rows as one without — every platform was already
  reachable, so the ability only makes the existing route easier. Both abilities are complete and
  correct; the level is what's missing. A vertical section — a ravine to climb out of, or a
  chimney between two facing walls — is the change that would make either of them mean something.
  That's level design, not a fix.

### Found and fixed while adding the double jump

**Every wall jump played `sndJump()` twice.** The kick-off branch called it directly, and a
separate detector further down inferred "a jump happened" from `vy` going sharply negative
(`player.vy < -JUMP_VEL * 0.8 && fx.prevVy >= -JUMP_VEL * 0.8`) and called it again in the same
tick. Measured by wrapping `sndJump` and driving `updatePlayer` synchronously: ground jump 1 call,
wall jump **2**. Audible as a doubled, louder note on every kick-off.

The detector existed because the ground-jump branch didn't announce itself. All three jump kinds
now set their own `fx` flag and play their own sound in their own branch, and the detector is
gone — which is also what let the air jump have a distinct tell rather than borrowing the ground
jump's. Re-measured after: ground 1, wall 1, air 1 (and `sndAirJump`, not `sndJump`).
