// File: src/modules/player/synopsis/utils/field.ts
// Descrizione: Utility per mappare rating numerico a colore (UI del campo posizioni).
// Responsabilità: Fornire codifica cromatica coerente per bande di rating.
// Utilizzo: Usato da PositionRatingsField.
export function getRatingColor(rating: number | null | undefined): string {
  if (!rating || rating === 0) return '#9ca3af';
  if (rating >= 8.5) return '#10b981';
  if (rating >= 7.5) return '#f59e0b';
  if (rating >= 6.5) return '#3b82f6';
  if (rating >= 5.5) return '#f97316';
  return '#ef4444';
}
