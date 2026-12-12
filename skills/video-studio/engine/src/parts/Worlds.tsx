import React from 'react';
import {random, useCurrentFrame, useVideoConfig} from 'remotion';

type World = 'sky' | 'room' | 'space' | 'city' | 'forest';

const Cloud: React.FC<{x: number; y: number; s: number}> = ({x, y, s}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} fill="#fff" opacity={0.95}>
    <ellipse cx={0} cy={0} rx={90} ry={34} /><ellipse cx={-45} cy={-18} rx={42} ry={34} /><ellipse cx={22} cy={-30} rx={52} ry={42} />
  </g>
);

/** Full-frame SVG background. `ground` = y (0..1) where characters stand. */
export const WorldBg: React.FC<{world: World; ground: number}> = ({world, ground}) => {
  const f = useCurrentFrame();
  const {width: w, height: h} = useVideoConfig();
  const gy = h * ground;
  const drift = (sp: number, off = 0) => ((f * sp + off) % (w + 400)) - 200;
  const stars = Array.from({length: 70}, (_, i) => ({x: random('sx' + i) * w, y: random('sy' + i) * h * 0.85, r: 1.5 + random('sr' + i) * 3.5, p: random('sp' + i) * 6}));
  if (world === 'space')
    return (
      <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
        <defs><linearGradient id="sp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0B0630" /><stop offset="1" stopColor="#3B0764" /></linearGradient></defs>
        <rect width={w} height={h} fill="url(#sp)" />
        {stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={0.5 + 0.5 * Math.sin(f / 10 + s.p)} />)}
        <g transform={`translate(${w * 0.78},${h * 0.2})`}><circle r={w * 0.14} fill="#F472B6" /><ellipse rx={w * 0.24} ry={w * 0.05} fill="none" stroke="#FDE68A" strokeWidth={14} transform="rotate(-18)" /><circle cx={-w * 0.04} cy={-w * 0.04} r={w * 0.03} fill="#F9A8D4" /></g>
        <circle cx={w * 0.14} cy={h * 0.3} r={w * 0.06} fill="#60A5FA" />
        <ellipse cx={w * 0.5} cy={gy + h * 0.1} rx={w * 0.9} ry={h * 0.16} fill="#4C1D95" /><ellipse cx={w * 0.5} cy={gy + h * 0.115} rx={w * 0.9} ry={h * 0.15} fill="#6D28D9" />
      </svg>
    );
  if (world === 'room')
    return (
      <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
        <rect width={w} height={h} fill="#FDE68A" /><rect y={gy} width={w} height={h - gy} fill="#C08457" />
        <rect y={gy - 14} width={w} height={14} fill="#92400E" />
        <g transform={`translate(${w * 0.18},${h * 0.12})`}><rect width={w * 0.3} height={h * 0.2} rx={14} fill="#7DD3FC" stroke="#92400E" strokeWidth={12} /><line x1={w * 0.15} y1={0} x2={w * 0.15} y2={h * 0.2} stroke="#92400E" strokeWidth={10} /><Cloud x={w * 0.07 + Math.sin(f / 40) * 10} y={h * 0.08} s={0.3} /></g>
        <rect x={w * 0.62} y={h * 0.15} width={w * 0.22} height={h * 0.14} rx={10} fill="#FDA4AF" stroke="#92400E" strokeWidth={10} />
        <circle cx={w * 0.73} cy={h * 0.22} r={h * 0.04} fill="#FB7185" />
      </svg>
    );
  if (world === 'city') {
    const bld = (seed: string, base: string, n: number, minH: number, maxH: number, par: number) =>
      Array.from({length: n}, (_, i) => {
        const bw = (w / n) * 1.05, bh = minH + random(seed + i) * (maxH - minH), x = i * (w / n) - (f * par) % 20;
        return (
          <g key={seed + i}>
            <rect x={x} y={gy - bh} width={bw} height={bh + 400} fill={base} />
            {Array.from({length: Math.floor(bh / 60)}, (_, r) => Array.from({length: 2}, (_, c) => <rect key={r + '-' + c} x={x + 14 + c * (bw / 2.2)} y={gy - bh + 18 + r * 60} width={bw / 5} height={26} fill={random(seed + i + r + c) > 0.5 ? '#FDE68A' : 'rgba(255,255,255,0.12)'} />))}
          </g>
        );
      });
    return (
      <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
        <defs><linearGradient id="ct" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7C3AED" /><stop offset="0.7" stopColor="#FB7185" /><stop offset="1" stopColor="#FDBA74" /></linearGradient></defs>
        <rect width={w} height={h} fill="url(#ct)" /><circle cx={w * 0.7} cy={gy - h * 0.2} r={w * 0.12} fill="#FEF3C7" opacity={0.9} />
        {bld('b1', '#4C1D95', 7, h * 0.12, h * 0.3, 0.3)}{bld('b2', '#312E81', 5, h * 0.08, h * 0.2, 0.6)}
        <rect y={gy} width={w} height={h - gy} fill="#1E1B4B" /><rect y={gy + 6} width={w} height={8} fill="#FDE68A" opacity={0.6} />
      </svg>
    );
  }
  if (world === 'forest') {
    const tree = (x: number, s: number, c: string) => (
      <g transform={`translate(${x},${gy}) scale(${s})`}><rect x={-14} y={-60} width={28} height={70} fill="#92400E" /><polygon points="-90,-50 90,-50 0,-190" fill={c} /><polygon points="-72,-120 72,-120 0,-250" fill={c} /></g>
    );
    return (
      <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
        <defs><linearGradient id="fo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#BAE6FD" /><stop offset="1" stopColor="#ECFCCB" /></linearGradient></defs>
        <rect width={w} height={h} fill="url(#fo)" />
        <Cloud x={drift(0.5)} y={h * 0.12} s={w / 900} />
        {[0.1, 0.35, 0.62, 0.9].map((p, i) => tree(w * p, 1.1 + (i % 2) * 0.4, i % 2 ? '#16A34A' : '#22C55E'))}
        <rect y={gy} width={w} height={h - gy} fill="#65A30D" /><rect y={gy} width={w} height={14} fill="#84CC16" />
      </svg>
    );
  }
  return (
    <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
      <defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38BDF8" /><stop offset="1" stopColor="#E0F2FE" /></linearGradient></defs>
      <rect width={w} height={h} fill="url(#sk)" />
      <circle cx={w * 0.8} cy={h * 0.14} r={w * 0.09} fill="#FDE047" /><circle cx={w * 0.8} cy={h * 0.14} r={w * 0.12} fill="#FDE047" opacity={0.25} />
      <Cloud x={drift(0.7)} y={h * 0.16} s={w / 800} /><Cloud x={drift(0.45, 500)} y={h * 0.3} s={w / 1100} />
      <ellipse cx={w * 0.2} cy={gy + 40} rx={w * 0.6} ry={h * 0.1} fill="#4ADE80" /><ellipse cx={w * 0.85} cy={gy + 60} rx={w * 0.6} ry={h * 0.1} fill="#22C55E" />
      <rect y={gy} width={w} height={h - gy} fill="#16A34A" /><rect y={gy} width={w} height={12} fill="#4ADE80" />
    </svg>
  );
};
