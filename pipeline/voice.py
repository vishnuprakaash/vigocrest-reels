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
# Gemini TTS reads its text input as a verbatim transcript, so a style note put there gets spoken in the reel
# (16, 20, 21 and 24 Dec 2026). Only the script is ever sent; the voice (REEL_VOICE) sets the tone.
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


# Whisper writes Hinglish in Devanagari ("पेमेंट") while the script may say "payment", and it spells loosely
# ("केश" for "कैश"). Matching is done on a consonant skeleton common to both scripts.
_DEV = {"क": "k", "ख": "k", "ग": "g", "घ": "g", "ङ": "n", "च": "C", "छ": "C", "ज": "j", "झ": "j", "ञ": "n",
        "ट": "t", "ठ": "t", "ड": "d", "ढ": "d", "ण": "n", "त": "t", "थ": "t", "द": "d", "ध": "d", "न": "n",
        "प": "p", "फ": "f", "ब": "b", "भ": "b", "म": "m", "य": "", "र": "r", "ल": "l", "व": "v", "श": "s",
        "ष": "s", "स": "s", "ह": "", "ं": "n", "ॅ": "", "ऍ": "", "़": ""}
_ROM = [("chh", "C"), ("ch", "C"), ("sh", "s"), ("ph", "f"), ("kh", "k"), ("gh", "g"), ("th", "t"), ("dh", "d"),
        ("bh", "b"), ("jh", "j"), ("q", "k"), ("ck", "k"), ("c", "k"), ("w", "v"), ("z", "j"), ("x", "ks")]


def phon(w):
    w = w.lower().replace("ड़", "r").replace("ढ़", "r")
    out = []
    for ch in w:
        if "ऀ" <= ch <= "ॿ":
            out.append(_DEV.get(ch, ""))  # vowels, matras, halant: dropped
        else:
            out.append(ch)
    w = "".join(out)
    for a, b in _ROM:
        w = w.replace(a, b)
    w = re.sub(r"[aeiouyh]", "", w)
    w = re.sub(r"(.)\1+", r"\1", w)
    return w or "_"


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


def gemini_take(text, voice):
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
                    model=model, contents=text,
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
            pip = [sys.executable, "-m", "pip", "install", "-q", "--no-cache-dir"]
            cpu = ["--extra-index-url", "https://download.pytorch.org/whl/cpu"]
            # CPU builds of torch first, so parler-tts doesn't pull the multi-GB CUDA builds (the runner's disk is small)
            subprocess.run(pip + ["torch", "torchaudio", "--index-url", "https://download.pytorch.org/whl/cpu"], check=True)
            subprocess.run(pip + ["git+https://github.com/huggingface/parler-tts.git"] + cpu, check=True)
            subprocess.run(pip + ["-U", "protobuf>=5.28", "sentencepiece"], check=True)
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
_WM = {}


def whisper_words(audio, hinglish, offset=0.0, vad=False, language=None):
    from faster_whisper import WhisperModel
    name = os.environ.get("WHISPER_MODEL") or ("small" if hinglish else "base.en")
    if name not in _WM:
        _WM[name] = WhisperModel(name, device="cpu", compute_type="int8")
    a16 = np.interp(np.linspace(0, len(audio) - 1, int(len(audio) * 16000 / SR)), np.arange(len(audio)), audio).astype(np.float32)
    segs, _ = _WM[name].transcribe(a16, word_timestamps=True, beam_size=5, vad_filter=vad, condition_on_previous_text=False,
                                   language=language or ("hi" if hinglish else "en"))
    return [(w.word.strip(), w.start + offset, w.end + offset) for s in segs for w in (s.words or [])]


def pause_split(audio, weights):
    """Line boundaries from the pauses in one continuous take: pick len(weights)-1 silent gaps, in order, closest to
    where the text lengths say each line should end (longer pauses preferred)."""
    hop = int(SR * 0.01)
    env = np.array([np.sqrt(np.mean(audio[i:i + hop] ** 2)) for i in range(0, len(audio) - hop, hop)])
    thr = max(1e-4, np.percentile(env, 90) * 0.06)
    quiet = env < thr
    gaps, i = [], 0
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]:
                j += 1
            if j - i >= 12 and i > 0 and j < len(quiet):  # >= 120 ms of silence inside the take
                gaps.append(((i + j) / 2 * 0.01, (j - i) * 0.01, i * 0.01, j * 0.01))
            i = j
        else:
            i += 1
    total = len(audio) / SR
    n = len(weights)
    cum, acc = [], 0
    for w in weights[:-1]:
        acc += w; cum.append(total * acc / sum(weights))
    G = len(gaps)
    if G < n - 1:
        return None
    INF = 1e18
    # dp[k][g]: best cost placing boundary k at gap g
    dp = [[INF] * G for _ in range(n - 1)]
    back = [[-1] * G for _ in range(n - 1)]
    for g in range(G):
        dp[0][g] = abs(gaps[g][0] - cum[0]) - 2.0 * gaps[g][1]
    for k in range(1, n - 1):
        best, bi = INF, -1
        for g in range(G):
            if g - 1 >= 0 and dp[k - 1][g - 1] < best:
                best, bi = dp[k - 1][g - 1], g - 1
            if bi >= 0:
                dp[k][g] = best + abs(gaps[g][0] - cum[k]) - 2.0 * gaps[g][1]
                back[k][g] = bi
    g = min(range(G), key=lambda x: dp[n - 2][x])
    chosen = []
    for k in range(n - 2, -1, -1):
        chosen.append(gaps[g]); g = back[k][g]
    chosen.reverse()
    bounds, start = [], 0.0
    for gp in chosen:
        bounds.append((start, gp[2])); start = gp[3]
    bounds.append((start, total))
    return bounds


def _near(a, b, i0, i1, j0, j1):
    """Ordered near-matches between a[i0:i1] and b[j0:j1] (small LCS with a similarity test)."""
    n, m = i1 - i0, j1 - j0
    if n <= 0 or m <= 0 or n * m > 40000:
        return []
    ok = lambda x, y: x != "_" and y != "_" and difflib.SequenceMatcher(a=x, b=y).ratio() >= 0.6
    D = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            D[i][j] = max(D[i + 1][j], D[i][j + 1], D[i + 1][j + 1] + 1 if ok(a[i0 + i], b[j0 + j]) else 0)
    out, i, j = [], 0, 0
    while i < n and j < m:
        if ok(a[i0 + i], b[j0 + j]) and D[i][j] == D[i + 1][j + 1] + 1:
            out.append((i0 + i, j0 + j)); i += 1; j += 1
        elif D[i + 1][j] >= D[i][j + 1]:
            i += 1
        else:
            j += 1
    return out


def align(keys, ww, total, lo0=None):
    """keys: normalised script tokens; ww: whisper (word, start, end). -> [(start, end)] per key, gaps interpolated."""
    n = len(keys)
    times = [None] * n
    b = [phon(norm(w)) for w, _, _ in ww]
    a = [phon(k) for k in keys]
    pairs = []
    for blk in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_matching_blocks() if keys and b else []:
        pairs += [(blk.a + k, blk.b + k) for k in range(blk.size)]
    # between exact anchors, also take near matches ("dkrtn" ~ "dkrsn"), keeping order
    full, prev = [], (-1, -1)
    for nxt in pairs + [(len(a), len(b))]:
        full += _near(a, b, prev[0] + 1, nxt[0], prev[1] + 1, nxt[1])
        if nxt[0] < len(a):
            full.append(nxt)
        prev = nxt
    for i, j in full:
        _, s, e = ww[j]
        times[i] = (s, e)
    matched = sum(1 for x in times if x)
    i = 0
    while i < n:
        if times[i] is not None:
            i += 1; continue
        j = i
        while j < n and times[j] is None:
            j += 1
        lo = times[i - 1][1] if i > 0 else (lo0 if lo0 is not None else (ww[0][1] if ww else 0.0))
        hi = times[j][0] if j < n else (ww[-1][2] if ww else total)
        hi = max(hi, lo + 0.03 * (j - i))
        wts = [max(2, len(keys[k])) for k in range(i, j)]
        tot, t = sum(wts), lo
        for k, wt in zip(range(i, j), wts):
            d = (hi - lo) * wt / tot
            times[k] = (t, t + d); t += d
        i = j
    for k in range(1, n):  # never run backwards in time
        a0 = max(times[k][0], times[k - 1][0] + 0.02)
        times[k] = (a0, max(times[k][1], a0 + 0.03))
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
        per_line.append((cap, groups, flat, voice))
        keys += flat
    times, matched = align(keys, ww, total)
    print(f"aligned {matched}/{len(keys)} words to the voice in one pass")
    if matched < 0.8 * len(keys):
        # Whisper drifted on the long take (common with Hinglish): cut the take into lines at its pauses,
        # then transcribe and align each short line on its own.
        bounds = pause_split(audio, [max(1, len(re.sub(r"\s", "", v))) for _, _, _, v in per_line])
        if bounds:
            first, got_first = times, matched
            times, got = [], 0
            for (cap, groups, flat, _), (s0, s1) in zip(per_line, bounds):
                chunk = audio[int(s0 * SR): int(s1 * SR)]
                wl = whisper_words(chunk, hinglish, offset=s0, vad=False) if len(chunk) > SR * 0.3 else []
                tl, m = align(flat, wl, s1, lo0=s0)
                tl = [(max(s0, a), min(s1, max(a + 0.04, b))) for a, b in tl]
                times += tl; got += m
            print(f"per-line pass: {len(bounds)} lines cut at pauses, aligned {got}/{len(keys)} words")
            if got < got_first:
                times = first
                print("kept the one-pass timing (it matched more words)")
    out, k = [], 0
    for cap, groups, flat, _ in per_line:
        nk = len(flat)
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


# ------------------------------------------------------------------------- take check
_PROMPT_ONLY = ("read this like warm confident indian storyteller telling friend true business story clear english medium "
                "pace natural pause every full stop light emphasis numbers twist words devanagari names hindi say them way "
                "native speaker would aloud exactly script nothing else spoken hinglish mixed people really talk delhi mumbai "
                "mixing naturally voice")


# Words of a voice direction that a business script hardly ever uses. Used on the English listen below.
_DIRECTION = set("storyteller storytelling narrator narrate voice accent hinglish mixing naturally pace medium warm "
                 "confident friendly aloud script tone".split())


def english_leak(audio, script):
    """Hinglish takes are transcribed as Hindi, which garbles or drops English instructions, so the start is also
    transcribed as English. -> direction words heard there that are not in the script."""
    heard = {norm(w) for w, _, _ in whisper_words(audio[:20 * SR], True, language="en")}
    return sorted((heard & _DIRECTION) - set(script))


def _ph(ws):
    return [phon(norm(w)) for w in ws]


def check_take(audio, lines, hinglish):
    """Listen to a TTS take before it is used. Cuts anything spoken before the hook (e.g. the style note read aloud),
    then checks that no prompt words remain, the hook is there and enough of the script is heard.
    -> (audio, report dict with ok + reason)."""
    ww = whisper_words(audio, hinglish)
    script = [norm(w) for t in (tokens(l, hinglish)[1] for l in lines) for w in t.split()]
    sph = set(_ph(script))
    prompt_words = set(_ph(_PROMPT_ONLY.split())) - sph - {"_"}
    prompt_words = {w for w in prompt_words if len(w) >= 3}
    hook = [norm(w) for w in tokens(lines[0], hinglish)[1].split()][:6]
    early = [x for x in ww if x[1] < 30.0]  # the hook is near the start; don't match its words later in the script
    a, b = _ph(hook), _ph([w for w, _, _ in early])
    blocks = [m for m in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_matching_blocks() if m.size]
    # the hook counts as heard where its own first words are heard in a row (one word for a one-word hook);
    # a later match of its words (e.g. "one lakh rupees" again in line 3) is never taken for the start
    first = [m for m in blocks if m.a == 0 and m.size >= min(2, len(a))]
    start = first[0].b if first else None
    cut = 0.0
    lead_leak = [w for w, _, _ in ww[:start or 0] if phon(norm(w)) in prompt_words]
    if start is not None and start > 0 and ww[start][1] > 1.0 and len(lead_leak) >= 2:
        lead = " ".join(w for w, _, _ in ww[:start])
        cut = max(0.0, ww[start][1] - 0.15)
        print(f"voice check: {cut:.1f}s spoken before the hook, cutting it: {lead[:200]}")
        audio = audio[int(cut * SR):]
        ww = [(w, s - cut, e - cut) for w, s, e in ww[start:]]
    leaked = [w for w, _, _ in ww if phon(norm(w)) in prompt_words]
    english = english_leak(audio, script) if hinglish else []
    keys = [k for k in script if k]
    _, matched = align(keys, ww, len(audio) / SR)
    cover = matched / max(1, len(keys))
    need = 0.55 if hinglish else 0.8
    rep = {"cut_lead_s": round(cut, 2), "hook_found": start is not None, "heard": round(cover, 2),
           "prompt_words": (leaked + english)[:12], "heard_start": " ".join(w for w, _, _ in ww[:12])}
    why = []
    if start is None and not hinglish:  # Hinglish whisper spells too loosely to insist on this
        why.append("hook not heard at the start")
    if len(leaked) >= 3:
        why.append(f"instruction words spoken: {' '.join(leaked[:8])}")
    if len(english) >= 2:
        why.append(f"English instructions spoken at the start: {' '.join(english)}")
    if cover < need:
        why.append(f"only {cover:.0%} of the script heard (need {need:.0%})")
    rep["ok"], rep["reason"] = not why, "; ".join(why)
    print(f"voice check: {'OK' if not why else 'FAILED: ' + rep['reason']} (heard {cover:.0%}; starts '{rep['heard_start']}')")
    return audio, rep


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
    audio, engine, check = None, a.engine, {}
    reuse = os.environ.get("REEL_VOICE_FILE", "").strip()
    if reuse and os.path.exists(reuse):  # re-time or re-render an earlier take without spending a TTS request
        audio, sr = sf.read(reuse, dtype="float32")
        audio = audio if audio.ndim == 1 else audio.mean(axis=1)
        assert sr == SR, f"{reuse} is {sr} Hz, expected {SR}"
        engine = "reused"
        print(f"reusing voice from {reuse}")
    elif engine == "gemini" and os.environ.get("GEMINI_API_KEY", "").strip():
        for attempt in range(2):  # a second request only if the first take fails the check
            try:
                take = trim(gemini_take("\n".join(voice_texts), os.environ.get("REEL_VOICE", "Charon")))
            except Exception as e:
                print(f"Gemini TTS unavailable ({str(e)[:200]}); using the free local voice instead")
                break
            take, check = check_take(take, lines, hinglish)
            if check["ok"]:
                audio = take
                break
            print(f"Gemini take {attempt + 1} failed the voice check; " + ("using the free local voice" if attempt else "trying once more"))
    if audio is None:
        engine = "indic"
        tts = Indic(hinglish)
        parts = []
        for i, t in enumerate(voice_texts):
            parts += [trim(tts.say(t, i)), np.zeros(int(0.35 * SR), np.float32)]
            print(f"voiced line {i}: {t}", flush=True)
        audio = np.concatenate(parts)
        check = dict(check_take(audio, lines, hinglish)[1], engine="indic")
    f = 1.0
    if engine != "reused":
        audio = np.concatenate([np.zeros(int(0.2 * SR), np.float32), audio])
    if engine != "reused" and len(audio) / SR > a.max:
        f = min(1.12, (len(audio) / SR) / (a.max - 0.5))
        print(f"voice {len(audio) / SR:.1f}s is long; speeding up x{f:.3f}")
        audio = tempo(audio, f)
    audio = audio / (np.max(np.abs(audio)) or 1) * 0.89
    sf.write(os.path.join(a.work, "voice.wav"), audio, SR)
    ww = whisper_words(audio, hinglish)
    print("whisper:", " ".join(w for w, _, _ in ww))
    tl = build_timing(lines, hinglish, audio, ww)
    dur = len(audio) / SR
    json.dump({"duration": round(dur, 3), "engine": engine, "tempo": round(f, 3), "voice_check": check, "lines": tl},
              open(os.path.join(a.work, "timing.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(f"voice {dur:.1f}s via {engine}")
    if dur < 60:
        print("warning: voice is under 60 s; the script is short")


if __name__ == "__main__":
    main()
