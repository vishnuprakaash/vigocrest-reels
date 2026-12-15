"""Quick visual check without a voice: fake timing -> stills of every scene + the cover -> one contact sheet.

  python pipeline/preview.py specs/2026-12-14.json      -> out/<name>-preview/sheet.jpg

Uses the real timing.json instead if out/<name>/timing.json exists. For each scene it renders two
frames (just after the scene settles and near its end), plus the hook and the cover.
"""
import json, os, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "pipeline"))
import plan as planmod  # noqa: E402
import studio  # noqa: E402


def main(spec_path):
    name = os.path.splitext(os.path.basename(spec_path))[0]
    work = os.path.join(ROOT, "out", name + "-preview")
    os.makedirs(work, exist_ok=True)
    spec = json.load(open(spec_path, encoding="utf-8"))
    real = os.path.join(ROOT, "out", name, "timing.json")
    timing = json.load(open(real)) if os.path.exists(real) else planmod.fake_timing(spec)
    plan = planmod.build(spec, timing)
    json.dump(plan, open(os.path.join(work, "plan.json"), "w", encoding="utf-8"), ensure_ascii=False)
    times = [round(plan["hook"]["t1"] - 0.1, 2)]
    for s in plan["scenes"]:
        d = s["t1"] - s["t0"]
        times += [round(s["t0"] + min(1.6, d * 0.45), 2), round(s["t1"] - 0.25, 2)]
    times += [round(plan["end_t0"] + 2.5, 2), "cover"]
    qa = os.path.join(work, "qa")
    shutil.rmtree(qa, ignore_errors=True)
    studio.stills(work, qa, times)
    sheet(qa, os.path.join(work, "sheet.jpg"))
    print("sheet:", os.path.join(work, "sheet.jpg"))


def sheet(qa, out, cols=6, w=270):
    from PIL import Image
    files = sorted(f for f in os.listdir(qa) if f.startswith("f_")) + (["cover.png"] if os.path.exists(os.path.join(qa, "cover.png")) else [])
    h = int(w * 1920 / 1080)
    rows = (len(files) + cols - 1) // cols
    img = Image.new("RGB", (cols * w + (cols + 1) * 8, rows * h + (rows + 1) * 8), "white")
    for i, f in enumerate(files):
        im = Image.open(os.path.join(qa, f)).convert("RGB").resize((w, h))
        img.paste(im, (8 + (i % cols) * (w + 8), 8 + (i // cols) * (h + 8)))
    img.save(out, quality=88)


if __name__ == "__main__":
    main(sys.argv[1])
