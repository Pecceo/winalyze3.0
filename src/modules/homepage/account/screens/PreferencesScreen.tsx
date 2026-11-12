import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Button } from 'react-native-paper';

import { setLocale, useLocale, type Locale } from '@/core/i18n';
import { Text, useThemeMode, type ThemeMode } from '@/core/theme';
import { useAccountTheme as useAppTheme } from '@/modules/homepage/account/components/accountTheme';

import { AccountPageScaffold } from '../components/AccountPageScaffold';
import { LanguageCard, type LanguageOption } from '../components/LanguageCard';
import { ThemeToggleCard } from '../components/ThemeToggleCard';
import { useUnsavedChanges } from '../components/useUnsavedChanges';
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
  const router = useRouter();
  const theme = useAppTheme();
  const locale = useLocale();
  const { mode, setMode } = useThemeMode();
  const updateProfile = useUpdateProfile();
  const flagsQuery = useCountryFlagsQuery();
  const [draftLocale, setDraftLocale] = useState<Locale>(locale);
  const [draftTheme, setDraftTheme] = useState<ThemeMode>(mode);
  const [saving, setSaving] = useState(false);
  const edited = useRef(false);
  const editRevision = useRef(0);
  const styles = useMemo(() => createStyles(theme), [theme]);
  const languageOptions = useMemo(() => getLanguageOptions(), [locale]);
  const dirty = draftLocale !== locale || draftTheme !== mode;

  useEffect(() => {
    if (saving || edited.current) return;
    setDraftLocale(locale);
    setDraftTheme(mode);
  }, [locale, mode, saving]);

  const flags = useMemo(
    () =>
      (flagsQuery.data ?? []).reduce<Record<number, string | null>>((result, country) => {
        result[country.id] = country.flagImage ?? null;
        return result;
      }, {}),
    [flagsQuery.data],
  );

  const requestLeave = useUnsavedChanges(dirty || saving, () => {
    edited.current = false;
    setDraftLocale(locale);
    setDraftTheme(mode);
  });

  const save = useCallback(async () => {
    if (!dirty || saving) return;
    const revision = editRevision.current;
    const previousLocale = locale;
    const previousTheme = mode;
    setSaving(true);
    try {
      if (draftTheme !== mode) await setMode(draftTheme);
      if (draftLocale !== locale) {
        setLocale(draftLocale);
        await updateProfile.mutateAsync({ locale: draftLocale });
      }
      if (revision === editRevision.current) edited.current = false;
      showToast(COPY.preferencesSaved);
    } catch (error) {
      setLocale(previousLocale);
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
    <AccountPageScaffold
      title={COPY.preferencesTitle}
      testID="screen.account.preferences"
      onHome={() => requestLeave(() => router.replace('/homepage/home'))}
    >
      <Text variant="caption" style={styles.note}>
        {COPY.preferencesScopeNote}
      </Text>
      <View style={styles.section}>
        <ThemeToggleCard
          value={draftTheme}
          onChange={(next) => {
            edited.current = true;
            editRevision.current++;
            setDraftTheme(next);
          }}
        />
      </View>
      <View style={styles.languageSection}>
        <LanguageCard
          value={draftLocale}
          options={languageOptions}
          flags={flags}
          onChange={(next) => {
            edited.current = true;
            editRevision.current++;
            setDraftLocale(next);
          }}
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
