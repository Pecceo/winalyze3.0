// File: src/modules/leagues/referee/screens/RefereeScreen.tsx
// Descrizione: Screen orchestratore per la tab "Arbitri" nel dominio leagues.
// Responsabilità: Gestire kill-switch, stati loading/empty/error, tracking e la release availability del dettaglio arbitro.
// Utilizzo: montato dalla route app/league/[id]/referee.

// Import librerie di base
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isLeaguesOfficialsEnabled } from '@/core/flags';
import { Text, useAppTheme } from '@/core/theme';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { LoadingState } from '../components/LoadingState';
import { RefereeTable } from '../components/RefereeTable';
import { ViewModeToggle } from '../components/ViewModeToggle';
import { useReferees } from '../hooks/useReferees';
import { registerRefereeI18n, rf } from '../i18n/register';
import type { RefereeViewMode } from '../types';

export type RefereeScreenProps = {
  leagueId: string;
  leagueName?: string | null;
};

export function RefereeScreen({ leagueId, leagueName }: RefereeScreenProps) {
  const theme = useAppTheme();
  registerRefereeI18n();
  const [viewMode, setViewMode] = useState<RefereeViewMode>('discipline');
  const {
    sortedReferees,
    averages,
    resultsByReferee,
    resultsAverages,
    sortColumn,
    sortDirection,
    setSort,
    isLoading,
    isRefreshing,
    errorMessage,
    emptyMessage,
    refetch,
  } = useReferees(leagueId, viewMode);
  const ui = StyleSheet.create({
    container: {
      backgroundColor: theme.colors.transparent,
      flex: 1,
      padding: theme.spacing.lg,
    },
    disabledCard: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      padding: theme.spacing.lg,
    },
    disabledText: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
    },
    releaseNote: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      marginBottom: theme.spacing.md,
      textAlign: 'center',
    },
  });

  useEffect(() => {
    track('Leagues.Referee.Opened', { leagueId });
  }, [leagueId]);

  if (!isLeaguesOfficialsEnabled()) {
    return (
      <View style={ui.disabledCard} testID="screen.league.referee.disabled">
        <Text style={ui.disabledText}>
          {rf('disabled', 'Funzione temporaneamente disabilitata')}
        </Text>
      </View>
    );
  }

  return (
    <QueryState
      isLoading={isLoading}
      error={errorMessage ?? null}
      isEmpty={!sortedReferees.length}
      renderLoading={() => (
        <View testID="screen.league.referee.loading">
          <LoadingState />
        </View>
      )}
      renderError={(error) => (
        <View testID="error-state">
          <AppErrorState
            title={rf('error.generic', 'Si è verificato un errore')}
            subtitle={typeof error === 'string' ? error : (errorMessage ?? '')}
            onRetry={refetch}
            retryLabel={rf('retry', 'Riprova')}
            debugMessage={typeof error === 'string' ? error : undefined}
            retryTestID="league.referee.error.retry"
            testID="screen.league.referee.error"
          />
        </View>
      )}
      renderEmpty={() => (
        <View testID="empty-state">
          <AppEmptyState
            title={emptyMessage ?? rf('empty', 'Nessun arbitro disponibile')}
            testID="screen.league.referee.empty"
          />
        </View>
      )}
    >
      <View style={ui.container} testID="screen.league.referee">
        <ViewModeToggle mode={viewMode} onChange={setViewMode} />
        <Text style={ui.releaseNote}>
          {rf('detail.unavailable', 'Il dettaglio arbitro non è disponibile in questa release.')}
        </Text>
        <RefereeTable
          referees={sortedReferees}
          averages={averages}
          resultsByReferee={resultsByReferee}
          resultsAverages={resultsAverages}
          leagueName={leagueName ?? null}
          viewMode={viewMode}
          sortColumn={sortColumn}
          sortDirection={sortDirection}
          refreshing={isRefreshing}
          onRefresh={refetch}
          onSort={setSort}
        />
      </View>
    </QueryState>
  );
}
