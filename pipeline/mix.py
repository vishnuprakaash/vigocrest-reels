"""Voice + background music (ducked well under the voice) + a few soft sound effects -> WORKDIR/mix.wav

  python pipeline/mix.py WORKDIR

Music: spec "music" (a file name in assets/music, without .mp3), default chosen by pillar.
Effects: a soft whoosh on scene changes, a stamp hit when a scene shows a stamp, a chime on the end card.
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MUSIC = {"story": "docu-pluck", "money": "lofi-warm", "math": "lofi-warm", "tips": "soft-pad", "wwyd": "cinematic-min", "giants": "cinematic-min"}


def word_time(scene, word, fb):
    if not word:
        return scene["t0"] + fb
    target = re.sub(r"[^a-z0-9]", "", str(word).split()[0].lower())
    for w in scene["words"]:
        if re.sub(r"[^a-z0-9]", "", w["w"].lower()).startswith(target) and target:
            return w["start"]
    return scene["t0"] + fb


def main(work):
    spec = json.load(open(os.path.join(work, "spec.json"), encoding="utf-8"))
    plan = json.load(open(os.path.join(work, "plan.json"), encoding="utf-8"))
    T = plan["T"]
    name = spec.get("music") or MUSIC.get(spec.get("pillar", "story"), "docu-pluck")
    music = os.path.join(ROOT, "assets", "music", f"{name}.mp3")
    if not os.path.exists(music):
        music = os.path.join(ROOT, "assets", "music", "docu-pluck.mp3")
    cues = [("whoosh-soft", s["t0"] + 0.02, 0.22) for s in plan["scenes"][1:]]
    for s in plan["scenes"]:
        sc = s["spec"]
        if sc.get("stamp"):
            cues.append(("stamp-hit", word_time(s, sc.get("stamp_at"), 1.2), 0.45))
        if sc.get("kind") == "counter":
            cues.append(("riser-soft", word_time(s, sc.get("at"), 0.3), 0.25))
    cues.append(("chime-magic", plan["end_t0"] + 0.5, 0.35))
    inputs = ["-i", os.path.join(work, "voice.wav"), "-stream_loop", "-1", "-i", music]
    flt = [f"[0:a]aresample=48000,apad=whole_dur={T}[v]",
           f"[1:a]aresample=48000,atrim=0:{T},volume=0.16,afade=t=in:d=1,afade=t=out:st={T - 1.6}:d=1.6[m]",
           "[v]asplit=2[v1][vk]",
           "[m][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[md]"]
    mixin = ["[v1]", "[md]"]
    for k, (fx, t, vol) in enumerate(cues):
        inputs += ["-i", os.path.join(ROOT, "assets", "sfx", f"{fx}.mp3")]
        ms = max(0, int(t * 1000))
        flt.append(f"[{k + 2}:a]aresample=48000,volume={vol},adelay={ms}|{ms}[s{k}]")
        mixin.append(f"[s{k}]")
    flt.append("".join(mixin) + f"amix=inputs={len(mixin)}:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,alimiter=limit=0.95,atrim=0:{T}[out]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(flt), "-map", "[out]", "-ac", "2", "-ar", "48000",
                    os.path.join(work, "mix.wav")], check=True)
    print(f"mix.wav ({name}, {len(cues)} effects)")


if __name__ == "__main__":
    main(sys.argv[1])
