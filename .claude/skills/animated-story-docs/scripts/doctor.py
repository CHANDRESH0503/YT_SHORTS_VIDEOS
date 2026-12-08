"""Preflight for animated-story-docs: tools, Python packages, fonts, the shared SFX/music kit, voice, disk.

  python3 doctor.py
"""
from __future__ import annotations

import importlib
import shutil

from common import FONTS, ROOT, disk_free_gb, load_cfg, resolve


def main():
    cfg = load_cfg()
    bad = 0

    def line(ok, what, fix=""):
        nonlocal bad
        bad += not ok
        print(f"{'OK  ' if ok else 'FAIL'} {what}" + (f"  → {fix}" if not ok and fix else ""))

    for tool in ("ffmpeg", "ffprobe"):
        line(bool(shutil.which(tool)), tool, "brew install ffmpeg")
    for mod, pip in (("cv2", "opencv-python-headless"), ("PIL", "pillow"), ("numpy", "numpy"), ("edge_tts", "edge-tts")):
        try:
            importlib.import_module(mod)
            line(True, f"python: {mod}")
        except ImportError:
            line(False, f"python: {mod}", f"python3 -m pip install {pip}")
    for f in ("Montserrat.ttf", "Cinzel.ttf"):
        line((FONTS / f).exists(), f"font {f}", "re-download from github.com/google/fonts (ofl/montserrat, ofl/cinzel)")
    sfx = [resolve(d) for d in cfg["audio"]["sfx_dirs"]]
    n_sfx = sum(len(list(d.glob("*.wav"))) for d in sfx if d.is_dir())
    line(n_sfx > 5, f"SFX kit: {n_sfx} files (shared with bilingual-3d-shorts)", "run bilingual-3d-shorts/scripts/sfx.py")
    md = resolve(cfg["audio"]["music_dir"])
    moods = sorted(d.name for d in md.iterdir() if d.is_dir() and any(d.iterdir())) if md.is_dir() else []
    print(f"INFO music moods available: {moods or 'none'} (add your own: bilingual-3d-shorts/assets/DOWNLOADS.md)")
    env = ROOT / ".env"
    has_el = env.exists() and "ELEVENLABS_API_KEY" in env.read_text()
    has_sv = env.exists() and "SARVAM_API_KEY" in env.read_text()
    if cfg["voice"]["provider"] == "sarvam":
        line(has_sv, "SARVAM_API_KEY in .env (default voice provider)", "add SARVAM_API_KEY=<key> to YT_VIDEOS/.env, or set voice.provider to edge")
    print(f"INFO voice provider default: {cfg['voice']['provider']} · Sarvam key {'present' if has_sv else 'absent'}"
          f" · ElevenLabs key {'present' if has_el else 'absent'}")
    free = disk_free_gb()
    line(free >= 3, f"disk free {free:.1f} GB (a 20-min 1080p render needs ≈1.5 GB of chunks + ≈1 GB final)",
         "free space: delete old projects' build/ folders and final previews")
    print("doctor:", "all OK" if not bad else f"{bad} problem(s)")
    raise SystemExit(1 if bad else 0)


if __name__ == "__main__":
    main()
