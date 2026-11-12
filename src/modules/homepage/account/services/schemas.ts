// File: src/modules/homepage/account/services/schemas.ts
// Descrizione: Schemi Zod per validazione input/output del modulo Account.
// Responsabilità: Validare i payload delle form e le risposte di profilo.

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

import { newPasswordSchema } from '@/core/auth/passwordPolicy';

export const emailSchema = z.string().email('Email non valida').min(1, "Inserisci l'email");

export const passwordSchema = newPasswordSchema;

export const profileSchema = z.object({
  id: z.string(),
  fullName: z.string().nullable().optional(),
  email: z.string().email().nullable().optional(),
  pendingEmail: z.string().email().nullable().optional(),
  username: z.string().nullable().optional(),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  countryId: z.number().nullable().optional(),
  planId: z.string().nullable().optional(),
  locale: z.enum(['it', 'en', 'de', 'fr', 'es', 'pt']).nullable().optional(),
});

// Tipi derivati via Zod inferenza
export type EmailInput = ZInfer<typeof emailSchema>;
export type PasswordInput = ZInfer<typeof passwordSchema>;
export type Profile = ZInfer<typeof profileSchema>;
