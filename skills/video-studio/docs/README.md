# Video Studio — локальная видеостудия кодом

Один файл `video.json` → готовый MP4 (1080p, 9:16 или 16:9) с озвучкой на русском/английском, оригинальной музыкой, эффектами, субтитрами, переходами и автопроверкой качества. Всё считается на вашем компьютере, без платных API.

## Установка (один раз)
```bash
node scripts/studio.mjs doctor              # что уже есть / чего не хватает (ничего не меняет)
node scripts/studio.mjs install             # движок + голоса в ~/.video-studio  (добавьте --with-manim для обучающих анимаций)
```
Нужны: Node ≥ 18, ffmpeg, Python ≥ 3.10 (всё бесплатно). Mac: `brew install node ffmpeg python`.

## Как пользоваться через Claude
Просто напишите: *«Сделай рилс 9:16 на русском про …»*, *«2D-мультик про кота и робота»*, *«обучающее видео про …»*. Skill `video-studio` сам напишет сценарий и раскадровку, соберёт `video.json`, отрендерит черновик, посмотрит кадры, исправит и выдаст MP4.

## Вручную
```bash
S=scripts/studio.mjs
node $S new my-reel --example reel-ru-ad     # шаблоны: reel-ru-ad, reel-en-edu, cartoon-2d, cartoon-3d, ad-16x9
# отредактируйте ~/VideoStudio/projects/my-reel/video.json
node $S draft my-reel                        # быстрый черновик + QA (out/qa/contact.jpg)
node $S build my-reel                        # финал: ~/VideoStudio/projects/my-reel/out/my-reel.mp4
```
Другие команды: `voices`, `check`, `qa`, `studio` (живой предпросмотр), `clip manim|blender …`.

## Что внутри
- `engine/` — Remotion-шаблон: сцены `title bullets stat quote image cta clip cartoon scene3d`, 5 стилей, переходы, караоке-субтитры, шрифты с кириллицей.
- `scripts/` — `studio.mjs` (CLI), `tts.py` (Piper), `synth.mjs` (музыка и SFX кодом), `qa.py` (проверка кадров и звука), шаблоны Blender/Manim.
- `examples/` — 5 готовых проектов-шаблонов (экономят токены).
- `references/` — подсказки для Claude (загружаются по требованию). `docs/AUDIT.md` — аудит безопасности/лицензий.

## Важно знать
- **Remotion** бесплатен для частных лиц и команд до 3 человек; иначе нужна платная лицензия (см. AUDIT.md).
- Для рекламы используйте голоса `commercial:true` (по умолчанию так и есть).
- Ваши существующие проекты студия не трогает: пишет только в `~/.video-studio` и `~/VideoStudio/projects`.
