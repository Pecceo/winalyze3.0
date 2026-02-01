// File: src/modules/match/upcoming/analysis/components/LocationToggle.tsx
// Descrizione: Switch tra filtro "Casa/Trasferta" e "Tutte".
// Responsabilità: Permettere la selezione del filtro di location.
// Utilizzo: Barra filtri della PreMatch Analysis.

import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { ta } from '../i18n/register';
import type { LocationFilter } from '../types';

export function LocationToggle({
  value,
  onChange,
}: {
  value: LocationFilter;
  onChange: (v: LocationFilter) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const options: { label: string; value: LocationFilter }[] = [
    { label: ta('filters.location.homeAway', 'Casa/Trasferta'), value: 'Casa/Trasferta' },
    { label: ta('filters.location.all', 'Tutte'), value: 'Tutte' },
  ];
  return (
    <View style={styles.card} testID="location-toggle">
      <Text style={styles.title}>{ta('uiTitles.filter', 'Filtro Partite')}</Text>
      <View style={styles.toggle}>
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => [
                styles.toggleButton,
                selected && styles.toggleButtonActive,
                pressed && styles.toggleButtonPressed,
              ]}
            >
              <Text style={[styles.toggleLabel, selected && styles.toggleLabelActive]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    card: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      width: '100%',
    },
    title: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    toggle: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.borderStrong,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      flexDirection: 'row',
      padding: Math.max(2, Math.round(theme.spacing.xs / 2)),
    },
    toggleButton: {
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: Math.max(4, Math.round(theme.spacing.xs)),
    },
    toggleButtonActive: { backgroundColor: theme.colors.success },
    toggleButtonPressed: { opacity: 0.85 },
    toggleLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    toggleLabelActive: { color: theme.colors.accentContrast },
  }) as const;
