"""Write the prompt sheets the user pastes into the free tools (never calls an image or video API).

  python3 prompts.py <slug>            images/IMAGE_PROMPTS.md (style anchor, cast sheets, set plates, every still)
                                       clips/ANIMATE_PROMPTS.md (image-to-video prompts, by priority)
  python3 prompts.py <slug> --only S010,S011   just these shots (re-dos)
"""
from __future__ import annotations

import argparse

from common import load_cfg, load_script, project_dir, shot_image_id, style_cfg

# The locked style blocks (references/style-presets.md explains each). Every prompt starts with one, word for word.
STYLE_LOCK = {
    "epic-myth": (
        "Cinematic 2D animated film still in a modern Indian mythology anime style: painterly digital backgrounds with "
        "atmospheric depth, clean confident line art on characters, cel shading with soft painted gradients, dramatic "
        "golden-hour or firelit rim lighting, rich saturated colours (saffron, crimson, gold, deep teal skies), heroic "
        "proportions, expressive eyes, detailed jewellery and textiles. Looks like a frame from a high-budget animated "
        "feature. 16:9 widescreen."),
    "doodle-biz": (
        "Hand-drawn cartoon illustration in a whimsical doodle style: simple stick-figure people with round white heads, "
        "dot eyes and expressive eyebrows, thin black limbs, wearing simple clothes; thick confident black ink outlines; "
        "detailed but cosy hand-drawn backgrounds with slight wobble in the lines; warm muted vintage palette (cream, "
        "ochre, brown, muted green) with royal blue and gold accents; flat colour with light crosshatch shading; "
        "comedic, readable staging like an editorial cartoon. 16:9 widescreen."),
    "ink-chronicle": (
        "Detailed hand-drawn cartoon illustration with ink line art: simple cartoon people with round white heads, dot "
        "eyes and strong eyebrows, wearing historically accurate period clothing and armour; richly detailed, slightly "
        "gritty painted backgrounds with cinematic lighting and atmosphere (dust, smoke, god rays); muted earthy palette "
        "(slate grey, sand, rust, olive) lifted by warm firelight or sunset; serious documentary tone with a touch of "
        "dark humour. 16:9 widescreen."),
}
NEGATIVE = "No captions, no subtitles, no watermark, no signature, no logo, no border, no split panels unless asked."

TOOLS = ("Google Flow (Veo, ~50 free credits/day)", "Hailuo (daily free credits)", "Kling (free login credits)",
         "Meta AI / Vidu / PixVerse (backups)")


def _cast_line(script, keys):
    c = script.get("cast", {})
    return " ".join(f"{c[k].get('name', k)}: {c[k]['look']} (match the attached sheet {k}.png exactly)." for k in keys if k in c)


STILLS_HOWTO = {
    "adobe-firefly": [
        "Make every image in **Adobe Firefly** (firefly.adobe.com → Generate image) with the **Nano Banana Pro** model",
        "(Google Gemini 3) - unlimited on the user's Adobe plan. Aspect ratio **16:9**, the largest size offered (2K).",
        "Never through an API from code. Save each one with the exact filename given, as PNG, into the folder named.",
        "", "**How to keep the world consistent (it is what makes it look produced):**",
        "1. Make the style anchor first (step A). For every later image, add the reference images the prompt lists",
        "   (style anchor + the cast sheets of whoever appears + the set plate) in the prompt's reference/upload slot.",
        "2. Work chapter by chapter in one **Firefly Board** per project: pin the style anchor, cast sheets and plates on",
        "   it so the references are always one drag away, and the chosen takes sit next to each other for comparison.",
        "3. Generations are unlimited, so make TAKES takes per shot (more for the cold open and close-ups) and keep",
        "   the most on-model one. Regenerate any face or costume drift rather than accept it.",
        "4. Firefly adds Content Credentials metadata, no visible watermark: nothing gets cropped.",
        "5. Under 1280 px wide gets flagged as soft: download the 2K / largest version.", ""],
    "gemini": [
        "Make every image in **Gemini (Nano Banana)** - the free Gemini app or Google AI Studio (aspect ratio 16:9).",
        "Never through an API from code. Save each one with the exact filename given, as PNG, into the folder named.",
        "", "**How to keep the world consistent (it is what makes it look produced):**",
        "1. Make the style anchor first (step A). Then start every new chat by uploading `sets/_style.png` + the cast",
        "   sheets of whoever appears + the set plate, and paste the prompt. Say \"same style as the attached\" if it drifts.",
        "2. One chat per chapter or per set. Gemini remembers the last few images in a chat, so keep related shots together.",
        "3. If a face or costume drifts, regenerate rather than accept it: drift is what makes AI video look cheap.",
        "4. The Gemini app adds a sparkle watermark bottom-right; set config tools.wm_crop true so `assets.py check` crops it.",
        "5. Download the biggest size offered. Under 1280 px wide gets flagged as soft.", ""],
}


def stills_howto(tools):
    lines = STILLS_HOWTO.get(tools.get("stills", "adobe-firefly"), STILLS_HOWTO["adobe-firefly"])
    return [l.replace("TAKES", str(tools.get("stills_takes", 3))) for l in lines]


def clips_howto(tools, n):
    if tools.get("clips_unlimited"):
        return [f"{n} clips. Make them in **Adobe Firefly → Generate video → image to video** with a partner model your plan",
                "shows at no credit cost (Veo 3.1 Fast or Kling first; check the model picker). Make 2 takes of the hero shots,",
                "keep the cleanest. Backups when a shot fails there: " + "; ".join(TOOLS) + "."]
    return [f"{n} clips. Free tools, rotate them as credits run out: " + "; ".join(TOOLS) + ".",
            "Any monthly Adobe Firefly credits (Generate video → image to video) are best spent on the first few entries",
            "below: the cold open decides whether people stay."]


def image_sheet(pd, s, st, only):
    style = s.get("style")
    lock = STYLE_LOCK[style]
    cap_safe = (" Keep the bottom 20% of the frame calm (captions sit there): no faces or key action in it."
                if s.get("captions", st["captions"]) else "")
    out = [f"# Image prompts: {s['title']}", "",
           *stills_howto(load_cfg()["tools"]),
           "## A. Style anchor → `sets/_style.png`", "",
           f"> {lock} An establishing wide shot that sums up the whole story: {s.get('promise') or s['title']}. {NEGATIVE}", ""]
    if s.get("cast"):
        out += ["## B. Cast sheets → `cast/<key>.png` (upload `sets/_style.png` with each)", ""]
        for k, c in s["cast"].items():
            out += [f"### `cast/{k}.png` - {c.get('name', k)}",
                    f"> {lock} Character reference sheet of {c.get('name', k)}: {c['look']}. Four views side by side on a plain "
                    f"light grey background: front, three-quarter, side, back, full body, neutral standing pose, plus one "
                    f"head close-up with a neutral expression. Same outfit and colours in every view. {NEGATIVE}", ""]
            if c.get("cutout"):
                out += [f"### `cast/{k}_cut.png` - cutout for boards",
                        f"> {lock} {c.get('name', k)}: {c['look']}. Full body, {c.get('cutout_pose', 'standing, facing the viewer')}, "
                        "centred, on a flat solid pure green (#00B140) background with no shadow and no floor. "
                        f"Match the attached sheet exactly. {NEGATIVE}", ""]
    if s.get("sets"):
        out += ["## C. Set plates → `sets/<key>.png` (empty environments, reused by many shots)", ""]
        for k, c in s["sets"].items():
            out += [f"### `sets/{k}.png`", f"> {lock} Empty environment, no people: {c['look']}.{cap_safe} {NEGATIVE}", ""]
    out += ["## D. Shot stills → `images/<SHOT>.png`", "",
            "Shots that reuse another still are not listed (the renderer moves the camera differently over it).", ""]
    done = set()
    for sh in s["shots"]:
        if sh.get("kind", "image") not in ("image", "clip") or sh.get("image"):
            continue
        if only and sh["id"] not in only:
            continue
        iid = shot_image_id(sh)
        if iid in done:
            continue
        done.add(iid)
        ups = ["sets/_style.png"] + [f"cast/{k}.png" for k in sh.get("cast", [])] + \
              ([f"sets/{sh['set']}.png"] if sh.get("set") else [])
        txt = sh.get("text_in_image") or []
        tline = (" Hand-lettered text in the image, spelled exactly: " + "; ".join(f'"{t}"' for t in txt) + "."
                 if txt else " No text or letters anywhere in the image.")
        setl = f" Setting: {s['sets'][sh['set']]['look']} (match the attached plate)." if sh.get("set") else ""
        frame = f" Framing: {sh['framing']}." if sh.get("framing") else ""
        anim = " Pose the action mid-movement so it can be animated." if sh.get("kind") == "clip" else ""
        out += [f"### `images/{iid}.png`  ·  upload: {', '.join(ups)}",
                f"> {lock} {sh['visual']} {_cast_line(s, sh.get('cast', []))}{setl}{frame}{anim}{cap_safe}{tline} "
                f"{NEGATIVE}", ""]
    (pd / "images" / "IMAGE_PROMPTS.md").write_text("\n".join(out) + "\n")
    return len(done)


def clip_sheet(pd, s, st, only):
    wps = st["wpm"] / 60
    clips = [sh for sh in s["shots"] if sh.get("kind") == "clip" and (not only or sh["id"] in only)]
    # priority: the cold open, chapter openers, then the rest in order
    first_of_ch, seen = set(), set()
    for sh in s["shots"]:
        if sh["chapter"] not in seen:
            seen.add(sh["chapter"]); first_of_ch.add(sh["id"])
    cold = {sh["id"] for sh in s["shots"][:6]}
    clips.sort(key=lambda x: (0 if x["id"] in cold else 1 if x["id"] in first_of_ch or x.get("priority") else 2, x["id"]))
    out = [f"# Image-to-video prompts: {s['title']}", "",
           *clips_howto(load_cfg()["tools"], len(clips)),
           "Always **image-to-video** with the still as the start frame, 16:9, 5 s (10 s where marked), sound off,",
           "no watermark (pick another tool rather than accept one). Save as `clips/<SHOT>.mp4`. Missing clips are fine: the",
           "renderer animates that still instead, so do them in this order.", "",
           "Rules that keep clips matching the film: one simple action per clip, camera locked off or one slow move,",
           "the same art style, no new people or objects, no text, no cuts. Reject clips where faces morph.", ""]
    for n, sh in enumerate(clips, 1):
        est = len((sh.get("say") or "").split()) / wps
        ln = "10 s" if est > 5.5 else "5 s"
        out += [f"## {n}. `clips/{sh['id']}.mp4`  ·  start frame `images/{shot_image_id(sh)}.png`  ·  {ln}  ·  shot ≈{est:.1f}s",
                f"> {sh['animate']} Keep the exact art style, line art, colours and character designs of the start frame. "
                f"{'Camera: ' + sh['camera'] + '.' if sh.get('camera') else 'Camera: locked off, very slight slow push-in.'} "
                "Smooth natural motion, no morphing, no new characters, no text, no scene cut.", ""]
    (pd / "clips" / "ANIMATE_PROMPTS.md").write_text("\n".join(out) + "\n")
    return len(clips)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    pd = project_dir(a.slug)
    s = load_script(pd)
    st = style_cfg(load_cfg(), s)
    only = {x.strip() for x in a.only.split(",") if x.strip()}
    (pd / "images").mkdir(exist_ok=True); (pd / "clips").mkdir(exist_ok=True)
    n_img = image_sheet(pd, s, st, only)
    n_clip = clip_sheet(pd, s, st, only)
    print(f"wrote {pd / 'images' / 'IMAGE_PROMPTS.md'}: style anchor + {len(s.get('cast', {}))} cast sheets + "
          f"{len(s.get('sets', {}))} set plates + {n_img} shot stills")
    print(f"wrote {pd / 'clips' / 'ANIMATE_PROMPTS.md'}: {n_clip} clips")


if __name__ == "__main__":
    main()
