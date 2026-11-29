"""Shots → real times from the narration's word timings.

  python3 timeline.py <slug>   → build/timeline.json, final/captions.srt

Each shot starts on the first word of its `say` (cut halfway into the pause before it). `hold` seconds open a silence
at the start of that shot: the picture lands, then the voice continues (title cards, chapter openers, a beat after a
reveal). A shot with only `hold` is a silent shot. Captions, SFX, lower thirds, badges, music and ambience are placed
in output time.
"""
from __future__ import annotations

import argparse
import statistics

from common import (die, ffprobe_duration, load_cfg, load_script, norm_word, project_dir, read_json, resolve,
                    shot_image_id, style_cfg, write_json)

TAIL = 1.6  # seconds of picture after the last word


def find_sfx(cfg, name):
    for d in cfg["audio"]["sfx_dirs"]:
        for ext in (".wav", ".mp3", ".ogg", ".flac"):
            p = resolve(d) / f"{name}{ext}"
            if p.exists():
                return str(p)
    return None


def find_music(cfg, pd, spec):
    """spec: a mood folder name, a path relative to the project, or an absolute path."""
    if not spec or spec in ("stop", "none"):
        return None
    for cand in (pd / spec, resolve(cfg["audio"]["music_dir"]) / spec):
        if cand.is_file():
            return str(cand)
        if cand.is_dir():
            fs = sorted(p for p in cand.iterdir() if p.suffix.lower() in (".mp3", ".wav", ".m4a", ".ogg", ".flac"))
            if fs:
                return str(fs[0])
    return None


def caption_chunks(words, max_chars):
    """Split a shot's words into one-line phrases at punctuation or the char limit."""
    chunks, cur, n = [], [], 0
    for w in words:
        add = len(w["text"]) + (1 if cur else 0)
        if cur and n + add > max_chars:
            chunks.append(cur); cur, n = [], 0; add = len(w["text"])
        cur.append(w); n += add
        if w["text"][-1:] in ".?!;:" or (w["text"][-1:] == "," and n > max_chars * 0.45):
            chunks.append(cur); cur, n = [], 0
    if cur:
        chunks.append(cur)
    return chunks


def srt_ts(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def build(pd, cfg):
    s = load_script(pd)
    st = style_cfg(cfg, s)
    words = read_json(pd / "audio" / "words.json")
    adur = ffprobe_duration(pd / "audio" / "narration.wav")
    shots = s["shots"]
    # token ranges per shot
    idx, ranges = 0, []
    for sh in shots:
        n = len((sh.get("say") or "").split())
        ranges.append((idx, idx + n))
        idx += n
    if idx != len(words):
        die(f"script has {idx} narration tokens but words.json has {len(words)}: re-run voice.py render --force")
    # cut points in source audio
    cuts = []
    for k, (a, b) in enumerate(ranges):
        if a == b:
            cuts.append(None)
            continue
        if a == 0:
            cuts.append(0.0)
        else:
            prev_end = words[a - 1]["end"]
            cuts.append(round((prev_end + words[a]["start"]) / 2, 3))
    out, segs, t = [], [], 0.0
    word_out = [None] * len(words)
    spoken = [k for k, c in enumerate(cuts) if c is not None]
    for k, sh in enumerate(shots):
        hold = float(sh.get("hold", 0) or 0)
        a, b = ranges[k]
        start = t
        if cuts[k] is None:
            seg = 0.0
        else:
            nxt = next((cuts[j] for j in spoken if j > k), None)
            src_end = nxt if nxt is not None else adur
            seg = src_end - cuts[k]
            segs.append({"src_start": cuts[k], "src_end": round(src_end, 3), "out_start": round(start + hold, 3)})
            for i in range(a, b):
                word_out[i] = {"text": words[i]["text"],
                               "start": round(words[i]["start"] - cuts[k] + start + hold, 3),
                               "end": round(words[i]["end"] - cuts[k] + start + hold, 3), "shot": sh["id"]}
        dur = hold + seg
        if k == len(shots) - 1:
            dur += TAIL
        t = start + dur
        out.append({"id": sh["id"], "chapter": sh["chapter"], "kind": sh.get("kind", "image"),
                    "start": round(start, 3), "end": round(t, 3), "dur": round(dur, 3),
                    "image": shot_image_id(sh), "move": sh.get("move") or ("hold" if sh.get("kind") == "board" else "push_in"),
                    "fx": sh.get("fx", []), "transition": sh.get("transition") or ("dissolve" if sh.get("kind") == "title" else "cut"),
                    "lower_third": sh.get("lower_third"), "badge": sh.get("badge"), "board": sh.get("board"),
                    "title": sh.get("title"), "clip_speed": sh.get("clip_speed"), "focus": sh.get("focus"),
                    "first_word": a if a < b else None})
    total = round(t, 3)
    # captions
    cs = st["caption_style"]
    caps_on = s.get("captions", st["captions"])
    caps = []
    for k, sh in enumerate(shots):
        a, b = ranges[k]
        if a == b:
            continue
        emph = {norm_word(e) for e in sh.get("emph", [])}
        ws = [word_out[i] for i in range(a, b)]
        for ch in caption_chunks(ws, cs["max_chars"]):
            caps.append({"start": ch[0]["start"], "end": ch[-1]["end"],
                         "words": [{"text": w["text"], "emph": norm_word(w["text"]) in emph} for w in ch]})
    for i in range(len(caps)):
        nxt = caps[i + 1]["start"] if i + 1 < len(caps) else total
        caps[i]["end"] = round(min(nxt, caps[i]["end"] + 0.6), 3)
    # sfx
    sfx, missing = [], set()
    for k, sh in enumerate(shots):
        a, b = ranges[k]
        for x in sh.get("sfx", []):
            p = find_sfx(cfg, x["name"])
            if not p:
                missing.add(x["name"]); continue
            at = out[k]["start"] + float(x.get("offset", 0))
            if x.get("word"):
                hit = next((word_out[i]["start"] for i in range(a, b) if norm_word(word_out[i]["text"]) == norm_word(x["word"])), None)
                at = (hit if hit is not None else at) + float(x.get("offset", 0))
            sfx.append({"file": p, "at": round(max(0, at), 3), "db": x.get("db", cfg["audio"]["sfx_db"])})
        if sh.get("transition") in ("dissolve", "dip") or sh.get("kind") == "title":
            p = find_sfx(cfg, "whoosh")
            if p and k > 0:
                sfx.append({"file": p, "at": round(max(0, out[k]["start"] - 0.25), 3), "db": cfg["audio"]["sfx_db"] - 4})
    # music + ambience lanes
    music, cur, cur_from = [], None, 0.0
    base = (s.get("music") or {})
    cur = find_music(cfg, pd, base.get("file") or base.get("mood")) if base else None
    for k, sh in enumerate(shots):
        if "music" in sh:
            if cur:
                music.append({"file": cur, "start": cur_from, "end": out[k]["start"]})
            if sh["music"] == "stinger":
                p = find_sfx(cfg, "stinger-01")
                if p:
                    sfx.append({"file": p, "at": out[k]["start"], "db": -6})
                continue
            cur, cur_from = find_music(cfg, pd, sh["music"]), out[k]["start"]
    if cur:
        music.append({"file": cur, "start": cur_from, "end": total})
    amb, cur, cur_from = [], None, 0.0
    for k, sh in enumerate(shots):
        if "ambience" in sh:
            if cur:
                amb.append({"file": cur, "start": cur_from, "end": out[k]["start"]})
            cur, cur_from = (find_sfx(cfg, sh["ambience"]) if sh["ambience"] not in ("none", "stop") else None), out[k]["start"]
    if cur:
        amb.append({"file": cur, "start": cur_from, "end": total})
    tl = {"fps": cfg["video"]["fps"], "duration": total, "style": s["style"], "captions_on": bool(caps_on),
          "shots": out, "captions": caps, "sfx": sorted(sfx, key=lambda x: x["at"]), "music": music, "ambience": amb,
          "audio_segments": segs, "words": [w for w in word_out if w]}
    write_json(pd / "build" / "timeline.json", tl)
    # SRT (always: upload it as subtitles even when captions are not burned in)
    (pd / "final").mkdir(exist_ok=True)
    srt = []
    for n, c in enumerate(caps, 1):
        srt += [str(n), f"{srt_ts(c['start'])} --> {srt_ts(c['end'])}", " ".join(w["text"] for w in c["words"]), ""]
    (pd / "final" / "captions.srt").write_text("\n".join(srt))
    durs = [x["dur"] for x in out]
    longest = max(out, key=lambda x: x["dur"])
    print(f"timeline {total/60:.2f} min · {len(out)} shots · median {statistics.median(durs):.2f}s "
          f"(style {st['median_shot_sec']}s) · longest {longest['id']} {longest['dur']:.1f}s")
    print(f"captions {'burned in' if caps_on else 'SRT only'}: {len(caps)} · sfx {len(sfx)} · music {[m['file'].split('/')[-1] for m in music] or 'none'}"
          f" · ambience {len(amb)}")
    over = [x["id"] for x in out if x["dur"] > cfg["shots"]["max_sec"] and x["kind"] != "board"]
    if over:
        print(f"WARN: shots over {cfg['shots']['max_sec']}s: {over} - split them in script.json")
    if missing:
        print(f"WARN: sfx files not found: {sorted(missing)}")
    if not music and base:
        print("WARN: no music file found for", base, "- the video will be voice + sfx only")
    return tl


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    a = ap.parse_args()
    build(project_dir(a.slug), load_cfg())


if __name__ == "__main__":
    main()
