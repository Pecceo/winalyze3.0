// File: src/modules/match/upcoming/compare/components/FiltersChips.tsx
// Descrizione: Chip di filtro per selezionare l'intervallo (tutte/ultime 5/ultime 10).
// Responsabilità: Presentare i pulsanti di filtro e propagare il cambio al container.
// Utilizzo: In alto nello screen Compare Pre-Match.

// Import librerie di base
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip } from 'react-native-paper';

// Import helper/utilità
import { useAppTheme } from '@/core/theme';

import { mc } from '../i18n/register';
// Import tipi
import type { FilterMode } from '../types/filters';

type Props = {
  filterMode: FilterMode;
  onChange: (mode: FilterMode) => void;
};

// Nome e ruolo: FiltersChips — gestisce la scelta del filtro statistico.
// Quando viene usato: nella parte superiore dello screen pre-match compare.
// Note tecniche: usa theme centralizzato e i18n per le label.
export function FiltersChips({ filterMode, onChange }: Props) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      marginBottom: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    chip: {
      alignItems: 'center',
      borderRadius: theme.radius.pill,
      flex: 1,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    chipActive: {
      backgroundColor: theme.colors.accent,
      borderColor: theme.colors.accent,
    },
    chipInactive: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.surfaceAlt,
    },
    chipText: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.md,
    },
    chipTextActive: {
      color: theme.colors.accentContrast,
      fontFamily: theme.fonts.semibold,
    },
    rowBetween: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'space-between',
    },
  });
  const buttons: { key: FilterMode; label: string }[] = [
    { key: 'tutte', label: mc('filters.all', 'Tutte') },
    { key: 'ultime5', label: mc('filters.last5', 'Ultime 5') },
    { key: 'ultime10', label: mc('filters.last10', 'Ultime 10') },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        {buttons.map((button) => (
          <Chip
            key={button.key}
            onPress={() => onChange(button.key)}
            accessibilityRole="button"
            mode="outlined"
            compact
            style={[
              styles.chip,
              filterMode === button.key ? styles.chipActive : styles.chipInactive,
            ]}
            textStyle={[styles.chipText, filterMode === button.key && styles.chipTextActive]}
          >
            {button.label}
          </Chip>
        ))}
      </View>
    </View>
  );
}

// styles created inside component to keep theme typing + lint compatibility
