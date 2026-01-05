// File: src/modules/match/upcoming/compare/utils/tableMap.ts
// File: src/modules/match/upcoming/compare/utils/tableMap.ts
// Descrizione: Mappa il filtro selezionato alle tabelle Supabase corrette.
// Responsabilità: Evitare stringhe hard-coded nei servizi, fornendo mapping unico.
// Utilizzo: Consumata da getCompareStats per scegliere la tabella giusta.
import type { FilterMode } from '../types/filters';

export function getTableNames(mode: FilterMode): { homeTable: string; awayTable: string } {
  switch (mode) {
    case 'ultime5':
      return { homeTable: 'team_last5_home_stats', awayTable: 'team_last5_away_stats' };
    case 'ultime10':
      return { homeTable: 'team_last10_home_stats', awayTable: 'team_last10_away_stats' };
    case 'tutte':
    default:
      return { homeTable: 'team_home_stats', awayTable: 'team_away_stats' };
  }
}
