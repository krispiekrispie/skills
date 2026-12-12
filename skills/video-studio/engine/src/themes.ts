import type {MusicMood, StyleName, TransitionName} from './types';

export type Theme = {
  bg1: string; bg2: string; fg: string; muted: string; accent: string; accent2: string; card: string; cardFg: string;
  display: string; body: string; weight: number;
  transition: TransitionName; mood: MusicMood; bounce: number; light: boolean;
};

const F = {rubik: '"Rubik", sans-serif', manrope: '"Manrope", sans-serif', unbounded: '"Unbounded", sans-serif'};

export const THEMES: Record<StyleName, Theme> = {
  pop: {bg1: '#6D28D9', bg2: '#DB2777', fg: '#FFFFFF', muted: '#F5D0FE', accent: '#FDE047', accent2: '#22D3EE', card: 'rgba(255,255,255,0.16)', cardFg: '#FFFFFF', display: F.rubik, body: F.rubik, weight: 800, transition: 'slide', mood: 'upbeat', bounce: 12, light: false},
  clean: {bg1: '#F8FAFC', bg2: '#E2E8F0', fg: '#0F172A', muted: '#475569', accent: '#2563EB', accent2: '#F97316', card: '#FFFFFF', cardFg: '#0F172A', display: F.manrope, body: F.manrope, weight: 800, transition: 'fade', mood: 'calm', bounce: 18, light: true},
  dark: {bg1: '#0B1020', bg2: '#1E293B', fg: '#F8FAFC', muted: '#94A3B8', accent: '#A3E635', accent2: '#38BDF8', card: 'rgba(255,255,255,0.08)', cardFg: '#F8FAFC', display: F.manrope, body: F.manrope, weight: 800, transition: 'wipe', mood: 'tech', bounce: 16, light: false},
  kids: {bg1: '#38BDF8', bg2: '#A7F3D0', fg: '#1E1B4B', muted: '#334155', accent: '#FB923C', accent2: '#F43F5E', card: '#FFFFFF', cardFg: '#1E1B4B', display: F.rubik, body: F.rubik, weight: 800, transition: 'slide', mood: 'playful', bounce: 8, light: true},
  neon: {bg1: '#12002B', bg2: '#3B0764', fg: '#FFFFFF', muted: '#C4B5FD', accent: '#22D3EE', accent2: '#F0ABFC', card: 'rgba(255,255,255,0.10)', cardFg: '#FFFFFF', display: F.unbounded, body: F.manrope, weight: 700, transition: 'flip', mood: 'epic', bounce: 14, light: false},
};

export const FONT_WAIT: string[] = ['800 40px "Rubik"', '500 40px "Rubik"', '800 40px "Manrope"', '500 40px "Manrope"', '700 40px "Unbounded"'];
