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
