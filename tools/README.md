# tools/ — migration pipeline (carried in from Archipelago Zero belt)

```
1. env_probe.ps1
2. (author UE payload + deferred feature in the 1.99K live tree)
3. verify_migration.ps1 -Payload <live> -Module CaskOfAmontillado   # must print L2
4. ubt_build.ps1                                                     # AGENTIC L3 — mandatory
5. verify_migration.ps1 again                                        # must print L3
```

See `../BELT_START.md` and `../_playbooks/MIGRATION_BATCHING_PLAYBOOK 1.0.md`.
