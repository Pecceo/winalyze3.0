// File: src/modules/team/roster/screens/RosterTabScreen.tsx
// Descrizione: Schermo thin per la tab "Rosa" del team: delega a hook e componenti del modulo.
// Responsabilità: Validare props, orchestrare header/filtri e lista.
// Utilizzo: <RosterTabScreen teamId={id} header={<CustomHeader />} />

// Import librerie di base
import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isTeamRosterEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';
import { useTeamPerfOpen } from '@/modules/team/performance/useTeamPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { FiltersChips } from '../components/FiltersChips';
import { LoadingState } from '../components/LoadingState';
import { RosterCard } from '../components/RosterCard';
import { RosterList } from '../components/RosterList';
import { RosterSummary } from '../components/RosterSummary';
import { useRoster } from '../hooks/useRoster';
import { registerTeamRosterI18n, tr } from '../i18n/register';

type Props = {
  teamId: string;
  teamData?: unknown;
  header?: React.ReactElement | null;
  competitionScope?: TeamCompetitionScope;
};

// Nome e ruolo: RosterTabScreen — orchestratore thin della tab roster.
// Quando viene usata: nella route tab del team.
// Note tecniche: controlla flag feature e renderizza stati (loading/error/empty/data).
export function RosterTabScreen({ teamId, header, competitionScope }: Props) {
  registerTeamRosterI18n();
  const theme = useAppTheme();
  const enabled = isTeamRosterEnabled();
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      paddingBottom: theme.spacing['6xl'],
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
    },
    listHeader: { marginBottom: theme.spacing.sm },
    root: { backgroundColor: theme.colors.transparent, flex: 1 },
    safeArea: { flex: 1 },
  });

  // Effetti
  useEffect(() => {
    if (!enabled) track('Team.Roster.Disabled');
  }, [enabled]);

  const { data, rawData, coach, isLoading, isError, roleFilter, setRole, refetch } = useRoster(
    teamId,
    competitionScope,
  );
  const rosterPerf = useMemo(() => {
    const playersCount = data?.length ?? 0;
    const rawPlayersCount = rawData?.length ?? 0;
    const status = !enabled
      ? 'disabled'
      : isError
        ? 'error'
        : rawPlayersCount === 0
          ? 'empty'
          : 'success';

    return {
      metrics: {
        coachCount: coach ? 1 : 0,
        roleFilter,
        rosterRowsCount: rawPlayersCount,
        visiblePlayersCount: playersCount,
      },
      status,
    } as const;
  }, [coach, data?.length, enabled, isError, rawData?.length, roleFilter]);

  useTeamPerfOpen({
    analyticsEvent: 'Team.Roster.Perf.Open',
    loading: enabled ? isLoading : false,
    metrics: rosterPerf.metrics,
    scope: 'team.roster',
    status: rosterPerf.status,
  });

  if (!enabled) {
    return (
      <View style={styles.root} testID="screen.team.roster.disabled">
        <SafeAreaView style={styles.safeArea} edges={['bottom']}>
          <View style={styles.container}>
            <AppEmptyState
              title={tr('empty', 'Nessun giocatore disponibile')}
              testID="team.roster.disabled.empty"
            />
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const showGrouped = roleFilter === 'ALL';
  const hasCoach = !!coach;
  const showCoach = roleFilter === 'ALL' && hasCoach;
  const hasPlayers = (data?.length ?? 0) > 0;
  const noResults =
    !isLoading && !isError && (rawData?.length ?? 0) > 0 && !hasPlayers && !hasCoach;
  const isEmpty = noResults || (!hasPlayers && !hasCoach);

  const showSummary = (rawData?.length ?? 0) > 0;
  const showFilters = (rawData?.length ?? 0) > 0;
  const listHeader =
    header || showSummary || showFilters || showCoach ? (
      <View style={styles.listHeader}>
        {header ?? null}
        {showSummary ? <RosterSummary players={rawData ?? []} /> : null}
        {showFilters ? <FiltersChips value={roleFilter} onChange={setRole} /> : null}
        {showCoach && coach ? <RosterCard player={coach} pressable={false} /> : null}
      </View>
    ) : undefined;

  // Render JSX
  return (
    <View style={styles.root} testID="screen.team.roster">
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <View style={styles.container}>
          <QueryState
            isLoading={isLoading}
            error={isError ? new Error('roster.load') : null}
            isEmpty={isEmpty}
            renderLoading={() => (
              <View testID="screen.team.roster.loading">
                <LoadingState />
              </View>
            )}
            renderError={() => (
              <AppErrorState
                title={tr('error.generic', 'Si è verificato un errore')}
                onRetry={refetch}
                retryLabel={tr('retry', 'Riprova')}
                retryTestID="team.roster.error.retry"
                testID="screen.team.roster.error"
              />
            )}
            renderEmpty={() => (
              <AppEmptyState
                title={tr('empty', 'Nessun giocatore disponibile')}
                testID="screen.team.roster.empty"
              />
            )}
          >
            <RosterList data={data ?? []} grouped={showGrouped} header={listHeader} />
          </QueryState>
        </View>
      </SafeAreaView>
    </View>
  );
}
