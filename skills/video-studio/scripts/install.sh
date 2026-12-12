#!/usr/bin/env bash
# video-studio installer. FREE tools only. Never uses sudo, never touches your existing projects.
# Writes ONLY to: $VIDEO_STUDIO_HOME (default ~/.video-studio) and creates ~/VideoStudio/projects (empty).
#   bash install.sh [--with-manim] [--no-voices] [--voices "ru_RU-denis-medium en_US-kathleen-medium"]
set -euo pipefail
SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOME_DIR="${VIDEO_STUDIO_HOME:-$HOME/.video-studio}"
WITH_MANIM=0; NO_VOICES=0
VOICES="ru_RU-denis-medium ru_RU-dmitri-medium en_US-kathleen-medium en_US-joe-medium"
while [ $# -gt 0 ]; do case "$1" in
  --with-manim) WITH_MANIM=1;; --no-voices) NO_VOICES=1;; --voices) VOICES="$2"; shift;;
  *) echo "unknown flag $1"; exit 2;; esac; shift; done

ok(){ printf "  ✔ %s\n" "$*"; }; bad(){ printf "  ✖ %s\n" "$*"; }; step(){ printf "\n▶ %s\n" "$*"; }
OS="$(uname -s)"
hint_ffmpeg(){ [ "$OS" = Darwin ] && echo "brew install ffmpeg" || echo "sudo apt install ffmpeg   (or your distro's package)"; }

step "Prerequisites"
command -v node >/dev/null || { bad "Node.js missing -> install Node 20+ from https://nodejs.org (free)"; exit 1; }
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 18 ] && ok "node $(node -v)" || { bad "Node >= 18 required (have $(node -v))"; exit 1; }
command -v npm >/dev/null && ok "npm $(npm -v)" || { bad "npm missing"; exit 1; }
if command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null; then ok "ffmpeg $(ffmpeg -version | head -1 | cut -d' ' -f3)"; else bad "ffmpeg/ffprobe missing -> $(hint_ffmpeg)"; exit 1; fi
PYBIN=""; for c in python3.12 python3.11 python3.13 python3.10 python3; do
  if command -v "$c" >/dev/null && "$c" -c 'import sys; sys.exit(0 if sys.version_info>=(3,10) else 1)' 2>/dev/null; then PYBIN="$c"; break; fi; done
[ -n "$PYBIN" ] && ok "python $($PYBIN -V 2>&1 | cut -d' ' -f2)" || { bad "Python >= 3.10 missing -> https://www.python.org/downloads/ (or brew install python)"; exit 1; }

step "Engine (Remotion, pinned 4.0.549 - free for individuals & teams up to 3 people) -> $HOME_DIR/engine"
mkdir -p "$HOME_DIR/engine" "$HOME/VideoStudio/projects"
cp -R "$SKILL_DIR/engine/." "$HOME_DIR/engine/"
( cd "$HOME_DIR/engine" && if [ -f package-lock.json ]; then npm ci --no-audit --no-fund --loglevel=error; else npm install --no-audit --no-fund --loglevel=error; fi )
ok "engine installed"

step "Python venv (Piper TTS, Pillow, numpy) -> $HOME_DIR/venv"
if [ ! -x "$HOME_DIR/venv/bin/python" ]; then
  if command -v uv >/dev/null; then uv venv "$HOME_DIR/venv" --python "$PYBIN" >/dev/null; else "$PYBIN" -m venv "$HOME_DIR/venv"; fi
fi
PIP=("$HOME_DIR/venv/bin/python" -m pip)
if command -v uv >/dev/null; then UVPIP=(uv pip install --python "$HOME_DIR/venv/bin/python" -q); "${UVPIP[@]}" piper-tts numpy pillow;
else "${PIP[@]}" install -q --upgrade pip && "${PIP[@]}" install -q piper-tts numpy pillow; fi
"$HOME_DIR/venv/bin/python" -c "import piper_tts, numpy, PIL; print('  ✔ piper-tts, numpy, Pillow import OK')"

if [ "$NO_VOICES" = 0 ]; then
  step "Voices (one-time download from huggingface.co/rhasspy/piper-voices) -> $HOME_DIR/voices"
  mkdir -p "$HOME_DIR/voices"
  # shellcheck disable=SC2086
  ( cd "$HOME_DIR/voices" && "$HOME_DIR/venv/bin/python" -m piper_tts.download_voices $VOICES ) && ok "voices: $VOICES" || bad "voice download failed - re-run later"
fi

if [ "$WITH_MANIM" = 1 ]; then
  step "Manim Community (MIT) for educational math/diagram animations"
  if [ "$OS" = Darwin ]; then echo "  (needs: brew install cairo pango pkg-config)"; else echo "  (needs: libcairo2-dev libpango1.0-dev pkg-config python3-dev; apt install them first)"; fi
  if command -v uv >/dev/null; then uv pip install --python "$HOME_DIR/venv/bin/python" -q manim; else "${PIP[@]}" install -q manim; fi \
    && ok "manim installed" || bad "manim failed - install the system libs above and re-run with --with-manim"
fi

step "Optional (free): Blender for photoreal/3D clips"
if command -v blender >/dev/null || [ -x "/Applications/Blender.app/Contents/MacOS/Blender" ]; then ok "Blender found"; else
  echo "  not installed. macOS: brew install --cask blender   |  Linux: sudo apt install blender  |  or https://www.blender.org/download/"; fi

step "Done"
echo "  Next: node $SKILL_DIR/scripts/studio.mjs doctor"
echo "        node $SKILL_DIR/scripts/studio.mjs new demo --example reel-ru-ad && node $SKILL_DIR/scripts/studio.mjs build demo"
