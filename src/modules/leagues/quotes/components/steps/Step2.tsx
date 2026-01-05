// File: src/modules/leagues/quotes/components/steps/Step2.tsx
// Descrizione: Step 2 - Selezione categoria.
// Responsabilità: Presentare picker categoria.
// Utilizzo: <Step2 onPick={handlers.handleCategoryPick} />

// Core
import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Components
import { CategoryPicker } from '../../components/CategoryPicker';
// Constants
import type { Category } from '../../constants/domain';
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

export type Step2Props = { onPick: (c: Category) => void };

function Step2Base({ onPick }: Step2Props) {
  return (
    <View style={styles.sectionPad}>
      <Text accessibilityRole="header" style={styles.title}>
        {lq('selectCategory', 'Seleziona Categoria')}
      </Text>
      <CategoryPicker onPick={onPick} />
    </View>
  );
}
export const Step2 = memo(Step2Base);
