// File: src/modules/match/upcoming/combined-formations/services/schemas.ts
// Descrizione: Zod schemas del modulo Duelli: forma recente (RPC) e arbitro.
// Responsabilità: Validare i payload esterni prima dell'uso nel modello.
// Utilizzo: import { RecentFormRowSchema, RefereeStatsRowSchema } from './schemas';

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

// Riga della RPC get_players_recent_form (forma recente per giocatore)
export const RecentFormRowSchema = z.object({
  player_id: z.number(),
  position_id: z.number().nullable().optional(),
  fixture_id: z.number(),
  fixture_date: z.string(),
  is_home: z.boolean().nullable().optional(),
  minutes_played: z.number(),
  fouls: z.number(),
  fouls_drawn: z.number(),
  tackles: z.number(),
  yellow_cards: z.number(),
  red_cards: z.number(),
});

export type RecentFormRow = ZInfer<typeof RecentFormRowSchema>;

// Anagrafica arbitro (join da fixtures.referee_id -> referees)
export const RefereeRowSchema = z
  .object({
    id: z.number(),
    display_name: z.string().nullable().optional(),
    common_name: z.string().nullable().optional(),
    name: z.string().nullable().optional(),
    image_path: z.string().nullable().optional(),
  })
  .nullable();

// Riga referee_statistics (medie per lega/stagione)
export const RefereeStatsRowSchema = z.object({
  referee_id: z.number(),
  matches_count: z.number(),
  avg_yellow_cards_per_match: z.number().nullable(),
  avg_fouls_per_match: z.number().nullable(),
});
