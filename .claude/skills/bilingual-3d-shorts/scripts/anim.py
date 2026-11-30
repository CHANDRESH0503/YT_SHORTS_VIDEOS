#!/usr/bin/env python3
"""Code-animation shots (source: "anim") - layered Canvas illustration drawn by Claude, rendered in headless Chrome, $0.

  python3 anim.py <slug>            # set up projects/<slug>/anim/ (the Canvas engine) + list the shot slots
  python3 anim.py <slug> --check    # boot the engine headless and report errors (capture.mjs check)
  python3 anim.py <slug> --export   # render every anim shot -> clips/Sxx.mp4 (5 s) + keyframes/Sxx.png
  python3 anim.py <slug> --export --only S04,S07
  python3 anim.py <slug> --export --mb 4         # final quality: real motion blur (4 sub-frames per frame, ~4x slower)

The engine lives in ../code-animation-direction/engine/ (read that skill's SKILL.md and production guide first). It is copied
once into projects/<slug>/anim/; the project's own art kit (src/art.js) and shot list (src/shots.js) are written by Claude.
Voice, captions, music, the end card and both languages stay in this pipeline (Remotion), so the anim sub-project has no
voice and no captions: each anim shot gets a fixed 5 s slot (line k of data/lines.json) and src/shots.js draws it at
shot-local time. Needs Node 22+ and a Chrome (installed Chrome, $CHROME, or Remotion's Chrome for Testing).
Run long exports under `caffeinate -dims`, and never use canvas ctx.filter (it deadlocks the export).
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from common import ANIM_ENGINE, die, find_chrome, iter_shots, load_beats, project_dir, run

SLOT = 5.0   # seconds per shot (same as code3d clips; timeline trims to the shot length)
LEAD = 0.5   # the engine fades in over 0.25 s at t=0 and out over 0.35 s at the end: keep slots clear of both
FPS = "30"   # the pipeline's fps (config.video.fps)


def anim_shots(beats: dict) -> list[tuple[dict, dict]]:
    return [(b, s) for b, s in iter_shots(beats) if s.get("source") == "anim"]


def write_timing(adir: Path, beats: dict, shots: list[tuple[dict, dict]]) -> list[dict]:
    """script.json + data/lines.json: one silent 5 s slot per anim shot; data/words.json empty = no captions.
    Also src/slots.js (shot ids in slot order) and src/cast.js (beats.json -> cast)."""
    lines, slots = [], []
    for k, (b, s) in enumerate(shots):
        start = LEAD + k * SLOT
        lines.append({"i": k, "text": s["id"], "start": round(start, 3), "end": round(start + SLOT, 3)})
        slots.append({"line": k, "id": s["id"], "start": start, "end": start + SLOT, "beat": b["id"],
                      "scene": s["scene"], "camera_move": s.get("camera_move"), "narration_en": b["narration"]["en"],
                      "event": s.get("event_sec")})
    dur = LEAD + len(shots) * SLOT + LEAD
    (adir / "data").mkdir(exist_ok=True)
    (adir / "data/lines.json").write_text(json.dumps({"duration": dur, "estimated": True, "lines": lines}, indent=1))
    (adir / "data/words.json").write_text("[]\n")
    script = {"title": beats.get("title", ""), "note": "visual-only sub-project of the bilingual pipeline: no voice, no captions",
              "lines": [{"text": s["id"], "caps": " "} for _, s in shots]}
    (adir / "script.json").write_text(json.dumps(script, indent=1, ensure_ascii=False))
    (adir / "slots.json").write_text(json.dumps(slots, indent=1, ensure_ascii=False))
    (adir / "src" / "slots.js").write_text("// written by anim.py: shot ids in slot order (slot k starts at L(k))\n"
                                           f"export const SLOT_IDS = {json.dumps([s['id'] for _, s in shots])};\n")
    cast = beats.get("cast") or {}
    (adir / "src" / "cast.js").write_text("// written by anim.py from beats.json -> cast: one consistent look per character\n"
                                          f"export const CAST = {json.dumps(cast, indent=1, ensure_ascii=False)};\n")
    return slots


def capture(adir: Path, *args: str, mb: int = 1) -> subprocess.CompletedProcess:
    env = {**os.environ, "FPS": FPS, "MB": str(mb)}
    if find_chrome():
        env["CHROME"] = find_chrome()
    return subprocess.run(["node", "tools/capture.mjs", *args], cwd=adir, env=env, capture_output=True, text=True)


def setup(pdir: Path) -> Path:
    """Copy the engine into projects/<slug>/anim/ once; never overwrite the project's own src/art.js or src/shots.js."""
    if not ANIM_ENGINE.exists():
        die(f"animation engine not found at {ANIM_ENGINE}")
    adir = pdir / "anim"
    if not adir.exists():
        shutil.copytree(ANIM_ENGINE, adir)
    return adir


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--export", action="store_true")
    ap.add_argument("--only", default="", help="comma-separated shot ids to export")
    ap.add_argument("--mb", type=int, default=1, help="motion-blur sub-frames per frame (4 = final quality, 1 = off/draft)")
    a = ap.parse_args()
    pdir = project_dir(a.slug)
    beats = load_beats(pdir)
    shots = anim_shots(beats)
    if not shots:
        die("no shots with source 'anim' in beats.json - nothing to do")
    adir = setup(pdir)
    slots = write_timing(adir, beats, shots)

    if a.check or a.export:
        r = capture(adir, "check")
        print(r.stdout.strip())
        if "CHECK OK" not in r.stdout:
            die(f"capture.mjs check failed - fix src/shots.js first\n{r.stderr.strip()}", 2)
    if a.export:
        only = {x.strip().upper() for x in a.only.split(",") if x.strip()}
        (pdir / "clips").mkdir(exist_ok=True)
        (pdir / "keyframes").mkdir(exist_ok=True)
        done = []
        for sl in slots:
            if only and sl["id"] not in only:
                continue
            clip = pdir / "clips" / f"{sl['id']}.mp4"
            r = capture(adir, "video", str(clip), str(sl["start"]), str(sl["end"]), mb=a.mb)
            if r.returncode or not clip.exists():
                die(f"{sl['id']}: video capture failed\n{r.stdout[-400:]}{r.stderr[-400:]}", 2)
            tmp = Path(tempfile.mkdtemp())
            mid = sl["start"] + SLOT / 2
            r = capture(adir, "frames", str(tmp), f"{mid:.2f}", mb=a.mb)
            jpg = next(tmp.glob("*.jpg"), None)
            if r.returncode or not jpg:
                die(f"{sl['id']}: keyframe capture failed\n{r.stderr[-400:]}", 2)
            run(["ffmpeg", "-v", "error", "-y", "-i", str(jpg), "-vf", "scale=1080:1920", str(pdir / "keyframes" / f"{sl['id']}.png")])
            shutil.rmtree(tmp, ignore_errors=True)
            print(f"{sl['id']} exported", flush=True)
            done.append(sl["id"])
        print(json.dumps({"exported": done, "clips": str(pdir / "clips"), "keyframes": str(pdir / "keyframes"),
                          "next": f"python3 keyframes.py {a.slug} --check"}, indent=1))
        return
    guide = ANIM_ENGINE.parent
    print(json.dumps({"dir": str(adir), "skill": str(guide / "SKILL.md"), "guide": str(guide / "references/production-guide.md"),
                      "write": [str(adir / "src/art.js"), str(adir / "src/shots.js")],
                      "slots": [f"L({s['line']}) = {s['id']} ({s['beat']}, {s['camera_move']}): {s['scene']}" for s in slots],
                      "next": f"python3 anim.py {a.slug} --check, then --export"}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
