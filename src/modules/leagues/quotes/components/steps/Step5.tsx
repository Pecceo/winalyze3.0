// File: src/modules/leagues/quotes/components/steps/Step5.tsx
// Descrizione: Step 5 - Selezione statistica.
// Responsabilità: Mostrare statistiche disponibili rispetto alla categoria scelta.
// Utilizzo: <Step5 category={state.category} onPick={handlers.handleStatPick} />

// Core
import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Components
import { StatPicker } from '../../components/StatPicker';
// Constants
import { getStatsForCategory, type Category, type QuotesStatKey } from '../../constants/domain';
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

export type Step5Props = {
  category: Category | null;
  onPick: (stat: QuotesStatKey) => void;
};

function Step5Base({ category, onPick }: Step5Props) {
  const stats = getStatsForCategory(category) as readonly QuotesStatKey[];
  return (
    <View style={styles.sectionPad}>
      <Text accessibilityRole="header" style={styles.title}>
        {lq('selectStat', 'Seleziona Statistica')}
      </Text>
      <StatPicker items={[...stats]} onPick={onPick} />
    </View>
  );
}
export const Step5 = memo(Step5Base);
