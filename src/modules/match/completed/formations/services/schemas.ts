// File: src/modules/match/completed/formations/services/schemas.ts
// Descrizione: Zod schemas per validare le tabelle usate dal modulo
// Responsabilità: Validazione runtime e tipi derivati

// Import librerie di base
import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

import {
  PLAYER_STAT_FIELD_KEYS,
  PLAYER_STAT_LEGACY_FIELD_KEYS,
  type PlayerStatFieldKey,
  type PlayerStatLegacyFieldKey,
} from '@/modules/player/common/playerStatsCatalog';

const optionalNumber = z.number().nullable().optional();
type PlayerMatchNumberFieldKey = Exclude<PlayerStatFieldKey, 'captain'> | PlayerStatLegacyFieldKey;
const PLAYER_MATCH_NUMBER_FIELD_KEYS = PLAYER_STAT_FIELD_KEYS.filter(
  (key): key is Exclude<PlayerStatFieldKey, 'captain'> => key !== 'captain',
);
const playerMatchNumberStatsShape = Object.fromEntries(
  [...PLAYER_MATCH_NUMBER_FIELD_KEYS, ...PLAYER_STAT_LEGACY_FIELD_KEYS].map((key) => [
    key,
    optionalNumber,
  ]),
) as Record<PlayerMatchNumberFieldKey, typeof optionalNumber>;

export const PlayerRefSchema = z.object({
  id: z.number().or(z.string()),
  display_name: z.string().nullable().optional(),
  jersey: z.number().or(z.string()).nullable().optional(),
  image_path: z.string().url().nullable().optional(),
  team_id: z.number().or(z.string()).nullable().optional(),
});

export const LineupRow = z.object({
  fixture_id: z.number().or(z.string()),
  team_id: z.number().or(z.string()),
  player_id: z.number().or(z.string()),
  formation_field: z.string().nullable().optional(),
  captain: z.boolean().optional().nullable(),
  player: PlayerRefSchema.optional().nullable(),
});

export const PlayerMatchStatsRow = z.object({
  fixture_id: z.number().or(z.string()),
  player_id: z.number().or(z.string()),
  player_team_id: z.number().or(z.string()).nullable().optional(),
  captain: z.boolean().nullable().optional(),
  ...playerMatchNumberStatsShape,
});

export const SubEventRow = z.object({
  id: z.number().or(z.string()),
  fixture_id: z.number().or(z.string()),
  minute: z.union([z.string(), z.number()]),
  team_id: z.number().or(z.string()).nullable().optional(),
  player: PlayerRefSchema.nullable().optional(), // player IN
  related_player: PlayerRefSchema.nullable().optional(), // player OUT
});

export const GoalEventRow = z.object({
  id: z.number().or(z.string()).nullable().optional(),
  player_id: z.number().or(z.string()).nullable().optional(),
  related_player_id: z.number().or(z.string()).nullable().optional(),
  minute: z.union([z.string(), z.number()]).nullable().optional(),
  type: z.number().or(z.string()).nullable().optional(),
});

export const CardEventRow = z.object({
  id: z.number().or(z.string()).nullable().optional(),
  player_id: z.number().or(z.string()).nullable().optional(),
  minute: z.union([z.string(), z.number()]).nullable().optional(),
  type: z.number().or(z.string()).nullable().optional(),
});

export type TLineupRow = ZInfer<typeof LineupRow>;
export type TPlayerMatchStatsRow = ZInfer<typeof PlayerMatchStatsRow>;
export type TSubEventRow = ZInfer<typeof SubEventRow>;
export type TGoalEventRow = ZInfer<typeof GoalEventRow>;
export type TCardEventRow = ZInfer<typeof CardEventRow>;
