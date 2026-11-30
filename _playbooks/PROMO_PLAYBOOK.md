# PROMO PLAYBOOK - Harness-Run Screenshots + Gameplay Video (all DPS games)

Established 2026-11-15 on DPS Voidcut (Epic AI MegaJam) at Douglas P. Stoothoff's
direction. Generic process for every future DPS Phaser / Electron / Unreal game.
Game-specific content (titles, phases, levels) is filled in per game; the capture
doctrine below does not change.

## The rule

Every shipped release gets a promo pack, obtained by **harness-running the actual
shipped build** - never by hand-playing for the camera, never from mockups, editor
viewports, or marketing renders passed off as gameplay.

```text
<game>/promo/v<X.Y>/
  NN_<phase>.png        12+ screenshots (see mandatory assortment)
  gameplay_60s.mp4      required gameplay video (jam duration/resolution per rules)
  gameplay_60s_audio.mp4  same edit with the run's own soundtrack muxed (when used)
  session_raw.mkv       uncut harness session (evidence; kill-safe container)
  phase_marks.json      phase -> seconds offsets the edit was built from
```

**Never delete an old release's promo folder.** New version, new `promo/v<X.Y>/`
beside the old ones, exactly like shipped archives. Retakes get new filenames.

## Mandatory screenshot assortment (12+)

1. **Title hero shot** - the title screen fully assembled/settled (take two: one on
   arrival, one after title animation settles; keep both).
2. **Every splash / explanation page** - story, how-to-play, each tutorial page.
3. **Command reference** - the controls page, held long enough to read (duplicate
   frame is fine; legibility beats novelty).
4. **Launch / first seconds** of real play.
5. **Early, mid, and late progression** - visibly different areas/acts/biomes.
6. **Core verb in action** (combat, building, solving - the thing the game *does*).
7. **A system screen** players actually use (draft/shop/map/inventory/pause/save).
8. **Boss or setpiece.**
9. **Victory / results** - the actual win screen and score entry.
10. Fill to 12+ with the game's best-looking honest moments.

## The video

- Read the *current* jam/store rules for duration and resolution before editing
  (Epic AI MegaJam 2026: 30-60 s at 1920x1080 or higher - do not assume other
  jams match). Aim 1-3 s inside the limit, never on the boundary.
- Structure: title (brief) -> command reference hold -> launch -> core verb ->
  progression beats -> boss/setpiece -> victory. Gameplay in the first 5 seconds
  after the title card; hard cuts on phase boundaries are honest editing.
- Every frame is real gameplay from the harness session. Speed ramps, letterbox
  captions, or music replacement must be disclosed in the pack's receipt.
- Audio: prefer captured game audio. If the capture lane is video-only, muxing the
  exact track the run itself played is acceptable **when disclosed**; never mux
  music the game does not contain.
- Verify with `ffprobe`: codec, width, height, duration, size printed into the
  receipt. A video nobody probed does not exist.

## Harness-running doctrine

1. **Autopilot through real input paths.** The harness drives the same input the
   player uses (turn/thrust/fire functions, DOM events, UE input polling). No
   damage cheats, god mode, or state injection that players cannot reach. A fixed
   seed for reproducibility is staging, not cheating - disclose it.
2. **Flag-gated and inert.** Promo/demo mode activates only behind an explicit
   flag (e.g. `-VoidcutPromo`, `?promo=1`). Normal play must be byte-identical in
   behavior without the flag, and the shipped regression suite must prove the flag
   off-path still passes.
3. **Humanized, Skilled Player Mastery (Quality Floor — 2026-11-22, All DPS Phaser Games).**
   Every playthrough video in `/promo/` of any DPS Phaser game MUST meet or exceed the
   skilled human-grade standard established on *S.H.I.F.T.* v0.75 take 2 (see
   `PLAYTHROUGH_VIDEO_HARNESS_PLAYBOOK.md`):
   - **Full purposeful tour (~5 minutes / 300 s default, `< 50 MB` for Y8/itch/GJ, unless
     a jam strictly caps shorter)** across a **rich variety of scenes** (opening play,
     hubs/menus, sideworks/puzzles, biome gimmicks, multiple bosses, climax, concise deck cards).
   - **ZERO dumb repetitive moves:** explicitly forbid pointless jumping up and down at
     ladders/vines/walls/ledges (`ladderJumps === 0`), brainless hold-right-and-hop loops,
     terrain-warp jitter, or mindless attack spam during boss invulnerability.
   - **Genuine game understanding:** solve ladders cleanly center-rung with proper top-ledge
     dismounts, aim throws/shots with ballistic or lead math, complete puzzles/sideworks
     and real boss vulnerability fights through live input paths.
   - **Mandatory `DRY=1` telemetry gate BEFORE recording** (proving `ladderJumps === 0`,
     zero stuck loops, and verified objective completions) + **save each game's method &
     learnings** in `<game>/promo/PLAYTHROUGH_RECIPE.json` and `PLAYTHROUGH_LEARNINGS.md`.
   - **Reuse existing harnesses & hasten analysis** by reading `ROADMAP.md`, handoffs,
     breadcrumbs, and existing `tools/*` test scripts first.
4. **Full progression to victory.** The autopilot plays opening -> escalation ->
   boss/setpiece -> win screen in one session. If it cannot win reliably, fix the
   autopilot's play (kiting, pickups, retreats), not the game's balance, and never
   fake the victory frame.
5. **Phase log as sync.** The game appends named phases (`title`, `manual`,
   `launch`, `boss1_down`, `victory`, `soundtrack <id>`...) to a plain-text file.
   The external harness watches phases - never fixed sleeps - to trigger
   screenshots and to build the video edit from `phase_marks.json`.
6. **Capture the shipped artifact.** Packaged exe / shipped zip / live build,
   windowed at capture resolution, real RHI/renderer. Editor PIE and null-RHI
   frames are evidence of nothing visual.
7. **Look at every screenshot** with your own eyes (image tool) before claiming
   the pack. File existence, byte sizes, and DOM/log success are not visual proof.
   Retake failures get new filenames; the bad frames stay (never delete).

## Lanes

- **Browser/Phaser:** autopilot behind a query flag driving the game's own input
  handlers; capture via a real (headless OK) browser at fixed viewport; record
  with ffmpeg `gdigrab`/`x11grab` or the browser's capture stream.
- **Electron:** same, against the packaged app window.
- **Unreal:** autopilot in the GameMode behind a command-line flag; external
  PowerShell harness (`tools/promo_harness.ps1` pattern) moves the window to
  0,0 at 1920x1080, records `gdigrab` to `.mkv`, screenshots the client rect on
  phase changes, edits with ffmpeg trim/concat.

## Receipts and (X/Y)

Promo runs are harness work: count TOTAL upfront and stream
`<step> exit=<rc> :: <summary> (X/Y)` like every other battery, red pre-note
before the long capture session, gentle envelope + midstride easy button with
every `GENTLE-RELEASE` line relayed in chat. Finish with a `PROMO_RECEIPT` in the
version folder: build artifact + hash captured, harness command, phase list,
screenshot count, ffprobe output, and every disclosure (seed, edits, audio mux).
