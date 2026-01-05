// File: src/modules/match/upcoming/compare/components/FiltersChips.tsx
// Descrizione: Chip di filtro per selezionare l'intervallo (tutte/ultime 5/ultime 10).
// Responsabilità: Presentare i pulsanti di filtro e propagare il cambio al container.
// Utilizzo: In alto nello screen Compare Pre-Match.

// Import librerie di base
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Chip, Surface } from 'react-native-paper';

// Import componenti/moduli interni
import {
  UI_COLORS,
  UI_ELEVATION,
  UI_FONT_SIZE,
  UI_RADIUS,
  UI_SHADOW,
  UI_SIZES,
  UI_SPACING,
} from '../constants/ui';
// Import helper/utilità
import { mc } from '../i18n/register';
// Import tipi
import type { FilterMode } from '../types/filters';

type Props = {
  filterMode: FilterMode;
  onChange: (mode: FilterMode) => void;
};

// Nome e ruolo: FiltersChips — gestisce la scelta del filtro statistico.
// Quando viene usato: nella parte superiore dello screen pre-match compare.
// Note tecniche: usa token UI per evitare hard-coded e i18n per le label.
export function FiltersChips({ filterMode, onChange }: Props) {
  const buttons: { key: FilterMode; label: string }[] = [
    { key: 'tutte', label: mc('filters.all', 'Tutte') },
    { key: 'ultime5', label: mc('filters.last5', 'Ultime 5') },
    { key: 'ultime10', label: mc('filters.last10', 'Ultime 10') },
  ];

  return (
    <Surface style={styles.card} elevation={UI_ELEVATION.card}>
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
    </Surface>
  );
}

const COLORS = {
  accent: UI_COLORS.accent,
  bg: UI_COLORS.bg,
  shadow: UI_COLORS.shadow,
  text: UI_COLORS.text,
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.bg,
    borderRadius: UI_RADIUS.card,
    marginBottom: UI_SPACING.lg,
    padding: UI_SPACING.lg,
    shadowColor: COLORS.shadow,
    shadowOffset: { height: UI_SHADOW.offsetY, width: UI_SHADOW.offsetX },
    shadowOpacity: UI_SHADOW.opacity,
    shadowRadius: UI_SHADOW.radius,
  },
  chip: {
    alignItems: 'center',
    borderRadius: UI_RADIUS.chip,
    flex: 1,
    paddingHorizontal: UI_SIZES.chipPaddingH,
    paddingVertical: UI_SIZES.chipPaddingV,
  },
  chipActive: {
    backgroundColor: COLORS.accent,
  },
  chipInactive: {
    backgroundColor: COLORS.bg,
  },
  chipText: {
    color: COLORS.text,
    fontSize: UI_FONT_SIZE.md,
  },
  chipTextActive: {
    color: COLORS.bg,
    fontWeight: '600',
  },
  rowBetween: {
    flexDirection: 'row',
    gap: UI_SPACING.sm,
    justifyContent: 'space-between',
  },
});
