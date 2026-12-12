import React from 'react';
import {AbsoluteFill, Html5Audio, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {linearTiming, TransitionSeries} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {wipe} from '@remotion/transitions/wipe';
import {flip} from '@remotion/transitions/flip';
import {clockWipe} from '@remotion/transitions/clock-wipe';
import {SceneCtx, StudioCtx} from './ctx';
import {useFontsReady} from './fonts';
import {THEMES} from './themes';
import {computeTimeline} from './timeline.mjs';
import type {Props, Scene, TransitionName} from './types';
import {Bg} from './parts/Bg';
import {Captions, buildChunks} from './parts/Captions';
import {BulletsScene, CtaScene, ClipScene, ImageScene, QuoteScene, StatScene, TitleScene} from './scenes/TextScenes';
import {CartoonScene} from './scenes/CartoonScene';
import {Scene3D} from './scenes/Scene3D';

const SELF_DRAWN = new Set(['image', 'clip', 'cartoon', 'scene3d']);

const SceneView: React.FC<{scene: Scene}> = ({scene}) => (
  <AbsoluteFill>
    {SELF_DRAWN.has(scene.type) ? null : <Bg variant={scene.bg ?? 'gradient'} seed={scene.type + (scene.text ?? '')} />}
    {scene.type === 'title' ? <TitleScene scene={scene} /> : null}
    {scene.type === 'bullets' ? <BulletsScene scene={scene} /> : null}
    {scene.type === 'stat' ? <StatScene scene={scene} /> : null}
    {scene.type === 'quote' ? <QuoteScene scene={scene} /> : null}
    {scene.type === 'cta' ? <CtaScene scene={scene} /> : null}
    {scene.type === 'image' ? <ImageScene scene={scene} /> : null}
    {scene.type === 'clip' ? <ClipScene scene={scene} /> : null}
    {scene.type === 'cartoon' ? <CartoonScene scene={scene} /> : null}
    {scene.type === 'scene3d' ? <Scene3D scene={scene} /> : null}
  </AbsoluteFill>
);

function presentation(name: TransitionName, w: number, h: number): any {
  switch (name) {
    case 'slide': return slide({direction: 'from-right'});
    case 'wipe': return wipe({direction: 'from-left'});
    case 'flip': return flip();
    case 'clock': return clockWipe({width: w, height: h});
    default: return fade();
  }
}

export const VideoComp: React.FC<Props> = (props) => {
  const ready = useFontsReady();
  const frame = useCurrentFrame();
  const {spec, voices} = props;
  const theme = {...THEMES[spec.style ?? 'pop']};
  if (spec.brand?.accent) theme.accent = spec.brand.accent;
  const captions = spec.captions !== false && voices.some(Boolean);
  const tl = computeTimeline(props);
  if (!ready) return null;

  // ---- audio: ducked music, per-scene voice, sfx ----
  const intervals = tl.scenes.map((t, i) => (voices[i] ? [t.voiceStart, t.voiceStart + t.voiceFrames] : null)).filter(Boolean) as number[][];
  let env = 0;
  for (const [s, e] of intervals) env = Math.max(env, Math.min(interpolate(frame, [s - 8, s], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}), interpolate(frame, [e, e + 16], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})));
  const mv = spec.music?.volume ?? 0.2;
  const musicVol = mv * (1 - 0.72 * env) * interpolate(frame, [0, 20], [0, 1], {extrapolateRight: 'clamp'}) * interpolate(frame, [tl.total - 45, tl.total], [1, 0], {extrapolateLeft: 'clamp'});

  const sfx: {from: number; name: string; vol: number}[] = [];
  spec.scenes.forEach((s, i) => {
    const t = tl.scenes[i];
    if (i > 0 && s.transition !== 'none' && spec.autoSfx !== false) sfx.push({from: t.start, name: 'whoosh', vol: 0.35});
    (s.sfx ?? []).forEach((x) => sfx.push({from: t.start + Math.round((x.t ?? 0.3) * tl.fps), name: x.name, vol: 0.5}));
  });

  const chunks = captions ? buildChunks(props, tl) : [];
  const children: React.ReactNode[] = [];
  spec.scenes.forEach((s, i) => {
    const t = tl.scenes[i];
    if (i > 0 && t.transIn > 0) {
      const name = s.transition ?? theme.transition;
      children.push(<TransitionSeries.Transition key={`t${i}`} presentation={presentation(name, tl.width, tl.height)} timing={linearTiming({durationInFrames: t.transIn})} />);
    }
    children.push(
      <TransitionSeries.Sequence key={`s${i}`} durationInFrames={t.frames}>
        <SceneCtx.Provider value={{index: i, frames: t.frames, voice: voices[i], lead: t.transIn + 5, voiceFrames: t.voiceFrames}}>
          <SceneView scene={s} />
        </SceneCtx.Provider>
      </TransitionSeries.Sequence>,
    );
  });

  return (
    <StudioCtx.Provider value={{theme, spec, captions}}>
      <AbsoluteFill style={{background: theme.bg1}}>
        <TransitionSeries>{children}</TransitionSeries>
        {captions ? <Captions chunks={chunks} /> : null}
        {props.musicFile ? <Html5Audio src={staticFile(props.musicFile)} volume={musicVol} /> : null}
        {voices.map((v, i) => (v ? (
          <Sequence key={`v${i}`} from={tl.scenes[i].voiceStart} durationInFrames={tl.scenes[i].voiceFrames + 2} layout="none">
            <Html5Audio src={staticFile(v.file)} />
          </Sequence>
        ) : null))}
        {sfx.map((x, i) => (props.sfxFiles?.[x.name] ? (
          <Sequence key={`x${i}`} from={x.from} durationInFrames={Math.round(tl.fps * 2.5)} layout="none">
            <Html5Audio src={staticFile(props.sfxFiles[x.name])} volume={x.vol} />
          </Sequence>
        ) : null))}
      </AbsoluteFill>
    </StudioCtx.Provider>
  );
};
