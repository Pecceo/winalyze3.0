// File: src/modules/player/statistics/screens/PlayerStatisticsTabScreen.tsx
// Descrizione: Screen sottile per la tab Statistiche del giocatore.
// Responsabilità: Comporre i componenti UI del modulo, applicare feature flag e orchestrare il flusso.
// Utilizzo: Importato dalla route app/player/[id].tsx.

import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';

import { track } from '@/core/analytics';
import { isPlayerStatisticsEnabled } from '@/core/flags/player';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
// SCOPE locale per analytics del modulo statistics
const SCOPE = 'Player.Statistics' as const;

import { FiltersToggle } from '../components/FiltersToggle';
import { LoadingState } from '../components/LoadingState';
import { Per90Toggle } from '../components/Per90Toggle';
import { StatsTable } from '../components/StatsTable';
import { UI } from '../constants/ui';
import { usePlayerStatistics } from '../hooks/usePlayerStatistics';
import { ps, registerPlayerStatisticsI18n } from '../i18n/register';
import type { Suffix } from '../types';

export function PlayerStatisticsTabScreen({
  playerId,
  playerPositionName,
}: {
  playerId: string | number;
  playerPositionName?: string | null;
}) {
  registerPlayerStatisticsI18n();
  // Effetti (useEffect)
  useEffect(() => {
    track(`${SCOPE}.Opened`);
  }, []);

  // Feature flag guard
  if (!isPlayerStatisticsEnabled()) {
    track(`${SCOPE}.Disabled`);
    return <AppEmptyState title={ps('empty', 'Nessun dato disponibile')} />;
  }

  // Data & stato
  const { filter, per90, suffix, row, query, actions } = usePlayerStatistics(playerId);

  const isGK = playerPositionName === 'Goalkeeper';

  // Render JSX
  return (
    <QueryState
      isLoading={query.isPending}
      error={query.isError ? query.error : null}
      isEmpty={!row}
      renderLoading={() => <LoadingState messageKey="loading" />}
      renderError={() => (
        <AppErrorState
          title={ps('error.generic', 'Si è verificato un errore')}
          onRetry={() => {
            track(`${SCOPE}.Retry`);
            query.refetch();
          }}
          retryLabel={ps('retry', 'Riprova')}
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={ps('empty', 'Nessun dato disponibile')}
          actionLabel={ps('suggest.filter', 'Cambia filtro')}
          onAction={() => {
            track(`${SCOPE}.Empty.ChangeFilter`);
            actions.setFilter('all');
          }}
          secondaryActionLabel={ps('suggest.per90', 'Disattiva per90')}
          onSecondaryAction={() => {
            track(`${SCOPE}.Empty.TogglePer90`);
            actions.togglePer90();
          }}
        />
      )}
    >
      <View style={styles.container}>
        <FiltersToggle value={filter} onChange={actions.setFilter} />
        <Per90Toggle value={per90} onChange={actions.togglePer90} />
        <StatsTable row={row} suffix={suffix as Suffix} isGoalkeeper={isGK} />
      </View>
    </QueryState>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: 'transparent', padding: UI.spacing.lg },
});
