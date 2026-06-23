// File: src/modules/player/statistics/components/FiltersToggle.tsx
// Descrizione: Controllo segmentato del filtro partite (all/home/away) per la tab Statistiche giocatore.
// Responsabilità: Gestire la selezione del filtro con un segmented pill localizzato.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen.

import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
      label: TextStyle;
      labelActive: TextStyle;
      root: ViewStyle;
      segment: ViewStyle;
      segmentActive: ViewStyle;
    } = {
      label: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        letterSpacing: 0.6,
      },
      labelActive: { color: theme.colors.accentContrast },
      root: {
        alignSelf: 'stretch',
        backgroundColor: theme.colors.surfaceAlt,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        marginBottom: theme.spacing.md,
        padding: 3,
      },
      segment: {
        alignItems: 'center',
        borderRadius: theme.radius.pill,
        flex: 1,
        paddingVertical: theme.spacing.sm,
      },
      segmentActive: { backgroundColor: theme.colors.accent },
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
            style={[styles.segment, selected ? styles.segmentActive : null]}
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
