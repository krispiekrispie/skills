# video.json reference

```json
{ "title":"", "lang":"ru|en", "format":"9:16|16:9|1:1", "fps":30,
  "style":"pop|clean|dark|kids|neon", "voice":"ru-denis|ru-dmitri|ru-irina|en-kathleen|en-joe|en-ljspeech|null",
  "voiceSpeed":1.0, "music":{"mood":"upbeat|calm|epic|playful|tech","bpm":null,"key":"C","volume":0.2,"seed":1}|null,
  "captions":true|false|{"position":"bottom|middle|top","size":64}, "autoSfx":true, "transitionFrames":12,
  "brand":{"handle":"@x","accent":"#hex"}, "scenes":[ ... ] }
```
Defaults: voice = ru-denis / en-kathleen, music mood from style, captions on when any scene has `say`.

## Scene fields (all scenes)
`type`, `say` (narration: spoken AND captioned), `sec` (minimum seconds; real length = max(sec, voice + padding)), `transition` (INTO this scene: fade|slide|wipe|flip|clock|none; default from style), `bg` (gradient|dots|grid|blobs|solid), `sfx` [{name: whoosh|pop|ding|hit|click|riser|sparkle|boing, t: seconds from scene start}]. A whoosh plays on every transition automatically.

## Types
| type | fields | notes |
|---|---|---|
| `title` | text, sub?, emoji? | hook / chapter / end card. text <= 6 words ideal |
| `bullets` | title?, items[2-4] | cards reveal over the voice; items <= 8 words |
| `stat` | value (number), prefix?, suffix?, decimals?, label?, sub? | count-up; `suffix:"%"` |
| `quote` | text, author? | |
| `image` | src, text?, fit? | `src` relative to project `public/`; Ken-Burns zoom |
| `cta` | text, button?, handle? | last scene |
| `clip` | src, text?, fit? | mp4 from Manim/Blender/any, muted; scene auto-extends to clip length. Clip already has its own titles -> omit `text` |
| `cartoon` | world, characters[], speaker, bubble?, text? | see below |
| `scene3d` | preset, hero?, objects3d?, text? | see below |

### cartoon
`world`: sky room space city forest. `characters`: `{kind: blob|cat|robot|bunny, x:0..1, scale?, flip?, color?, anim: idle|jump|wave|walk|dance}` (1-3 characters; x auto-spreads if omitted). `speaker` = index of the talking character (mouth moves while `say` plays). `bubble` = speech text above the speaker. `text` = title strip at the top.

### scene3d
`preset`: `hero` (character `hero:{kind: blob|robot|cat, color}`), `planet`, `cubes`, `coins`. Extra primitives: `objects3d:[{shape: sphere|box|cone|torus|cylinder|icosa, color, pos:[x,y,z], scale, anim: spin|bob|orbit|none}]` (keep |x|<=2.2, |y|<=2.5 in 9:16). `text` = title above.

## Styles
pop (violet/pink, Rubik, slide) · clean (light, Manrope, fade) · dark (navy/lime, wipe) · kids (sky/mint, bouncy) · neon (purple/cyan, Unbounded, flip). Fonts bundle Cyrillic + Latin, offline.

## Sizing rules baked in
9:16 = 1080x1920, 16:9 = 1920x1080. Vertical safe zone: top 10%, bottom 22-36% (captions band at ~70%). All text auto-shrinks to fit (FitText); keep copy short instead of relying on it.
