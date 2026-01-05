// File: src/modules/homepage/account/services/queries.ts
// Descrizione: Hook TanStack Query per profilo utente e azioni account.
// Responsabilità: Incapsulare fetch/stato per profilo e logout utilizzando Supabase Auth provider.
// Utilizzo: Importare gli hook in screen/componenti del modulo Account per ottenere profilo e logout.

import { useMutation, useQuery } from '@tanstack/react-query';

import { track } from '@/core/analytics';
import { useSupabaseAuth } from '@/core/auth/SupabaseAuthProvider';
import type { Locale } from '@/core/i18n';
import type { Profile } from '@/modules/homepage/account/types';

import { accountKeys } from './queryKeys';
import { profileSchema } from './schemas';

type AuthUser = {
  id?: string;
  fullName?: string | null;
  email?: string | null;
  username?: string | null;
  birthDate?: string | null;
  countryId?: number | null;
  planId?: string | null;
  locale?: Locale | null;
} | null;

export function useProfileQuery() {
  const auth = useSupabaseAuth();
  const signature = `${auth.user?.email ?? ''}:${auth.user?.birthDate ?? ''}:${
    auth.user?.locale ?? ''
  }:${auth.user?.username ?? ''}:${auth.user?.countryId ?? ''}:${auth.user?.planId ?? ''}`;
  return useQuery<Profile>({
    queryKey: accountKeys.profile(auth.user?.id, signature),
    queryFn: async () => {
      try {
        const u: AuthUser = auth.user;
        const raw = u
          ? {
              id: u.id ?? 'unknown',
              fullName: u.fullName ?? null,
              email: u.email ?? null,
              username: u.username ?? null,
              birthDate: u.birthDate ?? null,
              countryId: u.countryId ?? null,
              planId: u.planId ?? null,
              locale: u.locale ?? null,
            }
          : {
              id: 'anonymous',
              fullName: null,
              email: null,
              username: null,
              birthDate: null,
              countryId: null,
              planId: null,
              locale: null,
            };
        const parsed = profileSchema.parse(raw) as Profile;
        return parsed;
      } catch (err) {
        track('Account.Profile.Error', { code: mapErrorCode(err) });
        throw err;
      }
    },
  });
}

export function useLogout() {
  const auth = useSupabaseAuth();
  return useMutation({
    mutationFn: async () => {
      track('Account.Logout.Start');
      await auth.signOut();
      track('Account.Logout.Success');
      return undefined;
    },
    onError: (err: unknown) => {
      track('Account.Logout.Error', { code: mapErrorCode(err) });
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
