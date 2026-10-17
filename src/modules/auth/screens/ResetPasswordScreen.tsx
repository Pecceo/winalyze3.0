// File: src/modules/auth/screens/ResetPasswordScreen.tsx
// Descrizione: Screen per impostare una nuova password dopo deep link.

import { useLinkingURL } from 'expo-linking';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Lock } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView } from 'react-native';

import { useForm } from '@/app-lib/hooks/useForm';
import { useToggle } from '@/app-lib/hooks/useToggle';
import { isValidNewPassword } from '@/core/auth/passwordPolicy';
import { useAuth } from '@/core/auth/useAuth';
import { Text, useAppTheme } from '@/core/theme';

import { AuthCard } from '../components/AuthCard';
import { AuthPrimaryButton } from '../components/AuthPrimaryButton';
import { AuthShell } from '../components/AuthShell';
import { AuthTextField } from '../components/AuthTextField';
import { PasswordRequirements } from '../components/PasswordRequirements';
import { COPY } from '../constants/copy';
import { AUTH_COLORS } from '../constants/visual';
import { registerAuthI18n } from '../i18n/register';
import { exchangeAuthCallbackCode } from '../services/authCallback';
import { mapAuthErrorMessage } from '../utils/mapAuthErrorMessage';
import { parseAuthCallbackCode } from '../utils/parseAuthCallbackCode';

export function ResetPasswordScreen(): React.JSX.Element {
  registerAuthI18n();
  const router = useRouter();
  const url = useLinkingURL();
  const auth = useAuth();
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const showPassword = useToggle(false);
  const showConfirmPassword = useToggle(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const exchangeRef = useRef<{ code: string; promise: Promise<void> } | null>(null);

  const form = useForm(
    {
      password: {
        initialValue: '',
        validation: {
          required: true,
          custom: (value) => (isValidNewPassword(value) ? null : COPY.errorInvalidPassword),
        },
      },
      confirmPassword: {
        initialValue: '',
        validation: {
          required: true,
          custom: (value) => (value === form.values.password ? null : COPY.errorPasswordMismatch),
        },
      },
    },
    {
      onSubmit: handleReset,
      validateOnBlur: true,
      validateOnChange: false,
    },
  );

  useEffect(() => {
    const code = parseAuthCallbackCode(url, 'auth/reset-password');
    if (!code) {
      setSessionError(COPY.resetInvalidLink);
      setSessionLoading(false);
      return;
    }

    let ignore = false;
    const exchange =
      exchangeRef.current?.code === code
        ? exchangeRef.current
        : { code, promise: exchangeAuthCallbackCode(code, 'recovery') };
    exchangeRef.current = exchange;
    setSessionLoading(true);
    setSessionError(null);
    void exchange.promise.then(
      () => {
        if (ignore) return;
        setSessionReady(true);
        setSessionLoading(false);
      },
      () => {
        if (ignore) return;
        setSessionError(COPY.resetInvalidLink);
        setSessionLoading(false);
      },
    );

    return () => {
      ignore = true;
    };
  }, [url]);

  async function handleReset(values: Record<string, string>) {
    try {
      await auth.updatePassword(values.password ?? '');
      setSuccess(true);
    } catch (err) {
      throw new Error(mapAuthErrorMessage(err));
    }
  }

  if (sessionLoading) {
    return (
      <AuthShell testID="screen.auth.resetPassword.loading">
        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <AuthCard title={COPY.resetTitle} subtitle={COPY.resetSubtitle}>
              <Text variant="bodyMuted" style={styles.loadingText}>
                {COPY.resetSubtitle}
              </Text>
            </AuthCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </AuthShell>
    );
  }

  if (sessionError) {
    return (
      <AuthShell testID="screen.auth.resetPassword.error">
        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <AuthCard title={COPY.resetTitle} subtitle={sessionError}>
              <AuthPrimaryButton
                label={COPY.checkEmailCta}
                onPress={() => router.replace('/auth/login')}
                testID="auth.resetPassword.backToLogin"
              />
            </AuthCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </AuthShell>
    );
  }

  if (success) {
    return (
      <AuthShell testID="screen.auth.resetPassword.success">
        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <AuthCard title={COPY.resetSuccessTitle} subtitle={COPY.resetSuccessSubtitle}>
              <AuthPrimaryButton
                label={COPY.checkEmailCta}
                onPress={() => router.replace('/auth/login')}
                testID="auth.resetPassword.backToLogin"
              />
            </AuthCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </AuthShell>
    );
  }

  return (
    <AuthShell testID="screen.auth.resetPassword">
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <AuthCard title={COPY.resetTitle} subtitle={COPY.resetSubtitle}>
            {form.submitError ? (
              <Text variant="bodyMuted" style={styles.error}>
                {form.submitError}
              </Text>
            ) : null}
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
              testID="auth.resetPassword.passwordInput"
              leftAccessory={<Lock size={18} color={theme.colors.textMuted} />}
              rightAccessory={
                <Pressable
                  onPress={showPassword.toggle}
                  accessibilityRole="button"
                  testID="auth.resetPassword.passwordVisibility"
                >
                  {showPassword.value ? (
                    <EyeOff size={18} color={theme.colors.textMuted} />
                  ) : (
                    <Eye size={18} color={theme.colors.textMuted} />
                  )}
                </Pressable>
              }
            />
            <PasswordRequirements password={form.values.password} />
            <AuthTextField
              label={COPY.fieldConfirmPassword}
              placeholder={COPY.placeholderConfirmPassword}
              value={form.values.confirmPassword}
              onChangeText={(value) => form.setFieldValue('confirmPassword', value)}
              onBlur={() => form.setFieldTouched('confirmPassword')}
              error={form.errors.confirmPassword}
              secureTextEntry={!showConfirmPassword.value}
              textContentType="password"
              autoComplete="password"
              testID="auth.resetPassword.confirmPasswordInput"
              leftAccessory={<Lock size={18} color={theme.colors.textMuted} />}
              rightAccessory={
                <Pressable
                  onPress={showConfirmPassword.toggle}
                  accessibilityRole="button"
                  testID="auth.resetPassword.confirmPasswordVisibility"
                >
                  {showConfirmPassword.value ? (
                    <EyeOff size={18} color={theme.colors.textMuted} />
                  ) : (
                    <Eye size={18} color={theme.colors.textMuted} />
                  )}
                </Pressable>
              }
            />
            <AuthPrimaryButton
              label={COPY.resetCta}
              onPress={form.handleSubmit}
              loading={form.isSubmitting || !sessionReady}
              disabled={!sessionReady || !form.isTouched}
              testID="auth.resetPassword.submit"
            />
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
