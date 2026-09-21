// File: src/modules/match/upcoming/compare/utils/tableMap.ts
// File: src/modules/match/upcoming/compare/utils/tableMap.ts
// Descrizione: Mappa il filtro selezionato alle tabelle Supabase corrette.
// Responsabilità: Evitare stringhe hard-coded nei servizi, fornendo mapping unico.
// Utilizzo: Consumata da getCompareStats per scegliere la tabella giusta.
import type { FilterMode } from '../types/filters';

export function getTableNames(_mode: FilterMode): { homeTable: string; awayTable: string } {
  switch (_mode) {
    case 'ultime5':
      return { homeTable: 'team_last5_general_stats', awayTable: 'team_last5_general_stats' };
    case 'ultime10':
      return { homeTable: 'team_last10_general_stats', awayTable: 'team_last10_general_stats' };
    case 'tutte':
    default:
      return { homeTable: 'team_general_stats', awayTable: 'team_general_stats' };
  }
}
