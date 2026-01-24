// File: src/modules/player/synopsis/utils/field.ts
// Descrizione: Utility per mappare rating numerico a colore (UI del campo posizioni).
// Responsabilità: Fornire codifica cromatica coerente per bande di rating.
// Utilizzo: Usato da PositionRatingsField.
export type RatingPalette = {
  muted: string;
  success: string;
  warning: string;
  info: string;
  orange: string;
  danger: string;
};

export function getRatingColor(rating: number | null | undefined, palette: RatingPalette): string {
  if (!rating || rating === 0) return palette.muted;
  if (rating >= 8.5) return palette.success;
  if (rating >= 7.5) return palette.warning;
  if (rating >= 6.5) return palette.info;
  if (rating >= 5.5) return palette.orange;
  return palette.danger;
}
