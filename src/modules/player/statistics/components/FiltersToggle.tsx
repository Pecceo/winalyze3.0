// File: src/modules/player/statistics/components/FiltersToggle.tsx
// Descrizione: Toggle filtro (all/home/away) per la tab Statistiche giocatore.
// Responsabilità: Gestire la selezione del filtro e renderizzare le opzioni localizzate.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen.

import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { ps } from '../i18n/register';
import type { Filter } from '../types';

const FILTERS: Array<{ key: Filter; label: string; i18nKey: string }> = [
  { key: 'all', label: 'Tutte', i18nKey: 'filters.all' },
  { key: 'home', label: 'Casa', i18nKey: 'filters.home' },
  { key: 'away', label: 'Trasferta', i18nKey: 'filters.away' },
];

export function FiltersToggle({
  value,
  onChange,
}: {
  value: Filter;
  onChange: (f: Filter) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      button: ViewStyle;
      buttonActive: ViewStyle;
      label: TextStyle;
      labelActive: TextStyle;
      root: ViewStyle;
    } = {
      button: {
        alignItems: 'center',
        flex: 1,
        paddingBottom: theme.spacing.xs,
        paddingTop: theme.spacing.sm,
      },
      buttonActive: {
        borderBottomColor: theme.colors.textPrimary,
        borderBottomWidth: 2,
      },
      label: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        letterSpacing: 0.6,
      },
      labelActive: { color: theme.colors.textPrimary },
      root: {
        alignSelf: 'stretch',
        flexDirection: 'row',
        gap: theme.spacing.md,
        justifyContent: 'center',
        marginBottom: theme.spacing.lg,
        width: '100%',
      },
    };

    return next;
  }, [theme]);

  return (
    <View style={styles.root}>
      {FILTERS.map((f) => {
        const selected = f.key === value;
        return (
          <Pressable
            key={f.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={ps(f.i18nKey, f.label)}
            onPress={() => onChange(f.key)}
            style={[styles.button, selected ? styles.buttonActive : null]}
          >
            <Text style={[styles.label, selected ? styles.labelActive : null]}>
              {ps(f.i18nKey, f.label).toUpperCase()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
