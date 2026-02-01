// File: src/modules/match/upcoming/analysis/components/StatTypeChips.tsx
// Descrizione: Lista di chip selezionabili per scegliere il tipo di statistica.
// Responsabilità: Selezione del tipo di statistica con stile attivo.
// Utilizzo: Toolbar del filtro nella PreMatch Analysis.

import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';

import { ta } from '../i18n/register';
import type { StatType } from '../types';

export function StatTypeChips({
  value,
  options,
  onChange,
}: {
  value: StatType;
  options: StatType[];
  onChange: (v: StatType) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={styles.wrap}>
      {options.map((s) => (
        <Chip
          key={s}
          mode="outlined"
          compact
          style={[styles.chip, value === s && styles.chipActive]}
          onPress={() => onChange(s)}
          accessibilityRole="button"
          accessibilityLabel={`Tipo statistica: ${s}`}
          accessibilityState={{ selected: value === s }}
          testID={`stat-type-${s}`}
          textStyle={[styles.label, value === s && styles.labelActive]}
        >
          {s === 'Tiri Totali'
            ? ta('stats.tiriTotali', 'Tiri Totali')
            : s === 'Tiri In Porta'
              ? ta('stats.tiriInPorta', 'Tiri In Porta')
              : s === 'Falli'
                ? ta('stats.falli', 'Falli')
                : s === 'Contrasti'
                  ? ta('stats.contrasti', 'Contrasti')
                  : s === 'Fuorigioco'
                    ? ta('stats.fuorigioco', 'Fuorigioco')
                    : s === "Calci d'Angolo"
                      ? ta('stats.corner', "Calci d'Angolo")
                      : s === 'Cartellini Gialli'
                        ? ta('stats.gialli', 'Cartellini Gialli')
                        : s === 'Cartellini Rossi'
                          ? ta('stats.rossi', 'Cartellini Rossi')
                          : s === 'Parate'
                            ? ta('stats.parate', 'Parate')
                            : s === 'Possesso Palla'
                              ? ta('stats.possesso', 'Possesso Palla')
                              : s}
        </Chip>
      ))}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    chip: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      marginBottom: theme.spacing.sm,
      marginRight: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    chipActive: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
    label: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.md },
    labelActive: {
      color: theme.colors.accentContrast,
      fontFamily: theme.fonts.semibold,
    },
    wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  });
