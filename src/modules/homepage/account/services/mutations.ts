// File: src/modules/homepage/account/services/mutations.ts
// Descrizione: Mutazioni di sicurezza account (change email/password) usando Supabase Auth.
// Responsabilità: Esporre funzioni/mutazioni con Zod validation e tracciamento analytics.
// Utilizzo: Usare gli hook nelle modali del modulo Account per aggiornare email e password.

import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { track } from '@/core/analytics';
import { useSupabaseAuth } from '@/core/auth/SupabaseAuthProvider';
const emailSchema = z.string().email();
const passwordSchema = z.string().min(8);
const profileSchema = z.object({
  username: z
    .string()
    .regex(/^[A-Za-z0-9]{3,20}$/)
    .optional(),
  birth_date: z.string().optional(),
  country_id: z.number().int().optional(),
  plan_id: z.string().optional(),
  locale: z.enum(['it', 'en', 'de', 'fr', 'es', 'pt']).optional(),
});

type ProfileMeta = z.infer<typeof profileSchema>;

export function useChangeEmail() {
  const auth = useSupabaseAuth();
  return useMutation({
    mutationFn: async (email: string) => {
      const next = emailSchema.parse(email.trim().toLowerCase());
      track('Account.Profile.Update.Start');
      await auth.updateEmail(next);
      track('Account.Profile.Update.Success');
      return undefined;
    },
    onError: (err: unknown) => {
      track('Account.Profile.Update.Error', { code: mapErrorCode(err) });
    },
  });
}

export function useChangePassword() {
  const auth = useSupabaseAuth();
  return useMutation({
    mutationFn: async (password: string) => {
      const next = passwordSchema.parse(password);
      track('Account.Security.ChangePassword.Start');
      await auth.updatePassword(next);
      track('Account.Security.ChangePassword.Success');
      return undefined;
    },
    onError: (err: unknown) => {
      track('Account.Security.ChangePassword.Error', { code: mapErrorCode(err) });
    },
  });
}

export function useDeleteAccount() {
  const auth = useSupabaseAuth();
  return useMutation({
    mutationFn: async (confirmation: string) => {
      track('Account.Delete.Start');
      return auth.deleteAccount(confirmation.trim());
    },
    onError: (err: unknown) => {
      track('Account.Delete.Error', { code: mapErrorCode(err) });
    },
    onSuccess: (result) => {
      track('Account.Delete.Success', {
        confirmationEmailSent: result.confirmationEmailSent,
        ...(result.confirmationEmailBlocked
          ? { confirmationEmailBlocked: result.confirmationEmailBlocked }
          : {}),
      });
    },
  });
}

export function useUpdateProfile() {
  const auth = useSupabaseAuth();
  return useMutation({
    mutationFn: async (meta: ProfileMeta) => {
      const next = profileSchema.parse(meta) as ProfileMeta;
      track('Account.Profile.Update.Start');
      await auth.updateProfile(next);
      track('Account.Profile.Update.Success');
      return undefined;
    },
    onError: (err: unknown) => {
      track('Account.Profile.Update.Error', { code: mapErrorCode(err) });
    },
  });
}

function mapErrorCode(err: unknown): string {
  const e = err as { name?: string; message?: string } | undefined;
  const msg = (e?.message ?? '').toLowerCase();
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) return 'network';
  if (
    msg.includes('unauthorized') ||
    msg.includes('forbidden') ||
    msg.includes('jwt') ||
    msg.includes('token')
  )
    return 'auth';
  if (msg.includes('rate') || msg.includes('too many') || msg.includes('limit'))
    return 'rate_limit';
  return (e?.name ?? 'unknown').toLowerCase() || 'unknown';
}
