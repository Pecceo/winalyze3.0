// File: src/modules/homepage/price/services/schemas.ts
// Descrizione: Schemi Zod per la validazione dei piani/prezzi.
// Responsabilità: Tipi runtime-safe per risposte API o costanti locali.

import { z } from 'zod';
import type { infer as ZodInfer } from 'zod';

export const PlanSchema = z.object({
  // Identificativo stabile (se disponibile da backend)
  id: z.string().optional(),
  name: z.string(),
  // Stringhe pronte per UI (back-compat)
  price: z.string(),
  period: z.string(),
  description: z.string(),
  features: z.array(z.string()),
  buttonText: z.string(),
  popular: z.boolean().optional().default(false),
  color: z.string().optional(),
  checkoutEnabled: z.boolean().optional().default(true),
  // Campi numerici opzionali per normalizzazione/ordinamento (EX-006/EX-012)
  price_cents: z.number().int().nonnegative().optional(),
  currency: z.string().optional(), // es. 'EUR'
  interval: z.enum(['month', 'year']).optional(),
  rank: z.number().int().nonnegative().optional(),
});

export const PlansResponseSchema = z.array(PlanSchema);

export type Plan = ZodInfer<typeof PlanSchema>;
