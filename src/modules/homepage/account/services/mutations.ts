// File: src/modules/homepage/account/services/mutations.ts
// Descrizione: Mutazioni di sicurezza account (change email/password) usando Supabase Auth.
// Responsabilità: Esporre funzioni/mutazioni con Zod validation e tracciamento analytics.
// Utilizzo: Usare gli hook nelle modali del modulo Account per aggiornare email e password.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { track } from '@/core/analytics';
import { newPasswordSchema } from '@/core/auth/passwordPolicy';
import { useSupabaseAuth } from '@/core/auth/SupabaseAuthProvider';
import type { Profile } from '@/modules/homepage/account/types';

import { accountKeys } from './queryKeys';
const emailSchema = z.string().email();
const passwordSchema = newPasswordSchema;
const profileSchema = z
  .object({
    username: z
      .string()
      .regex(/^[A-Za-z0-9]{3,20}$/)
      .optional(),
    country_id: z.number().int().optional(),
    locale: z.enum(['it', 'en', 'de', 'fr', 'es', 'pt']).optional(),
  })
  .strict();

type ProfileMeta = z.infer<typeof profileSchema>;

function onEmailUpdated() {
  track('Account.Profile.Update.Success');
}

function onPasswordChanged() {
  track('Account.Security.ChangePassword.Success');
}

function onAccountDeleted(result: {
  confirmationEmailSent: boolean;
  confirmationEmailBlocked: string | null;
}) {
  track('Account.Delete.Success', {
    confirmationEmailSent: result.confirmationEmailSent,
    ...(result.confirmationEmailBlocked
      ? { confirmationEmailBlocked: result.confirmationEmailBlocked }
      : {}),
  });
}

function onProfileUpdated() {
  track('Account.Profile.Update.Success');
}

export function useChangeEmail() {
  const auth = useSupabaseAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (email: string) => {
      const next = emailSchema.parse(email.trim().toLowerCase());
      track('Account.Profile.Update.Start');
      await auth.updateEmail(next);
      return undefined;
    },
    onError: (err: unknown) => {
      track('Account.Profile.Update.Error', { code: mapErrorCode(err) });
    },
    onSuccess: async () => {
      onEmailUpdated();
      await queryClient.invalidateQueries({ queryKey: accountKeys.root });
    },
  });
}

export function useChangePassword() {
  const auth = useSupabaseAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (password: string) => {
      const next = passwordSchema.parse(password);
      track('Account.Security.ChangePassword.Start');
      await auth.updatePassword(next);
      return undefined;
    },
    onError: (err: unknown) => {
      track('Account.Security.ChangePassword.Error', { code: mapErrorCode(err) });
    },
    onSuccess: async () => {
      onPasswordChanged();
      await queryClient.invalidateQueries({ queryKey: accountKeys.root });
    },
  });
}

export function useDeleteAccount() {
  const auth = useSupabaseAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (confirmation: string) => {
      track('Account.Delete.Start');
      return auth.deleteAccount(confirmation);
    },
    onError: (err: unknown) => {
      if (
        (err as { code?: string; serverDeletionSucceeded?: boolean })?.serverDeletionSucceeded ===
        true
      ) {
        queryClient.removeQueries({ queryKey: accountKeys.root });
      }
      track('Account.Delete.Error', { code: mapErrorCode(err) });
    },
    onSuccess: (result) => {
      onAccountDeleted(result);
      queryClient.removeQueries({ queryKey: accountKeys.root });
    },
  });
}

export function useUpdateProfile() {
  const auth = useSupabaseAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (meta: ProfileMeta) => {
      const next = profileSchema.parse(meta) as ProfileMeta;
      track('Account.Profile.Update.Start');
      return auth.updateProfile(next);
    },
    onMutate: async (meta) => {
      await queryClient.cancelQueries({ queryKey: accountKeys.root });
      const snapshots = queryClient.getQueriesData<Profile | null>({ queryKey: accountKeys.root });
      queryClient.setQueriesData<Profile | null>({ queryKey: accountKeys.root }, (current) => {
        if (!current) return current;
        return {
          ...current,
          ...(meta.username !== undefined ? { username: meta.username } : {}),
          ...(meta.country_id !== undefined ? { countryId: meta.country_id } : {}),
          ...(meta.locale !== undefined ? { locale: meta.locale } : {}),
        };
      });
      return { snapshots };
    },
    onError: (err: unknown, _meta, context) => {
      context?.snapshots.forEach(([key, value]) => queryClient.setQueryData(key, value));
      track('Account.Profile.Update.Error', { code: mapErrorCode(err) });
    },
    onSuccess: (confirmed) => {
      if (confirmed) {
        queryClient.setQueriesData<Profile | null>({ queryKey: accountKeys.root }, (current) => {
          if (!current) return current;
          return {
            ...current,
            username: confirmed.username,
            birthDate: confirmed.birthDate,
            countryId: confirmed.countryId,
            locale: confirmed.locale,
          };
        });
      }
      onProfileUpdated();
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: accountKeys.root });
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
