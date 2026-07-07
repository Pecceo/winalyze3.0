// File: src/modules/leagues/standings/screens/StandingsScreen.tsx
// Descrizione: Orchestratore della tab "Classifica" per il dominio leagues.
// Responsabilità: Collegare hook di dati, logger/analytics e render table + toggle view.
// Utilizzo: import { StandingsScreen } from '@/src/modules/leagues/standings/screens/StandingsScreen';

// Import librerie di base
import { useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';

// Import helper/utilità
import { useLeaguePerfOpen } from '@/modules/leagues/utils/useLeaguePerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { track } from '@/src/core/analytics';
import { isLeaguesStandingsEnabled } from '@/src/core/flags';
import { t } from '@/src/core/i18n';
import { useAppTheme } from '@/src/core/theme';
// Prefetch Team Overview (per navigazione più rapida dalla classifica)
import { prefetchTeamOverview } from '@/src/modules/team/overview/services/prefetch';
import { FeatureDisabledView } from '@/src/shared/components/FeatureDisabledView';

// Import componenti/moduli interni
import { LoadingState } from '../components/LoadingState';
import { StandingsTable } from '../components/StandingsTable';
import { ViewModeToggle } from '../components/ViewModeToggle';
import { useStandings } from '../hooks/useStandings';
import { registerStandingsI18n, st } from '../i18n/register';

export interface StandingsScreenProps {
  leagueId: string;
  seasonId?: string | number | null;
  onNavigateTeam?: (teamId: string) => void;
}

export function StandingsScreen({ leagueId, seasonId, onNavigateTeam }: StandingsScreenProps) {
  registerStandingsI18n();
  const s = useStandings(leagueId, seasonId);
  const queryClient = useQueryClient();
  const theme = useAppTheme();
  const enabled = isLeaguesStandingsEnabled();
  const styles = useMemo(() => {
    const next: { container: ViewStyle } = {
      container: { backgroundColor: theme.colors.transparent, padding: theme.spacing.lg },
    };
    return next;
  }, [theme]);

  // Calcola una piccola shortlist di team su cui fare prefetch (top N)
  const shortlist = useMemo(() => {
    if (!s.data || s.data.length === 0) return [] as Array<{ id: string; name?: string }>;
    // Nota: con max ~20 squadre, prefetch limitato a 6 mantiene costi bassi e buon impatto UX
    return s.data.slice(0, 6).map((row) => ({ id: row.team_id, name: row.team?.name }));
  }, [s.data]);

  const standingsPerf = useMemo(() => {
    const rowsCount = s.data?.length ?? 0;
    const status = !enabled
      ? 'disabled'
      : s.error
        ? 'error'
        : rowsCount === 0
          ? 'empty'
          : 'success';

    return {
      metrics: {
        prefetchTeamsCount: shortlist.length,
        rowsCount,
        viewMode: s.viewMode,
      },
      status,
    } as const;
  }, [enabled, s.data?.length, s.error, s.viewMode, shortlist.length]);

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Standings.Perf.Open',
    loading: enabled ? s.isLoading : false,
    metrics: standingsPerf.metrics,
    scope: 'leagues.standings',
    status: standingsPerf.status,
  });

  useEffect(() => {
    if (!enabled) return;
    track('Leagues.Standings.Opened', { leagueId, seasonId: seasonId ?? null });
  }, [enabled, leagueId, seasonId]);

  // Prefetch dei dati principali della schermata Team Overview per i primi team in classifica
  useEffect(() => {
    if (!shortlist.length) return;
    shortlist.forEach(({ id, name }) => {
      void prefetchTeamOverview(queryClient, { teamId: id, teamName: name });
    });
  }, [queryClient, shortlist]);

  if (!enabled) {
    return (
      <View style={styles.container} testID="screen.league.standings.disabled">
        <FeatureDisabledView
          title={st('disabled.title', 'Classifica non disponibile')}
          description={st('disabled.description', 'La classifica è temporaneamente disabilitata.')}
        />
      </View>
    );
  }

  return (
    <QueryState
      isLoading={s.isLoading}
      error={s.error ?? null}
      isEmpty={!s.data || s.data.length === 0}
      renderLoading={() => (
        <View style={styles.container} testID="screen.league.standings.loading">
          <LoadingState />
        </View>
      )}
      renderError={(error) => (
        <View style={styles.container} testID="screen.league.standings.error">
          <AppErrorState
            title={t('common.errorTitle', 'Errore')}
            subtitle={
              typeof error === 'string'
                ? error
                : (s.error ?? t('common.error', 'Si è verificato un errore'))
            }
            onRetry={() => s.refetch()}
            retryLabel={t('common.retry', 'Riprova')}
            debugMessage={typeof error === 'string' ? error : undefined}
            retryTestID="standings.error.retry"
          />
        </View>
      )}
      renderEmpty={() => (
        <View style={styles.container} testID="screen.league.standings.empty">
          <AppEmptyState title={st('empty', 'Nessun dato disponibile')} />
        </View>
      )}
    >
      <View style={styles.container} testID="screen.league.standings">
        <ViewModeToggle mode={s.viewMode} onChange={s.setViewMode} />
        <StandingsTable
          data={s.data}
          sortColumn={s.sortColumn}
          sortDirection={s.sortDirection}
          onSort={s.setSort}
          viewMode={s.viewMode}
          onRowPress={(tid) => {
            if (tid) {
              const row = s.data.find((r) => r.team_id === tid);
              const teamName = row?.team?.name;
              void prefetchTeamOverview(queryClient, {
                teamId: tid,
                teamName,
                force: true,
                cooldownMs: 0,
              });
            }
            track('Leagues.Standings.Navigate.Team', {
              leagueId,
              seasonId: seasonId ?? null,
              teamId: tid,
            });
            onNavigateTeam?.(tid);
          }}
        />
      </View>
    </QueryState>
  );
}
