# Cask of Amontillado — v5.00 migration pass (2026-07-22)

Batching-belt pass #3 (after Pac Wyrm III, Archipelago Zero).  
Prior high watermarks **1.99K** (keyboard jam fork) / **4.13** (phase-1 line) → **v5.00**
(unified dual-path modernization + deferred interaction ≈ + foundation).

## Working tree
`live/` copied from `Cask Of Amontillado 1.99K 1115am 2-8 final small fixes/`.

## Deferred feature landed — Recall Generals from Orbit (**R**)
From `DEFERRED_FEATURES_LOG.md` HIGH #3:

- **R** recalls the highest-altitude orbital general first.
- Wine cost kernel-sourced: `max(5, 5 + floor(altitude/25))` via `window.CASK` / `cask_kernel.c`.
- Lands on nearest Fortunato-controlled continent; mecha gets a 12s hot-repair pulse
  then slower surface repair (`cask_mecha_repair_rate` = 4 HP/s).
- B / U when only orbital generals remain: tip to press **R**.
- Defeat-to-orbit toast mentions **R to recall**.

## Also landed — talent `displayName`
- Generals always carry `displayName` (`Alpha-I (Emerson)` style).
- Selection menus, garrison/assign/orbit toasts, mecha/tank units use `displayName`.
- Phase-1 helper HUD already used it; rescue log uses it too.

## UE 5.8 payload
- `ue5/CaskOfAmontillado.uproject` · module `CaskOfAmontillado`
- `cask_kernel.c` single-source (tools/wasm ≡ UE Private)
- `UCaskRaidSubsystem` Blueprint wrappers — 5/5 kernel fns called
- `tools\ubt_build.ps1` → **L3** `UnrealEditor-CaskOfAmontillado.dll` + `BUILD_RECEIPT_L3.txt`

## Version
- `GAME_VERSION = '5.00'` in `live/config.js`, title screen, document title.

## Ship
- `cask-of-amontillado-v5_00-itch.zip` — lean web from `live/`
- `cask-of-amontillado-v5_00_FULL.zip` — live + tools + ue5 + receipt
