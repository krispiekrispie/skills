#!/usr/bin/env python3
"""Local TTS with Piper (offline). Reads video.json -> build/voice/*.wav + build/voice/index.json.

index.json: list aligned with scenes; each item is null or {file, dur, words:[{w,s,e}]} (seconds, relative to voice start).
Sentence boundaries come from Piper's own chunks; words are spread inside a sentence by character weight.
Cache: file name = hash(model, speed, text) so unchanged lines are never re-synthesized.
"""
import argparse, hashlib, json, os, re, sys, wave
from pathlib import Path

import numpy as np

try:
    from piper_tts import PiperVoice, SynthesisConfig
except ImportError:  # older piper-tts
    from piper import PiperVoice, SynthesisConfig  # type: ignore

HERE = Path(__file__).resolve().parent
HOME = Path(os.environ.get("VIDEO_STUDIO_HOME", Path.home() / ".video-studio"))


def load_registry():
    return json.loads((HERE / "voices.json").read_text(encoding="utf-8"))


def apply_pron(text, pron):
    for k, v in pron.items():
        text = re.sub(re.escape(k), v, text, flags=re.I)
    return text


def trim(a, sr, thr=0.012, keep=0.06):
    idx = np.where(np.abs(a) > thr)[0]
    if len(idx) == 0:
        return a
    s = max(0, idx[0] - int(keep * sr))
    e = min(len(a), idx[-1] + int(keep * sr))
    return a[s:e]


def spread_words(words, t0, t1):
    """Distribute words over [t0,t1] by weight = chars + pause for trailing punctuation."""
    ws = []
    for w in words:
        wt = len(re.sub(r"\W", "", w)) + 1.0
        if re.search(r"[,;:—-]$", w): wt += 2.5
        if re.search(r"[.!?…]$", w): wt += 4.0
        ws.append(max(1.0, wt))
    tot = sum(ws) or 1.0
    out, t = [], t0
    for w, wt in zip(words, ws):
        d = (t1 - t0) * wt / tot
        out.append({"w": w, "s": round(t, 3), "e": round(t + d * 0.92, 3)})
        t += d
    return out


def synth(voice, text, speed, sr_out=None):
    cfg = SynthesisConfig(length_scale=speed, volume=0.85, normalize_audio=True)
    parts, bounds, sr = [], [], 22050
    for ch in voice.synthesize(text, syn_config=cfg):
        sr = ch.sample_rate
        parts.append(trim(ch.audio_float_array.astype(np.float32), sr))
    gap = np.zeros(int(0.16 * sr), dtype=np.float32)
    audio, t = [], 0.0
    for i, p in enumerate(parts):
        if i:
            audio.append(gap); t += len(gap) / sr
        bounds.append((t, t + len(p) / sr))
        audio.append(p); t += len(p) / sr
    a = np.concatenate(audio) if audio else np.zeros(sr // 2, dtype=np.float32)
    # 40 ms fades remove clicks
    f = int(0.04 * sr)
    if len(a) > 2 * f:
        a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
    return a, sr, bounds


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--voices-dir", default=str(HOME / "voices"))
    a = ap.parse_args()
    proj = Path(a.project)
    spec = json.loads((proj / "video.json").read_text(encoding="utf-8"))
    reg = load_registry()
    voice_id = spec.get("voice", "__default__")
    out_dir = proj / "public" / "voice"
    out_dir.mkdir(parents=True, exist_ok=True)
    if voice_id is None:
        (out_dir / "index.json").write_text(json.dumps([None] * len(spec["scenes"])))
        print("voice: none (silent video)"); return 0
    if voice_id == "__default__":
        voice_id = reg["defaults"][spec.get("lang", "en")]
    if voice_id not in reg["voices"]:
        sys.exit(f"Unknown voice '{voice_id}'. Available: {', '.join(reg['voices'])}")
    meta = reg["voices"][voice_id]
    if meta["commercial"] is not True:
        print(f"WARNING: voice {voice_id} is not on Piper's commercial-safe list - personal use only unless you verify its MODEL_CARD.", file=sys.stderr)
    model = Path(a.voices_dir) / (meta["model"] + ".onnx")
    if not model.exists():
        sys.exit(f"Voice model missing: {model}\nRun: node scripts/studio.mjs install   (or: python -m piper.download_voices {meta['model']} --download-dir {a.voices_dir})")
    pron = {}
    if (proj / "pron.json").exists():
        pron = json.loads((proj / "pron.json").read_text(encoding="utf-8"))
    speed = float(spec.get("voiceSpeed", 1.0))
    voice = None
    index = []
    for i, sc in enumerate(spec["scenes"]):
        text = (sc.get("say") or "").strip()
        if not text:
            index.append(None); continue
        key = hashlib.sha1(f"{meta['model']}|{speed}|{apply_pron(text, pron)}".encode()).hexdigest()[:12]
        wav, meta_f = out_dir / f"{key}.wav", out_dir / f"{key}.json"
        if not (wav.exists() and meta_f.exists()):
            voice = voice or PiperVoice.load(str(model))
            audio, sr, bounds = synth(voice, apply_pron(text, pron), speed)
            pcm = (np.clip(audio, -1, 1) * 32767).astype(np.int16)
            with wave.open(str(wav), "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())
            dur = len(pcm) / sr
            sents = re.split(r"(?<=[.!?…])\s+", text)
            words = []
            if len(sents) == len(bounds):
                for s, (b0, b1) in zip(sents, bounds):
                    words += spread_words(s.split(), b0, b1)
            else:
                words = spread_words(text.split(), 0.0, dur)
            meta_f.write_text(json.dumps({"dur": round(dur, 3), "words": words}, ensure_ascii=False))
            print(f"  scene {i}: {dur:.2f}s  '{text[:48]}'")
        else:
            print(f"  scene {i}: cached")
        m = json.loads(meta_f.read_text())
        index.append({"file": f"voice/{key}.wav", "dur": m["dur"], "words": m["words"]})
    (out_dir / "index.json").write_text(json.dumps(index, ensure_ascii=False))
    print(f"voice: {voice_id} ({meta['model']}) -> {sum(1 for x in index if x)} lines")
    return 0


if __name__ == "__main__":
    sys.exit(main())
