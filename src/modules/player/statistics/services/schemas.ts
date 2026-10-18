// File: src/modules/player/statistics/services/schemas.ts
// Descrizione: Schemi Zod e mapping tabelle per le statistiche giocatore.
// Responsabilità: Validazione runtime dei payload e costanti di supporto.

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

import {
  PLAYER_STAT_FIELD_KEYS,
  PLAYER_STAT_LEGACY_FIELD_KEYS,
  type PlayerStatFieldKey,
  type PlayerStatLegacyFieldKey,
} from '@/modules/player/common/playerStatsCatalog';

export const FilterSchema = z.enum(['all', 'home', 'away']);
export type Filter = ZInfer<typeof FilterSchema>;

export const TABLE_BY_FILTER = {
  all: 'player_general_stats',
  home: 'player_home_stats',
  away: 'player_away_stats',
} as const;
export type FilterKey = keyof typeof TABLE_BY_FILTER;

export const SUFFIX = {
  avg: '_avg',
  per90: '_per90',
} as const;
export type Suffix = (typeof SUFFIX)[keyof typeof SUFFIX];

const optionalNumber = z.number().nullable().optional();
const PLAYER_STAT_SCHEMA_KEYS = [
  ...PLAYER_STAT_FIELD_KEYS,
  ...PLAYER_STAT_LEGACY_FIELD_KEYS,
] as const;

type PlayerStatSchemaKey = PlayerStatFieldKey | PlayerStatLegacyFieldKey;
type SuffixedPlayerStatKey<S extends Suffix> = `${PlayerStatSchemaKey}${S}`;

function makeSuffixedStatsShape<S extends Suffix>(suffix: S) {
  return Object.fromEntries(
    PLAYER_STAT_SCHEMA_KEYS.map((key) => [`${key}${suffix}`, optionalNumber]),
  ) as Record<SuffixedPlayerStatKey<S>, typeof optionalNumber>;
}

export const PlayerStatsRowSchema = z.object({
  player_id: z.union([z.string(), z.number()]),
  league_id: z.number().nullable().optional(),
  season_id: z.number().nullable().optional(),
  matches_played: z.number().nullable().optional(),
  ...makeSuffixedStatsShape(SUFFIX.avg),
  ...makeSuffixedStatsShape(SUFFIX.per90),
});

export type PlayerStatsRow = ZInfer<typeof PlayerStatsRowSchema>;

export const PlayerStatHighlightRankFactSchema = z.object({
  player_id: z.union([z.string(), z.number()]).transform((value) => String(value)),
  league_id: z.coerce.number().nullable().optional(),
  season_id: z.coerce.number().nullable().optional(),
  metric_key: z.string(),
  value: z.coerce.number().nullable().optional(),
  rank: z.coerce.number().int().positive(),
  sample_size: z.coerce.number().int().nonnegative().default(0),
  is_goalkeeper_metric: z.boolean().default(false),
  direction: z.enum(['higher', 'lower']),
  scope: z.string().nullable().optional(),
});

export const PlayerStatHighlightRankFactsSchema = z.array(PlayerStatHighlightRankFactSchema);
export type PlayerStatHighlightRankFact = ZInfer<typeof PlayerStatHighlightRankFactSchema>;

export const ShotCoordinateSchema = z.object({
  playercoordinates_x: z.number().nullable(),
  playercoordinates_y: z.number().nullable(),
  shottype: z.string().nullable().optional(),
});
export type ShotCoordinate = ZInfer<typeof ShotCoordinateSchema>;

export const ShotCoordinateListSchema = z.array(ShotCoordinateSchema);
