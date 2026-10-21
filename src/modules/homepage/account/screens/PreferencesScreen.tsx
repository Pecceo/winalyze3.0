import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Button } from 'react-native-paper';

import { setLocale, useLocale, type Locale } from '@/core/i18n';
import { Text, useAppTheme, useThemeMode, type ThemeMode } from '@/core/theme';

import { AccountPageScaffold } from '../components/AccountPageScaffold';
import { LanguageCard, type LanguageOption } from '../components/LanguageCard';
import { ThemeToggleCard } from '../components/ThemeToggleCard';
import { COPY } from '../constants';
import { useCountryFlagsQuery } from '../services/countries';
import { useUpdateProfile } from '../services/mutations';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';
import { showToast } from '../utils/toast';

function getLanguageOptions(): LanguageOption[] {
  return [
    { id: 251, locale: 'it', label: COPY.languageItalian, shortLabel: 'IT' },
    { id: 462, locale: 'en', label: COPY.languageEnglish, shortLabel: 'EN' },
    { id: 11, locale: 'de', label: COPY.languageGerman, shortLabel: 'DE' },
    { id: 17, locale: 'fr', label: COPY.languageFrench, shortLabel: 'FR' },
    { id: 32, locale: 'es', label: COPY.languageSpanish, shortLabel: 'ES' },
    { id: 20, locale: 'pt', label: COPY.languagePortuguese, shortLabel: 'PT' },
  ];
}

export function PreferencesScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const locale = useLocale();
  const { mode, setMode } = useThemeMode();
  const updateProfile = useUpdateProfile();
  const flagsQuery = useCountryFlagsQuery();
  const [draftLocale, setDraftLocale] = useState<Locale>(locale);
  const [draftTheme, setDraftTheme] = useState<ThemeMode>(mode);
  const [saving, setSaving] = useState(false);
  const styles = useMemo(() => createStyles(theme), [theme]);
  const languageOptions = useMemo(() => getLanguageOptions(), [locale]);
  const dirty = draftLocale !== locale || draftTheme !== mode;

  useEffect(() => setDraftLocale(locale), [locale]);
  useEffect(() => setDraftTheme(mode), [mode]);

  const flags = useMemo(
    () =>
      (flagsQuery.data ?? []).reduce<Record<number, string | null>>((result, country) => {
        result[country.id] = country.flagImage ?? null;
        return result;
      }, {}),
    [flagsQuery.data],
  );

  const save = useCallback(async () => {
    if (!dirty || saving) return;
    const previousLocale = locale;
    const previousTheme = mode;
    setSaving(true);
    try {
      if (draftTheme !== mode) await setMode(draftTheme);
      if (draftLocale !== locale) {
        setLocale(draftLocale);
        await updateProfile.mutateAsync({ locale: draftLocale });
      }
      showToast(COPY.preferencesSaved);
    } catch (error) {
      setLocale(previousLocale);
      setDraftLocale(previousLocale);
      setDraftTheme(previousTheme);
      let surfacedError = error;
      if (draftTheme !== previousTheme) {
        try {
          await setMode(previousTheme);
        } catch (rollbackError) {
          surfacedError = rollbackError;
        }
      }
      showToast(mapErrorToUserMessage(surfacedError));
    } finally {
      setSaving(false);
    }
  }, [dirty, draftLocale, draftTheme, locale, mode, saving, setMode, updateProfile]);

  return (
    <AccountPageScaffold title={COPY.preferencesTitle} testID="screen.account.preferences">
      <Text variant="caption" style={styles.note}>
        {COPY.preferencesScopeNote}
      </Text>
      <View style={styles.section}>
        <ThemeToggleCard value={draftTheme} onChange={setDraftTheme} />
      </View>
      <View style={styles.languageSection}>
        <LanguageCard
          value={draftLocale}
          options={languageOptions}
          flags={flags}
          onChange={setDraftLocale}
        />
      </View>
      <Button
        buttonColor={theme.colors.accent}
        disabled={!dirty || saving}
        loading={saving}
        mode="contained"
        onPress={() => void save()}
        style={styles.save}
        testID="account.preferences.save"
        textColor={theme.colors.accentContrast}
      >
        {COPY.preferencesSave}
      </Button>
    </AccountPageScaffold>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>): {
  languageSection: ViewStyle;
  note: TextStyle;
  save: ViewStyle;
  section: ViewStyle;
} {
  return {
    languageSection: { marginHorizontal: -theme.spacing.xl },
    note: {
      color: theme.colors.textSecondary,
      lineHeight: theme.fontSizes.md * 1.5,
      marginBottom: theme.spacing.lg,
    },
    save: { borderRadius: theme.radius.lg, marginTop: theme.spacing.xl },
    section: { marginBottom: theme.spacing.sm },
  };
}
