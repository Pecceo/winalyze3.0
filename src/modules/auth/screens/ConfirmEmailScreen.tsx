// File: src/modules/auth/screens/ConfirmEmailScreen.tsx
// Descrizione: Screen conferma email con deep link.

import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { AuthCard } from '../components/AuthCard';
import { AuthPrimaryButton } from '../components/AuthPrimaryButton';
import { AuthShell } from '../components/AuthShell';
import { COPY } from '../constants/copy';
import { registerAuthI18n } from '../i18n/register';
import { setRecoverySession } from '../services/recovery';
import { parseAuthTokens } from '../utils/parseAuthTokens';

export function ConfirmEmailScreen(): React.JSX.Element {
  registerAuthI18n();
  const router = useRouter();
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const params = useLocalSearchParams();

  const [url, setUrl] = useState<string | null>(null);
  const [urlResolved, setUrlResolved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const handledRef = useRef(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const initial = await Linking.getInitialURL();
        if (active) {
          setUrl(initial);
          setUrlResolved(true);
        }
      } catch {
        if (active) {
          setUrl(null);
          setUrlResolved(true);
        }
      }
    })();
    const sub = Linking.addEventListener('url', (event) => {
      setUrl(event.url);
      setUrlResolved(true);
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (handledRef.current || !urlResolved) return;
    const tokens = parseAuthTokens(params as Record<string, string | string[] | undefined>, url, {
      expectedPath: 'auth/confirm',
    });
    if (!tokens.accessToken || !tokens.refreshToken) {
      setLoading(false);
      setError(COPY.confirmInvalidLink);
      return;
    }
    handledRef.current = true;
    setLoading(true);
    void (async () => {
      try {
        await setRecoverySession({
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        });
        setSuccess(true);
      } catch {
        setError(COPY.confirmInvalidLink);
      } finally {
        setLoading(false);
      }
    })();
  }, [params, url, urlResolved]);

  if (loading) {
    return (
      <AuthShell testID="screen.auth.confirm.loading">
        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <AuthCard title={COPY.confirmTitle} subtitle={COPY.confirmSubtitle}>
              <Text variant="bodyMuted" style={styles.loadingText}>
                {COPY.confirmSubtitle}
              </Text>
            </AuthCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </AuthShell>
    );
  }

  if (error) {
    return (
      <AuthShell testID="screen.auth.confirm.error">
        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <AuthCard title={COPY.confirmTitle} subtitle={error}>
              <AuthPrimaryButton
                label={COPY.checkEmailCta}
                onPress={() => router.replace('/auth/login')}
              />
            </AuthCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </AuthShell>
    );
  }

  if (success) {
    return (
      <AuthShell testID="screen.auth.confirm.success">
        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <AuthCard title={COPY.confirmSuccessTitle} subtitle={COPY.confirmSuccessSubtitle}>
              <AuthPrimaryButton
                label={COPY.confirmCta}
                onPress={() => router.replace('/homepage/')}
              />
            </AuthCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </AuthShell>
    );
  }

  return (
    <AuthShell testID="screen.auth.confirm">
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <AuthCard title={COPY.confirmTitle} subtitle={COPY.confirmSubtitle}>
            <Text variant="bodyMuted" style={styles.loadingText}>
              {COPY.confirmSubtitle}
            </Text>
          </AuthCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    keyboard: {
      flex: 1,
      justifyContent: 'center',
    },
    loadingText: {
      color: theme.colors.textMuted,
    },
    scroll: {
      flexGrow: 1,
      justifyContent: 'center',
    },
  }) as const;
