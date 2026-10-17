// File: src/modules/auth/services/schemas.ts
// Descrizione: Schemi di validazione per il modulo Auth.

import { z } from 'zod';

import { loginPasswordSchema, newPasswordSchema } from '@/core/auth/passwordPolicy';
import { parseBirthDateInput } from '@/core/utils/birthDate';

export const usernameSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9]{3,20}$/, 'invalid_username');

export const emailSchema = z.string().trim().email('invalid_email');

export const passwordSchema = newPasswordSchema;

export const birthDateSchema = z.string().refine((value) => Boolean(parseBirthDateInput(value)), {
  message: 'invalid_birth_date',
});

export const countryIdSchema = z.coerce.number().int().positive('invalid_country');

export const registerSchema = z
  .object({
    email: emailSchema,
    username: usernameSchema,
    birthDate: birthDateSchema,
    countryId: countryIdSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    legalConsentAccepted: z.boolean().refine((value) => value, {
      message: 'consent_required',
    }),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'password_mismatch',
  });

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

export type LoginInput = z.infer<typeof loginSchema>;

export const forgotSchema = z.object({
  email: emailSchema,
});

export type ForgotInput = z.infer<typeof forgotSchema>;

export const resetSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'password_mismatch',
  });

export type ResetInput = z.infer<typeof resetSchema>;
