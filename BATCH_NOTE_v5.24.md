# Cask of Amontillado — v5.24 Playtest Polish, Math Consistency & Phase 1 Depth Enrichment (2026-11-24)

**Version arithmetic:** `5.17 + 0.01 × 7 = 5.24` (keep-forever alongside `v5.17` & `v5.00`).

## 1. Phase 2 Right-Pane Tactical Decision & Dialogue Box Restored (`+2`)
- Created dedicated high-contrast **`#phase2-command-box`** docked cleanly to the left of the right sidebar (`right: 312px; top: 20px`), completely clear of `#minimap` and `#music-panel`.
- Restored plain **`[A]`** (alongside **`[B]`** and **`[Shift+A]`**), **`[G]`** Garrison, **`[U]`** Unorthodox, **`[T]`** Tactical Doctrine cycle, **`[R]`** Recall Orbit, **`[W]`** Wine Frenzy, and **`[Shift+P]`** Psionic Wave — BOTH hotkey-driven (`1–9` direct select, `←→`/`↑↓` cycle, `Enter` confirm, `ESC` cancel) AND mouse-clickable!
- Relocated the Phase 2 toast feed to `right: 312px; bottom: 112px` with a dark high-contrast card backdrop (replacing unreadable transparent text over the sidebar) and fixed `GameManager.js` `ESC` listener so pressing `ESC` inside a Phase 2 decision menu NEVER exits the game.

## 2. Clean Planetary Victory → Initials Entry → Title Screen (`+2`)
- **Fixed Endless Corrupt Extra Phase 2 Loop:** `achieveVictory()` / `achieveDefeat()` / `showVictoryScreen()` now set `gameManager.isGameOver = true`, `gameManager.phase1Completed = true`, and `phase2System.isActive = false`, and `GameManager.update()`/`winGame()` strictly guard on `phase1Completed` so Phase 1 rescue can NEVER re-trigger when Phase 2 ends.
- Wired `#phase2-victory` (`Continue [Enter/Space]` or button click) through `proceedAfterVictory()` → **`InitialsEntryScreen`** (`🏆 NEW HIGH SCORE!`) if qualifying → saves score → full `returnToTitle()` 3D/DOM/listener teardown straight back to Title Screen `0` (and fixed `GameManager.js` ESC high-score landing from off-by-one `showScreen(9)` to index `10`, plus `#close-highscores-btn` and `InitialsEntryScreen` replay deduplication).

## 3. Math Question Logical Consistency Overhaul (`+1`)
- Fixed `manhattanOptimalRouteQuestion()` in `live/questions.js` (no longer forces `"Same distance"` when 2 routes tie and a 3rd differs — cleanly offers explicit `"Tie: Routes X & Y (both D)"`, `"All three equal"`, or unique shortest route).
- Fixed `coordinateDifferenceQuestion()` (no unfair ties between equal axes), `taxicabCircleQuestion()` (no duplicate `12` at radius 2), `pathComparisonQuestion()` (randomized strictly distinct shortest route), `manhattanVsEuclideanQuestion()` (guaranteed non-collinear `diff >= 1`, zero negative distractors), `manhattanMultiPointQuestion()` (4 unique positive choices), and clarified `manhattanGridQuestion()` coordinates.
- Added 10,000-trial automated proof `tools/test_questions.mjs` into Lane 1 of `tools/battery.sh`.

## 4. Phase 1 Orphan Recovery & Depth Enrichment (`+2`)
- **Restored Absorbed Psychic Creature Network (`HazardSystem.js`):** Removed the accidental `psychicCreatures.splice(index, 1)` on absorption so absorbed psychic creatures persist, orbit Fortunato, create directional psionic range bulges, and genuinely carry over into Phase 2 as Battle Creatures!
- **Unified HP-Driven Underground Combat (`HazardSystem.js` + `Helper.js`):** Removed the duplicate combat race condition that permanently froze `helper.fighting = true`; helpers now fight using specialty/talent `hp`/`damage`/`defense`, show floating 3D HP bars when fighting/injured, and survive non-lethal rockfalls/floods/gunfire with HP reduction & Shield/Armor protection.
- **Active Specialties, 7 Geological Strata & Interactive Phase 1 Keys:** Wired `[F]`/`[Shift+P]` Psionic Pulse, `[Tab]` Focus Helper, `[R]` Recruit Scan, active Psionic ranged lightning arcs, Engineer rockfall/flood clearing, Digger `+15%` speed, 7 depth strata (`Catacomb Vaults → Fortunato's Oubliette`) with bonus milestones and color bands in `Underground.js`, and rich helper HUD rows (Specialty, Rank, live HP, Buff badges, `⚔️ FIGHTING`).
- Fixed `BuffSystem.js` (`toRomanNumeral`, colored tracers for Orange Wide Shot / Purple Homing Missiles, underground creature targets, `helper.displayName`, `dispose()`), `SurfaceWar.js` (`stats.asked`, `enemy.mesh.position` / `scene.remove(enemy.mesh)`), `Minimap.js` (dynamic tracking of all 6 recruited helpers + zero GPU leak), and `RecruitmentSystem.js` (proper throttling + bulge disposal).

## 5. Verification & Ship Receipts (VERIFIED 2026-11-24)
- **`tools/battery.sh` (`6/6 PASS`, `51.4 s`, `peak_job_gb: 1.12`):**
  - `1/6 js_syntax_check`: `SYNTAX OK: 26 live JS modules`
  - `2/6 check_music_db`: `MUSIC DB OK: 53 slots (52 unique audio files)`
  - `3/6 cask_kernel_parity`: `PARITY OK — 43 lines, C kernel === JS twin (1e-9)`
  - `4/6 questions_math_audit`: `QUESTIONS AUDIT OK: 10000 trials across 10 generators — 0 duplicates, 0 unfair ties, 0 negatives`
  - `5/6 verify_migration_l2_l3`: `Machine-certifiable level: L3 of L4 — L3 REACHED`
  - `6/6 ui_strategy_harness`: **`UI STRATEGY HARNESS: 20/20 PASS`** (`forceDotSpatialSpread=73.3`, `sidebarBottom=574 <= musicTop=626`, `right_pane_command_box_and_plain_A`, `victory_to_initials_to_title_clean (vic=true noLoop=true initials=true title=true)`, `0` runtime errors)
- **`tools/ship.sh` (`SHIP DONE v5.24 (6/6)`, `55.7 s`):**
  - `cask-of-amontillado-v5_24-itch.zip`: **`209.2 MB`** (`199 entries`, `ver=5.24`, `ogg=52 mp3=0 opus=0`)
  - `cask-of-amontillado-v5_24_FULL.zip`: **`210.3 MB`** (`284 entries`, `ver=5.24`, `ogg=52 mp3=0 opus=0`, `ue5_receipt=True ue5_dll=True`)
  - Keep-forever archives untouched: `v5_00` (`166.9 MB` / `167.0 MB`) and `v5_17` (`209.2 MB` / `210.2 MB`).
- **`promo/v5.24/` Playthrough Video & Promo Shots (Take 1, Out-Tickler `#37`):**
  - `16:9` MP4: `CaskOfAmontillado_Gameplay v5.24 - Y8 Itch GameJolt 1280 x 720.mp4` (**`37.69 MB`**, `300.0 s`, `audit=PASS`)
  - `4:3` MP4: `CaskOfAmontillado_Gameplay v5.24 - Y8 960 x 720.mp4` (**`38.21 MB`**, `300.0 s`, `audit=PASS`)
  - Store Art Suite: **`PACK PASS`** (`45 images`, `score=144,069`, `depth=70km`, `helpers=6`, `q=14/15`, `spread=72`, `hud=12/12`, `0` errors)
  - Visually inspected `contact_sheet.jpg` + 7 extracted `1280x720` stills (`01_p1_enriched.png` .. `07_clean_title.png`): confirmed 7 geological strata + enriched Phase 1 HUD, clean right-pane `#phase2-command-box` idle dock & target/garrison dialogues with zero overlap, Marmaduke & Wine Frenzy notifications cleanly left of sidebar, `PLANET LIBERATED!` → `NEW HIGH SCORE! Enter Your Initials [D][P][S]` → clean Title / Command Reference return with zero corrupt Phase 2 replay.
