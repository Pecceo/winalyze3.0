// File: src/modules/match/upcoming/officials/utils/rating.ts
// Descrizione: Helpers per colori rating (badge MVP) coerenti col design token del modulo.
// Responsabilità: Normalizzare i colori in base alla soglia di rating.
// Utilizzo: OfficialFormationsCard e affini.

// Import componenti/moduli interni
import { OFFICIALS_COLORS } from '../constants/ui';

export function getRatingColor(rating?: number | null): string {
  const r = rating ?? 0;
  if (r >= 8.5) return OFFICIALS_COLORS.positive;
  if (r >= 7.0) return OFFICIALS_COLORS.info;
  if (r > 0) return OFFICIALS_COLORS.negative;
  return OFFICIALS_COLORS.neutral;
}
