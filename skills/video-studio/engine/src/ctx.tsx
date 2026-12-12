import React, {createContext, useContext} from 'react';
import {useVideoConfig} from 'remotion';
import type {Theme} from './themes';
import type {Spec, VoiceInfo} from './types';

export type Studio = {theme: Theme; spec: Spec; captions: boolean};
export const StudioCtx = createContext<Studio | null>(null);
export const useStudio = () => useContext(StudioCtx)!;

/** Per-scene voice info (so cartoon mouths can sync). */
export const SceneCtx = createContext<{index: number; frames: number; voice: VoiceInfo | null; lead: number; voiceFrames: number}>({index: 0, frames: 90, voice: null, lead: 0, voiceFrames: 0});
export const useScene = () => useContext(SceneCtx);

/** Safe-zone aware layout. u = font scale unit (1 at 1080px short side). */
export function useLayout() {
  const {width: w, height: h} = useVideoConfig();
  const {captions} = useStudio();
  const v = h > w;
  const sq = h === w;
  const padX = Math.round(w * 0.07);
  const top = Math.round(h * (v ? 0.1 : 0.08));
  // vertical: platform UI covers the bottom ~20%; captions sit above it
  const bottom = Math.round(h * (v ? (captions ? 0.36 : 0.22) : captions ? 0.24 : 0.09));
  const cw = w - 2 * padX;
  const ch = h - top - bottom;
  return {w, h, v, sq, padX, top, bottom, cw, ch, u: Math.min(w, h) / 1080};
}

export const Frame: React.FC<{children: React.ReactNode; gap?: number; align?: 'center' | 'flex-start'}> = ({children, gap = 28, align = 'center'}) => {
  const L = useLayout();
  return (
    <div style={{position: 'absolute', left: L.padX, top: L.top, width: L.cw, height: L.ch, display: 'flex', flexDirection: 'column', justifyContent: align, alignItems: 'center', gap: gap * L.u}}>{children}</div>
  );
};
