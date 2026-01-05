// File: src/modules/leagues/performance/components/ComparisonBanner.tsx
// Descrizione: Banner dinamico per guidare l'utente nella selezione del confronto squadre.
// Responsabilità: Mostrare messaggi di stato e offrire azione di reset selezione.
// Utilizzo: Posizionato sotto la top bar in `PerformanceScreen`.

// Import librerie di base
import { RotateCcw } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from 'react-native-paper';

// Import stili o tema
import { tokens } from '../constants/tokens';
import { lp } from '../i18n/register';

type Props = { count: number; onReset: () => void };

// Nome e ruolo: ComparisonBanner — feedback utente su selezione confronto.
export function ComparisonBanner({ count, onReset }: Props) {
  if (count === 0) return null;
  if (count === 1) {
    return (
      <View style={ui.center} testID="performance-banner-one">
        <Text style={ui.message}>
          {lp('selectSecond', 'Seleziona la seconda squadra')}
        </Text>
      </View>
    );
  }
  return (
    <View style={ui.center} testID="performance-banner-two">
      <Button
        mode="contained"
        buttonColor={tokens.colors.highlight}
        textColor={tokens.colors.background}
        style={ui.resetBtn}
        contentStyle={ui.resetContent}
        labelStyle={ui.resetLabel}
        icon={() => <RotateCcw size={16} color={tokens.colors.background} />}
        onPress={onReset}
        accessibilityRole="button"
        testID="performance-banner-reset"
      >
        {lp('reset', 'Reset Selezione')}
      </Button>
    </View>
  );
}

// Stili locali
const ui = StyleSheet.create({
  center: { alignItems: 'center', marginBottom: tokens.spacing.lg },
  message: { color: tokens.colors.highlight, fontSize: 16, fontWeight: '500' },
  resetBtn: {
    alignItems: 'center',
    backgroundColor: tokens.colors.highlight,
    borderRadius: tokens.radii.sm,
    flexDirection: 'row',
  },
  resetContent: { paddingHorizontal: tokens.spacing.lg, paddingVertical: tokens.spacing.sm },
  resetLabel: { color: tokens.colors.background, fontWeight: '600', textTransform: 'none' },
});

// Esportazioni: named export ComparisonBanner.
