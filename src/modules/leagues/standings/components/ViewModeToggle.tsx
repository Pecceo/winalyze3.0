// File: src/modules/leagues/standings/components/ViewModeToggle.tsx
// Descrizione: Toggle tra visualizzazione semplice/completa, localizzato.
// Responsabilità: UI per la selezione del view mode.
// Utilizzo: <ViewModeToggle mode={viewMode} onChange={setViewMode} />

// Import librerie di base
import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import type { ViewMode } from '../hooks/useStandings';
import { st } from '../i18n/register';

export interface ViewModeToggleProps {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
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
  const simpleLabel = st('view.simple', 'Semplice');
  const fullLabel = st('view.full', 'Completa');
  return (
    <View style={styles.root} testID="standings.viewMode">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: mode === 'compact' }}
        accessibilityLabel={simpleLabel}
        testID="standings.viewMode.compact"
        onPress={() => onChange('compact')}
        style={[styles.button, mode === 'compact' ? styles.buttonActive : null]}
      >
        <Text style={[styles.label, mode === 'compact' ? styles.labelActive : null]}>
          {simpleLabel.toUpperCase()}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: mode === 'full' }}
        accessibilityLabel={fullLabel}
        testID="standings.viewMode.full"
        onPress={() => onChange('full')}
        style={[styles.button, mode === 'full' ? styles.buttonActive : null]}
      >
        <Text style={[styles.label, mode === 'full' ? styles.labelActive : null]}>
          {fullLabel.toUpperCase()}
        </Text>
      </Pressable>
    </View>
  );
}
