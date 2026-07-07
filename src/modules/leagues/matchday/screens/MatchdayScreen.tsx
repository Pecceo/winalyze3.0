// File: src/modules/leagues/matchday/screens/MatchdayScreen.tsx
// Descrizione: Orchestratore della tab "Giornata" per il dominio leagues.
// Responsabilità: Gestire stato UI (round selezionato), invocare hooks di fetch, logging e analytics.
// Utilizzo: import { MatchdayScreen } from '@/src/modules/leagues/matchday/screens/MatchdayScreen';

// Import librerie di base
import { router } from 'expo-router';
import { ChevronDown, Minus, Plus } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import helper/utilità
import { useAppTheme } from '@/core/theme';
import { useLeaguePerfOpen } from '@/modules/leagues/utils/useLeaguePerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { track } from '@/src/core/analytics';
import { isLeaguesMatchdayEnabled } from '@/src/core/flags';
import { t } from '@/src/core/i18n';
import { formatRoundLabel as formatSharedRoundLabel } from '@/src/shared/utils/roundLabels';

// Import componenti/moduli interni
import { LoadingState } from '../components/LoadingState';
import { MatchdayMatches } from '../components/MatchdayMatches';
import {
  MATCHDAY_DROPDOWN_MAX_HEIGHT,
  MATCHDAY_DROPDOWN_TOP,
  MATCHDAY_DROPDOWN_WIDTH,
} from '../constants/layout';
import { useLeagueMatchdayReadModel } from '../hooks/useMatchdayMatches';
import { md, registerMatchdayI18n } from '../i18n/register';

export interface MatchdayScreenProps {
  leagueId: string;
  seasonId?: number | string | null;
  isDomesticCup?: boolean;
}

export function MatchdayScreen({ leagueId, seasonId, isDomesticCup = false }: MatchdayScreenProps) {
  registerMatchdayI18n();
  const theme = useAppTheme();
  const [selectedRound, setSelectedRound] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const enabled = isLeaguesMatchdayEnabled();
  const iconSize = Math.round(theme.fontSizes.lg);

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      dropdown: ViewStyle;
      dropdownOverlay: ViewStyle;
      dropdownItem: ViewStyle;
      dropdownItemText: TextStyle;
      dropdownItemTextSelected: TextStyle;
      dropdownScroll: ViewStyle;
      roundLabelRow: ViewStyle;
      roundLabelText: TextStyle;
      roundButton: ViewStyle;
      scrollContent: ViewStyle;
      tabButton: ViewStyle;
      tabButtonDisabled: ViewStyle;
      tabLabel: TextStyle;
      tabLabelActive: TextStyle;
      toolbar: ViewStyle;
    } = {
      container: {
        backgroundColor: theme.colors.transparent,
        flex: 1,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.sm,
      },
      dropdown: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.sm,
        borderWidth: StyleSheet.hairlineWidth,
        elevation: 4,
        left: theme.spacing.lg,
        maxHeight: MATCHDAY_DROPDOWN_MAX_HEIGHT,
        position: 'absolute',
        top: MATCHDAY_DROPDOWN_TOP,
        width: MATCHDAY_DROPDOWN_WIDTH,
        zIndex: 10,
      },
      dropdownOverlay: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 20,
      },
      dropdownItem: { paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm },
      dropdownItemText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      dropdownItemTextSelected: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
      },
      dropdownScroll: { maxHeight: MATCHDAY_DROPDOWN_MAX_HEIGHT },
      roundLabelRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.xs,
        justifyContent: 'center',
      },
      roundLabelText: { flexShrink: 1, textAlign: 'center' },
      roundButton: {
        flex: 2,
        minWidth: MATCHDAY_DROPDOWN_WIDTH,
      },
      scrollContent: { paddingBottom: theme.spacing['6xl'] },
      tabButton: {
        alignItems: 'center',
        flex: 1,
        paddingBottom: theme.spacing.xs,
        paddingTop: theme.spacing.sm,
      },
      tabButtonDisabled: { opacity: 0.6 },
      tabLabel: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        letterSpacing: 0.6,
        textTransform: 'uppercase',
      },
      tabLabelActive: { color: theme.colors.textPrimary },
      toolbar: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.lg,
        justifyContent: 'center',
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

  // Lista round da mostrare nel dropdown: mantiene l'ordine naturale.
  const displayedRounds = useMemo(() => {
    return rounds.filter((round): round is string => typeof round === 'string');
  }, [rounds]);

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
      },
      status,
    } as const;
  }, [displayedRounds.length, enabled, fixtures, isDomesticCup, matchdayQ.error]);

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Matchday.Perf.Open',
    loading: enabled ? matchdayQ.isLoading : false,
    metrics: matchdayPerf.metrics,
    scope: 'leagues.matchday',
    status: matchdayPerf.status,
  });

  // Stato di refreshing: fetching in corso ma non primo loading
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
    setShowDropdown(false);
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
          style={[styles.tabButton, !prevRound ? styles.tabButtonDisabled : null]}
        >
          <Minus
            size={iconSize}
            color={prevRound ? theme.colors.textPrimary : theme.colors.textMuted}
          />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => setShowDropdown((s) => !s)}
          accessibilityLabel={md('selectRound', 'Seleziona giornata')}
          accessibilityHint={md(
            'selectRoundHint',
            'Apri il menu a tendina per scegliere la giornata',
          )}
          accessibilityState={{ expanded: showDropdown }}
          testID="matchday.roundSelector"
          style={[styles.tabButton, styles.roundButton]}
        >
          <View style={styles.roundLabelRow}>
            <Text
              style={[styles.tabLabel, styles.tabLabelActive, styles.roundLabelText]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {roundLabel}
            </Text>
            <ChevronDown size={iconSize} color={theme.colors.textPrimary} />
          </View>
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
          style={[styles.tabButton, !nextRound ? styles.tabButtonDisabled : null]}
        >
          <Plus
            size={iconSize}
            color={nextRound ? theme.colors.textPrimary : theme.colors.textMuted}
          />
        </Pressable>
      </View>

      {showDropdown && matchdayQ.data && (
        <View style={styles.dropdownOverlay} pointerEvents="box-none">
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityRole="button"
            accessibilityLabel={t('common.close', 'Chiudi')}
            testID="matchday.roundOverlay"
            onPress={() => setShowDropdown(false)}
          />
          <View style={styles.dropdown}>
            <ScrollView
              style={styles.dropdownScroll}
              testID="matchday.roundDropdown"
              accessibilityRole="menu"
              accessibilityLabel={md('roundMenu', 'Menu delle giornate')}
            >
              {displayedRounds.map((round: string) => (
                <TouchableRipple
                  key={round}
                  style={styles.dropdownItem}
                  onPress={() => {
                    setSelectedRound(round);
                    setShowDropdown(false);
                  }}
                  accessibilityRole="menuitem"
                  accessibilityLabel={md('selectRoundItem', 'Seleziona {{round}}', { round })}
                  accessibilityState={{ selected: currentRound === round }}
                  testID={`matchday.roundOption.${round}`}
                >
                  <Text
                    style={
                      currentRound === round
                        ? styles.dropdownItemTextSelected
                        : styles.dropdownItemText
                    }
                  >
                    {formatRoundLabel(round)}
                  </Text>
                </TouchableRipple>
              ))}
            </ScrollView>
          </View>
        </View>
      )}

      <ScrollView
        // Evita che il dropdown venga tagliato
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
