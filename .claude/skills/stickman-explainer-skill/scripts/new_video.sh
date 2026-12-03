#!/bin/bash
# Start a new video from the template (engine + host + kit + example shots), so it renders straight away.
#   bash new_video.sh <short-name> [--dir <parent>]     → ~/stickman-explainer/<short-name>/
set -eu
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
NAME="${1:?usage: new_video.sh <short-name> [--dir <parent>]}"; shift
PARENT="$HOME/stickman-explainer"
while [ $# -gt 0 ]; do case "$1" in --dir) PARENT="${2:?}"; shift 2 ;; *) echo "unknown option $1" >&2; exit 2 ;; esac; done
DST="$PARENT/$NAME"
[ -e "$DST" ] && { echo "$DST already exists: pick another name" >&2; exit 2; }
mkdir -p "$PARENT"; cp -R "$SKILL/template" "$DST"; mkdir -p "$DST/renders" "$DST/review" "$DST/data"
echo "$DST"
echo "Read $SKILL/references/kit.md (+ tamil.md or english.md), then rewrite script.json + src/shots.js: a world designed for the topic, the object, the camera, the host"
