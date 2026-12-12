import type {Props, Timed} from './types';
export const DIMS: Record<'9:16' | '16:9' | '1:1', readonly [number, number]>;
export type Timeline = {fps: number; width: number; height: number; scenes: Timed[]; total: number; tf: number};
export function computeTimeline(p: Pick<Props, 'spec' | 'voices'>): Timeline;
