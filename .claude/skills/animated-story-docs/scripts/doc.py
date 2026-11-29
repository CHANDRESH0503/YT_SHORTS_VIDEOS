"""Project commands for animated-story-docs.

  python3 doc.py init "<idea>" --style epic-myth|doodle-biz|ink-chronicle [--minutes 9]
  python3 doc.py validate <slug>     check script.json against the format and the retention rules
  python3 doc.py status <slug>       what exists, what is missing, the next step
  python3 doc.py publish <slug>      final/publish.md: title, description with chapters + sources, tags (needs timeline.json)
"""
from __future__ import annotations

import argparse
import re
from collections import Counter
from pathlib import Path

from common import (FONTS, die, disk_free_gb, fmt_ts, load_cfg, load_script, narration, norm_word, project_dir,
                    read_json, resolve, shot_image_id, slugify, style_cfg, write_json)

KINDS = ("image", "clip", "board", "title")
WARMUPS = ("in this video", "hey guys", "welcome back", "before we begin", "did you know")
FOLDERS = ("images", "cast", "sets", "clips", "audio", "build", "final", "qa")


# ---------------------------------------------------------------- init
def cmd_init(a):
    cfg = load_cfg()
    if a.style not in cfg["styles"]:
        die(f"--style must be one of {list(cfg['styles'])}")
    slug = slugify(a.idea)
    pd = project_dir(slug)
    if (pd / "script.json").exists():
        die(f"{pd} already has a script.json - use `continue {slug}`")
    for f in FOLDERS:
        (pd / f).mkdir(parents=True, exist_ok=True)
    st = cfg["styles"][a.style]
    write_json(pd / "script.json", {
        "title": a.idea, "idea": a.idea, "style": a.style, "minutes_target": a.minutes, "lang": "en",
        "promise": "", "central_question": "", "tags": [],
        "voice": {}, "music": {"mood": st["music"]} if st["music"] else None,
        "cast": {}, "sets": {}, "chapters": [], "shots": [],
    })
    (pd / "research.md").write_text(
        f"# Research: {a.idea}\n\n## Angle\n\n## Central question and the answer\n\n## Timeline of events\n\n"
        "## People (role, want, obstacle)\n\n## Turns (but / therefore)\n\n## Numbers to make concrete\n\n"
        "## Myths and wrong answers to test\n\n## Accuracy flags\n\n## Sources\n- \n")
    print(f"slug: {slug}\nproject: {pd}\nstyle: {a.style} ({st['label']})\n"
          f"target: {a.minutes} min ≈ {int(a.minutes * st['wpm'])} words, ≈ {int(a.minutes * 60 / st['median_shot_sec'])} shots")


# ---------------------------------------------------------------- validate
def _sfx_names(cfg) -> set[str]:
    names = set()
    for d in cfg["audio"]["sfx_dirs"]:
        p = resolve(d)
        if p.is_dir():
            names |= {f.stem for f in p.iterdir() if f.suffix.lower() in (".wav", ".mp3", ".ogg", ".flac")}
    return names


def validate(pd: Path, quiet: bool = False) -> dict:
    cfg = load_cfg()
    s = load_script(pd)
    st = style_cfg(cfg, s)
    errs, warns = [], []
    E, W = errs.append, warns.append
    shots = s.get("shots") or []
    if not shots:
        E("script.json has no shots")
    cast, sets = s.get("cast", {}), s.get("sets", {})
    chapters = {c.get("id"): c for c in s.get("chapters", [])}
    if len(chapters) < 3:
        W("fewer than 3 chapters: YouTube needs ≥3 timestamps for chapters")
    for k, c in cast.items():
        if not c.get("look"):
            E(f"cast.{k} needs a `look` (the locked visual description reused in every prompt)")
    for k, c in sets.items():
        if not c.get("look"):
            E(f"sets.{k} needs a `look`")
    ids = [sh.get("id") for sh in shots]
    for i, c in Counter(ids).items():
        if c > 1:
            E(f"duplicate shot id {i}")
    idset = set(ids)
    sfx_ok = _sfx_names(cfg)
    wps = st["wpm"] / 60
    moves, fxs = set(cfg["shots"]["moves"]), set(cfg["shots"]["fx"])
    est_total, streak, prev_move = 0.0, 0, None
    clips = boards = 0
    used_images = set()
    for n, sh in enumerate(shots):
        i = sh.get("id", f"#{n}")
        if not re.fullmatch(r"S\d{3}", str(i)):
            E(f"{i}: id must look like S001")
        kind = sh.get("kind", "image")
        if kind not in KINDS:
            E(f"{i}: kind '{kind}' not in {KINDS}")
        say = (sh.get("say") or "").strip()
        if not say and not sh.get("hold"):
            E(f"{i}: needs `say` (its narration) or `hold` seconds (a silent beat)")
        if sh.get("chapter") not in chapters:
            E(f"{i}: chapter '{sh.get('chapter')}' is not in chapters[]")
        if kind in ("image", "clip") and not sh.get("image") and not sh.get("visual"):
            E(f"{i}: needs `visual` (what the still shows) or `image` (reuse another still)")
        if kind == "clip" and not sh.get("animate"):
            E(f"{i}: kind clip needs `animate` (the image-to-video motion prompt)")
        if kind == "board" and not isinstance(sh.get("board"), dict):
            E(f"{i}: kind board needs a `board` object (references/boards-and-overlays.md)")
        if kind == "title" and not sh.get("title"):
            E(f"{i}: kind title needs `title` {{text, label}}")
        img = shot_image_id(sh)
        if sh.get("image") and img not in idset and img not in cast and img not in sets:
            E(f"{i}: image '{img}' is not a shot id, cast key or set key")
        if kind in ("image", "clip"):
            used_images.add(img)
        for c in sh.get("cast", []):
            if c not in cast:
                E(f"{i}: cast '{c}' not in cast{{}}")
        if sh.get("set") and sh["set"] not in sets:
            E(f"{i}: set '{sh['set']}' not in sets{{}}")
        mv = sh.get("move")
        if mv and mv not in moves:
            E(f"{i}: move '{mv}' not in {sorted(moves)}")
        if mv and mv == prev_move and mv != "hold":
            W(f"{i}: same camera move as the shot before ({mv})")
        prev_move = mv
        for f in sh.get("fx", []):
            if f not in fxs:
                E(f"{i}: fx '{f}' not in {sorted(fxs)}")
        sw = {norm_word(w) for w in say.split()}
        for e in sh.get("emph", []):
            if norm_word(e) not in sw:
                E(f"{i}: emph word '{e}' is not in its `say`")
        for x in sh.get("sfx", []):
            if x.get("name") not in sfx_ok:
                W(f"{i}: sfx '{x.get('name')}' not found in the SFX kit (config audio.sfx_dirs)")
            if x.get("word") and norm_word(x["word"]) not in sw:
                E(f"{i}: sfx word '{x['word']}' is not in its `say`")
        lt = sh.get("lower_third")
        if lt and not (isinstance(lt, dict) and lt.get("name")):
            E(f"{i}: lower_third needs {{name, sub}}")
        dur = len(say.split()) / wps + float(sh.get("hold", 0) or 0)
        est_total += dur
        if dur > cfg["shots"]["max_sec"] and kind != "board":
            W(f"{i}: ≈{dur:.1f}s on one picture (max {cfg['shots']['max_sec']}s): split it into two shots")
        if 0 < dur < cfg["shots"]["min_sec"] and kind != "title":
            W(f"{i}: ≈{dur:.1f}s is a flash; merge it unless it is a deliberate punch")
        moving = kind in ("clip", "board") or bool(sh.get("fx"))
        streak = 0 if moving else streak + 1
        if streak > cfg["shots"]["max_still_streak"]:
            W(f"{i}: {streak} plain stills in a row - make one a clip or give it fx")
        clips += kind == "clip"
        boards += kind == "board"
    # narrative-level checks
    text = narration(s).lower()
    first = text.split(".")[0] if text else ""
    if len(first.split()) > 22:
        W(f"the first sentence is {len(first.split())} words: the cold open should land its hook in ≤ 20")
    for w in WARMUPS:
        if w in text[:300]:
            E(f"warm-up opener '{w}' in the first lines: open on the most dramatic fact (script-playbook §Cold open)")
    words = len(text.split())
    tgt = float(s.get("minutes_target") or 0)
    if tgt and not (0.8 * tgt * 60 <= est_total <= 1.2 * tgt * 60):
        W(f"estimated {est_total/60:.1f} min vs target {tgt} min (±20%)")
    share = clips / max(1, len(shots))
    want = cfg["i2v_share"]["target_unlimited"] if cfg["tools"].get("clips_unlimited") else cfg["i2v_share"]["min"]
    if share < want:
        W(f"only {share:.0%} of shots are image-to-video clips (want ≥ {want:.0%}): promote the action beats")
    if st["boards"] is False and boards:
        W("this style has no boards in its reference; keep them rare")
    if not st.get("captions") and s.get("captions"):
        W("captions are on but the style's reference has none")
    for c in chapters.values():
        if not c.get("title"):
            E(f"chapter {c.get('id')} needs a title")
    res = {"ok": not errs, "errors": errs, "warnings": warns, "shots": len(shots), "words": words,
           "est_min": round(est_total / 60, 2), "clips": clips, "boards": boards,
           "unique_stills": len(used_images), "i2v_share": round(share, 2)}
    if not quiet:
        for e in errs:
            print("ERROR", e)
        for w in warns:
            print("WARN ", w)
        print({k: v for k, v in res.items() if k not in ("errors", "warnings")})
        print("ok: true" if res["ok"] else "ok: false")
    return res


def cmd_validate(a):
    r = validate(project_dir(a.slug))
    raise SystemExit(0 if r["ok"] else 1)


# ---------------------------------------------------------------- status
def cmd_status(a):
    pd = project_dir(a.slug)
    s = load_script(pd)
    shots = s.get("shots", [])
    need_img = sorted({shot_image_id(x) for x in shots if x.get("kind", "image") in ("image", "clip")})
    have = {p.stem for p in (pd / "images").glob("*.png")} | {p.stem for p in (pd / "cast").glob("*.png")} | \
           {p.stem for p in (pd / "sets").glob("*.png")}
    miss_img = [i for i in need_img if i not in have]
    miss_cast = [k for k in s.get("cast", {}) if not (pd / "cast" / f"{k}.png").exists()]
    clip_ids = [x["id"] for x in shots if x.get("kind") == "clip"]
    miss_clip = [i for i in clip_ids if not (pd / "clips" / f"{i}.mp4").exists()]
    st = {
        "research": (pd / "research.md").stat().st_size > 400 if (pd / "research.md").exists() else False,
        "script_ok": validate(pd, quiet=True)["ok"] if shots else False,
        "approved": (pd / "APPROVED").exists(),
        "cast_sheets_missing": miss_cast,
        "stills_missing": miss_img,
        "clips_missing": miss_clip,
        "voice": (pd / "audio" / "words.json").exists(),
        "timeline": (pd / "build" / "timeline.json").exists(),
        "final": sorted(p.name for p in (pd / "final").glob("*.mp4")),
        "qa": (pd / "qa" / "qa.json").exists(),
        "disk_free_gb": round(disk_free_gb(), 2),
    }
    for k, v in st.items():
        vv = v if not isinstance(v, list) or len(v) <= 12 else v[:12] + [f"... +{len(v) - 12}"]
        print(f"{k:20s} {vv}")
    nxt = ("Stage 1 research" if not st["research"] else "Stage 2 script + validate" if not st["script_ok"] else
           "Gate 1 approval (touch APPROVED after the user approves)" if not st["approved"] else
           "Stage 3 cast sheets" if miss_cast else "Stage 4 stills (prompts.py, user makes them)" if miss_img else
           "Stage 5 voice" if not st["voice"] else
           "Stage 6 clips (optional; missing ones fall back to animated stills)" if miss_clip and not st["timeline"] else
           "Stage 7 timeline" if not st["timeline"] else "Stage 8 render" if not st["final"] else
           "Stage 9 QA" if not st["qa"] else "Stage 10 publish kit / retro")
    print(f"next: {nxt}")


# ---------------------------------------------------------------- publish
def cmd_publish(a):
    pd = project_dir(a.slug)
    s = load_script(pd)
    tl = read_json(pd / "build" / "timeline.json")
    chs, seen = [], set()
    for seg in tl["shots"]:
        c = seg["chapter"]
        if c not in seen:
            seen.add(c)
            title = next((x["title"] for x in s["chapters"] if x["id"] == c), c)
            chs.append((0.0 if not chs else seg["start"], title))
    # YouTube: first stamp 0:00, ≥3 stamps, each chapter ≥10 s
    clean = []
    for t, title in chs:
        if clean and t - clean[-1][0] < 10:
            continue
        clean.append((t, title))
    src = (pd / "research.md").read_text().split("## Sources", 1)[-1].strip() if (pd / "research.md").exists() else ""
    lines = [f"# Publish kit: {s['title']}", "", "## Title options", f"1. {s['title']}", "2. ", "3. ", "",
             "## Description", "", s.get("promise") or "<2-3 sentence hook: the question, the stakes, what the viewer will learn>",
             "", "Chapters"]
    lines += [f"{fmt_ts(t)} {title}" for t, title in clean]
    lines += ["", "Sources", src or "<from research.md>", "", "## Tags", ", ".join(s.get("tags", [])) or "<10-20 tags>", "",
              "## Notes", "- Disclose AI-generated visuals: YouTube Studio → 'Altered or synthetic content' where it applies.",
              "- Thumbnail: a still from the most dramatic shot plus 2-4 words (references/publish.md)."]
    if len(clean) < 3:
        lines.append("- WARN: fewer than 3 chapters ≥10 s apart, YouTube will not show chapters.")
    (pd / "final" / "publish.md").write_text("\n".join(lines) + "\n")
    print(f"wrote {pd / 'final' / 'publish.md'} ({len(clean)} chapters)")


def main():
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("init"); p.add_argument("idea"); p.add_argument("--style", required=True)
    p.add_argument("--minutes", type=float, default=9); p.set_defaults(f=cmd_init)
    for n, f in (("validate", cmd_validate), ("status", cmd_status), ("publish", cmd_publish)):
        p = sp.add_parser(n); p.add_argument("slug"); p.set_defaults(f=f)
    a = ap.parse_args()
    if not (FONTS / "Montserrat.ttf").exists():
        print("WARN: fonts missing in assets/fonts (doctor.py)")
    a.f(a)


if __name__ == "__main__":
    main()
