import sys, subprocess, numpy as np
from faster_whisper import WhisperModel
wav = sys.argv[1]
pcm = subprocess.run(["ffmpeg","-v","error","-i",wav,"-f","s16le","-ac","1","-ar","16000","-"],capture_output=True,check=True).stdout
a = np.frombuffer(pcm, np.int16).astype(np.float32)/32768
print("voice seconds", len(a)/16000)
m = WhisperModel("small", compute_type="int8")
for lang, x in (("en", a[:16000*20]), ("hi", a)):
    segs, _ = m.transcribe(x, language=lang, word_timestamps=True)
    print(f"=== {lang} ===")
    for s in segs:
        print(" ".join(f"{w.word.strip()}@{w.start:.1f}" for w in s.words))
