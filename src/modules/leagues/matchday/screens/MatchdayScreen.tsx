// File: src/modules/leagues/matchday/screens/MatchdayScreen.tsx
// Descrizione: Orchestratore della tab "Giornata": toolbar con frecce + griglia giornate,
//   lista partite sempre espansa con quote 1X2 mediane sulle future.
// Responsabilità: Gestire stato UI (round selezionato), invocare hooks di fetch, logging e analytics.
// Utilizzo: import { MatchdayScreen } from '@/src/modules/leagues/matchday/screens/MatchdayScreen';

// Import librerie di base
import { router } from 'expo-router';
import { ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

// Import helper/utilità
import { useAppTheme } from '@/core/theme';
import { useLeaguePerfOpen } from '@/modules/leagues/utils/useLeaguePerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { isFinalStatus } from '@/shared/utils/matchStatus';
import { track } from '@/src/core/analytics';
import { isLeaguesMatchdayEnabled } from '@/src/core/flags';
import { t, useLocale } from '@/src/core/i18n';
import { formatRoundLabel as formatSharedRoundLabel } from '@/src/shared/utils/roundLabels';

// Import componenti/moduli interni
import { LoadingState } from '../components/LoadingState';
import { MatchdayMatches, isLiveStatus } from '../components/MatchdayMatches';
import { RoundGridSheet } from '../components/RoundGridSheet';
import { useLeagueMatchdayReadModel, useMatchdayOdds } from '../hooks/useMatchdayMatches';
import { md, registerMatchdayI18n } from '../i18n/register';
import { formatDayMonth } from '../utils/format';

export interface MatchdayScreenProps {
  leagueId: string;
  seasonId?: number | string | null;
  isDomesticCup?: boolean;
}

export function MatchdayScreen({ leagueId, seasonId, isDomesticCup = false }: MatchdayScreenProps) {
  registerMatchdayI18n();
  const theme = useAppTheme();
  const locale = useLocale();
  const [selectedRound, setSelectedRound] = useState('');
  const [sheetVisible, setSheetVisible] = useState(false);
  const enabled = isLeaguesMatchdayEnabled();
  const arrowSize = Math.round(theme.fontSizes.lg);

  const styles = useMemo(() => {
    const next: {
      arrowButton: ViewStyle;
      arrowButtonDisabled: ViewStyle;
      container: ViewStyle;
      roundButton: ViewStyle;
      roundLabelRow: ViewStyle;
      roundSubtitle: TextStyle;
      roundTitle: TextStyle;
      scrollContent: ViewStyle;
      toolbar: ViewStyle;
    } = {
      arrowButton: {
        alignItems: 'center',
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        height: 36,
        justifyContent: 'center',
        width: 36,
      },
      arrowButtonDisabled: { opacity: 0.4 },
      container: {
        backgroundColor: theme.colors.transparent,
        flex: 1,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.sm,
      },
      roundButton: { alignItems: 'center', flex: 1, minWidth: 0 },
      roundLabelRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.xs,
        justifyContent: 'center',
      },
      roundSubtitle: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        marginTop: 2,
      },
      roundTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.md,
        maxWidth: '90%',
        textAlign: 'center',
      },
      scrollContent: { paddingBottom: theme.spacing['6xl'] },
      toolbar: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.md,
        justifyContent: 'space-between',
        marginBottom: theme.spacing.md,
        marginTop: theme.spacing.xs,
      },
    };

    return next;
  }, [theme]);

  const queryMode = isDomesticCup ? 'domestic_cup' : 'classic';
  const matchdayQ = useLeagueMatchdayReadModel(leagueId, selectedRound, {
    enabled,
    mode: queryMode,
    ...(seasonId !== undefined ? { seasonId } : {}),
  });
  const currentRound =
    selectedRound || matchdayQ.data?.selectedRound || matchdayQ.data?.defaultRound || '';
  const defaultRound = matchdayQ.data?.defaultRound ?? null;
  const rounds = matchdayQ.data?.rounds ?? [];
  const fixtures = matchdayQ.data?.fixtures ?? [];

  const { prevRound, nextRound } = useMemo(() => {
    const validRounds = rounds.filter((round): round is string => typeof round === 'string');
    const idx = validRounds.indexOf(currentRound);
    return {
      prevRound: idx > 0 ? validRounds[idx - 1] : undefined,
      nextRound: idx >= 0 && idx < validRounds.length - 1 ? validRounds[idx + 1] : undefined,
    };
  }, [currentRound, rounds]);

  // Helper per etichetta coerente dei round: se numerico puro, prefissa "Giornata"
  const formatRoundLabel = (round: string) => {
    return formatSharedRoundLabel(round, { isDomesticCup, translate: md });
  };

  const displayedRounds = useMemo(() => {
    return rounds.filter((round): round is string => typeof round === 'string');
  }, [rounds]);

  // Quote 1X2 mediane: solo per le partite non ancora giocate del turno (non bloccante).
  const upcomingFixtureIds = useMemo(
    () =>
      (Array.isArray(fixtures) ? fixtures : [])
        .filter(
          (fixture) =>
            !isFinalStatus((fixture as { status?: string }).status) &&
            !isLiveStatus((fixture as { status?: string }).status),
        )
        .map((fixture) => String((fixture as { id: string | number }).id)),
    [fixtures],
  );
  const oddsQ = useMatchdayOdds(upcomingFixtureIds, { enabled: enabled && !isDomesticCup });

  // Sottotitolo: range date del turno + conteggio partite.
  const roundSubtitle = useMemo(() => {
    const list = Array.isArray(fixtures) ? (fixtures as Array<{ date?: string }>) : [];
    if (list.length === 0) return null;
    const timestamps = list
      .map((fixture) => new Date(fixture.date ?? '').getTime())
      .filter((ms) => Number.isFinite(ms))
      .sort((a, b) => a - b);
    const parts: string[] = [];
    if (timestamps.length > 0) {
      const firstTimestamp = timestamps[0];
      const lastTimestamp = timestamps[timestamps.length - 1];
      if (firstTimestamp !== undefined && lastTimestamp !== undefined) {
        const first = formatDayMonth(new Date(firstTimestamp).toISOString(), locale);
        const last = formatDayMonth(new Date(lastTimestamp).toISOString(), locale);
        if (first && last) parts.push(first === last ? first : `${first} – ${last}`);
      }
    }
    parts.push(md('matchesCount', '{{count}} partite', { count: String(list.length) }));
    return parts.join(' · ');
  }, [fixtures, locale]);

  const matchdayPerf = useMemo(() => {
    const status = !enabled
      ? 'disabled'
      : matchdayQ.error
        ? 'error'
        : !Array.isArray(fixtures) || fixtures.length === 0
          ? 'empty'
          : 'success';

    return {
      metrics: {
        domesticCup: isDomesticCup,
        fixturesCount: fixtures.length,
        roundsCount: displayedRounds.length,
        oddsCount: Object.keys(oddsQ.data ?? {}).length,
      },
      status,
    } as const;
  }, [displayedRounds.length, enabled, fixtures, isDomesticCup, matchdayQ.error, oddsQ.data]);

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Matchday.Perf.Open',
    loading: enabled ? matchdayQ.isLoading : false,
    metrics: matchdayPerf.metrics,
    scope: 'leagues.matchday',
    status: matchdayPerf.status,
  });

  const refreshing = useMemo(() => {
    return Boolean(matchdayQ.isFetching && !matchdayQ.isLoading);
  }, [matchdayQ.isFetching, matchdayQ.isLoading]);

  const onRefresh = async () => {
    await matchdayQ.refetch();
  };

  useEffect(() => {
    if (!isLeaguesMatchdayEnabled()) return;
    track('Leagues.Matchday.Opened', { leagueId, seasonId: seasonId ?? null });
  }, [leagueId, seasonId]);

  // Reset stato locale al cambio lega/stagione
  useEffect(() => {
    setSelectedRound('');
    setSheetVisible(false);
  }, [leagueId, seasonId]);

  if (!enabled) {
    return (
      <AppEmptyState
        title={md('disabled', 'Feature temporaneamente disabilitata')}
        testID="screen.league.matchday.disabled"
      />
    );
  }

  const roundLabel = currentRound
    ? formatRoundLabel(currentRound)
    : isDomesticCup
      ? md('selectRoundCup', 'Seleziona turno')
      : md('selectRound', 'Seleziona giornata');

  return (
    <View style={styles.container} testID="screen.league.matchday">
      <View style={styles.toolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={md('selectRoundPrev', 'Seleziona giornata precedente')}
          accessibilityState={{ disabled: !prevRound }}
          testID="matchday.prevRoundButton"
          disabled={!prevRound}
          onPress={() => {
            if (prevRound) setSelectedRound(prevRound);
          }}
          style={[styles.arrowButton, !prevRound ? styles.arrowButtonDisabled : null]}
        >
          <ChevronLeft
            size={arrowSize}
            color={prevRound ? theme.colors.textPrimary : theme.colors.textMuted}
          />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => setSheetVisible(true)}
          accessibilityLabel={md('selectRound', 'Seleziona giornata')}
          accessibilityHint={md('selectRoundHint', 'Apri la griglia per scegliere la giornata')}
          accessibilityState={{ expanded: sheetVisible }}
          testID="matchday.roundSelector"
          style={styles.roundButton}
        >
          <View style={styles.roundLabelRow}>
            <Text style={styles.roundTitle} numberOfLines={1} ellipsizeMode="tail">
              {roundLabel}
            </Text>
            <ChevronsUpDown
              size={Math.round(theme.fontSizes.sm)}
              color={theme.colors.textSecondary}
            />
          </View>
          {roundSubtitle ? (
            <Text style={styles.roundSubtitle} numberOfLines={1}>
              {roundSubtitle}
            </Text>
          ) : null}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={md('selectRoundNext', 'Seleziona giornata successiva')}
          accessibilityState={{ disabled: !nextRound }}
          testID="matchday.nextRoundButton"
          disabled={!nextRound}
          onPress={() => {
            if (nextRound) setSelectedRound(nextRound);
          }}
          style={[styles.arrowButton, !nextRound ? styles.arrowButtonDisabled : null]}
        >
          <ChevronRight
            size={arrowSize}
            color={nextRound ? theme.colors.textPrimary : theme.colors.textMuted}
          />
        </Pressable>
      </View>

      <RoundGridSheet
        visible={sheetVisible}
        rounds={displayedRounds}
        currentRound={currentRound}
        defaultRound={defaultRound}
        formatRoundLabel={formatRoundLabel}
        onSelect={(round) => {
          setSelectedRound(round);
          setSheetVisible(false);
        }}
        onClose={() => setSheetVisible(false)}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        testID="matchday.scroll"
      >
        <QueryState
          isLoading={matchdayQ.isLoading}
          error={matchdayQ.error ?? null}
          isEmpty={!Array.isArray(fixtures) || fixtures.length === 0}
          renderLoading={() => (
            <View testID="screen.league.matchday.loading">
              <LoadingState />
            </View>
          )}
          renderError={(error) => (
            <AppErrorState
              title={t('common.errorTitle', 'Errore')}
              subtitle={__DEV__ ? ((error as Error)?.message ?? '') : ''}
              onRetry={onRefresh}
              retryLabel={t('common.retry', 'Riprova')}
              debugMessage={__DEV__ ? (error as Error)?.message : undefined}
              testID="screen.league.matchday.error"
              retryTestID="matchday.error.retry"
            />
          )}
          renderEmpty={() => (
            <AppEmptyState
              testID="screen.league.matchday.empty"
              title={
                currentRound
                  ? md('emptyForRound', 'Nessuna partita disponibile per la {{round}}', {
                      round: formatRoundLabel(currentRound),
                    })
                  : md('empty', 'Nessuna partita disponibile per questa giornata')
              }
            />
          )}
        >
          <MatchdayMatches
            matches={fixtures as unknown as import('../components/MatchdayMatches').MatchMini[]}
            groupByDay={!isDomesticCup}
            highlightCompletedFinalWinner={isDomesticCup}
            showDateBeforeTime={isDomesticCup}
            {...(oddsQ.data ? { oddsMap: oddsQ.data } : {})}
            onNavigate={(mid) => {
              track('Leagues.Matchday.Navigate.Match', {
                leagueId,
                matchId: mid,
                seasonId: seasonId ?? null,
              });
              router.push(`/match/${mid}`);
            }}
          />
        </QueryState>
      </ScrollView>
    </View>
  );
}
