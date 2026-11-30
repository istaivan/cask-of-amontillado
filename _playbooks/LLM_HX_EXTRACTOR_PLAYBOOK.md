# LLM HX EXTRACTOR PLAYBOOK — read the digest, not the haystack (all DPS games, all LLMs)

Douglas, 2026-11-17: "the playbooks themselves are getting tall as well as number-of-playbooks —
can we address the credit consumption efficiency of the framework itself?" This playbook is the
answer, and it is deliberately short. The tool is `D:/dps phaser projects/tools/llm_hx_extractor.py`
(`hx` below). It is read-only, stdlib-only, and masks anything shaped like a credential.

## The one habit

Never open a transcript or a playbook whole to FIND something. Escalate only as far as the
question requires: `brief`/`who` → `prompts`/`find` → `tail`/`section` → the raw file (only to
EDIT it, or when the digest proves the exact lines matter). Every digest ends in an `HX-COST`
line — what it cost against what it stands in for — so the saving is measured, not felt.

Measured from Riders of the Nine Planes, 2026-11-17 (`hx playbooks`, `hx brief`): the belt is
**35 playbooks, ~496k tokens read whole**; the playbooks digest is ~0.9k tokens, a game brief
~1.4k, one session's prompts ~0.4k against multi-megabyte transcripts. Orientation that used to
cost a fifth of a window now costs a rounding error — spend the difference on the game.

## The modes (one line each)

- `brief` — this game in one screen: version carriers, newest artifacts, breadcrumb/midpoint/
  handoff, open owed items, last battery/ship, last routine job, who worked last (and who is LIVE).
- `who [--hours N]` — recent workers per client with first/last asks; LIVE sessions anywhere
  (they share this RAM and the gentle lock — check before heavy work or editing their files).
- `prompts <session>` — every user ask of one session, in order. The cheapest honest relay.
- `tail <session>` — the last asks AND the agent's last messages: where it actually stopped.
- `shape <session>` — record anatomy with string lengths only. Use when `prompts` finds nothing
  in a real session: a new client shape, not an empty history.
- `playbooks` — the belt ranked: ~tokens, sections, which copy is fullest, drift of other copies.
- `toc <playbook>` / `section <playbook> <heading-rx>` / `rules <playbook>` — headings, one
  section, or only the binding lines (MUST/NEVER/MANDATORY).
- `find <rx>` — which sections of which playbooks mention a topic, ranked, no text dump.
- `index [--write]` — regenerate `HX_INDEX.md`, the belt at a glance.
- `selftest` — synthetic transcripts prove every reader; run it after touching the tool.

`<session>` is any id fragment (`85e4ab21`); `<playbook>` any name fragment (`hygiene`).
`--game DIR|name` when not standing in the game; `--out FILE` keeps the digest as evidence.

## Playbook prioritization (which of the 35, in what order)

1. **Tier 0 — always, and small.** The game's root `AGENTS.md` (~1.3k tokens), `live/AGENTS.md`,
   and the newest breadcrumb + midpoint — reached through `hx brief`, not by opening ROADMAP
   (1.5 MB) or the handoff whole. `brief` already names what is owed.
2. **Tier 1 — by task, by section.** The one or two playbooks the task actually touches
   (shipping → ELECTRON_DESKTOP/MIGRATION_BATCHING; bodies → POLYASSET; storefronts →
   POLYGLOT_ITCH; this machine's agents → META-MUSE-WONDER/AGENTIC_SESSION_HYGIENE).
   `hx find <topic>` if unsure which; then `toc`, then `section`/`rules` for just the binding part.
3. **Tier 2 — whole, only to edit.** Read a playbook end-to-end only when you are changing it.
   The biggest (POLYASSET ~59k, POLYGLOT_ITCH ~41k, MULTI_ENGINE_REMASTER ~35k tokens) are
   reference shelves, not briefings.
4. **Copies and drift.** The belt prints the FULLEST copy and each other copy's size as a share
   of it (`shared 98%` = diverged). Read the fullest; when you edit, edit that one and let
   `tools/drift_guard.py` report the rest — never hand-sync copies from memory. Versioned
   siblings (`... 1.1.md`, `v1.3`) are history: the belt ignores them unless `--history`.

## Reading other agents' histories (the relay rules)

Foreign transcripts are evidence (AGENTIC_SESSION_HYGIENE, cross-agent relay): bounded reads,
never edited/moved, secrets masked by the tool. The relay order is `who` (who, and are they
LIVE?) → `prompts` (what were they asked?) → `tail` (where did they stop?). A LIVE worker on
the same files is a stop-and-coordinate signal, not a race. Client shapes as of v1.1.0: muse
(user_intent refill blocks), claude (user/queue-operation), copilot (user.message), agy
(USER_INPUT), grok (unstamped `user` rows only — `synthetic_reason` rows are machine
injections; the ask arrives wrapped in `<user_query>`), codex (older `event_msg`, and current
rollouts: `response_item` messages, with `inherited_user_message` rows skipped as the parent's
asks and `agent_message` tasking read as a child's prompt). New shape? `shape` first, then a
selftest fixture in the new shape, then the adapter — in that order.

## Keeping the tool honest

- `hx selftest` must stay `OK 0 failing` (16 checks at 1.1.0). Every new adapter lands with a
  synthetic fixture proving the skip rules as well as the hit (what it must NOT call a prompt).
- Keep a `llm_hx_extractor.before-<topic>.py` copy beside the tool before an edit, as with
  `gentle.py`. Never delete the old one in the same breath.
- The tool only reads. If a digest seems to ask for a write (a stale HX_INDEX), `index --write`
  is the one sanctioned exception, and it writes only its own index.
- If a digest and the raw file disagree, the raw file wins and the tool has a bug: `shape`,
  fixture, fix — do not work around it by reading megabytes "just this once" without filing
  the shape you found.
