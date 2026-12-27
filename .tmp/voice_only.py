"""Gemini voice only: stops instead of falling back to the local voice (Vishnu, 27 Dec: pause on audio limits)."""
import json, os, sys
sys.path.insert(0, "pipeline")
import make_reel, voice
spec_path = sys.argv[1]
work = os.path.join("out", os.path.basename(spec_path)[:-5]); os.makedirs(work, exist_ok=True)
spec, _ = make_reel.validate(json.load(open(spec_path, encoding="utf-8")))
json.dump(spec, open(os.path.join(work, "spec.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
def stop(*a, **k):
    raise SystemExit("PAUSED: no usable Gemini take (limit reached or both takes failed the check); not using the fallback voice")
voice.Indic = stop
sys.argv = ["voice.py", work, "--engine", "gemini"]
voice.main()
