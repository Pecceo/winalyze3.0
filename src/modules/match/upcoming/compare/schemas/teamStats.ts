// File: src/modules/match/upcoming/compare/schemas/teamStats.ts
// Descrizione: Schema Zod per validare TeamStats dal backend.
// Responsabilità: Garantire che i campi numerici previsti siano presenti e del tipo atteso.
// Utilizzo: Usato nel servizio getCompareStats prima di restituire i dati al dominio UI.

import { z } from 'zod';

const numericInput = z.union([z.number(), z.string(), z.null(), z.undefined()]);
const numericStat = numericInput
  .transform((value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === 'string' && value.trim() === '') return null;
    const numeric = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(numeric)) return null;
    return numeric;
  })
  .default(null);

export const TeamStatsSchema = z
  .object({
    avg_shots_for: numericStat,
    avg_shots_against: numericStat,
    avg_shots_on_target_for: numericStat,
    avg_shots_on_target_against: numericStat,
    avg_fouls_for: numericStat,
    avg_fouls_against: numericStat,
    avg_goals_for: numericStat,
    avg_goals_against: numericStat,
    avg_tackles_for: numericStat,
    avg_tackles_against: numericStat,
    avg_offsides_for: numericStat,
    avg_offsides_against: numericStat,
    avg_corners_for: numericStat,
    avg_corners_against: numericStat,
    avg_yellow_cards_for: numericStat,
    avg_yellow_cards_against: numericStat,
    avg_red_cards_for: numericStat,
    avg_red_cards_against: numericStat,
    avg_saves_for: numericStat,
    avg_saves_against: numericStat,
    avg_possession: numericStat,
    matches_played: numericStat,
  })
  .strict();
