# Manim + Blender clips and 3D choices

## Which 3D?
| need | use | speed (4-core CPU) |
|---|---|---|
| cute 3D character/planet/cubes in a Reel | `scene3d` (three.js inside the spec) | draft ~25 s, final ~1-3 min |
| premium lit hero shot, custom props, camera moves | Blender clip (`scripts/blender_scene.py`) | Cycles CPU: ~3 s/frame at 540x960 -> a 4 s clip ~6 min draft; macOS/GPU: use `--engine eevee` (seconds) |
| math, graphs, diagrams, step-by-step logic | Manim clip (`scripts/manim_scene.py`) | seconds to a minute |

Default to `scene3d`. Use Blender only when the user wants cinematic 3D; warn about time on CPU-only machines and render a short draft first (`--frames 24 --scale 30`).

## Manim (educational)
1. Copy `scripts/manim_scene.py` to the project (`<proj>/manim/xxx.py`), edit `Explainer.construct`. Use `Text` (no LaTeX needed; `Tex/MathTex` require a LaTeX install). Helper `T()` auto-shrinks. Palette matches styles dark/neon.
2. `node S clip manim <slug> <proj>/manim/xxx.py Explainer` (res follows the project's format).
3. Spec: `{"type":"clip","src":"clips/Explainer.mp4","say":"..."}`. Clip is muted; narration comes from `say`. Scene length auto-extends to the clip.
4. Vertical video: keep the lower 35% empty (captions). Each clip <= 12 s; split long lessons into several clips/scenes.
Ideas: equation build-up, number line, bar-chart growth, function graph (`Axes`), geometry proof, flowchart, timeline.

## Blender
1. Copy `scripts/blender_scene.py`, edit the CONFIG block and scene section (hero, props, camera, colours). `bpy` API, Blender 4.0-5.x.
2. `node S clip blender <slug> <proj>/blender/xxx.py [--quality draft|final]` -> `public/clips/xxx.mp4` (video only).
3. Spec: `{"type":"clip","src":"clips/xxx.mp4","say":"..."}`.
Env: `BLENDER=/path/to/blender` if not on PATH (macOS: `/Applications/Blender.app/Contents/MacOS/Blender`). Distro builds may lack OpenImageDenoise (template handles it).
Do NOT use blender-mcp (socket executing arbitrary code, telemetry, paid third-party 3D APIs, GPL). Headless scripts do the same job for batch work.

## scene3d tips
Camera is fixed; the group moves. In 9:16 keep objects inside |x|<=2.2. `hero.kind=robot` has glowing eyes and antenna; `cat` has ears; `blob` is the friendliest. Add `objects3d` orbiting spheres/rings for richness.
