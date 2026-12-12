# Script + storyboard

## Pace
RU narration ~2.3-2.6 words/s, EN ~2.6-3 words/s. Per scene <= 25 words (<= 45 hard limit, validator warns). 9:16: 20-40 s total (Reels/Shorts sweet spot), hard max 90 s. 16:9 explainer: 45-120 s. Scenes 2.5-6 s each; change something visible every <= 3 s.

## Structure (pick one)
- **Ad (9:16, 20-30 s)**: Hook (pain/question, <= 6 words) -> Problem (1 line) -> Solution + 3 benefits (`bullets`) -> Proof (`stat` or `quote`) -> CTA (one action). Never 2 CTAs.
- **Educational (9:16 or 16:9)**: Question hook -> 3 steps/ideas (`bullets`, or Manim clip) -> surprising number (`stat`) -> one-line takeaway (`quote`) -> follow/CTA.
- **Cartoon (16:9 or 9:16)**: setup (characters + world) -> problem -> attempt/funny beat -> resolution -> end card. One speaker per scene; short lines (<= 12 words), emotion in `anim`.
- **Product demo**: Hook -> 3 features (one scene each, `image` screenshots) -> outcome (`stat`) -> CTA.

## Hook formulas (first 1.5 s)
Question to the viewer's pain · "Stop doing X" · number + outcome ("2 минуты в день") · contrast ("Было / Стало") · curiosity gap. Put the hook BOTH in `title.text` and `say`.

## Storyboard table (show in chat, <= 8 rows)
| # | type | on-screen (<= 8 words) | say | sec | sfx |
Keep on-screen text different from narration (do not display what is said word for word - captions already do that).

## Russian text rules
Use «ёлочки», long dash with spaces " — ", ё where it changes the word. Numbers in `say` as words if espeak misreads (e.g. "двадцать один"), digits on screen. Brand/English words in RU narration: add to `pron.json` in the project: `{"Reels":"рилс","AI":"эй-ай"}` (applies to speech only, captions keep the original). Words with ambiguous stress (замок, мука) may be misread; Piper has no stress markup, so rephrase them in hooks. Keep sentences short: Piper pauses at . ! ? , reliably.

## Style by tone
Energetic ad -> `pop` + `upbeat` · calm education -> `clean` + `calm` · tech/dev -> `dark` + `tech` · kids/cartoon -> `kids` + `playful` · 3D/epic/music -> `neon` + `epic`.

## Licensing hygiene
Do not copy a real brand's name/claims; for demos use fictional brands (like "Ритм" in the example) and mark invented numbers as examples. Cloning a reference video: take pacing/structure/colour only, never footage or characters.
