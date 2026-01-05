// File: src/modules/match/upcoming/combined-formations/services/schemas.ts
// Descrizione: Zod schemas e tipi per il modulo Combined Formations (pre-match).
// Responsabilità: Validare le righe di frequent_lineups e lineups (con join players).
// Utilizzo: import { FrequentLineupRowSchema, LineupWithPlayerRowSchema } from './schemas';

// Import librerie di base
import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

const IdSchema = z.union([z.string(), z.number()]).transform((v: string | number) => String(v));

export const PlayerRefSchema = z.object({
  id: IdSchema,
  display_name: z.string().nullable().optional(),
  jersey: z.union([z.string(), z.number()]).nullable().optional(),
  image_path: z.string().nullable().optional(),
  team_id: IdSchema.nullable().optional(),
});

// Riga da frequent_lineups con join player
export const FrequentLineupRowSchema = z.object({
  team_id: IdSchema,
  player_id: IdSchema,
  formation_field: z.string().nullable().optional(),
  player: PlayerRefSchema.nullable().optional(),
});

export type FrequentLineupRow = ZInfer<typeof FrequentLineupRowSchema>;

// Riga da lineups con join player (formazioni ufficiali)
export const LineupWithPlayerRowSchema = z.object({
  fixture_id: IdSchema,
  team_id: IdSchema,
  player_id: IdSchema,
  formation_field: z.string().nullable().optional(),
  player: PlayerRefSchema.nullable().optional(),
});

export type LineupWithPlayerRow = ZInfer<typeof LineupWithPlayerRowSchema>;
