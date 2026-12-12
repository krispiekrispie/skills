#!/usr/bin/env python3
"""Automatic QA for a rendered video. Local only (ffmpeg + numpy + Pillow).
Usage: qa.py <project_dir> <video.mp4>
Writes <proj>/out/qa/{report.json, contact.jpg, frames/*.jpg}. Exit 1 on errors, 0 on pass/warn.
Then LOOK at contact.jpg (Read tool) - automatic checks cannot judge taste.
"""
import json, re, subprocess, sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

proj, video = Path(sys.argv[1]), Path(sys.argv[2])
qa = proj / "out" / "qa"
(qa / "frames").mkdir(parents=True, exist_ok=True)
tl = json.loads((proj / "build" / "timeline.json").read_text())
spec = json.loads((proj / "video.json").read_text(encoding="utf-8"))
errors, warns, info = [], [], {}
TEXT_TYPES = {"title", "bullets", "stat", "quote", "cta"}
fmt = tl["format"]
W, H = tl["width"], tl["height"]
scale = 0.5 if "draft" in video.name else 1.0


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


# ---- container / streams ----
p = run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate:format=duration", "-of", "json", str(video)])
pj = json.loads(p.stdout or "{}")
vs = next((s for s in pj.get("streams", []) if s["codec_type"] == "video"), None)
aud = next((s for s in pj.get("streams", []) if s["codec_type"] == "audio"), None)
dur = float(pj.get("format", {}).get("duration", 0) or 0)
if not vs:
    errors.append("no video stream"); vs = {}
else:
    if (vs.get("width"), vs.get("height")) != (int(W * scale), int(H * scale)):
        errors.append(f"resolution {vs.get('width')}x{vs.get('height')} != expected {int(W*scale)}x{int(H*scale)} ({fmt})")
    if vs.get("codec_name") != "h264": errors.append(f"codec {vs.get('codec_name')} (want h264)")
    if vs.get("pix_fmt") != "yuv420p" and "draft" not in video.name: warns.append(f"pix_fmt {vs.get('pix_fmt')} (some players need yuv420p)")
exp = tl["total"] / tl["fps"]
if abs(dur - exp) > 0.4: warns.append(f"duration {dur:.2f}s vs timeline {exp:.2f}s")
has_voice = any(s.get("say") for s in spec["scenes"])
if (has_voice or spec.get("music") is not None) and not aud: errors.append("no audio stream although voice/music expected")
info.update(duration=round(dur, 2), size=f"{vs.get('width')}x{vs.get('height')}", audio=aud.get("codec_name") if aud else None)
if "reel" in str(spec.get("title", "")).lower() and fmt == "9:16" and dur > 90: warns.append("Reels/Shorts longer than 90s")

# ---- audio ----
if aud:
    r = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-af", "loudnorm=print_format=json", "-vn", "-f", "null", "-"])
    m = re.search(r"\{[^{}]*input_i[^{}]*\}", r.stderr, re.S)
    if m:
        ln = json.loads(m.group(0))
        lufs, tp = float(ln["input_i"]), float(ln["input_tp"])
        info.update(lufs=lufs, true_peak=tp)
        if "draft" not in video.name:
            if abs(lufs + 14) > 2.5: warns.append(f"loudness {lufs:.1f} LUFS (target -14 +-2.5)")
            if tp > -0.5: errors.append(f"true peak {tp:.1f} dBTP: clipping risk")
    r = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-af", "silencedetect=n=-50dB:d=2.0", "-vn", "-f", "null", "-"])
    sil = re.findall(r"silence_duration: ([0-9.]+)", r.stderr)
    if has_voice and sil: warns.append(f"{len(sil)} silent gap(s) >2s (longest {max(map(float, sil)):.1f}s)")

# ---- video: black / freeze ----
r = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-vf", "blackdetect=d=0.3:pix_th=0.02,freezedetect=n=0.002:d=3.5", "-an", "-f", "null", "-"])
if "black_start" in r.stderr: errors.append("black frames detected (>0.3s)")
fz = re.findall(r"freeze_duration: ([0-9.]+)", r.stderr)
if fz: warns.append(f"{len(fz)} frozen segment(s) >3.5s (longest {max(map(float, fz)):.1f}s) - add motion or shorten")

# ---- frames ----
def grab(t, out):
    run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(video), "-frames:v", "1", "-q:v", "3", str(out)])
    return Image.open(out).convert("RGB") if out.exists() else None

def strong_ratio(g, sl, thr=45):
    return float((g[sl] > thr).mean())

thumbs = []
vertical = H > W
for i, s in enumerate(tl["scenes"]):
    t_in = s["start"] + s["transIn"]
    nxt = tl["scenes"][i + 1]["transIn"] if i + 1 < len(tl["scenes"]) else 0
    vis = max(4, s["frames"] - s["transIn"] - nxt)
    typ = tl["types"][i]
    for tag, k in (("a", 0.55), ("b", 0.92)):
        t = (t_in + vis * k) / tl["fps"]
        t = min(t, max(0, dur - 0.08))
        fp = qa / "frames" / f"s{i:02d}{tag}.jpg"
        im = grab(t, fp)
        if im is None:
            errors.append(f"scene {i}: cannot extract frame at {t:.2f}s"); continue
        a = np.asarray(im.convert("L"), dtype=np.float32)
        if a.std() < 5: errors.append(f"scene {i} ({typ}) @ {t:.1f}s: frame is blank/flat")
        if typ in TEXT_TYPES:
            gy, gx = np.gradient(a)
            g = np.hypot(gx, gy)
            h, w = a.shape
            e = max(6, int(10 * scale))
            sides = {"left": (slice(None), slice(0, e)), "right": (slice(None), slice(w - e, w)), "top": (slice(0, e), slice(None)), "bottom": (slice(h - e, h), slice(None))}
            for name, sl in sides.items():
                if strong_ratio(g, sl) > 0.02: warns.append(f"scene {i} ({typ}): content touches {name} edge (clipped/overflow?)")
            if vertical and strong_ratio(g, (slice(int(h * 0.88), h), slice(None))) > 0.012:
                warns.append(f"scene {i} ({typ}): content inside bottom 12% (platform UI overlaps)")
        if tag == "a": thumbs.append((i, typ, im))

# ---- contact sheet ----
if thumbs:
    tw = 270 if vertical else 360
    th = int(tw * H / W)
    cols = min(len(thumbs), 6 if vertical else 4)
    rows = (len(thumbs) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (tw + 8) + 8, rows * (th + 30) + 8), (24, 24, 28))
    d = ImageDraw.Draw(sheet)
    for n, (i, typ, im) in enumerate(thumbs):
        x, y = 8 + (n % cols) * (tw + 8), 8 + (n // cols) * (th + 30)
        sheet.paste(im.resize((tw, th)), (x, y + 22))
        d.text((x, y + 4), f"#{i} {typ}", fill=(255, 255, 255))
    sheet.save(qa / "contact.jpg", quality=88)

status = "FAIL" if errors else ("WARN" if warns else "PASS")
rep = {"status": status, "errors": errors, "warnings": warns, "info": info, "contact_sheet": str(qa / "contact.jpg")}
(qa / "report.json").write_text(json.dumps(rep, indent=2, ensure_ascii=False))
print(f"QA {status}  {info}")
for e in errors: print("  ✖", e)
for w in warns: print("  ⚠", w)
print(f"  contact sheet: {qa/'contact.jpg'}  (open it and check visually)")
sys.exit(1 if errors else 0)
