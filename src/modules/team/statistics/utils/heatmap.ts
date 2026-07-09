// File: src/modules/team/statistics/utils/heatmap.ts
// Descrizione: Utilità per conversione coordinate e calcolo KDE heatmap.
// Responsabilità: Incapsulare logica pesante e memorizzabile per rendering Heatmap.
// Utilizzo: import { convertCoordinates, calculateKDEHeatmap } from '@/modules/team/statistics/utils/heatmap';

export type HeatmapConfig = {
  resolution: number;
  kernelRadius: number;
  intensity: number;
  alphaFloor: number;
  colorBrightness: number;
  discrete: boolean;
  thresholds: readonly number[];
  showLegend: boolean;
};

export const HEATMAP_CONFIG: HeatmapConfig = {
  resolution: 8, // base grid step in px
  kernelRadius: 10, // base Gaussian kernel radius in px
  intensity: 0.9, // global alpha multiplier (0-1)
  alphaFloor: 0.08, // min alpha to keep low-density visible
  colorBrightness: 0.85, // global color brightness multiplier (0-1) to soften colors
  // TS-003: opzioni discrete/legend
  discrete: true,
  thresholds: [0.12, 0.24, 0.38, 0.52, 0.68, 0.82, 0.92],
  showLegend: true,
};

// Helpers per device scale (TS-004)
export function scaleHeatmap(base: HeatmapConfig, scale: number): HeatmapConfig {
  const s = Math.max(0.75, Math.min(scale, 1.5));
  return {
    ...base,
    resolution: Math.max(4, Math.round(base.resolution * s)),
    kernelRadius: Math.max(6, Math.round(base.kernelRadius * s)),
  };
}

// Spazio di riferimento (viewBox): mezzo campo d'attacco, porta in ALTO.
// Il rendering è responsive via viewBox SVG, quindi il calcolo resta in questo spazio fisso.
export const REF_WIDTH = 340; // larghezza campo (playercoordinates_y 0..100)
export const REF_HEIGHT = 176; // profondità mostrata (aspect ~ campo reale: 68m × ~34m)
export const FIELD_PADDING = 15;
// Dati reali: p95 tiri ≈ 27, p98 ≈ 29 (unità = distanza dalla porta). Mostro il TERZO
// d'attacco (~32 unità ≈ 34m) così il cluster riempie la mappa senza campo vuoto.
export const PITCH_DEPTH = 32;
// Metri per unità di distanza (campo 105m su scala 0..100 → 1 unità ≈ 1.05m).
export const METERS_PER_UNIT = 1.05;

export function convertCoordinates(
  x: number | null | undefined,
  y: number | null | undefined,
  fieldWidth = REF_WIDTH,
  fieldHeight = REF_HEIGHT,
) {
  const padding = FIELD_PADDING;
  const usableWidth = fieldWidth - padding * 2;
  const usableHeight = fieldHeight - padding * 2;

  // x = distanza dalla porta (0 = linea di porta, in alto); y = larghezza 0..100.
  const safeX = x !== null && x !== undefined && !Number.isNaN(x) ? x : 16;
  const safeY = y !== null && y !== undefined && !Number.isNaN(y) ? y : 50;

  const nx = Math.max(0, Math.min(PITCH_DEPTH, safeX)); // clamp alla profondità mostrata
  const ny = Math.max(0, Math.min(100, safeY));

  const screenY = padding + (nx / PITCH_DEPTH) * usableHeight; // x=0 → alto (porta)
  const screenX = padding + (ny / 100) * usableWidth;

  return {
    x: Math.max(padding, Math.min(fieldWidth - padding, screenX)),
    y: Math.max(padding, Math.min(fieldHeight - padding, screenY)),
  };
}

export type DensityPoint = { x: number; y: number; density: number };

export function calculateKDEHeatmap(
  points: Array<{ x: number; y: number; intensity?: number }>,
  configOverride?: Partial<HeatmapConfig>,
) {
  const fieldWidth = REF_WIDTH;
  const fieldHeight = REF_HEIGHT;
  // Permette di adattare dinamicamente la risoluzione e il kernel
  const base = HEATMAP_CONFIG;
  const merged: HeatmapConfig = { ...base, ...(configOverride ?? {}) } as HeatmapConfig;
  const { resolution, kernelRadius } = merged;

  if (points.length === 0)
    return { densityPoints: [] as DensityPoint[], maxDensity: 0, fieldWidth, fieldHeight };

  const densityPoints: DensityPoint[] = [];
  let maxDensity = 0;

  for (let x = 0; x < fieldWidth; x += resolution) {
    for (let y = 0; y < fieldHeight; y += resolution) {
      let density = 0;

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (!p) continue;
        const dx = x - p.x;
        const dy = y - p.y;
        const distance2 = dx * dx + dy * dy;
        const kernelValue = Math.exp(-distance2 / (2 * kernelRadius * kernelRadius));
        density += kernelValue * (p.intensity ?? 1);
      }

      if (density > 0.01) {
        densityPoints.push({ x, y, density });
        if (density > maxDensity) maxDensity = density;
      }
    }
  }

  return { densityPoints, maxDensity, fieldWidth, fieldHeight };
}

export function getDensityColor(density: number, maxDensity: number) {
  if (maxDensity === 0) return { r: 0, g: 0, b: 0, a: 0 };

  const normalized = Math.min(1, Math.max(0, density / maxDensity));

  // Rampa "calda" (leggibile sopra il campo verde): giallo → arancione → rosso.
  // Il basso pericolo resta poco opaco così il verde del campo traspare.
  //  - giallo:   rgb(247, 201, 72)
  //  - arancione:rgb(247, 152, 58)
  //  - rosso:    rgb(226, 75, 74)
  let r: number;
  let g: number;
  let b: number;

  if (normalized < 0.5) {
    const t = normalized / 0.5; // giallo -> arancione
    r = 247;
    g = Math.round(201 + (152 - 201) * t);
    b = Math.round(72 + (58 - 72) * t);
  } else {
    const t = (normalized - 0.5) / 0.5; // arancione -> rosso
    r = Math.round(247 + (226 - 247) * t);
    g = Math.round(152 + (75 - 152) * t);
    b = Math.round(58 + (74 - 58) * t);
  }

  // Alpha crescente con la densità (min per far vedere le zone tiepide sul verde).
  const a = Math.max(0.25, normalized * 0.85);

  return { r, g, b, a };
}
