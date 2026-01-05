// File: src/core/auth/types.ts
// Descrizione: Tipi condivisi per il dominio Auth.
// Responsabilità: Esporre shape coerenti per sessione, utente e profilo.

import type { Session } from '@supabase/supabase-js';

import type { Locale } from '@/core/i18n';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export type AuthUser = {
  id: string;
  email: string | null;
  emailConfirmedAt: string | null;
  username: string | null;
  birthDate: string | null;
  countryId: number | null;
  planId: string | null;
  locale: Locale | null;
};

export type AuthProfile = {
  username: string | null;
  birthDate: string | null;
  countryId: number | null;
  planId: string | null;
  locale: Locale | null;
};

export type AuthSession = Session | null;
