// File: src/modules/leagues/teams/services/schemas.ts
// Descrizione: Schemi Zod per validare la lista squadre del modulo Leagues/Teams.
// Responsabilità: Validare e tipizzare i payload provenienti da Supabase.
// Utilizzo: Usato dai servizi di fetch e dagli hook.

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const TeamSchema = z.object({
  id: z.coerce.string().min(1),
  // Trim e validazione non-vuoto post-trim
  name: z.coerce
    .string()
    .transform((s: string) => s.trim())
    .refine((s: string) => s.length > 0, { message: 'name must be non-empty' }),
  logo: z
    .union([z.string(), z.null()])
    .transform((v: string | null) => (typeof v === 'string' ? v.trim() : v))
    .nullable()
    .optional()
    .default(null),
  primaryColor: z
    .union([z.string(), z.null()])
    .transform((v: string | null) => (typeof v === 'string' ? v.trim() : v))
    .nullable()
    .optional(),
  secondaryColor: z
    .union([z.string(), z.null()])
    .transform((v: string | null) => (typeof v === 'string' ? v.trim() : v))
    .nullable()
    .optional(),
});
export type Team = ZInfer<typeof TeamSchema>;

export const TeamListSchema = z.array(TeamSchema);
