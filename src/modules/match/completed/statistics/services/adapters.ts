// File: src/modules/match/completed/statistics/services/adapters.ts
// Descrizione: Adapter per convertire la riga Supabase in StatItem[] tipizzati.
// Responsabilità: Applicare safeNumber e associare le chiavi i18n alle statistiche.
// Utilizzo: Invocato da getMatchStatistics dopo la validazione Zod.

import { STAT_DEFINITIONS } from '../constants/statDefinitions';
import type { MatchStatisticsRow, StatItem } from '../types';
// Import helper/utilità
import { safeNumber } from '../utils/format';

// Nome e ruolo: mapMatchStatisticsRowToItems — adapter raw -> domain.
// Quando viene usata: dopo il parse Zod della risposta Supabase.
// Note tecniche: usa safeNumber per fallback a 0 in caso di valori null/undefined.
export function mapMatchStatisticsRowToItems(row: MatchStatisticsRow): StatItem[] {
  return STAT_DEFINITIONS.map(({ key, i18nKey, kind }) => {
    const homeKey = `${key}_home` as keyof MatchStatisticsRow;
    const awayKey = `${key}_away` as keyof MatchStatisticsRow;
    const home = safeNumber(row[homeKey]);
    const away = safeNumber(row[awayKey]);
    const base = { key, i18nKey, home, away } as const;
    return kind ? { ...base, kind } : base;
  });
}
