// File: src/modules/match/upcoming/analysis/utils/statMapping.ts
// Mappa StatType -> colonne DB (home/away)

import type { StatType } from '../types';

// Usiamo string per semplicità negli indici runtime
export type StatMapping = { homeKey: string; awayKey: string };

export const STAT_MAPPING: Record<StatType, StatMapping> = {
  'Tiri Totali': { homeKey: 'shots_home', awayKey: 'shots_away' },
  'Tiri In Porta': { homeKey: 'shots_on_target_home', awayKey: 'shots_on_target_away' },
  Falli: { homeKey: 'fouls_home', awayKey: 'fouls_away' },
  Contrasti: { homeKey: 'tackles_home', awayKey: 'tackles_away' },
  Fuorigioco: { homeKey: 'offsides_home', awayKey: 'offsides_away' },
  "Calci d'Angolo": { homeKey: 'corners_home', awayKey: 'corners_away' },
  'Cartellini Gialli': { homeKey: 'yellow_cards_home', awayKey: 'yellow_cards_away' },
  'Cartellini Rossi': { homeKey: 'red_cards_home', awayKey: 'red_cards_away' },
  Parate: { homeKey: 'saves_home', awayKey: 'saves_away' },
  'Possesso Palla': { homeKey: 'possession_home', awayKey: 'possession_away' },
};
