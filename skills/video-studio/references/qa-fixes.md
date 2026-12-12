# QA report -> fixes

`draft`/`build`/`qa` print `PASS | WARN | FAIL` and write `out/qa/{report.json,contact.jpg,frames/}`. Automatic checks catch mechanics; **you must look at contact.jpg** for taste.

| message | cause | fix |
|---|---|---|
| resolution != expected | wrong `format` or stale render | rebuild; check `format` |
| codec/pix_fmt | non-final render | use `build` (re-encodes to yuv420p) |
| frame is blank/flat | scene with no content / missing `src` | add content; check `public/<src>` |
| content touches <edge> edge | long text or big emoji at the border | shorten text; reduce items; lower `emoji` use |
| content inside bottom 12% (vertical) | key content in platform UI zone | fewer bullet rows / shorter copy |
| black frames | clip with black start / missing media | trim clip; check path |
| frozen segment > 3.5 s | static scene too long | lower `sec`, split scene, add `sfx`/`anim`, use `cartoon anim` |
| silent gap > 2 s | scene with `sec` much longer than voice | lower `sec` or add narration |
| loudness off / true peak | draft file or hot music | run `build`; lower `music.volume` |
| narration N words (> 45) | scene too wordy | split into two scenes |
| `voice/index.json` stale | scenes added/removed | `studio.mjs tts <slug>` (draft/build do it) |

## Visual review checklist (contact sheet)
1. Every scene readable at thumbnail size (contrast, size). 2. No text/object cut by edges; cartoon heads not covered by bubble. 3. Captions not covering key content. 4. Style/colour consistent across scenes; variety of scene types (no 4 identical bullets). 5. 3D objects fully inside the frame. 6. Clip scenes: no double titles. 7. Last scene has the CTA/end card.
If one scene is doubtful: Read `out/qa/frames/sNNa.jpg` (55% of the scene) / `sNNb.jpg` (92%).

## Known limits
Word-level caption timing is estimated (+-0.2 s). Blender on CPU is slow (see clips-3d.md). Remotion first render downloads headless Chrome once (needs internet once; set `VS_BROWSER=/path/to/chromium` to reuse a local one; `VS_GL=angle` helps WebGL in containers).
