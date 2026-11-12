// File: src/core/auth/SupabaseAuthProvider.tsx
// Descrizione: Provider Auth Supabase con sincronizzazione profilo.
// Responsabilità: Gestire sessione, profilo e API auth per l'app.

import type { Session, User as SupabaseUser } from '@supabase/supabase-js';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { setAnalyticsSession } from '@/core/analytics/context';
import { getAuthRedirectUrl } from '@/core/auth/links';
import { bootstrapEnv } from '@/core/config/env';
import { DEFAULT_LOCALE, setLocale, type Locale } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { getSupabaseAuthStorageKeys, getSupabaseClient } from '@/core/supabase';
import { withBestEffortFallback } from '@/core/utils/bestEffort';

import {
  authenticateBiometric,
  getBiometricPreferences,
  isBiometricAvailable,
  migrateLegacyBiometricPreferences,
  setBiometricEnabled as persistBiometricEnabled,
  setBiometricPrompted as persistBiometricPrompted,
} from './biometrics';
import { sameSupabaseSession } from './biometricSession';
import { purgeAuthStorageKeys } from './storage';
import { SupabaseAuthContext } from './SupabaseAuthContext';

type User = {
  id?: string;
  email?: string | null;
  emailConfirmedAt?: string | null;
  username?: string | null;
  birthDate?: string | null;
  countryId?: number | null;
  planId?: string | null;
  locale?: Locale | null;
} | null;

type Profile = {
  username: string | null;
  birthDate: string | null;
  countryId: number | null;
  planId: string | null;
  locale: Locale | null;
} | null;

type ProfileMeta = {
  username: string;
  birth_date: string;
  country_id: number;
  locale?: Locale;
  legal_consent?: {
    accepted_at: string;
    source: 'register';
    documents: {
      privacy: {
        route: string;
        url: string;
      };
      terms: {
        route: string;
        url: string;
      };
    };
  };
};

type ProfileUpdate = {
  username?: string;
  birth_date?: string;
  country_id?: number;
  locale?: Locale;
};

type BiometricPromptOptions = {
  promptMessage: string;
  cancelLabel?: string;
  fallbackLabel?: string;
};

type DeleteAccountResult = {
  deletedUserId: string;
  confirmationEmailSent: boolean;
  confirmationEmailBlocked: string | null;
};

const PROFILE_LOADING_IDLE = false;

type DeleteAccountResponsePayload = {
  error?: string;
  deletedUserId?: string;
  confirmationEmailSent?: boolean;
  confirmationEmailBlocked?: string | null;
};

export type AuthContextValue = {
  user: User;
  profile: Profile;
  session: Session | null;
  isSignedIn: boolean;
  loading: boolean;
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  biometricPrompted: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    meta: ProfileMeta,
    redirectTo?: string,
  ) => Promise<{ session: boolean }>;
  resendSignupConfirmation: (email: string, redirectTo?: string) => Promise<void>;
  resetPassword: (email: string, redirectTo?: string) => Promise<void>;
  signOut: () => Promise<void>;
  enableBiometric: (options?: BiometricPromptOptions) => Promise<void>;
  disableBiometric: () => Promise<void>;
  unlockWithBiometrics: (options: BiometricPromptOptions) => Promise<void>;
  markBiometricPrompted: () => Promise<void>;
  updateEmail: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  deleteAccount: (confirmation: string) => Promise<DeleteAccountResult>;
  updateProfile: (meta: ProfileUpdate) => Promise<Profile>;
  refreshProfile: () => Promise<void>;
};

const defaultValue: AuthContextValue = {
  user: null,
  profile: null,
  session: null,
  isSignedIn: false,
  loading: true,
  biometricAvailable: false,
  biometricEnabled: false,
  biometricPrompted: false,
  signIn: async () => {},
  signUp: async () => ({ session: false }),
  resendSignupConfirmation: async () => {},
  resetPassword: async () => {},
  signOut: async () => {},
  enableBiometric: async () => {},
  disableBiometric: async () => {},
  unlockWithBiometrics: async () => {},
  markBiometricPrompted: async () => {},
  updateEmail: async () => {},
  updatePassword: async () => {},
  deleteAccount: async () => ({
    deletedUserId: '',
    confirmationEmailSent: false,
    confirmationEmailBlocked: null,
  }),
  updateProfile: async () => null,
  refreshProfile: async () => {},
};

const AUTH_BOOTSTRAP_TIMEOUT_MS = 5000;
const AUTH_BOOTSTRAP_TIMEOUT_MESSAGE = 'auth:bootstrap_timeout';

type ProfileRow = {
  username: string | null;
  birth_date: string | null;
  country_id: number | null;
  plan_id: string | null;
  locale: string | null;
};

type ConfirmedProfileRow = ProfileRow & {
  id: string;
};

function normalizeLocale(value?: string | null): Locale | null {
  if (
    value === 'it' ||
    value === 'en' ||
    value === 'de' ||
    value === 'fr' ||
    value === 'es' ||
    value === 'pt'
  ) {
    return value;
  }
  return null;
}

function mapUser(authUser: SupabaseUser | null, profile: ProfileRow | null): User {
  if (!authUser) return null;
  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const metaUsername = typeof meta.username === 'string' ? meta.username : null;
  const metaBirthDate = typeof meta.birth_date === 'string' ? meta.birth_date : null;
  const metaCountryId =
    meta.country_id === null || meta.country_id === undefined
      ? null
      : typeof meta.country_id === 'number'
        ? meta.country_id
        : Number(meta.country_id);
  const metaLocale = typeof meta.locale === 'string' ? meta.locale : null;

  return {
    id: authUser.id,
    email: authUser.email ?? null,
    emailConfirmedAt: authUser.email_confirmed_at ?? null,
    username: profile?.username ?? metaUsername ?? null,
    birthDate: profile?.birth_date ?? metaBirthDate ?? null,
    countryId:
      profile?.country_id ?? (Number.isFinite(metaCountryId ?? NaN) ? metaCountryId : null),
    planId: profile?.plan_id ?? null,
    locale: normalizeLocale(profile?.locale ?? metaLocale),
  };
}

function mapProfile(row: ProfileRow | null): Profile {
  if (!row) return null;
  return {
    username: row.username ?? null,
    birthDate: row.birth_date ?? null,
    countryId: row.country_id ?? null,
    planId: row.plan_id ?? null,
    locale: normalizeLocale(row.locale),
  };
}

function createBiometricError(result: { error?: string | null }) {
  const error = (result.error ?? '').toLowerCase();
  if (error.includes('cancel')) {
    return new Error('biometric:cancelled');
  }
  if (error.includes('lockout')) {
    return new Error('biometric:locked');
  }
  return new Error('biometric:failed');
}

function describeAsyncError(error: unknown) {
  return error instanceof Error ? { message: error.message, name: error.name } : { error };
}

async function parseDeleteAccountResponse(response: Response) {
  return withBestEffortFallback(
    async () => (await response.json()) as DeleteAccountResponsePayload,
    {
      fallback: null as DeleteAccountResponsePayload | null,
      onFailure: (error) => {
        logger.warn('auth.delete_account.response_parse_failed', describeAsyncError(error));
      },
    },
  );
}

function createCodedError(code: string, message: string): Error & { code: string } {
  return Object.assign(new Error(message), { code });
}

function validateDeleteAccountSuccess(
  payload: DeleteAccountResponsePayload | null,
  expectedUserId: string,
): DeleteAccountResult {
  if (
    !payload ||
    payload.deletedUserId !== expectedUserId ||
    typeof payload.confirmationEmailSent !== 'boolean' ||
    !(
      payload.confirmationEmailBlocked === null ||
      typeof payload.confirmationEmailBlocked === 'string'
    )
  ) {
    throw createCodedError(
      'delete_account_invalid_response',
      'Risposta di cancellazione non valida',
    );
  }

  return {
    deletedUserId: payload.deletedUserId,
    confirmationEmailSent: payload.confirmationEmailSent,
    confirmationEmailBlocked: payload.confirmationEmailBlocked,
  };
}

function withTimeout<T>(task: Promise<T>, timeoutMs: number, timeoutMessage: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  task.catch(() => undefined);

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, timeoutMs);
  });

  return Promise.race([task, timeout]).finally(() => {
    if (timer) {
      clearTimeout(timer);
    }
  });
}

function useSupabaseAuthValue(): AuthContextValue {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [authUser, setAuthUser] = useState<SupabaseUser | null>(null);
  const [profileRow, setProfileRow] = useState<ProfileRow | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricPrompted, setBiometricPrompted] = useState(false);
  const [biometricUnlocked, setBiometricUnlocked] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(true);
  const mountedRef = useRef(true);
  const activeProfileUserIdRef = useRef<string | null>(null);
  const profileRequestIdRef = useRef(0);
  const authSessionRevisionRef = useRef(0);
  const currentSessionRef = useRef<Session | null>(null);
  const biometricSessionEpochRef = useRef(0);

  useEffect(() => {
    let active = true;
    setBiometricLoading(true);
    const userId = session?.user?.id ?? null;

    void (async () => {
      try {
        const [available, rawPrefs] = await Promise.all([
          isBiometricAvailable(),
          getBiometricPreferences(userId),
        ]);
        let prefs = rawPrefs;
        if (userId && prefs.source === 'legacy') {
          await migrateLegacyBiometricPreferences(userId, prefs);
          prefs = await getBiometricPreferences(userId);
        }
        if (!active) return;
        setBiometricAvailable(available);
        setBiometricEnabled(prefs.enabled);
        setBiometricPrompted(prefs.prompted);
        setBiometricUnlocked(!prefs.enabled);
      } catch (error) {
        logger.warn('auth.biometric.preferences_failed', describeAsyncError(error));
        if (!active) return;
        setBiometricAvailable(false);
        setBiometricEnabled(false);
        setBiometricPrompted(false);
        setBiometricUnlocked(true);
      } finally {
        if (active) {
          setBiometricLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [session?.user?.id]);

  const fetchProfile = useCallback(
    async (userId: string | null, options: { surfaceErrors?: boolean } = {}) => {
      const requestId = ++profileRequestIdRef.current;
      const isCurrentRequest = () =>
        mountedRef.current &&
        requestId === profileRequestIdRef.current &&
        activeProfileUserIdRef.current === userId;

      if (!supabase || !userId) {
        if (isCurrentRequest()) {
          setProfileRow(null);
          setProfileLoading(false);
          setLocale(DEFAULT_LOCALE);
        }
        return null;
      }
      if (isCurrentRequest()) {
        setProfileLoading(true);
      }
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('username,birth_date,country_id,plan_id,locale')
          .eq('id', userId)
          .maybeSingle();
        if (error) throw error;
        if (!isCurrentRequest()) return null;

        const nextProfile = (data ?? null) as ProfileRow | null;
        setProfileRow(nextProfile);
        setLocale(normalizeLocale(nextProfile?.locale) ?? DEFAULT_LOCALE);
        return nextProfile;
      } catch (error) {
        logger.warn('auth.profile.fetch_failed', describeAsyncError(error));
        if (isCurrentRequest()) {
          setProfileRow(null);
          setLocale(DEFAULT_LOCALE);
        }
        if (options.surfaceErrors) throw error;
        return null;
      } finally {
        if (isCurrentRequest()) {
          setProfileLoading(PROFILE_LOADING_IDLE);
        }
      }
    },
    [supabase],
  );

  const refreshAuthUser = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error) {
        logger.warn('auth.user.refresh_failed', { message: error.message, code: error.code });
        return;
      }
      if (mountedRef.current) {
        setAuthUser(data.user ?? null);
      }
    } catch (err) {
      logger.warn('auth.user.refresh_failed', { err });
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    await fetchProfile(authUser?.id ?? null, { surfaceErrors: true });
  }, [authUser?.id, fetchProfile]);

  const ensureSessionForSensitiveUpdate = useCallback(async () => {
    if (!supabase) {
      throw new Error('Supabase non configurato');
    }

    let candidateSession = session ?? null;
    if (!candidateSession) {
      try {
        const { data } = await supabase.auth.getSession();
        candidateSession = data.session ?? null;
      } catch (error) {
        logger.warn('auth.session.restore_failed', describeAsyncError(error));
        candidateSession = null;
      }
    }

    if (!candidateSession?.access_token || !candidateSession?.refresh_token) {
      return null;
    }

    const { data, error } = await supabase.auth.setSession({
      access_token: candidateSession.access_token,
      refresh_token: candidateSession.refresh_token,
    });

    if (error) {
      logger.warn('auth.session.restore_failed', { message: error.message, code: error.code });
      return candidateSession;
    }

    const nextSession = data.session ?? candidateSession;

    if (mountedRef.current) {
      setSession(nextSession);
      setAuthUser(data.user ?? nextSession.user ?? null);
    }

    return nextSession;
  }, [session, supabase]);

  const enableBiometric = useCallback(
    async (options?: BiometricPromptOptions) => {
      if (!biometricAvailable) {
        throw new Error('biometric:not_available');
      }
      const userId = session?.user?.id;
      if (!userId || !sameSupabaseSession(session, currentSessionRef.current)) {
        throw new Error('biometric:no_session');
      }
      const sessionRevision = biometricSessionEpochRef.current;

      const result = await authenticateBiometric({
        promptMessage: options?.promptMessage ?? 'Sblocca con biometria',
        cancelLabel: options?.cancelLabel,
        fallbackLabel: options?.fallbackLabel,
      });
      if (!result.success) {
        throw createBiometricError(result);
      }
      if (!mountedRef.current || biometricSessionEpochRef.current !== sessionRevision) {
        throw new Error('biometric:no_session');
      }

      await persistBiometricEnabled(userId, true);
      await persistBiometricPrompted(userId, true);
      if (!mountedRef.current || biometricSessionEpochRef.current !== sessionRevision) {
        throw new Error('biometric:no_session');
      }
      if (mountedRef.current) {
        setBiometricEnabled(true);
        setBiometricPrompted(true);
        setBiometricUnlocked(true);
      }
    },
    [biometricAvailable, session],
  );

  const disableBiometric = useCallback(async () => {
    const userId = session?.user?.id;
    if (!userId || !sameSupabaseSession(session, currentSessionRef.current)) {
      throw new Error('biometric:no_session');
    }
    const sessionRevision = biometricSessionEpochRef.current;
    await persistBiometricEnabled(userId, false);
    await persistBiometricPrompted(userId, true);
    if (!mountedRef.current || biometricSessionEpochRef.current !== sessionRevision) {
      throw new Error('biometric:no_session');
    }
    if (mountedRef.current) {
      setBiometricEnabled(false);
      setBiometricPrompted(true);
      setBiometricUnlocked(true);
    }
  }, [session]);

  const markBiometricPrompted = useCallback(async () => {
    const userId = session?.user?.id;
    if (!userId) return;
    await persistBiometricPrompted(userId, true);
    if (mountedRef.current) {
      setBiometricPrompted(true);
    }
  }, [session?.user?.id]);

  const clearAuthState = useCallback(() => {
    if (!mountedRef.current) {
      return;
    }
    activeProfileUserIdRef.current = null;
    profileRequestIdRef.current += 1;
    authSessionRevisionRef.current += 1;
    biometricSessionEpochRef.current += 1;
    currentSessionRef.current = null;
    setSession(null);
    setAuthUser(null);
    setProfileRow(null);
    setProfileLoading(false);
    setBiometricUnlocked(false);
    setLocale(DEFAULT_LOCALE);
  }, []);

  const unlockWithBiometrics = useCallback(
    async (options: BiometricPromptOptions) => {
      if (!biometricEnabled) {
        throw new Error('biometric:not_enabled');
      }
      if (!biometricAvailable) {
        throw new Error('biometric:not_available');
      }
      if (!sameSupabaseSession(session, currentSessionRef.current)) {
        throw new Error('biometric:no_session');
      }
      const sessionRevision = biometricSessionEpochRef.current;
      const result = await authenticateBiometric(options);
      if (!result.success) {
        const error = (result.error ?? '').toLowerCase();
        if (error.includes('cancel')) {
          throw new Error('biometric:cancelled');
        }
        if (error.includes('lockout')) {
          throw new Error('biometric:locked');
        }
        throw new Error('biometric:failed');
      }
      if (!mountedRef.current || biometricSessionEpochRef.current !== sessionRevision) {
        throw new Error('biometric:no_session');
      }
      if (mountedRef.current) {
        setBiometricUnlocked(true);
      }
    },
    [biometricAvailable, biometricEnabled, session],
  );

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    mountedRef.current = true;
    const bootstrapRevision = authSessionRevisionRef.current;

    void (async () => {
      try {
        const { data, error } = await withTimeout(
          supabase.auth.getSession(),
          AUTH_BOOTSTRAP_TIMEOUT_MS,
          AUTH_BOOTSTRAP_TIMEOUT_MESSAGE,
        );
        if (!mountedRef.current || authSessionRevisionRef.current !== bootstrapRevision) {
          return;
        }
        if (error) {
          logger.warn('auth.session.bootstrap_failed', {
            code: error.code,
            message: error.message,
          });
          activeProfileUserIdRef.current = null;
          profileRequestIdRef.current += 1;
          setSession(null);
          setAuthUser(null);
          setProfileRow(null);
          setProfileLoading(false);
          setLocale(DEFAULT_LOCALE);
          return;
        }
        const nextSession = data.session ?? null;
        currentSessionRef.current = nextSession;
        activeProfileUserIdRef.current = nextSession?.user?.id ?? null;
        profileRequestIdRef.current += 1;
        setSession(nextSession);
        setAuthUser(nextSession?.user ?? null);
        setProfileRow(null);
        setLocale(DEFAULT_LOCALE);
        if (nextSession?.user?.id) {
          await fetchProfile(nextSession.user.id);
        } else {
          setProfileLoading(false);
        }
      } catch (error) {
        const event =
          error instanceof Error && error.message === AUTH_BOOTSTRAP_TIMEOUT_MESSAGE
            ? 'auth.session.bootstrap_timeout'
            : 'auth.session.bootstrap_failed';
        logger.warn(event, describeAsyncError(error));
        if (!mountedRef.current || authSessionRevisionRef.current !== bootstrapRevision) {
          return;
        }
        activeProfileUserIdRef.current = null;
        profileRequestIdRef.current += 1;
        setSession(null);
        setAuthUser(null);
        setProfileRow(null);
        setProfileLoading(false);
        setLocale(DEFAULT_LOCALE);
      } finally {
        if (mountedRef.current) {
          setAuthLoading(false);
        }
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      authSessionRevisionRef.current += 1;
      if (!sameSupabaseSession(currentSessionRef.current, session)) {
        biometricSessionEpochRef.current += 1;
      }
      currentSessionRef.current = session ?? null;
      const nextUserId = session?.user?.id ?? null;
      activeProfileUserIdRef.current = nextUserId;
      profileRequestIdRef.current += 1;
      setSession(session ?? null);
      setAuthUser(session?.user ?? null);
      setProfileRow(null);
      setLocale(DEFAULT_LOCALE);
      if (nextUserId) {
        void fetchProfile(nextUserId);
      } else {
        setProfileLoading(false);
      }
    });

    return () => {
      mountedRef.current = false;
      authSessionRevisionRef.current += 1;
      profileRequestIdRef.current += 1;
      sub.subscription.unsubscribe();
    };
  }, [fetchProfile]);

  useEffect(() => {
    setAnalyticsSession(session);
  }, [session]);

  useEffect(() => {
    if (!session?.user && biometricEnabled) {
      setBiometricUnlocked(false);
    }
  }, [biometricEnabled, session?.user]);

  const biometricLocked =
    biometricEnabled && biometricAvailable && !!session?.user && !biometricUnlocked;

  const value = useMemo<AuthContextValue>(
    () => ({
      user: mapUser(authUser, profileRow),
      profile: mapProfile(profileRow),
      session,
      loading: authLoading || profileLoading || biometricLoading,
      isSignedIn: !!session?.user && !biometricLocked,
      biometricAvailable,
      biometricEnabled,
      biometricPrompted,
      signIn: async (email: string, password: string) => {
        if (!supabase) {
          throw new Error('Supabase non configurato');
        }
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setBiometricUnlocked(true);
      },
      signUp: async (email: string, password: string, meta: ProfileMeta, redirectTo?: string) => {
        if (!supabase) {
          throw new Error('Supabase non configurato');
        }
        const signupMetadata = {
          username: meta.username,
          name: meta.username,
          birth_date: meta.birth_date,
          country_id: meta.country_id,
          ...(meta.locale === undefined ? {} : { locale: meta.locale }),
          ...(meta.legal_consent === undefined ? {} : { legal_consent: meta.legal_consent }),
        };
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: signupMetadata,
            emailRedirectTo: redirectTo,
          },
        });
        if (error) throw error;
        setBiometricUnlocked(true);
        return { session: !!data.session };
      },
      resendSignupConfirmation: async (email: string, redirectTo?: string) => {
        if (!supabase) {
          throw new Error('Supabase non configurato');
        }
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email: email.trim().toLowerCase(),
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
      },
      resetPassword: async (email: string, redirectTo?: string) => {
        if (!supabase) {
          throw new Error('Supabase non configurato');
        }
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo,
        });
        if (error) throw error;
      },
      signOut: async () => {
        if (!supabase) return;
        let signOutError: unknown = null;
        let purgeError: unknown = null;

        try {
          const { error } = await supabase.auth.signOut();
          signOutError = error;
        } catch (error) {
          signOutError = error;
        }

        try {
          await purgeAuthStorageKeys(getSupabaseAuthStorageKeys());
        } catch (error) {
          purgeError = error;
        }

        clearAuthState();

        if (purgeError) {
          logger.error('auth.sign_out.local_purge_failed', { error: purgeError });
          throw purgeError;
        }
        if (signOutError) {
          logger.warn('auth.sign_out.remote_failed', { error: signOutError });
          throw signOutError;
        }
      },
      enableBiometric,
      disableBiometric,
      unlockWithBiometrics,
      markBiometricPrompted,
      updateEmail: async (email: string) => {
        if (!supabase) throw new Error('Supabase non configurato');
        const activeSession = await ensureSessionForSensitiveUpdate();
        if (!activeSession) throw new Error('Sessione non valida');
        const redirectTo = getAuthRedirectUrl('auth/confirm');
        const normalizedEmail = email.trim().toLowerCase();
        const { data, error } = await supabase.auth.updateUser(
          { email: normalizedEmail },
          { emailRedirectTo: redirectTo },
        );
        if (error) throw error;

        const pendingEmail = data.user?.new_email?.trim().toLowerCase() ?? null;
        if (pendingEmail !== normalizedEmail) {
          throw new Error('confirmation email not pending');
        }

        const { error: resendError } = await supabase.auth.resend({
          type: 'email_change',
          email: normalizedEmail,
          options: { emailRedirectTo: redirectTo },
        });

        if (resendError) {
          const resendMessage = resendError.message.toLowerCase();
          const isRateLimited =
            resendMessage.includes('rate') ||
            resendMessage.includes('too many') ||
            resendMessage.includes('limit');

          if (!isRateLimited) {
            throw resendError;
          }

          logger.warn('auth.email_change.resend_rate_limited', {
            message: resendError.message,
            code: resendError.code,
          });
        }

        await refreshAuthUser();
      },
      updatePassword: async (password: string) => {
        if (!supabase) throw new Error('Supabase non configurato');
        const activeSession = await ensureSessionForSensitiveUpdate();
        if (!activeSession) throw new Error('Sessione non valida');
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
      },
      deleteAccount: async (confirmation: string) => {
        if (!supabase) {
          throw new Error('Supabase non configurato');
        }
        if (!session?.access_token || !authUser?.id) {
          throw new Error('Sessione non valida');
        }

        const env = bootstrapEnv();
        const headers: Record<string, string> = {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        };
        if (env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
          headers.apikey = env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
        }
        const response = await fetch(
          `${env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/delete-account`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({ confirmation }),
          },
        );

        if (!response.ok) {
          const errorPayload = await parseDeleteAccountResponse(response);
          throw new Error(errorPayload?.error ?? 'Impossibile eliminare l’account');
        }

        const result = validateDeleteAccountSuccess(
          await parseDeleteAccountResponse(response),
          authUser.id,
        );
        const cleanupErrors: unknown[] = [];

        try {
          const { error } = await supabase.auth.signOut({ scope: 'local' });
          if (error) {
            cleanupErrors.push(error);
            logger.warn('auth.delete_account.local_sign_out_failed', {
              message: error.message,
              code: error.code,
            });
          }
        } catch (err) {
          cleanupErrors.push(err);
          logger.warn('auth.delete_account.local_sign_out_failed', { err });
        }

        try {
          await purgeAuthStorageKeys(getSupabaseAuthStorageKeys());
        } catch (err) {
          cleanupErrors.push(err);
          logger.warn('auth.delete_account.local_purge_failed', { err });
        }

        clearAuthState();
        if (cleanupErrors.length > 0) {
          throw Object.assign(
            createCodedError(
              'delete_account_local_cleanup_failed',
              'Account eliminato, ma la pulizia locale non è stata completata',
            ),
            { serverDeletionSucceeded: true },
          );
        }

        return result;
      },
      updateProfile: async (meta: ProfileUpdate) => {
        if (!supabase) throw new Error('Supabase non configurato');
        const userId = authUser?.id;
        if (!userId) {
          throw new Error('Sessione non valida');
        }
        const profileUpdate: ProfileUpdate = {
          ...(meta.username === undefined ? {} : { username: meta.username }),
          ...(meta.birth_date === undefined ? {} : { birth_date: meta.birth_date }),
          ...(meta.country_id === undefined ? {} : { country_id: meta.country_id }),
          ...(meta.locale === undefined ? {} : { locale: meta.locale }),
        };
        if (Object.keys(profileUpdate).length === 0) return mapProfile(profileRow);
        const { data, error } = await supabase
          .from('profiles')
          .update(profileUpdate)
          .eq('id', userId)
          .select('id,username,birth_date,country_id,plan_id,locale')
          .maybeSingle();
        if (error) throw error;
        const confirmed = data as ConfirmedProfileRow | null;
        if (!confirmed || confirmed.id !== userId) {
          throw createCodedError('profile_update_zero_rows', 'Profilo non aggiornato');
        }
        if (activeProfileUserIdRef.current !== userId) {
          throw createCodedError(
            'auth_session_changed',
            'Sessione cambiata durante il salvataggio',
          );
        }
        const nextProfile: ProfileRow = {
          username: confirmed.username,
          birth_date: confirmed.birth_date,
          country_id: confirmed.country_id,
          plan_id: confirmed.plan_id,
          locale: confirmed.locale,
        };
        if (mountedRef.current) {
          setProfileRow(nextProfile);
          setLocale(normalizeLocale(nextProfile.locale) ?? DEFAULT_LOCALE);
        }
        return mapProfile(nextProfile);
      },
      refreshProfile,
    }),
    [
      authUser,
      profileRow,
      session,
      authLoading,
      profileLoading,
      biometricAvailable,
      biometricEnabled,
      biometricPrompted,
      biometricLoading,
      biometricLocked,
      enableBiometric,
      disableBiometric,
      unlockWithBiometrics,
      markBiometricPrompted,
      clearAuthState,
      ensureSessionForSensitiveUpdate,
      fetchProfile,
      refreshProfile,
      refreshAuthUser,
    ],
  );

  return value;
}

export function SupabaseAuthProvider({ children }: { children: React.ReactNode }) {
  const value = useSupabaseAuthValue();
  return <SupabaseAuthContext.Provider value={value}>{children}</SupabaseAuthContext.Provider>;
}

export function useSupabaseAuth() {
  return useContext(SupabaseAuthContext) ?? defaultValue;
}
