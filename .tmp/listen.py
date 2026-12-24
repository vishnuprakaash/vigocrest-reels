import sys, json
from faster_whisper import WhisperModel
wav = sys.argv[1]
m = WhisperModel("small", compute_type="int8")
for lang, clip in (("en", 20), ("hi", None)):
    segs, _ = m.transcribe(wav, language=lang, clip_timestamps=[0, clip] if clip else "0")
    print(f"=== {lang} {'first %ss' % clip if clip else 'full'} ===")
    for s in segs: print(f"[{s.start:6.1f}-{s.end:6.1f}] {s.text}")
