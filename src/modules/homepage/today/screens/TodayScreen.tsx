// File: src/modules/homepage/today/screens/TodayScreen.tsx
// Descrizione: Schermata principale della tab "Today" (ex "Matches") nella homepage.
// Responsabilità: Orchestrare la UI della lista partite di oggi.
// Utilizzo: Invocata dal route file app/homepage/today/index.tsx.

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const SafeAreaViewWithStyle = SafeAreaView as unknown as React.ComponentType<
  React.ComponentProps<typeof SafeAreaView> & {
    style?: React.ComponentProps<typeof View>['style'];
  }
>;

import { track } from '@/core/analytics';
import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { Text as AppText, useAppTheme } from '@/core/theme';
import { getMatchStatistics } from '@/modules/match/completed/statistics/services/getMatchStatistics';
import { queryKeys as completedStatsKeys } from '@/modules/match/completed/statistics/services/queryKeys';
import { getAnalysisMatches } from '@/modules/match/upcoming/analysis/services/getAnalysisMatches';
import { analysisFixturesKey } from '@/modules/match/upcoming/analysis/services/queryKeys';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { LeagueHeader } from '../components/LeagueHeader';
import { LoadingState } from '../components/LoadingState';
import { MatchCard } from '../components/MatchCard';
import { SCOPE } from '../constants';
import { useCollapsibleSections } from '../hooks/useCollapsibleSections';
import { useTodayMatches } from '../hooks/useTodayMatches';
import { ht, registerHomepageTodayI18n } from '../i18n/register';
import type { Match } from '../services/schemas';
import { getTodayRangeUTC } from '../utils/dateRange';
import { groupBy } from '../utils/groupBy';
import { profileGrouping } from '../utils/profile';

function useDateRangeToday() {
  const { from, to } = getTodayRangeUTC();
  return { from, to };
}

export function TodayScreen() {
  registerHomepageTodayI18n();
  const theme = useAppTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { from, to } = useDateRangeToday();
  const showDevInfo = __DEV__ && process.env.NODE_ENV !== 'test';
  const q = useTodayMatches(from, to, true);
  const { isCollapsed, toggleSection } = useCollapsibleSections();
  const [seenLeagues, setSeenLeagues] = useState<Set<string>>(new Set());
  const [seenMatchByLeague, setSeenMatchByLeague] = useState<Set<string>>(new Set());
  const [seenFirstInteraction, setSeenFirstInteraction] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const perfLoggedRef = useRef(false);
  const perfStartRef = useRef<number>(
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now(),
  );
  let queryClientU: ReturnType<typeof useQueryClient> | null = null;
  try {
    queryClientU = useQueryClient();
  } catch {
    queryClientU = null;
  }
  const prefetchFn = queryClientU?.prefetchQuery?.bind(queryClientU);
  const styles = useMemo(() => {
    const next: {
      content: ViewStyle;
      contentContainer: ViewStyle;
      safeArea: ViewStyle;
      section: ViewStyle;
      simpleHeader: ViewStyle;
      stateContainer: ViewStyle;
    } = {
      content: {
        backgroundColor: theme.colors.transparent,
        flex: 1,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.lg,
      },
      contentContainer: { paddingBottom: theme.spacing['9xl'] + insets.bottom },
      safeArea: { backgroundColor: theme.colors.transparent, flex: 1 },
      section: { marginBottom: theme.spacing.lg },
      simpleHeader: {
        paddingBottom: theme.spacing.md,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing['2xl'],
      },
      stateContainer: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        minHeight: 300,
      },
    };

    return next;
  }, [theme, insets.bottom]);

  useEffect(() => {
    track(`${SCOPE}.Opened`);
  }, []);

  const grouped = useMemo(() => {
    const t0 = Date.now();
    const matchesSafe: Match[] = Array.isArray(q.data) ? q.data : [];
    const g = groupBy(matchesSafe, (m) => m.league?.id ?? 'unknown');
    const ms = Date.now() - t0;
    if (__DEV__ && process.env.NODE_ENV !== 'test') {
      logger.info(`${SCOPE}.Grouping`, {
        matches: matchesSafe.length,
        leagues: Object.keys(g).length,
        ms,
      });
    }
    return g;
  }, [q.data]);

  useEffect(() => {
    if (!showDevInfo) return;
    const matchesSafe: Match[] = Array.isArray(q.data) ? q.data : [];
    if (matchesSafe.length === 0) return;
    const prof = profileGrouping(matchesSafe, 3);
    logger.info(`${SCOPE}.GroupingProfile`, prof);
  }, [showDevInfo, q.data]);

  const sortedEntries = useMemo(() => {
    const entries = Object.entries(grouped);
    return (
      entries
        .map(([leagueId, matches]) => {
          const sortedMatches = [...matches].sort((a, b) => {
            const da = a.date ? Date.parse(a.date) : 0;
            const db = b.date ? Date.parse(b.date) : 0;
            return da - db; // cronologico dentro la lega
          });
          const firstTs = sortedMatches[0]?.date
            ? Date.parse(sortedMatches[0].date!)
            : Number.MAX_SAFE_INTEGER;
          return { leagueId, firstTs, matches: sortedMatches };
        })
        // Ordinamento leghe per primo kickoff (parità: id) per mantenere UX precedente
        .sort((a, b) =>
          a.firstTs === b.firstTs ? a.leagueId.localeCompare(b.leagueId) : a.firstTs - b.firstTs,
        )
    );
  }, [grouped]);

  useEffect(() => {
    if (q.loading || perfLoggedRef.current) return;

    perfLoggedRef.current = true;
    const now =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    const matchesCount = Array.isArray(q.data) ? q.data.length : 0;
    const leaguesCount = sortedEntries.length;
    const status = q.error ? 'error' : leaguesCount === 0 ? 'empty' : 'success';
    const openMs = now - perfStartRef.current;

    logger.info('homepage.today', 'perf:open', {
      openMs,
      matchesCount,
      leaguesCount,
      status,
    });
    logger.info(
      'homepage.today',
      `perf:open:summary openMs=${Math.round(openMs)} matchesCount=${matchesCount} leaguesCount=${leaguesCount} status=${status}`,
    );
    track('Homepage.Today.Perf.Open', {
      openMs,
      matchesCount,
      leaguesCount,
      status,
    });
  }, [q.loading, q.data, q.error, sortedEntries]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      track(`${SCOPE}.Refresh.Start`);
      await q.refresh();
      track(`${SCOPE}.Refresh.Success`);
    } finally {
      setRefreshing(false);
    }
  }, [q]);

  const prefetchMatch = useCallback(
    (m: Match) => {
      if (!seenFirstInteraction) {
        setSeenFirstInteraction(true);
        track(`${SCOPE}.FirstInteraction`, { type: 'prefetch', matchId: m.id });
      }
      if (m.status === 'FT' || m.status === 'LIVE') {
        const key = completedStatsKeys.matchCompletedStatistics(m.id);
        track(`${SCOPE}.Prefetch.Enqueued`, { kind: 'completed_stats', matchId: m.id });
        prefetchFn?.({
          queryKey: key,
          queryFn: () => getMatchStatistics(m.id),
          staleTime: 60_000,
        });
        return;
      }
      const homeId = m.home_team?.id;
      const awayId = m.away_team?.id;
      const leagueId = m.league?.id;
      if (!homeId || !awayId || !leagueId) return;
      const key = analysisFixturesKey(leagueId, homeId, awayId);
      track(`${SCOPE}.Prefetch.Enqueued`, { kind: 'prematch_analysis', leagueId, homeId, awayId });
      prefetchFn?.({
        queryKey: key,
        queryFn: () => getAnalysisMatches({ leagueId, homeTeamId: homeId, awayTeamId: awayId }),
        staleTime: 60_000,
      });
    },
    [prefetchFn, seenFirstInteraction],
  );

  return (
    <SafeAreaViewWithStyle edges={['top']} style={styles.safeArea} testID="screen.home.today">
      <View style={styles.simpleHeader}>
        <AppText variant="sectionTitle">{ht('header.title', 'In Programma Oggi')}</AppText>
      </View>
      <QueryState
        isLoading={q.loading}
        error={q.error ?? null}
        isEmpty={sortedEntries.length === 0}
        renderLoading={() => <LoadingState />}
        renderError={(error) => (
          <View style={styles.stateContainer}>
            <AppErrorState
              title={t('common.errorTitle', 'Errore')}
              subtitle={getTodayErrorMessage(error)}
              onRetry={() => {
                track(`${SCOPE}.Retry`);
                onRefresh();
              }}
              retryLabel={t('common.retry', 'Riprova')}
              debugMessage={getDebugMessage(error)}
              accessibilityLabel={ht('error.accessibility', 'Errore caricamento partite')}
              testID="matches-error"
            />
          </View>
        )}
        renderEmpty={() => (
          <View style={styles.stateContainer}>
            <AppEmptyState
              title={ht('empty.title', 'Nessuna partita prevista per oggi')}
              accessibilityLabel={ht('empty.accessibility', 'Nessuna partita disponibile')}
              testID="matches-empty"
            />
          </View>
        )}
      >
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          onScroll={() => {
            if (!scrolled) {
              setScrolled(true);
              track(`${SCOPE}.List.Scrolled`);
            }
          }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          testID="today-scroll"
        >
          {sortedEntries.map(({ leagueId, matches }, idx) => {
            const league = matches[0]?.league ?? null;
            return (
              <View
                key={leagueId}
                style={styles.section}
                testID={`section-${leagueId}`}
                onLayout={() => {
                  if (!seenLeagues.has(leagueId)) {
                    setSeenLeagues((prev) => {
                      const next = new Set(prev);
                      next.add(leagueId);
                      return next;
                    });
                    track(`${SCOPE}.League.Impression`, { leagueId, index: idx });
                  }
                }}
              >
                <LeagueHeader
                  league={league}
                  isCollapsed={isCollapsed(leagueId)}
                  onToggle={() => {
                    if (!seenFirstInteraction) {
                      setSeenFirstInteraction(true);
                      track(`${SCOPE}.FirstInteraction`, { type: 'toggle_league', leagueId });
                    }
                    const nextCollapsed = !isCollapsed(leagueId);
                    track(`${SCOPE}.ToggleLeague`, {
                      leagueId,
                      collapsed: nextCollapsed,
                      index: idx,
                    });
                    toggleSection(leagueId);
                  }}
                  accessibilityLabel={`${ht('league.section', 'Sezione lega')}: ${
                    league?.name ?? ht('league.unknown', 'Campionato')
                  } ${
                    isCollapsed(leagueId)
                      ? t('common.collapsed', 'chiusa')
                      : t('common.expanded', 'aperta')
                  }`}
                  testID={`league-header-${leagueId}`}
                />
                {!isCollapsed(leagueId) && (
                  <View>
                    {matches.map((m, mi) => (
                      <View
                        key={m.id}
                        onLayout={() => {
                          if (mi === 0 && !seenMatchByLeague.has(leagueId)) {
                            setSeenMatchByLeague((prev) => {
                              const next = new Set(prev);
                              next.add(leagueId);
                              return next;
                            });
                            track(`${SCOPE}.Match.Impression`, {
                              matchId: m.id,
                              leagueId,
                              index: mi,
                              sectionIndex: idx,
                            });
                          }
                        }}
                      >
                        <MatchCard
                          match={m}
                          onPress={() => {
                            if (!seenFirstInteraction) {
                              setSeenFirstInteraction(true);
                              track(`${SCOPE}.FirstInteraction`, {
                                type: 'navigate',
                                matchId: m.id,
                              });
                            }
                            logger.info(SCOPE, 'navigate:match', { id: m.id });
                            track(`${SCOPE}.Navigate`, {
                              matchId: m.id,
                              leagueId,
                              index: mi,
                              sectionIndex: idx,
                            });
                            router.push(`/match/${m.id}`);
                          }}
                          onPressIn={() => prefetchMatch(m)}
                          accessibilityLabel={`${ht('card.accessibility', 'Partita')}: ${
                            m.home_team?.name ?? t('common.unknown', 'Sconosciuto')
                          } - ${m.away_team?.name ?? t('common.unknown', 'Sconosciuto')}`}
                          testID={`match-card-${m.id}`}
                        />
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>
      </QueryState>
    </SafeAreaViewWithStyle>
  );
}

function getTodayErrorMessage(error: unknown): string {
  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    return t('common.error.generic', 'Si è verificato un errore. Riprova.');
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return t('common.error.generic', 'Si è verificato un errore. Riprova.');
}

function getDebugMessage(error: unknown): string | undefined {
  if (process.env.NODE_ENV === 'production') return undefined;
  return error instanceof Error ? error.message : undefined;
}
