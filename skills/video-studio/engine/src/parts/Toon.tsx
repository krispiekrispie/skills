import React from 'react';
import type {ToonSpec} from '../types';

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + (k > 0 ? (255 - v) * k : v * k))));
  const r = c(n >> 16), g = c((n >> 8) & 255), b = c(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};

const DEFAULT: Record<ToonSpec['kind'], string> = {blob: '#FB923C', cat: '#A78BFA', robot: '#60A5FA', bunny: '#F9A8D4'};
const INK = '#1F1A2E';

/** One cartoon character. Local coords: feet at (0,0), ~240 units tall, facing right. */
export const Toon: React.FC<{spec: ToonSpec; f: number; fps: number; speaking: boolean; progress: number}> = ({spec, f, fps, speaking, progress}) => {
  const kind = spec.kind;
  const col = spec.color ?? DEFAULT[kind];
  const dark = shade(col, -0.25);
  const light = shade(col, 0.45);
  const anim = spec.anim ?? 'idle';
  const t = f / fps;
  // body motion
  let dy = 0, sx = 1, sy = 1, rot = 0, dx = 0;
  const idle = Math.sin(t * 5);
  sy = 1 + idle * 0.025; sx = 1 - idle * 0.02;
  if (anim === 'jump') { const j = Math.abs(Math.sin(t * 4.2)); dy = -j * 90; sy = 1 + (j > 0.9 ? -0.12 : 0.08 * j); sx = 1 / sy; }
  if (anim === 'dance') { rot = Math.sin(t * 7) * 8; dy = -Math.abs(Math.sin(t * 7)) * 18; sx = 1 + Math.sin(t * 14) * 0.05; }
  if (anim === 'walk') { dy = -Math.abs(Math.sin(t * 9)) * 10; rot = Math.sin(t * 9) * 2.5; dx = (progress - 0.5) * 520; }
  const blink = (f % 100) > 94 ? 0.12 : 1;
  const open = speaking ? 0.15 + Math.abs(Math.sin(t * 13)) * 0.85 : 0;
  const armL = anim === 'dance' ? -150 + Math.sin(t * 7) * 40 : anim === 'walk' ? Math.sin(t * 9) * 35 : 12 + idle * 4;
  const armR = anim === 'wave' ? -140 + Math.sin(t * 9) * 28 : anim === 'dance' ? -150 - Math.sin(t * 7) * 40 : anim === 'walk' ? -Math.sin(t * 9) * 35 : -12 - idle * 4;
  const step = anim === 'walk' ? Math.sin(t * 9) * 12 : 0;
  const flip = spec.flip ? -1 : 1;

  const eyes = (y: number, dxE: number, r: number) => (
    <>
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${s * dxE},${y}) scale(1,${blink})`}>
          <ellipse rx={r} ry={r * 1.12} fill="#fff" stroke={INK} strokeWidth={3} />
          <circle cx={4} cy={1} r={r * 0.52} fill={INK} />
          <circle cx={7} cy={-3} r={r * 0.17} fill="#fff" />
        </g>
      ))}
    </>
  );
  const mouth = (y: number, w: number) =>
    open > 0.02 ? (
      <g transform={`translate(0,${y})`}>
        <ellipse rx={w * 0.55} ry={4 + open * w * 0.5} fill={INK} />
        <ellipse cx={0} cy={4 + open * w * 0.28} rx={w * 0.3} ry={open * w * 0.22} fill="#F87171" />
      </g>
    ) : (
      <path d={`M ${-w} ${y - 2} Q 0 ${y + w * 0.8} ${w} ${y - 2}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
    );
  const cheeks = (y: number, dxC: number) => [-1, 1].map((s) => <ellipse key={s} cx={s * dxC} cy={y} rx={13} ry={8} fill="#FB7185" opacity={0.55} />);
  const arm = (side: 1 | -1, ang: number, y: number, x: number) => (
    <g transform={`translate(${side * x},${y}) rotate(${side === 1 ? ang : -ang})`}>
      <rect x={-9} y={0} width={18} height={62} rx={9} fill={kind === 'robot' ? '#CBD5E1' : dark} stroke={INK} strokeWidth={3} />
      <circle cx={0} cy={64} r={12} fill={kind === 'robot' ? '#94A3B8' : light} stroke={INK} strokeWidth={3} />
    </g>
  );

  const body = () => {
    if (kind === 'robot')
      return (
        <>
          <line x1={0} y1={-228} x2={0} y2={-206} stroke={INK} strokeWidth={5} />
          <circle cx={0} cy={-234} r={10} fill="#F43F5E" stroke={INK} strokeWidth={3} />
          <rect x={-52} y={-205} width={104} height={80} rx={22} fill={col} stroke={INK} strokeWidth={4} />
          <rect x={-40} y={-192} width={80} height={44} rx={14} fill="#0F172A" />
          {[-1, 1].map((s) => <rect key={s} x={s * 20 - 11} y={-180 * 1 + (1 - blink) * 10} width={22} height={22 * blink + 2} rx={6} fill="#22D3EE" />)}
          <rect x={-18} y={-138} width={36} height={8 + open * 14} rx={5} fill="#0F172A" />
          <rect x={-44} y={-122} width={88} height={78} rx={18} fill={col} stroke={INK} strokeWidth={4} />
          <rect x={-26} y={-106} width={52} height={32} rx={8} fill={light} stroke={INK} strokeWidth={3} />
          <circle cx={-12} cy={-90} r={5} fill="#F43F5E" /><circle cx={12} cy={-90} r={5} fill="#22C55E" />
          <rect x={-34 + step} y={-46} width={26} height={46} rx={8} fill={dark} stroke={INK} strokeWidth={4} />
          <rect x={8 - step} y={-46} width={26} height={46} rx={8} fill={dark} stroke={INK} strokeWidth={4} />
          {arm(-1, armL, -112, 52)}{arm(1, armR, -112, 52)}
        </>
      );
    const ears =
      kind === 'cat' ? (
        <>
          {[-1, 1].map((s) => <polygon key={s} points={`${s * 18},-186 ${s * 60},-232 ${s * 66},-160`} fill={col} stroke={INK} strokeWidth={4} strokeLinejoin="round" />)}
          {[-1, 1].map((s) => <polygon key={s} points={`${s * 30},-182 ${s * 55},-216 ${s * 58},-168`} fill="#FBCFE8" />)}
        </>
      ) : kind === 'bunny' ? (
        <>
          {[-1, 1].map((s) => (
            <g key={s} transform={`translate(${s * 28},-190) rotate(${s * (10 + Math.sin(t * 3) * 3)})`}>
              <ellipse cx={0} cy={-46} rx={17} ry={52} fill={col} stroke={INK} strokeWidth={4} />
              <ellipse cx={0} cy={-44} rx={8} ry={36} fill="#FBCFE8" />
            </g>
          ))}
        </>
      ) : null;
    const tail =
      kind === 'cat' ? <path d={`M 52 -50 Q ${100} ${-60 + Math.sin(t * 5) * 18} ${88} -120`} fill="none" stroke={col} strokeWidth={16} strokeLinecap="round" /> : kind === 'bunny' ? <circle cx={64} cy={-58} r={16} fill="#fff" stroke={INK} strokeWidth={3} /> : null;
    return (
      <>
        {tail}
        {ears}
        <ellipse cx={-34 + step} cy={-8} rx={30} ry={14} fill={dark} stroke={INK} strokeWidth={4} />
        <ellipse cx={34 - step} cy={-8} rx={30} ry={14} fill={dark} stroke={INK} strokeWidth={4} />
        <ellipse cx={0} cy={-100} rx={74} ry={92} fill={col} stroke={INK} strokeWidth={4} />
        <ellipse cx={0} cy={-84} rx={46} ry={56} fill={light} opacity={0.75} />
        {arm(-1, armL, -112, 70)}{arm(1, armR, -112, 70)}
        {eyes(-132, 28, 17)}
        {cheeks(-100, 48)}
        {kind === 'cat' ? (
          <>
            <polygon points="-7,-112 7,-112 0,-102" fill="#F472B6" stroke={INK} strokeWidth={2} />
            {[-1, 1].map((s) => [0, 1].map((k) => <line key={`${s}${k}`} x1={s * 44} y1={-104 + k * 10} x2={s * 92} y2={-112 + k * 22} stroke={INK} strokeWidth={3} strokeLinecap="round" />))}
          </>
        ) : null}
        {mouth(-84, 20)}
        {kind === 'bunny' ? <rect x={-7} y={-80 + open * 8} width={14} height={14} rx={3} fill="#fff" stroke={INK} strokeWidth={2} /> : null}
      </>
    );
  };

  return (
    <g transform={`translate(${dx},${dy}) rotate(${rot}) scale(${flip * sx},${sy})`}>
      <ellipse cx={0} cy={4 - dy * -0} rx={70} ry={12} fill="rgba(0,0,0,0.18)" transform={`translate(0,${-dy})`} />
      {body()}
    </g>
  );
};
