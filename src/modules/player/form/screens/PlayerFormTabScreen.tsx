// File: src/modules/player/form/screens/PlayerFormTabScreen.tsx
// Scopo: Schermata "Forma" del giocatore, con lista partite stile team-matches e modal stats.

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { track } from '@/core/analytics';
import { isPlayerFormEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';
import { usePlayerPerfOpen } from '@/modules/player/performance/usePlayerPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import {
  FormHeader,
  type PlayerFormAppearanceFilter,
  type PlayerFormLimitOption,
} from '../components/FormHeader';
import { LoadingState } from '../components/LoadingState';
import { MatchesList } from '../components/MatchesList';
import { PlayerMatchStatsModal } from '../components/PlayerMatchStatsModal';
import { usePlayerForm } from '../hooks/usePlayerForm';
import { usePlayerMatchStats } from '../hooks/usePlayerMatchStats';
import { pf, registerPlayerFormI18n } from '../i18n/register';
import type { TPlayerFormMatch } from '../services/schemas';

interface Props {
  playerId: string;
  teamId?: string | number | null | undefined;
  competitionScope?: PlayerCompetitionScope | undefined;
}

const DEFAULT_LIMIT_COUNT: PlayerFormLimitOption = 10;

function buildScopeLabel(competitionScope?: PlayerCompetitionScope) {
  if (!competitionScope || competitionScope.mode === 'all') {
    return pf('scope.all', 'Tutte le competizioni');
  }

  const selected = competitionScope.pairs[0];
  if (!selected) return pf('scope.all', 'Tutte le competizioni');

  if (selected.seasonId) {
    return pf('scope.singleWithSeason', 'Competizione {{leagueId}} · Stagione {{seasonId}}', {
      leagueId: selected.leagueId,
      seasonId: selected.seasonId,
    });
  }

  return pf('scope.single', 'Competizione {{leagueId}}', { leagueId: selected.leagueId });
}

function buildSummary(matches: TPlayerFormMatch[]) {
  const ratings = matches
    .map((match) => match.rating)
    .filter((rating): rating is number => typeof rating === 'number' && Number.isFinite(rating));
  const averageRating =
    ratings.length > 0
      ? ratings.reduce((total, rating) => total + rating, 0) / ratings.length
      : null;

  return {
    averageRating,
    starterCount: matches.filter((match) => match.appearance.status === 'starter').length,
    substituteCount: matches.filter((match) => match.appearance.status === 'substitute').length,
    absentCount: matches.filter((match) => ['bench', 'sidelined'].includes(match.appearance.status))
      .length,
  };
}

function matchesAppearanceFilter(
  match: TPlayerFormMatch,
  appearanceFilter: PlayerFormAppearanceFilter,
) {
  switch (appearanceFilter) {
    case 'played':
      return match.appearance.status === 'starter' || match.appearance.status === 'substitute';
    case 'starter':
      return match.appearance.status === 'starter';
    case 'absent':
      return match.appearance.status === 'bench' || match.appearance.status === 'sidelined';
    case 'all':
    default:
      return true;
  }
}

export function PlayerFormTabScreen({ playerId, teamId, competitionScope }: Props) {
  registerPlayerFormI18n();
  const theme = useAppTheme();
  const [selectedMatch, setSelectedMatch] = useState<TPlayerFormMatch | null>(null);
  const [limitCount, setLimitCount] = useState<PlayerFormLimitOption>(DEFAULT_LIMIT_COUNT);
  const [appearanceFilter, setAppearanceFilter] = useState<PlayerFormAppearanceFilter>('all');
  const featureEnabled = isPlayerFormEnabled();
  const hasTeam = teamId !== null && teamId !== undefined && teamId !== '';
  const queryLimitCount = limitCount === 'all' ? null : limitCount;

  useEffect(() => {
    track('Player.Form.Opened', {
      playerId,
      teamId: teamId ?? null,
      scope: competitionScope?.cacheKey ?? 'all:none',
    });
  }, [competitionScope?.cacheKey, playerId, teamId]);

  useEffect(() => {
    if (!featureEnabled) {
      track('Player.Form.Disabled', { playerId, teamId: teamId ?? null });
    }
  }, [featureEnabled, playerId, teamId]);

  const { data, isLoading, isFetching, isError, error, refetch } = usePlayerForm({
    playerId,
    teamId,
    competitionScope,
    enabled: featureEnabled && hasTeam,
    limitCount: queryLimitCount,
  });

  const matches = data ?? [];
  const visibleMatches = useMemo(
    () => matches.filter((match) => matchesAppearanceFilter(match, appearanceFilter)),
    [appearanceFilter, matches],
  );
  const summary = useMemo(() => buildSummary(matches), [matches]);
  const scopeLabel = useMemo(() => buildScopeLabel(competitionScope), [competitionScope]);

  useEffect(() => {
    if (data) {
      track('Player.Form.Rendered', {
        count: data.length,
        filter: appearanceFilter,
        limitCount,
        visibleCount: visibleMatches.length,
      });
    }
  }, [appearanceFilter, data, limitCount, visibleMatches.length]);

  useEffect(() => {
    if (!featureEnabled || !hasTeam || isLoading || isError || data === undefined) return;
    if (matches.length === 0) {
      track('Player.Form.Fetch.Empty', { playerId, teamId: teamId ?? null });
    }
  }, [data, featureEnabled, hasTeam, isError, isLoading, matches.length, playerId, teamId]);

  const formPerf = useMemo(() => {
    const status =
      !featureEnabled || !hasTeam
        ? 'empty'
        : isError
          ? 'error'
          : matches.length === 0
            ? 'empty'
            : 'success';

    return {
      metrics: {
        formRowsCount: matches.length,
        formVisibleRowsCount: visibleMatches.length,
        hasTeam,
        limitCount,
        scopeKey: competitionScope?.cacheKey ?? 'all:none',
      },
      status,
    } as const;
  }, [
    competitionScope?.cacheKey,
    featureEnabled,
    hasTeam,
    isError,
    limitCount,
    matches.length,
    visibleMatches.length,
  ]);

  usePlayerPerfOpen({
    analyticsEvent: 'Player.Form.Perf.Open',
    loading: hasTeam ? isLoading : false,
    metrics: formPerf.metrics,
    scope: 'player.form',
    status: formPerf.status,
  });

  const statsQuery = usePlayerMatchStats({
    fixtureId: selectedMatch?.id ?? null,
    playerId,
    enabled: featureEnabled && Boolean(selectedMatch),
  });

  const styles = useMemo(
    () => ({
      container: { backgroundColor: theme.colors.transparent, flex: 1 },
    }),
    [theme],
  );

  const handleRefresh = useCallback(() => {
    track('Player.Form.Refresh', { playerId, teamId: teamId ?? null, limitCount });
    void refetch();
  }, [limitCount, playerId, refetch, teamId]);

  const handleLimitChange = useCallback((next: PlayerFormLimitOption) => {
    track('Player.Form.Filter.LimitChanged', { limitCount: next });
    setLimitCount(next);
  }, []);

  const handleAppearanceFilterChange = useCallback((next: PlayerFormAppearanceFilter) => {
    track('Player.Form.Filter.AppearanceChanged', { appearanceFilter: next });
    setAppearanceFilter(next);
  }, []);

  const header = useMemo(
    () => (
      <FormHeader
        scopeLabel={scopeLabel}
        limitCount={limitCount}
        appearanceFilter={appearanceFilter}
        summary={summary}
        refreshing={Boolean(isFetching)}
        onLimitChange={handleLimitChange}
        onFilterChange={handleAppearanceFilterChange}
      />
    ),
    [
      appearanceFilter,
      handleAppearanceFilterChange,
      handleLimitChange,
      isFetching,
      limitCount,
      scopeLabel,
      summary,
    ],
  );

  if (!featureEnabled) {
    return (
      <AppEmptyState
        title={pf('disabled', 'Funzione non disponibile al momento')}
        subtitle={pf(
          'disabledSuggestion',
          'Stiamo lavorando per abilitarla presto. Consulta le FAQ o riprova più tardi.',
        )}
        testID="screen.player.form.disabled"
      />
    );
  }

  if (!hasTeam) {
    return (
      <AppEmptyState
        title={pf('missingTeam', 'Squadra non disponibile')}
        subtitle={pf(
          'missingTeamSuggestion',
          'Assicurati che il giocatore abbia una squadra associata.',
        )}
        testID="screen.player.form.missingTeam"
      />
    );
  }

  return (
    <QueryState
      isLoading={isLoading}
      error={isError ? error : null}
      isEmpty={matches.length === 0}
      renderLoading={() => (
        <View testID="screen.player.form.loading">
          <LoadingState message={pf('loading', 'Caricamento forma...')} />
        </View>
      )}
      renderError={() => (
        <AppErrorState
          title={pf('errorGeneric', 'Impossibile caricare la forma del giocatore')}
          subtitle={error?.message}
          onRetry={handleRefresh}
          retryLabel={pf('actions.retry', 'Riprova')}
          retryTestID="player.form.error.retry"
          debugMessage={error?.message}
          testID="screen.player.form.error"
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={pf('emptyRecent', 'Nessuna partita trovata')}
          subtitle={pf(
            'emptyRecentSuggestion',
            'Suggerimento: prova a selezionare un’altra squadra o riprova più tardi.',
          )}
          testID="screen.player.form.empty"
        />
      )}
    >
      <View style={styles.container} testID="screen.player.form">
        <MatchesList
          matches={visibleMatches}
          teamId={teamId as string | number}
          onMatchPress={(match) => setSelectedMatch(match)}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <AppEmptyState
              title={pf('emptyFilter', 'Nessuna partita per questo filtro')}
              subtitle={pf('emptyFilterSuggestion', 'Mostra tutte le presenze o cambia limite.')}
              actionLabel={pf('filters.all', 'Tutti')}
              onAction={() => setAppearanceFilter('all')}
              testID="screen.player.form.emptyFilter"
            />
          }
        />
        <PlayerMatchStatsModal
          open={Boolean(selectedMatch)}
          match={selectedMatch}
          loading={statsQuery.isLoading || statsQuery.isFetching}
          error={statsQuery.isError ? (statsQuery.error?.message ?? null) : null}
          data={statsQuery.data}
          onRetry={() => {
            track('Player.Form.MatchStats.Retry', {
              fixtureId: selectedMatch?.id ?? null,
              playerId,
            });
            void statsQuery.refetch();
          }}
          onClose={() => setSelectedMatch(null)}
        />
      </View>
    </QueryState>
  );
}
