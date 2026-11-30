#!/usr/bin/env python3
"""Audit Cask of Amontillado's 52-track Douglas P. Stoothoff pure-instrumental MusicManager.js."""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE = os.path.join(ROOT, "live")
MM = os.path.join(LIVE, "MusicManager.js")

with open(MM, "r", encoding="utf-8") as f:
    src = f.read()

# Extract track entries
blocks = re.findall(r"\{\s*name:\s*['\"](.+?)['\"],\s*file:\s*['\"](.+?)['\"],[\s\S]*?urls:\s*\{([\s\S]*?)\}\s*\}", src)
if len(blocks) < 50:
    print(f"FAIL: expected >= 50 tracks in MusicManager.js, found {len(blocks)}")
    sys.exit(1)

errors = []
url_counts = {"spotify": 0, "soundcloud": 0, "tidal": 0, "amazon": 0, "apple": 0}
unique_files = set()

for idx, (name, relfile, urls_raw) in enumerate(blocks, 1):
    ap = os.path.join(LIVE, relfile)
    ogg = os.path.splitext(ap)[0] + ".ogg"
    if not (os.path.isfile(ap) and os.path.getsize(ap) > 10000) and not (os.path.isfile(ogg) and os.path.getsize(ogg) > 10000):
        errors.append(f"[{idx}] missing audio file: {relfile}")
    unique_files.add(relfile)

    for svc in url_counts:
        m = re.search(rf"{svc}:\s*['\"]([^'\"]*)['\"]", urls_raw)
        if m and m.group(1).strip():
            u = m.group(1).strip()
            url_counts[svc] += 1
            if svc == "spotify" and "/album/" in u:
                errors.append(f"[{idx}] {name}: spotify uses /album/ instead of /track/: {u}")
            if not u.startswith("http://") and not u.startswith("https://"):
                errors.append(f"[{idx}] {name}: bad {svc} URL: {u}")

# Verify skipToNextTrack exists (called by Phase2System.js)
if "skipToNextTrack()" not in src:
    errors.append("MusicManager missing skipToNextTrack() method")
if "window.MUSIC_DATABASE" not in src:
    errors.append("MusicManager does not expose window.MUSIC_DATABASE")

if errors:
    for e in errors:
        print("FAIL:", e)
    sys.exit(1)

print(
    f"MUSIC DB OK: {len(blocks)} slots ({len(unique_files)} unique audio files) | "
    + " ".join(f"{k}={v}/{len(blocks)}" for k, v in url_counts.items())
)
