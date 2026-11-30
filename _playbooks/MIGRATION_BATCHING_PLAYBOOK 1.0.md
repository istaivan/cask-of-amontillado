# Migration Batching Playbook — Marching a Directory of Jams into UE5

**Sneaky legacy for future you, volume four.**
Volumes one–three teach how to modernize ONE web jam (dual path, kernel,
exporter, the Phaser bounce, the many-engine grafts). This volume is the
**conveyor belt**: how to walk an entire folder of old DPS games and take each
one from "primitive itch build" to "modernized, dual-pathed, UE5-migrated,
versioned, shipped" — then hand the baton to Grok Build and keep going.

© 2026 Douglas P. Stoothoff · **Philosophy: additive by default; every game
leaves the belt strictly better and still playable; nothing is left half-migrated.**

Runs on top of, and never replaces:
- `WEB_TO_UE5_MODERNIZATION_PLAYBOOK` — the dual path.
- `REMASTERING_PLAYBOOK` — kernel, exporter, the reality ladder (L0–L4).
- `MULTI_ENGINE_REMASTER_PLAYBOOK` — grafts to other engines.
- Tools: `env_probe.ps1`, `verify_migration.ps1`, `uht_lint.py`,
  `new_ue_project.py`, `glsl_lint.py`, `tools/wasm/*` (kernel + parity).

---

Related extra: · `POLYASSET_PLAYBOOK` (polyasset — extra file formats in the itch HTML zip)

Related extra: · `POLYGLOT_ITCH_PLAYBOOK` (polyitch — extra languages in the itch HTML zip)

## The one sentence

> **For each game in the directory, in order: carry the playbooks and tools in,
> probe the machine, recover or write its roadmap, modernize it into 2026 if it
> was primitive, robustly land one full interaction of its deferred features,
> perform the real UE5 migration to at least L2 (kernel wired + parity), bump the
> version by 0.01 × the magnitude of change and show it on the title screen even
> if that mechanism never existed, ship both paths with the gates green, ledger
> it — then the next game; when the directory runs out, write the Grok Build
> handoff and pass the belt.**

---

## The per-game loop (do these rungs in order; each leaves the game shippable)

### Rung 0 — Adopt (carry the kit in)
The first thing every directory that lacks it receives:
- Copy the four playbooks (the three volumes + this one) into the game's folder
  (or a shared `_playbooks/` at the directory root, referenced by each game).
- Copy the `tools/` kit (`env_probe.ps1`, `verify_migration.ps1`, `uht_lint.py`,
  `new_ue_project.py`, `glsl_lint.py`, `tools/wasm/` kernel+parity scaffold).
- Requirement (a): **the playbooks travel WITH the belt** — a directory that
  didn't have them gets them before any work starts, so the next runner (you in
  autumn, or Grok) opens the folder already equipped.

### Rung 1 — Probe (never balk)
Run `env_probe.ps1`. Know what compiles on THIS machine (VS/MSVC, GCC, .NET,
node, python) before ever saying "can't." A Windows box with Visual Studio can
run UnrealBuildTool — that is a local build, not a blocker.

### Rung 2 — Inventory + Roadmap (requirement b, part 1)
- Read the shipped build the way vol. 2's Rung 0 audit says: grep the real
  listeners, registries, globals — not the design docs.
- **Find the roadmap.** Look for `ROADMAP.md`, TODO comments, `README`, design
  jpgs, dead flags, and **latent contracts** (reads of things nothing writes —
  the game's own confession of what it wanted).
- **If there is no roadmap, CREATE `ROADMAP.md`** by best-guessing intent from
  the code + assets + the jam's theme: what it is, its core loop, what it clearly
  wanted to become, and a ranked list of **deferred features** (the ones the jam
  clock ate).

### Rung 3 — Judge primitiveness, then modernize (requirement b, part 2)
Date-stamp the game (git/mtime/version). **March 2025 onward = assume early and
primitive** unless the code says otherwise. If primitive:
- **Best-guess 2026 uplift, additive and pleasant** — never a rewrite:
  - **Assets:** replace or regenerate flat/placeholder art with something with
    depth (procedural texture, palette discipline, simple lighting, particle
    accents). Keep provenance in an Asset Origin note.
  - **Level layouts:** if super-primitive (one screen, no variety), widen and
    vary — more rooms/waves/biomes, a difficulty curve, a reason to continue.
  - **Feel:** delta-scaled motion, a little juice (screen-shake, hit-stop,
    audio layering), a splash + title if missing.
- Modernization is bounded by taste and time; leave the soul intact.

### Rung 4 — One full interaction of deferred features (requirement d)
Pick the highest-value cluster from the roadmap's deferred list and **land it
robustly — one full interaction's worth**, done properly (tested, wired, not a
stub), before moving on. Not exhaustive; one solid, shippable increment per game.
This is what keeps the belt honest: every game gains something real, not just a
version bump.

### Rung 5 — The real UE5 migration (to L2, then **agentic L3**)
Follow vols. 1–2: kernel promotion for any shared numbers, DataTable exports,
the merge-shaped C++ payload obeying the stands-alone rule, `uht_lint` clean,
native kernel compile + parity battery green. Then:
- **`verify_migration.ps1 -Payload <extracted> -Module <Name>` MUST print L2**
  (kernel single-source + the UE `.cpp` actually calls it + parity @1e-9) before
  the word "migrated" is used. Authored ≠ migrated.
- **Agentic UBT is mandatory on every migration, on the real machine.** Do not
  stop at L2 and leave "UBT unrun" as the default. Immediately after L2 is green:
  1. `powershell -ExecutionPolicy Bypass -File tools\ubt_build.ps1`
     (auto-finds `ue5\*.uproject`, UE_5.x via Epic launcher, MSVC via vswhere;
     runs `-projectfiles` then `Build.bat <Module>Editor Win64 Development`).
  2. Confirm **L3 receipt**: `ue5\Binaries\Win64\UnrealEditor-<Module>.dll`
     newer than source, **and** `ue5\BUILD_RECEIPT_L3.txt` written by the script.
  3. Re-run `verify_migration.ps1` — it must now report **L3**.
- L4 (press Play in the editor) remains human. Predict the first-compile residue;
  don't apologise for it — but **do** run UBT. "I can't compile" is only legal
  after `env_probe.ps1` shows no MSVC **and** no engine.

### Rung 6 — Version + title stamp (requirement c)
- **Bump = 0.01 × magnitude of change, ABOVE the highest existing zip version.**
  Read the highest `<Game>_vX.YY*.zip` in the folder; a modernization pass +
  deferred-feature interaction + UE5 payload is cross-cutting-to-foundational,
  so typically **+0.05 … +0.20** over that number.
- **Show it on the title screen.** If the game never had a version display,
  **inject the mechanism**: the smallest possible title-corner text bound to a
  single `VERSION` constant (mirror it in `export-metadata.json`). A game that
  can't show its own version can't be batched cleanly — give it the ability.

### Rung 7 — Ship both paths, gates green
Dual path forever: the itch/GameJolt web build stays the guaranteed playable;
the UE5 payload ships beside it. Two zips (lean itch: `index.html` at root,
forward slashes, under itch's ~1000-file limit; full dev: everything). Run every
gate the game has green before ship (parity / glsl_lint / any test harness /
uht_lint).

### Rung 8 — Ledger + next
One session-log entry (vol.-2 template) and one breadcrumb line. Then the next
game in the directory.

### Rung 9 — Directory exhausted → Grok Build handoff
When the folder runs out, write `GROK_BUILD_HANDOFF.md`: which games are done and
to what level (L0–L4), which remain, where each roadmap lives, and the exact
`env_probe → …roadmap… → verify_migration(L2) → version → ship` loop so Grok
picks up cold and keeps marching.

---

## Batch order & bookkeeping

Keep a `BATCH_LEDGER.md` at the directory root: one row per game — name, highest
prior version, new version, migration level reached (L0–L4), the one deferred
interaction landed, date. It is the belt's dashboard and the Grok handoff's spine.

| Game | Prior ver | New ver | Level | Deferred landed | Date |
|------|-----------|---------|-------|-----------------|------|
| _(filled as the belt moves)_ | | | | | |

**Order:** alphabetical within the directory unless a game is obviously the
cheapest graft (validates the belt) or the user names one. Do the cheapest /
most-primitive first to prove the loop, then the richer ones.

---

## Standing rules (inherited, restated for the belt)

1. **One game fully leaves the belt before the next starts.** No half-migrations
   accumulating; Rung 5 must print L2 or the delivery says "authored, not migrated."
2. **Additive only.** Modernization and deferred features add; subtraction is
   Douglas's call.
3. **Probe before you balk** (Rung 1). The limitation is almost never the toolchain.
4. **The web build never stops being playable.** UE5 is the album edition beside it.
5. **Every numeric truth has one home** (the kernel) the moment two builds share it.
6. **UBT always runs agentically on the real machine** (`tools\ubt_build.ps1`) after
   L2. L3 receipt or the ledger says L2, never "L3 assumed." Chat-only runners
   that cannot invoke local UBT must hand off with an explicit "L3 pending —
   run `ubt_build.ps1`" line; agentic runners on this box have no such excuse.
7. **Mine the highest post-jam zip** when the workspace lags it (e.g. Archipelago
   Zero: live tree was behind `v2_08-itch_post-jam…` — restore that base, then
   layer the UE kernel). Never "modernize" by discarding untested post-jam work.

---

## Field notes

- **2026-07-22 (v1.0, forged after Pac Wyrm III v7.90):** Pac Wyrm III proved the
  full per-game loop end to end — modernized arcade silhouette across every
  renderer (deferred visual the jam never finished), biome-warden colour, a
  step-stair generation fix, fruit-icon de-matte, versioned to 7.90 on the title
  screen, both zips shipped with four gates green, UE 5.8 payload at L2. The belt
  is the generalization: do that, once per game, down the directory, then Grok.
- **2026-07-22 (v1.0 + agentic UBT, Archipelago Zero v2.18):** Claude hit spend
  limit after shipping AZ L2 zips without mining the full **v2.08 post-jam** zip
  and without UBT. Grok resumed: restored 2.04–2.08 innovations into 2.18, kept
  `az_kernel` dual-path, authored `tools\ubt_build.ps1`, and made **agentic UBT
  a standing Rung-5 requirement** so the next game never stops at "pretty C++."

- **2026-08-12 — polyitch (extra languages, still a browser zip).**
  UE5 does not export HTML5. To impress jam runners with Rust / Zig / Go /
  AssemblyScript / Python / clang kernels *without* replacing the JS client,
  use `D:\DPS Polyglot UE5 Tool\polyitch` (`tools\polyitch.ps1`). Doctrine
  and graft rules: `POLYGLOT_ITCH_PLAYBOOK.md` on both landing pads.

- **2026-08-12 — go-polyglot standing rules (Rider of the Nine Planes).**
  Douglas: every "go polyglot" / "fully showcase the languages" ask is
  additive. Each language does a real job (not a decorative add). JS twin
  for every export. Do not break an existing kernel ABI. If polyitch
  breaks the page, fix the tool. HOW THIS WAS MADE (last in the deck) may
  name languages by job; title/story stay in-fiction. Full doctrine:
  `POLYGLOT_ITCH_PLAYBOOK.md` §Standing rules.

- **2026-08-12 — itch HTML zip just works (every go-polyglot).**
  Douglas: after a polyglot graft the usual itch HTML zip must still
  Play in a browser. Glue fetches Wasm via `import.meta.url` (page-
  relative `pkg-clang/…` 404s on itch). Version = `0.01 × magnitude`,
  same title-screen spot as before the graft. Ship itch **and** FULL,
  keep-forever. Doctrine: `POLYGLOT_ITCH_PLAYBOOK` §Itch HTML zip just works.

- **2026-08-12 — playbook and tool grow together (every polyitch stumble).**
  Douglas: each time polyitch hits a problem, fix the *tool* and append
  a dated field note to `POLYGLOT_ITCH_PLAYBOOK` in the same sitting.
  Sync landing pads. Do not leave a game-only workaround. Doctrine:
  `POLYGLOT_ITCH_PLAYBOOK` §The playbook and the tool grow together.

- **2026-08-12 — installs stay on D: (C: was reclaimed).**
  Douglas: C: space was restored on purpose. When tweaking polyitch *or
  any other needed tool*, new compilers / workloads / SDKs unpack under
  `D:\toolchains`. Probe `TOOLCHAIN_REGISTRY.md` first. Do not spend
  reclaimed C: on a default winget / emsdk / VS install.

- **2026-08-12 — obviously no brand-new ~50 GB on C:.**
  Douglas: C: was reclaimed on purpose. Do not install a new UE / emsdk /
  VS / wasm-tools / any ~50 GB tree onto C:. That upsets the balance we
  just achieved and it upsets the user. Large = `D:\toolchains` or ask.

- **2026-08-12 — line-count block, every DPS game.**
  Douglas: the per-language table + grand total at the top of the main
  MD (`ROADMAP.md`) is house convention, not one title. Same markers,
  same spot. A go-polyglot adds a row for every extra language.
  `tools/linecount.py` owns the block. Doctrine:
  `POLYGLOT_ITCH_PLAYBOOK` §Line count.

- **2026-08-12 — first go-polyglot version jump is large.**
  Douglas: still `0.01 × magnitude`, but a first polyglot is
  +0.08–0.15 (cross-cutting / foundational), not a UE5-only or
  one-language +0.01. Modestly impressive. Later polyglot polish
  can be small. Doctrine: `POLYGLOT_ITCH_PLAYBOOK` §Versioning a go-polyglot.

- **2026-08-12 — first go-polyglot jump: do it and say so.**
  Douglas: first polyglot is +0.08–0.15, modestly impressive. Also
  *write* the arithmetic in the ROADMAP log and name the increment.
  A silent VERSION change is not a ship. Doctrine:
  `POLYGLOT_ITCH_PLAYBOOK` §Versioning a go-polyglot.

- **2026-08-12 — FULL zip is not the itch HTML upload.**
  Douglas: itch HTML playables choke past ~1000 files. After a
  go-polyglot the FULL zip often exceeds that. Upload only `-itch.zip`
  as Kind=HTML. FULL is the archive. Doctrine:
  `POLYGLOT_ITCH_PLAYBOOK` §Itch HTML zip just works.

- **2026-08-12 — peristaltic loop (JS front-foot, then a sweep).**
  Douglas: after a game is polyglot, new features still land in JS first
  — casual chat, agent writing in tandem. Then a fresh sweep looks for
  targets of opportunity; those distillates go in the flashy languages
  on the new version. JS twins stay. Doctrine:
  `POLYGLOT_ITCH_PLAYBOOK` §The peristaltic loop.

- **2026-08-12 — we talk in JS because the frame is a web game.**
  Douglas: JS is the chat / front-foot language *because* the shipping
  frame is a browser zip. Exception: the jam says no web game, it has
  to be an EXE — then the front-foot is the native trunk. Do not invent
  a JS client to keep the loop. Doctrine:
  `POLYGLOT_ITCH_PLAYBOOK` §The peristaltic loop.

- **2026-08-13 — polyasset (extra file formats, still a browser zip).**
  Sibling of polyitch. Niche / retro / house formats (DOI, DOA, TLD, GLD)
  ride inside the Kind=HTML zip with a PNG/WAV twin. Tool:
  `D:\DPS Polyasset UE5 Tool` (`tools\polyasset.ps1`). Doctrine:
  `POLYASSET_PLAYBOOK.md`. Agents: run `suggest` and *ask* before a
  convert. Do not replace the Music System. Installs on D:\toolchains.

- **2026-08-13 — every game is a recursion; console over GUI.** Two
  standing rules Douglas states for **both** house tools (`polyitch`,
  `polyasset`):
  **(1)** They are **agentically, recursively improved on every game they
  are used with** — the first time and all subsequent times, not only
  when something breaks. A real game finds what a fixture cannot. Expect
  a tool change per go-polyglot / go-polyasset; a sitting that shipped a
  game and left the tool folder untouched is the suspicious one.
  **(2) Console over GUI, always.** "Do not open Mixcraft / Photoshop /
  Unity / the UE editor" generalises: if a job has a command-line
  version, run that. Heavy desktop UIs eat RAM, are slow to drive, and
  push pixels instead of information. The CLI is sleek, quiet,
  low-bandwidth, and it leaves a log. Host-health rule — see this
  playbook's own RAM guidance.
  Full text: `POLYASSET_PLAYBOOK` / `POLYGLOT_ITCH_PLAYBOOK`
  §The playbook and the tool grow together · §Console over GUI.

- **2026-08-13 — two tools, one file budget.** polyitch and polyasset
  graft into the **same** runnable itch build, which has two hard-ish
  ceilings: **~1000 files** (warn at 800) and **500 MB** (warn at 400).
  polyasset is the expensive one — a naive convert writes four files per
  still, so a 200-still game is +800 files by itself. Both tools now keep
  a shared, additive ledger at `.polybudget.json` beside `index.html` and
  report the **combined** headroom, nagging early on either ceiling.
  Room is bought with `polyasset convert --pack` (all house files ride
  inside one `bundle.pax`, read back via the browser's native
  `DecompressionStream` — N files become 1), `--best` (only the format
  that wins), `--why better`, and automatic twin reuse. The PNG/WAV twin
  is never packed away or skipped. **`_ARCHIVE_FULL.zip` is not
  Kind=HTML and may blossom — it cannot hurt the `-itch.zip` or the
  `_FULL.zip`, because it is built from a different file set** — but say
  that only after verifying the overflow really sits outside the web
  root; both tools check before offering the reassurance.
  Full doctrine: `POLYASSET_PLAYBOOK` / `POLYGLOT_ITCH_PLAYBOOK`
  §Two tools, one file budget.

- **2026-08-13 — prior versions of the tools, and dating one.** The
  counterweight to "improve the tool on every game": both `polyitch` and
  `polyasset` now keep `prior versions\` exactly the way the games do
  (`tools\snapshot.py` in each). Snapshot **after** the tests pass —
  the shelf holds verified-good states — never overwrite, never delete
  one to tidy up. Without this, enough eager self-improvement in a row
  gives you *"these tools used to work great, now there's a runaway
  worsening"* with nothing to diff against.
  **Paleontology:** `POLYASSET_PLAYBOOK` `ROADMAP.md` §1 and
  `polyitch/CHANGELOG.md` are stratigraphic columns, newest layer on top.
  Every entry must say what changed **and what was wrong before it** —
  that second half is the fossil that lets a future agent *date* a tool
  it did not build, from the behaviour it observes, and pick the right
  snapshot. A layer that says only "added X" has no fossils in it. The
  same habit is worth keeping in a game's ROADMAP.
  See §Prior versions (and how to date a tool you find) in both
  playbooks.

- **2026-08-13 — the polyasset brag-board, under the line count.** House
  convention for **every** DPS game, current and upcoming. If a game has
  had a go-polyasset, its **main `ROADMAP.md`** carries a second generated
  block **directly beneath the line-count totals** — right after
  `<!-- LINECOUNT:END -->`, between `<!-- POLYASSET:START -->` and
  `<!-- POLYASSET:END -->`. It lists the **unusual formats** actually in
  the zip, one row per extension with a leading dot (`.doa`, `.tld`,
  `.ndc`, `.dxf`, `.mdl`, …), file counts, bytes, and a sentence on **why
  each was worth making**; then what polyasset **derived rather than
  converted** (ornaments with the track and notes they quote, accents with
  coverage, 9-patches with the shrink factor), each with its honest ratio;
  then **what was dropped as brag**. Keep that last part — a board that
  only lists wins is an advertisement, one that shows what was thrown away
  is a record.
  Generated by `polyasset inventory --path <game> --write`, regenerated
  every version, **never hand-edited and never moved**, exactly like the
  line-count block above it. **Code first, then the formats** — that
  ordering is deliberate. A game that never ran polyasset gets no block at
  all rather than an empty one.
  Full doctrine: `POLYASSET_PLAYBOOK` §The brag-board ·
  `POLYGLOT_ITCH_PLAYBOOK` §Line count (every DPS game).

- **2026-08-13 — the compression menu, and making the advice outlive the
  chat.** When a build nears itch's ~1000-file / 500 MB Kind=HTML ceilings,
  room is bought **in this order**: `convert --pack` (every house file inside
  **one** `bundle.pax`, read back with the browser's native
  `DecompressionStream` — **N files become 1**, by far the biggest saving) ·
  `convert --best` (only the format that wins, ~3→1) · `--why better` (drop
  pure brag) · twin reuse (an already-shipping `.png` IS the twin — free) ·
  `--nineslice` (a UI frame at ~1% of its size) · `cycle` / `--mood`
  (animation with no new frames; a new creature from a remap) ·
  `polyasset_archive\` (outside the web root, ships in the uncapped
  `_ARCHIVE_FULL.zip`).
  **And the advice gets written down, not said.** A recommendation that lives
  only in a chat log is already lost, so `polyasset budget --path <game>
  --write` splices the ceilings and that menu into the game's **main
  `ROADMAP.md`**, between `<!-- POLYBUDGET:START/END -->`, directly under the
  brag-board — regenerated, never hand-edited. **Standing rule: any pass that
  pushes a game past 800 files or 400 MB ends with `budget --write`**, so the
  next person to open the ROADMAP gets the reminder whether or not anyone
  remembered to give it.
  Full doctrine: `POLYASSET_PLAYBOOK` §Buying room (the compression menu).

- **2026-08-15 — need vs brag.** A need run is not a brag run. Brag
  picks costumes off the shelf. Need may **invent** a file format —
  tokenization or another compression trick — drawn from stale or
  current internet (a data-scientist post or preprint examining
  something just found) or from a rare niche advantage of a strange
  existing format. Need is the sitting; better is the file verdict
  after. `--why need` is the next tool sitting (v1.16); until it
  ships, the agent researches by hand, writes spec + Python + JS +
  twin, and names the motive. Do not invent a format to have invented
  one. Full doctrine: `POLYASSET_PLAYBOOK` §Need vs brag.

## Budget-aware shipping: ship before the meter runs out (every DPS game, every agent) — 2026-09-26

**Why this exists.** On 2026-09-26 Codex/Astra (GPT-6 Astra) spent its whole
5-hour window in **34 minutes** on FOTF (00:46 → 01:20 UTC, about 3%/min and
accelerating: imagegen, probes and a UBT build are all expensive). It began the
ship at 81% used, and was cut off inside `npm run dist:ship`. The build ran in
the agent's own exec session and died with it. Codex's auto-approval reviewer
also spends usage, so it then refused the next command. Opus has not shown this
pattern. Published reports agree:
[openai/codex #43201](https://github.com/openai/codex/issues/43201) (a full window gone in 20 minutes),
[#42987](https://github.com/openai/codex/issues/42987) (100% in two short turns),
[#42007](https://github.com/openai/codex/issues/42007) (0 → 100% of 5h in 23 minutes while the weekly moved 1pp).
OpenAI's help article says usage scales with task scope, input/output length,
reasoning level, tool activity and Fast mode.

**The meter is already on disk.** Every Codex `token_count` event in
`~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl` carries
`rate_limits.primary.used_percent` (the rolling 5-hour window, `window_minutes: 300`)
and `rate_limits.secondary.used_percent` (weekly, 10080), each with `resets_at`.
Inside Codex, `/status` shows the same numbers. An agent that reads it can
tell when it is about to be caught.

**MUST (Codex / Astra, and any agent with a readable meter)**
1. **Run the gate** between work items and before any expensive step (imagegen,
   a build, a long probe): `python tools/budget_gate.py`. The reference copy
   is in FOTF `tools/budget_gate.py`; copy it into the game. Exit code: 0 GREEN,
   1 AMBER, 2 SHIP NOW.
   - GREEN: < 45% of 5h and < 80% of the week.
   - AMBER: 45–60% of 5h, or under 30 minutes of runway at the current burn.
     Finish the item in hand, verify it, and start nothing new.
   - SHIP NOW: ≥ 60% of 5h, ≥ 85% of the week, or under 15 minutes of runway.
     Start the detached ship (below) *immediately*, then stop spending.
   **The burn-rate projection matters more than the percentage.** Replayed on
   Astra's real log, the gate would have gone AMBER at 00:55 (22% used, but 29
   minutes of runway) and SHIP NOW at 01:03 (51%, 14 minutes). That is 17 minutes
   before the cutoff, and a full FOTF ship needs 8–10.
2. **Ship detached.** Never run the ship inside the agent's own session near the
   limit. `powershell -ExecutionPolicy Bypass -File tools\ship_detached.ps1`
   starts `tools\ship_all.ps1` as its own Windows process. It runs the ES-module
   check, muted smoke, UBT + itch/FULL/ARCHIVE_FULL, `dist:ship`, and the EXE
   probe, and it finishes even if the agent is cut off. Progress, and a final
   `SHIPPED <five artifacts with sizes>` or `FAILED: <step>`, go to
   `tools\_perf\SHIP_STATUS.txt`.
3. **Keep the tree shippable between items.** Version bump, notes and a green
   smoke happen as each item lands, not all at the end. Then a SHIP NOW is only
   a detached launch, not an hour of catch-up.
4. **Order work cheap-to-expensive near the end.** When AMBER, no imagegen, no
   new graft, and no exploratory browsing. Write roadmap rows for what did not
   fit (the user's standing rule: nothing dies to orphaning).
5. **Say the number.** When the user asks "how much is left", read the meter
   (`budget_gate.py --json`) rather than estimating.

**NEVER**
- Start `dist:ship`/`ship_fotf.ps1` in-session when the gate says AMBER or worse.
- Treat "the user said N% left" as early warning. By then it is late. The meter
  already knew.
- Spend the last 15% on a feature. It goes to the ship.

Claude sessions do not write a readable meter. Claude follows rules 2–4 anyway,
because the detached ship is cheaper and safer for everyone.

## Boot labels, the dump, and failing fast (every DPS web game) — 2026-09-26

**Why this exists.** Twice in one FOTF sitting (v26.47, v26.49) a single
bad token in one ES module (an unescaped quote; a doubled `else`) stopped
the whole module graph loading. The page sat on the static title art, the music
HUD read "no track", and the probe harness waited forever for a game object
that would never exist. **`node --check` passed both files.** Without
`"type": "module"` it does not reliably parse these files as modules. The
user spotted the symptom before the agent did, both times.

**MUST**
1. **A classic (non-module) trace script loads first** (FOTF `live/fotf-trace.js`,
   referenced right after `<meta charset>` in `index.html`). It still runs when
   every module fails. It defines a tiny line language for the console, one
   greppable label per line:
   `§TAG key=value key="value with spaces" …`
   - `§BOOT stage=trace-ready|dom-ready|game-object|NO-GAME-OBJECT`
   - `§ERR file=… line=… col=… msg="…"` (every uncaught error, module parse errors included)
   - `§REJECT msg="…"` (unhandled promise rejections)
   - `§FRAMEERR n=… msg="…" at="…"` (per-frame exceptions in the game loop)
   - `§MARK what=…` (any system's own breadcrumb: `window.__fotfTrace('MARK', {...})`)

   The last 400 lines are kept in `window.__fotfTraceLog`, for probes and for a
   player's bug report. Add your own labels freely for tricky subsystems. The
   format is the contract, not the tag list.
2. **The harness fails fast and dumps.** `tools/eval_probe.cjs` gives up after
   45 s with no game object: `EVAL-BOOTFAIL [...]`, exit 4, printing the `§ERR`
   lines with file and line. Every run writes `tools/_perf/boot_dump.txt`
   (console errors with source file:line, then the § lines). A hung probe is
   never "still running"; it is a finding.
3. **Syntax-gate as the browser does.** `node --experimental-vm-modules tools/esm_check.mjs live`
   parses every `live/*.js` as an ES module and prints `ESM-FAIL file message`
   or `ESM-CHECK OK`. Run it after every edit batch and before every ship.
   `tools/ship_all.ps1` runs it as step 1. Proven on the real bug: `node --check`
   exited 0 on a doubled `else`; `esm_check` failed it with the message.
4. **Never pipe probe output through `grep -v "at "`** or any filter that can eat
   the `EVAL` line. Grep *for* `EVAL|EVAL-|PAGE-ERRORS` instead.

**How to apply to a new game.** Copy `fotf-trace.js`, `esm_check.mjs` and the
fail-fast block of `eval_probe.cjs`. Rename the game global it waits for
(`window.__fotfGame`) to yours. Keep the § format so every DPS game's
dumps read the same.

## Closer to real (pointer) — 2026-09-26
See POLYASSET_PLAYBOOK §Closer to real: stills AND sounds (polyasset v1.24): `photo`/`record` for license-clean real photographs and recordings with provenance, `pbr` maps, a path-traced bake + `finish`, `master`/`radio`, `ir`/`raytrace` impulse responses (ray-traced through your own geometry), and `calls` for real animal-call voices. Offer them unprompted when the triggers there fit.

## Itch tree-shaking before media trimming (pointer) — 2026-09-26
When an itch zip nears its ceiling, run `polyasset shake` first (POLYASSET_PLAYBOOK §Asset tree-shaking): it ships only the assets the game's code can load, sets the rest aside for FULL, ARCHIVE_FULL and the EXE (nothing is deleted; the itch zip carries `itch-shake.json`), and is proven by booting the extracted itch build. FOTF v26.51: 489.8 MB to 398.6 MB with every music track kept. Never drop music unasked.

## Hull livery and running lights: every ship, station and platform (any DPS space game) — 2026-09-26

**The rule, in one line.** A running light sits ON the body, never in space.
All hull lettering (the formal name, the prefix, the registry) is laid ON the
hull surface and conforms to it, never as a flat card floating beside it.
This applies to every model of every faction, including models not yet written.

**Why this exists.** On FOTF (v26.51) an exhaustive audit of **793 capital
types** found hundreds of lights and plates adrift. Lights had been placed at
bounding-box corners or fixed coordinates, and registry plates as cards on
the box faces plus an outward offset. On any hull that is not a box, both
float.

**Livery styles (take the SPIRIT of classic starship livery; never copy a
franchise's marks).** A fleet paints its names in more than one way, and
the style is part of each class's character:
- **flat:** straight lettering pressed onto the hull. It still reads as a
  straight line across a curved saucer. Examples: a name across the saucer
  top near the bridge, or a registry across a flank.
- **arc:** lettering that follows a circle, each letter turning with the
  curve, laid onto a saucer's dome. Example: a registry or name curving
  around the rim.
- **band:** lettering wrapped around a cylinder's circumference, on hubs,
  drums and engineering hulls.
- **Mix them by class.** FOTF's Humans: most classes carry the registry flat
  forward of the bridge and the name arcing along the aft rim, while the
  "refit" classes arc the registry around the forward rim with the name flat
  aft. Cruisers also carry the registry on each outboard nacelle flank.
- **Orientation:** lettering reads correctly bow-up from above. On forward
  arcs the letter tops point to the rim; on aft arcs, to the centre.

**How to build it (FOTF reference: `live/hull-conform.js`)**
1. **Conform by snapping.** A lettering strip is a fine grid in the style's
   shape. Every vertex is dropped onto the hull along the surface normal
   (raycast), so the letters follow the dome, flank or drum exactly.
2. **Never bridge.** Draw only quads whose four corners landed on hull at
   continuous depths. Where a strip would cross a gap between hull parts,
   search nearby placements and smaller sizes for a continuous patch. If none
   exists, **omit that plate: no lettering beats floating lettering.** Thin
   rails and gappy trusses get no lettering; put the name on a solid drum
   instead.
3. **Seat every light.** Raycast toward the model's centre, then from outside
   along the dominant axis. If both miss (a light on the axis of a split
   hull), use the nearest hull vertex, offset along its surface normal.
4. **Cache** snapped layouts per model + placement, so each ship's own name
   is only a new texture (no raycasting per spawn).
5. **Mark them:** `userData.runLight` (meshes) or `userData.__runLights`
   (Points); `userData.hullText` for lettering. Builders call the shared
   utility on finish, and never hand-place a light or a plate at coordinates.
6. **Prototypes: conform synchronously, before cloning.** If a model is built once and cloned per ship, deferred work lands on the prototype after the clones were copied, and every clone keeps the old floating positions (FOTF v26.51: 14 capital types failed this way). Seat a prototype's lights before it is cloned (cheap, once per type); defer only per-instance work (a ship's own name and registry), 4 ms per frame, with lights hidden until seated. FOTF cold capital build: 3.5 ms median, 13 ms worst.

**The gate (new models conform automatically, or the ship fails)**
- `hullAudit(root)` measures every light and every drawn lettering vertex's
  distance to the hull, as a fraction of model size. The limit is 1%.
- **Smoke:** a per-faction sample of capitals and stations, on every ship.
- **Exhaustive probe** (FOTF `tools/probe_hull_conform.js`): every capital type
  of every faction, built, named, registered and dressed exactly as the game
  does. Run it whenever model builders change. FOTF: 793 types, about 5 minutes.

## No stalls: every wait ends, every long job shows a pulse (every DPS game, every agent) — 2026-09-26
Origin: a FOTF waiter looped 11 h on a dead job, and another reported success on `EVAL-FATAL`.

1. Wait only with `python tools/await_marker.py LOG "^MARKER" --deadline N [--proc "<cmdline regex>"]`. It always ends: MATCH 0 · FAIL 3 · DEADLINE 4 · ERROR 5 · OWNER-GONE 6.
2. It checks failures before success and ignores case. Anchor the marker, and take it from the job's source (ship_all: `SHIPPED `).
3. Never pipe a waiter or a long job (`| tail`, `| head`, anything): it hides exit codes and progress. Redirect to a file.
4. Quiet is not stalled. Measure with `tools/stall_check.ps1 -Match <cmdline> -Dir <out>` (WORKING / IDLE / GONE).
5. Long steps (over ~2 min) write a heartbeat file every ~15 s (`SWEEP_STATUS.txt`, `SHIP_STATUS.txt`).
6. On Windows, never test liveness with `os.kill(pid, 0)`: it terminates the process.
7. At each checkpoint, list your background jobs and what each waits on. Stop any whose job is done. Never edit what a running job reads.

## Smoke and probe learnings: capture, then condense (standing practice, every DPS game, every agent) — 2026-09-26

**Capture.** Whenever a smoke test or probe teaches you something (a false pass or fail, a hang, a wrong launcher, a
check that proved nothing), add one line to the Inbox below in the same session, before you ship.

**Condense.** The Rules are the product. The Inbox is only a staging area. At every ship:
- Fold each Inbox line into a Rule: sharpen an existing Rule, or add one. Then delete the Inbox line.
- A Rule is one imperative sentence plus at most one clause of evidence. No stories.
- Keep **12 Rules at most**. When a new Rule would make 13, merge two, or drop the one a tool now enforces.
- Never write the same lesson in two sections. Point to the other section instead (§No stalls owns waiting).
- The Inbox stays under 5 lines. If it is longer, condense before you add anything new.

**Rules**
1. Every new system ships a `selfCheck()` and a smoke `checks` key in the same version. An empty array passes.
2. Check every polyglot graft byte for byte against its JS twin inside `selfCheck()` (FOTF: Go history, D heraldry).
3. Probe the effect, not the existence. Drive the real path, measure the change, use small fakes, and swap globals in `try/finally`.
4. Judge a step by what it printed, not how long it took (the v26.52 EXE probe: 1 s, and genuine).
5. Launch as the product runs: `npx electron tools/eval_probe.cjs … --mute-audio`, never `node`.
6. In Git Bash, `$!` is not a Windows pid (npx re-execs too). Identify a job by its command line (§No stalls rule 1).
7. Parse the `EVAL {json}` line with a regex, save any image field under `tools/_perf/`, and look at it when the feature is visual.
8. Scale every distance a probe or system relies on from the world's own size (`_galaxyRadius`). A fixed 400k reach never found worlds 0.4-3.5M apart.
9. Waiting: see §No stalls (`await_marker.py`, failures first, deadlines, no pipes).
10. The eval harness keeps no storage between runs, and a cached read-back can hide a failed write. Hand state between multi-boot probe phases through the driver (`window.__seed`), and read the raw store.

**Inbox** (date · game · symptom → cause; empty after each condense)


<!-- DPS:GEMINI-RELAY:2026-09-27 -->
## Gemini production relay — 2026-09-27

Gemini: read [GEMINI_PLAYBOOK.md](GEMINI_PLAYBOOK.md) before continuing this workflow.
Recover the latest evidenced checkpoint, preserve local additions, and finish a verified increment with an executable handoff.
Discover this host's actual tools and permissions; a chat payload is not a local execution receipt.
Follow this playbook's specific gates and current project instructions; the relay adds no waiver.

- **2026-11-07 — vork is on D: (headless 3D/VFX, called through polyasset).** The official, unmodified
  vork renderer (Nullframe, Inc.; source-available, free during its research preview, commercial use and
  agents allowed) lives at `D:\toolchains\vork` (on PATH; retired versions in
  `D:\toolchains\vork-prior`). Call it **through polyasset**, never bare:
  `polyasset vork render | turntable | scenes | guard | status`. Every call checks GitHub for a newer vork
  and upgrades it cleanly (hash-checked, licence-gated, smoke-tested, the old tree kept), and the learnings
  from that install come back into polyasset and the playbooks. Every render is **forecast first** (time
  and RAM; a slow or "ambitiously slow even for vork" job stops for `--go`, which only the user gives) and
  runs under **gentle with the easy button** (every before -> after RAM line is repeated in chat). Use it
  for our own stills, pre-rendered sprite turntables and clips: previs, look, then final. Never ship vork
  inside a game, never run it as a render service; what we render is ours, assets keep their own terms.
  Full doctrine: `POLYASSET_PLAYBOOK` §vork · `TOOLCHAIN_REGISTRY` (vork row).

