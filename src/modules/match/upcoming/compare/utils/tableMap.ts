// File: src/modules/match/upcoming/compare/utils/tableMap.ts
// File: src/modules/match/upcoming/compare/utils/tableMap.ts
// Descrizione: Mappa il filtro selezionato alle tabelle Supabase corrette.
// Responsabilità: Evitare stringhe hard-coded nei servizi, fornendo mapping unico.
// Utilizzo: Consumata da getCompareStats per scegliere la tabella giusta.
import type { FilterMode } from '../types/filters';

export function getTableNames(_mode: FilterMode): { homeTable: string; awayTable: string } {
  return { homeTable: 'team_home_stats', awayTable: 'team_away_stats' };
}
