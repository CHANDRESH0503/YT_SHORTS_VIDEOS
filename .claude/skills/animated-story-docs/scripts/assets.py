"""Check and prepare the user's stills, clips and cutouts.

  python3 assets.py check <slug> [--wm-crop | --no-wm-crop] [--allow-missing]
      renames loose names (s1.png, S001 (1).jpg, s001.webp) to SXXX.png, crops the Gemini-app sparkle watermark corner
      when config tools.wm_crop is true (off for Adobe Firefly, which adds no visible watermark),
      fits every still to 16:9, writes build/stills/<id>.png at render size × headroom (lanczos + light sharpen),
      flags soft (< 1280 px) or missing files, checks clips, and builds qa/stills_sheet.jpg (labelled contact sheet).
  python3 assets.py cutout <slug> <cast_key>
      cast/<key>_cut.png (on flat green or white) → build/cut/<key>.png with alpha, for boards.
"""
from __future__ import annotations

import argparse
import re
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from common import FONTS, die, load_cfg, load_script, project_dir, shot_image_id, warn

EXT = (".png", ".jpg", ".jpeg", ".webp")


def canon_rename(folder: Path, wanted: set[str]):
    """s1.png / S1 (2).jpg / s001.webp → S001.png when S001 is wanted. Returns {stem: path}."""
    found = {}
    for p in sorted(folder.glob("*")):
        if p.suffix.lower() not in EXT:
            continue
        m = re.fullmatch(r"[sS](\d{1,3})(?:\s*\(\d+\))?", p.stem.strip())
        stem = f"S{int(m.group(1)):03d}" if m else p.stem
        if stem in wanted and stem not in found:
            if p.stem != stem or p.suffix.lower() != ".png":
                dst = folder / f"{stem}.png"
                Image.open(p).convert("RGB").save(dst)
                if p != dst:
                    (folder / "_originals").mkdir(exist_ok=True)
                    p.rename(folder / "_originals" / p.name)
                p = dst
            found[stem] = p
    return found


def fit_16x9(im: Image.Image, wm_crop: bool) -> Image.Image:
    w, h = im.size
    if wm_crop:  # the Gemini sparkle sits ~5-7% in from the bottom-right corner: drop the bottom 7.5%, keep 16:9
        h2 = int(h * 0.925)
        im = im.crop((0, 0, w, h2))
        w, h = im.size
    tw = min(w, int(h * 16 / 9))
    th = int(tw * 9 / 16)
    x0, y0 = (w - tw) // 2, (h - th) // 2 if not wm_crop else 0
    return im.crop((x0, y0, x0 + tw, y0 + th))


def prep(src: Path, dst: Path, size: tuple[int, int], wm_crop: bool) -> tuple[int, int]:
    im = Image.open(src).convert("RGB")
    orig = im.size
    im = fit_16x9(im, wm_crop).resize(size, Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=45, threshold=2))
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst)
    return orig


def sheet(items: list[tuple[str, Path]], out: Path, cols=6, tw=320):
    if not items:
        return
    th = tw * 9 // 16
    rows = (len(items) + cols - 1) // cols
    S = Image.new("RGB", (cols * tw, rows * (th + 22)), (20, 20, 20))
    d = ImageDraw.Draw(S)
    f = ImageFont.truetype(str(FONTS / "Montserrat.ttf"), 16)
    for k, (label, p) in enumerate(items):
        x, y = (k % cols) * tw, (k // cols) * (th + 22)
        try:
            S.paste(Image.open(p).convert("RGB").resize((tw, th)), (x, y))
        except Exception:  # noqa: BLE001
            d.rectangle((x, y, x + tw, y + th), fill=(90, 0, 0))
        d.text((x + 4, y + th + 2), label, fill=(230, 230, 230), font=f)
    out.parent.mkdir(parents=True, exist_ok=True)
    S.save(out, quality=85)


def cmd_check(a):
    cfg = load_cfg()
    pd = project_dir(a.slug)
    s = load_script(pd)
    W, H = cfg["video"]["width"], cfg["video"]["height"]
    hr = cfg["video"]["still_headroom"]
    size = (int(W * hr) // 2 * 2, int(H * hr) // 2 * 2)
    shots = s["shots"]
    cast, sets = s.get("cast", {}), s.get("sets", {})
    need = {shot_image_id(x) for x in shots if x.get("kind", "image") in ("image", "clip")}
    need |= {x["title"].get("image") for x in shots if x.get("kind") == "title" and x.get("title", {}).get("image")}
    img_found = canon_rename(pd / "images", {n for n in need if n not in cast and n not in sets})
    set_found = {p.stem: p for p in (pd / "sets").glob("*") if p.suffix.lower() in EXT}
    cast_found = {p.stem: p for p in (pd / "cast").glob("*") if p.suffix.lower() in EXT}
    pool = {**cast_found, **set_found, **img_found}
    missing, soft, items = [], [], []
    for n in sorted(need):
        src = pool.get(n)
        if not src:
            missing.append(n)
            continue
        dst = pd / "build" / "stills" / f"{n}.png"
        if not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime or a.force:
            wm = (cfg["tools"].get("wm_crop", False) or a.wm_crop) and not a.no_wm_crop
            o = prep(src, dst, size, wm_crop=wm)
            if o[0] < 1280:
                soft.append(f"{n} ({o[0]}x{o[1]})")
        items.append((n, dst))
    for k in sets:
        if k not in set_found:
            warn(f"set plate sets/{k}.png missing (only needed when a shot uses image: '{k}' or as an upload reference)")
    for k in cast:
        if k not in cast_found:
            warn(f"cast sheet cast/{k}.png missing (needed as the upload reference for every shot with {k})")
    sheet(items, pd / "qa" / "stills_sheet.jpg")
    # clips
    clip_rep = []
    for sh in shots:
        if sh.get("kind") != "clip":
            continue
        c = next((p for p in (pd / "clips").glob(f"{sh['id']}.*") if p.suffix.lower() in (".mp4", ".mov", ".webm", ".mkv")), None)
        if not c:
            clip_rep.append(f"{sh['id']}: no clip (falls back to the animated still)")
            continue
        cap = cv2.VideoCapture(str(c))
        n, fps = cap.get(cv2.CAP_PROP_FRAME_COUNT), cap.get(cv2.CAP_PROP_FPS) or 30
        w, h = cap.get(cv2.CAP_PROP_FRAME_WIDTH), cap.get(cv2.CAP_PROP_FRAME_HEIGHT)
        cap.release()
        note = "" if abs(w / max(h, 1) - 16 / 9) < 0.05 else "  (not 16:9: centre-cropped)"
        clip_rep.append(f"{sh['id']}: {n / fps:.1f}s {int(w)}x{int(h)}{note}" + ("  SOFT" if w < 1000 else ""))
    print(f"stills ready: {len(items)}/{len(need)} → {pd / 'qa' / 'stills_sheet.jpg'}")
    if soft:
        print("soft (upscaled, regenerate if they look blurry):", ", ".join(soft))
    for r in clip_rep:
        print("clip", r)
    if missing:
        print(f"MISSING stills ({len(missing)}):", ", ".join(missing))
        if not a.allow_missing:
            raise SystemExit(1)
    print("CHECK OK" if not missing else "CHECK OK (missing allowed: placeholders will render)")


def key_cutout(src: Path, dst: Path):
    im = cv2.imread(str(src), cv2.IMREAD_COLOR)
    if im is None:
        die(f"cannot read {src}")
    corner = np.median(np.concatenate([im[:12, :12].reshape(-1, 3), im[:12, -12:].reshape(-1, 3)]), axis=0)
    b, g, r = corner
    if g > 120 and g > r + 50 and g > b + 50:   # green screen
        hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
        mask = cv2.inRange(hsv, (35, 60, 60), (90, 255, 255))
        alpha = 255 - mask
        # despill: pull green down to max(r,b) where it dominates
        gg = im[..., 1].astype(np.int16)
        lim = np.maximum(im[..., 0], im[..., 2]).astype(np.int16)
        im[..., 1] = np.where(gg > lim, lim, gg).astype(np.uint8)
    else:                                        # flat light background: flood fill from the borders only
        h, w = im.shape[:2]
        ff = np.zeros((h + 2, w + 2), np.uint8)
        tmp = im.copy()
        for pt in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
            cv2.floodFill(tmp, ff, pt, (0, 0, 0), (12, 12, 12), (12, 12, 12), cv2.FLOODFILL_MASK_ONLY | (255 << 8))
        alpha = 255 - ff[1:-1, 1:-1]
    alpha = cv2.morphologyEx(alpha, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
    ys, xs = np.where(alpha > 10)
    if not len(xs):
        die(f"{src}: keying removed everything - regenerate on flat #00B140 green")
    rgba = np.dstack([cv2.cvtColor(im, cv2.COLOR_BGR2RGB), alpha])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    dst.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, "RGBA").save(dst)
    return rgba.shape[1], rgba.shape[0]


def cmd_cutout(a):
    pd = project_dir(a.slug)
    src = next((p for p in (pd / "cast").glob(f"{a.key}_cut.*") if p.suffix.lower() in EXT), None)
    if not src:
        die(f"missing cast/{a.key}_cut.png (prompts.py lists the prompt when cast.{a.key}.cutout is true)")
    w, h = key_cutout(src, pd / "build" / "cut" / f"{a.key}.png")
    print(f"build/cut/{a.key}.png {w}x{h} - view it on a dark and a light background before using it")


def main():
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("check"); p.add_argument("slug"); p.add_argument("--no-wm-crop", action="store_true")
    p.add_argument("--wm-crop", action="store_true", help="crop the Gemini-app watermark corner")
    p.add_argument("--allow-missing", action="store_true"); p.add_argument("--force", action="store_true")
    p.set_defaults(f=cmd_check)
    p = sp.add_parser("cutout"); p.add_argument("slug"); p.add_argument("key"); p.set_defaults(f=cmd_cutout)
    a = ap.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
