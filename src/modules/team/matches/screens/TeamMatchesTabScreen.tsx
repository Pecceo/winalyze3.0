// File: src/modules/team/matches/screens/TeamMatchesTabScreen.tsx
// Descrizione: Tab "Partite": sezioni Prossime/Giocate.

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';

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

type MatchSection = {
  key: 'upcoming' | 'played';
  title: string;
  emptyText: string;
  data: TeamMatch[];
};

const byDateAsc = (a: TeamMatch, b: TeamMatch) =>
  new Date(a.date).getTime() - new Date(b.date).getTime();
const byDateDesc = (a: TeamMatch, b: TeamMatch) =>
  new Date(b.date).getTime() - new Date(a.date).getTime();

export function TeamMatchesTabScreen({ teamId, competitionScope }: Props) {
  registerTeamMatchesI18n();
  const theme = useAppTheme();
  const listRef = useRef<SectionList<TeamMatch, MatchSection>>(null);
  const centeredBoundaryKeyRef = useRef<string | null>(null);
  const { matches, loading, error, seasonName, refetch } = useTeamMatches(teamId, competitionScope);

  useEffect(() => {
    if (error) {
      logger.error('TeamMatchesTabScreen: fetch error', { error });
    }
  }, [error]);

  const { sections, nextMatchId } = useMemo(() => {
    const upcoming = matches.filter((match) => match.status !== 'FT').sort(byDateDesc);
    const upcomingByNearest = [...upcoming].sort(byDateAsc);
    const played = matches.filter((match) => match.status === 'FT').sort(byDateDesc);
    const now = Date.now();
    const nextId =
      (
        upcomingByNearest.find((match) => new Date(match.date).getTime() >= now) ??
        upcomingByNearest[0]
      )?.id ?? null;
    const built: MatchSection[] = [
      {
        key: 'upcoming',
        title: tm('sections.upcoming', 'Prossime partite'),
        emptyText: tm('emptyStates.upcoming', 'Nessuna partita in calendario'),
        data: upcoming,
      },
      {
        key: 'played',
        title: tm('sections.played', 'Partite giocate'),
        emptyText: tm('emptyStates.played', 'Non ci sono partite concluse per ora'),
        data: played,
      },
    ];
    return { sections: built, nextMatchId: nextId };
  }, [matches]);
  const upcomingCount = sections[0]?.data.length ?? 0;
  const playedCount = sections[1]?.data.length ?? 0;
  const boundaryKey = `${teamId}:${competitionScope?.cacheKey ?? 'all:none'}:${upcomingCount}:${playedCount}`;

  useEffect(() => {
    if (loading || error || upcomingCount === 0 || playedCount === 0) return undefined;
    if (centeredBoundaryKeyRef.current === boundaryKey) return undefined;
    centeredBoundaryKeyRef.current = boundaryKey;

    const frame = requestAnimationFrame(() => {
      try {
        listRef.current?.scrollToLocation({
          animated: false,
          itemIndex: 0,
          sectionIndex: 1,
          viewPosition: 0.55,
        });
      } catch {
        // La lista puo' non avere ancora misurato tutte le righe al primissimo paint.
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [boundaryKey, error, loading, playedCount, upcomingCount]);

  const matchesPerf = useMemo(() => {
    const status = error ? 'error' : matches.length === 0 ? 'empty' : 'success';
    return {
      metrics: {
        matchesCount: matches.length,
        hasNextMatch: nextMatchId !== null,
        scopeKey: competitionScope?.cacheKey ?? 'all:none',
        seasonName: seasonName ?? null,
      },
      status,
    } as const;
  }, [competitionScope?.cacheKey, error, matches.length, nextMatchId, seasonName]);

  useTeamPerfOpen({
    analyticsEvent: 'Team.Matches.Perf.Open',
    loading,
    metrics: matchesPerf.metrics,
    scope: 'team.matches',
    status: matchesPerf.status,
  });

  const renderMatchItem = useCallback(
    ({ item }: { item: TeamMatch }) => (
      <MatchItem match={item} teamId={teamId} isNext={item.id === nextMatchId} />
    ),
    [nextMatchId, teamId],
  );

  const styles = StyleSheet.create({
    emptyText: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.sm,
      paddingBottom: theme.spacing.sm,
    },
    list: { flex: 1 },
    listContent: { padding: theme.spacing.lg, paddingBottom: theme.spacing['6xl'] },
    sectionHeader: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.8,
      marginBottom: theme.spacing.sm,
      paddingTop: theme.spacing.md,
      textTransform: 'uppercase',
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
      <SectionList
        ref={listRef}
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderMatchItem}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionHeader}>{section.title}</Text>
        )}
        renderSectionFooter={({ section }) =>
          section.data.length === 0 ? (
            <Text style={styles.emptyText}>{section.emptyText}</Text>
          ) : null
        }
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        onScrollToIndexFailed={() => {
          requestAnimationFrame(() => {
            listRef.current?.scrollToLocation({
              animated: false,
              itemIndex: 0,
              sectionIndex: 1,
              viewPosition: 0.55,
            });
          });
        }}
        testID="screen.team.matches"
      />
    </QueryState>
  );
}
