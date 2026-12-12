#!/usr/bin/env node
// video-studio CLI. Zero npm deps. Everything local; no network calls except one-time installs.
import {spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.resolve(HERE, '..');
const HOME = process.env.VIDEO_STUDIO_HOME ?? path.join(os.homedir(), '.video-studio');
const ENGINE = path.join(HOME, 'engine');
const PROJECTS = process.env.VIDEO_STUDIO_PROJECTS ?? path.join(os.homedir(), 'VideoStudio', 'projects');
const win = process.platform === 'win32';
const VENV_BIN = path.join(HOME, 'venv', win ? 'Scripts' : 'bin');
const PY = fs.existsSync(path.join(VENV_BIN, win ? 'python.exe' : 'python')) ? path.join(VENV_BIN, win ? 'python.exe' : 'python') : 'python3';
const MOOD = {pop: 'upbeat', clean: 'calm', dark: 'tech', kids: 'playful', neon: 'epic'};
const TYPES = ['title', 'bullets', 'stat', 'quote', 'image', 'cta', 'clip', 'cartoon', 'scene3d'];

const die = (m) => { console.error('✖ ' + m); process.exit(1); };
const sh = (cmd, args, o = {}) => {
  const quiet = o.capture || (o.quiet && !process.stdout.isTTY); // long renders: keep agent logs short
  const r = spawnSync(cmd, args, {stdio: quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit', encoding: 'utf8', cwd: o.cwd, env: {...process.env, ...(o.env ?? {})}, maxBuffer: 256 * 1024 * 1024});
  if (r.error) die(`${cmd}: ${r.error.message}`);
  if (r.status !== 0 && !o.soft) die(`${cmd} ${args.slice(0, 3).join(' ')} failed (exit ${r.status})${quiet ? '\n' + (r.stderr || r.stdout).split('\n').filter((l) => !/^(Rendered|Encoded) \d+\/\d+/.test(l)).slice(-40).join('\n') : ''}`);
  return r;
};
const resolveProj = (a) => {
  if (!a) die('project path or name required');
  const p = fs.existsSync(a) ? path.resolve(a) : path.join(PROJECTS, a);
  if (!fs.existsSync(path.join(p, 'video.json'))) die(`no video.json in ${p}`);
  return p;
};
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const flag = (name, def) => { const i = process.argv.indexOf('--' + name); return i < 0 ? def : (process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[i + 1]); };

// ---------------- validate ----------------
function validate(spec) {
  const err = [], warn = [];
  if (!['ru', 'en'].includes(spec.lang)) err.push('lang must be "ru" or "en"');
  if (!['9:16', '16:9', '1:1'].includes(spec.format)) err.push('format must be "9:16", "16:9" or "1:1"');
  if (!Array.isArray(spec.scenes) || !spec.scenes.length) err.push('scenes[] is empty');
  (spec.scenes ?? []).forEach((s, i) => {
    const at = `scene ${i} (${s.type})`;
    if (!TYPES.includes(s.type)) err.push(`${at}: unknown type`);
    if (s.type === 'title' && !s.text) err.push(`${at}: needs "text"`);
    if (s.type === 'bullets' && !(s.items?.length)) err.push(`${at}: needs items[]`);
    if (s.type === 'bullets' && s.items?.length > 5) warn.push(`${at}: >5 bullets, text gets tiny`);
    if (s.type === 'stat' && typeof s.value !== 'number') err.push(`${at}: needs numeric "value"`);
    if ((s.type === 'image' || s.type === 'clip') && !s.src) err.push(`${at}: needs "src"`);
    if (s.src && !fs.existsSync(path.join(spec.__dir ?? '.', 'public', s.src))) warn.push(`${at}: public/${s.src} not found`);
    if (s.type === 'quote' && !s.text) err.push(`${at}: needs "text"`);
    if (s.type === 'cta' && !s.text) err.push(`${at}: needs "text"`);
    const words = (s.say ?? '').split(/\s+/).filter(Boolean).length;
    if (words > 45) warn.push(`${at}: narration ${words} words (>45) - split the scene`);
    if ((s.text ?? '').length > 70) warn.push(`${at}: text >70 chars`);
    for (const k of ['text', 'say', 'sub', 'title']) if (s[k] && /\s{2,}|—{2,}/.test(s[k])) warn.push(`${at}: odd spacing in ${k}`);
  });
  return {err, warn};
}

function loadSpec(dir) {
  const spec = readJson(path.join(dir, 'video.json'));
  spec.__dir = dir;
  const {err, warn} = validate(spec);
  delete spec.__dir;
  warn.forEach((w) => console.warn('⚠ ' + w));
  if (err.length) die('video.json invalid:\n  - ' + err.join('\n  - '));
  return spec;
}

// ---------------- steps ----------------
function stepTts(dir) {
  console.log('▶ voice (Piper, local)');
  sh(PY, [path.join(HERE, 'tts.py'), dir]);
}

async function stepProps(dir) {
  const spec = loadSpec(dir);
  const idxFile = path.join(dir, 'public', 'voice', 'index.json');
  let voices = spec.scenes.map(() => null);
  if (spec.voice !== null && fs.existsSync(idxFile)) voices = readJson(idxFile);
  if (voices.length !== spec.scenes.length) die('voice/index.json is stale (scene count changed) - run: studio tts');
  // clips: scene must be at least as long as the clip
  spec.scenes.forEach((s) => {
    if (s.type === 'clip' && s.src) {
      const f = path.join(dir, 'public', s.src);
      if (fs.existsSync(f)) {
        const r = sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], {capture: true, soft: true});
        const d = parseFloat(r.stdout);
        if (d > 0) s.sec = Math.max(s.sec ?? 0, Math.ceil(d * 10) / 10);
      }
    }
  });
  const {computeTimeline} = await import(pathToFileURL(path.join(SKILL, 'engine', 'src', 'timeline.mjs')).href);
  const tl = computeTimeline({spec, voices});
  const seconds = tl.total / tl.fps + 0.5;
  const pub = path.join(dir, 'public');
  // music (original, synthesized, cached by params)
  let musicFile = null;
  if (spec.music !== null) {
    const m = spec.music ?? {};
    const mood = m.mood ?? MOOD[spec.style ?? 'pop'];
    const key = crypto.createHash('sha1').update(JSON.stringify([mood, m.bpm, m.key, m.seed ?? 1, Math.ceil(seconds)])).digest('hex').slice(0, 10);
    musicFile = `audio/music-${key}.wav`;
    if (!fs.existsSync(path.join(pub, musicFile)))
      sh('node', [path.join(HERE, 'synth.mjs'), 'music', '--mood', mood, '--bpm', String(m.bpm ?? ''), '--key', m.key ?? 'C', '--seconds', String(Math.ceil(seconds)), '--seed', String(m.seed ?? 1), '--out', path.join(pub, musicFile)]);
  }
  // sfx
  const names = new Set(spec.autoSfx === false ? [] : ['whoosh']);
  spec.scenes.forEach((s) => (s.sfx ?? []).forEach((x) => names.add(x.name)));
  const sfxFiles = {};
  const missing = [...names].filter((n) => !fs.existsSync(path.join(pub, 'sfx', n + '.wav')));
  if (missing.length) sh('node', [path.join(HERE, 'synth.mjs'), 'sfx', '--names', missing.join(','), '--out', path.join(pub, 'sfx')]);
  names.forEach((n) => (sfxFiles[n] = `sfx/${n}.wav`));
  fs.mkdirSync(path.join(dir, 'build'), {recursive: true});
  fs.writeFileSync(path.join(dir, 'build', 'props.json'), JSON.stringify({spec, voices, musicFile, sfxFiles}));
  fs.writeFileSync(path.join(dir, 'build', 'timeline.json'), JSON.stringify({...tl, types: spec.scenes.map((s) => s.type), format: spec.format}));
  console.log(`▶ timeline: ${tl.scenes.length} scenes, ${(tl.total / tl.fps).toFixed(1)}s, ${tl.width}x${tl.height}@${tl.fps}`);
  return tl;
}

function engineCheck() {
  if (!fs.existsSync(path.join(ENGINE, 'node_modules', '.bin', 'remotion'))) die(`engine not installed at ${ENGINE}. Run: node ${path.join(HERE, 'studio.mjs')} install`);
}

function stepRender(dir, {draft = false} = {}) {
  engineCheck();
  const name = path.basename(dir);
  const out = path.join(dir, 'out');
  fs.mkdirSync(out, {recursive: true});
  const raw = path.join(out, draft ? 'draft.mp4' : `${name}.raw.mp4`);
  const args = ['remotion', 'render', 'src/index.ts', 'Video', raw, `--props=${path.join(dir, 'build', 'props.json')}`, `--public-dir=${path.join(dir, 'public')}`, '--log=warn', '--timeout=120000', '--audio-bitrate=192k'];
  if (draft) args.push('--scale=0.5', '--crf=30');
  if (flag('concurrency')) args.push(`--concurrency=${flag('concurrency')}`);
  if (flag('frames')) args.push(`--frames=${flag('frames')}`);
  console.log(`▶ render ${draft ? 'DRAFT (half size)' : 'FINAL'} → ${raw}`);
  sh(path.join(ENGINE, 'node_modules', '.bin', 'remotion'), args.slice(1), {cwd: ENGINE, quiet: true});
  if (draft) return raw;
  const final = path.join(out, `${name}.mp4`);
  console.log('▶ loudness normalize (-14 LUFS, TP -1.5) → ' + final);
  const hasAudio = sh('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', raw], {capture: true, soft: true}).stdout.includes('audio');
  // Remotion renders JPEG frames (fast) => full-range yuvj420p. Re-encode once to standard limited-range yuv420p for every player/platform.
  const v = ['-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-color_range', 'tv', '-movflags', '+faststart'];
  if (hasAudio) sh('ffmpeg', ['-y', '-v', 'error', '-i', raw, ...v, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', final]);
  else sh('ffmpeg', ['-y', '-v', 'error', '-i', raw, ...v, final]);
  fs.rmSync(raw, {force: true});
  return final;
}

function stepQa(dir, file) {
  console.log('▶ QA');
  const r = sh(PY, [path.join(HERE, 'qa.py'), dir, file], {soft: true});
  return r.status;
}

// ---------------- commands ----------------
const [, , cmd, a1, a2, a3] = process.argv;
const cmds = {
  doctor: () => sh('bash', [path.join(HERE, 'doctor.sh')], {soft: true}),
  install: () => sh('bash', [path.join(HERE, 'install.sh')]),
  voices: () => {
    const reg = readJson(path.join(HERE, 'voices.json'));
    for (const [id, v] of Object.entries(reg.voices)) {
      const have = fs.existsSync(path.join(HOME, 'voices', v.model + '.onnx'));
      console.log(`${id.padEnd(12)} ${v.lang} ${v.gender}  commercial:${String(v.commercial).padEnd(5)} ${have ? 'installed' : 'not installed'}  (${v.dataset})`);
    }
  },
  new: () => {
    const name = a1 ?? die('usage: new <name> [--example <ex>] [--format 9:16|16:9] [--lang ru|en]');
    const dir = path.join(PROJECTS, name);
    if (fs.existsSync(dir)) die(`${dir} already exists - refusing to overwrite`);
    const ex = flag('example', 'reel-ru-ad');
    const src = path.join(SKILL, 'examples', ex, 'video.json');
    if (!fs.existsSync(src)) die(`unknown example "${ex}". Available: ${fs.readdirSync(path.join(SKILL, 'examples')).join(', ')}`);
    fs.mkdirSync(path.join(dir, 'public'), {recursive: true});
    fs.mkdirSync(path.join(dir, 'out'), {recursive: true});
    const spec = readJson(src);
    if (flag('format')) spec.format = flag('format');
    if (flag('lang')) spec.lang = flag('lang');
    fs.writeFileSync(path.join(dir, 'video.json'), JSON.stringify(spec, null, 2));
    console.log(`✔ created ${dir}\n  edit video.json, then: node ${path.join(HERE, 'studio.mjs')} build ${name}`);
  },
  check: () => { const d = resolveProj(a1); loadSpec(d); console.log('✔ video.json valid'); },
  tts: () => stepTts(resolveProj(a1)),
  props: async () => { await stepProps(resolveProj(a1)); },
  draft: async () => { const d = resolveProj(a1); stepTts(d); await stepProps(d); const f = stepRender(d, {draft: true}); process.exitCode = stepQa(d, f); },
  render: async () => { const d = resolveProj(a1); await stepProps(d); stepRender(d); },
  qa: () => { const d = resolveProj(a1); const f = a2 ?? path.join(d, 'out', `${path.basename(d)}.mp4`); process.exitCode = stepQa(d, f); },
  build: async () => {
    const d = resolveProj(a1);
    stepTts(d); await stepProps(d);
    const f = stepRender(d);
    process.exitCode = stepQa(d, f);
    console.log(`\n✔ ${f}`);
  },
  clip: () => {
    const kind = a1, d = resolveProj(a2), file = a3;
    if (!file) die('usage: clip manim <project> <file.py> <SceneClass> [--res 1080,1920]  |  clip blender <project> <file.py> [--format 9:16]');
    const clips = path.join(d, 'public', 'clips');
    fs.mkdirSync(clips, {recursive: true});
    if (kind === 'manim') {
      const scene = process.argv[6] ?? die('scene class name required');
      const res = flag('res', fs.existsSync(path.join(d, 'video.json')) && readJson(path.join(d, 'video.json')).format === '16:9' ? '1920,1080' : '1080,1920');
      const media = path.join(d, 'build', 'manim');
      sh(path.join(VENV_BIN, win ? 'manim.exe' : 'manim'), ['render', '-r', res, '--fps', '30', '-v', 'WARNING', '--progress_bar', 'none', '--media_dir', media, '-o', scene, path.resolve(file), scene]);
      const found = sh('find', [media, '-name', scene + '.mp4'], {capture: true}).stdout.trim().split('\n').pop();
      fs.copyFileSync(found, path.join(clips, scene + '.mp4'));
      console.log(`✔ public/clips/${scene}.mp4  (use as {"type":"clip","src":"clips/${scene}.mp4"})`);
    } else if (kind === 'blender') {
      const fmt = flag('format', readJson(path.join(d, 'video.json')).format);
      const name = path.basename(file, '.py');
      const out = path.join(clips, name + '.mp4');
      sh(process.env.BLENDER ?? 'blender', ['-b', '--factory-startup', '-P', path.resolve(file), '--', '--out', out, '--format', fmt, ...(flag('quality') ? ['--quality', flag('quality')] : [])]);
      console.log(`✔ public/clips/${name}.mp4`);
    } else die('clip kind: manim | blender');
  },
  studio: () => { engineCheck(); sh(path.join(ENGINE, 'node_modules', '.bin', 'remotion'), ['studio', 'src/index.ts', `--public-dir=${path.join(resolveProj(a1), 'public')}`, `--props=${path.join(resolveProj(a1), 'build', 'props.json')}`], {cwd: ENGINE}); },
};
if (!cmd || !cmds[cmd]) {
  console.log(`video-studio  (home: ${HOME}, projects: ${PROJECTS})
  doctor | install | voices
  new <name> [--example reel-ru-ad|reel-en-edu|cartoon-2d|cartoon-3d|ad-16x9] [--format 9:16] [--lang ru]
  check <proj>     validate video.json
  draft <proj>     tts + half-size fast render + QA   (iterate here)
  build <proj>     tts + final 1080p render + loudnorm + QA
  tts|props|render|qa <proj>
  clip manim <proj> <file.py> <Scene> | clip blender <proj> <file.py>
  studio <proj>    open Remotion Studio preview`);
  process.exit(cmd ? 1 : 0);
}
await cmds[cmd]();
