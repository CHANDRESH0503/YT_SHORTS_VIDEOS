"""Shared helpers for the animated-story-docs scripts (paths, config, project files, words)."""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent
ROOT = SKILL_DIR.parent.parent.parent          # YT_VIDEOS/
SIBLING = SKILL_DIR.parent / "bilingual-3d-shorts"  # voice code + SFX/music kit are reused from here
FONTS = SKILL_DIR / "assets" / "fonts"


def die(msg: str, code: int = 1):
    print(f"ERROR: {msg}", file=sys.stderr)
    sys.exit(code)


def warn(msg: str):
    print(f"WARN: {msg}")


def load_cfg() -> dict:
    return json.loads((SKILL_DIR / "config.json").read_text())


def projects_dir() -> Path:
    return ROOT / "projects"


def project_dir(slug: str) -> Path:
    """`slug` may also be an absolute path (used to test on a scratchpad copy)."""
    p = Path(slug)
    if p.is_absolute():
        return p
    return projects_dir() / slug


def slugify(s: str, n: int = 48) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
    return s[:n].rstrip("-") or "untitled"


def read_json(p: Path):
    try:
        return json.loads(p.read_text())
    except FileNotFoundError:
        die(f"missing {p}")
    except json.JSONDecodeError as e:
        die(f"{p} is not valid JSON: {e}")


def write_json(p: Path, data) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def load_script(pd: Path) -> dict:
    return read_json(pd / "script.json")


def style_cfg(cfg: dict, script: dict) -> dict:
    st = script.get("style")
    if st not in cfg["styles"]:
        die(f"script.json style '{st}' is not one of {list(cfg['styles'])}")
    return cfg["styles"][st]


def resolve(rel: str) -> Path:
    """Config paths are relative to the skill folder."""
    return (SKILL_DIR / rel).resolve()


def norm_word(w: str) -> str:
    return re.sub(r"[\s\.,!?;:\"'“”‘’()\[\]—–…-]+", "", w).lower()


def tokens(text: str) -> list[str]:
    return text.split()


def narration(script: dict) -> str:
    return " ".join(s["say"].strip() for s in script["shots"] if s.get("say", "").strip())


def disk_free_gb(path: Path = ROOT) -> float:
    return shutil.disk_usage(path).free / 1e9


def run(cmd: list[str], quiet: bool = True) -> subprocess.CompletedProcess:
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        die(f"command failed: {' '.join(map(str, cmd[:6]))} ...\n{r.stderr[-1500:]}")
    if not quiet:
        print(r.stdout)
    return r


def ffprobe_duration(p: Path) -> float:
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)])
    return float(r.stdout.strip() or 0)


def shot_image_id(shot: dict) -> str:
    """A shot shows its own still unless `image` names another shot id or a set/cast key (plates are reused)."""
    return shot.get("image") or shot["id"]


def fmt_ts(sec: float) -> str:
    sec = int(round(sec))
    h, m, s = sec // 3600, sec % 3600 // 60, sec % 60
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m}:{s:02d}"
