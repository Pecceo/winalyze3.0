// File: src/modules/auth/screens/ConfirmEmailScreen.tsx
// Descrizione: Screen conferma email con deep link.

import { useLinkingURL } from 'expo-linking';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { AuthCard } from '../components/AuthCard';
import { AuthPrimaryButton } from '../components/AuthPrimaryButton';
import { AuthShell } from '../components/AuthShell';
import { COPY } from '../constants/copy';
import { AUTH_COLORS } from '../constants/visual';
import { registerAuthI18n } from '../i18n/register';
import { exchangeAuthCallbackCode } from '../services/authCallback';
import { parseAuthCallbackCode } from '../utils/parseAuthCallbackCode';

export function ConfirmEmailScreen(): React.JSX.Element {
  registerAuthI18n();
  const router = useRouter();
  const url = useLinkingURL();
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const exchangeRef = useRef<{ code: string; promise: Promise<void> } | null>(null);

  useEffect(() => {
    const code = parseAuthCallbackCode(url, 'auth/confirm');
    if (!code) {
      setLoading(false);
      setError(COPY.confirmInvalidLink);
      return;
    }

    let ignore = false;
    const exchange =
      exchangeRef.current?.code === code
        ? exchangeRef.current
        : { code, promise: exchangeAuthCallbackCode(code, 'confirmation') };
    exchangeRef.current = exchange;
    setLoading(true);
    setError(null);
    void exchange.promise.then(
      () => {
        if (ignore) return;
        setSuccess(true);
        setLoading(false);
      },
      () => {
        if (ignore) return;
        setError(COPY.confirmInvalidLink);
        setLoading(false);
      },
    );

    return () => {
      ignore = true;
    };
  }, [url]);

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
      color: AUTH_COLORS.textSecondary,
    },
    scroll: {
      flexGrow: 1,
      justifyContent: 'center',
    },
  }) as const;
