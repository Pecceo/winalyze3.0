// File: src/modules/match/upcoming/combined-formations/components/PredictionsList.tsx
// Descrizione: Lista testuale delle previsioni generate.
// Responsabilità: Presentare un elenco semplice di stringhe previsionali.
// Utilizzo: Montato nella CombinedFormationsScreen.

// Import librerie di base
import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Import stili o tema
import { combinedTokens } from '../constants/tokens';
// Import helper/utilità
import { cf } from '../i18n/register';

export type PredictionsListProps = {
  predictions: string[];
};

export const PredictionsList = memo(function PredictionsList({
  predictions,
}: PredictionsListProps) {
  if (!predictions || predictions.length === 0) return null;
  return (
    <View style={styles.card} testID="combined-predictions-list">
      <Text style={styles.cardTitle}>
        {cf('predictions.header', 'Previsioni')}
      </Text>
      {predictions.map((prediction, i) => (
        <View key={`${i}-${prediction}`} style={styles.row}>
          <Text style={styles.bullet}>{'•'}</Text>
          <Text style={styles.text}>{prediction}</Text>
        </View>
      ))}
    </View>
  );
});

PredictionsList.displayName = 'PredictionsList';

const styles = StyleSheet.create({
  bullet: {
    color: combinedTokens.colors.textMuted,
    fontSize: combinedTokens.font.lg,
    marginRight: combinedTokens.spacing.sm,
  },
  card: {
    backgroundColor: combinedTokens.colors.cardBg,
    borderColor: combinedTokens.colors.divider,
    borderRadius: combinedTokens.radius.md,
    borderWidth: 1,
    marginBottom: combinedTokens.spacing.lg,
    padding: combinedTokens.spacing.md,
  },
  cardTitle: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.lg,
    fontWeight: '600',
    marginBottom: combinedTokens.spacing.md,
  },
  row: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    marginBottom: combinedTokens.spacing.sm,
  },
  text: {
    color: combinedTokens.colors.text,
    flex: 1,
    fontSize: combinedTokens.font.md,
  },
});
