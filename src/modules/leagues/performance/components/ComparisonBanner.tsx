// File: src/modules/leagues/performance/components/ComparisonBanner.tsx
// Descrizione: Banner dinamico per guidare l'utente nella selezione del confronto squadre.
// Responsabilità: Mostrare messaggi di stato e offrire azione di reset selezione.
// Utilizzo: Posizionato sotto la top bar in `PerformanceScreen`.

// Import librerie di base
import { RotateCcw } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Button } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { lp } from '../i18n/register';

type Props = { count: number; onReset: () => void; showHints?: boolean };

// Nome e ruolo: ComparisonBanner — feedback utente su selezione confronto.
export function ComparisonBanner({ count, onReset, showHints = true }: Props) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      center: ViewStyle;
      message: TextStyle;
      resetBtn: ViewStyle;
      resetContent: ViewStyle;
      resetLabel: TextStyle;
    } = {
      center: { alignItems: 'center', marginBottom: theme.spacing.lg },
      message: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.md,
      },
      resetBtn: {
        alignItems: 'center',
        backgroundColor: theme.colors.glassOverlay,
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.borderRadii.sm,
        borderWidth: 1,
        flexDirection: 'row',
      },
      resetContent: { paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.sm },
      resetLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        textTransform: 'none',
      },
    };

    return next;
  }, [theme]);
  if (count === 0) {
    if (!showHints) return null;
    return (
      <View style={styles.center} testID="performance-banner-zero">
        <Text style={styles.message}>{lp('selectFirst', 'Seleziona una squadra')}</Text>
      </View>
    );
  }
  if (count === 1) {
    if (!showHints) return null;
    return (
      <View style={styles.center} testID="performance-banner-one">
        <Text style={styles.message}>{lp('selectSecond', 'Seleziona la seconda squadra')}</Text>
      </View>
    );
  }
  return (
    <View style={styles.center} testID="performance-banner-two">
      <Button
        mode="contained"
        buttonColor={theme.colors.glassOverlay}
        textColor={theme.colors.textPrimary}
        style={styles.resetBtn}
        contentStyle={styles.resetContent}
        labelStyle={styles.resetLabel}
        icon={() => <RotateCcw size={16} color={theme.colors.textPrimary} />}
        onPress={onReset}
        accessibilityRole="button"
        testID="performance-banner-reset"
      >
        {lp('reset', 'Reset Selezione')}
      </Button>
    </View>
  );
}
// Esportazioni: named export ComparisonBanner.
