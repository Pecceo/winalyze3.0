// File: src/modules/leagues/quotes/components/steps/Step6.tsx
// Descrizione: Step 6 - Selezione tipo scommessa.
// Responsabilità: Mostrare picker del tipo di scommessa e propagarne la scelta.
// Utilizzo: <Step6 onPick={handlers.handleBetTypePick} />

// Core
import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Components
import { BetTypePicker } from '../../components/BetTypePicker';
// Constants
import type { BetType } from '../../constants/domain';
import { tokens } from '../../constants/tokens';
import { lq } from '../../i18n/register';

const styles = StyleSheet.create({
  sectionPad: { padding: tokens.spacing.lg },
  title: {
    color: tokens.colors.text,
    fontSize: 18,
    fontWeight: '500',
    marginBottom: tokens.spacing.lg,
  },
});

export type Step6Props = { onPick: (b: BetType) => void };

function Step6Base({ onPick }: Step6Props) {
  return (
    <View style={styles.sectionPad}>
      <Text accessibilityRole="header" style={styles.title}>
        {lq('selectBetType', 'Seleziona Tipo di Scommessa')}
      </Text>
      <BetTypePicker onPick={onPick} />
    </View>
  );
}
export const Step6 = memo(Step6Base);
