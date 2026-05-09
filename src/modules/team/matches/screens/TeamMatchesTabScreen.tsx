// File: src/modules/team/matches/screens/TeamMatchesTabScreen.tsx
// Descrizione: Schermo sottile per la tab "Partite" con elenco completo della stagione.

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';
import { useTeamPerfOpen } from '@/modules/team/performance/useTeamPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { LoadingState } from '../components/LoadingState';
import { MatchItem } from '../components/MatchItem';
import { useTeamMatches } from '../hooks/useTeamMatches';
import { registerTeamMatchesI18n, tm } from '../i18n/register';
import type { TeamMatch } from '../types';

type Props = {
  teamId: string;
  competitionScope?: TeamCompetitionScope;
};

function sortMatchesDesc(matches: TeamMatch[]) {
  return [...matches].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

function findNextMatchIndex(matches: TeamMatch[]) {
  if (!matches.length) return -1;
  const now = Date.now();
  let index = -1;
  let closest = Number.POSITIVE_INFINITY;

  matches.forEach((match, idx) => {
    const ts = new Date(match.date).getTime();
    if (!Number.isFinite(ts)) return;
    if (ts >= now && ts < closest) {
      closest = ts;
      index = idx;
    }
  });

  return index === -1 ? 0 : index;
}

export function TeamMatchesTabScreen({ teamId, competitionScope }: Props) {
  registerTeamMatchesI18n();
  const theme = useAppTheme();
  const { matches, loading, error, seasonName, refetch } = useTeamMatches(teamId, competitionScope);
  const listRef = useRef<FlatList<TeamMatch>>(null);
  const hasCenteredRef = useRef(false);

  useEffect(() => {
    if (error) {
      logger.error('TeamMatchesTabScreen: fetch error', { error });
    }
  }, [error]);

  const sortedMatches = useMemo(() => sortMatchesDesc(matches), [matches]);
  const nextMatchIndex = useMemo(() => findNextMatchIndex(sortedMatches), [sortedMatches]);
  const matchesPerf = useMemo(() => {
    const status = error ? 'error' : sortedMatches.length === 0 ? 'empty' : 'success';

    return {
      metrics: {
        matchesCount: sortedMatches.length,
        nextMatchIndex,
        scopeKey: competitionScope?.cacheKey ?? 'all:none',
        seasonName: seasonName ?? null,
      },
      status,
    } as const;
  }, [competitionScope?.cacheKey, error, nextMatchIndex, seasonName, sortedMatches.length]);

  useTeamPerfOpen({
    analyticsEvent: 'Team.Matches.Perf.Open',
    loading,
    metrics: matchesPerf.metrics,
    scope: 'team.matches',
    status: matchesPerf.status,
  });

  const handleScrollToIndexFailed = useCallback(
    (info: { index: number; averageItemLength: number }) => {
      const offset = info.averageItemLength * info.index;
      listRef.current?.scrollToOffset({ offset, animated: false });
      setTimeout(() => {
        listRef.current?.scrollToIndex({ index: info.index, animated: false, viewPosition: 0.5 });
      }, 50);
    },
    [],
  );

  useEffect(() => {
    if (!sortedMatches.length || nextMatchIndex < 0 || hasCenteredRef.current) return;
    hasCenteredRef.current = true;
    const timeout = setTimeout(() => {
      listRef.current?.scrollToIndex({
        index: nextMatchIndex,
        animated: false,
        viewPosition: 0.5,
      });
    }, 0);
    return () => clearTimeout(timeout);
  }, [sortedMatches.length, nextMatchIndex]);

  const styles = StyleSheet.create({
    list: { flex: 1 },
    listContent: {
      padding: theme.spacing.lg,
      paddingBottom: theme.spacing['6xl'],
    },
    seasonBadge: {
      alignSelf: 'flex-start',
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.sm,
      marginBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    seasonText: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.sm,
      fontWeight: '600',
    },
  });

  return (
    <QueryState
      isLoading={loading}
      error={error ?? null}
      isEmpty={!matches.length}
      renderLoading={() => (
        <View testID="screen.team.matches.loading">
          <LoadingState message={tm('loading', 'Caricamento partite...')} />
        </View>
      )}
      renderError={() => (
        <AppErrorState
          title={tm('error.generic', 'Errore nel caricamento delle partite')}
          onRetry={refetch}
          retryLabel={tm('error.retry', 'Riprova')}
          retryTestID="team.matches.error.retry"
          testID="screen.team.matches.error"
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={tm('empty', 'Non ci sono partite per questa stagione')}
          testID="screen.team.matches.empty"
        />
      )}
    >
      <FlatList
        ref={listRef}
        data={sortedMatches}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <MatchItem match={item} teamId={teamId} />}
        showsVerticalScrollIndicator={false}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        nestedScrollEnabled
        onScrollToIndexFailed={handleScrollToIndexFailed}
        testID="screen.team.matches"
        ListHeaderComponent={
          seasonName ? (
            <View style={styles.seasonBadge}>
              <Text style={styles.seasonText}>
                {tm('season', 'Stagione')} {seasonName}
              </Text>
            </View>
          ) : null
        }
      />
    </QueryState>
  );
}
