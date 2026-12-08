#!/bin/bash
# Start a new video from the template (engine + host + kit + example shots), so it renders straight away.
#   bash new_video.sh <short-name> [--dir <parent inside the repo>]     → <YT_VIDEOS repo>/projects/<short-name>/
# Every project lives inside the YT_VIDEOS repo (the user's rule). A --dir outside the repo is refused
# (only selftest.sh may use a temp folder, with STICKMAN_SELFTEST=1).
set -eu
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(git -C "$SKILL" rev-parse --show-toplevel 2>/dev/null || (cd "$SKILL/../../.." && pwd))"
NAME="${1:?usage: new_video.sh <short-name> [--dir <parent inside the repo>]}"; shift
PARENT="$REPO/projects"
while [ $# -gt 0 ]; do case "$1" in --dir) PARENT="${2:?}"; shift 2 ;; *) echo "unknown option $1" >&2; exit 2 ;; esac; done
mkdir -p "$PARENT"; PARENT="$(cd "$PARENT" && pwd -P)"; REPO_REAL="$(cd "$REPO" && pwd -P)"
case "$PARENT/" in "$REPO_REAL"/*) ;; *)
  [ "${STICKMAN_SELFTEST:-}" = 1 ] || { echo "Projects must live inside the repo ($REPO_REAL), not $PARENT. Leave out --dir to use $REPO_REAL/projects." >&2; exit 2; } ;; esac
DST="$PARENT/$NAME"
[ -e "$DST" ] && { echo "$DST already exists: pick another name" >&2; exit 2; }
cp -R "$SKILL/template" "$DST"; mkdir -p "$DST/renders" "$DST/review" "$DST/data"
echo "$DST"
echo "Read $SKILL/references/kit.md (+ tamil.md or english.md), then rewrite script.json + src/shots.js: a world designed for the topic, the object, the camera, the host"
