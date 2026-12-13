"""Spec + voice timing -> studio/public/plan.json (what the Remotion renderer draws).

  python pipeline/plan.py WORKDIR

Reads WORKDIR/spec.json and WORKDIR/timing.json, writes WORKDIR/plan.json.
"""
import json, os, re, sys

TOKEN = re.compile(r"\{([^|}]*)\|([^}]*)\}([^\s{]*)|(\S+)")
ENTERS = ["slide", "zoom", "wipe", "up", "fade"]
END_CARD = 3.2
COVER_TAIL = 0.3  # the cover image as the last frames, so Instagram can use it as the reel cover (thumb_offset)


def line_parts(line):
    """A spec line -> (caption_text, voice_text). Strings use {display|spoken} markup (English days);
    objects carry {"voice": ..., "caption": ...} (Hinglish days: voice in Devanagari + English, caption in Roman)."""
    if isinstance(line, dict):
        return line.get("caption", "").strip(), line.get("voice", "").strip()
    disp, spoken = [], []
    for m in TOKEN.finditer(line):
        if m.group(4) is not None:
            disp.append(m.group(4)); spoken.append(m.group(4))
        else:
            tail = m.group(3) or ""
            disp.append(m.group(1) + tail); spoken.append(m.group(2) + tail)
    return " ".join(disp), " ".join(spoken)


def chunks_for(words, max_words=4, max_chars=20):
    out, cur = [], []
    for w in words:
        cur.append(w)
        txt = " ".join(x["w"] for x in cur)
        end_punct = re.search(r"[.,?!;:।]$", w["w"])
        if len(cur) >= max_words or len(txt) >= max_chars or (end_punct and len(cur) >= 2):
            out.append(cur); cur = []
    if cur:
        if out and len(cur) == 1 and len(" ".join(x["w"] for x in out[-1] + cur)) <= max_chars + 6:
            out[-1] += cur
        else:
            out.append(cur)
    return out


def build(spec, timing):
    lines = timing["lines"]
    n = len(lines)
    scenes = sorted(spec["scenes"], key=lambda s: int(s.get("from_line", 0)))
    starts = []
    for k, s in enumerate(scenes):
        i = max(0, min(n - 1, int(s.get("from_line", 0))))
        starts.append(0.0 if k == 0 else max(0.0, lines[i]["start"] - 0.12))
    voice_end = lines[-1]["end"]
    end_t0 = round(voice_end + 0.5, 3)
    plan_scenes, prev_enter = [], None
    for k, s in enumerate(scenes):
        t0 = starts[k]
        t1 = starts[k + 1] if k + 1 < len(scenes) else end_t0
        bg = s.get("bg") or ("cream" if k % 2 == 0 else "forest")
        enter = s.get("enter") or [e for e in ENTERS if e != prev_enter][k % 4]
        prev_enter = enter
        words = [w for ln in lines for w in ln["words"] if t0 - 0.05 <= w["start"] < t1]
        plan_scenes.append({"i": k, "t0": round(t0, 3), "t1": round(t1, 3), "spec": s, "words": words, "bg": bg, "enter": enter})
    chunks = []
    for ln in lines[1:]:
        for c in chunks_for(ln["words"]):
            chunks.append({"words": c, "start": c[0]["start"]})
    for j, c in enumerate(chunks):
        nxt = chunks[j + 1]["start"] if j + 1 < len(chunks) else c["words"][-1]["end"] + 0.6
        c["hold"] = round(min(nxt, c["words"][-1]["end"] + 0.6), 3)
    h = lines[0]
    return {
        "T": round(end_t0 + END_CARD + COVER_TAIL, 3), "cover_t0": round(end_t0 + END_CARD, 3), "lang": spec.get("language", "en"), "watermark": spec.get("watermark", "@vigocrest"),
        "hook": {"text": " ".join(w["w"] for w in h["words"]), "t0": h["start"], "t1": h["end"], "words": h["words"]},
        "scenes": plan_scenes, "chunks": chunks, "end_t0": end_t0, "cover": spec.get("cover", {}),
    }


def fake_timing(spec):
    """Rough timing without a voice (for layout previews): ~2.6 words a second."""
    t, out = 0.2, []
    for line in spec["lines"]:
        cap, _ = line_parts(line)
        ws = []
        for w in cap.split():
            d = 0.16 + 0.045 * len(w)
            ws.append({"w": w, "start": round(t, 3), "end": round(t + d, 3)})
            t += d + 0.06
        out.append({"start": ws[0]["start"], "end": ws[-1]["end"], "words": ws})
        t += 0.45
    return {"duration": round(t, 3), "lines": out, "engine": "fake"}


if __name__ == "__main__":
    work = sys.argv[1]
    spec = json.load(open(os.path.join(work, "spec.json"), encoding="utf-8"))
    timing = json.load(open(os.path.join(work, "timing.json"), encoding="utf-8"))
    json.dump(build(spec, timing), open(os.path.join(work, "plan.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("plan.json written")
