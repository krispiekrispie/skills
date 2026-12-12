import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {useLayout, useScene, useStudio} from '../ctx';
import {FitText} from '../parts/FitText';
import {Toon} from '../parts/Toon';
import {WorldBg} from '../parts/Worlds';
import {usePop} from '../parts/anim';
import type {Scene, ToonSpec} from '../types';

export const CartoonScene: React.FC<{scene: Scene}> = ({scene}) => {
  const f = useCurrentFrame();
  const {fps, width: w, height: h} = useVideoConfig();
  const L = useLayout();
  const {theme} = useStudio();
  const {frames, lead, voiceFrames} = useScene();
  const ground = L.v ? 0.66 : 0.78;
  const chars: ToonSpec[] = scene.characters?.length ? scene.characters : [{kind: 'blob'}];
  const speaker = scene.speaker ?? 0;
  const bubble = usePop(12);
  // voice window in this scene's local frames: [lead, lead + voiceFrames)
  const speaking = voiceFrames > 0 && f >= lead && f < lead + voiceFrames;
  const sc = ((L.v ? 0.3 : 0.34) * h) / 250; // character height = 30% / 34% of frame height
  return (
    <>
      <WorldBg world={scene.world ?? 'sky'} ground={ground} />
      <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
        {chars.map((c, i) => {
          const n = chars.length;
          const x = (c.x ?? (n === 1 ? 0.5 : 0.22 + (0.56 * i) / (n - 1))) * w;
          const y = (c.y ?? ground) * h + 6;
          const s = sc * (c.scale ?? (n > 2 ? 0.8 : 1));
          return (
            <g key={i} transform={`translate(${x},${y}) scale(${s})`}>
              <Toon spec={c} f={f} fps={fps} speaking={speaking && i === speaker} progress={Math.min(1, f / Math.max(1, frames))} />
            </g>
          );
        })}
      </svg>
      {scene.text ? (
        <div style={{position: 'absolute', left: L.padX, top: L.top * 0.8, width: L.cw}}>
          <FitText text={scene.text} maxW={L.cw} maxH={h * 0.1} max={96 * L.u} style={{fontFamily: theme.display, fontWeight: theme.weight, color: '#fff', textShadow: '0 5px 0 rgba(0,0,0,0.25)', WebkitTextStroke: `${6 * L.u}px rgba(30,27,75,0.9)`, paintOrder: 'stroke fill'}} />
        </div>
      ) : null}
      {scene.bubble ? <Bubble text={scene.bubble} cx={(chars[speaker]?.x ?? (chars.length === 1 ? 0.5 : 0.22 + (0.56 * speaker) / (chars.length - 1))) * w} top={h * (L.v ? 0.12 : 0.06) + (scene.text ? h * 0.1 : 0)} pop={bubble} /> : null}
    </>
  );
};

const Bubble: React.FC<{text: string; cx: number; top: number; pop: number}> = ({text, cx, top, pop}) => {
  const L = useLayout();
  const {theme} = useStudio();
  const fs = 56 * L.u;
  const bw = Math.min(L.cw * 0.92, Math.max(300 * L.u, text.length * fs * 0.58 + 100 * L.u));
  const left = Math.max(L.padX, Math.min(L.w - L.padX - bw, cx - bw / 2));
  const bh = L.h * 0.14;
  const tail = Math.max(40 * L.u, Math.min(bw - 40 * L.u, cx - left));
  return (
    <div style={{position: 'absolute', left, top, width: bw, height: bh, transform: `scale(${pop})`, transformOrigin: `${tail}px 100%`}}>
      <div style={{width: '100%', height: '100%', background: '#fff', border: `${5 * L.u}px solid #1F1A2E`, borderRadius: 44 * L.u, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 0 rgba(0,0,0,0.15)', boxSizing: 'border-box', padding: `0 ${24 * L.u}px`}}>
        <FitText text={text} maxW={bw - 48 * L.u - 10 * L.u} maxH={bh - 40 * L.u} max={fs} style={{fontFamily: theme.body, fontWeight: 800, color: '#1F1A2E'}} />
      </div>
      <div style={{position: 'absolute', left: tail - 18 * L.u, bottom: -22 * L.u, width: 36 * L.u, height: 36 * L.u, background: '#fff', borderRight: `${5 * L.u}px solid #1F1A2E`, borderBottom: `${5 * L.u}px solid #1F1A2E`, transform: 'rotate(45deg)'}} />
    </div>
  );
};
