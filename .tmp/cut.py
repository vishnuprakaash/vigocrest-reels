import sys, soundfile as sf, numpy as np
src, dst = sys.argv[1], sys.argv[2]
a, sr = sf.read(src, dtype="float32")
m = a if a.ndim == 1 else a.mean(axis=1)
# quietest 30 ms window between 6.3 s and 7.0 s = the gap between the leaked note and the hook
w = int(0.03 * sr); lo, hi = int(6.3 * sr), int(7.0 * sr)
e = [float(np.sqrt(np.mean(m[i:i + w] ** 2))) for i in range(lo, hi - w, int(0.005 * sr))]
k = lo + int(np.argmin(e)) * int(0.005 * sr) + w // 2
print(f"cutting at {k / sr:.2f} s (rms {min(e):.4f})")
sf.write(dst, a[k:], sr)
