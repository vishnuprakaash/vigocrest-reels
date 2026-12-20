# Find where the hook ("7 women" / "saat") starts in the leaked take and cut everything before it.
import subprocess, sys, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
src, dst = sys.argv[1], sys.argv[2]
a, sr = sf.read(src, dtype="float32")
a = a if a.ndim == 1 else a.mean(axis=1)
raw = subprocess.run(["ffmpeg","-v","error","-i",src,"-t","14","-ar","16000","-ac","1","-f","f32le","-"],check=True,capture_output=True).stdout
m = WhisperModel("small", device="cpu", compute_type="int8")
segs, _ = m.transcribe(np.frombuffer(raw, dtype=np.float32), language="en", word_timestamps=True, vad_filter=False)
words = [w for s in segs for w in s.words]
print([(round(w.start,2), w.word) for w in words])
say = next(i for i, w in enumerate(words) if w.word.strip(" ,.").lower() == "say")
cut = max(0.0, words[say + 1].start - 0.12)
assert 5 < cut < 11, cut
print(f"cutting {cut:.2f}s")
sf.write(dst, a[int(cut * sr):], sr)
