// File: src/modules/match/upcoming/compare/services/schemas.ts
// Descrizione: Zod schemas e tipi per il modulo Compare Pre-Match.
// Responsabilità:
//  - Validare la riga grezza proveniente dalle tabelle team_*_stats
//  - Esporre un alias allo schema di dominio TeamStatsSchema
// Utilizzo:
//  - import { TeamStatsRowSchema, TeamStatsSchema, type TeamStatsRow, type TeamStats } from './schemas';

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

import { TeamStatsSchema as DomainTeamStatsSchema } from '../schemas/teamStats';
import type { TeamStats as TeamStatsType } from '../types/teamStats';

const IdSchema = z.union([z.string(), z.number()]).transform((v: string | number) => String(v)); // <-- tipo esplicito, no implicit any

const Num = z.number().nullable().optional();

/**
 * Schema "grezzo" per una riga delle tabelle team_*_stats.
 * È tollerante: accetta extra fields via .passthrough().
 */
export const TeamStatsRowSchema = z
  .object({
    team_id: IdSchema,
    league_id: IdSchema.optional(),
    season_id: IdSchema.optional(),

    matches_played: Num,

    avg_shots_for: Num,
    avg_shots_against: Num,
    avg_shots_on_target_for: Num,
    avg_shots_on_target_against: Num,
    avg_shots_off_for: Num,
    avg_shots_off_against: Num,
    avg_shots_inside_for: Num,
    avg_shots_inside_against: Num,
    avg_shots_outside_for: Num,
    avg_shots_outside_against: Num,
    avg_shots_blocked_for: Num,
    avg_shots_blocked_against: Num,

    avg_corners_for: Num,
    avg_corners_against: Num,
    avg_fouls_for: Num,
    avg_fouls_against: Num,
    avg_offsides_for: Num,
    avg_offsides_against: Num,
    avg_yellow_cards_for: Num,
    avg_yellow_cards_against: Num,
    avg_red_cards_for: Num,
    avg_red_cards_against: Num,
    avg_saves_for: Num,
    avg_saves_against: Num,

    avg_possession: Num,
    avg_throwins_for: Num,
    avg_throwins_against: Num,
    avg_tackles_for: Num,
    avg_tackles_against: Num,
    avg_interceptions_for: Num,
    avg_interceptions_against: Num,
  })
  .passthrough();

export type TeamStatsRow = ZInfer<typeof TeamStatsRowSchema>;

// Re-export schema di dominio per coerenza con gli altri moduli
export const TeamStatsSchema = DomainTeamStatsSchema;
export type TeamStats = TeamStatsType;
