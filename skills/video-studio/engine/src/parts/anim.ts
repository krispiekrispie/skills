import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {useStudio} from '../ctx';

/** 0 -> 1 spring, theme-bouncy. delay in frames. */
export function usePop(delay = 0, damping?: number) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {theme} = useStudio();
  return spring({frame: frame - delay, fps, config: {damping: damping ?? theme.bounce, stiffness: 150, mass: 0.8}});
}

export function useFadeOut(frames: number, len = 8) {
  const frame = useCurrentFrame();
  return interpolate(frame, [frames - len, frames], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
}

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
