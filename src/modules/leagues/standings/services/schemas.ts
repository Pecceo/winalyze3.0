// File: src/modules/leagues/standings/services/schemas.ts
// Descrizione: Schemi Zod per validare le righe "standings" e la join del team.
// Responsabilità: Validazione runtime dei dati Supabase e derivazione tipi TS.
// Utilizzo: import { StandingSchema, type Standing } from './schemas';

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const TeamJoinSchema = z
  .object({
    id: z.coerce.string(),
    name: z.string(),
    logo: z.string().nullable().optional(),
  })
  .strict()
  .nullable()
  .optional();

export const StandingSchema = z
  .object({
    team_id: z.coerce.string(),
    league_id: z.coerce.string(),
    season_id: z.coerce.string().nullable().optional(),
    points: z.coerce.number().catch(0),
    played: z.coerce.number().catch(0),
    won: z.coerce.number().catch(0),
    draw: z.coerce.number().catch(0),
    lost: z.coerce.number().catch(0),
    goals_for: z.coerce.number().catch(0),
    goals_against: z.coerce.number().catch(0),
    position: z.coerce.number().int().positive().nullable().optional().catch(null),
    form: z.string().nullable().optional(),
    standing_rule_type_id: z.coerce.number().nullable().optional().catch(null),
    team: TeamJoinSchema,
  })
  .strict();

export type StandingBase = ZInfer<typeof StandingSchema>;

export type Standing = Omit<StandingBase, 'position'> & {
  position: number | null;
  goalDifference: number;
};
