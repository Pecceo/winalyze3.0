// File: src/modules/leagues/referee/services/schemas.ts
// Descrizione: Schemi Zod per payload Supabase e modello dominio Arbitri.
// Responsabilità: Validare i dati grezzi e tipizzare il dominio.
// Utilizzo: usato da services/queries per parse e normalizzazione.

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

const IdSchema = z.union([z.string(), z.number()]).transform((v: string | number) => String(v));

const RefereeStatsSchema = z.object({
  league_id: z.number().nullable().optional(),
  matches_count: z.number().nullable().optional(),
  avg_fouls_per_match: z.number().nullable().optional(),
  avg_yellow_cards_per_match: z.number().nullable().optional(),
  avg_red_cards_per_match: z.number().nullable().optional(),
});

// Join: può essere oggetto o array (o null)
export const RawRefereeSchema = z.object({
  id: IdSchema,
  common_name: z.string().nullable().optional(),
  country_id: z.union([z.string(), z.number()]).nullable().optional(),
  referee_statistics: z
    .union([RefereeStatsSchema, z.array(RefereeStatsSchema)])
    .nullable()
    .optional(),
});

export type RawReferee = ZInfer<typeof RawRefereeSchema>;
export const RawRefereeListSchema = z.array(RawRefereeSchema);

// Modello dominio “Referee” (shape attesa dall’app)
export const RefereeSchema = z.object({
  id: z.string(),
  name: z.string(),
  matchesCount: z.number(),
  avgFoulsPerMatch: z.number(),
  avgYellowCardsPerMatch: z.number(),
  avgRedCardsPerMatch: z.number(),
});

export type Referee = ZInfer<typeof RefereeSchema>;
export const RefereeListSchema = z.array(RefereeSchema);
