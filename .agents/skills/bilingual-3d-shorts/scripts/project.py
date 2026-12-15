#!/usr/bin/env python3
"""Project lifecycle: init, plan (long-form outline.json), validate (beats.json), status.

  python3 project.py init "<one line idea>" [--slug my-slug]
  python3 project.py init "<one line idea>" --long [--minutes 9]   # 4-12 min long-form: also writes an outline.json skeleton
  python3 project.py plan <slug>        # long-form: check outline.json, write plan.md (+ chapters_<lang>.txt once voices exist)
  python3 project.py validate <slug>
  python3 project.py status <slug>
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re

from common import (ASSETS_DIR, CAMERA_MOVES, CLIP_EXTS, CODE_SOURCES, IMG_EXTS, LANGS, ROLES, SOURCES, die, end_card_sec, find_file, iter_shots,
                    fmt_cfg, is_long, load_beats, load_config, narration_text, project_dir, projects_dir, slugify)
from longform import check_long_beats, cmd_plan, outline_skeleton

SUBDIRS = ["keyframes", "clips", "audio/en", "audio/ta", "sfx", "final", "qa"]


def cmd_init(a):
    slug = a.slug or slugify(a.idea)
    p = projects_dir() / slug
    if p.exists():
        die(f"project already exists: {p}")
    cfg = load_config()
    if a.long and not cfg["long_form"]["duration"]["min"] <= a.minutes * 60 <= cfg["long_form"]["duration"]["max"]:
        die(f"--minutes {a.minutes}: long-form runs {cfg['long_form']['duration']['min'] // 60}-{cfg['long_form']['duration']['max'] // 60} min")
    for d in SUBDIRS:
        (p / d).mkdir(parents=True, exist_ok=True)
    out = ("English + Tamil 9:16 Shorts, 35-90s each (90 s hard cap)" if not a.long else
           f"English + Tamil long-form videos, ~{a.minutes:g} min each (4-12 min, 16:9), planned in outline.json (references/long-form-playbook.md)")
    (p / "brief.md").write_text(
        f"# Brief\n\n- **One-line idea:** {a.idea}\n- **Created:** {dt.date.today().isoformat()}\n- **Outputs:** {out}\n")
    if a.long:
        (p / "outline.json").write_text(json.dumps(outline_skeleton(a.idea, a.minutes, cfg), indent=2, ensure_ascii=False) + "\n")
    print(json.dumps({"slug": slug, "dir": str(p), "format": "long" if a.long else "short"}))


# Narrative-style checks (script-playbook §2b). Markers are loose on purpose: they catch a beat with no "why" at all.
CAUSAL = {"en": r"\b(because|so|which means|that means|that's why|this is why|here's how|thanks to|until|which|means|why)\b",
          "ta": r"(ஏன்னா|ஏன்|அதனால|அதான்|அப்படின்னா|அதாவது|னால|அப்போ|ஆகவே|அதுக்கு)"}
ANALOGY = {"en": r"\b(like|imagine|think of|just as|the same way|as if)\b", "ta": r"(மாதிரி|போல|போன்ற|நினைச்சு பாருங்க)"}
STOP = set("the a an and but so it its is are of to in on at for that this with by be was it's you your".split())


def check_narrative(beats: dict, errs: list, warns: list) -> None:
    ex = beats.get("explainer")
    if not isinstance(ex, dict):
        errs.append("explainer {question, answer, chain, analogy, terms} missing - build the explanation spine first (script-playbook §2b)")
        return
    for k in ("question", "answer", "analogy"):
        if not str(ex.get(k, "")).strip():
            errs.append(f"explainer.{k} empty")
    chain = ex.get("chain") or []
    cmax = 12 if is_long(beats) else 7
    if not 3 <= len(chain) <= cmax:
        errs.append(f"explainer.chain has {len(chain)} steps (need 3-5 cause -> effect steps, up to 7 for a 70-90 s Short, 12 for long-form)")
    if not isinstance(ex.get("terms"), list):
        errs.append("explainer.terms must be a list (empty only if the narration uses no technical words)")
    if len(str(ex.get("answer", "")).split()) > 25:
        warns.append("explainer.answer is over 25 words - say the mechanism in one plain sentence")
    en_all = " ".join(b.get("narration", {}).get("en", "") for b in beats["beats"]).lower()
    for t in ex.get("terms") or []:
        term = (t.get("term") or "").strip()
        if not t.get("plain"):
            warns.append(f"explainer.terms '{term}': add its plain meaning")
        if term and term.lower() not in en_all:
            warns.append(f"explainer.terms '{term}' never said in the English narration")
    for lang in LANGS:
        whole = " ".join(b.get("narration", {}).get(lang, "") for b in beats["beats"])
        if not re.search(ANALOGY[lang], whole, re.I):
            warns.append(f"{lang}: no analogy in the narration - say explainer.analogy at the hardest step")
    for b in beats["beats"]:
        nar = b.get("narration", {})
        if b.get("role") in ("mechanism", "escalation", "twist"):
            for lang in LANGS:
                if nar.get(lang) and not re.search(CAUSAL[lang], nar[lang], re.I):
                    warns.append(f"{b['id']}.{lang}: states what happens but not why - add a causal link (§2b What -> Why -> So)")
        for sent in re.split(r"(?<=[.!?])\s+", nar.get("en", "")):
            if len(sent.split()) > 20:
                warns.append(f"{b['id']}.en: sentence over 20 words - split it so it can be spoken: '{sent[:40]}...'")
    if beats["beats"] and beats["beats"][-1].get("role") == "payoff":
        words = lambda x: {w for w in re.findall(r"[a-z']+", x.lower()) if len(w) > 3 and w not in STOP}
        pay = beats["beats"][-1].get("narration", {}).get("en", "")
        if len(words(pay) & words(str(ex.get("answer", "")))) < 2:
            warns.append("payoff does not restate explainer.answer - close the loop with the actual explanation")


# Narration flow (script-playbook §2d): one continuous spoken story, not a stack of separate cards.
BRIDGE = {"en": r"^(but|so|and|and so|that's|that|this|these|those|here's|now|then|which|because|except|yet|instead|still|"
                r"when|while|after|before|within|once|until|it|its|it's|they|their|there|the result|turns out|in fact|even|"
                r"meanwhile|plus|only|worse|better|the catch|the trick|the answer|the reason|why|how|what|seconds later|"
                r"minutes later|over|by)\b",
          "ta": r"^(ஆனா|அதனால|அதான்|அப்போ|இப்போ|அப்புறம்|அதுக்கு|அது|இது|இந்த|அந்த|ஏன்னா|ஏன்|எப்படி|என்ன|அப்படின்னா|"
                r"இதனால|அதாவது|இன்னும்|கொஞ்ச|சில|உடனே|அடுத்து|ஒரு)"}
# Stock signposts announce a turn instead of making one (script-playbook §2e.4): at most one per script.
SIGNPOSTS = {"en": [r"here'?s the (catch|twist|thing|kicker|problem|crazy part)", r"here'?s where it", r"then comes the",
                    r"to find out", r"but wait", r"and that'?s not all", r"it gets (better|worse|weirder|crazier)",
                    r"(this|that) is where it gets", r"here'?s what happen", r"plot twist", r"you won'?t believe"],
             "ta": [r"ஒரு திருப்பம்", r"இங்கதான் ட்விஸ்ட்", r"அதுமட்டுமில்ல", r"அடுத்து நடந்தது"]}
ACRONYM_OK = {"DNA", "RNA", "NASA", "WIFI", "LED", "GPS", "CPU", "USB", "UFO", "MRI", "CT", "UV", "TV", "AI", "ISRO", "LCD", "OK"}


def _sentences(text: str) -> list[str]:
    return [x for x in re.split(r"(?<=[.!?।])\s+", text.strip()) if x]


def check_hook(beats: dict, cfg: dict, errs: list, warns: list) -> None:
    """The first 2-4 seconds (script-playbook §2c): a short spoken hook, a matching on-screen hook title, a fast first cut."""
    hc = cfg.get("hook") or {}
    b1 = beats["beats"][0]
    for lang in LANGS:
        line = b1.get("narration", {}).get(lang, "")
        n = len(line.split())
        sec = len(line) / cfg["voice"][lang]["chars_per_sec"]
        if lang == "en" and n > hc.get("max_words", 9) + 3:
            errs.append(f"hook is {n} words - it must be <= {hc.get('max_words', 9)} so it lands inside the first {hc.get('max_sec', 3.0):g} s")
        elif lang == "en" and n > hc.get("max_words", 9):
            warns.append(f"hook is {n} words - aim <= {hc.get('max_words', 9)}")
        if sec > hc.get("max_sec", 3.0) + 0.6:
            errs.append(f"{lang}: hook takes ~{sec:.1f}s to say - it must finish by ~{hc.get('max_sec', 3.0)}s (cut words, §2c)")
        elif sec > hc.get("max_sec", 3.0):
            warns.append(f"{lang}: hook takes ~{sec:.1f}s to say - aim <= {hc.get('max_sec', 3.0)}s")
    low = b1.get("narration", {}).get("en", "").lower().lstrip()
    for bad in hc.get("banned_openers", []):
        if low.startswith(bad):
            errs.append(f"hook opens with '{bad}' - a warm-up phrase viewers scroll past; open on the claim or the question (§2c)")
    ht = beats.get("hook_text")
    if not ht and not hc.get("text_required", True):
        pass  # long-form: the cold open has no on-screen hook title (a title sting follows it instead)
    elif not isinstance(ht, dict) or not all(str(ht.get(l, "")).strip() for l in LANGS):
        errs.append("hook_text {en, ta} missing - the 3-6 word on-screen title shown from frame 0 for sound-off viewers (§2c)")
    else:
        for lang in LANGS:
            if len(ht[lang].split()) > hc.get("text_max_words", 6):
                warns.append(f"hook_text.{lang} is {len(ht[lang].split())} words - keep it <= {hc.get('text_max_words', 6)}, readable in one glance")
        if ht["en"].strip().lower().rstrip("!?.") == low.rstrip("!?."):
            warns.append("hook_text repeats the spoken hook word for word - make it add the stakes or the question (captions already show the words)")
    opts = beats.get("hook_options") or []
    if len(opts) < 3:
        warns.append("hook_options: write 3 candidate hooks (different formulas, §2c) and pick the strongest for B1")
    shots = b1.get("shots", [])
    if len(shots) < 2:
        warns.append(f"{b1['id']}: the hook beat has 1 shot - give it 2 so the first cut lands by ~1.5 s (pattern interrupt)")
    for s in shots:
        if s.get("overlay"):
            warns.append(f"{s['id']}: overlay in the hook beat collides with hook_text - timeline.py delays it until the title clears")


# Viewer interaction (script-playbook §2f): the video ends by asking viewers one specific question to answer in the comments.
GENERIC_ASK = [r"what do you think\??$", r"let (me|us) know (your thoughts|what you think)", r"smash", r"like and subscribe",
               r"\bsubscribe\b", r"hit the bell", r"^comment below[.!]?$", r"thoughts\?$"]


def check_comment_prompt(beats: dict, cfg: dict, errs: list, warns: list) -> None:
    """comment_prompt {en, ta}: spoken as the last sentence of the final beat and shown on the end card (§2f)."""
    cp = beats.get("comment_prompt")
    if not isinstance(cp, dict) or not all(str(cp.get(l, "")).strip() for l in LANGS):
        errs.append("comment_prompt {en, ta} missing - end by asking viewers one specific question to answer in the comments "
                    "(say it as the last sentence of the final beat; it also goes on the end card, script-playbook §2f)")
        return
    ccfg = cfg.get("comment_prompt") or {}
    last = beats["beats"][-1] if beats.get("beats") else {}
    flat = lambda x: " ".join(str(x).split()).rstrip()  # noqa: E731
    for lang in LANGS:
        ask, nar = flat(cp[lang]), flat(last.get("narration", {}).get(lang, ""))
        if not nar.endswith(ask):
            errs.append(f"{last.get('id', 'last beat')}.{lang}: narration must end with comment_prompt.{lang} word for word "
                        f"(the voice says the question after the payoff line): '{ask[:50]}'")
        if "?" not in ask:
            warns.append(f"comment_prompt.{lang} has no question mark - ask a real question viewers can answer in one comment")
    en = flat(cp["en"])
    n = len(en.split())
    if n > ccfg.get("max_words", 16):
        warns.append(f"comment_prompt.en is {n} words - keep it <= {ccfg.get('max_words', 16)} (about 2-3 s spoken)")
    low = en.lower()
    for pat in GENERIC_ASK:
        if re.search(pat, low):
            warns.append(f"comment_prompt.en sounds generic ('{en[:40]}') - ask something only this video raises: an A-or-B pick, "
                         "'which one would you…', 'have you ever…', or the next topic to explain")
            break
    words = lambda x: {w for w in re.findall(r"[a-z']+", x.lower()) if len(w) > 3 and w not in STOP}  # noqa: E731
    body = " ".join(b.get("narration", {}).get("en", "") for b in beats["beats"]).replace(cp["en"], " ")
    if not words(en) & words(body):
        warns.append("comment_prompt.en shares no word with the story - tie the question to this video's topic")


def check_flow(beats: dict, cfg: dict, errs: list, warns: list) -> None:
    """Narration must read as one continuous story when spoken end to end (script-playbook §2d)."""
    fc = cfg.get("flow") or {}
    bl = beats["beats"]
    min_w = fc.get("min_sentence_words", 4)
    for lang in LANGS:
        for i, b in enumerate(bl):
            nar = " ".join(b.get("narration", {}).get(lang, "").split())
            if not nar:
                continue
            prev = bl[i - 1].get("narration", {}).get(lang, "").rstrip() if i > 0 else ""
            # A beat is linked when it opens on cause/contrast, picks up a word from the last beat (§2e.3) or answers its question.
            tok = lambda x: {w.strip(".,!?:;'\"…—") for w in x.lower().split() if len(w) > 3}  # noqa: E731
            carried = tok(prev) & tok(" ".join(nar.split()[:8]))
            if i > 0 and not re.search(BRIDGE[lang], nar, re.I) and not carried - STOP and not prev.endswith(("?", ":", "…", "—")):
                warns.append(f"{b['id']}.{lang}: starts cold after {bl[i - 1]['id']} ('{nar[:30]}...') - make it follow from the last "
                             f"beat (so/because/but, or pick up the thing it ended on), not a stock phrase (§2d, §2e)")
            first = lambda x: (x.lower().split() or [""])[0].strip(".,!?:;'\"…—")  # noqa: E731 (\w splits Tamil vowel signs)
            if i > 0 and prev and first(nar) == first(prev) and first(nar) not in ("the", "a"):
                warns.append(f"{b['id']}.{lang}: opens with '{first(nar)}' like {bl[i - 1]['id']} - vary the openers (§2e.6)")
            sents = _sentences(nar)
            if lang == "en" and i > 0:
                frags = [x for x in sents if len(x.split()) < min_w and not x.endswith("?")]
                if frags:
                    warns.append(f"{b['id']}.en: fragment(s) {frags} - fold them into the sentence before with a comma or 'and' (§2d)")
                if len(sents) >= 3 and len(nar.split()) / len(sents) < 7:
                    warns.append(f"{b['id']}.en: {len(sents)} short sentences in one beat - it will sound stop-start; join them (§2d)")
            caps = [w for w in re.findall(r"\b[A-Z]{3,}\b", nar) if w not in ACRONYM_OK]
            if caps:
                warns.append(f"{b['id']}.{lang}: ALL-CAPS {caps} - the voice may spell it out or jump in volume; write it in lower case (§2d)")
            if re.search(r"\(|\)|\[|/|&|\.\.\.(?!$)", nar):
                warns.append(f"{b['id']}.{lang}: brackets, slashes, '&' or mid-line '...' read badly aloud - rewrite as spoken words (§2d)")
    for lang in LANGS:
        hits = [(b["id"], m.group(0)) for b in bl for pat in SIGNPOSTS[lang]
                for m in re.finditer(pat, b.get("narration", {}).get(lang, ""), re.I)]
        if len(hits) > 1:
            warns.append(f"{lang}: {len(hits)} stock signposts {hits} - keep at most one; say the turn itself instead (§2e.4)")
    pays = [b for b in bl if b.get("role") == "payoff"]
    ans = {w for w in re.findall(r"[a-z']+", str((beats.get("explainer") or {}).get("answer", "")).lower()) if len(w) > 3 and w not in STOP}
    if len(pays) > 1 and ans:
        early = [b["id"] for b in pays[:-1] if len(ans & set(re.findall(r"[a-z']+", b["narration"].get("en", "").lower()))) >= 2]
        if early:
            warns.append(f"the answer already lands in {early} and again in {pays[-1]['id']} - one payoff, said once; use the last beat "
                         f"for the hook echo and the closing image (§2e.7)")
    # re-hooks: Shorts over ~45 s need a fresh question or turn at least every rehook_every_sec seconds
    every = (cfg.get("hook") or {}).get("rehook_every_sec", 15)
    cps = cfg["voice"]["en"]["chars_per_sec"]
    t, last = cfg["video"]["preroll_sec"], 0.0
    for b in bl:
        nar = b.get("narration", {}).get("en", "")
        if b.get("role") in ("hook", "twist", "escalation", "payoff") or "?" in nar or re.search(r"\b(but|yet|until|instead|except)\b", nar, re.I):
            if t - last > every + 3:
                warns.append(f"no re-hook between ~{last:.0f}s and ~{t:.0f}s - add a twist or a question that comes out of "
                             f"the story roughly every {every}s (§2c)")
            last = t
        t += len(nar) / cps


OVERLAY_KINDS = ("number", "icon", "label", "counter", "gauge", "compare", "scale", "pin")


def check_overlay(s: dict, ov: dict, errs: list, warns: list) -> None:
    """Fields per overlay kind (style-guide §Overlays). Infographics: counter / gauge / compare / scale / pin."""
    k, sid = ov.get("kind"), s["id"]
    if k not in OVERLAY_KINDS:
        errs.append(f"{sid}: overlay.kind must be one of {OVERLAY_KINDS}")
        return
    num = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)  # noqa: E731
    both = lambda v: isinstance(v, dict) and all(v.get(l) for l in LANGS)    # noqa: E731
    if k == "counter" and not (num(ov.get("to")) and num(ov.get("from", 0))):
        errs.append(f"{sid}: counter overlay needs numeric 'to' (and optional 'from', 'decimals', 'unit' {{en, ta}})")
    if k == "gauge" and not (num(ov.get("value")) and num(ov.get("max", 100)) and ov.get("max", 100) > 0):
        errs.append(f"{sid}: gauge overlay needs numeric 'value' and 'max' > 0")
    if k == "compare":
        items = ov.get("items") or []
        if not 2 <= len(items) <= 3 or not all(num(i.get("value")) and both(i.get("label")) for i in items):
            errs.append(f"{sid}: compare overlay needs 2-3 items [{{label: {{en, ta}}, value}}]")
    if k in ("scale", "pin", "label") and not both(ov.get("text")):
        errs.append(f"{sid}: {k} overlay needs text {{en, ta}}")
    if k == "pin":
        if not ov.get("pin"):
            errs.append(f"{sid}: pin overlay needs 'pin' = the id passed to pin() in shots.js")
        if s.get("source") != "code3d":
            warns.append(f"{sid}: pin overlays track 3D points from code-rendered clips; a nano still has none (use 'at': [x, y] 0..1)")
    for key in ("unit", "label", "prefix"):
        if isinstance(ov.get(key), str) and k in ("counter", "gauge", "compare") and key != "prefix" and ov[key] and not ov[key].isascii():
            warns.append(f"{sid}: overlay {key} looks language-specific - give it as {{en, ta}}")


def check_fx(s: dict, errs: list) -> None:
    """Shot film fx (core/film.js): event_sec, ramp {at_sec, slow, len_sec}, focus_pull {at_sec, from_m, to_m, len_sec}."""
    for key in ("ramp", "focus_pull"):
        v = s.get(key)
        if v is None:
            continue
        if s.get("source") != "code3d":
            errs.append(f"{s['id']}: {key} only works on code3d shots (anim shots stage slow motion in their own shot code)")
        if not isinstance(v, dict):
            errs.append(f"{s['id']}: {key} must be an object")
            continue
        at = v.get("at_sec", s.get("event_sec"))
        if at is not None and not 0.2 <= at <= 4.8:
            errs.append(f"{s['id']}: {key}.at_sec {at} must be inside the 5 s slot (0.2-4.8)")
    r = s.get("ramp") or {}
    if r and not 0.1 <= r.get("slow", 0.35) <= 1:
        errs.append(f"{s['id']}: ramp.slow must be 0.1-1 (0.35 = about 3x slow motion)")
    fp = s.get("focus_pull") or {}
    if fp and not (fp.get("from_m", 0) > 0 and fp.get("to_m", 0) > 0):
        errs.append(f"{s['id']}: focus_pull needs from_m and to_m (metres, > 0)")


def check_sound(beats: dict, cfg: dict, errs: list, warns: list) -> None:
    """Sound design density (style-guide §Sound): layered foley per mechanism beat, ambience beds, music cues."""
    bl = beats["beats"]
    ids = {b["id"] for b in bl}
    n_fx = 0
    for b in bl:
        k = sum(len(s.get("sfx") or []) for s in b.get("shots", []))
        n_fx += k
        if b.get("role") == "mechanism" and k == 1:
            warns.append(f"{b['id']}: one foley sound - layer 2-3 per mechanism beat (the action + a texture/whoosh + a tail)")
    cps = cfg["voice"]["en"]["chars_per_sec"]
    est = len(" ".join(b["narration"]["en"] for b in bl)) / cps
    if n_fx < est / 5:
        warns.append(f"{n_fx} foley sounds for ~{est:.0f}s - aim for at least one every ~5 s on top of the automatic whooshes/pops")
    amb = ASSETS_DIR / "sfx" / "ambience"
    names = {f.stem for f in amb.glob("*")} if amb.exists() else set()
    used = [beats.get("ambience")] + [b.get("ambience") for b in bl]
    if not any(used):
        warns.append(f"no ambience bed - set top-level 'ambience' (or per beat) to one of {sorted(names)} or 'none'")
    for n in used:
        if n and n != "none" and n not in names:
            warns.append(f"ambience '{n}' not in assets/sfx/ambience/ ({sorted(names)})")
    for c in beats.get("music_cues") or []:
        if c.get("at_beat") not in ids:
            errs.append(f"music_cues: at_beat '{c.get('at_beat')}' is not a beat id")
        if c.get("mode", "switch") not in ("switch", "drop", "stinger"):
            errs.append("music_cues: mode must be switch | drop | stinger")
        if c.get("mode", "switch") == "switch" and not (c.get("mood") or c.get("file")):
            errs.append(f"music_cues: switch at {c.get('at_beat')} needs a mood or file")


def check_numbers(beats: dict, warns: list) -> None:
    """Every number the narration states should be on screen; numbers are what infographics are for."""
    info = ("counter", "gauge", "compare", "scale")
    nums = [m for b in beats["beats"] for m in re.findall(r"\b\d[\d,.]*\b", b["narration"]["en"])]
    kinds = [s["overlay"]["kind"] for b in beats["beats"] for s in b.get("shots", []) if s.get("overlay")]
    n_info = sum(k in info for k in kinds)
    if len(nums) >= 2 and n_info < 2:
        warns.append(f"narration states {len(nums)} numbers ({', '.join(nums[:5])}) but only {n_info} infographic overlay(s) - "
                     "show numbers as counter / gauge / compare / scale (style-guide §Overlays)")
    if len(kinds) > (40 if is_long(beats) else 8):
        warns.append(f"{len(kinds)} overlays - keep it to 4-8 so each one lands")


def check_retention(beats: dict, cfg: dict, errs: list, warns: list) -> None:
    """Retention format (script-playbook §2c), audio (music_mood, foley) and one colour grade per video."""
    bl = beats["beats"]
    hook = bl[0].get("narration", {}).get("en", "")
    check_hook(beats, cfg, errs, warns)
    s1 = bl[0]["shots"][0] if bl[0].get("shots") else {}
    if s1 and (not s1.get("hero") or s1.get("camera_move") == "static_drift"):
        warns.append(f"{s1.get('id')}: the cold-open shot should be a moving hero shot (hero: true, not static_drift)")
    for b in bl:
        if b.get("role") == "mechanism" and not any(s.get("sfx") for s in b.get("shots", [])):
            warns.append(f"{b['id']}: mechanism beat has no close-up sound moment (add a shot 'sfx': [{{name, trigger}}])")
    words = lambda x: {w for w in re.findall(r"[a-z']+", x.lower()) if len(w) > 3 and w not in STOP}  # noqa: E731
    if len(bl) > 1 and not words(hook) & words(bl[-1].get("narration", {}).get("en", "")):
        warns.append("payoff shares no key word with the hook - make the ending loop back into the opening line")
    music_dir = ASSETS_DIR / "music"
    mood = beats.get("music_mood")
    moods = sorted(d.name for d in music_dir.iterdir() if d.is_dir()) if music_dir.exists() else []
    if not mood:
        warns.append(f"music_mood missing - pick one of {moods} (or 'none')")
    elif mood != "none" and mood not in moods:
        errs.append(f"music_mood '{mood}' is not a folder in assets/music/ ({moods})")
    elif mood != "none" and not any(f.suffix.lower() in (".mp3", ".wav", ".m4a", ".aac") for f in (music_dir / mood).iterdir()):
        warns.append(f"assets/music/{mood}/ is empty - the video will have no music (assets/DOWNLOADS.md)")
    foley = {f.stem for f in (ASSETS_DIR / "sfx" / "foley").glob("*")} if (ASSETS_DIR / "sfx" / "foley").exists() else set()
    for b in bl:
        for s in b.get("shots", []):
            for fx in s.get("sfx") or []:
                if not fx.get("name"):
                    errs.append(f"{s['id']}: sfx entry needs a name")
                elif fx["name"] not in foley:
                    warns.append(f"{s['id']}: foley '{fx['name']}' not in assets/sfx/foley/ - it will be skipped")
                for lang in LANGS:
                    trig = (fx.get("trigger") or {}).get(lang)
                    if trig and trig.lower() not in b["narration"][lang].lower():
                        warns.append(f"{s['id']}: sfx trigger '{trig}' not found in {b['id']} narration.{lang}")
    vp = beats.get("visual_plan") or {}
    if any(s.get("source") == "anim" for b in bl for s in b.get("shots", [])):
        cast = beats.get("cast") or {}
        if not cast.get("hero"):
            warns.append("anim shots but no cast.hero - add cast {hero: {skin, shirt, pants, hair, iris}} so every shot draws the same person")
        for who, look in cast.items():
            bad = set(look) - {"skin", "shirt", "pants", "shoes", "hair", "iris", "face", "scale"}
            if bad:
                errs.append(f"cast.{who}: unknown keys {sorted(bad)}")
    g = vp.get("grade")
    if g and g not in (cfg.get("grade_presets") or {}):
        errs.append(f"visual_plan.grade '{g}' not in config.grade_presets ({', '.join(cfg.get('grade_presets') or {})})")


def validate(beats: dict, cfg: dict, outline: dict | None = None) -> tuple[list[str], list[str], dict]:
    errs, warns = [], []
    cfg = fmt_cfg(cfg, beats)  # long-form limits when beats.format == "long" (config.long_form)
    long_ = is_long(beats)
    ov_ = cfg.get("long_form", {}).get("overrides", {}) if long_ else {}
    for k in ("slug", "title", "style_preset", "assets", "beats"):
        if k not in beats:
            errs.append(f"missing top-level key '{k}'")
    if errs:
        return errs, warns, {}
    if beats["style_preset"] not in cfg["style_presets"]:
        errs.append(f"style_preset '{beats['style_preset']}' not in config.style_presets")
    asset_ids = {x["id"] for x in beats["assets"]}
    for x in beats["assets"]:
        if not x.get("description"):
            errs.append(f"asset {x.get('id')} has no description")
    n_beats = len(beats["beats"])
    lo_b, hi_b = ov_.get("beats_range", (5, 14))
    if not lo_b <= n_beats <= hi_b:
        warns.append(f"{n_beats} beats (aim 6-9 for ~45 s, up to 12-14 for 80-90 s; long-form {lo_b}-{hi_b})")
    roles = [b.get("role") for b in beats["beats"]]
    if roles[0] != "hook":
        errs.append("first beat must have role 'hook'")
    if roles[-1] != "payoff":
        errs.append("last beat must have role 'payoff'")
    if "twist" not in roles:
        warns.append("no 'twist' beat - curiosity loop will feel flat")
    check_narrative(beats, errs, warns)
    check_flow(beats, cfg, errs, warns)
    check_comment_prompt(beats, cfg, errs, warns)
    seen, n_shots, heroes, n_code, n_anim = set(), 0, 0, 0, 0
    for b in beats["beats"]:
        if b.get("role") not in ROLES:
            errs.append(f"{b['id']}: role must be one of {ROLES}")
        for lang in LANGS:
            if not b.get("narration", {}).get(lang, "").strip():
                errs.append(f"{b['id']}: narration.{lang} empty")
        max_sh = cfg["long_form"]["max_shots_per_beat"] if long_ else 3
        if not 1 <= len(b.get("shots", [])) <= max_sh:
            errs.append(f"{b['id']}: needs 1-{max_sh} shots")
        for s in b.get("shots", []):
            n_shots += 1
            if s["id"] in seen:
                errs.append(f"duplicate shot id {s['id']}")
            seen.add(s["id"])
            if s.get("camera_move") not in CAMERA_MOVES:
                errs.append(f"{s['id']}: camera_move must be one of {CAMERA_MOVES}")
            if not s.get("scene"):
                errs.append(f"{s['id']}: scene description empty")
            for r in s.get("asset_refs", []):
                if r not in asset_ids:
                    errs.append(f"{s['id']}: unknown asset_ref '{r}'")
            heroes += bool(s.get("hero"))
            src = s.get("source")
            if src == "faceless":
                errs.append(f"{s['id']}: source 'faceless' was removed - use 'anim' (code-animation-direction engine, anim.py)")
            elif src not in SOURCES:
                errs.append(f"{s['id']}: source must be one of {SOURCES} (decide per references/visual-source-decision.md)")
            elif not s.get("source_reason"):
                warns.append(f"{s['id']}: add a short source_reason")
            check_fx(s, errs)
            n_code += src == "code3d"
            n_anim += src == "anim"
            ov = s.get("overlay")
            if ov:
                check_overlay(s, ov, errs, warns)
                for lang in LANGS:
                    trig = (ov.get("trigger") or {}).get(lang)
                    if trig and trig.lower() not in b["narration"][lang].lower():
                        warns.append(f"{s['id']}: overlay trigger '{trig}' not found in {b['id']} narration.{lang}")
    vp = beats.get("visual_plan")
    if not vp or vp.get("mode") not in (*SOURCES, "hybrid") or not vp.get("reason"):
        errs.append("visual_plan {mode: code3d|nano|anim|hybrid, reason} missing - decide per references/visual-source-decision.md")
    elif n_shots:
        n_nano = n_shots - n_code - n_anim
        counts = {"code3d": n_code, "nano": n_nano, "anim": n_anim}
        used = [k for k, v in counts.items() if v]
        expect = used[0] if len(used) == 1 else "hybrid"
        top = max(counts, key=counts.get)
        if vp["mode"] != expect and not (vp["mode"] == top and counts[top] / n_shots >= 0.7):
            warns.append(f"visual_plan.mode is '{vp['mode']}' but shots are code3d {n_code} / nano {n_nano} / anim {n_anim}")
        if 0 < n_code <= 2:
            warns.append(f"only {n_code} code3d shot(s) - building a 3D rig for so few is rarely worth it")
        if 0 < n_anim <= 2:
            warns.append(f"only {n_anim} anim shot(s) - building an art kit for so few is rarely worth it")
        if vp.get("faceless_style"):
            warns.append("visual_plan.faceless_style is obsolete (faceless-shorts was removed) - drop it")
    check_retention(beats, cfg, errs, warns)
    check_sound(beats, cfg, errs, warns)
    check_numbers(beats, warns)

    stats = {"beats": n_beats, "shots": n_shots, "hero_shots": heroes, "code3d_shots": n_code, "anim_shots": n_anim, "nano_shots": n_shots - n_code - n_anim}
    for lang in LANGS:
        text, _ = narration_text(beats, lang)
        cps = cfg["voice"][lang]["chars_per_sec"]
        est = len(text) / cps + cfg["video"]["preroll_sec"] + cfg["video"]["tail_sec"] + end_card_sec(cfg)
        stats[lang] = {"chars": len(text), "words": len(text.split()), "est_sec": round(est, 1)}
        lo, hi = cfg["duration"]["min"], cfg["duration"]["max"]
        if not lo <= est <= hi:
            errs.append(f"{lang}: estimated {est:.1f}s outside {lo}-{hi}s - tighten/expand script")
    vo = stats["en"]["est_sec"] - end_card_sec(cfg)
    lo_s, hi_s = max(12, round(vo / max(3.0, cfg["video"]["max_shot_sec"] * 0.75))), round(vo / 2.0) + 2
    if not lo_s <= n_shots <= hi_s:
        warns.append(f"{n_shots} shots for ~{vo:.0f}s of narration (aim {lo_s}-{hi_s}, a new picture every 2-3s)")
    if not 3 <= heroes <= max(10, n_shots // 2.5):
        warns.append(f"{heroes} hero shots (aim 5-8, ~1 in 3 for longer Shorts)")
    ew = stats["en"]["words"]
    wmin, wmax = cfg["words"]["en"]["min"], cfg["words"]["en"]["max"]
    if not wmin <= ew <= wmax:
        warns.append(f"en: {ew} words (aim {wmin}-{wmax})")
    stats["total_chars"] = stats["en"]["chars"] + stats["ta"]["chars"]
    if long_:
        check_long_beats(beats, outline, cfg, stats, errs, warns)
    return errs, warns, stats


def cmd_validate(a):
    p = project_dir(a.slug)
    cfg = load_config()
    beats = load_beats(p)
    outline = json.loads((p / "outline.json").read_text()) if (p / "outline.json").exists() else None
    errs, warns, stats = validate(beats, cfg, outline)
    for lang in LANGS:
        if stats:
            text, _ = narration_text(beats, lang)
            ex = beats.get("explainer") or {}
            spine = ""
            if lang == "en" and ex:
                spine = (f"[EXPLAINER] Q: {ex.get('question', '')}\nA: {ex.get('answer', '')}\n"
                         f"Chain: {' -> '.join(ex.get('chain') or [])}\nAnalogy: {ex.get('analogy', '')}\n"
                         + "".join(f"Term: {t.get('term')} = {t.get('plain')}\n" for t in ex.get("terms") or []) + "\n")
            card = lambda b: f"\n=== {b['chapter_card'][lang]} ===\n" if (b.get("chapter_card") or {}).get(lang) else ""  # noqa: E731
            (p / f"script_{lang}.txt").write_text(spine +
                "\n\n".join(f"{card(b)}[{b['id']} · {b['role']}] {b['narration'][lang]}" for b in beats["beats"]) + "\n")
    print(json.dumps({"ok": not errs, "errors": errs, "warnings": warns, "stats": stats}, ensure_ascii=False, indent=2))
    if errs:
        raise SystemExit(2)


def cmd_status(a):
    p = project_dir(a.slug)
    out = {"dir": str(p), "outline.json": (p / "outline.json").exists(), "plan.md": (p / "plan.md").exists(),
           "beats.json": (p / "beats.json").exists()}
    if out["beats.json"]:
        beats = load_beats(p)
        shots = [s for _, s in iter_shots(beats)]
        out["keyframes"] = f"{sum(bool(find_file(p / 'keyframes', s['id'], IMG_EXTS)) for s in shots)}/{len(shots)}"
        out["nano_frames_missing"] = [s["id"] for s in shots if s.get("source") not in CODE_SOURCES and not find_file(p / "keyframes", s["id"], IMG_EXTS)]
        out["code3d_renders_missing"] = [s["id"] for s in shots if s.get("source") == "code3d" and not find_file(p / "clips", s["id"], CLIP_EXTS)]
        out["anim_renders_missing"] = [s["id"] for s in shots if s.get("source") == "anim" and not find_file(p / "clips", s["id"], CLIP_EXTS)]
        heroes = [s["id"] for s in shots if s.get("hero")]
        have = [s["id"] for s in shots if find_file(p / "clips", s["id"], CLIP_EXTS)]
        out["clips_present"] = have
        out["hero_clips_missing"] = [h for h in heroes if h not in have]
    for lang in LANGS:
        out[f"audio_{lang}"] = (p / "audio" / lang / "words.json").exists()
        out[f"timeline_{lang}"] = (p / f"timeline_{lang}.json").exists()
        out[f"final_{lang}"] = (p / "final" / f"{a.slug}_{lang}.mp4").exists()
    print(json.dumps(out, indent=2))


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    i = sub.add_parser("init"); i.add_argument("idea"); i.add_argument("--slug")
    i.add_argument("--long", action="store_true", help="4-12 min long-form video (references/long-form-playbook.md)")
    i.add_argument("--minutes", type=float, default=9.0)
    pl = sub.add_parser("plan"); pl.add_argument("slug")
    v = sub.add_parser("validate"); v.add_argument("slug")
    s = sub.add_parser("status"); s.add_argument("slug")
    a = ap.parse_args()
    {"init": cmd_init, "plan": cmd_plan, "validate": cmd_validate, "status": cmd_status}[a.cmd](a)


if __name__ == "__main__":
    main()
