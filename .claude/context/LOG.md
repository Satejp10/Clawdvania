# Project log: Clawdvania

Append-only. Newest entries at the bottom. Never edit or delete a past entry;
corrections go in a new entry as `- correction: ...`.
One entry per working session. `/project-status` builds its reports from this file
plus live git facts, so anything not written here is likely to be lost.

Entry format:

## YYYY-MM-DD | session N | <cli | web | desktop>
- did: <what actually changed>
- decided: <decision> because <reason>
- rejected: <alternative> because <reason>
- broke/fixed: <symptom, and resolution if any>
- open: <unresolved question>
- next: <intended next action>

---

## 2026-08-01 | session 1 | web
- did: bootstrapped this log and generated the first status report,
  `.claude/context/reports/SR-clawdvania-001.md`. No log or prior report existed, so
  project history before 2026-07-28 is reconstructed from git, `AUDIT.md`, `README.md`
  and the code, and is tagged `[inferred]` in the report.
- did: verified current state rather than asserting it — headless Chromium boot of
  `index.html` reaches the title state with zero page errors; the GitHub Pages build is
  byte-for-byte identical to local `index.html` (72352 bytes both); working tree clean;
  repo is 5 tracked files with no build, no tests and no CI.
- decided: keep `docs/screenshot.png` as a full-colour PNG (532KB) rather than a
  256-colour one (198KB) because quantising shifts 11% of pixels with a peak error of 51,
  and that error lands in the dusk gradient the image exists to show off.
- decided: capture the README screenshot at 1536x864 — exactly 3x the 512x288 design
  space — because an integer scale maps every sprite pixel to a clean 3x3 block, while
  the fractional scale used at arbitrary window sizes leaves Clawd with a ragged outline
  in a still image.
- decided: add `CLAUDE.md` to the repo because the response format and the verification
  practices were evaporating with each ephemeral cloud session.
- rejected: converting reference GIFs to mp4 for analysis, because video cannot be read
  at all whereas GIF frames and their per-frame timing can be extracted directly.
- broke/fixed: nothing broken this session. Confirmed the earlier duplicated wall-jump
  sound fix is still in place and that all three jump kinds own their own sound.
- open: whether Clawdvania stays a five-minute vignette or grows; whether "one file,
  zero assets" is a hard rule or a convenience; what else besides combat it must never
  become; and who the audience is.
- open: the wall cling and double jump remain decorative — a reachability search shows
  the double jump stands on exactly the same nine surface rows as no double jump. This
  is level design, not a defect.
- next: replace the sprite system's single scalar `fps` per pose set with per-frame
  durations. Uneven holds are currently inexpressible by construction, which blocks
  every queued animation improvement.

## 2026-08-01 | session 2 | web
- did: delivered SR-clawdvania-001 to chat; answers came back and are recorded below as
  decisions rather than open questions.
- decided: Clawdvania stays a five-minute vignette and gets **one** ravine, not a second
  area. Scopes the vertical section to a single addition instead of open-ended growth.
- decided: "one file" is locked, but data URIs satisfy it, so asset-shaped work is not
  blocked by the constraint. Clawd's sprites are inline pixel arrays and need nothing.
- decided: audience is a **portfolio piece**, which argues polish over content when the
  two compete. This reorders the backlog: presentation work outranks new level content.
- proposed (not yet confirmed by the author): no fail state, no timer or score, no
  backtracking. Recorded as a proposal, not an invariant, until the author confirms.
- did: added Open Graph and Twitter card meta tags to `index.html`, plus a meta
  description and theme-color. Crawlers only — the game never fetches the image, so it
  still runs from `file://` with nothing to load. The image URL is absolute because a
  crawler resolves it against its own host, not the page.
- did: generated `docs/thumbnail.png` at 1200x750 for both the link preview and the
  claude-works submission. Rendered at 1536x864 (S=3, an integer scale so sprite pixels
  stay uniform) and cropped, rather than rendered at 1200x750 directly, because that
  size forces a fractional scale of 2.34 and a ragged sprite outline.
- broke/fixed: fixed two section-numbering errors in the `project-status` skill. The
  template header told the reading assistant to answer "Section 5's open questions" when
  open questions are Section 3 and Section 5 is the verification ledger; `SKILL.md`
  separately called decisions "Section 3" when the template puts them at 2.4. The first
  was reported by the chat assistant, the second found while checking for more of the
  same. Note: these live in the user's skill directory, outside this repo, so the fix is
  not carried by this commit.
- correction: SR-clawdvania-001 as merged still carries the stale "Section 5" pointer in
  its header. Harmless — delivery already succeeded — and left as-is rather than
  rewriting a delivered artifact. Reports from 002 on will be correct.
- open: what "claude-works" requires beyond a 1200x750 thumbnail. The "external-work
  path" was named but not described, and nothing in this repo defines it.
- next: the ravine. Scope is now settled at one, and it is the only queued item that
  changes how the game plays.

## 2026-08-01 | session 3 | web
- decided: **claude-works submission is paused** until the project reaches a stable
  state. Supersedes the open question from session 2 about the external-work path —
  it is parked, not blocked, and should not be raised again until the author reopens it.
  The 1200x750 thumbnail is already built, committed and verified live, so nothing is
  lost by waiting.
- did: confirmed the PR #7 deploy end to end after merge. `docs/thumbnail.png` serves
  HTTP 200 as `image/png` at 377379 bytes, and the `og:*` / `twitter:*` tags are live
  on the deployed page — so link previews work against the real host, not just in source.
- proposed (not yet confirmed by the author): a definition of "stable" so the remaining
  work has a finish line rather than an open-ended polish loop. Four items, in order —
  (1) the ravine, so the cling and double jump stop being decorative; (2) per-frame
  sprite durations, then an anticipation frame and 2-3 `air` poses; (3) audit findings
  4 and 5 together in the resize/draw path; (4) the smaller notes, of which only
  `updateWisps` running on variable `dt` from the render pass has real teeth.
- next: the ravine, unchanged. Every blocker on it is cleared — scope is settled at one,
  and the presentation work that "polish over content" prioritised is shipped.
- did: generated status report SR-clawdvania-002 and verified state rather than recalling
  it — headless boot reaches the title with zero page errors; the live build is
  byte-for-byte identical to local `index.html` (74207 bytes both); the thumbnail serves
  HTTP 200 as image/png at 377379 bytes; 15 og:/twitter: tags are live on the deployed
  page; tree clean; 4 commits since report 001.
- did: recorded that SR-clawdvania-001 was delivered to chat and confirmed — the four
  open questions it raised came back answered, which is why they appear as decisions in
  report 002 rather than as questions.
- open: report 002 asks three questions — whether the four-item definition of "stable"
  is accepted; whether "no fail state / no timer / no backtracking" is confirmed rather
  than merely proposed; and whether the ravine is gated or optional (must the player
  descend it to finish the walk, or is it a pocket holding a wisp?).
- did: replaced the sprite frame picker with per-frame durations. Selection was
  `((animTime * fps_) | 0) % set.length` — one scalar fps per pose set, so an uneven
  frame hold was inexpressible by construction. Now each set has a baseline rate
  (`ANIM_FPS`) and any frame may override it with `hold: <seconds>`; cumulative frame
  end-times are built once at boot into `TIMING`, and `frameAt(name, time)` walks them.
  This is the first half of item (2) of the proposed definition of stable.
- decided: ship the mechanism with **no frame setting a `hold` yet**, so the change is a
  behavioural no-op. The author explicitly likes the current animations, so which frames
  get uneven timing is a taste call that stays theirs; building the capability without
  spending it keeps the two decisions separate and the diff reviewable on its own terms.
- did: verified the no-op by simulation rather than by eye. 944,000-sample sweep (60Hz to
  600s plus a dense 0.0001s sweep) across all four sets: 6,448 mismatches, **every one at
  distance exactly 0 from a true frame boundary**, zero mid-hold disagreements — the two
  pickers agree mathematically and round opposite ways on exact ties. Frame-*change*
  counts are identical (scuttle 6000/6000, idle 1800/1800 over 600s), which is what
  matters because `sndStep()` fires on frame change; no doubled or dropped footsteps.
  Headless boot: no page errors, all four sets reach every frame they declare over three
  full cycles, game reaches `play` and walks.
- broke/fixed: incidental — the old `| 0` was a 32-bit truncation, so frame selection
  would have broken after `animTime` passed ~2^31/fps seconds (~6.8 years of scuttling).
  Not reachable in practice; the replacement has no such ceiling.
- open: two scheduled routines belonging to *other* sessions, surfaced while cleaning up
  this project's triggers and reported to the author but not acted on — a duplicated
  "run /doctor" reminder that will fire twice on 2026-08-05, and a "Daily build log" cron
  whose next run is 2026-07-13, i.e. stalled. Not this repo's, so left alone.
- next: unchanged — the ravine, once the gated-or-optional question is answered. The
  cheapest first use of per-frame holds is the `air` set, which is a single pose today,
  so Clawd looks the same at jump apex as in freefall.

## 2026-09-27 | session 4 | web
- did: added the V3 Wisps poster to the top of the README, above the title, linked to the
  game and capped at 480px wide because it is a 1536x2304 portrait. The author first asked
  for it to replace the title-screen screenshot, then changed that to "put it at the top",
  so the screenshot stays. Merged as PR #11.
- broke/fixed: **the ravine was lost once.** It was built and verified after session 3, but
  plan mode was switched back on before it could be committed, and the container was
  reclaimed before plan mode lifted. Nothing had been pushed. Rebuilt today to the same
  layout and committed and pushed *before* any testing. Rule from here: in a cloud session,
  push a change as soon as it exists, then verify it.
- did: built the ravine. The third ditch (cols 68-72) keeps its floor, and its far side is
  built up: col 73 is a 64px face from the ditch floor (y=416) to its top (y=352), with a
  plateau at y=320 behind it that joins the platform at cols 80-83. Only LEVEL rows 20-23
  and the comment above LEVEL change; ROOM_H, the camera clamps, solidAt, wallAt, TUNING
  and WISP_SPOTS are untouched.
- decided: **built up, not dug down.** Only three rows exist below the walking surface, so
  digging would mean growing ROOM_H and reworking the camera clamps, parallax and drawn
  earth. Raising looks the same from the player's side. Cheap to reverse: four LEVEL rows.
- decided: **gated.** The bench, the cottage door and the last two wisps are past it, so
  reaching the ending needs the cling or the double jump. This was the stated assumption in
  the plan the author approved. Making it optional instead (so a player can walk past) is a
  one-row change.
- did: verified with the headless physics replica and reachability search, then in the
  browser. A single jump (measured apex 49.3px) can't cross; the double jump alone and the
  cling alone each can. Whole level: with abilities, 12/12 wisps plus the bench and the door;
  without, 10/12 wisps (the ravine wisp and the bench wisp are missing) and neither the bench
  nor the door. Row 17, the vista perch, is now reachable only with an ability, where before,
  abilities on and off stood on the same nine rows. Nobody is stranded: all 42 reachable
  states in the ditch climb back out to the left with no abilities. In the browser: no page
  errors, ROOM_H 432 and camera max 144 unchanged, and the ending still fires at the door.
- broke/fixed: a bug in the test harness, not the game. The first version let go of the jump
  button a few ticks after the first press, which cut every wall kick-off to 40% height and
  made the cling route look impossible. Traced it frame by frame, fixed the harness and
  re-ran. The level was never the problem.
- open: whether the ravine should stay gated (see above).
- open: `Resources/Clawdvania_Poster_V3_Wisps_cropped.png` (1536x1684, close to square) was
  uploaded and isn't referenced anywhere yet. It may have been meant as a shorter README
  poster; not acted on because nobody asked.
- next: the rest of the proposed "stable" list, which the author still hasn't confirmed:
  2-3 `air` poses using the per-frame holds, then audit findings 4 and 5 together in the
  resize/draw path.

## 2026-11-12 | session 5 | web
- note: session 4 (2026-09-27) worked on branch `claude/project-audit-nreywo`. Its README
  poster change merged as PR #11, but its log entry sits in draft PR #12, unmerged,
  together with a different ravine (see open).
- decided: the ravine is an **optional side pocket** under the third ditch (cols 68-72),
  not part of the way home, because the walk stays a five-minute walk and the pocket
  rewards curiosity. This answers report 002's gated-or-optional question; the author
  approved it in chat. It conflicts with draft PR #12 (see open).
- did: planned the ravine step by step in `.claude/context/plans/ravine.md`, with the
  exact tested code for every edit, and prototyped it in a scratch copy that is not
  committed. Applying the plan's edits to `index.html` reproduces the tested prototype
  byte for byte (checked mechanically). `index.html` itself is unchanged.
- did: added `tools/verify.js`, a movement checker in plain Node. It runs the game's own
  `updatePlayer` / `updateCamera` with the browser stubbed out and checks level
  integrity, reach per ability set against an `EXPECT` table, soft-locks over the whole
  level, an 85% jump-and-run handicap, the ravine camera, and optionally (`--baseline`)
  tick-for-tick lockstep against an older build and (`--deep`) a dense every-input
  search inside the ravine's hollows. Today's `index.html`: PASS, 12/12 wisps for every
  ability set, 655 places to stand, 0 stuck.
- decided: wisp 13 is free (the lure, visible from the surface), 14 needs the double jump,
  15 needs the cling, so each ability gets exactly one thing it's for. On the prototype:
  base 13/15, double jump 14/15, cling 15/15; soft-lock 0 of 714; the deep search gets no
  closer than 32px to wisp 14 without the double jump and 44px to wisp 15 without the
  cling, against a 15px pickup.
- decided: one fixed camera frame for the whole ravine with a 0.5s tilt, because a
  follow camera sways with the lookahead during wall kicks and lets Clawd drop off the
  bottom of the screen in a plunge. Feet stay at or above 274 of 288; a 0.7s tilt
  already puts them off screen.
- decided: the way out uses only plain jumps (one-tile rungs every 32px on alternating
  walls, under open sky), because an optional pocket must never trap a player who lacks
  a skill. Still true with jump and run at 85%.
- rejected: leaving the roofed cells see-through like the open gorge, because the
  hollows then read as floating slabs of ground. They get a dark rock back wall
  (`#120e1c`, picked by eye from four candidates).
- correction: earlier in this session the author was told the ravine "costs one pull
  request of level data plus a reachability check". That was too low. It also needs a
  camera zone (with the surface clamp kept separate from the taller room), a back wall
  for roofed cells, a fix so the leaves keep their density, three wisps and doc updates.
  Still one pull request.
- open: **which ravine.** Draft PR #12 (2026-09-27, unmerged) raises the far side of the
  same ditch into a 64px wall, which gates the bench, the door and the last two wisps
  behind the double jump or the cling. This plan digs an optional pocket instead. Only one
  can ship. Recommended: build this plan and close #12, because the author's latest call
  is optional, the pocket matches the V2 poster, and a gated ending walls out anyone who
  never finds the double jump. The author decides; nobody closes #12 unasked.
- next: the author picks between this plan and PR #12. If it's this plan, close #12, build
  per the plan in the next session, then the author plays it once in a real browser,
  since a feel check is the one thing the checker can't do.

## 2026-11-16 | session 6 | web
- note: PR #12 (session 4's raised wall) and PR #13 (session 5's plan and checker) were both
  merged on 2026-11-16, a minute apart, so `main` shipped the wall while its docs described
  the pocket. The author then chose the pocket ("build the pocket"), which settles it.
- correction: session 4's ravine claims were wrong. With no ability, a running jump pressed 2
  to 6 frames after leaving the left ledge (inside the 100ms coyote window) lands on the corner
  of col 73 and carries on to the bench and the door. So "A single jump (measured apex 49.3px)
  can't cross" and "without, 10/12 wisps ... and neither the bench nor the door" were false:
  the wall hid a five-frame trick instead of gating anything. `tools/verify.js` caught it (base
  reached 12 of 12, and the handicap check failed with 438 of 632 places stuck), and a sweep of
  jump timings through the game's own `updatePlayer` in Chromium confirmed it. Session 4's
  search ran a hand-written copy of the physics and never found that jump, and its one browser
  spot-check jumped too early. Verify with the checker, which runs the game's own code.
- rejected: keeping a gate and fixing the wall so it really gates, because that reverses the
  author's 2026-11-12 call, and the checker's soft-lock rule counts a gated ending as a failure.
- did: took the wall out by reverting 31f503c, which restores `index.html` byte for byte to the
  file the plan was tested against, then built the pocket from `.claude/context/plans/ravine.md`
  steps 1-5. A script applied every edit straight from the plan's own Find/Replace blocks (each
  had to match exactly once), so nothing was retyped. One commit per step, each pushed before
  its check ran.
- did: verified. Every checker gate matched the plan's expected output to the digit: step 1
  (112 x 38 tiles, 714 places to stand), step 2 (camera worst case feet at 274 of 288; lockstep
  674,462 ticks, 0 differences), step 3 (base 13, double jump 14, cling 15). The full
  `--baseline --deep` run passed all 8 checks in 272s: deep base 12,850,287 states, no
  closer than 32px to wisp 14; deep dj 72,841,913 states, no closer than 44px to
  wisp 15. Screenshots of both builds (plan step 7), 0 page errors: the surface is unchanged
  apart from the slot, the top rung and wisp 13 at the bottom edge; the ravine frame shows both
  lips, sky through the gorge, dark hollows with no seams and turf on the rungs.
- did: plan step 8 docs. README (wisp count, ditches, status line), AUDIT.md (the ravine note
  now carries the pocket's numbers and corrects session 4's), CLAUDE.md (the ravine is built)
  and the plan's status line (built).
- correction: merging PR #13 left the session-5 entry above session 4's, with no blank line
  between them. Moved session 4's entry back above it, as the plan asked; neither entry's
  wording changed.
- open: the feel check only the author can do. Play it once in a real browser: drop in, take
  wisp 13, climb out by the rungs. The tilt should feel like a glance down, not a cut.
- next: the ravine was item 1 of the proposed, still unconfirmed, "stable" list, and per-frame
  durations were half of item 2. Left: 2-3 `air` poses using the per-frame holds, then audit
  findings 4 and 5 together in the resize/draw path.

## 2026-11-16 | session 7 | web
- note: session 6 (the separate session that built the ravine) logged its entry in PR #15,
  which isn't merged yet, so on `main` this entry follows the misordered session 4. PR #15
  puts session 4 back in its place.
- did: found that PR #12 was merged by mistake a minute before PR #13 (the author confirmed
  it in chat), and that its wall doesn't gate. The checker reaches 12/12 wisps, the bench and
  the door with no abilities, and a replay through the game's own `updatePlayer` pins down
  the route: a jump pressed 1-5 ticks after running off the platform at cols 62-65 lands on
  top of the wall. Session 6 found the same thing independently.
- did: opened PR #14 to undo the wall. The author closed it unmerged, because PR #15 has the
  same revert plus the ravine.
- did: checked PR #15 ahead of the author's merge. Its `index.html` is byte-identical to the
  prototype verified on 2026-11-12, it boots with 0 page errors, and the checker passes
  (5 checks) with the plan's numbers.
- did: generated status report SR-clawdvania-003.
- broke/fixed: the `project-status` skill's synced template again tells the reading assistant
  to answer "Section 5's open questions" (they're Section 3). Session 2's fix to the skill
  didn't last. The report uses Section 3. The skill lives outside this repo, so it isn't
  fixed here.
- next: the author play-tests and merges PR #15, then 2-3 `air` poses using the per-frame
  holds.

## 2026-11-18 | session 8 | web
- note: Satejp10/Clawdvania#15 was merged into `main` at 07:39 UTC (merge `d86870f`). The live
  page now matches `main` (SHA-1 `b7414f33…`) and shows the v0.1 label. Pages serves `main`
  only, so the branch's own page showed the old build until the merge. The author downloaded
  the branch's `index.html` to see v0.1 first.
- did: the author played the ravine and said it "seems to be working" [logged: 2026-11-18].
- did: re-ran `node tools/verify.js` on the merged file: PASS (5 checks), 70.7 s.
- did: generated status report SR-clawdvania-004. It supersedes SR-clawdvania-003, whose
  acceptance SHA (`f58a71e2…`) is stale. `main` is `b7414f33…`.
- decided: the version label is a hand-edited constant in two places, `#build-version` in
  `index.html` and the README's Status line, because there is no build step to stamp it.
- rejected: a generated version stamp, because the project has no build step.
- decided: hide the label on touch-capable devices, because the touch jump button sits in the
  same corner.
- rejected: showing the label on touch screens, because it covers the jump button. Side
  effect: touch-screen laptops also hide it.
- broke/fixed: nothing broken.
- open: the four-item "stable" list is unconfirmed. So are "no fail state, no timer or score,
  no backtracking", and the purpose of `Resources/Clawdvania_Poster_V3_Wisps_cropped.png`,
  which nothing references.
- next: the author decides the "stable" list. If it is accepted, build item 2: 2–3 `air`
  poses on the per-frame holds.

## 2026-11-18 | session 9 | web
- did: researched recent Claude-made browser demos: a GitHub list of about 2,800 posted works (480 of them games), plus a few game write-ups. The videos were not watched. Notes saved to Box under Claude/Clawdvania, not to the repo. No game code changed.
- did: checked before writing: `node tools/verify.js` PASS (5 checks, 52.3 s); the live page's SHA-1 equals `main`'s `index.html`; no open pull requests.
- did: generated status report `.claude/context/reports/SR-clawdvania-005.md`, which supersedes SR-clawdvania-004.
- decided: proposed, not yet confirmed by the author. The first visual step is a Canvas 2D poster pass, and WebGL only if that falls short. The game already draws glow in Canvas and the poster gaps are Canvas-sized, so this is the cheapest test of whether WebGL is needed.
- rejected: a WebGL rewrite as the first step, because it is the most expensive path and the Canvas route has not been tried. Also rejected: a 3D rewrite in the style of the viral demos, because it would be a different game (no painted world, no pixel crab).
- correction: the chat answer today said most of the demos are WebGL/GLSL and called one tip "widely shared." The first was a guess from titles, not a count, and the tip came from one post. The Box overhaul note repeats both; report 005 supersedes it.
- correction: the chat answer said Canvas 2D "can only fake light." The game already uses additive Canvas glow, so that was too strong.
- broke/fixed: nothing broken.
- open: whether the author accepts the four-item "stable" list; whether "no fail state, no timer or score, no backtracking" is confirmed; whether the poster pass goes in before "stable".
- next: the author answers the three questions in report 005. If the poster pass is approved, build it as one change, checked with `--baseline` against `ae83d91`. If not, the air poses wait on the stable list.

## 2026-11-23 | session 10 | web
- did: the author played v0.1 through to the ending ("so far so good", 10 wisps) and asked for the next step, and for a plan if there wasn't one. The next step was report 005's Canvas 2D poster pass, which had an outline but no build plan. Wrote one: `.claude/context/plans/poster-pass.md`, with the exact change as `poster-pass/index.patch`, a browser check `poster-pass/check.js` and `poster-pass/before-after.jpg`. `index.html` is untouched.
- did: prototyped the pass in a scratch copy of `index.html` and checked it. `node tools/verify.js <prototype> --baseline <v0.1>`: PASS (6 checks) in 41.9 s; lockstep compared 674,462 ticks with 0 differences. `check.js`: 9 of 9 on the prototype. On v0.1 it fails 4: Clawd slides 146 px past the door, a jump rises 7.3 px, there is no walk-again, and his eye pixels come out 2 or 3 px wide (audit finding 4, now measured). The patch applies to v0.1 (SHA-1 `b7414f33…`) and gives the prototype byte for byte (`69fd3234…`).
- did: measured cost in headless Chromium, which renders in software, so only the ratio means anything: about 15% more per frame (walk at 1280x720: 51.9 ms against 59.2 ms). It was about 30% until the haze was baked into the farthest hill layer instead of being its own full-screen pass.
- decided: proposed, needs the author's yes: the poster pass goes before the rest of the "stable" list (question 3 of report 005), and as v0.2.
- decided: proposed, needs the author's yes: the ending ignores input once Clawd reaches the door. He steps inside about 4 s in, a closing card follows, and after 11 s any key or tap starts the walk again. A closing sequence needs him to stay put, and it fixes walking on past the house (AUDIT smaller notes).
- decided: the far-hill cottage stands on the layer's crest at x 471, small and hazy, and fades out while the camera moves from x 860 to 1060, before the real cottage appears at 1094, because two cottages on screen at once would be confusing.
- rejected: the far cottage at its old size (30 px), because it read as a house in the playfield next to the floating ledges.
- rejected: drawing the far cottage's windows after the night tint like the other lights, because they would show on top of platforms that pass in front of it (worked out from the geometry, not seen).
- rejected: keeping the god rays and the top-right sun, because the posters light the scene from the horizon.
- correction: while prototyping, a curve in the ravine's gorge was blamed on the new farthest hill range, which was lowered for it. The curve is the far hill's crest seen through the slot, and it was there in v0.1 too. The lower range stayed because it still looks right.
- broke/fixed: nothing broken in the game.
- open: the author's yes on the poster pass and on the new ending; the closing card's wording (it has no credit line); questions 1 and 2 of report 005 are still unanswered.
- next: if the author says yes, build it from the plan (apply, both checks, docs, v0.2, draft PR), then the author plays it once, on a phone too.
- did: generated status report `.claude/context/reports/SR-clawdvania-006.md`, which supersedes SR-clawdvania-005. Checked for it: `node tools/verify.js` on today's `index.html` PASS (5 checks, 40.6 s); the live page's SHA-1 equals `main`'s `index.html` (`b7414f33…`).
- broke/fixed: the plan's first Box upload (`poster-pass-plan-2026-11-23.md`) went out with a placeholder line instead of the plan text, and the Box tools in this session can't delete or overwrite a file. Left a comment on it saying so and uploaded the full plan beside it as `poster-pass-plan.md`. The stub can be deleted by hand.
- did: the author merged PR #19 (the plan) and said "build v0.2". Built it from the plan with no new logic: `git apply` of `poster-pass/index.patch` gave `69fd3234…` as expected, then `#build-version` and the README went to v0.2.
- did: checked the final `index.html`: `node tools/verify.js index.html --baseline <v0.1>` PASS (6 checks) in 41.2 s, lockstep 674,462 ticks with 0 differences; `poster-pass/check.js` 9 of 9 in 47.4 s. Both match the plan's expected output.
- did: retook `docs/screenshot.png` and `docs/thumbnail.png` with `check.js` after the version bump (the first take still said v0.1 in the corner) and re-saved them losslessly: pixels identical, 1,191 KB to 733 KB and 933 KB to 595 KB. The dark shape at the top left of the README image is a foreground branch; the old image has it too.
- did: README "Look:" line (no god rays; the horizon glow, the far cottage, up to 2×, Clawd on whole pixels) and Status (v0.2, the new ending); AUDIT findings 4 and 5 and the walk-past note marked fixed; the plan's status set to built.
- correction: the plan said Clawd is drawn at a whole number of device pixels per sprite pixel, but not that this changes his size against the world. He's drawn at `k / S` of his old size: 1.2× in a 1280×720 window, 1.07× at 1920×1080. Noted in AUDIT and in the PR, for the playtest.
- open: the author plays the PR's `index.html` once (the sky's warmth, the far cottage's fade, the ending's timing, Clawd's size, smoothness on their slowest device); the closing card's wording; questions 1 and 2 of report 005.
- next: if the playtest is good, merge, and the live site shows v0.2. If not, tune from the author's notes in the same PR.
- did: generated status report `.claude/context/reports/SR-clawdvania-007.md`, which supersedes SR-clawdvania-006. Checked for it: the live page's SHA-1 equals `main`'s `index.html` (`b7414f33…`, still v0.1); every line and file cited in its section 2.3 re-checked with grep.
- note: the author merged Satejp10/Clawdvania#20 (v0.2) at 20:02 UTC, merge `769fff0`. Checked: the live page's SHA-1 equals `main`'s `index.html` (`86dace47…`) and its corner reads v0.2, so report 007's next action 1 is done. Stopped watching the PR, cancelled the check-in, restarted this branch from `main`, and left a comment on SR-clawdvania-007 in Box saying it merged.
- did: added `.claude/context/FEATURES.md`, one list of every feature: built, planned, ideas and ruled out. The author asked whether one existed. It didn't: features were spread across the README, this log, `AUDIT.md`, the plans, the reports and two Box notes. `CLAUDE.md` now says to update it in the same commit as the feature. A copy is in Box as `features-2026-11-23.md`.
- decided: the list lives in `.claude/context/` beside this log and the plans, not in the README, because it's working memory for building the game, not something players read.
- did: logged the author's idea of breakable floors and a downward slash (like Hollow Knight's Desolate Dive) under Ideas in `FEATURES.md`. Floors crumble when walked on but hold; the slash breaks them and opens a secret area. Five questions to settle before planning are listed with it: slash or slam (the game has no combat), how big the secret areas are (scope), controls (Down is unused on keys; phones have no down button), there from the start or found, and safety (a plain-jump way out, floors that reset, `tools/verify.js`). Nothing built.
- open: the author's phone check on the live site (planned for tomorrow); questions 2–4 of report 007: a credit line on the closing card, the stable list, and "no fail state, no timer or score, no backtracking".
- next: the phone check. Then, if the stable list is accepted, the jump poses.
- did: generated status report `.claude/context/reports/SR-clawdvania-008.md`, which supersedes SR-clawdvania-007. Checked for it on `main` at `d93c121`: `node tools/verify.js index.html --baseline <v0.1>` PASS (6 checks) in 58.8 s, lockstep 674,462 ticks with 0 differences; `poster-pass/check.js` PASS (9 checks) in 62.7 s; the live page's SHA-1 equals `main`'s `index.html` (`86dace47…`) and reads v0.2; no open pull requests. A copy is in Box.

## 2026-11-24 | session 11 | web
- decided: the owner accepted the four-item "stable" list as written (question 1 of report 008). Items 1 and 3 and the first half of item 2 are built. Left: the jump poses (v0.3), then the smaller notes. When those are built the game is "stable", which is what the claude-works submission waits on.
- decided: confirmed by the owner: no fail state, no timer or score, and no backtracking. Backtracking means returning to earlier areas; a local trip like the ravine is fine. This was a proposal from session 2 until now. Recorded in `CLAUDE.md` and under Ruled out in `FEATURES.md`.
- decided: the closing card gets a credit line, in the owner's words: "by Satej Patil · made with Claude Code" (question 3).
- decided: breakable floors stay under Ideas as a possible mechanic, not planned (question 5). If they're ever planned: a slam, not a slash; small pockets, not a second area; and Clawd has the move from the start. Controls and safety are still open.
- open: the phone check. The owner's message kept the template's placeholder ("[all fine / what felt off]") where the result would go, so nothing was fixed for it.
- did: built v0.3 on the per-frame holds. The one `air` pose became three sets picked from Clawd's vertical speed (`airPose`): `jump` while rising faster than 80 px/s, `top` within 80 px/s of still, `fall` after that. The band is `TUNING.apexPoseVy`. `jump` runs on its own clock, `player.jumpT`, which each of the three jump branches resets, and has two frames: the launch, a crouch held 0.06 s (exactly 3 ticks), then the rise, held for as long as he rises (`hold: Infinity`). Rise: eyes up, arms swept down, legs trailing. Top: v0.2's air pose, unchanged. Fall: arms flung up, eyes on the ground, legs straight. A full jump draws launch 3 ticks, rise 11, top 8, fall 12.
- decided: the anticipation shows in the first 3 ticks of the jump, while Clawd is already rising, because holding him on the ground for it would add 50 ms of input lag to every jump.
- decided: the pose follows vertical speed rather than time since takeoff, because a timed sequence is wrong for hops, wall kicks, the double jump and ledge drops.
- decided: the top pose stays v0.2's air pose, because the owner likes the existing animations (session 3).
- decided: the launch frame is drawn without the in-air stretch. Rejected: keeping the stretch (it undid the crouch) and a squash (it read as a pancake). Picked by eye from renders of all three.
- rejected: four other rise and fall drafts. The pair chosen reads as eyes up, level, eyes down across the arc.
- did: the credit line on the closing card, in Georgia like the rest of the card, smaller and dimmer than "thanks for walking home" and 22 design px below it. It fades in with the card.
- rejected: a sans-serif credit, because it competed with the thanks line.
- did: the version label to v0.3 in `#build-version` and the README's Status. Retook `docs/screenshot.png` with `check.js` because its corner read v0.2: 171 px differ, all in a 33×21 box around the label; re-saved losslessly. `docs/thumbnail.png` came out identical and is unchanged.
- did: `check.js` gained a poses check that reads which frame the real `render()` draws, tick by tick, through a full jump. On v0.2 it fails ("air 0 x34"); on v0.3 it passes.
- did: checked the final `index.html` (SHA-1 `4c5da663…`): `node tools/verify.js index.html --baseline <v0.2>` PASS (6 checks) in 61.7 s, lockstep 674,462 ticks with 0 differences; `check.js` PASS (10 checks) in 64.7 s. Also looked frame by frame at a double jump (a tuck, then the kick) and a wall kick (a crouch facing away from the wall, then the rise), and at the closing card on an emulated phone in landscape: the credit is readable and clear of the touch buttons.
- did: before/after images for the PR in `.claude/context/review/v0.3/` (`jump.png`, `closing.jpg`), made by `shots.js` beside them.
- next: the owner judges the images in the draft PR and merges it or asks for changes. Then the phone check on the live site, then the smaller notes.
- note: the owner merged Satejp10/Clawdvania#23 (v0.3) at 23:35 UTC, merge `73d7757`. Checked: `main`'s `index.html` equals the PR head (SHA-1 `4c5da663…`), and the live page has served it since 23:36:46 UTC with the v0.3 label. Restarted this branch from that merge.
- did: the owner played the live site on a phone (2026-11-25): "seems fine and smooth". That closes the phone check with nothing to fix, including Clawd's start beside the touch buttons.
- note: the owner's verdict on v0.3 (2026-11-25): still too crude, and it doesn't use what Opus 5.5 can do with animation. That meets the condition the WebGL pass was held back for (FEATURES.md, Ideas).
- next: proposed, needs the owner's yes: a one-screen prototype in a separate file (WebGL2 light, a sky and world that move, Clawd animated with legs that step in turn, still pixel art), judged as a side-by-side video with v0.3. The smaller notes wait for that decision, since two of them (`const screen`, reduced motion) touch the render code it would replace.

## 2026-11-25 | session 12 | web
- did: the owner said "go" to the one-screen WebGL prototype. Built `.claude/context/plans/webgl/prototype.html`: v0.3's game code verbatim, its Canvas 2D drawing replaced by a WebGL2 renderer (inline GLSL, a float buffer, bloom and a grade), and v0.3's HUD code unchanged on a transparent canvas on top. What it draws and how: `plans/webgl.md`.
- did: the light. Every wisp, Clawd's lantern, a pickup's flash and the cottage's window and door light the turf, the grass, the earth and Clawd. Each light's ray is checked against a distance field of the level, so earth casts shadows and light sinks only a few px into it.
- did: the world moves. Clouds drift and are lit from below, stars come out with the dusk, trees sway, about 3,100 grass blades sway in gusts, part around Clawd and flatten outward when he lands, roots hang under ledges, fireflies and motes catch the light, big out-of-focus leaves sit in the corners like the posters.
- did: Clawd is still pixel art on whole screen pixels, but built from parts every frame: four legs that step in turn, arms that swing, a bob, a lean into starts and stops, eyes that go to the nearest wisp when he stands still, squash on landing, and v0.3's jump, top and fall poses rebuilt the same way. Footstep sounds come from the steps.
- did: the whole walk plays, ravine and ending included, so the owner can play it to the end; the polish went into the first screen.
- did: `plans/webgl/route.js` (a scripted run, checked in the game's physics) and `plans/webgl/record.js` (plays it into v0.3 and the prototype frame for frame). The video and stills are in `.claude/context/review/webgl-prototype/`.
- did: checked the final `prototype.html`: `node tools/verify.js .claude/context/plans/webgl/prototype.html --baseline index.html` PASS (6 checks) in 68.4 s, lockstep 674,462 ticks with 0 differences. The recording compared both builds' positions and cameras after each of its 365 frames (12.2 s): identical, and no page errors. Looked at eight frames of the finished video: the title, the ledges, the pickup on the hidden ledge, the ditch, the block and the end.
- note: after the recording, the prototype gained a fallback for phones that offer only half-float render targets. The browser asks for it only when full float targets are missing, and they weren't on the recording machine (checked), so the video shows the committed file.
- decided: wisps Clawd carries become small embers whose light is his lantern, and the wisps at the eave share one light, because 15 full wisps orbiting him summed to a white blob that hid him (seen in test frames of the ending).
- decided: new effects draw their randomness from seeded generators, never `Math.random`, so v0.3's particles come out the same in both builds and the video lines up.
- decided: the video's route goes ledge to ledge and leaves wisp 1 glowing on the ground, because a double jump from beside wisp 1 to the second ledge bonks the ledge's underside.
- broke/fixed: during the build, `half` (a reserved word in GLSL ES 3.00), a constant used before it was defined, a missing JS copy of the shaders' wind, light that faded too fast to show on the ground, a pickup flash that hid Clawd, and front grass that hid his legs. All fixed before the recording.
- open: the owner's verdict (roll out, change or drop); Clawd pixel or smooth; speed on real GPUs and phones is unmeasured (the recording machine draws WebGL on the CPU).
- next: the owner watches the video in the draft PR (and can open `prototype.html`). The smaller notes wait for the verdict.
- broke/fixed: the tool that writes PR text turned every image in it into broken text (a WebP, then a GIF), and a link to the MP4 too. Plain links to the JPG stills and to a folder came through, and the images in Satejp10/Clawdvania#23 came through on 2026-11-24. So the PR links the review folder, where GitHub plays the GIF when it's clicked; `record.js` now makes that GIF in place of the WebP. For later PRs: link files or folders, don't embed images.

## 2026-11-30 | session 13 | web
- decided: the owner lifted every rule on what Clawdvania can be and how it's built, including no combat. Each one is now an open choice, decided per change on its merits. This entry supersedes every earlier entry that set these rules, including 2026-08-01 session 2 (the five-minute vignette with one ravine and no second area, "one file" locked, polish over content, and the proposed no fail state, timer, score or backtracking), 2026-11-12 session 5 (the ravine optional, and an optional pocket must never trap anyone), 2026-11-16 session 6 (no gate on the walk home), 2026-11-18 session 9 (Canvas 2D first, no 3D rewrite), 2026-11-23 session 10 (the two cottages never on screen together) and 2026-11-24 session 11 (no fail state, timer, score or backtracking confirmed; for breakable floors, a slam not a slash and small pockets not a second area).
- decided: lifted, so these are now open choices:
  - one self-contained `index.html`; nothing loaded at runtime; no asset files; runs from `file://`
  - no engine or library; no build step; Canvas 2D first
  - 2D only (the 2026-11-18 "no 3D rewrite" ruling)
  - no combat
  - no fail state, no timer or score, no backtracking
  - nothing may gate the walk home; the ravine stays optional
  - a five-minute vignette with one area; no second area
  - polish beats content
  - smaller design invariants written as "never", "always" or "locked" (for example, the two cottages never on screen together) now describe the current build; they aren't rules
- decided: these habits stay, because they keep sessions honest and don't limit the game:
  - end every response with a TLDR
  - flag suggestions as suggestions and don't build them unasked
  - update `FEATURES.md` in the same commit as a feature change; this log stays append-only
  - use `tools/verify.js` for movement changes: `--baseline` when the walk should not change, and update `EXPECT` in the same commit when it changes on purpose
  - keep the fixed 60 Hz simulation separate from rendering
  - work on a branch and open a draft PR; the owner merges
  - if a change adds files, a library or a build step, keep `verify.js` and `check.js` working in the same PR
- note: the owner merged Satejp10/Clawdvania#25 on 2026-11-25 at 14:49 UTC (merge `7e1c055`). It added the prototype, its tools, the video and the docs beside the game; `index.html` didn't change, and the live site still serves v0.3.
- note: the owner's verdict on the WebGL prototype (2026-11-30): "a visible improvement". No rollout decision yet.
- did: updated the living docs, docs only, no game code. `CLAUDE.md` describes the current build as facts and records this decision. `FEATURES.md` lost its Ruled out section; its five items are under Ideas, each marked "reopened 2026-11-30". The README, `AUDIT.md`, `plans/webgl.md` and one comment in `tools/verify.js` no longer state lifted rules. No comment in `index.html` stated one, so it's unchanged; its link-preview text still says "none of the combat" (page content, not a comment). Old reports, finished plans and past entries here are left as they are.
- open: roll out, change or drop the prototype; Clawd pixel or smooth; the prototype's speed on real GPUs and phones.
- next: the owner's call on the prototype. The smaller notes still wait on it.

## 2026-12-14 — WebGL prototype at its own address on the live site

- asked: the owner asked to put the prototype on the live site at `/webgl.html`, to test it on a phone before deciding on a rollout.
- did: added `webgl.html` at the repo root, an exact copy of `.claude/context/plans/webgl/prototype.html`. `index.html` is unchanged, and nothing on the main page links to the new address. Loads in headless Chromium with no console errors.
- note: GitHub Pages serves `main` from the root, so the file goes live when the PR merges. The copy and the original must be kept in step by hand.
- open: the prototype's speed on the owner's phone; then roll out, change or drop it.

## 2026-12-14 — WebGL version replaces v0.3 as the main game (v0.4)

- asked: the owner tried `/webgl.html` on a phone ("so far so good, its working") and said "yes replae it" to making the WebGL version the main game, with v0.3 kept at its own address.
- did: `index.html` (v0.3) moved to `v03.html`; `.claude/context/plans/webgl/prototype.html` moved to `index.html`, with its title, corner label (now "v0.4") and the no-WebGL2 message (now links to `v03.html`) changed. `webgl.html` now just redirects to the main page. `docs/screenshot.png` and `docs/thumbnail.png` replaced with `check.js` shots of the new build. CLAUDE.md, README, FEATURES and `plans/webgl.md` updated.
- did: `check.js` prints SKIP for its pixels and poses checks on the WebGL build, because both read Clawd off v0.3's Canvas 2D sprite, which the WebGL build doesn't draw. They still run and pass on `v03.html`.
- checked: `node tools/verify.js index.html --baseline v03.html` PASS (6 checks), lockstep 674,462 ticks, 0 differences. `check.js index.html` PASS (8 checks, 2 skipped). `check.js v03.html` PASS (10 checks). The redirect and the no-WebGL2 message checked in headless Chromium.
- open: the smaller AUDIT notes, now unblocked; Clawd pixel or smooth.

## 2026-12-15 — The smaller AUDIT notes on v0.4

- asked: the owner said "go" on the smaller AUDIT notes that waited on the WebGL rollout.
- did: wisp pickup moved out of `render()` into `collectWisps()`, run every fixed 60 Hz step after `updatePlayer`, so collection no longer depends on the frame rate. `const screen` renamed `cvs`, and the orientation lock uses plain `screen` again. With the reduce-motion setting on, the rotate-your-phone card holds still and no leaves fall. A 🦀 data-URI favicon in `index.html` and `v03.html`. `check.js`'s `H.ticks` now picks up wisps each step, as `frame()` does. AUDIT and FEATURES updated.
- checked: `verify.js index.html --baseline v03.html` PASS (6 checks, 0 differences over 674,462 ticks). `check.js` PASS on `index.html` (8, 2 skipped) and `v03.html` (10). In headless Chromium: walking right from the spawn with no render calls picks up the first wisp; with reduced motion emulated there are 0 leaves and the card's animation is off; no page errors.
- open: the LICENSE, waiting on the owner's choice (MIT recommended).

## 2026-12-15 — LICENSE

- decided: the owner picked "All rights reserved" for the repo's license (MIT was offered and recommended).
- did: added `LICENSE` (copyright 2026 Satej Patil, all rights reserved) and a License line in the README. AUDIT's last smaller note is struck through, and FEATURES marks the smaller notes done.

## 2026-12-17 — The look test (three looks of one ravine shot)

- asked: the owner said "Restart it here" after the first try at the look test stopped mid-build with nothing pushed. The brief (Box, `STATUS-2026-12-04.md` and `metroidvania-direction-2026-12-04.md`): one 8-second ravine shot in painted dusk, lit pixel and paper cut, delivered as a draft PR with a video of each.
- did: `plans/look-test.md` (the shot, beat by beat). `look-test/index.html`: one page, plain Canvas 2D, all three looks drawn in code from the same shot (Clawd's path, poses, camera, wisps and lights are functions of time), with look buttons, keys 1 to 3, pause, a scrubber and a High/Low quality switch. `look-test/render.js` runs the page's own engine code in Node with `@napi-rs/canvas` (Skia) and pipes frames to ffmpeg, so the videos are the page's frames. Rendered `review/look-test/`: A.mp4, B.mp4, C.mp4 (8 s, 30 fps, 1152×648), a still each second, `compare.jpg` (each look at 2, 5 and 7.5 s) and `compare.gif` (all three stacked).
- note: three.js and a headless browser weren't used because this environment blocks the Playwright browser download, so `check.js` couldn't run here; it doesn't cover the look test anyway. `index.html` and `tools/verify.js` are untouched.
- note: two of the Clawd 400 GIFs (CC BY 4.0, by 风花叶) were looked at as motion reference for the squint and the crouch; no frames were copied.
- checked: `node tools/verify.js` PASS (5 checks). Own review of each look at every second and on contact sheets over two rounds (fixed: floating distant hills, the cliff hiding the sun, foreground leaves landing mid-frame, Clawd washing out to cream in the pixel look, an over-bright lit wall streak). Frame times in Node on one 2.1 GHz Xeon core: A 22 ms at 960×540 and 9 ms at 640×360, B 12 ms, C 37 ms at 960×540 and 14 ms at 640×360. Not measured on a phone.
- open: the owner's pick of a look; then plan that look for the real game (likely in the WebGL build).

## 2026-12-17 — Four more looks after painted dusk

- asked: after PR #30 merged, the owner said "painted dusk is definitely the best out of these but can you explore some more".
- did: painted dusk's painter now reads a theme, so three variations share it: G golden gouache (flat four-value bands chosen from blurred light, a banded sky), N blue hour (after sunset; stars, stronger light from Clawd, the wisps and the window), O thick oil (bristle daubs and raised paint, orange against teal). One new direction, W ink and wash (watercolour washes on paper with ink lines and an inked Clawd). The page has keys 1 to 7; A, B and C keep keys 1 to 3. `render.js explore` writes G, N, O and W videos and stills, `compare-explore.jpg` and `explore-grid.mp4`.
- checked: `node tools/verify.js` PASS. Own review on contact sheets over two rounds (fixed: the gouache bands looked like camouflage until the band was picked from blurred light; blue hour's near cliffs were near black; the wash's near cliffs were blotchy). Painted dusk A checked against its old frames after the refactor: same picture within JPEG noise. Prep at 960×540 in Node: A 1.3 s, G 2.3 s, N 1.8 s, O 2.6 s, W 1.5 s; frames 24 to 26 ms. Not run in a browser here (the Playwright download is blocked).
- open: the owner's pick among the seven.

## 2026-12-17 — Three looks picked

- decided: the owner picked "1 5 6 we can use them for different settings levels time etc": painted dusk, blue hour and thick oil, each for a different part of the game (levels, time of day and so on).
- did: FEATURES records the pick.
- open: which look goes with which setting; then plan one playable room, most likely in the WebGL build.

## 2026-12-17 — Plan for the three looks in the game

- asked: the owner said "good idea lets see" to a plan for one room that switches between the three picked looks.
- did: `plans/looks.md`. Suggested mapping: painted dusk on the surface, blue hour toward the cottage (blended by the existing `uDusk`), thick oil in the ravine (blended by `cam.dive`). Built as GPU passes and palettes in a prototype beside `index.html`: colours out of the shaders into a `LOOKS` table, a Kuwahara pass, blue hour's palette and light, thick oil's stroke and impasto pass, a look switch for review, then a side-by-side video and a phone test.
- open: the owner's yes to build it; whether the mapping is right; whether Clawd stays pixel art.

## 2026-12-17 — Three-looks prototype

- asked: the owner merged PRs 31 and 32 and said "Build it".
- did: `looks.html`, generated from `index.html` by `plans/looks/make-looks.js`. Mood colours, night, sunset glow, stars, light strength and the grade come from a `LOOKS` table; a paint pass (Kuwahara, plus strokes, bristles and impasto for thick oil) runs on the world before Clawd. Painted dusk on the surface, blue hour toward home, thick oil in the ravine; L and `?look=` force one. Details in `plans/looks.md`.
- checked: `verify.js looks.html --baseline index.html` PASS; shaders parse. Not seen running: no browser could run where it was built.
- open: the owner's look on a phone and a computer; speed of the paint pass on a phone; whether the mapping and Clawd's pixel art stay.

## 2026-12-17 — Mouse controls

- asked: the owner wanted the game "mouse playable too", and mentioned Swordigo (Touch Foo's 2012 iOS platformer) as a game he loved. It was taken as a feel reference only: run, jump and double jump on separate buttons; nothing of its art, names or levels.
- did: hold the left button to walk toward the pointer (Clawd stops steering once his slide would carry him to it, with 12 px of slack before he walks again, so he settles instead of rocking); the right or middle button is jump, with the hop, full jump and double jump as on the keys; holding toward a wall in the air clings. Reads the whole `buttons` mask on every pointer event, because a second button pressed while the first is held arrives as a pointermove. Only `pointerType === "mouse"`; touch keeps its buttons. The press that starts or restarts the walk doesn't move Clawd. The right-click menu is off. Title and ending prompts say "click or press any key"; the play hint shows mouse controls when a mouse started the walk. `looks.html` regenerated.
- checked: `verify.js --baseline` (old index.html) PASS, 0 differences in 674,462 ticks; `verify.js looks.html --baseline index.html` PASS; new `tools/mouse-check.js` PASS on both pages (10 checks). Not seen in a browser: no browser runs here.
- open: the owner's try with a real mouse and a trackpad (two-finger click is the right button); restart and mute are still keys only.

## 2026-12-17 — 2.5D look trial

- asked: the owner remembered Swordigo and asked to try a 2.5D look: "lets try a video you made like earlier 4 variants, is that possible and painted looks can be ported over too cant they ??"
- did: `look-test/25d.html`, the ravine shot rebuilt as 3D models (signed-distance canyon and root ledges as a mesh, mesa, valley, props, a 3D Clawd) under a side-on perspective camera, drawn with WebGL2. Four looks: A painted dusk, N blue hour, O thick oil (palettes and paint passes carried over as GPU passes) and T toon outline (new). `render-25d.js` plus `render-25d.py` render the page's own engine and shaders with OpenGL (Mesa llvmpipe here) into videos, stills, `compare.jpg` and `grid.mp4` in `review/look-test-25d/`. Plan in `plans/look-test-25d.md`. Swordigo used only as the idea.
- checked: own review on contact sheets over two rounds (fixed: the sky showing below the canyon as a bright band, floating bush blobs on the left rim, rock noise too strong next to Clawd, valley haze too flat). Page script parses; the WebGL2 player mirrors the offline renderer but was not run in a browser here (none can run). Build about 3.5 s in Node; offline frames about 0.4 s each on software OpenGL. Not measured on a phone.
- open: whether the owner likes 2.5D enough to plan it; which look; phone speed.

## 2026-12-21 — 2.5D trial stuck on its loading screen

- asked: after merging PR #35, the owner opened the live `look-test/25d.html` on a computer and a phone: "gets stuck here eveen on mobile" (it stayed on "Building the ravine…" at 0.00s).
- found: the page script's first lines threw. It checked `?look=` with `'ANOT'.includes(value)`, and with no `?look=` the value was an empty string, which `includes` always accepts, so it then called `toUpperCase()` on the missing value. Nothing after that ran. The videos were unaffected because the offline renderer runs only the engine, not the page script.
- did: accept a look only when it's exactly one letter; show any error on screen instead of the loading message; new `look-test/check-25d.js`, which runs the whole page script in Node with a fake page and a fake WebGL2 (every real uniform reported) for seven start-up addresses.
- checked: `check-25d.js` fails 3 of 7 addresses on the merged page with the same error, and passes all 7 on the fixed one. Not run in a browser here (none can run), so shader compiling and the picture on a real GPU are still unchecked.
- open: the owner's look on the live page after this merges.

## 2026-12-22 — The three looks become the main game (v0.5)

- asked: the owner tried `looks.html` on a computer on 2026-12-17 ("theyre looking well") and on 2026-12-22 said "Make it the main game".
- did: `index.html` is now the three-looks game, labelled v0.5. v0.4 moved to `v04.html` (title "Clawdvania v0.4 (one look)"); `looks.html` redirects to the main page. README gains the L key and the v0.4 backup; CLAUDE.md's facts and FEATURES updated.
- checked: `verify.js index.html --baseline v04.html` PASS (6 checks, 0 differences); `mouse-check.js` PASS on both; all shaders parse. The looks themselves have been seen only on the owner's computer.
- open: speed and picture on a phone.

## 2026-12-22 — A playable 2.5D room in depth

- asked: the owner said the live game and the first 2.5D trial "doesnt feel much different from the earlier. When I said 2.5 D this is what I meant", with a Swordigo clip; then suggested reading bursts of 20 to 30 frames over 3 to 4 seconds.
- did: `look-test/room-25d.html`, one playable room of 3D blocks: camera tilted down about 13 degrees so block tops show, a deep walkway, a colonnade on its back edge, a taller row further back, dark foreground pillars, a shadow map and a light pool that follows Clawd. Painted dusk turns into blue hour near the cottage. Keys, touch and the v0.5 mouse scheme. `render-room25d.js` (scripted run) and `render-room25d.py` (OpenGL) make `review/room-25d/auto.mp4`, stills and `compare-v05.jpg`. Plan in `plans/room-25d.md`.
- checked: `check-room25d.js` passes for seven start-up addresses and a few seconds of keys and mouse; the scripted run reaches the cottage in 10.6 s with 5 of 7 wisps; shaders compile and draw under Mesa. Two rounds of own review on contact sheets and frame bursts (pulled the camera back, cut floating tree blobs and a heavy foreground beam, purpler sky at the top, darker blue-hour grass, camera rises less on jumps).
- open: the owner's look in a browser and on a phone; whether this is the 2.5D he means.

## 2026-12-22 — The 2.5D grove, lit from behind

- asked: on the room trial (PR #38), the owner said "you let the lighting and atmosphere of swordigo influence it i guess. We want more visusally pleasing exp", with an Ori and the Will of the Wisps clip to analyse.
- did: `look-test/grove-25d.html`, the same room and camera with Ori-like light and shapes: mossy heightfield ground with rounded corners, trees with root flares and puffy canopies, mossy floating rocks and log bridges, key light from behind, backlit leaves and grass, coloured haze toward the sun or moon, depth blur from the depth buffer, two-size bloom, light shafts, a light trail and fireflies. Render and check tools take `PAGE=`. `review/grove-25d/` has `auto.mp4`, stills and `side-by-side.mp4` against the room trial. Plan in `plans/grove-25d.md`. A comparison with an Ori frame is kept in the project folder, not the repo.
- checked: `PAGE=grove-25d.html check-room25d.js` passes all 7 addresses; shaders compile and draw under Mesa; three rounds of own review on stills and bursts (darker, softer foreground; finer leaf texture; less blown-out sun glow; rounder canopies; mossy log bridges in place of plank tables; darker earth bank).
- open: the owner's view; phone speed (heavier than the room trial); Ori-level detail if the direction is right.

## 2026-12-23 — Grove detail pass

- asked: "Start the detail pass on the Ori-style grove". Keep the dusk to blue hour walk. Add detail at every scale (moss, mushrooms, leaf clusters, bark), one strong light per scene with Clawd always the brightest point, and a dark, busy foreground. References: his four Ori stills, the earlier Ori frames, an Ori concept art page on Behance.
- did: in `look-test/grove-25d.html`: leaf-card clusters in place of canopy blobs (cut-out shapes in the world and shadow shaders), fissured bark, moss cushions, mushroom clusters, ferns, a near-black foreground of blades, fronds, roots and leaf masses; more and stronger dusk shafts with drifting dust, cold blue-hour shafts, lower fill and thicker haze, sky capped below Clawd, a white core on Clawd, dimmer wisps. Plan updated in `plans/grove-25d.md`.
- checked: `PAGE=grove-25d.html check-room25d.js` passes all 7 addresses; shaders compile and draw under Mesa; two rounds of own review on stills (denser leaf cards and smaller cores so clumps don't read as rocks; foreground raised into frame; thicker haze).
- open: the owner's view in a browser and on a phone; phone speed (more geometry and cut-out leaves).

## 2026-12-23 — The whole walk home in 2.5D, and a world plan

- asked: "ill test grove on mobile later, dont limit the game keeping mobile in mind ... Plan things and set in motion without me haivng to review for the next 30 hours." Then, while it was under way: "should we plan levels? if so then take a look at the level design of dark souls 1, hollow knight etc." and "this can be used as a skeleton/template for a proper game in future and not just a cute clawd mascot demo."
- did: `look-test/walk-25d.html`, the Ori-style grove grown into the whole walk home (300 tiles): dusk meadow, the grove, a ravine under a broken log bridge, a lantern path into blue hour, a bench overlook above a valley, the cottage. Title and ending cards, 16 wisps that follow Clawd, lanterns, drop-through bridges, sitting on the bench, 3D Clawd animation (planted feet, turns, take-off squash, apex spread, double-jump flip, springy landing, cling, sit, idle glances and claw wave), sound made in code. Chunked world drawn only in view. Split into `look-test/walk/engine.js`, `levels/walk-home.js` (data plus hooks), `levels/test-room.js` and `page.js`. `plans/world.md`: level design after Dark Souls 1 and Hollow Knight (hub, shortcuts, landmarks, ability keys, benches), the world in three acts, the skeleton's layout. `plans/walk-25d.md`: the walk.
- tools: `look-test/walk-search.js` (search over Clawd's moves with the engine's `step()`), `check-walk25d.js`, `render-walk25d.js` (plans the scripted run with the search) and `render-walk25d.py` with `glx.py` (the page's shaders through the system's OpenGL via ctypes, so moderngl isn't needed).
- checked: `check-walk25d.js` all passed: 8 page addresses; 3,192 places searched, all 16 wisps, the bench and the door reachable; no soft-locks; the same at 85% jump and run; the scripted run reaches the door with 16 of 16. Several rounds of own review on stills, contact sheets and close-up crops (camera brought in from 19.5 to 16.5 so Clawd reads; his glow moved behind him so he isn't a white blob; front grass kept short; ravine darkened with teal haze; overlook camera looks down over the valley).
- not checked: nobody has seen it in a real browser (none runs here) or heard the sound; phone speed not a target for now.
- open: the owner's look at the page and the videos; whether the world plan is the direction; merging.

## 2026-12-23 — Walk home quality pass, and act 2: the Old Oak

- asked (through the coordinator, from the owner's 30-hour go-ahead): leave PR #41 for review; on a new stacked branch, first a quality pass from frame bursts against the Ori stills, then act 2 from `plans/world.md` with at least one Dark Souls style shortcut that loops back and one Hollow Knight style ability gate, act 1 staying ungated.
- did (quality pass): Clawd 1.22 times bigger with a warm rim and a softer halo; trunks, rocks and grass between the camera and Clawd thin to a screen door around him; an overhead leaf canopy frames the top in wooded regions; rounder terrace corners; denser front bushes and blades; gathered wisps ride a loose ring behind and above him, dimmer as they grow. Before/after in `review/walk-25d-q2/`.
- did (act 2): `look-test/walk/levels/old-oak.js` (`walk-25d.html?level=old-oak`, also offered on act 1's ending card): from the cottage, climb the Old Oak for the leaf glide; glide over the gorge to the cliff; down its far side and back through the cave under it to a lever that lowers the drawbridge home. Engine keys and locks as level data: pickups, gates with levers (drawbridge and root gate drawn by the engine), the glide (hold jump after the double jump, falls at 2 tiles/s), pits (`killY`), `endWhen`, messages, `hidden` slabs and planks drawn by the level, `next`, a level's own `route`. Page: title and ending text from the level, a message card, sounds for glide, key and gate. Video and sheet in `review/act2/`.
- tools: the search plays macros against a fixed state of keys and gates and records which moves get a key or open a gate; glide moves; a walk off an edge now ends where he lands. `check-walk25d.js` checks levels with keys and locks in three states of the world.
- checked: `check-walk25d.js` all passed: 10 page addresses; act 1 reach, soft-lock, 85% handicap and route as before (16 of 16); the Old Oak: glide reachable with nothing past the gorge before it, lever reachable from every place with it, home from every place with the bridge down, 14 of 14 wisps. With the glide given at the start, 803 places past the gorge open up, so the gorge is the glide's lock. A crippled jump (apex halved) misses 2 wisps in act 1, so the reach check can fail. Own review on frame bursts and stills (oak top no longer a stump, the glide leaf turned to face the camera, the cliff given boulders, bushes and trees, the cave's front kept out of the see-through).
- not checked: a real browser, the sound, phone speed.
- open: the owner's review of PR #41 and #42; a save between levels; the other two act 2 branches (the Hollow, the lighthouse cliffs).

## 2026-12-23 — Act 3: the Hollow and Mirror Lake; a browser try

- asked: on PR #41 merged (09:47 UTC) and PR #42 waiting, the coordinator's next step: run acts 1 and 2 in a real browser, build act 3 from `plans/world.md` with a loop-back shortcut, write a WORLD-STATUS section. The owner asked whether the 2.5D version is on the README, and to add it once he merges #42.
- did: tried act 1 on the live site in the cloud browser: it loads and shows its "no WebGL2" notice, so it can't be played there, and no other browser may be installed here. Act 3, `look-test/walk/levels/mirror-lake.js`: drop into the Hollow (a teal valley), glide to an island in Mirror Lake for swim, swim under a hanging wall, climb the far shore to a high path back west, kick down a root ladder to the valley floor. Engine: water (pit without swim, never a safe spot; slow sink and strokes with it), a ladder gate, stroke and splash sounds. PR #42 retargeted to main after #41 merged. Draft PR #43 stacked on #42.
- checked: `ONLY=mirror-lake check-walk25d.js`: 11 page addresses; nothing past the wall or on the high path before swim; lever from every place with it; home from every place with the ladder down; 14 of 14 wisps; with swim at the start, 557 places past the wall open up. A bug the check caught: landing on the lake bed made it a safe spot, so a non-swimmer walked under the wall; fixed.
- open: README links once #42 is merged; a save between acts; a real-browser pass; art for the level-drawn pieces (see WORLD-STATUS).

## 2026-12-23 — A save, an Acts menu, the cliff kit and ENGINE.md (round 4)

- asked (through the coordinator): hold off on act 4; on a branch stacked on #43, do the three fixes from WORLD-STATUS starting with a save between acts, then an ENGINE.md and a level select so the owner can jump to any act; walk home ungated.
- did: draft PR #44. Page: a save in localStorage (abilities into every act, opened shortcuts per act, best run per act; `?fresh=1`, `?has=`, `?open=all`), an Acts menu on Tab (every act, testing links, frame times, a copyable report; pauses the game), frame times beside the fps. Engine: `rockMass` (cliff and cave kit) used for act 2's cliff and act 3's wall; under-water look (haze, dimmer key, cooler grade, bloom), bubbles, swim paddle. `look-test/walk/ENGINE.md`. WORLD-STATUS updated. Act 3 video re-recorded.
- checked: `check-walk25d.js` with 13 page addresses (fake localStorage, Tab presses; a key and an opened gate come back in a new game and reach the store), act 1 reach, soft-lock, handicap and route, both keyed levels in three world states.
- not checked: a real browser (none here); the save across a real reload.
- open: the owner's review of #42 to #44; README links after #42 merges; one continuous world joined at the cottage.

## 2026-12-23 — The 2.5D walk becomes the main page (v0.6); branch list

- asked (the owner, 14:56 UTC, relayed): "make the 2.5 main branch/landing page version. and do branch cleanup pls". Just before, his first real-browser report: act 1, Full detail, 1700 by 956, Brave on Windows (Chrome 159 engine), 4.2 ms average, 4.3 ms at 95%, 8.4 ms worst. Brave hides the GPU's name.
- did: draft PR #46. `index.html` is now the 2.5D page (scripts from `look-test/walk/`, link previews from `docs/walk-25d.jpg`, links to v0.5 and v0.3 in the note); v0.5 moved to `v05.html` (git mv, its link-preview address updated); `look-test/walk-25d.html` redirects to the main page with its query; `webgl.html` and `looks.html` redirect to `v05.html`. The no-WebGL2 notice links to v0.3. The 2D checks default to `v05.html`; `check-walk25d.js` reads `index.html` and finds its scripts from the page's folder. README, CLAUDE.md's facts, FEATURES, ENGINE.md and WORLD-STATUS updated.
- branches: 23 on GitHub. 22 are fully merged into main. `claude/walk-25d-q2` holds one commit main lacks, the merge of #43 into it, but merging it into main changes nothing (same tree), since #45 brought that work in. Deleting branches waits on the owner's yes.
- checked: `verify.js` (on `v05.html`) PASS, `mouse-check.js` PASS, `check-walk25d.js` on the new `index.html`.
- not checked: the new main page in a real browser (none here runs WebGL2).

## 2026-12-23 — One world joined at the cottage (milestone 1 of the 24-hour run)

- asked (the owner, 19:33 UTC: "whats next ? 24 hours to go", with the coordinator's plan): join acts 1 to 3 into one world with the cottage as the hub, keep the save, the Acts menu and the old act links; then a map, the rough art, and the lighthouse cliffs if time remains; each milestone its own draft PR from main.
- did: `look-test/walk/world.js` (rooms, exits, entries, map places); engine exits and entries (walk off an edge, or Down at a door; the cottage door is a rest), `newGame(mode, at)`, wisps that stay found; the page switches rooms with a short fade, saves found wisps, the wisps not yet taken home, where he rested and the rooms he has seen, and shows a hint at doors. Act 1's cottage is the hub: east past it to the Old Oak's room, the back gate (Down) to the Hollow's room. The Acts menu lists the valley first, then each act on its own (`?level=` as before), with room links for testing (`?room=`, `?entry=`). The back gate gets a small arch in act 1.
- found by the new world search: a player who dropped into the Hollow without the glide could never get back up (act 3 was built around the glide). Fixed by keeping the back gate shut until he has the glide (`needs` on an exit), with a hint that says why; so the Old Oak comes first.
- tools: `walk-search.js` searches can be resumed from new places, and `exploreWorld()` searches the whole world from the start in every state of keys and gates a player can reach, sharing a room's search between states that are the same for it. `check-walk25d.js` adds world:reach, world:softlock and world:keys, and page checks for the room switches. `render-world.js` and `render-world.sh` record the joins as one video (`review/world/`).
- checked: the world search: 20 room states, about 32,000 places; the cottage door, both keys, both levers, every exit and all 44 wisps reachable; home reachable from every place in every state; nothing past the gorge before the glide or past the hanging wall before swimming.
- not checked: a real browser (none here runs WebGL2), the fade and hint on a real page, the save across a real reload.

## 2026-12-23 — The map of the valley (milestone 2)

- asked: the 24-hour plan's second step, a map drawn from the level data (rooms seen, current position, bench), opened from a key and the Tab menu.
- did: `look-test/walk/map.js` (Canvas 2D, no engine): every room's ground, rocks, ledges, water, gates, bench and exits from its level data, placed by `map` in `world.js`, revealed as Clawd sees it (bins of two tiles, saved); his position, the cottage, the rest point, the lines between rooms, shortcuts shut or open, wisps found per room. Heights drawn 1.7 times taller, since the valley is wide and shallow. Q, Esc, a Map button and the Tab menu open it; the game waits under it. `look-test/map-preview.js` and `.py` draw it without a browser (a stand-in canvas painted with Pillow) for reviews: `review/map/`.
- checked: `check-walk25d.js` page check: Q opens it, the game waits, Q closes it, what he saw is saved; a map check draws every room seen and finds every room's name.
- not checked: the map in a real browser.

## 2026-12-23 — The rough pieces: lake, cave mouths, swimming, sounds (milestone 3)

- asked: the 24-hour plan's third step, the rough pieces in WORLD-STATUS: the lake's surface, the cave mouth, a swim pose, water and glide sounds.
- did: Mirror Lake (`levels/mirror-lake.js`): reeds and bulrushes on every shore, foam lips, lily pads (rim-lit, so they read at night) with pale glowing flowers, twinkling glints, a moon path and a faint water line in front, all from `decorate()` and a new `glow()`. The Old Oak's cave (`levels/old-oak.js`): rock teeth at both mouths, kept behind Clawd's line, boulders with moss framing them, a darker throat, falling teal drips. Engine: a swim pose (lean into the swim, bob, a breast stroke on each press, timed by `P.strokeT`). Page sound: a rush of air while gliding, lapping by how close he is to water, a low-pass muffle under water, bubbles on a stroke.
- checked: page check (13 addresses) and the act 1 route; acts 2 and 3 scripted runs end exactly as before (the physics didn't change). Before and after videos in `review/rough-art/`.
- not checked: a real browser; the sounds by ear (they run in the fake audio of the page check only).

## 2026-12-23 — Act 4: the lighthouse cliffs and the wisp light (milestone 4)

- asked: the 24-hour plan's fourth step, "if time remains": the lighthouse cliffs branch from `plans/world.md`.
- did: `look-test/walk/levels/lighthouse.js`, a room east of the Old Oak's far bank (`world.js`: the Old Oak's new east exit; on its own `?level=lighthouse`, act 4, offered on act 3's ending card): a cliff path and ledges, a cliff top with a bench and a fence, a rough sea (a pit, with the sea out to the horizon behind), a headland with an overhang and a sea cave under it, the lighthouse (banded tower, gallery, lamp room, a turning beam) with stairs on its face. The key is the wisp light at the lamp. Engine: ghost paths, planks and slabs with `needs`, solid only with that ability, drawn by `propsMesh` (glowing teal) and `glowMesh` (a shimmer before); the map draws them dashed, then teal. The ghost bridge over the sea is the lock and the way home; a ghost ladder leads into the sea cave. `check-walk25d.js` checks levels with no gates (key, then home). Material 6 needs its glow value: lily pads, foam and pickups drawn with it were black, fixed here and in the rough-art PR.
- checked: `ONLY=lighthouse`: before the light nothing over the sea or in the cave, every place reaches the light; with it home from every place, 14 of 14 wisps. `ONLY=world` with the new room: every state, home from every place, nothing over the sea before the light. Scripted run: 14 of 14 wisps, home at 48.9 s; video in `review/act4/`.
- not checked: a real browser.

## 2026-12-23 — The real page on real WebGL2, and what it found (next stretch, milestone 1)

- asked (the owner, 22:18 UTC, "utilise it to plan next steps without needing my monitoring", and 22:22, "Switched, go ahead"): plan the next stretch and build it. Plan: `plans/next-stretch.md`. One branch, one draft PR, a commit a milestone.
- did: `look-test/real-page.js` and `check-real-page.js`: `index.html` with all its scripts in Node on a real WebGL2 context (npm `gl` 10 release candidate, which wraps ANGLE; jsdom; @napi-rs/canvas; kept out of the repository, folder named by `DEPS`). The cloud browser still has no WebGL2. Fixed what an audit with it found: every room change rebuilt the room from nothing (0.5 to 1 s of frozen black), keys stuck when the window lost the focus, Ctrl+R and others swallowed, two keys for one move fought, a press inside one frame gave a full jump, a jump pressed under the menu came out after it, a hidden tab kept its sound, a lost graphics context stayed black. New: rooms next door built in a worker, up to five kept on the card; gamepad; full screen; one play report for every room walked. The page split into draw, sound, input, build worker and page.
- tools: the search is about three times faster (physics only, a tile grid) and the world search runs a thread per processor: 50 s instead of about 15 minutes, with the same places and wisps (79,755 places, 58 of 58).
- checked: `check-real-page.js` all passed, no script, shader or WebGL error at any address, 18 room changes at the fade's own length with nothing left behind on the card; `check-walk25d.js` for each act and the world, all passed.
- not checked: a real browser and graphics card, a real gamepad, the sound by ear.

## 2026-12-23 — See where you're going (next stretch, milestone 2)

- did: `look-test/eye.js` (the engine and `walk/draw.js` on real WebGL2 without the page: stills, sheets, videos, and `measure`: how much of Clawd is hidden and how far his colour is from what's around him). Camera ahead of falls and glides, wider on a long drop, Down looks over an edge; `g.blink` puts him back after a fall, clear of the lip (`footing()`; `P.footY` is now the camera's last footing, `P.safeX/Y` only the place to come back to); foreground trunks dissolve near the middle; Clawd deeper at dusk with a shade behind him (`uWarm`, `uHold`); the deep brighter; stones in the bank.
- checked: every act's scripted run still gets home; he stays between 24 and 83% of the picture's height (was up to 96%); hidden in none of 114 looks, faint in 2 (was 42 of 424); the world search unchanged (58 of 58 wisps, home from every place); the page coming back from the gorge in 0.6 s, 0.7 tiles or more clear of the edge.
- not checked: how the new camera feels; a person has to say.

## 2026-12-23 — The sea, the lighthouse, the lake and the Hollow drawn properly (next stretch, milestone 3)

- did: engine builders `rockMass()` (one displaced, layered block), `crag()`, `waterSheet()` (material 16: waves, sky, moon path, foam), `bigShroom()`, `cottage()`; a level's `sea`, `openSea`, `critters` (gulls, fish, moths) and `grass: true` on a slab; `glow(spr, { bar })` for shafts of light. `walk/draw.js`: bloom as separate passes at a quarter and an eighth of the size (`SH.bright`, `SH.blur`), and water mirrors the picture (a ray march in the post pass; water writes how much into the scene's alpha). Lighthouse, Mirror Lake and the Hollow redrawn with them.
- changed: `render-walk25d.py` can't draw the walk's glow any more (it knows one post pass); `eye.js` draws the walk now. The script still draws the older pages.
- checked: `check-real-page.js` all passed (15 addresses, 18 room changes, 62 MB on the card, Clawd hidden in 0 of 114 looks and faint in 1); `ONLY=lighthouse` and `ONLY=mirror-lake` all passed.
- not checked: how much the water and the mirror cost on a real graphics card (the play report will say).

## 2026-12-23 — The loop: the Undertow and the wisp dash (next stretch, milestone 4)

- did: `walk/levels/undertow.js` (act 5). Engine: the dash (`dashSpeed`, `dashTime`, `dashRest` in the tuning; `inp.dashPressed`), `veils`, `cave: true` (no sky, trees or far land; more light from all round), an exit's `gate`, gates that stand in two rooms under one id, `caveWall()`, `crystals()`, a `grate`; point lights are picked by distance both ways; bushes in front sit as low as the lowest ground close by, so they no longer hide a pit beside high ground (every room). `walk-search.js` has six dash moves.
- checked: `ONLY=undertow` all passed (16 of 16 wisps, nothing past the veil without the dash); `ONLY=world` all passed: 157,003 places in 21 room states, 74 of 74 wisps, all keys and levers, every exit used, home from everywhere. `check-real-page.js dash` (new): the veil stops him and says so, 4.3 tiles with the run after it, once in the air, the grate from both sides. Clawd hidden in 1 of 40 looks along the run, faint in none.
- not checked: how the dash feels, by a person.

## 2026-12-23 — Reasons to go back, and an ending (next stretch, milestones 5 and 6)

- did: engine: `winds` (rising air that lifts a glide), `bounces` (springy caps), `own` (how many of its wisps a level counts when played alone), `land: true` slabs (the back terrace follows them), `garden` lights, the finale (`g.finale`) and the figure in the sky (`g.stars`). 26 wisps in the first four rooms. Page: the garden's count on the rest card, the ending on the overlook's bench, the hour that turns at each rest after it (`world.done`, `world.hour`, `world.time` in the save). `walk-search.js` rides winds.
- fixed on the way: brown umbrella shapes in the banks and under trees (a tree's flare went on below its foot), thin bright dashes along every bank's lip.
- a finding: the first world search found 96 of the 100. The lighthouse's low wisp was too low over the sea and the window in the hanging wall had nothing to land on in front of it, so the wisp went up and the wall got a sill; one more only needed the search to let go of a glide.
- also: the map has a tint per room and rooms that no longer lie over each other; once 75 lights are home it shows the wisps still out there. A check that assumed every gate has a lever in its own room now knows the grate (`ONLY=lighthouse` had been failing on it since milestone 4).
- checked: `ONLY=world` all passed: 170,360 places in 27 room states, 100 of 100 wisps, all keys and levers, every exit used, home from everywhere. Each act on its own: all passed (16, 14, 14, 19 and 16 wisps). `check-real-page.js` all passed (15 parts), with `ending` new: the garden's count, the map's last lights, the ending only with every light home and not broken off by a key, its card and time, the hour turning at each rest. The three acts whose rock changed still finish their scripted runs.
- not checked: whether a hundred wisps is a pleasure or a chore, and how the winds and caps feel. A person has to say.

## 2026-12-23 — The whole valley, played through (next stretch, milestone 7)

- did: `look-test/playthrough.js` (plan, play, film): the machine plans each room visit in the engine and then plays them all as key presses on the real page. README, CLAUDE.md, world.md and the page's note brought up to five acts and 100 wisps; VERSION v0.8.
- fixed: Clawd's light grew with every wisp ever found instead of the ones he carries (radius 26 tiles and 3.5 times as bright at 100). It bleached him and the ground in every room; live on `main` since the rooms were joined, at up to 58 wisps. Only a film of a late game shows it: every check until now started from a fresh save.
- fixed: `walk-search.js` let a fall in one move eat the start of the next (`g.blink` stayed set), so some searched moves weren't what a player's keys would do. The world search with it fixed: 170,368 places, 100 of 100 wisps, no one stuck.
- checked: `playthrough.js play` PASS: 100 wisps, 22 visits, every card, no script or WebGL error.
- also: the wisp chime no longer sticks on its last note after sixteen; the ending has a sound. Neither has been heard by a person.
- found by watching the film and fixed: dark posts standing in the view (the bottom of a front trunk stayed when the rest dissolved; the whole trunk goes now); bright blue slivers at the horizon down in the Hollow (the haze stands in front of it now); sea rocks and the cliff's foot drowned in flat orange or blue mist (`uMist`, thinner where there's a sea); a hole in the bank as he walks in at the cottage door; Clawd lost in the oak's crown and under the springy caps; a hard cut from night to dusk after the ending (a short dark now); the figure in the sky fighting with the sun at dusk (blue hour only); the caves too dark to read once Clawd's light was right again (a cool light from above on whatever he can stand on); Clawd half off the end of the bench (he shuffles in).
- also: `keepUp()` in `page.js`: when frames stay slow, the picture gets a step coarser (down to 55%) instead of the game getting slower, and goes back up when there's room; a screen that is only slow (30 or 50 Hz) keeps its full picture. The play report says when it stepped in. `check-real-page.js keepup` checks all three.
- film: `review/valley/next-stretch.mp4` (1:56, twelve parts of the machine's run, drawn by the page's own renderer; no sound). The map with every room seen: `review/valley/map.jpg`.

## 2026-12-24 — The cottage and garden, from Blender (v0.9)

- asked: the owner saw the Blender picture of the cottage ("Try the cottage") and then said "Bring it in".
- did: `tools/cottage-blender/`: the design as code (Blender 5.2 as a Python package) and `export_game.py`, which makes light shapes from it (63,000 triangles from 29.6 million), drops what the game's camera can never see, and works out shade and lamp light for every point ahead of time. It writes `walk/levels/cottage-model.js` (2 MB, about 1 MB over the wire). `walk/levels/cottage.js` places it and grows the plants, crowns, pond, path, valley and the 100 lights' places round it.
- engine: hooks for a place made by hand (`bare`, `dip`, `house.own`, `lanternAt`, `openEnd`, `ridgeDrop`, `openAt`, `moonAt`, `vistaCam`, `finish`, `moving`; see ENGINE.md), lamp light carried beside the material number, material 18 (glass), petals on the garden's flowers, seas on the moon, a pond that shows sky. The near land, the valley and the far hills are separate chunks, and the far hills are left out of the shadow map.
- lesson: flowers built as thin discs with hairline gaps read as white blobs with black dots from the game's camera. Two or three triangles a petal, darker toward the middle, read as flowers.
- lesson: the exporter's sight test only knows the shut door, so the room's floor had holes once the door swung open. What a moving part can uncover has to be kept by hand.
- checked: the other four rooms are the same as on `main`, triangle for triangle. `check-walk25d.js` all passed for all five acts and the joined world. The recorded playthrough (22 visits, 100 wisps, 8 minutes) gives the same end state to four decimals on both versions. Seen in both hours, in light detail, with 0, 20 and 100 lights, from the bench, at the ending and going in at the door, through the page's own shaders offline.
- cost: at the door 315,000 triangles in view (161,000 before); elsewhere on the walk about as before. The build of the hub takes about half a second longer in Node.
- not checked: the page in a real browser, and its speed on a real graphics card (`check-real-page.js` and `playthrough.js play` need packages that weren't installed here).
