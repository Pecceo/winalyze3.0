// File: src/modules/auth/screens/CheckEmailScreen.tsx
// Descrizione: Conferma invio email e reinvio reale con cooldown locale.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useAuth } from '@/core/auth/useAuth';
import { Text } from '@/core/theme';

import { AuthInfoCard } from '../components/AuthInfoCard';
import { AuthPrimaryButton } from '../components/AuthPrimaryButton';
import { AuthShell } from '../components/AuthShell';
import { COPY } from '../constants/copy';
import { AUTH_COLORS } from '../constants/visual';
import { registerAuthI18n, ta } from '../i18n/register';
import { getAuthRedirectUrl } from '../services/redirects';
import { emailSchema } from '../services/schemas';
import { mapAuthErrorMessage } from '../utils/mapAuthErrorMessage';

const RESEND_COOLDOWN_SECONDS = 60;

export function CheckEmailScreen(): React.JSX.Element {
  registerAuthI18n();
  const router = useRouter();
  const auth = useAuth();
  const params = useLocalSearchParams<{ email?: string; mode?: string }>();
  const [cooldown, setCooldown] = useState(0);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const sendingRef = useRef(false);

  const rawEmail = typeof params.email === 'string' ? params.email : '';
  const normalizedEmail = rawEmail.trim().toLowerCase();
  const mode = params.mode === 'reset' || params.mode === 'signup' ? params.mode : null;
  const validRequest = Boolean(mode && emailSchema.safeParse(normalizedEmail).success);

  useEffect(() => {
    const timer = setInterval(() => {
      setCooldown((current) => Math.max(0, current - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleResend = async () => {
    if (!validRequest || !mode || cooldown > 0 || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setStatus(null);
    try {
      if (mode === 'signup') {
        await auth.resendSignupConfirmation(
          normalizedEmail,
          getAuthRedirectUrl('auth/confirm'),
        );
      } else {
        await auth.resetPassword(
          normalizedEmail,
          getAuthRedirectUrl('auth/reset-password'),
        );
      }
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setStatus(COPY.checkEmailResent);
    } catch (error) {
      setStatus(mapAuthErrorMessage(error));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const subtitle = validRequest
    ? mode === 'reset'
      ? ta('checkEmail.resetSubtitle', COPY.checkEmailResetSubtitle, { email: normalizedEmail })
      : ta('checkEmail.signupSubtitle', COPY.checkEmailSignupSubtitle, { email: normalizedEmail })
    : COPY.checkEmailInvalidRequest;

  const resendLabel =
    cooldown > 0
      ? ta('checkEmail.cooldown', COPY.checkEmailCooldown, { seconds: cooldown })
      : sending
        ? COPY.checkEmailResending
        : COPY.checkEmailResend;

  return (
    <AuthShell testID="screen.auth.checkEmail">
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <View style={styles.successCircle}>
            <Check color={AUTH_COLORS.text} size={48} strokeWidth={1.8} />
          </View>
          <Text variant="header" style={styles.title}>
            {COPY.checkEmailTitle}
          </Text>
          <Text variant="bodyMuted" style={styles.subtitle}>
            {subtitle}
          </Text>
          <AuthInfoCard
            icon="mail"
            title={COPY.checkEmailHelpTitle}
            body={COPY.checkEmailHelpBody}
          />
          {status ? (
            <Text
              accessibilityLiveRegion="polite"
              variant="caption"
              style={styles.status}
              testID="auth.checkEmail.status"
            >
              {status}
            </Text>
          ) : null}
          <AuthPrimaryButton
            label={COPY.checkEmailCta}
            onPress={() => router.replace('/auth/login')}
            showArrow={false}
            testID="auth.checkEmail.backToLogin"
          />
          {validRequest ? (
            <Pressable
              accessibilityLabel={COPY.checkEmailResend}
              accessibilityRole="button"
              accessibilityState={{ disabled: sending || cooldown > 0 }}
              disabled={sending || cooldown > 0}
              onPress={handleResend}
              style={({ pressed }) => [styles.resend, pressed && styles.resendPressed]}
              testID="auth.checkEmail.resend"
            >
              <Text variant="caption" style={styles.resendText}>
                {resendLabel}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, width: '100%' },
  resend: { alignItems: 'center', padding: 10 },
  resendPressed: { opacity: 0.7 },
  resendText: { color: AUTH_COLORS.accentBright, textAlign: 'center' },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingBottom: 18 },
  status: { color: AUTH_COLORS.textSecondary, textAlign: 'center' },
  subtitle: { color: AUTH_COLORS.textSecondary, lineHeight: 23, textAlign: 'center' },
  successCircle: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: AUTH_COLORS.successSurface,
    borderColor: AUTH_COLORS.accentBright,
    borderRadius: 46,
    borderWidth: 3,
    height: 88,
    justifyContent: 'center',
    shadowColor: AUTH_COLORS.accentBright,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    width: 88,
  },
  title: { color: AUTH_COLORS.text, fontSize: 28, textAlign: 'center' },
});
