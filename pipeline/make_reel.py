"""Spec -> finished reel + cover. Every step is free and runs on the GitHub runner.

  python pipeline/make_reel.py specs/2026-12-14.json [--check] [--no-deliver] [--revoice]

Steps: validate -> voice + word timings -> plan -> Remotion render (animated scenes, captions, watermark,
end card) -> music + effects -> mux (fits Telegram's 50 MB limit) -> cover image -> QA sheet -> Telegram.
Output: out/<name>/ (reel.mp4, cover.png, qa/sheet.jpg, spec.json, timing.json, plan.json).
"""
import json, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "pipeline"))
import plan as planmod  # noqa: E402
import studio  # noqa: E402

PY = sys.executable
KINDS = {"diorama", "character", "money", "counter", "map", "timeline", "split", "object", "chart", "headline"}
PILLARS = {"story", "money", "math", "tips", "wwyd", "giants"}
SEGMENTS = {"shops", "fnb", "home", "services", "professionals", "freelancers", "makers"}


def run(*args):
    print("+", " ".join(args), flush=True)
    subprocess.run(list(args), check=True, cwd=ROOT)


def validate(spec):
    """Fix what can be fixed, fail loudly on what can't. Returns (spec, warnings)."""
    warn = []
    for k in ("lines", "scenes", "language", "pillar", "cover", "caption", "sources"):
        if not spec.get(k):
            raise SystemExit(f"spec is missing '{k}'")
    hing = spec["language"].lower().startswith("hi")
    if not hing:
        warn.append("language is not hinglish: every reel is 100% Hinglish, cover included")
    n = len(spec["lines"])
    for i, ln in enumerate(spec["lines"]):
        if hing and not (isinstance(ln, dict) and ln.get("voice") and ln.get("caption")):
            raise SystemExit(f"Hinglish line {i} must be {{\"voice\": ..., \"caption\": ...}}")
        if isinstance(ln, str) and re.search(r"\d", re.sub(r"\{[^}]*\}", "", ln)):
            warn.append(f"line {i} has digits outside {{display|spoken}}: {ln}")
    cap0, _ = planmod.line_parts(spec["lines"][0])
    if len(cap0.split()) > 8:
        warn.append(f"hook has {len(cap0.split())} words (max 8)")
    if spec["pillar"] not in PILLARS:
        warn.append(f"unknown pillar {spec['pillar']}")
    if spec.get("segment") not in SEGMENTS:
        warn.append(f"unknown segment {spec.get('segment')}")
    kinds = []
    for s in spec["scenes"]:
        s["from_line"] = max(0, min(n - 1, int(s.get("from_line", 0))))
        if s.get("kind") not in KINDS:
            raise SystemExit(f"unknown scene kind {s.get('kind')} (use one of {sorted(KINDS)})")
        kinds.append(s["kind"])
    spec["scenes"].sort(key=lambda s: s["from_line"])
    if spec["scenes"][0]["from_line"] != 0:
        raise SystemExit("the first scene must start at line 0")
    froms = [s["from_line"] for s in spec["scenes"]]
    if len(set(froms)) != len(froms):
        raise SystemExit("two scenes start on the same line")
    kinds = [s["kind"] for s in spec["scenes"]]
    if len(set(kinds)) < 4:
        warn.append(f"only {len(set(kinds))} different scene kinds (need at least 4)")
    for a, b in zip(kinds, kinds[1:]):
        if a == b:
            warn.append(f"scene kind '{a}' twice in a row")
    words = sum(len(planmod.line_parts(l)[0].split()) for l in spec["lines"])
    if not 150 <= words <= 235:
        warn.append(f"{words} spoken words (aim for 170-220 for 65-85 s)")
    if len(spec.get("sources", [])) < 2:
        warn.append("fewer than 2 sources")
    print(f"spec ok: {n} lines, {words} words, {len(spec['scenes'])} scenes, kinds {sorted(set(kinds))}")
    for w in warn:
        print("warning:", w)
    return spec, warn


def main():
    spec_path = os.path.abspath(sys.argv[1])
    name = os.path.splitext(os.path.basename(spec_path))[0]
    work = os.path.join(ROOT, "out", name)
    os.makedirs(work, exist_ok=True)
    spec, _ = validate(json.load(open(spec_path, encoding="utf-8")))
    if "--check" in sys.argv:
        return
    json.dump(spec, open(os.path.join(work, "spec.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    if os.environ.get("REEL_ENGINE") == "silent":  # layout/render test without any voice
        import numpy as np, soundfile as sf
        tm = planmod.fake_timing(spec)
        json.dump(tm, open(os.path.join(work, "timing.json"), "w", encoding="utf-8"), ensure_ascii=False)
        sf.write(os.path.join(work, "voice.wav"), np.zeros(int(tm["duration"] * 24000), np.float32), 24000)
    elif not os.path.exists(os.path.join(work, "timing.json")) or "--revoice" in sys.argv:
        run(PY, "pipeline/voice.py", work)
    run(PY, "pipeline/plan.py", work)
    plan = json.load(open(os.path.join(work, "plan.json"), encoding="utf-8"))
    run(PY, "pipeline/mix.py", work)
    silent = os.path.join(work, "video_silent.mp4")
    studio.render(work, silent)
    kbps = int(min(6000, 40 * 8000 / plan["T"]))  # stay under Telegram's 50 MB bot limit
    run("ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", silent, "-i", os.path.join(work, "mix.wav"), "-map", "0:v", "-map", "1:a",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", f"{kbps}k", "-bufsize", f"{2 * kbps}k", "-pix_fmt", "yuv420p",
        "-r", "30", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", os.path.join(work, "reel.mp4"))
    os.remove(silent)
    studio.cover(work, os.path.join(work, "cover.png"))
    # QA sheet: a still from each scene + the cover, from the finished video
    qa = os.path.join(work, "qa"); os.makedirs(qa, exist_ok=True)
    for k, s in enumerate(plan["scenes"]):
        t = s["t0"] + min(1.6, (s["t1"] - s["t0"]) * 0.5)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", os.path.join(work, "reel.mp4"), "-frames:v", "1",
                        os.path.join(qa, f"f_{k:03d}.png")], check=True)
    shutil.copy(os.path.join(work, "cover.png"), os.path.join(qa, "cover.png"))
    import preview
    preview.sheet(qa, os.path.join(qa, "sheet.jpg"))
    mb = os.path.getsize(os.path.join(work, "reel.mp4")) / 1e6
    print(f"reel.mp4 {plan['T']:.1f}s {mb:.1f} MB")
    if "--no-deliver" not in sys.argv and os.environ.get("TELEGRAM_BOT_TOKEN"):
        run(PY, "pipeline/deliver.py", work)


if __name__ == "__main__":
    main()
