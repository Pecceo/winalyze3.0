// File: src/modules/player/statistics/utils/ratingColor.ts
// Descrizione: Mappa il voto medio in un colore di fascia per lo scoreboard delle statistiche.
// Responsabilità: Bande cromatiche coerenti (eccellente→insufficiente) guidate dai token del tema.
// Utilizzo: StatsScoreboard per colorare il valore "Voto".

export type RatingColorPalette = {
  muted: string;
  success: string;
  warning: string;
  info: string;
  bronze: string;
  danger: string;
};

export function getStatRatingColor(
  rating: number | null | undefined,
  palette: RatingColorPalette,
): string {
  if (rating === null || rating === undefined || !Number.isFinite(rating) || rating <= 0) {
    return palette.muted;
  }
  if (rating >= 8.5) return palette.success;
  if (rating >= 7.5) return palette.warning;
  if (rating >= 6.5) return palette.info;
  if (rating >= 5.5) return palette.bronze;
  return palette.danger;
}
