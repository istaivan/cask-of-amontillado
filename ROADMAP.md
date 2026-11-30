# Cask of Amontillado — ROADMAP & HANDOFF CARD

## HANDOFF CARD
- **Game:** Cask of Amontillado (Three.js dual-phase 3D Taxicab Catacomb Rescue + Planetary Conquest RTS; UE 5.8 C++ kernel twin)
- **Current Version:** `v5.24` (bumped from `v5.17`: `5.17 + 0.01 × 7 = 5.24`, 2026-11-24)
- **Live Entry:** `live/index.html` (`VERSION = 5.24`, `live/config.js` `GAME_VERSION = '5.24'`)
- **Audio Catalogue:** **52 unique pure-instrumental Douglas P. Stoothoff tracks (53 slots)** — expanded by **+30 newer aesthetic-matched tracks** (`bgm1-09..22`, `bgm2-13..28`) from `320 for COBY` (incl. `Holding`) & `OST-JAM` (incl. subdirs).
  - `.mp3` masters on disk: `52 files / 397.84 MB` (preserved on disk; never overwritten)
  - Vorbis `.ogg` twins (`polyitch -opus`, shipped in `-itch.zip` & `_FULL.zip`): `52 files / 211.38 MB` (**-46.9% / -186.46 MB saved!**)
  - `.opus` twins (`polyitch -opus`, reserved for future Electron `.exe`): `52 files / 142.26 MB` (excluded from itch/FULL zips)
- **Shared C Kernel:** `tools/wasm/cask_kernel.c` ≡ `ue5/Source/CaskOfAmontillado/Private/cask_kernel.c` (**10 deterministic functions**, byte-identical single source, `1e-9` JS parity in `live/cask-kernel.js`, 10/10 wired into `UCaskRaidSubsystem`)
- **UE5 Migration Level:** L3 (`ue5/Binaries/Win64/UnrealEditor-CaskOfAmontillado.dll` + `ue5/BUILD_RECEIPT_L3.txt` — 10-fn kernel compiled `2026-11-24 12:22:20Z`, `L3 REACHED`)
- **Historical Keep-Forever Artifacts (NEVER overwrite/delete):**
  - `cask-of-amontillado-v5_00-itch.zip`, `cask-of-amontillado-v5_00_FULL.zip`, `promo/v5.00/`
  - `cask-of-amontillado-v5_17-itch.zip`, `cask-of-amontillado-v5_17_FULL.zip`, `promo/v5.17/`
  - `cask-of-amontillado-v5_24-itch.zip`, `cask-of-amontillado-v5_24_FULL.zip`, `promo/v5.24/`, and all 1.xx–4.xx jam zips.

## Standing Rules (2026-11-24 DPS Phaser Games Standard)
1. **Additive Keep-Forever:** Never overwrite or delete prior release zips, EXEs, or `promo/vX.XX/` folders.
2. **Version Bump Arithmetic:** Always bump `VERSION`, `live/config.js`, and `live/index.html` by `+0.01 × magnitude` and log the arithmetic here.
3. **Kernel Parity & Byte-Identity:** Any edit to `tools/wasm/cask_kernel.c` must mirror byte-identically to `ue5/Source/CaskOfAmontillado/Private/cask_kernel.c` and `live/cask-kernel.js`; verify with `node tools/wasm/test_cask_kernel.mjs` and `tools/verify_migration.ps1` + L3 UBT rebuild (`tools/ubt_build.ps1`).
4. **Compact Audio Packaging:** Encode masters via `polyitch -opus`; `tools/package_zips.py` ships Vorbis `.ogg` twins inside `-itch.zip` and `_FULL.zip` while keeping `.mp3` masters on disk and excluding `.opus` from web zips.
5. **Music Integrity:** Pure Douglas P. Stoothoff instrumentals only (zero vocals, zero Tolkien IP, zero X/Twitter names). Verify with `python tools/check_music_db.py`.
6. **Heavy Work Under `gentle.py`:** Run UBT, `tools/battery.sh`, `tools/ship.sh`, `polyitch -opus`, and `tools/record_take.mjs` under `D:\dps phaser projects\tools\gentle.py` (`--release`), relaying every `GENTLE-RELEASE` line verbatim.

## Version & Interaction Log

### v5.24 — 2026-11-24 (`5.17 + 0.01 × 7 = 5.24`)
**Magnitude Breakdown (+7):**
- **+2 Phase 2 Right-Pane Tactical Decision & Dialogue Box Restored (`live/Phase2System.js`, `live/GameManager.js`, `live/index.html`, `live/SplashScreenSystem.js`):** Added dedicated high-contrast `#phase2-command-box` docked left of `#minimap` (`right: 312px; top: 20px`) above `#music-panel`; restored plain `[A]` (plus `[B]`/`[Shift+A]`), `[G]` Garrison, `[U]` Unorthodox, `[T]` Doctrine Cycle, `[R]` Orbital Recall, `[W]` Wine Frenzy, and `[Shift+P]` Psionic Wave with both keyboard (`1–9`/`←→`/`↑↓`/`Enter`/`ESC`) and click controls; moved Phase 2 `#notifications` to readable dark cards at `right: 312px; bottom: 112px`; guarded `GameManager.js` `ESC` so cancelling a Phase 2 decision never exits the game.
- **+2 Clean Planetary Victory → Initials Entry → Title Screen (`live/Phase2System.js`, `live/GameManager.js`, `live/main.js`, `live/InitialsEntryScreen.js`):** Eliminated the corrupt endless extra Phase 2 loop by setting `isGameOver = true`, `phase1Completed = true`, and `isActive = false` on victory/defeat, cancelling `_phase2TransitionTimer` in `dispose()`/`startPhase2()`, and adding strict re-entry guards; wired `#phase2-victory` → `proceedAfterVictory()` → `InitialsEntryScreen` (`🏆 NEW HIGH SCORE!`) → `returnToTitle()` full 3D/DOM/listener teardown; fixed ESC high-score screen off-by-one (`showScreen(9)` → `screens.length - 1`).
- **+1 Taxicab Math Logical Consistency Overhaul (`live/questions.js`, `tools/test_questions.mjs`):** Fixed `manhattanOptimalRouteQuestion()` so 2-way ties with a differing 3rd route never force `"Same distance"` (offers explicit `"Tie: Routes X & Y (both D)"`, `"All three equal"`, or unique shortest); eliminated duplicate/negative/unfair-tie choices across all 10 generators; added 10,000-trial automated proof `tools/test_questions.mjs` to Lane 1 of `tools/battery.sh`.
- **+2 Phase 1 Orphan Recovery & Depth Enrichment (`live/HazardSystem.js`, `live/Helper.js`, `live/BuffSystem.js`, `live/SurfaceWar.js`, `live/Minimap.js`, `live/RecruitmentSystem.js`, `live/Underground.js`, `live/GameManager.js`):** Restored absorbed Psychic Creature Network (removed premature splice so absorbed creatures persist, orbit Fortunato, extend range bulges, and carry into Phase 2); unified HP-driven underground combat (removed duplicate fight-lock race condition, added floating 3D HP bars, non-lethal obstacle/flood/gunfire damage with Shield/Armor mitigation); wired `[F]`/`[Shift+P]` Psionic Pulse, `[Tab]` Focus Helper, `[R]` Recruit Scan, active Psionic ranged lightning, Engineer hazard clearing, Digger `+15%` speed, 7 color-banded Geological Catacomb Strata (`Catacomb Vaults → Fortunato's Oubliette`) with milestones, rich helper HUD rows, and fixed `BuffSystem`/`SurfaceWar`/`Minimap`/`RecruitmentSystem` bugs & GPU leaks.

**Receipts (VERIFIED 2026-11-24):**
- `tools/battery.sh`: **`BATTERY DONE 6 ok / 0 not`** (`51.4 s`, `peak_job_gb: 1.12`) — `js_syntax_check` (26 modules), `check_music_db` (53 slots / 52 files), `cask_kernel_parity` (43 lines, `1e-9`), `questions_math_audit` (`10000 trials across 10 generators — 0 duplicates, 0 unfair ties, 0 negatives`), `verify_migration_l2_l3` (`L3 REACHED`), `ui_strategy_harness` (**20/20 PASS**, `forceDotSpatialSpread=73.3`, `right_pane_command_box_and_plain_A`, `victory_to_initials_to_title_clean (vic=true noLoop=true initials=true title=true)`, `0` runtime errors).
- `tools/ship.sh`: **`SHIP DONE v5.24 (6/6)`** (`55.7 s`) — `cask-of-amontillado-v5_24-itch.zip` (**`209.2 MB`**, `199 entries`, `ogg=52 mp3=0 opus=0`) & `cask-of-amontillado-v5_24_FULL.zip` (**`210.3 MB`**, `284 entries`, `ue5_receipt=True ue5_dll=True`), keep-forever alongside untouched `v5_17` and `v5_00` zips.
- `promo/v5.24/` (Take 1, Out-Tickler `#37` in `PLAYTHROUGH_VIDEO_LEDGER.txt`):
  - 16:9 MP4: `CaskOfAmontillado_Gameplay v5.24 - Y8 Itch GameJolt 1280 x 720.mp4` (**`37.69 MB`**, `300.0 s`, `PASS`)
  - 4:3 MP4: `CaskOfAmontillado_Gameplay v5.24 - Y8 960 x 720.mp4` (**`38.21 MB`**, `300.0 s`, `PASS`)
  - Store Art Suite: **`PACK PASS`** (`45 images`, `score=144,069`, `q=14/15`, `helpers=6`, `spread=72`, `hud=12/12`, `0` errors; visually verified `contact_sheet.jpg` + 7 full-res `1280x720` stills confirming 7 strata, right-pane `#phase2-command-box`, Marmaduke/Wine Frenzy, `PLANET LIBERATED!` → `NEW HIGH SCORE! [D][P][S]` → clean Title return).

### v5.17 — 2026-11-24 (`5.00 + 0.01 × 17 = 5.17`)
**Magnitude Breakdown (+17):**
- **+4 Phase 2 3D Globe Coordinate & Parenting Overhaul:** Fixed lop-sided buzzing-dot collapse (unified radians everywhere in `createForceDot` / `latLonToVector`), parented all surface forces, mechas, tanks, creatures, tactical combat formations, beacons, attack lines, and Marmaduke's 3D dirigible to `this.planet` (`orientOnPlanetSurface()`), and replaced 60-FPS random dot jitter with steady deterministic radial continental perimeters.
- **+4 Phase 2 Strategy Core Repair:** Unified `'fortunato'` ownership across minimap/wine/capture/HUD/victory, added explicit Earth-geography `CONTINENT_ADJACENCY` graph, fixed `showUnorthodoxDeployment()` `< 5K` threshold + `CASK.miscalc_chance`, fixed `10K = 0.1` casualty scaling, fixed `updateGeneralsPanel()` mobile-army crash, restored mouse drag/wheel alongside Arrow/`Q`/`E`, and eliminated `W`/`A`/`ESC` key collisions.
- **+4 Complete Deferrals Implementation (Phase 1 + Phase 2):** Wired 50% Marmaduke Hammerhead Balloon Hoax cutscene + 3D Hindenburg-class Armored Cosmic Dirigible + Blue Corps, Fortunato Smart Positioning AI (`+35%` intercept aura), `[G]` Garrison Manager + asymptotic `CASK.garrison_growth` + 50–80% leaderless defense, Battle Learning rank-up (30%/50%), 60–90% Mecha escape to 150–250 km orbit with 3D retreat trajectory arcs, surface/orbital visual beacons, math-streak `>= 3` auto-offensive, Phase 1 `toRomanNumeral` crash fix, uppercase specialty stat fix, GPU trail leak fix, Rank 8–10 auras, Mk.I–XX Tank visuals, 20-species creature models, and 11-screen splash off-by-one fix.
- **+3 Music Catalogue Expansion (+30 Tracks → 52 Files / 53 Slots) & Compact Ogg/Opus Pipeline:** Added 30 newer pure-instrumental Douglas P. Stoothoff tracks (`bgm1-09..22`, `bgm2-13..28`), upgraded `D:\polyitch` (`v0.1.15`) to support `live/music/`, encoded all 52 masters to compact `.ogg` (`211.38 MB`, -46.9%) & `.opus` (`142.26 MB`), added `.ogg`/`.opus`/`.mp3` smart audio fallback in `MusicManager.js` + `skipToNextTrack()` + `tools/check_music_db.py`.
- **+2 Shared C Kernel (5 → 10 Functions), UE5 L3 Rebuild & 2026-11-24 Modernization:** Promoted 5 Phase 2 strategy formulas into `cask_kernel.c` / `UCaskRaidSubsystem` / `live/cask-kernel.js`, synced 39 playbooks, built 2-lane RAM-aware `tools/battery.sh` + live CDP `tools/ui_strategy_harness.mjs` + `tools/ship.sh`, and re-recorded the 300.0s Playthrough Video + Store Art Suite in `promo/v5.17/`.

**Receipts (VERIFIED 2026-11-24):**
- `polyitch -opus`: **52/52 encoded** (`211.38 MB` Vorbis `.ogg` in zips / `142.26 MB` `.opus` / `397.84 MB` `.mp3` masters on disk; `-186.46 MB` / `-46.9%` saved)
- `UE5 L3 UBT`: **`L3 REACHED`** — `ue5/Binaries/Win64/UnrealEditor-CaskOfAmontillado.dll` (`built 2026-11-24 12:22:20Z`, 10/10 kernel fns in `UCaskRaidSubsystem`, `BUILD_RECEIPT_L3.txt` fresh)
- `tools/battery.sh`: **`BATTERY DONE 5 ok / 0 not`** — `js_syntax_check` (26 modules), `check_music_db` (53 slots / 52 files), `cask_kernel_parity` (43 lines, `1e-9`), `verify_migration_l2_l3` (`L3 REACHED`), `ui_strategy_harness` (**17/17 PASS**, `forceDotSpatialSpread=70.9`, `sidebarBottom=574 <= musicTop=626`, `0` runtime errors)
- `tools/ship.sh`: **`SHIP DONE v5.17 (6/6)`** — `cask-of-amontillado-v5_17-itch.zip` (**`209.2 MB`**, `199 entries`, `ogg=52 mp3=0 opus=0`) & `cask-of-amontillado-v5_17_FULL.zip` (**`210.2 MB`**, `283 entries`, `ue5_receipt=True ue5_dll=True`), keep-forever alongside untouched `v5_00` zips (`166.9 MB` / `167.0 MB`)
- `promo/v5.17/` (Take 2, Out-Tickler `#36` in `PLAYTHROUGH_VIDEO_LEDGER.txt`):
  - 16:9 MP4: `CaskOfAmontillado_Gameplay v5.17 take 2 - Y8 Itch GameJolt 1280 x 720.mp4` (**`38.80 MB`**, `300.0s`, `PASS`)
  - 4:3 MP4: `CaskOfAmontillado_Gameplay v5.17 take 2 - Y8 960 x 720.mp4` (**`39.02 MB`**, `300.0s`, `PASS`)
  - Store Art Suite: **`PACK PASS`** (45 refreshed store-art images + visually verified `contact_sheet.jpg` & 5 full-res Phase 2 stills: zero buzzing-dot collapse, zero yellow spikes, non-clipped General Staff sidebar, Marmaduke 3D Dirigible + Blue Corps + Wine Frenzy wave + 7/7 PLANET LIBERATED, `score=256,896`, `hud=12/12`, `0` errors)

### v5.00 — 2026-07-22 (Keep-Forever Archive)
- Unified dual-path modernization from `1.99K` / `4.13`, landed `[R]` Recall Generals from Orbit, 5-fn C kernel + UE 5.8 L3 DLL receipt, `cask-of-amontillado-v5_00-itch.zip` & `_FULL.zip`, and `promo/v5.00/` (2026-11-23).
