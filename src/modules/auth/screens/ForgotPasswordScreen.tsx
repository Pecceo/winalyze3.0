// File: src/modules/auth/screens/ForgotPasswordScreen.tsx
// Descrizione: Screen recupero password (email link).

import { useRouter } from 'expo-router';
import { Mail } from 'lucide-react-native';
import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

import { useForm } from '@/app-lib/hooks/useForm';
import { useAuth } from '@/core/auth/useAuth';
import { Text, useAppTheme } from '@/core/theme';

import { AuthBackButton } from '../components/AuthBackButton';
import { AuthCard } from '../components/AuthCard';
import { AuthInfoCard } from '../components/AuthInfoCard';
import { AuthPrimaryButton } from '../components/AuthPrimaryButton';
import { AuthShell } from '../components/AuthShell';
import { AuthTextField } from '../components/AuthTextField';
import { COPY } from '../constants/copy';
import { AUTH_COLORS } from '../constants/visual';
import { registerAuthI18n } from '../i18n/register';
import { getAuthRedirectUrl } from '../services/redirects';
import { mapAuthErrorMessage } from '../utils/mapAuthErrorMessage';

export function ForgotPasswordScreen(): React.JSX.Element {
  registerAuthI18n();
  const router = useRouter();
  const auth = useAuth();
  const theme = useAppTheme();
  const styles = createStyles(theme);

  const form = useForm(
    {
      email: {
        initialValue: '',
        validation: {
          required: true,
          custom: (value) =>
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? null : COPY.errorInvalidEmail,
        },
      },
    },
    {
      onSubmit: handleReset,
      validateOnBlur: true,
      validateOnChange: false,
    },
  );

  async function handleReset(values: Record<string, string>) {
    const email = (values.email ?? '').trim().toLowerCase();
    try {
      await auth.resetPassword(email, getAuthRedirectUrl('auth/reset-password'));
      router.replace({ pathname: '/auth/check-email', params: { email, mode: 'reset' } });
    } catch (err) {
      throw new Error(mapAuthErrorMessage(err));
    }
  }

  return (
    <AuthShell
      testID="screen.auth.forgotPassword"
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
          <AuthBackButton onPress={() => router.back()} testID="auth.forgotPassword.back" />
          <View style={styles.illustration} accessible={false}>
            <Mail size={62} color={AUTH_COLORS.accentBright} strokeWidth={1.35} />
          </View>
          <AuthCard title={COPY.forgotTitle} subtitle={COPY.forgotSubtitle}>
            {form.submitError ? (
              <Text variant="bodyMuted" style={styles.error}>
                {form.submitError}
              </Text>
            ) : null}
            <AuthTextField
              label={COPY.fieldEmail}
              placeholder={COPY.placeholderEmail}
              value={form.values.email}
              onChangeText={(value) => form.setFieldValue('email', value)}
              onBlur={() => form.setFieldTouched('email')}
              error={form.errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              textContentType="emailAddress"
              autoComplete="email"
              testID="auth.forgotPassword.emailInput"
              leftAccessory={<Mail size={18} color={theme.colors.textMuted} />}
            />
            <AuthPrimaryButton
              label={COPY.forgotCta}
              onPress={form.handleSubmit}
              loading={form.isSubmitting}
              disabled={!form.isTouched}
              testID="auth.forgotPassword.submit"
            />
            <AuthInfoCard title={COPY.forgotInfoTitle} body={COPY.forgotInfoBody} />
            <Pressable onPress={() => router.replace('/auth/login')} style={styles.backToLogin}>
              <Text variant="caption" style={styles.backToLoginText}>
                {COPY.backToLogin}
              </Text>
            </Pressable>
          </AuthCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    error: {
      color: AUTH_COLORS.error,
    },
    backToLogin: { alignItems: 'center', padding: theme.spacing.sm },
    backToLoginText: { color: AUTH_COLORS.accentBright },
    footerText: {
      color: AUTH_COLORS.textMuted,
      textAlign: 'center',
    },
    illustration: {
      alignItems: 'center',
      alignSelf: 'center',
      backgroundColor: AUTH_COLORS.successSurface,
      borderColor: AUTH_COLORS.accentBright,
      borderRadius: 24,
      borderWidth: 1,
      height: 104,
      justifyContent: 'center',
      marginBottom: 20,
      marginTop: 8,
      shadowColor: AUTH_COLORS.accentBright,
      shadowOpacity: 0.28,
      shadowRadius: 18,
      transform: [{ rotate: '-8deg' }],
      width: 128,
    },
    keyboard: {
      flex: 1,
      justifyContent: 'center',
    },
    scroll: {
      flexGrow: 1,
      justifyContent: 'flex-start',
    },
  }) as const;
