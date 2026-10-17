// File: src/modules/team/roster/services/schemas.ts
// Descrizione: Schemi Zod per validare risposte Supabase.
// Responsabilità: Fornire validazioni runtime per i servizi del roster squadra.
// Utilizzo: import { PlayerSchema, RosterResponseSchema } from './schemas'

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const CountrySchema = z
  .object({
    name: z.string().nullable().optional(),
    flag_image: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

export const PositionSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform((v: string | number) => String(v)),
    name: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

export const PlayerSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((v: string | number) => String(v)),
  display_name: z.string().default(''),
  image_path: z.string().nullable().optional(),
  // Alcuni dataset riportano "jersey" come stringa numerica: coercizziamo in numero o null
  jersey: z.preprocess((v: unknown) => {
    if (v === null || v === undefined || v === '') return null;
    const n = typeof v === 'string' ? parseInt(v, 10) : v;
    return typeof n === 'number' && Number.isFinite(n) ? n : null;
  }, z.number().nullable().optional()),
  captain: z.boolean().nullable().optional(),
  role: z.string().nullable().optional(),
  position: PositionSchema,
  detailed_position: PositionSchema,
  country: CountrySchema,
});

export const CoachSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((v: string | number) => String(v)),
  display_name: z.string().default(''),
  image_path: z.string().nullable().optional(),
  country: CountrySchema,
});

export const RosterResponseSchema = z.array(PlayerSchema);
export const RosterDataCompletenessSchema = z
  .object({
    player_count: z.number().int().nonnegative(),
    missing_country_count: z.number().int().nonnegative(),
    missing_position_count: z.number().int().nonnegative(),
    has_coach: z.boolean(),
  })
  .nullable()
  .optional();
export const TeamRosterReadModelRowSchema = z.object({
  players: RosterResponseSchema,
  coach: CoachSchema.nullable().optional(),
  data_completeness: RosterDataCompletenessSchema,
});
export const TeamRosterReadModelRowsSchema = z.array(TeamRosterReadModelRowSchema);
export type Player = ZInfer<typeof PlayerSchema>;
export type Coach = ZInfer<typeof CoachSchema>;
export type RosterDataCompleteness = ZInfer<typeof RosterDataCompletenessSchema>;
