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
          {teamsLabel.toUpperCase()}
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
          {playersLabel.toUpperCase()}
        </Text>
      </Pressable>
    </View>
  );
}
