#!/bin/bash
# Renders the template example end to end with ESTIMATED timing (no voice call, so no Sarvam credit is ever spent)
# and a contact sheet. Prints SELFTEST PASSED. (setup.sh tests the voices separately.)
set -eu
SKILL="$(cd "$(dirname "$0")/.." && pwd)"; PY="$SKILL/scripts/py"
TMP="$(mktemp -d)"; P="$TMP/selftest"
STICKMAN_SELFTEST=1 bash "$SKILL/scripts/new_video.sh" selftest --dir "$TMP" >/dev/null
cd "$P"
"$PY" "$SKILL/scripts/estimate.py" . | tail -1
node tools/capture.mjs check | tail -1 | grep -q "CHECK OK" || { node tools/capture.mjs check; echo "SELFTEST FAILED (check)"; exit 1; }
node tools/capture.mjs cues >/dev/null
"$PY" tools/mix.py . | tail -1
node tools/capture.mjs sheet review/all.jpg 2 10 >/dev/null
node tools/capture.mjs thumb 4 "TEST" "COVER?" "hook tag" renders/thumbnail.jpg >/dev/null; [ -s renders/thumbnail.jpg ] || { echo "SELFTEST FAILED (thumb)"; exit 1; }
node tools/capture.mjs video renders/clip.mp4 0 6 --draft >/dev/null
echo "contact sheet: $P/review/all.jpg"
echo "clip:          $P/renders/clip.mp4"
echo "SELFTEST PASSED"
