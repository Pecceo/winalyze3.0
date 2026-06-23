// File: src/modules/player/synopsis/utils/rating.ts
// Descrizione: Mappa il voto medio in una fascia qualitativa (tier) coerente con getRatingColor.
// Responsabilità: Fornire chiave tier + label di fallback, riusando le bande cromatiche del campo.
// Utilizzo: Anello voto, tag qualitativo e legenda del modulo player/synopsis.

export type RatingTierKey = 'excellent' | 'veryGood' | 'good' | 'fair' | 'poor' | 'none';

const TIER_FALLBACK_IT: Record<RatingTierKey, string> = {
  excellent: 'Eccellente',
  veryGood: 'Ottimo',
  good: 'Buono',
  fair: 'Sufficiente',
  poor: 'Insufficiente',
  none: 'N/D',
};

// Bande allineate 1:1 a getRatingColor (utils/field.ts): success/warning/info/orange/danger/muted.
export function getRatingTier(rating: number | null | undefined): RatingTierKey {
  if (rating === null || rating === undefined || !Number.isFinite(rating) || rating <= 0) {
    return 'none';
  }
  if (rating >= 8.5) return 'excellent';
  if (rating >= 7.5) return 'veryGood';
  if (rating >= 6.5) return 'good';
  if (rating >= 5.5) return 'fair';
  return 'poor';
}

export function getRatingTierFallback(key: RatingTierKey): string {
  return TIER_FALLBACK_IT[key];
}
