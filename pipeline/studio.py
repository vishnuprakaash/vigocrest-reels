"""Drive the Remotion renderer in studio/: stills for checks, the full reel, and the cover image."""
import os, shutil, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SDIR = os.path.join(ROOT, "studio")


def _prep(work):
    if not os.path.isdir(os.path.join(SDIR, "node_modules")):
        subprocess.run(["npm", "ci", "--no-audit", "--no-fund"], check=True, cwd=SDIR)
    pub = os.path.join(SDIR, "public")
    os.makedirs(pub, exist_ok=True)
    shutil.copy(os.path.join(ROOT, "assets", "brand", "logo.png"), os.path.join(pub, "logo.png"))
    shutil.copy(os.path.join(work, "plan.json"), os.path.join(pub, "plan.json"))


def _browser():
    b = os.environ.get("REMOTION_BROWSER")
    return [f"--browser-executable={b}"] if b else []


def stills(work, outdir, times):
    _prep(work)
    subprocess.run(["node", "scripts/stills.mjs", os.path.abspath(outdir), *[str(t) for t in times]], check=True, cwd=SDIR)


def render(work, out_mp4):
    """Silent video of the whole reel (audio is muxed afterwards)."""
    _prep(work)
    cmd = ["npx", "remotion", "render", "src/index.ts", "Reel", os.path.abspath(out_mp4), "--codec=h264", "--crf=18", "--muted",
           f"--concurrency={os.cpu_count() or 2}", "--log=warn", *_browser()]
    print("+ remotion render", flush=True)
    subprocess.run(cmd, check=True, cwd=SDIR)


def cover(work, out_png):
    _prep(work)
    subprocess.run(["npx", "remotion", "still", "src/index.ts", "Cover", os.path.abspath(out_png), "--log=warn", *_browser()], check=True, cwd=SDIR)
