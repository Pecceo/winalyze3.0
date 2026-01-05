// File: src/modules/leagues/referee/screens/RefereeScreen.tsx
// Descrizione: Screen orchestratore per la tab "Arbitri" nel dominio leagues.
// Responsabilità: Gestire kill-switch, stati loading/empty/error, tracking e navigazione al dettaglio arbitro.
// Utilizzo: montato dalla route app/league/[id]/referee.

// Import librerie di base
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isLeaguesOfficialsEnabled } from '@/core/flags';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { LeagueAveragesCard } from '../components/LeagueAveragesCard';
import { LoadingState } from '../components/LoadingState';
import { RefereeTable } from '../components/RefereeTable';
import { refereeTokens as tokens } from '../constants/tokens';
import { useReferees } from '../hooks/useReferees';
import { registerRefereeI18n, rf } from '../i18n/register';

export type RefereeScreenProps = {
  leagueId: string;
};

export function RefereeScreen({ leagueId }: RefereeScreenProps) {
  const router = useRouter();
  registerRefereeI18n();
  const {
    sortedReferees,
    averages,
    sortColumn,
    sortDirection,
    setSort,
    isLoading,
    isRefreshing,
    errorMessage,
    emptyMessage,
    refetch,
  } = useReferees(leagueId);

  useEffect(() => {
    track('Leagues.Referee.Opened', { leagueId });
  }, [leagueId]);

  if (!isLeaguesOfficialsEnabled()) {
    return (
      <View style={ui.disabledCard}>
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
      renderLoading={() => <LoadingState />}
      renderError={(error) => (
        <AppErrorState
          title={rf('error', 'Si è verificato un errore')}
          subtitle={typeof error === 'string' ? error : errorMessage ?? ''}
          onRetry={refetch}
          retryLabel={rf('retry', 'Riprova')}
          debugMessage={typeof error === 'string' ? error : undefined}
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={
            emptyMessage ?? rf('empty', 'Nessun arbitro disponibile')
          }
        />
      )}
    >
      <View style={ui.container}>
        <LeagueAveragesCard averages={averages} />
        <RefereeTable
          referees={sortedReferees}
          sortColumn={sortColumn}
          sortDirection={sortDirection}
          refreshing={isRefreshing}
          onRefresh={refetch}
          onSort={setSort}
          onPressReferee={(id) => {
            track('Leagues.Referee.Navigate.Referee', { leagueId, refereeId: id });
            router.push(`/referee/${id}`);
          }}
        />
      </View>
    </QueryState>
  );
}

const ui = StyleSheet.create({
  container: { flex: 1, padding: tokens.spacing.lg, backgroundColor: 'transparent' },
  disabledCard: {
    alignItems: 'center',
    padding: tokens.spacing.lg,
    backgroundColor: 'transparent',
  },
  disabledText: { color: tokens.colors.textMuted },
});
