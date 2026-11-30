#!/usr/bin/env bash
# Cask of Amontillado — 2-Lane RAM-Aware Verification Battery (2026-11-24 Playbook Standard)
# Emits monotonic (X/Y) blue lines, upfront red [PRE-NOTE: TIME-INTENSIVE] before Lane 2,
# and invokes midstride gentle.py release logging to $OUT/GENTLE.log.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
VER="$(tr -d '\r\n' < VERSION 2>/dev/null || echo '5.17')"
OUT="${BATTERY_OUT:-$ROOT/_out/battery-v${VER}-$(date +%Y%m%d-%H%M%S)}"
mkdir -p "$OUT"
SUMMARY="$OUT/SUMMARY"
GENTLE_LOG="$OUT/GENTLE.log"
: > "$SUMMARY"
: > "$GENTLE_LOG"

BLUE='\033[1;34m'
RED='\033[1;31m'
RESET='\033[0m'

TOTAL=6
DONE=0
OK=0
NOT=0

record_check() {
  local name="$1" rc="$2" summary="$3"
  DONE=$((DONE + 1))
  if [ "$rc" -eq 0 ]; then OK=$((OK + 1)); else NOT=$((NOT + 1)); fi
  local line="${name} exit=${rc} :: ${summary} (${DONE}/${TOTAL})"
  echo "$line" >> "$SUMMARY"
  printf "${BLUE}%s${RESET}\n" "$line"
}

emit_prenote() {
  local next_step="$1" reason="$2" upcoming="$3"
  local line="[PRE-NOTE: TIME-INTENSIVE] ${next_step} starting next (${reason}) ... (upcoming ${upcoming}/${TOTAL})"
  echo "$line" >> "$SUMMARY"
  printf "${RED}%s${RESET}\n" "$line"
}

# === LANE 1: Light Headless Checks (Parallel Pool) ===
run_lane1_job() {
  local name="$1"; shift
  local log="$OUT/${name}.log"
  "$@" > "$log" 2>&1
  echo $? > "$OUT/${name}.rc"
}

run_lane1_job "js_syntax_check" node -e '
  const fs = require("fs"), { execFileSync } = require("child_process");
  const files = fs.readdirSync("live").filter(f => f.endsWith(".js"));
  for (const f of files) execFileSync(process.execPath, ["--check", "live/" + f]);
  console.log("SYNTAX OK: " + files.length + " live JS modules");
' &
P1=$!

run_lane1_job "check_music_db" python tools/check_music_db.py &
P2=$!

run_lane1_job "cask_kernel_parity" node tools/wasm/test_cask_kernel.mjs &
P3=$!

run_lane1_job "questions_math_audit" node tools/test_questions.mjs &
P4=$!

run_lane1_job "verify_migration_l2_l3" powershell -ExecutionPolicy Bypass -File tools/verify_migration.ps1 -Payload "$ROOT" &
P5=$!

wait "$P1" "$P2" "$P3" "$P4" "$P5"

for name in js_syntax_check check_music_db cask_kernel_parity questions_math_audit verify_migration_l2_l3; do
  rc="$(cat "$OUT/${name}.rc" 2>/dev/null || echo 1)"
  sum="$(tail -n 3 "$OUT/${name}.log" | tr '\r\n' ' ' | sed 's/  */ /g' | cut -c1-120)"
  record_check "$name" "$rc" "$sum"
done

# === MIDSTRIDE EASYBUTTON (pre-Lane 2) ===
python "D:/dps phaser projects/tools/gentle.py" release 2>&1 | tee -a "$GENTLE_LOG"

# === LANE 2: Heavy Headless Chrome CDP Strategy Harness (Serialized max=1) ===
emit_prenote "ui_strategy_harness" "headless Chrome CDP WebGL Phase 1+2 strategy, right-pane command box & clean victory->initials->title regression ~25-45s" 6
node tools/ui_strategy_harness.mjs > "$OUT/ui_strategy_harness.log" 2>&1
rc6=$?
sum6="$(grep 'UI STRATEGY HARNESS:' "$OUT/ui_strategy_harness.log" | tail -n 1 || tail -n 2 "$OUT/ui_strategy_harness.log" | tr '\r\n' ' ')"
record_check "ui_strategy_harness" "$rc6" "${sum6:-done}"

echo "BATTERY DONE ${OK} ok / ${NOT} not" | tee -a "$SUMMARY"
echo "OUT=${OUT}"
[ "$NOT" -eq 0 ]
