# Voice, music, SFX

## Voice (Piper, offline)
`studio.mjs voices` lists ids. RU: `ru-denis` (m, CC0), `ru-dmitri` (m, CC0), `ru-irina` (f, licence unverified -> personal use only). EN: `en-kathleen` (f, CC0), `en-joe` (m, CC0), `en-ljspeech` (f, public domain). Only `commercial:true` voices are safe for ads (Piper's own commercial list; chain checked). Default RU/EN voices already are.
`voiceSpeed` < 1 = faster (length_scale), e.g. 0.92 for punchy Reels; > 1 slower. Per-line cache: unchanged `say` is never re-synthesized.
Word timings for captions: sentence boundaries from Piper, words spread by character weight -> accurate to ~100-200 ms, fine for karaoke highlight.
Pronunciation fixes: `<proj>/pron.json` `{"Reels":"рилс"}`. Silent video: `"voice": null`.
More voices (other languages/speakers): `~/.video-studio/venv/bin/python -m piper_tts.download_voices <voice> --download-dir ~/.video-studio/voices`, then add to `scripts/voices.json` with its licence (check the voice's MODEL_CARD and the whole training chain).

## Music (original, synthesized by `scripts/synth.mjs`, zero licence issues)
Moods: upbeat (118 bpm major, four-on-floor, plucks) · calm (76, 7th pads) · epic (92 minor, toms, big pad) · playful (112, marimba) · tech (104 minor, 16th arp, pulse bass). Params: `bpm`, `key` (C..B, flats like Bb), `seed` (change for a different melody), `volume` (0.15-0.25 with voice). Music ducks automatically under narration (-72%) and fades in/out. Different tune: bump `seed`. Cached by params.
Manual: `node scripts/synth.mjs music --mood epic --bpm 90 --key D --seconds 30 --seed 4 --out x.wav`.

## SFX (procedural)
whoosh (auto on transitions) · pop (item appears) · ding (number/win) · hit (impact/drop) · click · riser (build-up before reveal, t = start of the build) · sparkle (CTA/magic) · boing (cartoon). Place with `sfx:[{"name":"pop","t":0.6}]`. Do not stack > 2 per second.

## Loudness
Final pass: -14 LUFS integrated, true peak -1.5 dBTP, AAC 192k/48 kHz (Instagram/TikTok/YouTube standard). QA warns outside +-2.5 LU.
