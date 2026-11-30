# Cask of Amontillado — belt start (2026-07-22)

## Source of truth
**Highest complete jam build:**  
`Cask Of Amontillado 1.99K 1115am 2-8 final small fixes/`  
(zip: `Cask Of Amontillado 1.99K 1115am 2-8 final small fixes.zip`)

Also present: 4.13 phase-1 escalation tree (pre-keyboard-fork line). Prefer **1.99K**.

`export-metadata.json` is stale (still says 2.50 Rosebud) — do not trust it for version.

## Version stamp plan
- Prior high watermark: **1.99K** (keyboard jam fork) / parallel **4.13** (mouse/phase1 line).
- Belt pass will stamp a unified **`GAME_VERSION`** (proposed **2.10** or **5.00** depending on whether we treat K-fork as 1.xx or continue 4.xx — **decide at Rung 6**: recommendation **5.00** as post-jam dual-path modernization so both lines are subsumed).

## Status — **DONE v5.00 L3** (2026-07-22)
- `_playbooks/` + `tools/` (incl. agentic `ubt_build.ps1`)
- `live/` from 1.99K; `GAME_VERSION=5.00` on title
- Deferred: **R** recall orbit + `displayName` fix
- UE: `cask_kernel` + `UCaskRaidSubsystem` → **L3** UBT receipt
- Zips: `cask-of-amontillado-v5_00-itch.zip` · `cask-of-amontillado-v5_00_FULL.zip`
- See `BATCH_NOTE_v5.00.md`

## Deferred (one full interaction candidates)
From `DEFERRED_FEATURES_LOG.md` / `COMPLETE_TODO_SUMMARY.md`:

| Priority | Feature | Fit for one interaction |
|----------|---------|-------------------------|
| HIGH | Marmaduke Hammerhead Event (50% provinces) | Too large for one belt interaction |
| HIGH | Fortunato smart positioning (stay with green glob) | Good, medium |
| HIGH | **Recall Generals from Orbit (R)** | **Best first land** — clear verb, small |
| CRIT | Talent rank display `displayName` | Bugfix, land with recall |
| CRIT | B-key army assignment at Phase 2 start | Bugfix |

**Belt deferred pick (default):** Recall Generals from Orbit (R) + wire wine/time cost + land at nearest friendly continent.

## Next rungs
1. Rung 1: `tools\env_probe.ps1` (already green on this machine from AZ pass)
2. Rung 2–3: audit 1.99K listeners/globals; modernize only if primitive (this game is **rich**, not primitive — skip heavy art uplift)
3. Rung 4: land Recall Generals (R)
4. Rung 5: kernel promote combat/wine numbers → UE payload → `verify_migration` L2 → **`ubt_build.ps1` L3**
5. Rung 6–8: version stamp, dual zips, ledger

## Working root
Use the 1.99K folder as live tree, or promote to `Cask of Amontillado/live/` before editing.
