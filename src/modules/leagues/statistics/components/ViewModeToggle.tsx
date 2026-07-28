import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { ls } from '../i18n/register';
import type { StatisticsMode } from '../services/schemas';

export interface ViewModeToggleProps {
  mode: StatisticsMode;
  onChange: (mode: StatisticsMode) => void;
}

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
        borderRadius: theme.radius.pill,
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
        marginBottom: theme.spacing.sm,
      },
    };

    return next;
  }, [theme]);
  const teamsLabel = ls('view.teams', 'Squadre');
  const playersLabel = ls('view.players', 'Giocatori');

  return (
    <View style={styles.root} testID="league.statistics.viewMode">
      <Pressable
        accessibilityLabel={teamsLabel}
        accessibilityRole="button"
        accessibilityState={{ selected: mode === 'teams' }}
        testID="league.statistics.viewMode.teams"
        onPress={() => onChange('teams')}
        style={[styles.button, mode === 'teams' ? styles.buttonActive : null]}
      >
        <Text style={[styles.label, mode === 'teams' ? styles.labelActive : null]}>
          {teamsLabel}
        </Text>
      </Pressable>
      <Pressable
        accessibilityLabel={playersLabel}
        accessibilityRole="button"
        accessibilityState={{ selected: mode === 'players' }}
        testID="league.statistics.viewMode.players"
        onPress={() => onChange('players')}
        style={[styles.button, mode === 'players' ? styles.buttonActive : null]}
      >
        <Text style={[styles.label, mode === 'players' ? styles.labelActive : null]}>
          {playersLabel}
        </Text>
      </Pressable>
    </View>
  );
}
