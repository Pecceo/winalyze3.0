// File: src/modules/auth/screens/CheckEmailScreen.tsx
// Descrizione: Screen di conferma invio email (signup/reset).

import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { AuthCard } from '../components/AuthCard';
import { AuthPrimaryButton } from '../components/AuthPrimaryButton';
import { AuthShell } from '../components/AuthShell';
import { COPY } from '../constants/copy';
import { registerAuthI18n, ta } from '../i18n/register';

export function CheckEmailScreen(): React.JSX.Element {
  registerAuthI18n();
  const router = useRouter();
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const params = useLocalSearchParams<{ email?: string; mode?: string }>();

  const email = typeof params.email === 'string' ? params.email : '';
  const mode = typeof params.mode === 'string' ? params.mode : 'signup';
  const subtitle =
    mode === 'reset'
      ? ta('checkEmail.resetSubtitle', COPY.checkEmailResetSubtitle, { email })
      : ta('checkEmail.signupSubtitle', COPY.checkEmailSignupSubtitle, { email });

  return (
    <AuthShell
      footer={
        <Text variant="caption" style={styles.footerText}>
          {COPY.footerTerms}
        </Text>
      }
    >
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <AuthCard title={COPY.checkEmailTitle} subtitle={subtitle}>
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

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    footerText: {
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    keyboard: {
      flex: 1,
      justifyContent: 'center',
    },
    scroll: {
      flexGrow: 1,
      justifyContent: 'center',
    },
  });
