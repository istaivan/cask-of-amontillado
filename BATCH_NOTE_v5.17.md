# Cask of Amontillado — v5.17 Release & Modernization Pass (2026-11-24)

**Version arithmetic:** `5.00 + 0.01 × 17 = 5.17` (keep-forever alongside `v5.00`).

## 1. Phase 2 3D Planetary Conquest — Complete Systems Overhaul
- **Fixed Lop-Sided Buzzing Globe Bug:** Unified radian coordinates across `createForceDot()`, `latLonToVector()`, `sphericalToCartesian()`, and `orientOnPlanetSurface()`. Re-parented all surface armies, mechas, tanks, creatures, `TacticalCombatSystem` RPS formations, attack lines, beacons, effects, HQ markers, and Marmaduke's dirigible onto `this.planet` so every entity rotates cleanly with the globe. Replaced 60-FPS random dot jitter with steady deterministic radial perimeters around all 7 continents.
- **Unified Ownership & Strategy Mechanics:** Standardized `'fortunato'` ownership across minimap, wine production, capture/loss, HUD progress, soldier dynamics, and victory. Added explicit Earth-geography `CONTINENT_ADJACENCY` graph (every continent has 2–4 real neighbors), fixed `showUnorthodoxDeployment()` so fortified continents fight tactical battles (`< 5K` auto-capture only + `CASK.miscalc_chance`), fixed `10K = 0.1` casualty scaling, fixed `updateGeneralsPanel()` mobile-army null crash, restored mouse drag/wheel zoom alongside Arrow/`Q`/`E`, and resolved `W`/`A`/`ESC` key conflicts.
- **All Deferred Features Wired:**
  - **50% Marmaduke Hammerhead Event:** Balloon Hoax cutscene modal, 3D Hindenburg-class Armored Cosmic Dirigible orbiting the globe, cobalt (`0x3399ff`) Blue Corps ground faction, and `CASK.marmaduke_effectiveness` combat modifiers.
  - **Fortunato Smart Positioning AI:** Clusters with the densest friendly force and intercepts close-call (`0.65..1.35`) continental battles with a `+35%` aura.
  - **`[G]` Garrison Manager:** Assign/release generals defending held continents, asymptotic local population growth (`CASK.garrison_growth`), and 50–80% leaderless defense effectiveness.
  - **Battle Learning, Orbital Escape & Visual Beacons:** 30% win / 50% loss rank-up (up to Rank 10 Ravenskald), 60–90% mecha escape to 150–250 km orbit with 3D retreat trajectory arcs, `[R]` kernel-cost orbital recall, surface/orbital visual beacons, and math-streak `>= 3` auto-offensives.

## 2. Phase 1 Catacomb Rescue & Splash Fixes
- Fixed live `SurfaceWar.js` crash (`toRoman` → `toRomanNumeral`), eliminated leaked `rAF`/`setInterval` loops via `dispose()`, added Mk.I–XX Tank/Terminator scaling & plasma visual tiers.
- Fixed `Helper.js` / `RecruitmentSystem.js` lowercase specialty stat bug (`String(type).toUpperCase()`), eliminated per-frame `CylinderGeometry` GPU trail leak, added Rank 8–10 golden/prismatic auras.
- Added distinct 3D silhouettes across all 20 creature archetypes in `HazardSystem.js` + floating 3D HP bars + danger rings.
- Fixed `SplashScreenSystem.js` 11-screen off-by-one (`commands` screen at index 1, High Scores at index 10 aligned with `[H]`).
- Removed 4 dead external `rosebud_staticfiles` CDN tags, added `BROWSER-KEYS` guard, exposed `window.__CASK_STATE`, and fixed Phase 1→2 modal/panel teardown.

## 3. Music Catalogue (+30 Newer Instrumentals → 52 Tracks / 53 Slots) & Compact Ogg/Opus
- Added 30 aesthetic-matched pure-instrumental Douglas P. Stoothoff tracks from `320 for COBY` (`Holding` subdirs) and `OST-JAM` (subdirs): `bgm1-09..22` (14 Phase 1) and `bgm2-13..28` (16 Phase 2).
- Fixed streaming links on `bgm2-09` & `bgm2-12`, added `skipToNextTrack()` + `.ogg`/`.opus`/`.mp3` smart audio loader in `live/MusicManager.js`, verified via `tools/check_music_db.py` (`53 slots / 52 unique files`).
- Upgraded `D:\polyitch` (`v0.1.15`, `opusbed.rs`) to scan `live/music/` and ran `polyitch -opus`:
  - `.mp3` masters on disk: **52 files / 397.84 MB**
  - Vorbis `.ogg` twins (shipped in `-itch.zip` & `_FULL.zip`): **52 files / 211.38 MB** (**-186.46 MB / -46.9%**)
  - `.opus` twins (Electron `.exe` ready, excluded from web zips): **52 files / 142.26 MB** (**-64.2%**)

## 4. Shared C Kernel (10 Functions) & UE 5.8 L3 Payload
- Expanded `cask_kernel.c` (5 → 10 deterministic functions: added `cask_garrison_growth`, `cask_position_bonus`, `cask_rps_multiplier`, `cask_miscalc_chance`, `cask_marmaduke_effectiveness`), byte-identical in `tools/wasm/` and `ue5/Source/CaskOfAmontillado/Private/`, mirrored in `live/cask-kernel.js` (`43 lines, 1e-9 parity`), and 10/10 exposed in `UCaskRaidSubsystem`.

## 5. Verification, Ship & Promo Suite (2026-11-24 Standard — ALL PASS)
- Synced 39 playbooks into `_playbooks/`, added `AGENTS.md`, `ROADMAP.md`, 2-lane RAM-aware `tools/battery.sh`, `tools/ui_strategy_harness.mjs`, `tools/ship.sh`, and compact-Ogg `tools/package_zips.py`.
- **UE 5.8 L3 UBT Rebuild:** `ue5/Binaries/Win64/UnrealEditor-CaskOfAmontillado.dll` (`built 2026-11-24 12:22:20Z`, `10/10` kernel functions linked, `BUILD_RECEIPT_L3.txt` certified **`L3 REACHED`**).
- **2-Lane Verification Battery (`tools/battery.sh`):** **`BATTERY DONE 5 ok / 0 not`** (`UI STRATEGY HARNESS: 17/17 PASS`, `forceDotSpatialSpread=70.9`, `sidebarBottom=574 <= musicTop=626`, `0` runtime errors).
- **Ship Phase (`tools/ship.sh`, `SHIP DONE v5.17 (6/6)`):**
  - `cask-of-amontillado-v5_17-itch.zip`: **`209.2 MB`** (`199 entries | ver=5.17 | ogg=52 mp3=0 opus=0 | backslash=0`)
  - `cask-of-amontillado-v5_17_FULL.zip`: **`210.2 MB`** (`283 entries | ver=5.17 | ogg=52 mp3=0 opus=0 | ue5_receipt=True ue5_dll=True`)
  - Keep-forever `v5.00` archives untouched (`166.9 MB` / `167.0 MB`, `2026-07-22`).
- **5-Minute Playthrough Video & Store Art Suite (`promo/v5.17/`, Out-Tickler `#36`):**
  - 16:9: `CaskOfAmontillado_Gameplay v5.17 take 2 - Y8 Itch GameJolt 1280 x 720.mp4` (**`38.80 MB`**, `300.0s`, `PASS`)
  - 4:3: `CaskOfAmontillado_Gameplay v5.17 take 2 - Y8 960 x 720.mp4` (**`39.02 MB`**, `300.0s`, `PASS`)
  - Store Art Suite: **`PACK PASS`** (refreshed 45-image Catty suite from Take 2).
  - Visual Inspection (**PASS**): Verified `contact_sheet.jpg` and 5 full-res Phase 2 stills (`WP06`–`WP10`) confirming zero buzzing-dot clump (`spread=74`), zero yellow nation-border spikes, non-clipped General Staff sidebar above `#music-panel`, live `[G]` Garrison, 50% Marmaduke 3D Cosmic Dirigible + Blue Corps, crimson Wine Frenzy sphere wave, 7/7 `PLANET LIBERATED!` victory (`score=256,896`), and 12/12 readable bottom music HUD showcasing the new 2026 instrumentals.
