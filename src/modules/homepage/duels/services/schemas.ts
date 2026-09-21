// File: src/modules/homepage/duels/services/schemas.ts
// Descrizione: Schemi Zod del dominio locale (League, Team) e liste.
// Responsabilità: Validare runtime le strutture adattate dai servizi Supabase.
// Utilizzo: Importati dai servizi (queries/teams) e dagli hooks per typing consistente.

// Import librerie di base
import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

// Schemi principali
export const LeagueSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  country: z.string().min(1).optional().default('Unknown'),
  logo: z.string().nullable().optional().default(null),
  seasonId: z.string().nullable().optional().default(null),
});
export type League = ZInfer<typeof LeagueSchema>;

export const TeamSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shortCode: z.string().min(1).nullable().optional().default(null),
  logo: z.string().nullable().optional().default(null),
});
export type Team = ZInfer<typeof TeamSchema>;

// Liste
export const LeagueListSchema = z.array(LeagueSchema);
export const TeamListSchema = z.array(TeamSchema);
