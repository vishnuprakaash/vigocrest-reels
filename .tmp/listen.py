import sys
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
a, sr = sf.read(sys.argv[1], dtype="float32")
a = a if a.ndim == 1 else a.mean(axis=1)
a = np.interp(np.arange(0, len(a) / sr, 1 / 16000), np.arange(len(a)) / sr, a).astype(np.float32)
m = WhisperModel("small", compute_type="int8")
for lang, clip in (("en", 20), ("hi", None)):
    segs, _ = m.transcribe(a[:clip * 16000] if clip else a, language=lang, condition_on_previous_text=False)
    print(f"=== {lang} {'first %ss' % clip if clip else 'full'} ===")
    for s in segs: print(f"[{s.start:6.1f}-{s.end:6.1f}] {s.text}")
