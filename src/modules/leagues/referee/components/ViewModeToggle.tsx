// File: src/modules/leagues/referee/components/ViewModeToggle.tsx
// Descrizione: Toggle a pill tra Disciplina e Risultati.
// Responsabilità: UI per la selezione della vista del ranking arbitri.
// Utilizzo: <ViewModeToggle mode={mode} onChange={setMode} />

import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { rf } from '../i18n/register';
import type { RefereeViewMode } from '../types';

export type ViewModeToggleProps = {
  mode: RefereeViewMode;
  onChange: (mode: RefereeViewMode) => void;
};

export function ViewModeToggle({ mode, onChange }: ViewModeToggleProps) {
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
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.pill,
        borderWidth: 1,
        flex: 1,
        justifyContent: 'center',
        paddingVertical: theme.spacing.sm,
      },
      buttonActive: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.accent,
      },
      label: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(10, theme.fontSizes.xs - 1),
      },
      labelActive: { color: theme.colors.accent, fontFamily: theme.fonts.bold },
      root: {
        flexDirection: 'row',
        gap: theme.spacing.xs,
        marginBottom: theme.spacing.md,
      },
    };

    return next;
  }, [theme]);

  const options: { label: string; value: RefereeViewMode }[] = [
    { value: 'discipline', label: rf('view.discipline', 'Disciplina') },
    { value: 'results', label: rf('view.results', 'Risultati') },
  ];

  return (
    <View style={styles.root} testID="league.referee.viewMode">
      {options.map((option) => {
        const selected = option.value === mode;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            testID={`league.referee.viewMode.${option.value}`}
            onPress={() => onChange(option.value)}
            style={[styles.button, selected ? styles.buttonActive : null]}
          >
            <Text style={[styles.label, selected ? styles.labelActive : null]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
