"""Send the finished reel, its cover, the Instagram caption, hashtags and sources to Telegram.

  python pipeline/deliver.py WORKDIR
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import telegram as tg  # noqa: E402

PILLAR = {"story": "Real business story", "money": "Money mistake / habit", "math": "₹10 business math", "tips": "Tips and tricks",
          "wwyd": "What would you do?", "giants": "How giants fell"}


def ig_caption(spec):
    src = "\n".join(f"• {s.get('title', '')}" for s in spec.get("sources", []))
    tags = " ".join(spec.get("hashtags", [])[:8])
    return f"{spec.get('caption', '').strip()}\n\nSources:\n{src}\n\n{tags}".strip()


def main(work):
    spec = json.load(open(os.path.join(work, "spec.json"), encoding="utf-8"))
    cid = tg.chat_id()
    title = spec.get("title", "Today's reel")
    head = f"🎬 {spec.get('date', '')} · {PILLAR.get(spec.get('pillar'), spec.get('pillar', ''))} · {spec.get('segment', '')} · {'Hinglish' if str(spec.get('language')).startswith('hi') else 'English'}\n{title}"
    tpath = os.path.join(work, "timing.json")
    vc = json.load(open(tpath, encoding="utf-8")).get("voice_check") if os.path.exists(tpath) else None
    if vc:
        head += ("\n🔊 Voice check OK: starts \"" + vc.get("heard_start", "")[:80] + "…\"" if vc.get("ok") else
                 "\n⚠️ VOICE CHECK FAILED: " + vc.get("reason", "") + ". Auto-post is held; listen before posting.")
    with open(os.path.join(work, "reel.mp4"), "rb") as fh:
        tg.call("sendVideo", {"chat_id": cid, "caption": head[:1000], "supports_streaming": "true", "width": "1080", "height": "1920"},
                {"video": ("vigocrest-reel.mp4", fh.read(), "video/mp4")})
    cover = os.path.join(work, "cover.png")
    if os.path.exists(cover):
        with open(cover, "rb") as fh:
            tg.call("sendDocument", {"chat_id": cid, "caption": "🖼️ Cover image (also set as the reel's cover)"},
                    {"document": ("vigocrest-cover.png", fh.read(), "image/png")})
    tg.call("sendMessage", {"chat_id": cid, "text": "📋 Instagram caption:\n\n" + ig_caption(spec)[:3900], "disable_web_page_preview": True})
    links = "\n".join(f"• {s.get('title', '')}: {s.get('url', '')}" for s in spec.get("sources", []))
    notes = spec.get("_fact_check_notes", "")
    tg.call("sendMessage", {"chat_id": cid, "text": f"🔎 Sources:\n{links}\n\nFact-check notes:\n{notes}"[:3900], "disable_web_page_preview": True})
    if os.environ.get("IG_AUTOPOST") == "1":
        tg.say("⏰ This reel posts to Instagram automatically at 7:30 PM IST. Reply \"skip\" here before then to hold it.")
    else:
        tg.say("ℹ️ Instagram auto-posting is not connected yet, so post this one by hand if you like.")
    print("sent to Telegram chat", cid)


if __name__ == "__main__":
    main(os.path.abspath(sys.argv[1]))
