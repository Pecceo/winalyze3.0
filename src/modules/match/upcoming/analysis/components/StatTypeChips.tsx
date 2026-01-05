// File: src/modules/match/upcoming/analysis/components/StatTypeChips.tsx
// Descrizione: Lista di chip selezionabili per scegliere il tipo di statistica.
// Responsabilità: Selezione del tipo di statistica con stile attivo.
// Utilizzo: Toolbar del filtro nella PreMatch Analysis.

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';

import { UI_COLORS } from '@/modules/match/upcoming/compare/constants/ui';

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

const styles = StyleSheet.create({
  chip: {
    backgroundColor: UI_COLORS.bg,
    borderRadius: 20,
    marginBottom: 8,
    marginRight: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: UI_COLORS.accent },
  label: { color: UI_COLORS.text, fontSize: 14 },
  labelActive: { color: UI_COLORS.bg, fontWeight: '600' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
