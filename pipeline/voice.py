"""Voiceover + word timings.

  python pipeline/voice.py WORKDIR [--engine gemini|indic]

Reads WORKDIR/spec.json, writes WORKDIR/voice.wav and WORKDIR/timing.json
({duration, engine, lines: [{start, end, words: [{w, start, end}]}]}, where words are the CAPTION words).

Engines (both free):
  gemini  Gemini TTS from a free Google AI Studio key (GEMINI_API_KEY). The whole script is read in ONE
          request, so a reel costs one of the ~10 free requests a day. Hindi words arrive in Devanagari
          and names in their native script, so nothing is guessed phonetically.
  indic   Indic Parler-TTS (ai4bharat, Apache-2.0), runs on the GitHub runner. Used automatically when
          Gemini is missing, out of quota or fails.
Timings come from faster-whisper word timestamps aligned back to the script.
"""
import argparse, base64, difflib, io, json, os, re, subprocess, sys, tempfile, time
import numpy as np
import soundfile as sf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plan import TOKEN  # noqa: E402

SR = 24000
STYLE_EN = ("Read this like a warm, confident Indian storyteller telling a friend a true business story. Clear Indian English, "
            "medium pace, a natural pause at every full stop, light emphasis on numbers and the twist. Words in Devanagari are names "
            "or Hindi words: say them the way a native Hindi speaker would.")
STYLE_HI = ("Read this in natural spoken Hinglish, like a friendly Indian storyteller from Delhi or Mumbai telling a true business story. "
            "Devanagari words are Hindi, Latin words are English, mixed the way people really talk. Medium pace, a natural pause at "
            "every full stop, light emphasis on numbers and the twist.")
TTS_MODELS = [m for m in [os.environ.get("TTS_MODEL", "")] if m] + [
    "gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"]


# ------------------------------------------------------------------------- script -> tokens
def tokens(line, hinglish):
    """-> (caption_words, voice_text, groups) where groups maps caption word i -> list of voice words (English markup)
    or None (Hinglish objects: mapped proportionally)."""
    if isinstance(line, dict):
        cap = line.get("caption", "").split()
        voice = line.get("voice", "").strip()
        return cap, voice, None
    cap, groups = [], []
    for m in TOKEN.finditer(line):
        if m.group(4) is not None:
            cap.append(m.group(4)); groups.append([m.group(4)])
        else:
            tail = m.group(3) or ""
            cap.append(m.group(1) + tail)
            sp = (m.group(2) + tail).split()
            groups.append(sp or [m.group(1)])
    voice = " ".join(" ".join(g) for g in groups)
    return cap, voice, groups


def norm(w):
    w = w.lower().replace("-", " ")
    return re.sub(r"[^a-z0-9ऀ-ॿ]", "", w)


# ------------------------------------------------------------------------- engines
def _decode(data):
    if isinstance(data, str):
        data = base64.b64decode(data)
    if data[:4] == b"RIFF":
        a, sr = sf.read(io.BytesIO(data), dtype="float32")
    else:
        a, sr = np.frombuffer(data, dtype=np.int16).astype(np.float32) / 32768.0, SR
    if a.ndim > 1:
        a = a.mean(axis=1)
    if sr != SR:
        a = np.interp(np.linspace(0, len(a) - 1, int(len(a) * SR / sr)), np.arange(len(a)), a).astype(np.float32)
    return a


def gemini_take(text, style, voice):
    from google import genai
    from google.genai import types
    c = genai.Client(api_key=os.environ["GEMINI_API_KEY"].strip(), http_options=types.HttpOptions(api_version="v1beta"))
    names = list(dict.fromkeys(TTS_MODELS))
    try:
        for m in c.models.list():
            n = m.name.split("/")[-1]
            if "tts" in n and n not in names:
                names.append(n)
    except Exception as e:
        print("could not list models:", str(e)[:150])
    last = None
    for model in names:
        for attempt in range(3):
            try:
                r = c.models.generate_content(
                    model=model, contents=f"{style}\n\nRead aloud exactly this script, nothing else:\n\n{text}",
                    config=types.GenerateContentConfig(response_modalities=["AUDIO"], speech_config=types.SpeechConfig(
                        voice_config=types.VoiceConfig(prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=voice)))))
                print(f"Gemini TTS: {model}, voice {voice}")
                return _decode(r.candidates[0].content.parts[0].inline_data.data)
            except Exception as e:
                last, msg = e, str(e)
                print(f"  {model} attempt {attempt + 1}: {msg[:200]}")
                if any(k in msg for k in ("404", "NOT_FOUND", "not found", "not supported", "INVALID_ARGUMENT")):
                    break
                if "RESOURCE_EXHAUSTED" in msg or "429" in msg:
                    if "PerDay" in msg or "per day" in msg.lower():
                        raise RuntimeError("Gemini daily quota used up") from e
                    time.sleep(20 * (attempt + 1)); continue
                if any(k in msg for k in ("500", "503", "UNAVAILABLE", "DEADLINE")):
                    time.sleep(10 * (attempt + 1)); continue
                break
    raise RuntimeError(f"Gemini TTS failed: {last}")


class Indic:
    """Indic Parler-TTS: Hindi and Indian English, free, on CPU. One line at a time."""
    def __init__(self, hinglish):
        try:
            import parler_tts  # noqa: F401
        except ImportError:  # installed only when needed (a few minutes), so normal Gemini days stay fast
            print("installing the local voice (Indic Parler-TTS)...", flush=True)
            pip = [sys.executable, "-m", "pip", "install", "-q"]
            subprocess.run(pip + ["git+https://github.com/huggingface/parler-tts.git"], check=True)
            subprocess.run(pip + ["-U", "protobuf>=5.28", "sentencepiece"], check=True)
            # parler pulls CUDA builds of torch/torchaudio; swap in the matching CPU builds (as curiouslydesi does)
            import importlib.metadata as md
            tv = md.version("torch").split("+")[0]
            try:
                av = md.version("torchaudio").split("+")[0]
            except md.PackageNotFoundError:
                av = tv
            subprocess.run(pip + ["--force-reinstall", "--no-deps", f"torch=={tv}", f"torchaudio=={av}",
                                  "--index-url", "https://download.pytorch.org/whl/cpu"], check=True)
        import torch
        from parler_tts import ParlerTTSForConditionalGeneration
        from transformers import AutoTokenizer
        torch.set_num_threads(os.cpu_count() or 2)
        self.torch = torch
        name = "ai4bharat/indic-parler-tts"
        self.model = ParlerTTSForConditionalGeneration.from_pretrained(name).eval()
        self.tok = AutoTokenizer.from_pretrained(name)
        self.dtok = AutoTokenizer.from_pretrained(self.model.config.text_encoder._name_or_path)
        self.sr = self.model.config.sampling_rate
        spk = os.environ.get("INDIC_SPEAKER", "Rohit")
        lang = "Hindi mixed with English words" if hinglish else "Indian English"
        self.desc = (f"{spk} speaks {lang} in a warm, clear, moderately paced voice, like a storyteller. "
                     "Very close recording, no background noise.")

    def say(self, text, i):
        self.torch.manual_seed(1000 + i)
        d = self.dtok(self.desc, return_tensors="pt"); p = self.tok(text, return_tensors="pt")
        with self.torch.no_grad():
            g = self.model.generate(input_ids=d.input_ids, attention_mask=d.attention_mask,
                                    prompt_input_ids=p.input_ids, prompt_attention_mask=p.attention_mask)
        a = np.asarray(g.cpu().numpy().squeeze(), np.float32)
        return np.interp(np.linspace(0, len(a) - 1, int(len(a) * SR / self.sr)), np.arange(len(a)), a).astype(np.float32)


def trim(a, pad=0.08):
    env = np.convolve(np.abs(a), np.ones(480) / 480, "same")
    idx = np.where(env > max(1e-4, env.max() * 0.03))[0]
    return a[max(0, idx[0] - int(pad * SR)): min(len(a), idx[-1] + int(pad * SR))] if len(idx) else a


def tempo(a, f):
    if abs(f - 1) < 0.01:
        return a
    with tempfile.TemporaryDirectory() as d:
        x, y = os.path.join(d, "a.wav"), os.path.join(d, "b.wav")
        sf.write(x, a, SR)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", x, "-af", f"atempo={f:.3f}", y], check=True)
        return sf.read(y, dtype="float32")[0]


# ------------------------------------------------------------------------- timing
def whisper_words(audio, hinglish):
    from faster_whisper import WhisperModel
    name = os.environ.get("WHISPER_MODEL") or ("small" if hinglish else "base.en")
    wm = WhisperModel(name, device="cpu", compute_type="int8")
    a16 = np.interp(np.linspace(0, len(audio) - 1, int(len(audio) * 16000 / SR)), np.arange(len(audio)), audio).astype(np.float32)
    kw = {"language": "hi"} if hinglish else {"language": "en"}
    segs, _ = wm.transcribe(a16, word_timestamps=True, beam_size=5, vad_filter=False, condition_on_previous_text=False, **kw)
    return [(w.word.strip(), w.start, w.end) for s in segs for w in (s.words or [])]


def align(keys, ww, total):
    """keys: normalised script tokens; ww: whisper (word, start, end). -> [(start, end)] per key, gaps interpolated."""
    n = len(keys)
    times = [None] * n
    b = [norm(w) for w, _, _ in ww]
    for blk in difflib.SequenceMatcher(a=keys, b=b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            _, s, e = ww[blk.b + k]
            times[blk.a + k] = (s, e)
    matched = sum(1 for x in times if x)
    i = 0
    while i < n:
        if times[i] is not None:
            i += 1; continue
        j = i
        while j < n and times[j] is None:
            j += 1
        lo = times[i - 1][1] if i > 0 else (ww[0][1] if ww else 0.0)
        hi = times[j][0] if j < n else (ww[-1][2] if ww else total)
        hi = max(hi, lo + 0.08 * (j - i))
        wts = [max(2, len(keys[k])) for k in range(i, j)]
        tot, t = sum(wts), lo
        for k, wt in zip(range(i, j), wts):
            d = (hi - lo) * wt / tot
            times[k] = (t, t + d); t += d
        i = j
    return times, matched


def build_timing(lines, hinglish, audio, ww):
    total = len(audio) / SR
    per_line, keys = [], []
    for ln in lines:
        cap, voice, groups = tokens(ln, hinglish)
        if groups is not None:  # English markup: match whisper on the displayed form (it writes digits and roman names)
            ks = [[norm(c)] + [norm(v) for v in g[1:]] for c, g in zip(cap, groups)]
            flat = [k for grp in ks for k in grp]
        else:
            flat = [norm(v) for v in voice.split()]
        per_line.append((cap, groups, len(flat)))
        keys += flat
    times, matched = align(keys, ww, total)
    print(f"aligned {matched}/{len(keys)} words to the voice")
    out, k = [], 0
    for cap, groups, nk in per_line:
        tt = times[k:k + nk]; k += nk
        words = []
        if groups is not None:
            j = 0
            for c, g in zip(cap, groups):
                span = tt[j:j + max(1, len(g))]; j += max(1, len(g))
                words.append({"w": c, "start": round(span[0][0], 3), "end": round(span[-1][1], 3)})
        else:  # spread caption words over the voice words of this line
            K, V = len(cap), len(tt)
            for i, c in enumerate(cap):
                a = int(i * V / K); b = max(a, int((i + 1) * V / K) - 1)
                words.append({"w": c, "start": round(tt[a][0], 3), "end": round(tt[min(b, V - 1)][1], 3)})
        for i in range(1, len(words)):  # keep them in order
            words[i]["start"] = max(words[i]["start"], words[i - 1]["start"] + 0.02)
            words[i]["end"] = max(words[i]["end"], words[i]["start"] + 0.05)
        out.append({"start": words[0]["start"], "end": words[-1]["end"], "words": words})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("work")
    ap.add_argument("--engine", default=os.environ.get("REEL_ENGINE", "gemini"))
    ap.add_argument("--max", type=float, default=float(os.environ.get("REEL_MAX_VOICE", "84")))
    a = ap.parse_args()
    spec = json.load(open(os.path.join(a.work, "spec.json"), encoding="utf-8"))
    hinglish = spec.get("language", "en").lower().startswith("hi")
    lines = spec["lines"]
    voice_texts = [tokens(l, hinglish)[1] for l in lines]
    audio, engine = None, a.engine
    if engine == "gemini" and os.environ.get("GEMINI_API_KEY", "").strip():
        try:
            audio = trim(gemini_take("\n".join(voice_texts), STYLE_HI if hinglish else STYLE_EN, os.environ.get("REEL_VOICE", "Charon")))
        except Exception as e:
            print(f"Gemini TTS unavailable ({str(e)[:200]}); using the free local voice instead")
    if audio is None:
        engine = "indic"
        tts = Indic(hinglish)
        parts = []
        for i, t in enumerate(voice_texts):
            parts += [trim(tts.say(t, i)), np.zeros(int(0.35 * SR), np.float32)]
            print(f"voiced line {i}: {t}", flush=True)
        audio = np.concatenate(parts)
    audio = np.concatenate([np.zeros(int(0.2 * SR), np.float32), audio])
    f = 1.0
    if len(audio) / SR > a.max:
        f = min(1.12, (len(audio) / SR) / (a.max - 0.5))
        print(f"voice {len(audio) / SR:.1f}s is long; speeding up x{f:.3f}")
        audio = tempo(audio, f)
    audio = audio / (np.max(np.abs(audio)) or 1) * 0.89
    sf.write(os.path.join(a.work, "voice.wav"), audio, SR)
    ww = whisper_words(audio, hinglish)
    print("whisper:", " ".join(w for w, _, _ in ww))
    tl = build_timing(lines, hinglish, audio, ww)
    dur = len(audio) / SR
    json.dump({"duration": round(dur, 3), "engine": engine, "tempo": round(f, 3), "lines": tl},
              open(os.path.join(a.work, "timing.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(f"voice {dur:.1f}s via {engine}")
    if dur < 60:
        print("warning: voice is under 60 s; the script is short")


if __name__ == "__main__":
    main()
