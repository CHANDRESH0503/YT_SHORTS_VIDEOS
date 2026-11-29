"""Render the film from build/timeline.json: camera moves on stills, image-to-video clips, procedural atmosphere fx,
boards, title cards, lower thirds, badges, captions, grade; then the audio mix (voice, music ducked under the voice,
ambience, sfx) normalised to the target loudness.

  python3 render.py <slug>                  final/<slug>.mp4 (1920x1080 30 fps), rendered in resumable 60 s chunks
  python3 render.py <slug> --preview        final/<slug>_preview.mp4 (960x540, 15 fps, fast) to check timing
  python3 render.py <slug> --frames 3,61.5  qa/frame_<t>.jpg only (look at single frames before a full render)
  python3 render.py <slug> --from 120 --to 180   render a time range only (→ build/range.mp4)
  python3 render.py <slug> --audio-only     rebuild build/mix.wav and re-mux without re-rendering the picture
"""
from __future__ import annotations

import argparse
import math
import subprocess
import zlib
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from common import (FONTS, SKILL_DIR, die, disk_free_gb, load_cfg, load_script, norm_word, project_dir, read_json,
                    run, style_cfg)

GOLD, CRIMSON, CREAM = (217, 180, 90), (122, 31, 31), (245, 236, 214)


# ---------------------------------------------------------------- helpers
def ease(x):
    x = min(1.0, max(0.0, x))
    return 0.5 * (0.5 - 0.5 * math.cos(math.pi * x)) + 0.5 * x  # half sine-ease, half linear: never settles early


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


@lru_cache(maxsize=64)
def font(name, size, weight=None):
    f = ImageFont.truetype(str(FONTS / name), size)
    if weight:
        try:
            f.set_variation_by_name(weight)
        except Exception:  # noqa: BLE001
            pass
    return f


def blend_rgba(frame, rgba, x, y, alpha=1.0):
    """Alpha-composite an RGBA numpy image (RGB order) onto a BGR frame at (x, y), clipped to the frame."""
    if alpha <= 0.003:
        return
    H, W = frame.shape[:2]
    h, w = rgba.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0:
        return
    src = rgba[y0 - y:y1 - y, x0 - x:x1 - x]
    a = src[..., 3:4].astype(np.float32) * (alpha / 255.0)
    dst = frame[y0:y1, x0:x1].astype(np.float32)
    frame[y0:y1, x0:x1] = (dst * (1 - a) + src[..., 2::-1].astype(np.float32) * a).astype(np.uint8)


def pil2np(im):
    return np.asarray(im.convert("RGBA"))


def text_img(text, f, fill, shadow=True, stroke=0, spacing=0):
    tmp = ImageDraw.Draw(Image.new("RGBA", (8, 8)))
    if spacing:
        widths = [tmp.textlength(ch, font=f) + spacing for ch in text]
        w = int(sum(widths)) + 4
    else:
        w = int(tmp.textlength(text, font=f)) + 4
    asc, desc = f.getmetrics()
    pad = 14 if shadow else 2
    im = Image.new("RGBA", (w + 2 * pad, asc + desc + 2 * pad), (0, 0, 0, 0))
    def draw(d, col):
        if spacing:
            x = pad
            for ch, cw in zip(text, widths):
                d.text((x, pad), ch, font=f, fill=col, stroke_width=stroke, stroke_fill=(0, 0, 0, 200) if stroke else None)
                x += cw
        else:
            d.text((pad, pad), text, font=f, fill=col, stroke_width=stroke, stroke_fill=(0, 0, 0, 200) if stroke else None)
    if shadow:
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        draw(ImageDraw.Draw(sh), (0, 0, 0, 210))
        sh = sh.filter(ImageFilter.GaussianBlur(5))
        im = Image.alpha_composite(im, sh)
    draw(ImageDraw.Draw(im), fill)
    return im


# ---------------------------------------------------------------- textures
def parchment(W, H, kind="parchment"):
    p = SKILL_DIR / "assets" / "textures" / f"{kind}_{W}x{H}.png"
    if p.exists():
        return cv2.imread(str(p))
    rng = np.random.default_rng(7)
    base = {"parchment": (182, 214, 233), "paper": (226, 240, 246), "dark": (34, 30, 28)}[kind]  # BGR
    n = cv2.resize(rng.random((H // 16, W // 16)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    n2 = cv2.resize(rng.random((H // 3, W // 3)).astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
    img = np.ones((H, W, 3), np.float32) * np.array(base, np.float32)
    img *= (0.93 + 0.1 * n[..., None]) * (0.97 + 0.04 * n2[..., None])
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    img *= (1 - 0.32 * np.clip(r - 0.55, 0, 1) ** 1.4)[..., None]
    img = np.clip(img, 0, 255).astype(np.uint8)
    if kind != "dark":  # thin ornamental frame + corner flourishes
        col = (60, 120, 150)
        m = int(H * 0.035)
        cv2.rectangle(img, (m, m), (W - m, H - m), col, 2, cv2.LINE_AA)
        for cx, cy, sx, sy in ((m, m, 1, 1), (W - m, m, -1, 1), (m, H - m, 1, -1), (W - m, H - m, -1, -1)):
            for k in range(3):
                cv2.ellipse(img, (cx + sx * (18 + 14 * k), cy + sy * (18 + 14 * k)), (16 + 10 * k, 16 + 10 * k), 0,
                            0, 360, col, 1, cv2.LINE_AA)
    p.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(p), img)
    return img


# ---------------------------------------------------------------- per-shot renderers
class Ctx:
    def __init__(self, pd, cfg, tl, W, H, fps):
        self.pd, self.cfg, self.tl, self.W, self.H, self.fps = pd, cfg, tl, W, H, fps
        self.s = load_script(pd)
        self.st = style_cfg(cfg, self.s)
        self.words = tl["words"]
        g = self.st["grade"]
        self.grade = g
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
        self.vig = (1 - g["vignette"] * np.clip(r - 0.45, 0, 1.2) ** 1.6).astype(np.float32)[..., None] if g["vignette"] else None
        rng = np.random.default_rng(3)
        self.grain = [(rng.standard_normal((H, W, 1)) * 255 * g["grain"]).astype(np.int16) for _ in range(6)] if g["grain"] else None
        c = g["contrast"]
        self.lut = np.clip((np.arange(256) - 128) * c + 128, 0, 255).astype(np.uint8) if c != 1 else None
        self.band = None
        if tl["captions_on"]:
            band = np.zeros((H, W, 4), np.uint8)
            h0 = int(H * self.st["caption_style"]["band"])
            a = (np.linspace(0, 1, h0) ** 1.5 * 150).astype(np.uint8)
            band[H - h0:, :, 3] = a[:, None]
            self.band = band[H - h0:]
        self.cache = {}

    def word_time(self, shot, w):
        """`w` as a word of this shot (first match) → output seconds; a number → seconds from the shot start."""
        if isinstance(w, (int, float)):
            return shot["start"] + float(w)
        if not w:
            return shot["start"]
        nw = norm_word(w)
        for x in self.words:
            if x["shot"] == shot["id"] and norm_word(x["text"]) == nw:
                return x["start"]
        return shot["start"]

    def still(self, iid):
        key = ("still", iid)
        if key not in self.cache:
            p = self.pd / "build" / "stills" / f"{iid}.png"
            im = cv2.imread(str(p)) if p.exists() else None
            if im is None:
                hr = self.cfg["video"]["still_headroom"]
                im = np.full((int(self.H * hr), int(self.W * hr), 3), (52, 44, 40), np.uint8)
                cv2.putText(im, f"{iid}  (missing still)", (80, im.shape[0] // 2), cv2.FONT_HERSHEY_SIMPLEX, 2.2,
                            (200, 200, 200), 4, cv2.LINE_AA)
            self.cache[key] = im
        return self.cache[key]


def camera(img, move, p, W, H, focus=None, dur=4.0):
    """View window over the still for progress p in [0, 1] → W x H frame."""
    SH, SW = img.shape[:2]
    e = ease(p)
    z0, z1, dx, dy = 1.0, 1.0, 0.0, 0.0
    if move == "push_in":
        z0, z1 = 1.0, 1.0 + min(0.16, 0.035 * dur + 0.03)
    elif move == "pull_out":
        z0, z1 = 1.0 + min(0.16, 0.035 * dur + 0.03), 1.0
    elif move in ("pan_left", "pan_right"):
        z0 = z1 = 1.08
        dx = (1 if move == "pan_right" else -1) * (e - 0.5)
    elif move in ("tilt_up", "tilt_down"):
        z0 = z1 = 1.08
        dy = (1 if move == "tilt_down" else -1) * (e - 0.5)
    elif move == "drift":
        z0, z1 = 1.04, 1.1
        dx, dy = 0.35 * (e - 0.5), -0.2 * (e - 0.5)
    elif move == "punch_in":
        q = min(1.0, p * dur / 0.35)
        z0 = z1 = 1.0 + 0.1 * (1 - (1 - q) ** 3) + 0.03 * p
        e = 0
    elif move == "hold":
        z0, z1 = 1.0, 1.02
    z = z0 + (z1 - z0) * e
    vw, vh = SW / z, SH / z
    fx, fy = (focus or (0.5, 0.5))
    cx = SW * fx + (SW - vw) / 2 * dx * 1.6
    cy = SH * fy + (SH - vh) / 2 * dy * 1.6
    cx = min(max(cx, vw / 2), SW - vw / 2)
    cy = min(max(cy, vh / 2), SH - vh / 2)
    s = W / vw
    M = np.float32([[s, 0, W / 2 - cx * s], [0, s, H / 2 - cy * s]])
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_AREA if s < 0.9 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


class ClipReader:
    def __init__(self, path, W, H):
        self.cap = cv2.VideoCapture(str(path))
        self.fps = self.cap.get(cv2.CAP_PROP_FPS) or 30
        self.n = int(self.cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 1
        self.dur = self.n / self.fps
        self.idx, self.last, self.W, self.H = -1, None, W, H

    def frame(self, t):
        want = min(self.n - 1, int(t * self.fps))
        while self.idx < want:
            ok, f = self.cap.read()
            if not ok:
                self.n = self.idx + 1
                break
            self.idx += 1
            self.last = f
        f = self.last
        if f is None:
            return None
        h, w = f.shape[:2]
        tw = min(w, int(h * 16 / 9)); th = int(tw * 9 / 16)
        f = f[(h - th) // 2:(h - th) // 2 + th, (w - tw) // 2:(w - tw) // 2 + tw]
        return cv2.resize(f, (self.W, self.H), interpolation=cv2.INTER_LANCZOS4 if tw < self.W else cv2.INTER_AREA)


def clip_frame(ctx, shot, lt):
    key = ("clip", shot["id"])
    if key not in ctx.cache:
        p = next((q for q in (ctx.pd / "clips").glob(f"{shot['id']}.*") if q.suffix.lower() in (".mp4", ".mov", ".webm", ".mkv")), None)
        ctx.cache[key] = ClipReader(p, ctx.W, ctx.H) if p else None
    cr = ctx.cache[key]
    if cr is None:
        return None
    speed = shot.get("clip_speed") or max(0.75, min(1.0, cr.dur / max(shot["dur"], 0.1)))
    t = lt * speed
    f = cr.frame(t)
    if f is None:
        return None
    over = t - cr.dur
    z = 1.0 + 0.012 * lt + (0.02 * min(1, over) if over > 0 else 0)  # gentle push hides a held last frame
    if z > 1.001:
        M = cv2.getRotationMatrix2D((ctx.W / 2, ctx.H / 2), 0, z)
        f = cv2.warpAffine(f, M, (ctx.W, ctx.H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    return f


# ---------------------------------------------------------------- fx
def fx_layer(ctx, shot, kind, lt, frame):
    W, H = ctx.W, ctx.H
    seed = zlib.crc32((shot["id"] + kind).encode()) & 0xFFFF
    rng = np.random.default_rng(seed)
    if kind == "flicker":
        k = 1 + 0.035 * math.sin(lt * 11.3) + 0.025 * math.sin(lt * 23.7 + 1.3)
        cv2.convertScaleAbs(frame, frame, alpha=k)
        return
    if kind == "shake":
        a = 4 * math.sin(lt * 37) + 3 * math.sin(lt * 23 + 2)
        b = 3 * math.sin(lt * 29 + 1) + 2 * math.sin(lt * 41)
        M = np.float32([[1.01, 0, a - W * 0.005], [0, 1.01, b - H * 0.005]])
        frame[:] = cv2.warpAffine(frame, M, (W, H), borderMode=cv2.BORDER_REFLECT)
        return
    if kind == "water_shimmer":
        y0 = int(H * 0.6)
        h = H - y0
        key = ("ws", shot["id"])
        if key not in ctx.cache:
            ctx.cache[key] = np.mgrid[0:h, 0:W].astype(np.float32)
        yy, xx = ctx.cache[key]
        mx = (xx + 2.2 * np.sin(yy / 6.0 + lt * 4.0) * (yy / h)).astype(np.float32)
        frame[y0:] = cv2.remap(frame[y0:], mx, yy + y0 * 0, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        return
    if kind in ("mist", "smoke"):
        key = ("noise", shot["id"], kind)
        if key not in ctx.cache:
            n = rng.random((H // 40 + 2, W // 20 + 2)).astype(np.float32)
            n = cv2.GaussianBlur(cv2.resize(n, (W * 2, H), interpolation=cv2.INTER_CUBIC), (0, 0), 18)
            n = (n - n.min()) / (n.max() - n.min() + 1e-6)
            ctx.cache[key] = n
        n = ctx.cache[key]
        off = int((lt * (22 if kind == "mist" else 40)) % W)
        layer = n[:, off:off + W]
        if kind == "mist":
            a = (layer * 0.22 * np.linspace(0.4, 1.0, H, dtype=np.float32)[:, None])[..., None]
            frame[:] = (frame * (1 - a) + 235 * a).astype(np.uint8)
        else:
            a = (layer ** 1.5 * 0.35 * np.linspace(1.0, 0.3, H, dtype=np.float32)[:, None])[..., None]
            frame[:] = (frame * (1 - a) + 40 * a).astype(np.uint8)
        return
    if kind == "god_rays":
        key = ("rays", shot["id"])
        if key not in ctx.cache:
            yy, xx = np.mgrid[0:H // 4, 0:W // 4].astype(np.float32)
            ang = np.arctan2(yy + 30, xx - W // 4 * 0.2)
            rays = (0.5 + 0.5 * np.sin(ang * 26)) ** 6 * np.clip(1 - yy / (H // 4), 0, 1)
            ctx.cache[key] = cv2.resize(cv2.GaussianBlur(rays, (0, 0), 3), (W, H))
        a = (ctx.cache[key] * (0.16 + 0.04 * math.sin(lt * 1.3)))[..., None]
        frame[:] = np.clip(frame + a * np.array([170, 225, 255], np.float32), 0, 255).astype(np.uint8)
        return
    # particles
    spec = {"embers": (70, (40, 140, 255), -60, 2.6, True), "dust": (60, (190, 215, 235), -6, 1.8, True),
            "sparkle": (40, (170, 235, 255), -10, 2.2, True), "snow": (140, (250, 250, 250), 55, 2.4, False),
            "rain": (260, (215, 215, 215), 900, 1.2, False)}.get(kind)
    if not spec:
        return
    n, col, vy, size, glow = spec
    hw, hh = W // 2, H // 2
    key = ("parts", shot["id"], kind)
    if key not in ctx.cache:
        ctx.cache[key] = (rng.random(n) * hw, rng.random(n) * hh, rng.random(n), rng.random(n) * 6.28)
    x0, y0, r, ph = ctx.cache[key]
    t = lt
    xs = (x0 + (np.sin(t * (0.6 + r) + ph) * 14 if kind != "rain" else -t * 120)) % hw
    ys = (y0 + vy * 0.5 * (0.6 + r) * t) % hh
    layer = np.zeros((hh, hw, 3), np.uint8)
    if kind == "rain":
        for x, y in zip(xs.astype(int), ys.astype(int)):
            cv2.line(layer, (x, y), (x - 3, y + 14), col, 1, cv2.LINE_AA)
        a = 0.35
    else:
        tw = 0.5 + 0.5 * np.sin(t * 3 + ph * 3) if kind in ("sparkle", "embers") else np.ones(n)
        for x, y, rr, w in zip(xs.astype(int), ys.astype(int), r, tw):
            c = tuple(int(v * (0.4 + 0.6 * w)) for v in col)
            cv2.circle(layer, (x, y), max(1, int(size * (0.5 + rr))), c, -1, cv2.LINE_AA)
        if glow:
            layer = cv2.add(layer, cv2.GaussianBlur(layer, (0, 0), 3))
        a = 0.9
    big = cv2.resize(layer, (W, H), interpolation=cv2.INTER_LINEAR)
    frame[:] = cv2.add(frame, (big * a).astype(np.uint8)) if kind != "snow" else cv2.max(frame, big)


# ---------------------------------------------------------------- boards / title / overlays
def pill_img(text, size=34, fill=CRIMSON, border=GOLD, num=None):
    f = font("Montserrat.ttf", size, "ExtraBold")
    tw = int(ImageDraw.Draw(Image.new("RGB", (8, 8))).textlength(text, font=f))
    asc, desc = f.getmetrics()
    h = asc + desc + 18
    nw = h if num is not None else 0
    w = tw + 44 + nw
    im = Image.new("RGBA", (w + 8, h + 8), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((4, 6, w + 4, h + 6), radius=h // 2, fill=(0, 0, 0, 90))
    d.rounded_rectangle((2, 2, w + 2, h + 2), radius=h // 2, fill=fill + (255,), outline=border + (255,), width=3)
    if num is not None:
        d.ellipse((8, 8, h - 4, h - 4), fill=GOLD + (255,))
        nf = font("Montserrat.ttf", int(size * 0.85), "ExtraBold")
        d.text((8 + (h - 12) / 2, h / 2 + 2), str(num), font=nf, fill=CRIMSON + (255,), anchor="mm")
    d.text((22 + nw, h / 2 + 2), text, font=f, fill=(255, 255, 255, 255), anchor="lm")
    return pil2np(im)


def pop(t, dur=0.35):
    """Scale-and-fade-in curve with a small overshoot, t seconds after the trigger."""
    if t < 0:
        return 0.0, 0.0
    q = min(1.0, t / dur)
    s = 1 + 0.12 * math.sin(q * math.pi) * (1 - q) if q < 1 else 1.0
    return min(1.0, q * 1.6), s * (0.6 + 0.4 * (1 - (1 - q) ** 3))


def scaled(rgba, s):
    if abs(s - 1) < 0.01:
        return rgba
    h, w = rgba.shape[:2]
    return cv2.resize(rgba, (max(1, int(w * s)), max(1, int(h * s))), interpolation=cv2.INTER_LINEAR)


def sprite_src(ctx, src, h_px):
    key = ("sprite", src, h_px)
    if key not in ctx.cache:
        if src.startswith("cut:"):
            p = ctx.pd / "build" / "cut" / f"{src[4:]}.png"
        else:
            p = ctx.pd / "build" / "stills" / f"{src}.png"
        if p.exists():
            im = Image.open(p).convert("RGBA")
        else:
            im = Image.new("RGBA", (300, 600), (0, 0, 0, 0))
            ImageDraw.Draw(im).rectangle((20, 20, 280, 580), outline=(120, 40, 40, 255), width=6)
        w = int(im.width * h_px / im.height)
        ctx.cache[key] = pil2np(im.resize((w, h_px), Image.LANCZOS))
    return ctx.cache[key]


def draw_arrow(frame, a, b, curve, prog, col=(65, 179, 227), width=6):
    (x0, y0), (x1, y1) = a, b
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    nx, ny = -(y1 - y0), (x1 - x0)
    cx, cy = mx + nx * curve, my + ny * curve
    n = max(2, int(60 * prog))
    ts = np.linspace(0, prog, n)
    pts = np.stack([(1 - ts) ** 2 * x0 + 2 * (1 - ts) * ts * cx + ts ** 2 * x1,
                    (1 - ts) ** 2 * y0 + 2 * (1 - ts) * ts * cy + ts ** 2 * y1], 1).astype(np.int32)
    cv2.polylines(frame, [pts], False, col, width, cv2.LINE_AA)
    if prog > 0.95 and len(pts) > 2:
        p, q = pts[-1].astype(float), pts[-3].astype(float)
        d = (p - q) / (np.linalg.norm(p - q) + 1e-6)
        l = np.array([-d[1], d[0]])
        tri = np.array([p + d * 14, p - d * 12 + l * 13, p - d * 12 - l * 13], np.int32)
        cv2.fillPoly(frame, [tri], col, cv2.LINE_AA)


def board_frame(ctx, shot, t):
    W, H = ctx.W, ctx.H
    b = shot["board"] or {}
    bg = b.get("bg") or ctx.st.get("board_bg", "parchment")
    frame = parchment(W, H, bg).copy() if bg in ("parchment", "paper", "dark") else \
        camera(ctx.still(bg), "hold", 0.5, W, H)
    lt = t - shot["start"]
    for it in b.get("items", []):
        typ = it.get("type")
        if typ == "list":
            ats = it.get("at") or []
            for k, txt in enumerate(it["items"]):
                at = ats[k] if isinstance(ats, list) and k < len(ats) else ats if not isinstance(ats, list) else k * 0.5
                a, s = pop(t - ctx.word_time(shot, at))
                im = scaled(pill_img(txt, it.get("size", 34)), s)
                x = int(W * it.get("x", 0.5) - im.shape[1] / 2)
                y = int(H * (it.get("y", 0.2) + k * it.get("gap", 0.075)) - im.shape[0] / 2)
                blend_rgba(frame, im, x, y, a)
            continue
        at = ctx.word_time(shot, it.get("at", 0))
        dt = t - at
        if dt < 0:
            continue
        if typ == "sprite":
            im = sprite_src(ctx, it["src"], int(H * it.get("h", 0.5)))
            anim = it.get("anim", "pop")
            a, s = pop(dt) if anim == "pop" else (min(1, dt / 0.4), 1.0)
            off = int((1 - ease(dt / 0.5)) * W * 0.25) * (-1 if anim == "slide_left" else 1) if anim.startswith("slide") else 0
            if it.get("flip"):
                im = im[:, ::-1]
            im2 = scaled(im, s)
            x = int(W * it.get("x", 0.5) - im2.shape[1] / 2) + off
            y = int(H * it.get("y", 0.6) - im2.shape[0] / 2 + (im.shape[0] - im2.shape[0]) / 2)
            blend_rgba(frame, im2, x, y, a)
        elif typ == "pill":
            a, s = pop(dt)
            im = scaled(pill_img(it["text"], it.get("size", 34)), s)
            blend_rgba(frame, im, int(W * it.get("x", 0.5) - im.shape[1] / 2), int(H * it.get("y", 0.2) - im.shape[0] / 2), a)
        elif typ == "text":
            a = min(1, dt / 0.4)
            im = pil2np(text_img(it["text"], font("Cinzel.ttf" if it.get("serif") else "Montserrat.ttf", it.get("size", 56),
                                                  "Bold" if it.get("serif") else "ExtraBold"),
                                 hex2rgb(it.get("color", "#3B2414")) + (255,), shadow=bool(it.get("shadow"))))
            blend_rgba(frame, im, int(W * it.get("x", 0.5) - im.shape[1] / 2), int(H * it.get("y", 0.5) - im.shape[0] / 2), a)
        elif typ == "arrow":
            prog = ease(dt / it.get("draw_sec", 0.6))
            col = hex2rgb(it.get("color", "#E3B341"))[::-1]
            draw_arrow(frame, (W * it["from"][0], H * it["from"][1]), (W * it["to"][0], H * it["to"][1]),
                       it.get("curve", 0.0), prog, col)
        elif typ == "slot":
            a = min(1, dt / 0.3)
            x0, y0 = int(W * (it["x"] - it.get("w", 0.16) / 2)), int(H * (it["y"] - it.get("h", 0.07) / 2))
            x1, y1 = int(W * (it["x"] + it.get("w", 0.16) / 2)), int(H * (it["y"] + it.get("h", 0.07) / 2))
            ov = frame.copy()
            per = 2 * ((x1 - x0) + (y1 - y0))
            for k in range(0, per, 26):
                for seg in ((k, min(k + 14, per)),):
                    pts = []
                    for d in range(seg[0], seg[1], 2):
                        if d < x1 - x0: pts.append((x0 + d, y0))
                        elif d < (x1 - x0) + (y1 - y0): pts.append((x1, y0 + d - (x1 - x0)))
                        elif d < 2 * (x1 - x0) + (y1 - y0): pts.append((x1 - (d - (x1 - x0) - (y1 - y0)), y1))
                        else: pts.append((x0, y1 - (d - 2 * (x1 - x0) - (y1 - y0))))
                    if len(pts) > 1:
                        cv2.polylines(ov, [np.array(pts, np.int32)], False, (31, 31, 122), 4, cv2.LINE_AA)
            cv2.addWeighted(ov, a, frame, 1 - a, 0, frame)
    return camera(frame, shot.get("move") or "hold", (t - shot["start"]) / max(shot["dur"], 0.1), W, H, dur=shot["dur"]) \
        if shot.get("move") not in (None, "hold") else frame


def title_frame(ctx, shot, t):
    W, H = ctx.W, ctx.H
    ti = shot["title"]
    lt = t - shot["start"]
    base = camera(ctx.still(ti["image"]), "push_in", lt / max(shot["dur"], 0.1), W, H, dur=shot["dur"]) if ti.get("image") \
        else parchment(W, H, "dark").copy()
    k = min(1.0, lt / 0.7)
    blur = 1 + int(16 * ease(k)) * 2
    frame = cv2.GaussianBlur(base, (blur, blur), 0) if blur > 1 else base
    frame = cv2.convertScaleAbs(frame, alpha=1 - 0.25 * ease(k))
    key = ("title", shot["id"])
    if key not in ctx.cache:
        lines = ti["text"].upper().split("\n") if "\n" in ti["text"] else _wrap(ti["text"].upper(), 26)
        ims = [pil2np(text_img(l, font("Cinzel.ttf", ti.get("size", 76), "Bold"), CREAM + (255,))) for l in lines]
        lab = pill_img(ti["label"].upper(), 22) if ti.get("label") else None
        ctx.cache[key] = (ims, lab)
    ims, lab = ctx.cache[key]
    a = ease((lt - 0.25) / 0.6)
    total_h = sum(i.shape[0] - 20 for i in ims)
    y = int(H * 0.5 - total_h / 2) + int((1 - a) * 12)
    if lab is not None:
        blend_rgba(frame, lab, (W - lab.shape[1]) // 2, y - lab.shape[0] - 6, a)
    for im in ims:
        blend_rgba(frame, im, (W - im.shape[1]) // 2, y, a)
        y += im.shape[0] - 20
    return frame


def _wrap(text, n):
    out, cur = [], ""
    for w in text.split():
        if cur and len(cur) + 1 + len(w) > n:
            out.append(cur); cur = w
        else:
            cur = f"{cur} {w}".strip()
    return out + ([cur] if cur else [])


def lower_third(ctx, frame, shot, t):
    lt3 = shot.get("lower_third")
    if not lt3:
        return
    t0 = shot["start"] + 0.35
    dt = t - t0
    hold = lt3.get("sec", 3.4)
    if dt < 0 or dt > hold + 0.5:
        return
    key = ("lt", shot["id"])
    if key not in ctx.cache:
        name = pil2np(text_img(lt3["name"].upper(), font("Cinzel.ttf", 54, "Bold"), hex2rgb(ctx.st["accent"]) + (255,)))
        sub = pil2np(text_img(lt3.get("sub", "").upper(), font("Montserrat.ttf", 17, "Bold"), (240, 232, 215, 255), spacing=2)) \
            if lt3.get("sub") else None
        w = max(name.shape[1], sub.shape[1] if sub is not None else 0) + 40
        h = name.shape[0] + (sub.shape[0] - 18 if sub is not None else 0)
        box = np.zeros((h, w, 4), np.uint8)
        box[..., :3] = (18, 14, 12)
        box[..., 3] = (np.linspace(170, 0, w)[None, :]).astype(np.uint8)
        box[:, :4, :3] = hex2rgb(ctx.st["accent"])
        box[:, :4, 3] = 255
        ctx.cache[key] = (box, name, sub)
    box, name, sub = ctx.cache[key]
    a = min(1, dt / 0.35) * (1 - max(0, (dt - hold) / 0.5))
    x = int(ctx.W * 0.03 - (1 - ease(dt / 0.4)) * 40)
    y = int(ctx.H * 0.05)
    blend_rgba(frame, box, x, y, a * 0.9)
    blend_rgba(frame, name, x + 8, y - 8, a)
    if sub is not None:
        blend_rgba(frame, sub, x + 14, y + name.shape[0] - 30, a)


def badge(ctx, frame, shot, t):
    bd = shot.get("badge")
    if not bd:
        return
    if isinstance(bd, str):
        n, _, txt = bd.partition("|") if "|" in bd else ("", "", bd)
        bd = {"n": n or None, "text": txt}
    dt = t - shot["start"] - 0.15
    if dt < 0 or dt > bd.get("sec", 3.5) + 0.4:
        return
    key = ("badge", shot["id"])
    if key not in ctx.cache:
        ctx.cache[key] = pill_img(bd["text"].upper(), 30, num=bd.get("n"))
    im = ctx.cache[key]
    a, s = pop(dt)
    a *= 1 - max(0, (dt - bd.get("sec", 3.5)) / 0.4)
    im2 = scaled(im, s)
    blend_rgba(frame, im2, (ctx.W - im2.shape[1]) // 2, int(ctx.H * 0.04), a)


def caption_img(words, f, col, emph):
    """One caption line, true word spacing, per-word colour, soft drop shadow."""
    d0 = ImageDraw.Draw(Image.new("RGBA", (8, 8)))
    line = " ".join(w["text"] for w in words)
    pad = 14
    asc, desc = f.getmetrics()
    im = Image.new("RGBA", (int(d0.textlength(line, font=f)) + 2 * pad + 4, asc + desc + 2 * pad), (0, 0, 0, 0))
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((pad, pad + 2), line, font=f, fill=(0, 0, 0, 230))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(5)))
    d = ImageDraw.Draw(im)
    x = pad
    for w in words:
        d.text((x, pad), w["text"], font=f, fill=(emph if w["emph"] else col) + (255,))
        x += d.textlength(w["text"] + " ", font=f)
    return im


def captions(ctx, frame, t):
    if not ctx.tl["captions_on"]:
        return
    cap = next((c for c in ctx.tl["captions"] if c["start"] - 0.05 <= t < c["end"]), None)
    if ctx.band is not None:
        blend_rgba(frame, ctx.band, 0, ctx.H - ctx.band.shape[0], 1.0)
    if not cap:
        return
    key = ("cap", cap["start"])
    if key not in ctx.cache:
        cs = ctx.st["caption_style"]
        f = font(cs["font"], cs["size"], cs["weight"])
        im = caption_img(cap["words"], f, hex2rgb(cs["color"]), hex2rgb(cs["emph"]))
        ctx.cache[key] = pil2np(im)
        if len(ctx.cache) > 400:
            for k in [k for k in ctx.cache if k[0] == "cap"][:200]:
                del ctx.cache[k]
    im = ctx.cache[key]
    a = min(1, (t - cap["start"] + 0.05) / 0.12)
    y = int(ctx.H * ctx.st["caption_style"]["y"] - im.shape[0] / 2)
    blend_rgba(frame, im, (ctx.W - im.shape[1]) // 2, y, a)


def grade(ctx, frame, fi):
    if ctx.lut is not None:
        cv2.LUT(frame, ctx.lut, frame)
    sat = ctx.grade["saturation"]
    if abs(sat - 1) > 0.01:
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
        hsv[..., 1] = cv2.convertScaleAbs(hsv[..., 1], alpha=sat)
        frame[:] = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
    if ctx.vig is not None:
        frame[:] = (frame * ctx.vig).astype(np.uint8)
    if ctx.grain is not None:
        frame[:] = np.clip(frame.astype(np.int16) + ctx.grain[fi % len(ctx.grain)], 0, 255).astype(np.uint8)


# ---------------------------------------------------------------- frame assembly
def shot_frame(ctx, shot, t):
    lt = t - shot["start"]
    p = lt / max(shot["dur"], 0.1)
    kind = shot["kind"]
    f = None
    if kind == "clip":
        f = clip_frame(ctx, shot, lt)
    if f is None and kind in ("image", "clip"):
        f = camera(ctx.still(shot["image"]), shot["move"], p, ctx.W, ctx.H, shot.get("focus"), shot["dur"])
    elif kind == "board":
        f = board_frame(ctx, shot, t)
    elif kind == "title":
        f = title_frame(ctx, shot, t)
    for fx in shot.get("fx", []):
        fx_layer(ctx, shot, fx, lt, f)
    return f


def render_frame(ctx, shots, k, t, fi):
    shot = shots[k]
    f = shot_frame(ctx, shot, t)
    lt = t - shot["start"]
    tr = shot.get("transition", "cut")
    if k > 0 and tr == "dissolve" and lt < 0.5:
        prev = shot_frame(ctx, shots[k - 1], min(t, shots[k - 1]["end"] - 1 / ctx.fps))
        cv2.addWeighted(f, ease(lt / 0.5), prev, 1 - ease(lt / 0.5), 0, f)
    if tr == "dip" and lt < 0.3:
        cv2.convertScaleAbs(f, f, alpha=lt / 0.3)
    if k + 1 < len(shots) and shots[k + 1].get("transition") == "dip" and shot["end"] - t < 0.25:
        cv2.convertScaleAbs(f, f, alpha=max(0, (shot["end"] - t) / 0.25))
    if t < 0.4 and k == 0 and shot.get("transition") != "cut":
        cv2.convertScaleAbs(f, f, alpha=t / 0.4)
    grade(ctx, f, fi)
    lower_third(ctx, f, shot, t)
    badge(ctx, f, shot, t)
    captions(ctx, f, t)
    return f


def shot_index(shots, t, hint=0):
    k = hint
    while k + 1 < len(shots) and t >= shots[k + 1]["start"]:
        k += 1
    while k > 0 and t < shots[k]["start"]:
        k -= 1
    return k


def drop_shot_cache(ctx, keep_ids):
    for key in [k for k in ctx.cache if len(k) > 1 and k[0] in ("clip", "parts", "noise", "rays", "ws", "title", "lt", "badge")
                and k[1] not in keep_ids]:
        del ctx.cache[key]
    stills = [k for k in ctx.cache if k[0] == "still"]
    for key in stills[:-12]:
        del ctx.cache[key]


def encode(ctx, t0, t1, out, crf, preset):
    shots = ctx.tl["shots"]
    fps = ctx.fps
    n0, n1 = int(round(t0 * fps)), int(round(t1 * fps))
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{ctx.W}x{ctx.H}", "-r", str(fps),
           "-i", "-", "-c:v", "libx264", "-crf", str(crf), "-preset", preset, "-pix_fmt", "yuv420p", "-movflags", "+faststart",
           str(out)]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    k, last_k = shot_index(shots, t0), None
    for fi in range(n0, n1):
        t = fi / fps
        k = shot_index(shots, t, k)
        if k != last_k:
            drop_shot_cache(ctx, {shots[j]["id"] for j in (k - 1, k, k + 1) if 0 <= j < len(shots)})
            last_k = k
        pr.stdin.write(render_frame(ctx, shots, k, t, fi).tobytes())
    pr.stdin.close()
    if pr.wait() != 0:
        die(f"ffmpeg failed encoding {out}")


# ---------------------------------------------------------------- audio
def load_audio(path, sr):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                       capture_output=True)
    if r.returncode != 0:
        die(f"cannot decode {path}")
    return np.frombuffer(r.stdout, np.float32).copy()


def db(x):
    return 10 ** (x / 20)


def mix_audio(pd, cfg, tl, out):
    sr = cfg["audio"]["sample_rate"]
    A = cfg["audio"]
    N = int((tl["duration"] + 0.5) * sr)
    voice = np.zeros(N, np.float32)
    nar = load_audio(pd / "audio" / "narration.wav", sr)
    for sg in tl["audio_segments"]:
        a, b, o = int(sg["src_start"] * sr), int(sg["src_end"] * sr), int(sg["out_start"] * sr)
        seg = nar[a:b]
        voice[o:o + len(seg)] += seg[:max(0, N - o)]
    # voice envelope → ducking gain for music
    win = int(0.05 * sr)
    env = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, mode="same"))
    active = (env > 0.01).astype(np.float32)
    k = int(0.35 * sr)
    active = np.convolve(active, np.ones(k) / k, mode="same")  # smooth attack/release
    duck = db(-A["music_duck_db"] * np.clip(active * 1.5, 0, 1))
    bed = np.zeros(N, np.float32)
    fade = int(1.2 * sr)
    for lane, gain in ((tl["music"], db(A["music_db"])), (tl["ambience"], db(A["ambience_db"]))):
        layer = np.zeros(N, np.float32)
        for m in lane:
            src = load_audio(m["file"], sr)
            if not len(src):
                continue
            a, b = int(m["start"] * sr), min(N, int(m["end"] * sr))
            L = b - a
            if L <= 0:
                continue
            reps = int(np.ceil(L / len(src)))
            piece = np.tile(src, reps)[:L].copy()
            f = min(fade, L // 3)
            piece[:f] *= np.linspace(0, 1, f)
            piece[-f:] *= np.linspace(1, 0, f)
            layer[a:b] += piece * gain
        if lane is tl["music"]:
            layer *= duck
        bed += layer
    fx = np.zeros(N, np.float32)
    cache = {}
    for x in tl["sfx"]:
        if x["file"] not in cache:
            cache[x["file"]] = load_audio(x["file"], sr)
        s = cache[x["file"]]
        a = int(x["at"] * sr)
        if a >= N:
            continue
        seg = s[:N - a] * db(x["db"])
        fx[a:a + len(seg)] += seg
    mixw = voice + bed + fx
    peak = float(np.max(np.abs(mixw))) or 1.0
    if peak > 0.99:
        mixw *= 0.99 / peak
    raw = pd / "build" / "mix_raw.wav"
    import wave
    with wave.open(str(raw), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(mixw, -1, 1) * 32767).astype(np.int16).tobytes())
    # two-pass loudness normalisation
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(raw), "-af",
                        f"loudnorm=I={A['target_lufs']}:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    import json
    js = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af",
         f"loudnorm=I={A['target_lufs']}:TP=-1.5:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:"
         f"measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true",
         "-ac", "2", "-ar", str(sr), str(out)])
    raw.unlink()
    print(f"audio mix → {out.name} (input {js['input_i']} LUFS → {A['target_lufs']})")


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--frames", default="")
    ap.add_argument("--from", dest="t_from", type=float)
    ap.add_argument("--to", dest="t_to", type=float)
    ap.add_argument("--audio-only", action="store_true")
    ap.add_argument("--force", action="store_true", help="re-render chunks that already exist")
    ap.add_argument("--keep-chunks", action="store_true")
    a = ap.parse_args()
    cfg = load_cfg()
    pd = project_dir(a.slug)
    tl = read_json(pd / "build" / "timeline.json")
    V = cfg["video"]
    W, H, fps = (960, 540, 15) if a.preview else (V["width"], V["height"], V["fps"])
    if a.preview:
        tl = dict(tl, fps=fps)
    ctx = Ctx(pd, cfg, tl, W, H, fps)
    shots = tl["shots"]
    if a.frames:
        (pd / "qa").mkdir(exist_ok=True)
        for x in a.frames.split(","):
            t = float(x)
            k = shot_index(shots, t)
            f = render_frame(ctx, shots, k, t, int(t * fps))
            p = pd / "qa" / f"frame_{t:07.2f}.jpg"
            cv2.imwrite(str(p), f, [cv2.IMWRITE_JPEG_QUALITY, 90])
            print(p, shots[k]["id"])
        return
    name = pd.name
    final = pd / "final" / (f"{name}_preview.mp4" if a.preview else f"{name}.mp4")
    mix = pd / "build" / "mix.wav"
    if a.audio_only or not mix.exists() or mix.stat().st_mtime < (pd / "build" / "timeline.json").stat().st_mtime:
        mix_audio(pd, cfg, tl, mix)
    if a.t_from is not None or a.t_to is not None:
        t0, t1 = a.t_from or 0.0, min(a.t_to or tl["duration"], tl["duration"])
        vid = pd / "build" / "range_v.mp4"
        encode(ctx, t0, t1, vid, 28 if a.preview else V["crf"], "veryfast" if a.preview else V["preset"])
        out = pd / "build" / "range.mp4"
        run(["ffmpeg", "-v", "error", "-y", "-i", str(vid), "-ss", str(t0), "-t", str(t1 - t0), "-i", str(mix),
             "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", str(out)])
        vid.unlink()
        print(out)
        return
    if not a.audio_only:
        need = tl["duration"] / 60 * (0.012 if a.preview else 0.06)
        if disk_free_gb() < need + V["min_free_gb"] * (0 if a.preview else 1):
            die(f"only {disk_free_gb():.1f} GB free; this render needs ≈{need:.1f} GB + {V['min_free_gb']} GB margin. Free space first.")
        cd = pd / "build" / ("chunks_preview" if a.preview else "chunks")
        cd.mkdir(parents=True, exist_ok=True)
        step = V["chunk_sec"]
        chunks = []
        t = 0.0
        n = 0
        while t < tl["duration"] - 1e-6:
            t1 = min(tl["duration"], t + step)
            c = cd / f"c{n:03d}.mp4"
            if not c.exists() or a.force:
                tmp = cd / f"_c{n:03d}.mp4"
                encode(ctx, t, t1, tmp, 28 if a.preview else V["crf"], "veryfast" if a.preview else V["preset"])
                tmp.rename(c)
                print(f"chunk {n} {t:.0f}-{t1:.0f}s done", flush=True)
            chunks.append(c)
            t, n = t1, n + 1
        lst = cd / "list.txt"
        lst.write_text("".join(f"file '{c.name}'\n" for c in chunks))
        vid = cd / "video.mp4"
        run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(vid)])
    else:  # re-mux: take the picture from the existing final file (no second copy of the video on disk)
        if not final.exists():
            die(f"no {final.name} to re-mux - run a full render first")
        vid = final.with_name(final.stem + "_old.mp4")
        final.rename(vid)
    final.parent.mkdir(exist_ok=True)
    run(["ffmpeg", "-v", "error", "-y", "-i", str(vid), "-i", str(mix), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
         "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(final)])
    if a.audio_only:
        vid.unlink()
    elif not a.keep_chunks:
        for c in list(cd.glob("c*.mp4")) + [vid]:
            c.unlink()
    print(f"→ {final} ({final.stat().st_size / 1e6:.0f} MB)")


if __name__ == "__main__":
    main()
