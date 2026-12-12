#!/usr/bin/env bash
# Read-only compatibility check. Changes NOTHING. Run it on the machine that will render.
HOME_DIR="${VIDEO_STUDIO_HOME:-$HOME/.video-studio}"
fail=0; warn=0
ok(){ printf "  ✔ %s\n" "$*"; }; w(){ printf "  ⚠ %s\n" "$*"; warn=$((warn+1)); }; bad(){ printf "  ✖ %s\n" "$*"; fail=$((fail+1)); }
OS="$(uname -s)"; ARCH="$(uname -m)"
echo "== System"
ok "$OS $ARCH"
if [ "$OS" = Darwin ]; then
  CORES="$(sysctl -n hw.ncpu)"; RAM=$(( $(sysctl -n hw.memsize) / 1073741824 )); CHIP="$(sysctl -n machdep.cpu.brand_string 2>/dev/null)"
  ok "CPU: $CHIP, $CORES cores, ${RAM} GB RAM"
  [ "$ARCH" = arm64 ] && ok "Apple Silicon: Remotion, Piper, Manim and Blender (Metal) all have native builds" || w "Intel Mac: works, renders slower"
else
  CORES="$(nproc)"; RAM=$(( $(grep MemTotal /proc/meminfo | awk '{print $2}') / 1048576 ))
  ok "CPU: $CORES cores, ${RAM} GB RAM"
  command -v nvidia-smi >/dev/null && ok "GPU: $(nvidia-smi --query-gpu=name --format=csv,noheader | head -1)" || w "no NVIDIA GPU detected (CPU render is fine for 2D/Remotion)"
fi
[ "$RAM" -ge 8 ] && ok "RAM ok for 1080p" || w "RAM < 8 GB: render with --concurrency 1"
FREE=$(df -Pk "$HOME" | awk 'NR==2{print int($4/1048576)}'); [ "$FREE" -ge 5 ] && ok "free disk: ${FREE} GB" || w "free disk < 5 GB (engine ~0.6 GB, voices ~63 MB each)"
echo "== Required tools"
if command -v node >/dev/null; then M=$(node -p 'process.versions.node.split(".")[0]'); [ "$M" -ge 18 ] && ok "node $(node -v)" || bad "node $(node -v) too old (need >= 18, 20+ recommended)"; else bad "node missing (https://nodejs.org)"; fi
command -v npm >/dev/null && ok "npm $(npm -v)" || bad "npm missing"
command -v ffmpeg >/dev/null && ok "ffmpeg $(ffmpeg -version | head -1 | cut -d' ' -f3)" || bad "ffmpeg missing ($( [ "$OS" = Darwin ] && echo 'brew install ffmpeg' || echo 'apt install ffmpeg'))"
command -v ffprobe >/dev/null && ok "ffprobe" || bad "ffprobe missing (ships with ffmpeg)"
PYV=""; for c in python3.12 python3.11 python3.13 python3.10 python3; do command -v $c >/dev/null && $c -c 'import sys;sys.exit(0 if sys.version_info>=(3,10) else 1)' 2>/dev/null && PYV=$c && break; done
[ -n "$PYV" ] && ok "python $($PYV -V 2>&1 | cut -d' ' -f2)" || bad "python >= 3.10 missing"
echo "== Studio install ($HOME_DIR)"
[ -x "$HOME_DIR/engine/node_modules/.bin/remotion" ] && ok "engine installed" || w "engine not installed -> studio.mjs install"
if [ -x "$HOME_DIR/venv/bin/python" ]; then
  "$HOME_DIR/venv/bin/python" -c "import piper_tts" 2>/dev/null && ok "piper-tts (local TTS)" || w "piper-tts missing in venv"
  "$HOME_DIR/venv/bin/python" -c "import numpy, PIL" 2>/dev/null && ok "numpy + Pillow (QA)" || w "numpy/Pillow missing in venv"
  [ -x "$HOME_DIR/venv/bin/manim" ] && ok "manim (optional)" || echo "  · manim not installed (optional: install.sh --with-manim)"
else w "python venv missing -> studio.mjs install"; fi
N=$(ls "$HOME_DIR/voices"/*.onnx 2>/dev/null | wc -l | tr -d ' '); [ "$N" -ge 1 ] && ok "$N Piper voice(s) installed" || w "no voices installed"
echo "== Optional"
BL="$(command -v blender || ls /Applications/Blender.app/Contents/MacOS/Blender 2>/dev/null)"
[ -n "$BL" ] && ok "Blender: $("$BL" --version 2>/dev/null | head -1)" || echo "  · Blender not installed (optional, for 3D clips)"
if [ -n "${VS_BROWSER:-}" ]; then ok "custom browser: $VS_BROWSER"; else echo "  · Remotion downloads its own headless Chrome on first render (needs internet once)"; fi
echo "== Existing projects"
echo "  · video-studio only writes inside $HOME_DIR and ~/VideoStudio/projects. Nothing else is touched."
echo
[ $fail -gt 0 ] && { echo "RESULT: $fail blocker(s), $warn warning(s)"; exit 1; } || echo "RESULT: ready ($warn warning(s))"
