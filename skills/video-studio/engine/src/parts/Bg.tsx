import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {useStudio} from '../ctx';
import type {BgName} from '../types';

export const Bg: React.FC<{variant?: BgName; seed?: string}> = ({variant = 'gradient', seed = 'bg'}) => {
  const {theme} = useStudio();
  const f = useCurrentFrame();
  const {width: w, height: h} = useVideoConfig();
  const ang = 135 + Math.sin(f / 90) * 25;
  const base = `linear-gradient(${ang}deg, ${theme.bg1}, ${theme.bg2})`;
  if (variant === 'solid') return <AbsoluteFill style={{background: theme.bg1}} />;
  const blobs = Array.from({length: variant === 'blobs' ? 5 : 2}, (_, i) => {
    const r = (k: string) => random(seed + k + i);
    const size = Math.max(w, h) * (0.35 + r('s') * 0.35);
    const x = r('x') * w + Math.sin(f / (50 + i * 13) + i) * 60 - size / 2;
    const y = r('y') * h + Math.cos(f / (60 + i * 11) + i) * 60 - size / 2;
    return <div key={i} style={{position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', background: `radial-gradient(circle, ${i % 2 ? theme.accent2 : theme.accent} 0%, transparent 68%)`, opacity: theme.light ? 0.3 : 0.38}} />;
  });
  const dot = theme.light ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.14)';
  const pattern =
    variant === 'dots'
      ? {backgroundImage: `radial-gradient(${dot} 3px, transparent 3.5px)`, backgroundSize: '44px 44px', backgroundPosition: `${f * 0.6}px ${f * 0.6}px`}
      : variant === 'grid'
        ? {backgroundImage: `linear-gradient(${dot} 2px, transparent 2px), linear-gradient(90deg, ${dot} 2px, transparent 2px)`, backgroundSize: '72px 72px', backgroundPosition: `0 ${f}px`}
        : {};
  return (
    <AbsoluteFill style={{background: base, overflow: 'hidden'}}>
      {blobs}
      <AbsoluteFill style={pattern} />
    </AbsoluteFill>
  );
};
