import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';

import { UI_COLORS } from '@/modules/match/upcoming/compare/constants/ui';

import type { AnalysisMode } from '../types';

export function AnalysisModeChips({
  value,
  onChange,
}: {
  value: AnalysisMode;
  onChange: (v: AnalysisMode) => void;
}) {
  const modes: AnalysisMode[] = ['U/O Squadra', 'U/O Partita', '1X2'];
  return (
    <View style={styles.wrap}>
      {modes.map((m) => (
        <Chip
          key={m}
          mode="outlined"
          compact
          style={[styles.chip, value === m && styles.chipActive]}
          onPress={() => onChange(m)}
          accessibilityRole="button"
          accessibilityLabel={`Modalità analisi: ${m}`}
          accessibilityState={{ selected: value === m }}
          testID={`analysis-mode-${m}`}
          textStyle={[styles.label, value === m && styles.labelActive]}
        >
          {m}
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
