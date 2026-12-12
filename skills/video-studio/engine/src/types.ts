export type Format = '9:16' | '16:9' | '1:1';
export type TransitionName = 'fade' | 'slide' | 'wipe' | 'flip' | 'clock' | 'none';
export type SfxName = 'whoosh' | 'pop' | 'ding' | 'hit' | 'click' | 'riser' | 'sparkle' | 'boing';
export type BgName = 'gradient' | 'dots' | 'grid' | 'blobs' | 'solid';

export type Scene = {
  type: 'title' | 'bullets' | 'stat' | 'quote' | 'image' | 'cta' | 'clip' | 'cartoon' | 'scene3d';
  say?: string; // narration text (spoken + captioned)
  sec?: number; // min duration in seconds (actual = max(sec, voice + padding))
  transition?: TransitionName; // transition INTO this scene
  bg?: BgName;
  sfx?: {name: SfxName; t?: number}[]; // t = seconds from scene start (default 0.3)
  // generic text fields (meaning depends on type)
  text?: string;
  sub?: string;
  title?: string;
  items?: string[];
  value?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  label?: string;
  author?: string;
  button?: string;
  handle?: string;
  src?: string; // file inside project public/ (image or clip)
  fit?: 'cover' | 'contain';
  emoji?: string;
  // cartoon
  world?: 'sky' | 'room' | 'space' | 'city' | 'forest';
  characters?: ToonSpec[];
  speaker?: number; // which character talks (index)
  bubble?: string; // speech bubble text (defaults to none)
  // scene3d
  preset?: 'hero' | 'planet' | 'cubes' | 'coins';
  objects3d?: Obj3D[];
  hero?: {kind: 'blob' | 'robot' | 'cat'; color?: string};
};

export type ToonSpec = {
  kind: 'blob' | 'cat' | 'robot' | 'bunny';
  x?: number; // 0..1 across the frame
  y?: number; // 0..1 (ground line default 0.72)
  scale?: number;
  flip?: boolean;
  color?: string;
  anim?: 'idle' | 'jump' | 'wave' | 'walk' | 'dance';
};

export type Obj3D = {
  shape: 'sphere' | 'box' | 'cone' | 'torus' | 'cylinder' | 'icosa';
  color?: string;
  pos?: [number, number, number];
  scale?: number | [number, number, number];
  anim?: 'spin' | 'bob' | 'orbit' | 'none';
};

export type Spec = {
  title?: string;
  lang: 'ru' | 'en';
  format: Format;
  fps?: number;
  style?: StyleName;
  voice?: string | null; // voice id from voices.json, null = silent
  music?: {mood?: MusicMood; bpm?: number; key?: string; volume?: number; seed?: number} | null;
  captions?: boolean | {position?: 'bottom' | 'middle' | 'top'; size?: number};
  transitionFrames?: number;
  autoSfx?: boolean; // whoosh on each transition (default true)
  brand?: {name?: string; handle?: string; accent?: string};
  scenes: Scene[];
};

export type StyleName = 'pop' | 'clean' | 'dark' | 'kids' | 'neon';
export type MusicMood = 'upbeat' | 'calm' | 'epic' | 'playful' | 'tech';

export type VoiceInfo = {
  file: string; // relative to project public/
  dur: number; // seconds
  words: {w: string; s: number; e: number}[]; // times relative to voice start
};

export type Props = {
  spec: Spec;
  voices: (VoiceInfo | null)[];
  musicFile?: string | null;
  sfxFiles?: Record<string, string>;
};

export type Timed = {
  start: number; // frame in global timeline
  frames: number;
  transIn: number; // overlap with previous scene
  voiceStart: number; // absolute frame
  voiceFrames: number;
};
