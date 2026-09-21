// File: src/modules/leagues/standings/components/ViewModeToggle.tsx
// Descrizione: Selettore viste classifica (Generale / Casa / Trasferta / Forma) a pill.
// Responsabilità: UI per la selezione della vista attiva.
// Utilizzo: <ViewModeToggle view={view} onChange={setView} splitsReady={splitsReady} />

import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import type { StandingsView } from '../hooks/useStandingsViews';
import { st } from '../i18n/register';

export interface ViewModeToggleProps {
  view: StandingsView;
  onChange: (view: StandingsView) => void;
  splitsReady?: boolean;
}

const VIEWS: StandingsView[] = ['general', 'home', 'away', 'form'];

export function ViewModeToggle({ view, onChange, splitsReady = true }: ViewModeToggleProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      pill: ViewStyle;
      pillActive: ViewStyle;
      pillDisabled: ViewStyle;
      label: TextStyle;
      labelActive: TextStyle;
      root: ViewStyle;
    } = {
      label: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(10, theme.fontSizes.xs - 1),
      },
      labelActive: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
      },
      pill: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        flex: 1,
        justifyContent: 'center',
        paddingVertical: theme.spacing.sm,
      },
      pillActive: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.accent,
      },
      pillDisabled: { opacity: 0.5 },
      root: {
        flexDirection: 'row',
        gap: theme.spacing.xs,
        marginBottom: theme.spacing.md,
      },
    };
    return next;
  }, [theme]);

  const labelFor = (item: StandingsView) => {
    switch (item) {
      case 'home':
        return st('view.home', 'Casa');
      case 'away':
        return st('view.away', 'Trasferta');
      case 'form':
        return st('view.form', 'Forma');
      case 'general':
      default:
        return st('view.general', 'Generale');
    }
  };

  return (
    <View style={styles.root} testID="standings.viewMode">
      {VIEWS.map((item) => {
        const isActive = view === item;
        const needsSplits = item === 'home' || item === 'away';
        const disabled = needsSplits && !splitsReady;
        return (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive, disabled }}
            accessibilityLabel={labelFor(item)}
            testID={`standings.viewMode.${item}`}
            disabled={disabled}
            onPress={() => onChange(item)}
            style={[
              styles.pill,
              isActive ? styles.pillActive : null,
              disabled ? styles.pillDisabled : null,
            ]}
          >
            <Text style={[styles.label, isActive ? styles.labelActive : null]}>
              {labelFor(item)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
