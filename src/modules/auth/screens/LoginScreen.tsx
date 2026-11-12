// File: src/modules/auth/screens/LoginScreen.tsx
// Descrizione: Screen login con Supabase Auth.

import { useRouter } from 'expo-router';
import { Eye, EyeOff, Fingerprint, Lock, Mail } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';

import { useForm } from '@/app-lib/hooks/useForm';
import { useToggle } from '@/app-lib/hooks/useToggle';
import { useAuth } from '@/core/auth/useAuth';
import { Text, useAppTheme } from '@/core/theme';

import { AuthCard } from '../components/AuthCard';
import { AuthPrimaryButton } from '../components/AuthPrimaryButton';
import { AuthShell } from '../components/AuthShell';
import { AuthTextField } from '../components/AuthTextField';
import { COPY } from '../constants/copy';
import { AUTH_COLORS } from '../constants/visual';
import { registerAuthI18n } from '../i18n/register';
import { mapAuthErrorMessage } from '../utils/mapAuthErrorMessage';

export function LoginScreen(): React.JSX.Element {
  registerAuthI18n();
  const router = useRouter();
  const auth = useAuth();
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const showPassword = useToggle(false);
  const [biometricError, setBiometricError] = useState<string | null>(null);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const pendingLoginRef = useRef<Promise<void> | null>(null);
  const canUseBiometric =
    auth.biometricEnabled && auth.biometricAvailable && Boolean(auth.session?.user);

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
      password: {
        initialValue: '',
        validation: {
          required: true,
        },
      },
    },
    {
      onSubmit: handleLogin,
      validateOnBlur: true,
      validateOnChange: false,
    },
  );

  function handleLogin(values: Record<string, string>): Promise<void> {
    if (pendingLoginRef.current) return pendingLoginRef.current;
    const email = (values.email ?? '').trim().toLowerCase();
    const password = values.password ?? '';

    const pending = (async () => {
      try {
        setBiometricError(null);
        await auth.signIn(email, password);
      } catch (err) {
        throw new Error(mapAuthErrorMessage(err));
      }
    })();
    pendingLoginRef.current = pending;
    const released = () => {
      if (pendingLoginRef.current === pending) pendingLoginRef.current = null;
    };
    void pending.then(released, released);
    return pending;
  }

  const handleBiometricLogin = async () => {
    if (!canUseBiometric) return;
    setBiometricError(null);
    setBiometricLoading(true);
    try {
      await auth.unlockWithBiometrics({
        promptMessage: COPY.biometricAuthPrompt,
        cancelLabel: COPY.biometricAuthCancel,
        fallbackLabel: COPY.biometricAuthFallback,
      });
    } catch (err) {
      const message = mapBiometricError(err);
      if (message) {
        setBiometricError(message);
      }
    } finally {
      setBiometricLoading(false);
    }
  };

  const mapBiometricError = (err: unknown): string | null => {
    const message = err instanceof Error ? err.message : '';
    switch (message) {
      case 'biometric:cancelled':
        return null;
      case 'biometric:not_available':
        return COPY.biometricErrorUnavailable;
      case 'biometric:not_enabled':
        return COPY.biometricErrorUnavailable;
      case 'biometric:no_session':
        return COPY.biometricErrorNoSession;
      case 'biometric:locked':
        return COPY.biometricErrorLocked;
      case 'biometric:failed':
        return COPY.biometricErrorFailed;
      default:
        return COPY.biometricErrorUnknown;
    }
  };

  const errorMessage = biometricError ?? form.submitError;

  return (
    <AuthShell
      testID="screen.auth.login"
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
          <AuthCard title={COPY.loginTitle} subtitle={COPY.loginSubtitle}>
            {errorMessage ? (
              <Text variant="bodyMuted" style={styles.error}>
                {errorMessage}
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
              testID="auth.login.emailInput"
              leftAccessory={<Mail size={18} color={theme.colors.textMuted} />}
            />
            <AuthTextField
              label={COPY.fieldPassword}
              placeholder={COPY.placeholderPassword}
              value={form.values.password}
              onChangeText={(value) => form.setFieldValue('password', value)}
              onBlur={() => form.setFieldTouched('password')}
              error={form.errors.password}
              secureTextEntry={!showPassword.value}
              textContentType="password"
              autoComplete="password"
              testID="auth.login.passwordInput"
              leftAccessory={<Lock size={18} color={theme.colors.textMuted} />}
              rightAccessory={
                <Pressable
                  onPress={showPassword.toggle}
                  accessibilityRole="button"
                  testID="auth.login.passwordVisibility"
                >
                  {showPassword.value ? (
                    <EyeOff size={18} color={theme.colors.textMuted} />
                  ) : (
                    <Eye size={18} color={theme.colors.textMuted} />
                  )}
                </Pressable>
              }
            />
            <Pressable
              onPress={() => router.push('/auth/forgot-password')}
              style={styles.linkRow}
              testID="auth.login.forgotPasswordLink"
            >
              <Text variant="caption" style={styles.link}>
                {COPY.loginForgot}
              </Text>
            </Pressable>
            <AuthPrimaryButton
              label={COPY.loginCta}
              onPress={form.handleSubmit}
              loading={form.isSubmitting}
              disabled={!form.isTouched}
              testID="auth.login.submit"
            />
            {canUseBiometric ? (
              <>
                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text variant="caption" style={styles.dividerText}>
                    oppure
                  </Text>
                  <View style={styles.dividerLine} />
                </View>
                <Pressable
                  onPress={handleBiometricLogin}
                  disabled={biometricLoading}
                  accessibilityRole="button"
                  accessibilityLabel={COPY.biometricCta}
                  testID="auth.login.biometric"
                  style={({ pressed }) => [
                    styles.biometricButton,
                    pressed && !biometricLoading && styles.biometricPressed,
                  ]}
                >
                  {biometricLoading ? (
                    <ActivityIndicator color={AUTH_COLORS.accentBright} />
                  ) : (
                    <Fingerprint size={24} color={AUTH_COLORS.accentBright} />
                  )}
                  <Text variant="body" style={styles.biometricLabel}>
                    {COPY.biometricCta}
                  </Text>
                </Pressable>
              </>
            ) : null}
            <View style={styles.footerRow}>
              <Text variant="caption" style={styles.footerHint}>
                {COPY.loginNoAccount}
              </Text>
              <Pressable
                onPress={() => router.push('/auth/register')}
                testID="auth.login.registerLink"
              >
                <Text variant="caption" style={styles.linkStrong}>
                  {COPY.loginCreateAccount}
                </Text>
              </Pressable>
            </View>
          </AuthCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    biometricButton: {
      alignItems: 'center',
      backgroundColor: 'rgba(8, 33, 29, 0.62)',
      borderColor: AUTH_COLORS.accent,
      borderRadius: 13,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.md,
      justifyContent: 'center',
      minHeight: 52,
    },
    biometricLabel: { color: AUTH_COLORS.text },
    biometricPressed: {
      opacity: 0.9,
      transform: [{ scale: 0.98 }],
    },
    dividerLine: { backgroundColor: AUTH_COLORS.border, flex: 1, height: 1 },
    dividerRow: { alignItems: 'center', flexDirection: 'row', gap: 12, marginVertical: 4 },
    dividerText: { color: AUTH_COLORS.textMuted },
    error: {
      color: AUTH_COLORS.error,
    },
    footerHint: {
      color: AUTH_COLORS.textSecondary,
    },
    footerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'center',
      marginTop: theme.spacing.sm,
    },
    footerText: {
      color: AUTH_COLORS.textMuted,
      textAlign: 'center',
    },
    keyboard: {
      flex: 1,
      justifyContent: 'center',
    },
    link: {
      color: AUTH_COLORS.accentBright,
    },
    linkRow: {
      alignItems: 'flex-end',
      marginTop: theme.spacing.xs,
    },
    linkStrong: {
      color: AUTH_COLORS.accentBright,
    },
    scroll: {
      flexGrow: 1,
      justifyContent: 'center',
    },
  }) as const;
