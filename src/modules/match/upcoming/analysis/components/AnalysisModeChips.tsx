import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { ta } from '../i18n/register';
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
  const getLabel = (mode: AnalysisMode) => {
    if (mode === 'U/O Squadra') return ta('modes.uoTeam', 'U/O Squadra');
    if (mode === 'U/O Partita') return ta('modes.uoMatch', 'U/O Partita');
    return ta('modes.oneXtwo', '1X2');
  };
  return (
    <View style={styles.wrap}>
      {modes.map((m) => (
        <Pressable
          key={m}
          onPress={() => onChange(m)}
          accessibilityRole="button"
          accessibilityLabel={`${ta('uiTitles.mode', 'Modalità Analisi')}: ${getLabel(m)}`}
          accessibilityState={{ selected: value === m }}
          testID={`analysis-mode-${m}`}
          style={({ pressed }) => [
            styles.chip,
            value === m && styles.chipActive,
            pressed && styles.chipPressed,
          ]}
        >
          <Text style={[styles.label, value === m && styles.labelActive]}>{getLabel(m)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    chip: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.white,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      justifyContent: 'center',
      minWidth: 84,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: Math.max(6, Math.round(theme.spacing.xs)),
    },
    chipActive: { backgroundColor: theme.colors.transparent, borderColor: theme.colors.accent },
    chipPressed: { opacity: 0.85 },
    label: {
      color: theme.colors.white,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    labelActive: { color: theme.colors.white },
    wrap: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
      justifyContent: 'center',
    },
  }) as const;
