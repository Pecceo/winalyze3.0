// File: src/modules/match/upcoming/combined-formations/components/PredictionsList.tsx
// Descrizione: Lista testuale delle previsioni generate.
// Responsabilità: Presentare un elenco semplice di stringhe previsionali.
// Utilizzo: Montato nella CombinedFormationsScreen.

// Import librerie di base
import React, { memo, useMemo } from 'react';
import { View, Text } from 'react-native';

import { useAppTheme } from '@/core/theme';

// Import helper/utilità
import { cf } from '../i18n/register';

export type PredictionsListProps = {
  predictions: string[];
};

export const PredictionsList = memo(function PredictionsList({
  predictions,
}: PredictionsListProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  if (!predictions || predictions.length === 0) return null;
  return (
    <View style={styles.card} testID="combined-predictions-list">
      <Text style={styles.cardTitle}>{cf('predictions.header', 'Previsioni')}</Text>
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

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    bullet: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.lg,
      marginRight: theme.spacing.sm,
    },
    card: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      borderWidth: 0,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.md,
    },
    cardTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.lg,
      marginBottom: theme.spacing.md,
    },
    row: {
      alignItems: 'flex-start',
      flexDirection: 'row',
      marginBottom: theme.spacing.sm,
    },
    text: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontSize: theme.fontSizes.md,
    },
  }) as const;
