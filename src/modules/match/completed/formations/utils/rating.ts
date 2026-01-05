// File: src/modules/match/completed/formations/utils/rating.ts
// Descrizione: Utilità per rating (colori, badge)

// Import componenti/moduli interni
import { tokens } from '../constants/ui';

export function getRatingColor(rating?: number | null): string {
  const r = Number(rating ?? 0);
  if (!r || r === 0) return tokens.colors.textSecondary;
  if (r >= 8.5) return tokens.colors.brand;
  if (r >= 7.5) return tokens.colors.home; // good performance
  if (r >= 6.5) return tokens.colors.fieldLine; // average
  if (r >= 5.5) return tokens.colors.away; // below avg
  return tokens.colors.danger; // poor
}

export function isPerfect10(rating?: number | null): boolean {
  return Number(rating ?? 0) >= 9.8; // soglia alta per badge "10"
}
