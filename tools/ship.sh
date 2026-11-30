#!/usr/bin/env bash
# Cask of Amontillado — Modernized Ship Phase Script (2026-11-24 Playbook Standard)
# Steps (1/6 .. 6/6): preflight -> ogg_check -> zips -> verify_zips -> ubt_receipt -> receipt
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
VER="$(tr -d '\r\n' < VERSION)"
VER_SLUG="${VER//./_}"
OUT="$ROOT/_out/ship-v${VER_SLUG}"
mkdir -p "$OUT"
STATUS="$OUT/SHIP_STATUS.txt"
: > "$STATUS"

BLUE='\033[1;34m'
RED='\033[1;31m'
RESET='\033[0m'

SHIP_TOTAL=6
SHIP_DONE=0

step_done() {
  local name="$1" rc="$2"
  SHIP_DONE=$((SHIP_DONE + 1))
  local ts; ts="$(date +%H:%M:%S)"
  local line="[${ts}] ${name} exit=${rc} (${SHIP_DONE}/${SHIP_TOTAL})"
  echo "$line" >> "$STATUS"
  printf "${BLUE}%s${RESET}\n" "$line"
  if [ "$rc" -ne 0 ]; then
    echo "SHIP FAILED at ${name} (exit=${rc})" | tee -a "$STATUS"
    exit "$rc"
  fi
}

emit_prenote() {
  local next_step="$1" reason="$2" upcoming="$3"
  local line="[PRE-NOTE: TIME-INTENSIVE] ${next_step} starting next (${reason}) ... (upcoming ${upcoming}/${SHIP_TOTAL})"
  echo "$line" >> "$STATUS"
  printf "${RED}%s${RESET}\n" "$line"
}

# 1/6 preflight
python tools/check_music_db.py > "$OUT/preflight.log" 2>&1
step_done "preflight" $?

# 2/6 ogg_check (verify all 52 music masters have non-empty .ogg twins from polyitch -opus)
python -c '
import os, sys
mp3s = [f for f in os.listdir("live/music") if f.lower().endswith(".mp3")]
missing = [f for f in mp3s if not (os.path.isfile("live/music/" + f[:-4] + ".ogg") and os.path.getsize("live/music/" + f[:-4] + ".ogg") > 4096)]
print(f"OGG twins: {len(mp3s)-len(missing)}/{len(mp3s)} present")
if missing:
    print("MISSING OGG:", missing)
    sys.exit(1)
' > "$OUT/ogg_check.log" 2>&1
step_done "ogg_check" $?

# 3/6 zips (time-intensive)
emit_prenote "zips" "packaging compact Vorbis Ogg -itch.zip + _FULL.zip ~30-60s" 3
python tools/package_zips.py ${SHIP_FORCE:+--force} > "$OUT/zips.log" 2>&1
step_done "zips" $?

# 4/6 verify_zips
python -c "
import os, zipfile
for name in ('cask-of-amontillado-v${VER_SLUG}-itch.zip', 'cask-of-amontillado-v${VER_SLUG}_FULL.zip'):
    assert os.path.isfile(name) and os.path.getsize(name) > 1000000, f'missing/small {name}'
    with zipfile.ZipFile(name) as z:
        assert not any(n.endswith('.opus') for n in z.namelist()), f'opus leaked into {name}'
        assert any(n.endswith('.ogg') for n in z.namelist()), f'no ogg in {name}'
    print(f'VERIFIED {name} ({os.path.getsize(name)/1048576:.1f} MB)')
" > "$OUT/verify_zips.log" 2>&1
step_done "verify_zips" $?

# 5/6 ubt_receipt (check L3 DLL newer than newest source)
powershell -ExecutionPolicy Bypass -File tools/verify_migration.ps1 -Payload "$ROOT" > "$OUT/ubt_receipt.log" 2>&1
grep -q "L3 REACHED" "$OUT/ubt_receipt.log"
step_done "ubt_receipt" $?

# 6/6 receipt + courtesy RAM release
cat > "$OUT/SHIP_RECEIPT_v${VER}.txt" <<EOF
game=Cask of Amontillado
version=${VER}
timestamp=$(date -Iseconds)
itch_zip=cask-of-amontillado-v${VER_SLUG}-itch.zip
full_zip=cask-of-amontillado-v${VER_SLUG}_FULL.zip
audio_policy=Vorbis .ogg in itch & FULL zips; .mp3 masters preserved on disk; .opus excluded from zips
ue5_level=L3
EOF
python "D:/dps phaser projects/tools/gentle.py" release >> "$OUT/SHIP_RECEIPT_v${VER}.txt" 2>&1
step_done "receipt" 0

echo "SHIP DONE v${VER} (${SHIP_DONE}/${SHIP_TOTAL})" | tee -a "$STATUS"
