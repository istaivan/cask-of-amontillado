# OpenAI / Codex: adaptive request sizing

2026-09-16 · Douglas's standing workflow request · Glacier Aid Call field note.

Keep the objective ambitious; adjust the size of each reviewed operation to the
observed responsiveness. This is a local recovery strategy, not a documented
OpenAI timeout guarantee or a claim about a particular model's internals.

## Fractionate after a review timeout

- Separate inspection, editing, testing and packaging. Request one bounded
  operation: one file excerpt, one coherent patch, one test or one artifact.
- Name the exact path and effect. Keep output bounded; save detailed diagnostics
  locally and inspect their summary. Append short roadmap checkpoints instead of
  rewriting a large document to add a small note.
- Keep one approval-sensitive operation in flight during recovery. Independent
  reads may return to batching when responsiveness recovers. Heavy builds,
  browsers and ZIP compression remain separate under the host-health rules.
- Read back a timed-out mutation before retrying: completion may be uncertain.
  If the tool explicitly says the process never started, record that fact.
  A returned session ID means a process is running: resume it, never relaunch it.
- Respect the tool's retry limit. An explicit denial requires a materially safer
  approach or the prescribed user escalation. Do not split a prohibited action
  into smaller pieces to achieve the same prohibited outcome.

## Adapt to measured responsiveness

Measure total tool round-trip time and retain the tool's reported execution time
separately. Their difference can include review, queueing and transport overhead;
it cannot identify an OpenAI outage or a bad internet connection by itself.
Compare like operations and note whether time was spent before launch or running.

Suggested starting policy (house heuristics, tune from evidence):

1. After any review timeout, use one small operation per call. Start with a short
   read or syntax check, then a focused test or append-only checkpoint.
2. After three comparable successful calls within roughly 15 seconds or twice
   their recent healthy baseline, increase independent read batch size by one,
   up to four. Keep unrelated mutations and approval boundaries separate.
3. After two calls exceed roughly 30 seconds or three times baseline, halve the
   batch size. A timeout returns immediately to one. Do not grow and shrink on
   every isolated slow response: require the success streak before growing.
4. Treat long compiler/test/download execution as execution, not review latency.
   Poll the existing process. Network errors and a provider's published status
   can supply additional evidence; do not infer their cause from timing alone.
5. If minimal requests also repeatedly time out, stop shrinking and retrying the
   same action. Record the external blockage, continue unaffected authorized work,
   and follow the tool's guidance for user assistance. Do not weaken permissions.

Record mode, a few timings, completed steps and pending checks in the roadmap.
Keep all release gates and requested features. Adapt operation size, not the
definition of done. Reuse proven fixes across logical defect families so later
work benefits from earlier learning; do not invent percentage gains from speed.

## Evidence and boundaries

Glacier Aid Call saw repeated pre-execution review timeouts on tests and a long
roadmap update. Subsequent single reads and a short append succeeded in about
5–7 seconds, with reported shell runtime below 0.3 seconds. That supports trying
smaller operations; it does not prove request size caused every timeout.

[Official OpenAI Auto-review documentation](https://learn.chatgpt.com/docs/sandboxing/auto-review)
explains that review does not expand sandbox permissions and distinguishes
timeouts from explicit denials. This strategy preserves those boundaries.

## Relay to a non-Codex agent (2026-09-17)
When a Codex session ends mid-release, the successor (Claude Code, Grok Build, Freebuff) does not inherit the auto-review pacing above; it inherits the ROADMAP checkpoints and any `_out/finish_*.py`. Keep those current so the relay costs one read, not a transcript. Doctrine: `AGENTIC_SESSION_HYGIENE_PLAYBOOK` §CROSS-AGENT RELAY.



Related extra: · `POLYASSET_PLAYBOOK` (polyasset — extra file formats in the itch HTML zip)

## Field notes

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



<!-- DPS:GEMINI-RELAY:2026-09-27 -->
## Gemini production relay — 2026-09-27

Gemini: read [GEMINI_PLAYBOOK.md](GEMINI_PLAYBOOK.md) before continuing this workflow.
Recover the latest evidenced checkpoint, preserve local additions, and finish a verified increment with an executable handoff.
Discover this host's actual tools and permissions; a chat payload is not a local execution receipt.
Follow this playbook's specific gates and current project instructions; the relay adds no waiver.

- **2026-08-13 — polyasset (extra file formats, still a browser zip).**
  Sibling of polyitch. Niche / retro / house formats (DOI, DOA, TLD, GLD)
  ride inside the Kind=HTML zip with a PNG/WAV twin. Tool:
  `D:\DPS Polyasset UE5 Tool` (`tools\polyasset.ps1`). Doctrine:
  `POLYASSET_PLAYBOOK.md`. Agents: run `suggest` and *ask* before a
  convert. Do not replace the Music System. Installs on D:\toolchains.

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



---

## Harness Check & Ship Phase Chat Display — Streaming (X/Y) Completion Metrics (All LLMs, All DPS Phaser Games)

Standing rule across **all LLMs** (Claude Code, Muse/Wonder, Codex/Astra, Gemini/agy, Argon, Aura, Grok, Copilot) and **all DPS Phaser games** (Riders of the Nine Planes and every current or future title), for both multi-check test batteries and release shipping:

### 1. Harness / Battery Phase — Piecemeal Chat Display with `(X/Y)`
- **Runner format (`tools/battery.sh` or equivalent game harness runner):** Count the total checks upfront into `TOTAL` (`Y`) and increment `DONE` (`X`) as each check finishes. Every completed line appended to `<out-dir>/SUMMARY` and printed to stdout ends with `($DONE/$TOTAL)` — e.g.:
  `v1217_harness exit=0 :: v1217 harness OK 11 (172/212)`
- **Live streaming in chat:** While a battery/harness suite runs asynchronously, read newly completed lines incrementally from `<out-dir>/SUMMARY` at reactive wait checkpoints (never busy-wait, never pipe waiters into `| tail`/`| head`, never fabricate progress). Display completed checks piecemeal in chat with **`(X/Y)` at the end of every line** until the final verdict line (`BATTERY DONE <N> ok / <M> not`).
- **Any failures (`exit!=0` or `<M> not`):** Still display each check with its `(X/Y)` metric, inspect the individual `<out-dir>/<name>.log` before diagnosing, and never claim green until the post-fix rerun reads `0 not`.

### 2. Ship Phase — Parallel `(X/Y)` Progress Display Following Harness Test
- **Runner format (`tools/ship.sh` or equivalent release packager):** Declare `SHIP_TOTAL` (`Y`) and initialize `SHIP_DONE=0` plus a machine-readable status file (`_out/ship-v<U>/SHIP_STATUS.txt`). Each canonical release phase advances `SHIP_DONE` by 1 and appends `[HH:MM:SS] <step> exit=<rc> (X/Y)` via `| tee -a "$STATUS_FILE"` (including `--resume` skipped steps as `(X/Y)`, plus the closing `SHIP DONE ... (Y/Y)` line). For Riders of the Nine Planes (`SHIP_TOTAL=9`):
  1. `preflight` `(1/9)`
  2. `budget` `(2/9)`
  3. `zips` `(3/9)`
  4. `dist` `(4/9)`
  5. `portable` `(5/9)`
  6. `asar` `(6/9)`
  7. `depot` `(7/9)`
  8. `probe` `(8/9)`
  9. `receipt` `(9/9)`
  (Future DPS Phaser games with different step lists set `SHIP_TOTAL` to their exact step count `Y` and follow the same `[HH:MM:SS] <step> exit=<rc> (X/Y)` contract in `_out/ship-v<U>/SHIP_STATUS.txt`.)
- **Live streaming in chat:** While `ship.sh` (preceded by `gentle.py release` with every `GENTLE-RELEASE RAM before X GB available -> after Y GB available` line repeated verbatim in chat) runs asynchronously, read new lines from `SHIP_STATUS.txt` at reactive checkpoints and report each completed step piecemeal in chat ending with `(X/Y)` until `SHIP DONE ... (Y/Y)`.
- **Future games:** Every new DPS Phaser game's `tools/battery.sh` and `tools/ship.sh` (or equivalent harness & release scripts) MUST include both `(X/Y)` status emitters from creation so every LLM reports identical `(X/Y)` piecemeal progress across both testing and shipping.

### 3. Red Pre-Note Procedure for Time-Intensive Steps (PRIOR-DISPLAY Rule — All LLMs, All DPS Phaser Games)
- *"it's not enough that the next line will be red — a MESSAGE PRIOR needs to DISPLAY that the step will be lengthy. The point was to warn the user there is some delay; what good is it if it's red only Afterward?"* (Douglas, 2026-11-15)
- **Runner output (`tools/battery.sh` & `tools/ship.sh`):** Prints normal `(X/Y)` completion lines in **blue** (`\033[1;34m`) on stdout (keeping plain text in `SUMMARY` / `SHIP_STATUS.txt`). Immediately **before** any known time-intensive check (`ladder_harness`, `screens_harness`, `v1209_arcs_harness`, `v1220_harness`, `v1222_harness`, or Lane 2 heavy checks) or ship step (`3/9 zips`, `4/9 dist`, `7/9 depot`, `8/9 probe`) executes, flushes an upfront **red** pre-note (`\033[1;31m[PRE-NOTE: TIME-INTENSIVE] <next_step> starting next (<reason/est>) ... (upcoming X/Y)\033[0m`) to stdout AND appends `[PRE-NOTE: TIME-INTENSIVE] <next_step> starting next (<reason/est>) ... (upcoming X/Y)` to `<out-dir>/SUMMARY` or `_out/ship-v<U>/SHIP_STATUS.txt` right as step `X-1` finishes (`ok`/`not` counters anchor strictly to `' exit=0 ::'` and `' exit=[1-9][0-9]* ::'`).
- **Chat display (All LLMs — PRIOR-DISPLAY Timing Mandatory):** **Never bundle the pre-note with step `X`'s completion afterward.** Whenever step `X-1` completes and the proximal next step `X` is time-intensive (or as soon as `[PRE-NOTE: TIME-INTENSIVE] ... (upcoming X/Y)` appears in `SUMMARY` / `SHIP_STATUS.txt`), the LLM **MUST emit a chat message PRIOR to waiting on step `X`** (e.g., in the same chat turn that reports `(X-1/Y)`, before calling `schedule`/waiting), rendering the warning in **red** (`> [!CAUTION]` red callout box with `🔴 [PRE-NOTE: TIME-INTENSIVE] (upcoming X/Y)`). Only *after* that prior red warning is on screen does the LLM wait for step `X` to finish and later report `(X/Y)` in standard/blue (`> [!NOTE]`) format.

### 4. Proactive Model Quota Failover (Swarm & Long Sessions — All LLMs, All DPS Phaser Games)
- Whenever a `[quota]` low-quota warning fires (e.g. `<= 10%` remaining) or any worker hits `RESOURCE_EXHAUSTED (code 429)`:
  1. Immediately run `swarm{action:"models"}` to inspect `quota_remaining` across available high-capability models (e.g., `gemini-4-argon-high`, `claude-opus-5-5-high`, `gemini-4-hydrogen-xhigh`).
  2. Proactively switch every `waiting` worker AND `coordinator` to the highest-quota peer model via `swarm{action:"model", name:"<member>", model:"<model>"}` (and `swarm{action:"model", model:"<model>"}` for coordinator), then switch remaining `working` members the instant their turn finishes or stops on 429.
  3. **NEVER `kill` and re-`add` a worker on quota exhaustion** — `swarm{action:"model"}` preserves the entire conversation history, read files, and in-flight state at zero replay cost, preventing a multi-agent run or release build from dying mid-flight. Always state in chat which model hit low quota and which model you switched to.

### 5. RAM-Aware Tiered Harness Swarming & Midstride Easybutton (All LLMs, All DPS Phaser Games)
- **Outer `gentle.py` Envelope:** Wrap `tools/battery.sh` in a single outer `gentle.py run --preset test --release` envelope (passing `--share` when `--shard K/M` with `M > 1` is active).
- **Lane 1 (Light Checks — Parallel Pool):** Headless syntax/audit/contract/Zig-parity checks that do not instantiate `new Game` or mutate shared files run in bounded parallel (`1..4` workers sized via `gentle.py headroom --per-gb 1.0 --floor-gb 3 --most 4`), harvesting `.rc` files through a single parent writer so `(X/Y)` in `<out-dir>/SUMMARY` stays strictly monotonic.
- **Midstride Easybutton (`gentle.py release`):** Because `gentle.py`'s background watch only auto-presses `--release` once, `tools/battery.sh` explicitly invokes lock-free `python "D:/dps phaser projects/tools/gentle.py" release` midstride (at `pre-lane2` after draining Lane 1, immediately after `ladder_harness` and `screens_harness`, and every 10 heavy checks when free RAM `< 5.0` GB), logging `GENTLE-*` lines to stdout + `$OUT/GENTLE.log` (never `$OUT/SUMMARY`) and relaying every `GENTLE-RELEASE RAM before X GB available -> after Y GB available` line verbatim in chat.
- **Lane 2 (Heavy Full-`Game` Sims & Shared-Path Writers — Tiptoe Serialized `max=1`):** Full-`Game` simulations (`ladder_harness`, `screens_harness`, etc.) and shared-file writers (`stall_harness.mjs`) run strictly serialized (`max=1`), with `emit_prenote_heavy` firing once at the start of Lane 2 and immediately before genuinely time-intensive checks (`ladder_harness`, `screens_harness`, `v1209_arcs_harness`, `siege_harness`, `v1220_harness`, `v1222_harness`, `v1225_harness`).
