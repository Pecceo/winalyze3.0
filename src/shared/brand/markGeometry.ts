// File: src/shared/brand/markGeometry.ts
// Descrizione: Geometria e token del marchio WinAlyze (Signal Fold: W che diventa freccia).

export const MARK_VIEWBOX = 128;

export const W_POINTS = '18,44 46,104 66,70 88,104 108,34';
export const ARROW_POINTS = '113,51 108,34 94,45';
export const AREA_PATH = 'M18 44 L46 104 L66 70 L88 104 L108 34 L108 104 L18 104 Z';

export const W_STROKE_LENGTH = 230;
export const ARROW_TIP = { x: 108, y: 34 } as const;

export const BRAND_COLORS = {
  obsidian: '#07100D',
  green: '#19C37D',
  greenOnLight: '#16A863',
  mint: '#83F3AE',
  chalk: '#F5F7FA',
} as const;

export const clamp01 = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n);

export const wDashoffset = (draw: number): number => W_STROKE_LENGTH * (1 - clamp01(draw));
export const areaClipWidth = (area: number): number => clamp01(area) * MARK_VIEWBOX;
export const arrowScale = (arrow: number): number => 0.55 + 0.45 * clamp01(arrow);
export const pulseRadius = (pulse: number): number => 9 + clamp01(pulse) * 24;
export const pulseOpacity = (pulse: number): number => (1 - clamp01(pulse)) * 0.5;
