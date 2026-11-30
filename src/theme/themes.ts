import type { CapsuleType } from '@/domain/capsule';

type TypeColor = { main: string; soft: string; glow: string };

export type Theme = {
  name: 'dark' | 'light';
  color: {
    bg: { base: string; surface: string; raised: string; scrim: string; photo: string };
    text: { primary: string; secondary: string; muted: string; disabled: string; onAccent: string };
    accent: { main: string; pressed: string; soft: string };
    border: { subtle: string; strong: string };
    focus: string;
    error: { main: string; soft: string };
    success: string;
    warning: { main: string; soft: string };
    type: Record<CapsuleType, TypeColor>;
  };
  // Chủ đề tối dùng viền + vầng sáng; chủ đề sáng sau này thay bằng bóng mềm.
  glow: {
    ready: { borderColor: string; gradientTop: string; ios: object };
    fab: { ios: object };
  };
};

export const darkTheme: Theme = {
  name: 'dark',
  color: {
    bg: { base: '#0F1226', surface: '#1B1F3B', raised: '#262B52', scrim: 'rgba(5,6,16,0.72)', photo: '#000000' },
    text: { primary: '#F4F1FF', secondary: '#B9B6D6', muted: '#9490BD', disabled: '#6B6890', onAccent: '#0F1226' },
    accent: { main: '#FFC857', pressed: '#E6AE3C', soft: 'rgba(255,200,87,0.14)' },
    border: { subtle: 'rgba(255,255,255,0.08)', strong: '#6E73A8' },
    focus: '#FFC857',
    error: { main: '#FF8A80', soft: 'rgba(255,138,128,0.14)' },
    success: '#6EE7A8',
    warning: { main: '#FFB86B', soft: 'rgba(255,184,107,0.14)' },
    type: {
      emotion: { main: '#FF8FA3', soft: 'rgba(255,143,163,0.16)', glow: 'rgba(255,143,163,0.30)' },
      goal: { main: '#5EEAD4', soft: 'rgba(94,234,212,0.16)', glow: 'rgba(94,234,212,0.30)' },
      memory: { main: '#C4B5FD', soft: 'rgba(196,181,253,0.16)', glow: 'rgba(196,181,253,0.30)' },
      decision: { main: '#7DD3FC', soft: 'rgba(125,211,252,0.16)', glow: 'rgba(125,211,252,0.30)' },
    },
  },
  glow: {
    ready: {
      borderColor: 'rgba(255,200,87,0.70)',
      gradientTop: 'rgba(255,200,87,0.28)',
      // Chỉ iOS dùng; Android bỏ qua shadowColor nên không bao giờ thêm `elevation`.
      ios: { shadowColor: '#FFC857', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
    },
    fab: {
      ios: { shadowColor: '#FFC857', shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
    },
  },
};

export const themes = { dark: darkTheme } as const; // v1 chỉ có chủ đề tối
