---
name: video-studio
description: Local, free video studio that makes finished MP4 videos from code. Use whenever the user wants a video - Reels/Shorts/TikTok, ad, promo, educational or explainer clip, 2D or 3D cartoon, product video - with Russian or English voiceover, original background music + sound effects, subtitles, transitions, 9:16 or 16:9, 1080p. Also for "сделай видео/рилс/ролик/мультфильм/озвучку/сценарий и раскадровку". Writes script + storyboard, renders locally (Remotion, Piper TTS, Manim, Blender, procedural audio), then QA-checks frames and fixes them. No paid APIs, no cloud.
---

# Video Studio

One compact `video.json` per video -> `studio.mjs build` -> QA'd MP4. Never write React/CSS per video; edit JSON.

## Rules
- 100% local and free. No cloud TTS/video/music APIs, no keys, no uploads. Do not use ElevenLabs, Edge TTS, hosted MCPs.
- Never touch the user's existing projects. Work only in `~/VideoStudio/projects/<slug>/` and `~/.video-studio/`.
- Do not ask clarifying questions you can default. Defaults: Reels/ads/TikTok = 9:16, YouTube/edu/site = 16:9; 20-40 s; voice by language; style by tone (pop = ads, clean = edu, dark = tech, kids = cartoons, neon = 3D/music).
- Commercial use (ads for a business): use only voices with `commercial:true` (`studio.mjs voices`), and tell the user if they picked another.

## Commands (`S=<skill dir>/scripts/studio.mjs`, run with `node`)
| | |
|---|---|
| `doctor` / `install [--with-manim]` | check machine / install engine, venv, voices (once) |
| `new <slug> --example <ex>` | scaffold from nearest template: `reel-ru-ad` `reel-en-edu` `cartoon-2d` `cartoon-3d` `ad-16x9` |
| `draft <slug>` | voice + HALF-size fast render + QA (iterate here, ~20-60 s) |
| `build <slug>` | voice + final 1080p + loudness -14 LUFS + yuv420p + QA |
| `clip manim <slug> <file.py> <Scene>` / `clip blender <slug> <file.py>` | pre-render a clip into `public/clips/` |
| `check <slug>` `qa <slug>` `voices` `studio <slug>` | validate / re-run QA / list voices / live preview |

If `~/.video-studio/engine` is missing, run `install` first (needs Node >= 18, ffmpeg, Python >= 3.10; free).

## Workflow
1. **Script + storyboard** -> read `references/storyboard.md` (hooks, pacing, RU/EN rules). For Russian Reels also use the user's `reels-scriptwriter-pro` skill if available; polish RU narration with `pishi-chelovechno`/`humanizer` if available. Show the storyboard as a <=8-line table in chat; continue without waiting unless the user asked to review.
2. **Pick route** (can mix in one video):
   - text/infographic/ad/edu Reels -> scene types `title bullets stat quote image cta`
   - 2D cartoon -> `cartoon` scenes (built-in characters: blob, cat, robot, bunny; worlds: sky, room, space, city, forest)
   - 3D cartoon -> `scene3d` (three.js, fast). Premium hero shot -> Blender clip (slow, `references/clips-3d.md`)
   - math/diagrams/education -> Manim clip (`references/clips-3d.md`)
3. **Create**: `new <slug> --example <closest>`, then edit `video.json`. Read `references/spec.md` (scene fields, styles, voices, sfx, music). Reuse example structure; change text, say, style, characters.
4. **Draft loop** (max 3 rounds): `draft <slug>` -> read the QA lines -> **Read `out/qa/contact.jpg`** and judge: text readable, nothing clipped, captions don't cover content, style consistent, pacing, scene variety. Fix per `references/qa-fixes.md`. Open a single full-size `out/qa/frames/sNNa.jpg` only for a scene you doubt.
5. **Final**: `build <slug>` -> `out/<slug>.mp4` (+ `out/qa/report.json`). Deliver: path, duration, format, voice used, QA status, 1-2 lines on what could be tuned.

## Token economy
- Start from the nearest example; never start from empty JSON. Edit with small replacements.
- Draft output is already quiet; never paste render logs. TTS, music and SFX are cached by hash: re-running only re-renders what changed.
- Read only `contact.jpg` (one image) per round; full frames only on failures.
- Load only the one reference you need. `spec.md` is the only mandatory one.

## Quality bar (must hold before delivering)
QA = PASS or only reviewed warnings; every line of text fits (FitText guarantees it, but check tiny text); first 1.5 s has a hook; <= ~12 words on screen per beat; one idea per scene; captions on for any voiced video; vertical safe zone respected (top 10%, bottom 22% empty of key content); audio -14 LUFS, no clipping; no scene static > 3.5 s without motion.

## Extending the engine (rare)
New scene type: add `engine/src/scenes/X.tsx`, register in `engine/src/Video.tsx` (`SceneView`) and `types.ts`, re-run `install` to sync to `~/.video-studio/engine`. New voice: add to `scripts/voices.json` and download with `python -m piper_tts.download_voices <name> --download-dir ~/.video-studio/voices`.

Audit, licences and costs: `docs/AUDIT.md`. Human quick-start (RU): `docs/README.md`.
