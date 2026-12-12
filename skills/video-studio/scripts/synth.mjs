#!/usr/bin/env node
// Procedural audio, pure Node, zero dependencies. Original music + SFX generated from math only (no samples, no licences).
//   node synth.mjs music --mood upbeat --bpm 118 --key C --seconds 30 --seed 1 --out music.wav
//   node synth.mjs sfx --names whoosh,pop,ding --out dir/
import fs from 'node:fs';
import path from 'node:path';

const SR = 44100;
const TAU = Math.PI * 2;
const args = Object.fromEntries(process.argv.slice(3).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const cmd = process.argv[2];

function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const buf = (sec) => new Float32Array(Math.max(1, Math.floor(sec * SR)));
const exp = (t, k) => Math.exp(-t * k);

function writeWav(file, L, R) {
  const n = L.length, ch = R ? 2 : 1, data = Buffer.alloc(n * ch * 2);
  for (let i = 0; i < n; i++) {
    data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), (i * ch) * 2);
    if (R) data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), (i * ch + 1) * 2);
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20);
  h.writeUInt16LE(ch, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * ch * 2, 28); h.writeUInt16LE(ch * 2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.mkdirSync(path.dirname(path.resolve(file)), {recursive: true});
  fs.writeFileSync(file, Buffer.concat([h, data]));
}
const normalize = (arrs, peak = 0.89) => {
  let m = 0; for (const a of arrs) for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i]));
  if (m > 0) for (const a of arrs) for (let i = 0; i < a.length; i++) a[i] = (a[i] / m) * peak;
};
const lp = (x, c) => { let y = 0; for (let i = 0; i < x.length; i++) { y += c * (x[i] - y); x[i] = y; } return x; };
const hp = (x, c) => { let y = 0; for (let i = 0; i < x.length; i++) { y += c * (x[i] - y); x[i] -= y; } return x; };

// ---------- instruments (return mono arrays) ----------
const note = {
  pluck(f, d) { const o = buf(d); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = (Math.sin(TAU * f * t) + 0.45 * Math.sin(TAU * 2 * f * t) * exp(t, 14) + 0.2 * Math.sin(TAU * 3 * f * t) * exp(t, 20)) * exp(t, 9) * Math.min(1, t * 400); } return o; },
  marimba(f, d) { const o = buf(d); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * 4 * f * t) * exp(t, 40)) * exp(t, 7) * Math.min(1, t * 600); } return o; },
  bass(f, d) { const o = buf(d); for (let i = 0; i < o.length; i++) { const t = i / SR; const env = Math.min(1, t * 150) * Math.min(1, (d - t) * 60) * (0.55 + 0.45 * exp(t, 5)); o[i] = (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * 2 * f * t) + 0.12 * Math.sin(TAU * 3 * f * t)) * env; } return o; },
  pad(f, d) {
    const o = buf(d), det = [0.994, 1, 1.006];
    for (let i = 0; i < o.length; i++) { const t = i / SR; let s = 0; for (const k of det) for (let h = 1; h <= 6; h++) s += Math.sin(TAU * f * k * h * t) / h; const env = Math.min(1, t / 0.35) * Math.min(1, (d - t) / 0.5); o[i] = s * env * 0.22; }
    return lp(o, 0.09);
  },
  kick(d = 0.32) { const o = buf(d); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; ph += TAU * (45 + 110 * exp(t, 28)) / SR; o[i] = Math.sin(ph) * exp(t, 11) + (t < 0.004 ? 0.5 : 0); } return o; },
  snare(r, d = 0.22) { const o = buf(d); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = ((r() * 2 - 1) * 0.8 + Math.sin(TAU * 190 * t) * 0.5) * exp(t, 22); } return hp(o, 0.15); },
  hat(r, d = 0.07, open = false) { const o = buf(open ? 0.25 : d); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = (r() * 2 - 1) * exp(t, open ? 14 : 70); } return hp(hp(o, 0.5), 0.5); },
  tom(f, d = 0.45) { const o = buf(d); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; ph += TAU * (f + 40 * exp(t, 12)) / SR; o[i] = Math.sin(ph) * exp(t, 7); } return o; },
};

function addTo(dst, src, at, g = 1) { const s0 = Math.floor(at * SR); for (let i = 0; i < src.length && s0 + i < dst.length; i++) if (s0 + i >= 0) dst[s0 + i] += src[i] * g; }
function echo(x, delaySec, fb, mix) { const d = Math.floor(delaySec * SR), y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] + mix * (i >= d ? y[i - d] * fb + x[i - d] : 0); return y; }

// ---------- music ----------
const KEYS = {C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11};
const SCALES = {major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10]};
const MOODS = {
  upbeat: {bpm: 118, mode: 'major', prog: [0, 4, 5, 3], seventh: false, drums: 'four', bass: 'eighth', arp: 'pluck16', pad: 0.9, arpG: 0.5},
  calm: {bpm: 76, mode: 'major', prog: [0, 5, 3, 4], seventh: true, drums: 'none', bass: 'whole', arp: 'slow', pad: 1.3, arpG: 0.45},
  epic: {bpm: 92, mode: 'minor', prog: [0, 5, 2, 6], seventh: false, drums: 'epic', bass: 'pulse', arp: 'none', pad: 1.5, arpG: 0.3},
  playful: {bpm: 112, mode: 'major', prog: [0, 3, 4, 0], seventh: false, drums: 'light', bass: 'bounce', arp: 'marimba', pad: 0.0, arpG: 0.7},
  tech: {bpm: 104, mode: 'minor', prog: [0, 3, 5, 4], seventh: false, drums: 'four', bass: 'pulse16', arp: 'pluck16', pad: 0.7, arpG: 0.45},
};

function music({mood = 'upbeat', bpm, key = 'C', seconds = 30, seed = 1}) {
  const M = MOODS[mood] ?? MOODS.upbeat;
  bpm = Number(bpm) || M.bpm;
  const r = rng(Number(seed));
  const root = 48 + (KEYS[key] ?? 0); // C3 area
  const sc = SCALES[M.mode];
  const deg = (d) => root + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  const N = Math.floor((seconds + 1.5) * SR);
  const beat = 60 / bpm, step = beat / 4, bar = beat * 4;
  const bus = {pad: new Float32Array(N), bass: new Float32Array(N), arp: new Float32Array(N), drum: new Float32Array(N)};
  const nBars = Math.ceil((seconds + 1) / bar);
  const kick = note.kick(), snare = note.snare(r), hat = note.hat(r), ohat = note.hat(r, 0.07, true);
  for (let b = 0; b < nBars; b++) {
    const base = b * bar;
    const d0 = M.prog[b % M.prog.length];
    const chord = [d0, d0 + 2, d0 + 4].concat(M.seventh ? [d0 + 6] : []);
    if (M.pad) for (const d of chord) addTo(bus.pad, note.pad(mtof(deg(d) + 12), bar * 1.05), base, 0.17 * M.pad);
    const rootN = deg(d0) - 12;
    // bass
    if (M.bass === 'whole') addTo(bus.bass, note.bass(mtof(rootN), bar * 0.96), base, 0.6);
    for (let s = 0; s < 16; s++) {
      const t = base + s * step;
      if (M.bass === 'eighth' && s % 2 === 0) addTo(bus.bass, note.bass(mtof(rootN + (s % 8 === 6 ? 7 : 0)), step * 1.8), t, 0.55);
      if (M.bass === 'pulse' && s % 4 === 0) addTo(bus.bass, note.bass(mtof(rootN), step * 3.2), t, 0.6);
      if (M.bass === 'pulse16' && s % 2 === 0) addTo(bus.bass, note.bass(mtof(rootN + (s % 8 === 6 ? 12 : 0)), step * 1.6), t, 0.5);
      if (M.bass === 'bounce' && [0, 3, 8, 11].includes(s)) addTo(bus.bass, note.bass(mtof(rootN + (s === 11 ? 7 : 0)), step * 2.2), t, 0.6);
      // arp
      const pat = [0, 1, 2, 1, 2, 3, 2, 1];
      if (M.arp === 'pluck16') { const nn = deg(chord[pat[s % 8] % chord.length]) + 24; addTo(bus.arp, note.pluck(mtof(nn), 0.3), t, (s % 4 === 0 ? 0.55 : 0.32) * M.arpG); }
      if (M.arp === 'slow' && s % 4 === 0) { const nn = deg(chord[(s / 4) % chord.length]) + 24; addTo(bus.arp, note.pluck(mtof(nn), 0.9), t, 0.4 * M.arpG); }
      if (M.arp === 'marimba' && s % 2 === 0 && r() > 0.12) { const pent = [0, 2, 4, 7, 9]; const nn = root + 24 + pent[Math.floor(r() * 5)] + (d0 >= 4 ? 7 : 0); addTo(bus.arp, note.marimba(mtof(nn), 0.35), t, 0.5 * M.arpG); }
      // drums
      if (M.drums === 'four') { if (s % 4 === 0) addTo(bus.drum, kick, t, 0.9); if (s === 4 || s === 12) addTo(bus.drum, snare, t, 0.4); if (s % 4 === 2) addTo(bus.drum, ohat, t, 0.14); else if (s % 2 === 1) addTo(bus.drum, hat, t, 0.1); }
      if (M.drums === 'light') { if (s === 0 || s === 8) addTo(bus.drum, kick, t, 0.55); if (s === 4 || s === 12) addTo(bus.drum, snare, t, 0.25); if (s % 2 === 0) addTo(bus.drum, hat, t, 0.07); }
      if (M.drums === 'epic') { if (s === 0 || s === 10) addTo(bus.drum, kick, t, 1.0); if (s === 8) addTo(bus.drum, snare, t, 0.55); if (s === 14) addTo(bus.drum, note.tom(110), t, 0.6); if (s % 4 === 0) addTo(bus.drum, hat, t, 0.08); }
    }
  }
  bus.arp = echo(bus.arp, beat * 0.75, 0.38, 0.55);
  const L = new Float32Array(N), R = new Float32Array(N);
  const mixg = {pad: 0.75, bass: 0.85, arp: 0.8, drum: 0.8};
  const pan = {pad: 0.0, bass: 0.0, arp: 0.25, drum: 0.0};
  for (const k of Object.keys(bus)) for (let i = 0; i < N; i++) { const v = bus[k][i] * mixg[k]; L[i] += v * (1 - pan[k]); R[i] += v * (1 + pan[k]); }
  // simple pump (sidechain feel) on pad+arp following the kick grid for 'four' feel
  const total = Math.floor(seconds * SR);
  const L2 = L.slice(0, total), R2 = R.slice(0, total);
  for (let i = 0; i < L2.length; i++) { L2[i] = Math.tanh(L2[i] * 1.2); R2[i] = Math.tanh(R2[i] * 1.2); }
  normalize([L2, R2], 0.89);
  const fi = Math.floor(0.03 * SR), fo = Math.floor(Math.min(2.0, seconds / 3) * SR);
  for (let i = 0; i < fi; i++) { L2[i] *= i / fi; R2[i] *= i / fi; }
  for (let i = 0; i < fo; i++) { const g = i / fo; L2[total - 1 - i] *= g; R2[total - 1 - i] *= g; }
  return [L2, R2];
}

// ---------- sfx ----------
const SFX = {
  whoosh() { const r = rng(7), d = 0.7, o = buf(d); let y = 0; for (let i = 0; i < o.length; i++) { const t = i / SR, p = t / d; const c = 0.02 + 0.5 * Math.sin(Math.PI * p) ** 2; y += c * ((r() * 2 - 1) - y); o[i] = y * Math.sin(Math.PI * p) ** 1.5 * 2.2; } return o; },
  pop() { const o = buf(0.18); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; ph += TAU * (900 * exp(t, 30) + 180) / SR; o[i] = Math.sin(ph) * exp(t, 22) * 0.9; } return o; },
  ding() { const o = buf(1.4); const parts = [[1, 1], [2.756, 0.5], [5.404, 0.25], [8.93, 0.12]]; for (let i = 0; i < o.length; i++) { const t = i / SR; let s = 0; for (const [m, a] of parts) s += Math.sin(TAU * 1175 * m * t) * a * exp(t, 3 + m * 1.1); o[i] = s * 0.45 * Math.min(1, t * 800); } return o; },
  hit() { const r = rng(3), o = buf(0.5); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; ph += TAU * (38 + 90 * exp(t, 20)) / SR; o[i] = Math.sin(ph) * exp(t, 8) + (r() * 2 - 1) * exp(t, 40) * 0.7; } return lp(o, 0.5); },
  click() { const r = rng(5), o = buf(0.05); for (let i = 0; i < o.length; i++) o[i] = (r() * 2 - 1) * exp(i / SR, 160); return hp(o, 0.4); },
  riser() { const r = rng(9), d = 1.6, o = buf(d); let ph = 0, y = 0; for (let i = 0; i < o.length; i++) { const t = i / SR, p = t / d; ph += TAU * (200 + 1800 * p * p) / SR; y += (0.05 + 0.4 * p) * ((r() * 2 - 1) - y); o[i] = (Math.sin(ph) * 0.35 + y * 0.9) * p ** 1.3; } return o; },
  sparkle() { const r = rng(11), o = buf(0.9); for (let k = 0; k < 9; k++) { const f = 1800 + r() * 3500, at = k * 0.06; const n = Math.floor(0.4 * SR); for (let i = 0; i < n; i++) { const t = i / SR, j = Math.floor(at * SR) + i; if (j < o.length) o[j] += Math.sin(TAU * f * t) * exp(t, 12) * 0.18; } } return o; },
  boing() { const o = buf(0.55); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; ph += TAU * (260 + 140 * Math.sin(t * 38) * exp(t, 5) + 120 * exp(t, 6)) / SR; o[i] = Math.sin(ph) * exp(t, 6); } return o; },
};

if (cmd === 'music') {
  const [L, R] = music({mood: args.mood, bpm: args.bpm, key: args.key, seconds: Number(args.seconds ?? 30), seed: args.seed ?? 1});
  writeWav(args.out, L, R);
  console.log(`music ${args.mood ?? 'upbeat'} ${args.seconds ?? 30}s -> ${args.out}`);
} else if (cmd === 'sfx') {
  const names = (args.names ?? Object.keys(SFX).join(',')).split(',').filter(Boolean);
  for (const n of names) {
    if (!SFX[n]) { console.error('unknown sfx', n); process.exit(2); }
    const a = SFX[n](); normalize([a], 0.85); writeWav(path.join(args.out, n + '.wav'), a);
  }
  console.log(`sfx: ${names.join(', ')} -> ${args.out}`);
} else {
  console.log('usage: synth.mjs music|sfx ...'); process.exit(1);
}
