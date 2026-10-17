# Shared UI primitives

Framework: React Native 0.81 with Expo Router 6. Styling uses Shopify Restyle plus local StyleSheet objects; React Native Paper is a provider-level dependency, not the primary primitive system.

## `src/core/theme/components.ts`

```ts
// File: src/core/theme/components.ts
// Descrizione: Componenti Restyle tipizzati per layout e testo.

import { createBox, createText, useTheme } from '@shopify/restyle';

import type { AppTheme } from './theme';

export const Box = createBox<AppTheme>();
export const Text = createText<AppTheme>();

export const useAppTheme = () => useTheme<AppTheme>();
```

## `src/modules/auth/components/AuthCard.tsx`

```tsx
// File: src/modules/auth/components/AuthCard.tsx
// Descrizione: Contenitore principale per le form Auth.

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

type AuthCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

export function AuthCard({ title, subtitle, children }: AuthCardProps): React.JSX.Element {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      elevation: 6,
      padding: theme.spacing.xl,
      shadowColor: theme.colors.black,
      shadowOffset: { width: 0, height: 18 },
      shadowOpacity: 0.18,
      shadowRadius: 30,
    },
    content: {
      gap: theme.spacing.md,
    },
    subtitle: {
      marginBottom: theme.spacing.lg,
    },
    title: {
      fontSize: theme.fontSizes.display,
      marginBottom: theme.spacing.xs,
    },
  });

  return (
    <View style={styles.card}>
      <Text variant="header" style={styles.title}>
        {title}
      </Text>
      {subtitle ? (
        <Text variant="bodyMuted" style={styles.subtitle}>
          {subtitle}
        </Text>
      ) : null}
      <View style={styles.content}>{children}</View>
    </View>
  );
}
```

## `src/modules/auth/components/AuthTextField.tsx`

```tsx
// File: src/modules/auth/components/AuthTextField.tsx
// Descrizione: Campo testo con label ed errori per Auth.

import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

export type AuthTextFieldProps = {
  label: string;
  placeholder?: string;
  value: string;
  onChangeText: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  error?: string | null;
  keyboardType?: 'default' | 'email-address' | 'number-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  secureTextEntry?: boolean;
  leftAccessory?: React.ReactNode;
  rightAccessory?: React.ReactNode;
  accessibilityLabel?: string;
  testID?: string;
  textContentType?: 'emailAddress' | 'password' | 'username' | 'none';
  autoComplete?: 'email' | 'password' | 'username' | 'off';
};

export function AuthTextField({
  label,
  placeholder,
  value,
  onChangeText,
  onFocus,
  onBlur,
  error,
  keyboardType = 'default',
  autoCapitalize = 'none',
  secureTextEntry,
  leftAccessory,
  rightAccessory,
  accessibilityLabel,
  testID,
  textContentType,
  autoComplete,
}: AuthTextFieldProps): React.JSX.Element {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    accessoryLeft: {
      marginRight: theme.spacing.sm,
    },
    accessoryRight: {
      marginLeft: theme.spacing.sm,
    },
    container: {
      gap: theme.spacing.xs,
    },
    error: {
      color: theme.colors.danger,
    },
    input: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontSize: theme.fontSizes.md,
      paddingVertical: theme.spacing.sm,
    },
    inputWrap: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: error ? theme.colors.danger : theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flexDirection: 'row',
      minHeight: 52,
      paddingHorizontal: theme.spacing.md,
    },
    label: {
      color: theme.colors.textSecondary,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    },
  });

  return (
    <View style={styles.container}>
      <Text variant="label" style={styles.label}>
        {label}
      </Text>
      <View style={styles.inputWrap}>
        {leftAccessory ? <View style={styles.accessoryLeft}>{leftAccessory}</View> : null}
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textMuted}
          value={value}
          onChangeText={onChangeText}
          onFocus={onFocus}
          onBlur={onBlur}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          secureTextEntry={secureTextEntry}
          accessibilityLabel={accessibilityLabel ?? label}
          testID={testID}
          textContentType={textContentType}
          autoComplete={autoComplete}
        />
        {rightAccessory ? <View style={styles.accessoryRight}>{rightAccessory}</View> : null}
      </View>
      {error ? (
        <Text variant="caption" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
```

## `src/modules/auth/components/AuthPrimaryButton.tsx`

```tsx
// File: src/modules/auth/components/AuthPrimaryButton.tsx
// Descrizione: Pulsante principale per le action Auth.

import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

type AuthPrimaryButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

export function AuthPrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  accessibilityLabel,
  testID,
}: AuthPrimaryButtonProps): React.JSX.Element {
  const theme = useAppTheme();
  const isDisabled = Boolean(disabled || loading);
  const styles = StyleSheet.create({
    button: {
      backgroundColor: isDisabled ? theme.colors.disabled : theme.colors.accent,
      borderRadius: theme.radius.md,
    },
    content: {
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 52,
      paddingHorizontal: theme.spacing.lg,
    },
    label: {
      color: theme.colors.accentContrast,
      letterSpacing: 0.6,
    },
    pressed: {
      opacity: 0.9,
      transform: [{ scale: 0.99 }],
    },
  });

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={({ pressed }) => [styles.button, pressed && !isDisabled && styles.pressed]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={theme.colors.accentContrast} />
        ) : (
          <Text variant="label" style={styles.label}>
            {label}
          </Text>
        )}
      </View>
    </Pressable>
  );
}
```

## `src/modules/auth/components/AuthSelectField.tsx`

```tsx
// File: src/modules/auth/components/AuthSelectField.tsx
// Descrizione: Campo selezione per Auth (es. nazionalita).

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

type AuthSelectFieldProps = {
  label: string;
  value?: string | null;
  placeholder?: string;
  error?: string | null;
  onPress: () => void;
  leftAccessory?: React.ReactNode;
  rightAccessory?: React.ReactNode;
  accessibilityLabel?: string;
  testID?: string;
};

export function AuthSelectField({
  label,
  value,
  placeholder,
  error,
  onPress,
  leftAccessory,
  rightAccessory,
  accessibilityLabel,
  testID,
}: AuthSelectFieldProps): React.JSX.Element {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    accessoryLeft: {
      marginRight: theme.spacing.sm,
    },
    accessoryRight: {
      marginLeft: theme.spacing.sm,
    },
    container: {
      gap: theme.spacing.xs,
    },
    error: {
      color: theme.colors.danger,
    },
    inputWrap: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: error ? theme.colors.danger : theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flexDirection: 'row',
      minHeight: 52,
      paddingHorizontal: theme.spacing.md,
    },
    label: {
      color: theme.colors.textSecondary,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    },
    placeholder: {
      color: theme.colors.textMuted,
    },
    pressed: {
      opacity: 0.9,
    },
    value: {
      color: theme.colors.textPrimary,
      flex: 1,
    },
  });
  const display = value && value.trim().length > 0 ? value : (placeholder ?? '');

  return (
    <View style={styles.container}>
      <Text variant="label" style={styles.label}>
        {label}
      </Text>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        testID={testID}
        style={({ pressed }) => [styles.inputWrap, pressed && styles.pressed]}
      >
        {leftAccessory ? <View style={styles.accessoryLeft}>{leftAccessory}</View> : null}
        <Text variant="body" style={[styles.value, !value && styles.placeholder]}>
          {display}
        </Text>
        {rightAccessory ? <View style={styles.accessoryRight}>{rightAccessory}</View> : null}
      </Pressable>
      {error ? (
        <Text variant="caption" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
```

## `src/modules/auth/components/AuthLegalConsentField.tsx`

```tsx
import { useRouter } from 'expo-router';
import { Check, Info } from 'lucide-react-native';
import React from 'react';
import { Pressable, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants/copy';
import { AUTH_LEGAL_DOCUMENTS } from '../constants/legal';

type AuthLegalConsentFieldProps = {
  accepted: boolean;
  error?: string | null;
  onToggle: () => void;
};

export function AuthLegalConsentField({
  accepted,
  error,
  onToggle,
}: AuthLegalConsentFieldProps): React.JSX.Element {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = createStyles(theme, accepted, Boolean(error));

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Pressable
          onPress={onToggle}
          accessibilityRole="checkbox"
          accessibilityLabel={COPY.registerConsentCheckbox}
          accessibilityState={{ checked: accepted }}
          testID="auth.register.legalConsent"
          style={({ pressed }) => [styles.checkbox, pressed && styles.checkboxPressed]}
        >
          {accepted ? <Check size={16} color={theme.colors.accentContrast} /> : null}
        </Pressable>
        <View style={styles.content}>
          <View style={styles.statementRow}>
            <Text variant="bodyMuted" style={styles.statement}>
              {COPY.registerConsentPrefix}
            </Text>
            <Pressable
              onPress={() => router.push(AUTH_LEGAL_DOCUMENTS.terms.route)}
              accessibilityRole="link"
              accessibilityLabel={COPY.legalTermsTitle}
              testID="auth.register.termsLink"
            >
              <Text variant="bodyMuted" style={[styles.statement, styles.linkInline]}>
                {COPY.legalTermsTitle}
              </Text>
            </Pressable>
            <Text variant="bodyMuted" style={styles.statement}>
              {COPY.registerConsentConnector}
            </Text>
            <Pressable
              onPress={() => router.push(AUTH_LEGAL_DOCUMENTS.privacy.route)}
              accessibilityRole="link"
              accessibilityLabel={COPY.legalPrivacyTitle}
              testID="auth.register.privacyLink"
            >
              <Text variant="bodyMuted" style={[styles.statement, styles.linkInline]}>
                {COPY.legalPrivacyTitle}
              </Text>
            </Pressable>
            <Text variant="bodyMuted" style={styles.statement}>
              .
            </Text>
          </View>
          <View style={styles.noteCard}>
            <View style={styles.noteIcon}>
              <Info size={16} color={theme.colors.accent} />
            </View>
            <View style={styles.noteContent}>
              <Text variant="caption" style={styles.noteTitle}>
                {COPY.legalResponsibleGamingTitle}
              </Text>
              <Text variant="caption" style={styles.noteBody}>
                {COPY.registerResponsibleGamingBody}
              </Text>
              <Pressable
                onPress={() => router.push(AUTH_LEGAL_DOCUMENTS.responsibleGaming.route)}
                accessibilityRole="link"
                accessibilityLabel={COPY.registerResponsibleGamingCta}
                testID="auth.register.responsibleGamingLink"
              >
                <Text variant="caption" style={styles.linkInline}>
                  {COPY.registerResponsibleGamingCta}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
      {error ? (
        <Text variant="caption" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (
  theme: ReturnType<typeof useAppTheme>,
  accepted: boolean,
  hasError: boolean,
) =>
  ({
    checkbox: {
      alignItems: 'center',
      backgroundColor: accepted ? theme.colors.accent : theme.colors.surfaceAlt,
      borderColor: hasError ? theme.colors.danger : theme.colors.border,
      borderRadius: 8,
      borderWidth: 1,
      height: 24,
      justifyContent: 'center',
      marginTop: 2,
      width: 24,
    },
    checkboxPressed: {
      opacity: 0.88,
    },
    container: {
      gap: theme.spacing.xs,
    },
    content: {
      flex: 1,
      gap: theme.spacing.sm,
    },
    error: {
      color: theme.colors.danger,
    },
    linkInline: {
      color: theme.colors.accent,
    },
    noteBody: {
      color: theme.colors.textMuted,
      lineHeight: theme.fontSizes.sm * 1.5,
    },
    noteCard: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    noteContent: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    noteIcon: {
      paddingTop: 2,
    },
    noteTitle: {
      color: theme.colors.textPrimary,
      fontWeight: '700',
    },
    row: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    statement: {
      color: theme.colors.textSecondary,
      lineHeight: theme.fontSizes.md * 1.5,
    },
    statementRow: {
      alignItems: 'baseline',
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.xs,
    },
  }) as const;
```

## `src/modules/auth/components/CountryPickerModal.tsx`

```tsx
// File: src/modules/auth/components/CountryPickerModal.tsx
// Descrizione: Modal di selezione nazionalita per registrazione.

import { Image } from 'expo-image';
import { Check, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, TextInput, View } from 'react-native';

import { t, useLocale } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants/copy';
import type { Country } from '../services/countries';
import { sortCountriesForPicker } from '../utils/countryPicker';

const BACKDROP_COLOR = 'rgba(0,0,0,0.6)';

type CountryPickerModalProps = {
  visible: boolean;
  countries: Country[];
  preferredCountryCode?: string | null;
  selectedId?: number | null;
  onSelect: (country: Country) => void;
  onClose: () => void;
};

export function CountryPickerModal({
  visible,
  countries,
  preferredCountryCode,
  selectedId,
  onSelect,
  onClose,
}: CountryPickerModalProps): React.JSX.Element {
  useLocale();
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return sortCountriesForPicker(countries, {
      preferredCountryCode,
      query,
      selectedId,
    });
  }, [countries, preferredCountryCode, query, selectedId]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} testID="auth.register.countryModal">
          <View style={styles.header}>
            <Text variant="label" style={styles.headerTitle}>
              {COPY.fieldCountry}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              testID="auth.register.countryModal.close"
              style={styles.closeBtn}
            >
              <X size={18} color={theme.colors.textPrimary} />
            </Pressable>
          </View>
          <View style={styles.searchWrap}>
            <TextInput
              style={styles.searchInput}
              placeholder={COPY.countrySearch}
              placeholderTextColor={theme.colors.textMuted}
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              testID="auth.register.countryModal.searchInput"
            />
          </View>
          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="always"
            renderItem={({ item }) => {
              const isSelected = item.id === selectedId;
              return (
                <Pressable
                  onPress={() => onSelect(item)}
                  testID={`auth.register.countryOption.${item.id}`}
                  style={({ pressed }) => [
                    styles.row,
                    isSelected && styles.rowSelected,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <View style={styles.flagWrap}>
                    {item.flagImage ? (
                      <Image
                        source={{ uri: item.flagImage }}
                        style={styles.flag}
                        contentFit="cover"
                      />
                    ) : (
                      <View style={styles.flagFallback}>
                        <Text variant="caption" style={styles.flagFallbackText}>
                          {item.name.slice(0, 1).toUpperCase()}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text variant="body" style={styles.countryName}>
                    {item.name}
                  </Text>
                  {isSelected ? <Check size={18} color={theme.colors.accent} /> : null}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <View style={styles.empty} testID="auth.register.countryModal.empty">
                <Text variant="bodyMuted">{COPY.countryEmpty}</Text>
              </View>
            }
          />
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    backdrop: {
      backgroundColor: BACKDROP_COLOR,
      flex: 1,
      justifyContent: 'flex-end',
    },
    closeBtn: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: 16,
      height: 32,
      justifyContent: 'center',
      width: 32,
    },
    countryName: {
      flex: 1,
    },
    empty: {
      alignItems: 'center',
      paddingVertical: theme.spacing.lg,
    },
    flag: {
      height: '100%',
      width: '100%',
    },
    flagFallback: {
      alignItems: 'center',
      height: '100%',
      justifyContent: 'center',
      width: '100%',
    },
    flagFallbackText: {
      color: theme.colors.textSecondary,
    },
    flagWrap: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: 16,
      height: 32,
      justifyContent: 'center',
      marginRight: theme.spacing.md,
      overflow: 'hidden',
      width: 32,
    },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.lg,
    },
    headerTitle: {
      color: theme.colors.textSecondary,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    list: {
      gap: theme.spacing.sm,
      paddingBottom: theme.spacing.xl,
      paddingHorizontal: theme.spacing.xl,
    },
    row: {
      alignItems: 'center',
      borderRadius: theme.radius.md,
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    rowPressed: {
      backgroundColor: theme.colors.surfaceAlt,
    },
    rowSelected: {
      backgroundColor: theme.colors.accentSoft,
    },
    searchInput: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      color: theme.colors.textPrimary,
      height: 48,
      paddingHorizontal: theme.spacing.md,
    },
    searchWrap: {
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    sheet: {
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: theme.radius.lg,
      borderTopRightRadius: theme.radius.lg,
      maxHeight: '86%',
      paddingBottom: theme.spacing.xl,
    },
  }) as const;
```

## `src/modules/auth/components/BirthDatePickerDialog.tsx`

```tsx
import DateTimePicker from '@react-native-community/datetimepicker';
import { Check, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Appbar, Button, Modal, Portal } from 'react-native-paper';

import { useLocale } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import {
  formatBirthDate,
  getBirthDatePickerMaximumDate,
  getBirthDatePickerMinimumDate,
  getBirthDatePickerValue,
  toBirthDateIsoFromDate,
} from '@/core/utils/birthDate';

type Props = {
  visible: boolean;
  title: string;
  confirmLabel: string;
  value?: string | null;
  error?: string;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (iso: string) => void | Promise<void>;
};

const LOCALE_BY_LANGUAGE = {
  de: 'de-DE',
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  it: 'it-IT',
  pt: 'pt-PT',
} as const;

export function BirthDatePickerDialog({
  visible,
  title,
  confirmLabel,
  value,
  error,
  loading = false,
  onClose,
  onConfirm,
}: Props) {
  const theme = useAppTheme();
  const locale = useLocale();
  const [draftDate, setDraftDate] = useState(() => getBirthDatePickerValue(value));
  const closeIconSize = Math.round(theme.fontSizes.xl);
  const confirmIconSize = Math.round(theme.fontSizes.md);

  useEffect(() => {
    if (!visible) return;
    setDraftDate(getBirthDatePickerValue(value));
  }, [value, visible]);

  const pickerLocale = LOCALE_BY_LANGUAGE[locale] ?? LOCALE_BY_LANGUAGE.en;
  const selectedLabel = formatBirthDate(toBirthDateIsoFromDate(draftDate)) ?? '';

  const styles = useMemo(() => {
    const next: {
      confirmButton: ViewStyle;
      container: ViewStyle;
      errorText: TextStyle;
      form: ViewStyle;
      header: ViewStyle;
      pickerWrap: ViewStyle;
      preview: TextStyle;
      previewLabel: TextStyle;
      title: TextStyle;
    } = {
      confirmButton: {
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.md,
        borderWidth: StyleSheet.hairlineWidth,
      },
      container: { backgroundColor: theme.colors.background, flex: 1 },
      errorText: { color: theme.colors.danger, marginBottom: theme.spacing.md },
      form: { gap: theme.spacing.lg, padding: theme.spacing.xl },
      header: {
        backgroundColor: theme.colors.surface,
        borderBottomColor: theme.colors.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
      },
      pickerWrap: {
        alignItems: 'center',
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        overflow: 'hidden',
        paddingVertical: theme.spacing.md,
      },
      preview: {
        color: theme.colors.textPrimary,
        fontSize: theme.fontSizes.lg,
        fontWeight: '700',
      },
      previewLabel: {
        color: theme.colors.textSecondary,
        fontSize: theme.fontSizes.sm,
        textTransform: 'uppercase',
      },
      title: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.lg, fontWeight: '700' },
    };

    return next;
  }, [theme]);

  return (
    <Portal>
      <Modal visible={visible} onDismiss={onClose} contentContainerStyle={styles.container}>
        <Appbar.Header style={styles.header}>
          <Appbar.Action
            icon={() => <X size={closeIconSize} color={theme.colors.textPrimary} />}
            onPress={onClose}
            testID="auth.register.birthDateModal.close"
          />
          <Appbar.Content title={title} titleStyle={styles.title} />
        </Appbar.Header>

        <View style={styles.form} testID="auth.register.birthDateModal">
          <View>
            <Text variant="caption" style={styles.previewLabel}>
              {title}
            </Text>
            <Text variant="label" style={styles.preview}>
              {selectedLabel}
            </Text>
          </View>

          {error ? (
            <Text variant="caption" style={styles.errorText}>
              {error}
            </Text>
          ) : null}

          <View style={styles.pickerWrap}>
            <DateTimePicker
              value={draftDate}
              mode="date"
              display="spinner"
              locale={pickerLocale}
              textColor={theme.colors.textPrimary}
              accentColor={theme.colors.accent}
              themeVariant="dark"
              minimumDate={getBirthDatePickerMinimumDate()}
              maximumDate={getBirthDatePickerMaximumDate()}
              testID="auth.register.birthDatePicker"
              onChange={(_event, nextDate) => {
                if (nextDate) {
                  setDraftDate(nextDate);
                }
              }}
            />
          </View>

          <Button
            mode="outlined"
            onPress={() => onConfirm(toBirthDateIsoFromDate(draftDate))}
            style={styles.confirmButton}
            textColor={theme.colors.accent}
            disabled={loading}
            loading={loading}
            testID="auth.register.birthDateConfirm"
            icon={() => <Check size={confirmIconSize} color={theme.colors.accent} />}
          >
            {confirmLabel}
          </Button>
        </View>
      </Modal>
    </Portal>
  );
}
```
