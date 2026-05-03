// File: src/modules/leagues/referee/components/ViewModeToggle.tsx
// Descrizione: Toggle tra visualizzazione disciplina/risultati.
// Responsabilità: UI per la selezione della tabella.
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
        flexDirection: 'row',
        gap: theme.spacing.lg,
        justifyContent: 'center',
        marginBottom: theme.spacing.lg,
      },
    };

    return next;
  }, [theme]);
  const disciplineLabel = rf('view.discipline', 'Disciplina');
  const resultsLabel = rf('view.results', 'Risultati');

  return (
    <View style={styles.root} testID="league.referee.viewMode">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: mode === 'discipline' }}
        accessibilityLabel={disciplineLabel}
        testID="league.referee.viewMode.discipline"
        onPress={() => onChange('discipline')}
        style={[styles.button, mode === 'discipline' ? styles.buttonActive : null]}
      >
        <Text style={[styles.label, mode === 'discipline' ? styles.labelActive : null]}>
          {disciplineLabel.toUpperCase()}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: mode === 'results' }}
        accessibilityLabel={resultsLabel}
        testID="league.referee.viewMode.results"
        onPress={() => onChange('results')}
        style={[styles.button, mode === 'results' ? styles.buttonActive : null]}
      >
        <Text style={[styles.label, mode === 'results' ? styles.labelActive : null]}>
          {resultsLabel.toUpperCase()}
        </Text>
      </Pressable>
    </View>
  );
}
