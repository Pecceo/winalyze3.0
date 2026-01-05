// File: src/modules/leagues/quotes/components/steps/Step1.tsx
// Descrizione: Step 1 - Selezione partita.
// Responsabilità: Presentare lista partite e gestire selezione.
// Utilizzo: <Step1 ... />

// Core
import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Components
import { LoadingState } from '../../components/LoadingState';
import { MatchList } from '../../components/MatchList';
// Constants
import { tokens } from '../../constants/tokens';
import { lq } from '../../i18n/register';
// Types
import type { Fixture } from '../../services/schemas';

const styles = StyleSheet.create({
  sectionPad: { padding: tokens.spacing.lg },
  title: {
    color: tokens.colors.text,
    fontSize: 18,
    fontWeight: '500',
    marginBottom: tokens.spacing.lg,
  },
});

export type Step1Props = {
  matches: Array<Pick<Fixture, 'id' | 'home_team' | 'away_team'>>;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelect: (m: Pick<Fixture, 'id' | 'home_team' | 'away_team'>) => void;
};

function Step1Base({ matches, isLoading, isError, onRetry, onSelect }: Step1Props) {
  return (
    <View style={styles.sectionPad}>
      <Text accessibilityRole="header" style={styles.title}>
        {lq('selectMatch', 'Seleziona Partita')}
      </Text>
      <QueryState
        isLoading={isLoading}
        error={isError ? lq('error.generic', 'Si è verificato un errore') : null}
        isEmpty={matches.length === 0}
        renderLoading={() => <LoadingState size="large" />}
        renderError={(error) => (
          <AppErrorState
            testID="error-view"
            title={
              typeof error === 'string'
                ? error
                : lq('error.generic', 'Si è verificato un errore')
            }
            onRetry={onRetry}
            retryLabel={lq('retry', 'Riprova')}
            debugMessage={typeof error === 'string' ? error : undefined}
          />
        )}
        renderEmpty={() => (
          <AppEmptyState
            title={lq('emptyMatches', 'Nessuna partita disponibile per questo campionato')}
            actionLabel={lq('retry', 'Riprova')}
            onAction={onRetry}
          />
        )}
      >
        <MatchList matches={matches} onSelect={onSelect} />
      </QueryState>
    </View>
  );
}
export const Step1 = memo(Step1Base);
