import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Frame, useLayout, useScene, useStudio} from '../ctx';
import {FitText} from '../parts/FitText';
import {usePop} from '../parts/anim';
import type {Scene} from '../types';

type P = {scene: Scene};

export const TitleScene: React.FC<P> = ({scene}) => {
  const L = useLayout();
  const {theme} = useStudio();
  const pop = usePop(0);
  const subPop = usePop(14);
  const bar = usePop(8, 20);
  // deterministic height budget: everything together never exceeds the safe content box
  const gaps = 28 * L.u * (2 + (scene.emoji ? 1 : 0) + (scene.sub ? 1 : 0));
  const avail = L.ch - gaps - 14 * L.u;
  const emojiH = scene.emoji ? Math.min(150 * L.u, avail * 0.2) : 0;
  const subH = scene.sub ? avail * 0.2 : 0;
  const textH = avail - emojiH - subH;
  return (
    <Frame>
      {scene.emoji ? <div style={{height: emojiH, fontSize: emojiH * 0.8, lineHeight: `${emojiH}px`, transform: `scale(${pop}) rotate(${(1 - pop) * -25}deg)`}}>{scene.emoji}</div> : null}
      <div style={{transform: `translateY(${(1 - pop) * 60}px) scale(${0.85 + pop * 0.15})`, opacity: Math.min(1, pop * 1.4)}}>
        <FitText text={scene.text ?? ''} maxW={L.cw} maxH={Math.min(textH, L.ch * 0.6)} max={(L.v ? 150 : 130) * L.u} style={{fontFamily: theme.display, fontWeight: theme.weight, color: theme.fg, textShadow: theme.light ? 'none' : '0 8px 30px rgba(0,0,0,0.25)'}} />
      </div>
      <div style={{width: L.cw * 0.28 * bar, height: 14 * L.u, borderRadius: 99, background: theme.accent}} />
      {scene.sub ? (
        <div style={{opacity: subPop, transform: `translateY(${(1 - subPop) * 30}px)`}}>
          <FitText text={scene.sub} maxW={L.cw * 0.92} maxH={subH} max={64 * L.u} style={{fontFamily: theme.body, fontWeight: 500, color: theme.muted}} />
        </div>
      ) : null}
    </Frame>
  );
};

export const BulletsScene: React.FC<P> = ({scene}) => {
  const L = useLayout();
  const {theme} = useStudio();
  const {frames, voiceFrames} = useScene();
  const items = scene.items ?? [];
  const head = usePop(0);
  const span = Math.max(30, Math.min(frames * 0.6, voiceFrames || frames * 0.6));
  const rowH = Math.min(190 * L.u, (L.ch * (scene.title ? 0.72 : 0.92)) / Math.max(1, items.length) - 18 * L.u);
  return (
    <Frame gap={26}>
      {scene.title ? (
        <div style={{opacity: head, transform: `translateY(${(1 - head) * 40}px)`}}>
          <FitText text={scene.title} maxW={L.cw} maxH={L.ch * 0.2} max={90 * L.u} style={{fontFamily: theme.display, fontWeight: theme.weight, color: theme.fg}} />
        </div>
      ) : null}
      {items.map((it, i) => (
        <Bullet key={i} i={i} text={it} delay={10 + (i * span) / Math.max(1, items.length)} h={rowH} />
      ))}
    </Frame>
  );
};

const Bullet: React.FC<{i: number; text: string; delay: number; h: number}> = ({i, text, delay, h}) => {
  const L = useLayout();
  const {theme} = useStudio();
  const p = usePop(Math.round(delay));
  return (
    <div style={{width: L.cw, height: h, display: 'flex', alignItems: 'center', gap: 24 * L.u, padding: `0 ${28 * L.u}px`, borderRadius: 36 * L.u, background: theme.card, color: theme.cardFg, boxShadow: theme.light ? '0 10px 30px rgba(15,23,42,0.12)' : 'none', transform: `translateX(${(1 - p) * (i % 2 ? 140 : -140)}px) scale(${0.9 + p * 0.1})`, opacity: Math.min(1, p * 1.5)}}>
      <div style={{flex: 'none', width: h * 0.56, height: h * 0.56, borderRadius: '50%', background: theme.accent, color: theme.light ? '#fff' : '#111', fontFamily: theme.display, fontWeight: 800, fontSize: h * 0.3, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{i + 1}</div>
      <div style={{flex: 1}}>
        <FitText text={text} maxW={L.cw - h * 0.56 - 130 * L.u} maxH={h * 0.82} max={Math.min(76 * L.u, h * 0.42)} min={16} align="left" style={{fontFamily: theme.body, fontWeight: 800}} />
      </div>
    </div>
  );
};

export const StatScene: React.FC<P> = ({scene}) => {
  const L = useLayout();
  const {theme} = useStudio();
  const f = useCurrentFrame();
  const {frames} = useScene();
  const pop = usePop(0);
  const t = interpolate(f, [6, Math.min(frames * 0.55, 60)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const val = (scene.value ?? 0) * t;
  const dec = scene.decimals ?? 0;
  const str = `${scene.prefix ?? ''}${val.toLocaleString('ru-RU', {minimumFractionDigits: dec, maximumFractionDigits: dec}).replace(/ /g, ' ')}${scene.suffix ?? ''}`;
  const d = Math.min(L.cw, L.ch * 0.72);
  return (
    <Frame>
      <div style={{width: d, height: d * 0.68, borderRadius: 60 * L.u, background: theme.card, boxShadow: theme.light ? '0 14px 40px rgba(15,23,42,0.15)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.8 + pop * 0.2})`, opacity: pop}}>
        <FitText text={str} maxW={d * 0.9} maxH={d * 0.5} max={230 * L.u} style={{fontFamily: theme.display, fontWeight: 800, color: theme.accent, fontVariantNumeric: 'tabular-nums'}} />
      </div>
      {scene.label ? <FitText text={scene.label} maxW={L.cw} maxH={L.ch * 0.16} max={70 * L.u} style={{fontFamily: theme.body, fontWeight: 800, color: theme.fg}} /> : null}
      {scene.sub ? <FitText text={scene.sub} maxW={L.cw * 0.9} maxH={L.ch * 0.1} max={46 * L.u} style={{fontFamily: theme.body, fontWeight: 500, color: theme.muted}} /> : null}
    </Frame>
  );
};

export const QuoteScene: React.FC<P> = ({scene}) => {
  const L = useLayout();
  const {theme} = useStudio();
  const p = usePop(0);
  const a = usePop(16);
  return (
    <Frame>
      <div style={{fontFamily: theme.display, fontWeight: 800, fontSize: 260 * L.u, lineHeight: 0.6, color: theme.accent, height: 130 * L.u, transform: `scale(${p})`}}>“</div>
      <div style={{opacity: p, transform: `translateY(${(1 - p) * 40}px)`}}>
        <FitText text={scene.text ?? ''} maxW={L.cw} maxH={L.ch * 0.52} max={88 * L.u} style={{fontFamily: theme.body, fontWeight: 800, color: theme.fg}} />
      </div>
      {scene.author ? <div style={{opacity: a}}><FitText text={'— ' + scene.author} maxW={L.cw} maxH={L.ch * 0.12} max={48 * L.u} style={{fontFamily: theme.body, fontWeight: 500, color: theme.muted}} /></div> : null}
    </Frame>
  );
};

export const CtaScene: React.FC<P> = ({scene}) => {
  const L = useLayout();
  const {theme, spec} = useStudio();
  const f = useCurrentFrame();
  const p = usePop(0);
  const b = usePop(12);
  const pulse = 1 + Math.sin(f / 5) * 0.04;
  const handle = scene.handle ?? spec.brand?.handle;
  return (
    <Frame>
      <div style={{opacity: p, transform: `scale(${0.8 + p * 0.2})`}}>
        <FitText text={scene.text ?? ''} maxW={L.cw} maxH={L.ch * 0.45} max={120 * L.u} style={{fontFamily: theme.display, fontWeight: theme.weight, color: theme.fg}} />
      </div>
      {scene.button ? (
        <div style={{transform: `scale(${b * pulse})`, padding: `${26 * L.u}px ${64 * L.u}px`, borderRadius: 999, background: theme.accent, color: theme.light ? '#fff' : '#111', fontFamily: theme.display, fontWeight: 800, fontSize: 64 * L.u, boxShadow: '0 14px 40px rgba(0,0,0,0.25)', maxWidth: L.cw, textAlign: 'center'}}>{scene.button}</div>
      ) : null}
      {handle ? <div style={{opacity: b, fontFamily: theme.body, fontWeight: 800, fontSize: 52 * L.u, color: theme.muted}}>{handle}</div> : null}
    </Frame>
  );
};

export const ImageScene: React.FC<P> = ({scene}) => {
  const L = useLayout();
  const {theme} = useStudio();
  const f = useCurrentFrame();
  const {frames} = useScene();
  const z = interpolate(f, [0, frames], [1, 1.12]);
  const p = usePop(0);
  const cap = usePop(10);
  return (
    <>
      <AbsoluteFill style={{overflow: 'hidden'}}>
        {scene.src ? <Img src={staticFile(scene.src)} style={{width: '100%', height: '100%', objectFit: scene.fit ?? 'cover', transform: `scale(${z})`}} /> : null}
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55))'}} />
      </AbsoluteFill>
      {scene.text ? (
        <div style={{position: 'absolute', left: L.padX, top: L.top + L.ch * 0.62, width: L.cw, opacity: cap, transform: `translateY(${(1 - cap) * 40}px)`}}>
          <FitText text={scene.text} maxW={L.cw} maxH={L.ch * 0.34} max={96 * L.u} style={{fontFamily: theme.display, fontWeight: theme.weight, color: '#fff', textShadow: '0 6px 24px rgba(0,0,0,0.5)'}} />
        </div>
      ) : null}
      <div style={{display: 'none'}}>{p}</div>
    </>
  );
};

/** Pre-rendered clip (Manim / Blender / any mp4 in public/). Audio is muted: narration is the voice track. */
export const ClipScene: React.FC<P> = ({scene}) => {
  const L = useLayout();
  const {theme} = useStudio();
  const {height} = useVideoConfig();
  const cap = usePop(10);
  return (
    <>
      <AbsoluteFill style={{background: '#000'}}>
        {scene.src ? <OffthreadVideo src={staticFile(scene.src)} muted style={{width: '100%', height: '100%', objectFit: scene.fit ?? 'contain'}} /> : null}
      </AbsoluteFill>
      {scene.text ? (
        <div style={{position: 'absolute', left: L.padX, top: height * 0.05, width: L.cw, opacity: cap}}>
          <FitText text={scene.text} maxW={L.cw} maxH={L.ch * 0.18} max={72 * L.u} style={{fontFamily: theme.display, fontWeight: theme.weight, color: '#fff', textShadow: '0 4px 20px rgba(0,0,0,0.6)'}} />
        </div>
      ) : null}
    </>
  );
};
