// File: src/modules/auth/screens/RegisterScreen.tsx
// Descrizione: Screen registrazione con profilo base (username, nascita, nazionalita).

import { useRouter } from 'expo-router';
import { Calendar, ChevronDown, Eye, EyeOff, Lock, Mail, User } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { useForm } from '@/app-lib/hooks/useForm';
import { useToggle } from '@/app-lib/hooks/useToggle';
import { isValidNewPassword } from '@/core/auth/passwordPolicy';
import { useAuth } from '@/core/auth/useAuth';
import { Text, useAppTheme } from '@/core/theme';
import { formatBirthDate, parseBirthDateInput } from '@/core/utils/birthDate';

import { AuthBackButton } from '../components/AuthBackButton';
import { AuthCard } from '../components/AuthCard';
import { AuthLegalConsentField } from '../components/AuthLegalConsentField';
import { AuthPrimaryButton } from '../components/AuthPrimaryButton';
import { AuthSelectField } from '../components/AuthSelectField';
import { AuthShell } from '../components/AuthShell';
import { AuthTextField } from '../components/AuthTextField';
import { BirthDatePickerDialog } from '../components/BirthDatePickerDialog';
import { CountryPickerModal } from '../components/CountryPickerModal';
import { PasswordRequirements } from '../components/PasswordRequirements';
import { COPY } from '../constants/copy';
import { buildSignupLegalConsentPayload } from '../constants/legal';
import { AUTH_COLORS } from '../constants/visual';
import { registerAuthI18n } from '../i18n/register';
import type { Country } from '../services/countries';
import { useCountriesQuery } from '../services/countries';
import { getAuthRedirectUrl } from '../services/redirects';
import { registerSchema } from '../services/schemas';
import { openAndroidBirthDatePicker } from '../utils/androidBirthDatePicker';
import { getDeviceCountryCode } from '../utils/countryPicker';
import { mapAuthErrorMessage } from '../utils/mapAuthErrorMessage';

const ITALY_NAMES = new Set(['italy', 'italia']);

function getLocaleFromCountry(country: Country | null | undefined): 'it' | 'en' {
  const code = country?.code?.trim().toUpperCase();
  if (code === 'IT') return 'it';

  const normalizedName = country?.name?.trim().toLowerCase();
  return normalizedName && ITALY_NAMES.has(normalizedName) ? 'it' : 'en';
}

function useRegisterScreenModel() {
  registerAuthI18n();
  const router = useRouter();
  const auth = useAuth();
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    countryDot: {
      backgroundColor: theme.colors.accent,
      borderRadius: 5,
      height: 10,
      marginRight: theme.spacing.sm,
      width: 10,
    },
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
    hint: {
      color: AUTH_COLORS.textMuted,
      marginBottom: theme.spacing.xs,
      marginTop: -theme.spacing.sm,
    },
    keyboard: {
      flex: 1,
      justifyContent: 'center',
    },
    linkStrong: {
      color: AUTH_COLORS.accentBright,
    },
    scroll: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingVertical: theme.spacing.lg,
    },
    sectionLabel: {
      color: AUTH_COLORS.textSecondary,
      letterSpacing: 0.5,
      marginTop: theme.spacing.md,
      textTransform: 'uppercase',
    },
  });
  const showPassword = useToggle(false);
  const showConfirmPassword = useToggle(false);
  const countriesQuery = useCountriesQuery();
  const preferredCountryCode = useMemo(() => getDeviceCountryCode(), []);
  const [showBirthDatePicker, setShowBirthDatePicker] = useState(false);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [legalConsentAccepted, setLegalConsentAccepted] = useState(false);
  const [legalConsentError, setLegalConsentError] = useState<string | null>(null);

  const toggleLegalConsent = () => {
    const nextValue = !legalConsentAccepted;
    setLegalConsentAccepted(nextValue);
    if (nextValue) {
      setLegalConsentError(null);
    }
  };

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
      username: {
        initialValue: '',
        validation: {
          required: true,
          custom: (value) =>
            /^[A-Za-z0-9]{3,20}$/.test(value.trim()) ? null : COPY.errorInvalidUsername,
        },
      },
      birthDate: {
        initialValue: '',
        validation: {
          required: true,
          custom: (value) => (parseBirthDateInput(value) ? null : COPY.errorInvalidBirthDate),
        },
      },
      countryId: {
        initialValue: '',
        validation: {
          required: true,
          custom: (value) => (value ? null : COPY.errorCountryRequired),
        },
      },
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
      onSubmit: handleRegister,
      validateOnBlur: true,
      validateOnChange: false,
    },
  );

  const selectedCountry = useMemo(() => {
    const id = Number(form.values.countryId);
    if (!id || !countriesQuery.data) return null;
    return countriesQuery.data.find((item) => item.id === id) ?? null;
  }, [countriesQuery.data, form.values.countryId]);

  const selectedBirthDateIso = useMemo(
    () => parseBirthDateInput(form.values.birthDate)?.iso ?? null,
    [form.values.birthDate],
  );

  async function handleRegister(values: Record<string, string>) {
    const birthParsed = parseBirthDateInput(values.birthDate ?? '');
    if (!birthParsed) {
      throw new Error(COPY.errorInvalidBirthDate);
    }

    const parsed = registerSchema.safeParse({
      email: values.email,
      username: values.username,
      birthDate: values.birthDate,
      countryId: Number(values.countryId),
      password: values.password,
      confirmPassword: values.confirmPassword,
      legalConsentAccepted,
    });

    if (!parsed.success) {
      const consentIssue = parsed.error.issues.find(
        (issue) => issue.path[0] === 'legalConsentAccepted',
      );
      if (consentIssue) {
        setLegalConsentError(COPY.errorConsentRequired);
        throw new Error(COPY.errorConsentRequired);
      }
      throw new Error(COPY.errorUnknown);
    }

    const email = values.email.trim().toLowerCase();
    const password = values.password ?? '';
    const username = values.username.trim();
    const countryId = Number(values.countryId);
    const locale = getLocaleFromCountry(selectedCountry);
    const consentAcceptedAt = new Date().toISOString();

    try {
      const result = await auth.signUp(
        email,
        password,
        {
          username,
          birth_date: birthParsed.iso,
          country_id: countryId,
          locale,
          ...buildSignupLegalConsentPayload(consentAcceptedAt),
        },
        getAuthRedirectUrl('auth/confirm'),
      );
      if (result.session) {
        return;
      }
      router.replace({
        pathname: '/auth/check-email',
        params: { email, mode: 'signup' },
      });
    } catch (err) {
      throw new Error(mapAuthErrorMessage(err));
    }
  }

  return {
    countriesQuery,
    form,
    legalConsentAccepted,
    legalConsentError,
    preferredCountryCode,
    router,
    selectedBirthDateIso,
    selectedCountry,
    setShowBirthDatePicker,
    setShowCountryPicker,
    showBirthDatePicker,
    showConfirmPassword,
    showCountryPicker,
    showPassword,
    styles,
    theme,
    toggleLegalConsent,
  };
}

export function RegisterScreen(): React.JSX.Element {
  const {
    countriesQuery,
    form,
    legalConsentAccepted,
    legalConsentError,
    preferredCountryCode,
    router,
    selectedBirthDateIso,
    selectedCountry,
    setShowBirthDatePicker,
    setShowCountryPicker,
    showBirthDatePicker,
    showConfirmPassword,
    showCountryPicker,
    showPassword,
    styles,
    theme,
    toggleLegalConsent,
  } = useRegisterScreenModel();

  return (
    <AuthShell
      variant="registration"
      testID="screen.auth.register"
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
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="always"
        >
          <AuthBackButton onPress={() => router.back()} testID="auth.register.back" />
          <AuthCard title={COPY.registerTitle} subtitle={COPY.registerSubtitle}>
            {form.submitError ? (
              <Text variant="bodyMuted" style={styles.error}>
                {form.submitError}
              </Text>
            ) : null}
            <Text variant="label" style={styles.sectionLabel}>
              {COPY.registerAccountSection}
            </Text>
            <AuthTextField
              label={COPY.fieldEmail}
              placeholder={COPY.placeholderEmail}
              value={form.values.email}
              onChangeText={(value) => form.setFieldValue('email', value)}
              onFocus={form.clearSubmitError}
              onBlur={() => form.setFieldTouched('email')}
              error={form.errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              textContentType="emailAddress"
              autoComplete="email"
              testID="auth.register.emailInput"
              leftAccessory={<Mail size={18} color={theme.colors.textMuted} />}
            />
            <AuthTextField
              label={COPY.fieldUsername}
              placeholder={COPY.placeholderUsername}
              value={form.values.username}
              onChangeText={(value) => form.setFieldValue('username', value)}
              onFocus={form.clearSubmitError}
              onBlur={() => form.setFieldTouched('username')}
              error={form.errors.username}
              autoCapitalize="none"
              textContentType="username"
              autoComplete="username"
              testID="auth.register.usernameInput"
              leftAccessory={<User size={18} color={theme.colors.textMuted} />}
            />
            <Text variant="caption" style={styles.hint}>
              {COPY.registerUsernameHint}
            </Text>
            <Text variant="label" style={styles.sectionLabel}>
              {COPY.registerPersonalSection}
            </Text>
            <AuthSelectField
              label={COPY.fieldBirthDate}
              placeholder={COPY.placeholderBirthDate}
              value={form.values.birthDate}
              onPress={() => {
                form.clearSubmitError();
                if (Platform.OS === 'android') {
                  openAndroidBirthDatePicker({
                    value: selectedBirthDateIso,
                    onConfirm: (iso) => {
                      form.setFieldValue('birthDate', formatBirthDate(iso) ?? '');
                      form.setFieldTouched('birthDate');
                    },
                  });
                  return;
                }
                if (Platform.OS === 'ios') Keyboard.dismiss();
                setShowBirthDatePicker(true);
              }}
              error={form.errors.birthDate}
              testID="auth.register.birthDateSelect"
              leftAccessory={<Calendar size={18} color={theme.colors.textMuted} />}
              rightAccessory={<ChevronDown size={18} color={theme.colors.textMuted} />}
            />
            <AuthSelectField
              label={COPY.fieldCountry}
              placeholder={COPY.placeholderCountry}
              value={selectedCountry?.name ?? ''}
              error={form.errors.countryId}
              testID="auth.register.countrySelect"
              onPress={() => {
                form.clearSubmitError();
                setShowCountryPicker(true);
              }}
              leftAccessory={<View style={styles.countryDot} />}
              rightAccessory={<ChevronDown size={18} color={theme.colors.textMuted} />}
            />
            <Text variant="label" style={styles.sectionLabel}>
              {COPY.registerSecuritySection}
            </Text>
            <AuthTextField
              label={COPY.fieldPassword}
              placeholder={COPY.placeholderPassword}
              value={form.values.password}
              onChangeText={(value) => form.setFieldValue('password', value)}
              onFocus={form.clearSubmitError}
              onBlur={() => form.setFieldTouched('password')}
              error={form.errors.password}
              secureTextEntry={!showPassword.value}
              textContentType="password"
              autoComplete="password"
              testID="auth.register.passwordInput"
              leftAccessory={<Lock size={18} color={theme.colors.textMuted} />}
              rightAccessory={
                <Pressable
                  onPress={showPassword.toggle}
                  accessibilityRole="button"
                  testID="auth.register.passwordVisibility"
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
              onFocus={form.clearSubmitError}
              onBlur={() => form.setFieldTouched('confirmPassword')}
              error={form.errors.confirmPassword}
              secureTextEntry={!showConfirmPassword.value}
              textContentType="password"
              autoComplete="password"
              testID="auth.register.confirmPasswordInput"
              leftAccessory={<Lock size={18} color={theme.colors.textMuted} />}
              rightAccessory={
                <Pressable
                  onPress={showConfirmPassword.toggle}
                  accessibilityRole="button"
                  testID="auth.register.confirmPasswordVisibility"
                >
                  {showConfirmPassword.value ? (
                    <EyeOff size={18} color={theme.colors.textMuted} />
                  ) : (
                    <Eye size={18} color={theme.colors.textMuted} />
                  )}
                </Pressable>
              }
            />
            <Text variant="label" style={styles.sectionLabel}>
              {COPY.registerConsentSection}
            </Text>
            <AuthLegalConsentField
              accepted={legalConsentAccepted}
              error={legalConsentError}
              onToggle={toggleLegalConsent}
            />
            <AuthPrimaryButton
              label={COPY.registerCta}
              onPress={form.handleSubmit}
              loading={form.isSubmitting}
              disabled={!form.isTouched || !legalConsentAccepted}
              testID="auth.register.submit"
            />
            <View style={styles.footerRow}>
              <Text variant="caption" style={styles.footerHint}>
                {COPY.registerHaveAccount}
              </Text>
              <Pressable onPress={() => router.back()} testID="auth.register.loginLink">
                <Text variant="caption" style={styles.linkStrong}>
                  {COPY.registerGoLogin}
                </Text>
              </Pressable>
            </View>
          </AuthCard>
        </ScrollView>
      </KeyboardAvoidingView>
      <CountryPickerModal
        visible={showCountryPicker}
        countries={countriesQuery.data ?? []}
        loading={countriesQuery.isPending}
        hasError={countriesQuery.isError}
        onRetry={() => {
          void countriesQuery.refetch();
        }}
        preferredCountryCode={preferredCountryCode}
        selectedId={selectedCountry?.id ?? null}
        onSelect={(country) => {
          form.setFieldValue('countryId', String(country.id));
          form.setFieldTouched('countryId');
          setShowCountryPicker(false);
        }}
        onClose={() => setShowCountryPicker(false)}
      />
      <BirthDatePickerDialog
        visible={showBirthDatePicker}
        title={COPY.fieldBirthDate}
        confirmLabel={COPY.birthDateConfirm}
        value={selectedBirthDateIso}
        onConfirm={(iso) => {
          form.setFieldValue('birthDate', formatBirthDate(iso) ?? '');
          form.setFieldTouched('birthDate');
          setShowBirthDatePicker(false);
        }}
        onClose={() => setShowBirthDatePicker(false)}
      />
    </AuthShell>
  );
}
