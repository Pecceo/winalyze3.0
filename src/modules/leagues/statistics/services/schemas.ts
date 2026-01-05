// File: src/modules/leagues/statistics/services/schemas.ts
// Descrizione: Schemi Zod e tipi TS per categorie e statistiche giocatori.
// Responsabilità: Validazione runtime e contratti di tipo del modulo.
// Utilizzo: Importato da servizi, hook e componenti per tipizzazione/parse.

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const CategoryFieldSchema = z.union([
  z.literal('total_goals'),
  z.literal('total_assists'),
  z.literal('rating_avg'),
  z.literal('minutes_played_avg'),
  z.literal('shots_total_avg'),
  z.literal('shots_on_target_avg'),
  z.literal('key_passes_avg'),
  z.literal('successful_dribbles_avg'),
  z.literal('fouls_avg'),
  z.literal('fouls_drawn_avg'),
  z.literal('tackles_avg'),
]);

export type CategoryField = ZInfer<typeof CategoryFieldSchema>;

export const PlayerStatSchema = z.object({
  id: z.string(),
  name: z.string().nullable().optional(),
  display_name: z.string().nullable().optional(),
  country_id: z.number().nullable().optional(),
  photo: z.string(),
  team_name: z.string(),
  team_logo: z.string(),
  // EX-015: coercizione numerica sicura
  value: z.coerce.number(),
});

export type PlayerStat = ZInfer<typeof PlayerStatSchema>;

export const PlayerStatListSchema = z.array(PlayerStatSchema);

export const CategorySchema = z.object({
  field: CategoryFieldSchema,
  title: z.string(),
  excludeGoalkeepers: z.boolean().optional().default(false),
});

export type Category = ZInfer<typeof CategorySchema>;
