// File: src/modules/team/statistics/components/FiltersToggle.tsx
// Descrizione: Toggle di filtro (all/home/away) per le statistiche squadra.
// Responsabilità: Esporre selezione filtro e notificare il cambio al container.
// Utilizzo: Usato da TeamStatisticsTabScreen per cambiare il filtro della query.

// Import librerie di base
import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { ts } from '../i18n/register';
import type { Filter } from '../services/schemas';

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

  const options: { label: string; value: Filter }[] = [
    { value: 'all', label: ts('filters.all', 'Generale') },
    { value: 'home', label: ts('filters.home', 'Casa') },
    { value: 'away', label: ts('filters.away', 'Trasferta') },
  ];

  return (
    <View style={styles.root}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={[styles.button, selected ? styles.buttonActive : null]}
          >
            <Text style={[styles.label, selected ? styles.labelActive : null]}>
              {option.label.toUpperCase()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
