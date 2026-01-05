// File: src/modules/auth/screens/RegisterScreen.tsx
// Descrizione: Screen registrazione con profilo base (username, nascita, nazionalita).

import { useRouter } from 'expo-router';
import { Calendar, ChevronDown, Eye, EyeOff, Lock, Mail, User } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { useForm } from '@/app-lib/hooks/useForm';
import { useToggle } from '@/app-lib/hooks/useToggle';
import { useAuth } from '@/core/auth/useAuth';
import { Text, useAppTheme } from '@/core/theme';
import { formatBirthDateInput, parseBirthDateInput } from '@/core/utils/birthDate';

import { AuthCard } from '../components/AuthCard';
import { AuthPrimaryButton } from '../components/AuthPrimaryButton';
import { AuthSelectField } from '../components/AuthSelectField';
import { AuthShell } from '../components/AuthShell';
import { AuthTextField } from '../components/AuthTextField';
import { CountryPickerModal } from '../components/CountryPickerModal';
import { COPY } from '../constants/copy';
import { registerAuthI18n } from '../i18n/register';
import { useCountriesQuery } from '../services/countries';
import { getAuthRedirectUrl } from '../services/redirects';
import { registerSchema } from '../services/schemas';
import { mapAuthErrorMessage } from '../utils/mapAuthErrorMessage';

const ITALY_NAMES = new Set(['italy', 'italia']);

function getLocaleFromCountry(name: string | null | undefined): 'it' | 'en' {
  if (!name) return 'en';
  const normalized = name.trim().toLowerCase();
  return ITALY_NAMES.has(normalized) ? 'it' : 'en';
}

export function RegisterScreen(): React.JSX.Element {
  registerAuthI18n();
  const router = useRouter();
  const auth = useAuth();
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const showPassword = useToggle(false);
  const showConfirmPassword = useToggle(false);
  const countriesQuery = useCountriesQuery();
  const [showCountryPicker, setShowCountryPicker] = useState(false);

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
    });

    if (!parsed.success) {
      throw new Error(COPY.errorUnknown);
    }

    const email = values.email.trim().toLowerCase();
    const password = values.password ?? '';
    const username = values.username.trim();
    const countryId = Number(values.countryId);
    const locale = getLocaleFromCountry(selectedCountry?.name);

    try {
      const result = await auth.signUp(
        email,
        password,
        {
          username,
          birth_date: birthParsed.iso,
          country_id: countryId,
          locale,
          plan_id: 'bronze',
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
          <AuthCard title={COPY.registerTitle} subtitle={COPY.registerSubtitle}>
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
              leftAccessory={<Mail size={18} color={theme.colors.textMuted} />}
            />
            <AuthTextField
              label={COPY.fieldUsername}
              placeholder={COPY.placeholderUsername}
              value={form.values.username}
              onChangeText={(value) => form.setFieldValue('username', value)}
              onBlur={() => form.setFieldTouched('username')}
              error={form.errors.username}
              autoCapitalize="none"
              textContentType="username"
              autoComplete="username"
              leftAccessory={<User size={18} color={theme.colors.textMuted} />}
            />
            <Text variant="caption" style={styles.hint}>
              {COPY.registerUsernameHint}
            </Text>
            <AuthTextField
              label={COPY.fieldBirthDate}
              placeholder={COPY.placeholderBirthDate}
              value={form.values.birthDate}
              onChangeText={(value) => form.setFieldValue('birthDate', formatBirthDateInput(value))}
              onBlur={() => form.setFieldTouched('birthDate')}
              error={form.errors.birthDate}
              keyboardType="number-pad"
              autoCapitalize="none"
              leftAccessory={<Calendar size={18} color={theme.colors.textMuted} />}
            />
            <AuthSelectField
              label={COPY.fieldCountry}
              placeholder={COPY.placeholderCountry}
              value={selectedCountry?.name ?? ''}
              error={form.errors.countryId}
              onPress={() => setShowCountryPicker(true)}
              leftAccessory={<View style={styles.countryDot} />}
              rightAccessory={<ChevronDown size={18} color={theme.colors.textMuted} />}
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
              leftAccessory={<Lock size={18} color={theme.colors.textMuted} />}
              rightAccessory={
                <Pressable onPress={showPassword.toggle} accessibilityRole="button">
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
              leftAccessory={<Lock size={18} color={theme.colors.textMuted} />}
              rightAccessory={
                <Pressable onPress={showConfirmPassword.toggle} accessibilityRole="button">
                  {showConfirmPassword.value ? (
                    <EyeOff size={18} color={theme.colors.textMuted} />
                  ) : (
                    <Eye size={18} color={theme.colors.textMuted} />
                  )}
                </Pressable>
              }
            />
            <AuthPrimaryButton
              label={COPY.registerCta}
              onPress={form.handleSubmit}
              loading={form.isSubmitting}
              disabled={!form.isTouched}
            />
            <View style={styles.footerRow}>
              <Text variant="caption" style={styles.footerHint}>
                {COPY.registerHaveAccount}
              </Text>
              <Pressable onPress={() => router.back()}>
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
        selectedId={selectedCountry?.id ?? null}
        onSelect={(country) => {
          form.setFieldValue('countryId', String(country.id));
          form.setFieldTouched('countryId');
          setShowCountryPicker(false);
        }}
        onClose={() => setShowCountryPicker(false)}
      />
    </AuthShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    keyboard: {
      flex: 1,
      justifyContent: 'center',
    },
    scroll: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingVertical: theme.spacing.lg,
    },
    error: {
      color: theme.colors.danger,
    },
    hint: {
      color: theme.colors.textMuted,
      marginTop: -theme.spacing.sm,
      marginBottom: theme.spacing.xs,
    },
    footerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
      marginTop: theme.spacing.sm,
    },
    footerHint: {
      color: theme.colors.textMuted,
    },
    linkStrong: {
      color: theme.colors.accent,
    },
    footerText: {
      textAlign: 'center',
      color: theme.colors.textMuted,
    },
    countryDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: theme.colors.accent,
      marginRight: theme.spacing.sm,
    },
  });
