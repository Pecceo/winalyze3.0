import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';

import type { AnalysisMode } from '../types';

export function AnalysisModeChips({
  value,
  onChange,
}: {
  value: AnalysisMode;
  onChange: (v: AnalysisMode) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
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
    labelActive: { color: theme.colors.accentContrast, fontFamily: theme.fonts.semibold },
    wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  });
