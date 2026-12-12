import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {useStudio} from '../ctx';
import type {Timeline} from '../timeline.mjs';
import type {Props} from '../types';

type W = {w: string; s: number; e: number}; // absolute frames
type Chunk = {words: W[]; s: number; e: number};

/** Split narration words into short, readable caption chunks (<=4 words, <=26 chars, break on punctuation). */
export function buildChunks(p: Props, tl: Timeline): Chunk[] {
  const chunks: Chunk[] = [];
  p.voices.forEach((v, i) => {
    if (!v) return;
    const base = tl.scenes[i].voiceStart;
    const words: W[] = v.words.map((x) => ({w: x.w, s: base + x.s * tl.fps, e: base + x.e * tl.fps}));
    let cur: W[] = [];
    const flush = () => {
      if (cur.length) chunks.push({words: cur, s: cur[0].s, e: cur[cur.length - 1].e});
      cur = [];
    };
    const short = (x: string) => x.replace(/[^\p{L}\p{N}]/gu, '').length <= 3; // don't end a chunk on a tiny word (на, в, и, to, a)
    for (const w of words) {
      cur.push(w);
      const len = cur.map((x) => x.w).join(' ').length;
      const hard = /[.!?…,:;—]$/.test(w.w);
      if (hard || cur.length >= 4 || len >= 22) {
        if (!hard && cur.length > 1 && short(w.w)) { const keep = cur.pop()!; flush(); cur = [keep]; } else flush();
      }
    }
    flush();
  });
  return chunks;
}

export const Captions: React.FC<{chunks: Chunk[]}> = ({chunks}) => {
  const {theme, spec} = useStudio();
  const f = useCurrentFrame();
  const {width: w, height: h} = useVideoConfig();
  const v = h > w;
  const cfg = typeof spec.captions === 'object' ? spec.captions : {};
  const idx = chunks.findIndex((c, i) => f >= c.s - 2 && f < Math.max(c.e + 6, i + 1 < chunks.length ? chunks[i + 1].s : c.e + 6));
  if (idx < 0) return null;
  const c = chunks[idx];
  const size = (cfg.size ?? (v ? 64 : 54)) * (Math.min(w, h) / 1080);
  const pos = cfg.position ?? 'bottom';
  const y = v ? (pos === 'top' ? 0.14 : pos === 'middle' ? 0.45 : 0.7) : pos === 'top' ? 0.1 : pos === 'middle' ? 0.45 : 0.82;
  const pop = interpolate(f, [c.s - 2, c.s + 5], [0.85, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: w * 0.07, width: w * 0.86, top: h * y, display: 'flex', justifyContent: 'center', transform: `scale(${pop})`}}>
        <div style={{textAlign: 'center', fontFamily: theme.display, fontWeight: 800, fontSize: size, lineHeight: 1.12, color: '#fff', textTransform: 'none', WebkitTextStroke: `${size * 0.11}px rgba(0,0,0,0.85)`, wordSpacing: size * 0.16, paintOrder: 'stroke fill', textShadow: '0 6px 18px rgba(0,0,0,0.35)'}}>
          {c.words.map((x, i) => {
            const active = f >= x.s && f < x.e;
            return (
              <React.Fragment key={i}>
                <span style={{color: active ? theme.accent : '#fff', display: 'inline-block', transform: active ? 'scale(1.06)' : 'scale(1)'}}>{x.w}</span>
                {' '}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
