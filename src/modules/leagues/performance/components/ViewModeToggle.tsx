// File: src/modules/leagues/performance/components/ViewModeToggle.tsx
// Descrizione: Componente toggle per la selezione della vista (Generale/Casa/Trasferta).
// Responsabilità: Fornire UI di cambio modalità e inoltrare selezione al parent.
// Utilizzo: Incluso nella top bar di `PerformanceScreen`.

// Import librerie di base
import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

// Import componenti/moduli interni
import { lp } from '../i18n/register';
import type { ViewMode } from '../services/schemas';

type Props = { value: ViewMode; onChange: (m: ViewMode) => void };

// Nome e ruolo: ViewModeToggle — controllo filtro modalità statistiche.
export function ViewModeToggle({ value, onChange }: Props) {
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
        alignSelf: 'stretch',
        flexDirection: 'row',
        gap: theme.spacing.md,
        justifyContent: 'center',
        marginBottom: theme.spacing.lg,
        width: '100%',
      },
    };

    return next;
  }, [theme]);

  const options: { label: string; value: ViewMode }[] = [
    { value: 'generale', label: lp('general', 'Generale') },
    { value: 'casa', label: lp('home', 'Casa') },
    { value: 'trasferta', label: lp('away', 'Trasferta') },
  ];

  return (
    <View style={styles.root} testID="league.performance.viewMode">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            testID={`league.performance.viewMode.${option.value}`}
            onPress={() => onChange(option.value)}
            style={[styles.button, selected ? styles.buttonActive : null]}
          >
            <Text style={[styles.label, selected ? styles.labelActive : null]}>
              {option.label.toUpperCase()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
// Esportazioni: named export ViewModeToggle.
