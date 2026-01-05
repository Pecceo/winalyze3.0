// File: src/modules/match/completed/statistics/services/schemas.ts
// Descrizione: Zod schemas per validare la riga della tabella match_statistics.
// Responsabilità: Validare shape tollerante (number|null|undefined) delle coppie *_home/_away.
// Utilizzo: import { MatchStatisticsRowSchema } from './schemas'

// Import librerie di base
import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

// Import componenti/moduli interni
import { STAT_DEFINITIONS } from '../constants/statDefinitions';
// Import tipi dominio
import type { StatKey } from '../types';

const num = z.number().finite().nullable().optional();

export const MatchStatisticsRowSchema = z.object({
  fixture_id: z.union([z.string(), z.number()]).optional(),
  possession_home: num,
  possession_away: num,
  shots_home: num,
  shots_away: num,
  shots_on_target_home: num,
  shots_on_target_away: num,
  shots_inside_home: num,
  shots_inside_away: num,
  shots_outside_home: num,
  shots_outside_away: num,
  shots_blocked_home: num,
  shots_blocked_away: num,
  shots_off_home: num,
  shots_off_away: num,
  corners_home: num,
  corners_away: num,
  fouls_home: num,
  fouls_away: num,
  tackles_home: num,
  tackles_away: num,
  interceptions_home: num,
  interceptions_away: num,
  offsides_home: num,
  offsides_away: num,
  throwins_home: num,
  throwins_away: num,
  yellow_cards_home: num,
  yellow_cards_away: num,
  red_cards_home: num,
  red_cards_away: num,
  saves_home: num,
  saves_away: num,
});

export type MatchStatisticsRow = ZInfer<typeof MatchStatisticsRowSchema>;
export const MatchStatisticsRowListSchema = z.array(MatchStatisticsRowSchema).min(0);

const statKeys = STAT_DEFINITIONS.map((def) => def.key) as [StatKey, ...StatKey[]];

export const StatItemSchema = z.object({
  key: z.enum(statKeys),
  i18nKey: z.string().min(1),
  home: z.number().finite().min(0),
  away: z.number().finite().min(0),
  kind: z.enum(['percent', 'count']).optional(),
});

export type StatItem = ZInfer<typeof StatItemSchema>;
export const StatItemsSchema = z.array(StatItemSchema).min(statKeys.length).max(statKeys.length);
