# AGENTS — working on Cask of Amontillado

Read `ROADMAP.md` first (the HANDOFF CARD and Standing Rules), then the relevant playbook in `_playbooks/`.

- **Keep-Forever Rule:** NEVER overwrite or delete prior zips (`cask-of-amontillado-v5_00-itch.zip`, `cask-of-amontillado-v5_00_FULL.zip`, historical `1.99K`/`4.13`/Rosebud zips) or `promo/v5.00/`. Packaging is strictly additive.
- **Version Arithmetic:** Bump `VERSION`, `live/config.js` (`GAME_VERSION`), and `live/index.html` by `0.01 × magnitude` of actual landed systems/fixes; record exact arithmetic in `ROADMAP.md` and `BATCH_NOTE_v<VER>.md`.
- **Single-Source C Kernel + UE5 Parity:** Every export in `tools/wasm/cask_kernel.c` has a JS twin in `live/cask-kernel.js` & `tools/wasm/cask_kernel_ref.mjs` and is copied byte-identically into `ue5/Source/CaskOfAmontillado/Private/cask_kernel.c` and called by `UCaskRaidSubsystem`. Run `tools/verify_migration.ps1` and `tools/ubt_build.ps1` (for L3 DLL receipt) after touching the kernel.
- **Music Discipline:** 100% Douglas P. Stoothoff pure instrumentals only (zero vocals, zero X/Twitter names on glass). Masters remain in `live/music/*.mp3`; compact Vorbis `.ogg` twins (built via `polyitch -opus`) ship in `-itch.zip` and `_FULL.zip`; run `python tools/check_music_db.py` after any music change.
- **Heavy Work & Streaming:** Wrap `tools/battery.sh`, `tools/ship.sh`, `tools/ubt_build.ps1`, `polyitch -opus`, and `tools/record_take.mjs` in `python "D:/dps phaser projects/tools/gentle.py"`; relay EVERY `GENTLE-RELEASE RAM before X GB available -> after Y GB available` line verbatim in chat; stream `(X/Y)` steps piecemeal and emit red `PRIOR-DISPLAY` pre-notes before time-intensive steps.
