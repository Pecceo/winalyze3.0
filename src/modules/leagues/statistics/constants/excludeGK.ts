// File: src/modules/leagues/statistics/constants/excludeGK.ts
// Descrizione: Regola centralizzata per esclusione portieri per categoria.
// Responsabilità: Evitare duplicazioni tra hook e servizi.

import type { CategoryField } from '../services/schemas';

export const CATEGORY_EXCLUDE_GK: Record<CategoryField, boolean> = {
  total_goals: false,
  total_assists: false,
  goal_assist_total: false,
  rating_avg: false,
  minutes_played_avg: true,
  shots_total_avg: false,
  shots_on_target_avg: false,
  key_passes_avg: false,
  successful_dribbles_avg: false,
  fouls_avg: false,
  fouls_drawn_avg: false,
  tackles_avg: false,
};
