// File: src/modules/team/statistics/constants/ui.ts
// Descrizione: Costanti UI e parametri per heatmap shot nel modulo Team Statistics.
// Responsabilità: Centralizzare kernel radius, intensità e colori.
// Utilizzo: import { UI } from '@/modules/team/statistics/constants/ui';

export const UI = {
  heatmap: {
    resolution: 8, // base grid step in px
    kernelRadius: 10, // base Gaussian kernel radius in px
    intensity: 0.9, // global alpha multiplier (0-1)
    alphaFloor: 0.08, // min alpha to keep low-density visible
    colorBrightness: 0.85, // global color brightness multiplier (0-1) to soften colors
    // TS-003: opzioni discrete/legend
    discrete: true,
    thresholds: [0.12, 0.24, 0.38, 0.52, 0.68, 0.82, 0.92] as const,
    showLegend: true,
  },
  colors: {
    background: '#272C32',
    surface: '#272C32',
    text: '#E0E0E0',
    textMuted: 'rgba(224,224,224,0.6)',
    divider: 'rgba(255,255,255,0.1)',
    highlight: '#00FF88',
    error: '#ef4444',
    info: '#3b82f6',
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20 },
  radii: { sm: 8, md: 10, lg: 20 },
  font: { small: 12, body: 14, lead: 16, heading: 18 },
} as const;

export type HeatmapConfig = typeof UI.heatmap;

// Helpers per device scale (TS-004)
export function scaleHeatmap(base: HeatmapConfig, scale: number): HeatmapConfig {
  const s = Math.max(0.75, Math.min(scale, 1.5));
  return {
    ...base,
    resolution: Math.max(4, Math.round(base.resolution * s)),
    kernelRadius: Math.max(6, Math.round(base.kernelRadius * s)),
  } as HeatmapConfig;
}
