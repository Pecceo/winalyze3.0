// File: src/modules/player/form/utils/rating.ts
// Descrizione: Utility pure per la gestione dei rating partita (colore e badge perfezione).
// Responsabilità: Fornire funzioni riutilizzabili e testabili per la formattazione del rating.
// Utilizzo: import { getRatingColor, isPerfectRating } from '@/modules/player/form/utils/rating';
export function getRatingColor(rating?: number | null) {
  if (rating === null || rating === undefined) return '#9CA3AF';
  if (rating >= 8.5) return '#22c55e';
  if (rating >= 7.0) return '#a3e635';
  if (rating >= 6.0) return '#f59e0b';
  if (rating > 0) return '#f97316';
  return '#9CA3AF';
}

export function isPerfectRating(rating?: number | null) {
  return rating !== null && rating !== undefined && Number(rating.toFixed(1)) === 10.0;
}

export type RatingTierKey = 'excellent' | 'good' | 'fair' | 'poor' | 'none';

export type RatingTierPalette = {
  muted: string;
  success: string;
  warning: string;
  info: string;
  danger: string;
};

// Bande allineate al rating partita (8.5 / 7.0 / 6.0), coi token del tema invece degli hex.
export function getRatingTier(rating?: number | null): RatingTierKey {
  if (rating === null || rating === undefined || !Number.isFinite(rating) || rating <= 0) {
    return 'none';
  }
  if (rating >= 8.5) return 'excellent';
  if (rating >= 7.0) return 'good';
  if (rating >= 6.0) return 'fair';
  return 'poor';
}

export function getRatingTierColor(
  rating: number | null | undefined,
  palette: RatingTierPalette,
): string {
  switch (getRatingTier(rating)) {
    case 'excellent':
      return palette.success;
    case 'good':
      return palette.warning;
    case 'fair':
      return palette.info;
    case 'poor':
      return palette.danger;
    default:
      return palette.muted;
  }
}
