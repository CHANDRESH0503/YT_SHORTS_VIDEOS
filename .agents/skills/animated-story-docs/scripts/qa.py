"""Automatic QA of the final render → qa/qa.json, qa/contact.jpg (one frame every 10 s).

  python3 qa.py <slug> [--preview]

FAIL: wrong size/fps, duration off the timeline by > 0.5 s, loudness off target by > 1.5 LU, true peak > -1 dBTP,
      a missing still rendered as a placeholder.
WARN: black stretches, frozen stretches > 3 s, shots longer than the max, median shot far from the style's.
"""
from __future__ import annotations

import argparse
import json
import re
import statistics
import subprocess

from common import load_cfg, load_script, project_dir, read_json, style_cfg, write_json


def probe(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                        "stream=width,height,r_frame_rate:format=duration", "-of", "json", str(p)], capture_output=True, text=True)
    j = json.loads(r.stdout)
    s = j["streams"][0]
    n, d = s["r_frame_rate"].split("/")
    return s["width"], s["height"], float(n) / float(d), float(j["format"]["duration"])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--preview", action="store_true")
    a = ap.parse_args()
    cfg = load_cfg()
    pd = project_dir(a.slug)
    s = load_script(pd)
    st = style_cfg(cfg, s)
    tl = read_json(pd / "build" / "timeline.json")
    final = pd / "final" / (f"{pd.name}_preview.mp4" if a.preview else f"{pd.name}.mp4")
    fails, warns, info = [], [], {}
    if not final.exists():
        print(f"FAIL: {final} missing")
        raise SystemExit(1)
    w, h, fps, dur = probe(final)
    info.update(size=f"{w}x{h}", fps=fps, duration=round(dur, 2))
    V = cfg["video"]
    if not a.preview and (w, h) != (V["width"], V["height"]):
        fails.append(f"size {w}x{h}, expected {V['width']}x{V['height']}")
    if not a.preview and abs(fps - V["fps"]) > 0.01:
        fails.append(f"fps {fps}")
    if abs(dur - tl["duration"]) > 0.5:
        fails.append(f"duration {dur:.2f}s vs timeline {tl['duration']:.2f}s")
    # loudness
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(final), "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    m_i = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    m_tp = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r.stderr)
    if m_i:
        lufs = float(m_i[-1]); info["lufs"] = lufs
        if abs(lufs - cfg["audio"]["target_lufs"]) > 1.5:
            fails.append(f"loudness {lufs} LUFS (target {cfg['audio']['target_lufs']})")
    if m_tp:
        tp = float(m_tp[-1]); info["true_peak"] = tp
        if tp > -0.9:
            fails.append(f"true peak {tp} dBTP")
    # black + frozen stretches
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(final), "-an", "-vf",
                        "scale=320:-2,blackdetect=d=0.5:pix_th=0.08,freezedetect=n=-55dB:d=3", "-f", "null", "-"],
                       capture_output=True, text=True)
    blacks = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", r.stderr)
    freezes = re.findall(r"freeze_start: ([\d.]+)", r.stderr)
    if blacks:
        warns.append("black: " + ", ".join(f"{float(x):.1f}-{float(y):.1f}s" for x, y in blacks[:8]))
    if freezes:
        warns.append(f"frozen ≥3 s at: {', '.join(f'{float(x):.1f}s' for x in freezes[:10])} (a held clip frame or a 'hold' move)")
    # shots
    durs = [x["dur"] for x in tl["shots"]]
    med = statistics.median(durs)
    info.update(shots=len(durs), median_shot=round(med, 2), longest=round(max(durs), 2))
    if abs(med - st["median_shot_sec"]) > 1.2:
        warns.append(f"median shot {med:.2f}s vs style {st['median_shot_sec']}s")
    long_ = [x["id"] for x in tl["shots"] if x["dur"] > cfg["shots"]["max_sec"] and x["kind"] != "board"]
    if long_:
        warns.append(f"shots over {cfg['shots']['max_sec']}s: {long_}")
    missing = sorted({x["image"] for x in tl["shots"] if x["kind"] in ("image", "clip")
                      and not (pd / "build" / "stills" / f"{x['image']}.png").exists()
                      and not (x["kind"] == "clip" and any((pd / "clips").glob(f"{x['id']}.*")))})
    if missing:
        (warns if a.preview else fails).append(f"placeholder stills rendered: {missing[:15]}")
    clips = [x for x in tl["shots"] if x["kind"] == "clip"]
    have = [x for x in clips if any((pd / "clips").glob(f"{x['id']}.*"))]
    info["i2v_clips"] = f"{len(have)}/{len(tl['shots'])} shots ({len(have) / max(1, len(tl['shots'])):.0%})"
    if len(have) / max(1, len(tl["shots"])) < cfg["i2v_share"]["min"]:
        warns.append(f"only {info['i2v_clips']} are real motion clips; the references animate nearly every shot")
    # contact sheet
    (pd / "qa").mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(final), "-vf", "fps=1/10,scale=384:-2,tile=6x6",
                    "-frames:v", "1", str(pd / "qa" / "contact.jpg")])
    res = {"pass": not fails, "fails": fails, "warns": warns, "info": info}
    write_json(pd / "qa" / ("qa_preview.json" if a.preview else "qa.json"), res)
    for f in fails:
        print("FAIL", f)
    for x in warns:
        print("WARN", x)
    print(info)
    print("QA PASS" if not fails else "QA FAIL", f"→ {pd / 'qa' / 'contact.jpg'}")
    raise SystemExit(0 if not fails else 1)


if __name__ == "__main__":
    main()
