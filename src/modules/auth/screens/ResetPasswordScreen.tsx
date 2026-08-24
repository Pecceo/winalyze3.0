// File: src/modules/auth/screens/ResetPasswordScreen.tsx
// Descrizione: Screen per impostare una nuova password dopo deep link.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { Eye, EyeOff, Lock } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView } from 'react-native';

import { useForm } from '@/app-lib/hooks/useForm';
import { useToggle } from '@/app-lib/hooks/useToggle';
import { useAuth } from '@/core/auth/useAuth';
import { Text, useAppTheme } from '@/core/theme';

import { AuthCard } from '../components/AuthCard';
import { AuthPrimaryButton } from '../components/AuthPrimaryButton';
import { AuthShell } from '../components/AuthShell';
import { AuthTextField } from '../components/AuthTextField';
import { COPY } from '../constants/copy';
import { registerAuthI18n } from '../i18n/register';
import { setRecoverySession } from '../services/recovery';
import { mapAuthErrorMessage } from '../utils/mapAuthErrorMessage';
import { parseAuthTokens } from '../utils/parseAuthTokens';

export function ResetPasswordScreen(): React.JSX.Element {
  registerAuthI18n();
  const router = useRouter();
  const auth = useAuth();
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const showPassword = useToggle(false);
  const showConfirmPassword = useToggle(false);
  const params = useLocalSearchParams();

  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [urlResolved, setUrlResolved] = useState(false);
  const handledRef = useRef(false);

  const form = useForm(
    {
      password: {
        initialValue: '',
        validation: {
          required: true,
          custom: (value) => (value.length >= 8 ? null : COPY.errorInvalidPassword),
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
      expectedPath: 'auth/reset-password',
    });
    if (!tokens.accessToken || !tokens.refreshToken) {
      setSessionError(COPY.resetInvalidLink);
      setSessionLoading(false);
      return;
    }
    handledRef.current = true;
    setSessionLoading(true);
    void (async () => {
      try {
        await setRecoverySession({
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        });
        setSessionReady(true);
      } catch {
        setSessionError(COPY.resetInvalidLink);
      } finally {
        setSessionLoading(false);
      }
    })();
  }, [params, url, urlResolved]);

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
      color: theme.colors.danger,
    },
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
