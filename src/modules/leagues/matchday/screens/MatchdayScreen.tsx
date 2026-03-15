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
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { track } from '@/src/core/analytics';
import { isLeaguesMatchdayEnabled } from '@/src/core/flags';
import { t } from '@/src/core/i18n';

// Import componenti/moduli interni
import { LoadingState } from '../components/LoadingState';
import { MatchdayMatches } from '../components/MatchdayMatches';
import {
  MATCHDAY_DROPDOWN_MAX_HEIGHT,
  MATCHDAY_DROPDOWN_TOP,
  MATCHDAY_DROPDOWN_WIDTH,
} from '../constants/layout';
import { useFixtures, useRounds, useDefaultRound } from '../hooks/useMatchdayMatches';
import { md, registerMatchdayI18n } from '../i18n/register';

export interface MatchdayScreenProps {
  leagueId: string;
  isDomesticCup?: boolean;
}

const DOMESTIC_CUP_ROUND_I18N_KEYS: Record<string, string> = {
  'extra preliminary round': 'extraPreliminaryRound',
  'preliminary round': 'preliminaryRound',
  'preliminary round replay': 'preliminaryRoundReplays',
  'preliminary round replays': 'preliminaryRoundReplays',
  '1st round qualifying': 'round1Qualifying',
  '2nd round qualifying': 'round2Qualifying',
  '3rd round qualifying': 'round3Qualifying',
  '4th round qualifying': 'round4Qualifying',
  '5th round qualifying': 'round5Qualifying',
  'first round qualifying': 'round1Qualifying',
  'second round qualifying': 'round2Qualifying',
  'third round qualifying': 'round3Qualifying',
  'fourth round qualifying': 'round4Qualifying',
  'fifth round qualifying': 'round5Qualifying',
  '1st round': 'round1',
  '2nd round': 'round2',
  '3rd round': 'round3',
  '4th round': 'round4',
  '5th round': 'round5',
  'first round': 'round1',
  'second round': 'round2',
  'third round': 'round3',
  'fourth round': 'round4',
  'fifth round': 'round5',
  'round 1': 'round1Generic',
  'round 2': 'round2Generic',
  'round 3': 'round3Generic',
  'round 4': 'round4Generic',
  'round 5': 'round5Generic',
  'round one': 'round1Generic',
  'round two': 'round2Generic',
  'round three': 'round3Generic',
  'round four': 'round4Generic',
  'round five': 'round5Generic',
  '8th final': 'eighthFinals',
  '8th finals': 'eighthFinals',
  quarterfinal: 'quarterFinals',
  quarterfinals: 'quarterFinals',
  'quarter final': 'quarterFinals',
  'quarter-finals': 'quarterFinals',
  'quarter finals': 'quarterFinals',
  semifinal: 'semiFinals',
  semifinals: 'semiFinals',
  'semi final': 'semiFinals',
  'semi-finals': 'semiFinals',
  'semi finals': 'semiFinals',
  final: 'final',
};

function normalizeDomesticCupRoundKey(round: string): string {
  return round
    .trim()
    .toLowerCase()
    .replace(/[._-]+/g, ' ')
    .replace(/[()]/g, ' ')
    .replace(/\bround of 16\b/g, '8th finals')
    .replace(/\s+/g, ' ');
}

export function MatchdayScreen({ leagueId, isDomesticCup = false }: MatchdayScreenProps) {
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
  const roundsQ = useRounds(leagueId, { enabled, mode: queryMode });
  const defaultRoundQ = useDefaultRound(leagueId, { enabled, mode: queryMode });
  const fixturesQ = useFixtures(leagueId, selectedRound, {
    ...(enabled !== undefined ? { enabled } : {}),
    mode: queryMode,
    ...(roundsQ.data ? { roundsHint: roundsQ.data } : {}),
  });

  const { prevRound, nextRound } = useMemo(() => {
    const rounds = (roundsQ.data ?? []).filter(
      (round): round is string => typeof round === 'string',
    );
    const idx = rounds.indexOf(selectedRound);
    return {
      prevRound: idx > 0 ? rounds[idx - 1] : undefined,
      nextRound: idx >= 0 && idx < rounds.length - 1 ? rounds[idx + 1] : undefined,
    };
  }, [roundsQ.data, selectedRound]);

  // Helper per etichetta coerente dei round: se numerico puro, prefissa "Giornata"
  const formatRoundLabel = (round: string) => {
    const trimmed = round.trim();
    if (isDomesticCup) {
      const normalizedKey = normalizeDomesticCupRoundKey(trimmed);
      const translationKey = DOMESTIC_CUP_ROUND_I18N_KEYS[normalizedKey];
      if (!translationKey) return trimmed;
      return md(`roundNames.${translationKey}`, trimmed);
    }
    return /^\d+$/.test(trimmed)
      ? md('roundNumberLabel', 'Giornata {{round}}', { round: trimmed })
      : round;
  };

  // Lista round da mostrare nel dropdown: mantiene l'ordine naturale.
  const displayedRounds = useMemo(() => {
    return (roundsQ.data ?? []).filter((round): round is string => typeof round === 'string');
  }, [roundsQ.data]);

  // Stato di refreshing: fetching in corso ma non primo loading
  const refreshing = useMemo(() => {
    const r = roundsQ.isFetching && !roundsQ.isLoading;
    const d = defaultRoundQ.isFetching && !defaultRoundQ.isLoading;
    const f = fixturesQ.isFetching && !fixturesQ.isLoading;
    return Boolean(r || d || f);
  }, [
    roundsQ.isFetching,
    roundsQ.isLoading,
    defaultRoundQ.isFetching,
    defaultRoundQ.isLoading,
    fixturesQ.isFetching,
    fixturesQ.isLoading,
  ]);

  const onRefresh = async () => {
    // Refetch coordinato delle 3 query (il minimal QueryClient non espone cancel/invalidate)
    await Promise.all([roundsQ.refetch(), defaultRoundQ.refetch(), fixturesQ.refetch()]);
  };

  useEffect(() => {
    if (!isLeaguesMatchdayEnabled()) return;
    track('Leagues.Matchday.Opened', { leagueId });
  }, [leagueId]);

  // Reset stato locale al cambio lega
  useEffect(() => {
    setSelectedRound('');
    setShowDropdown(false);
  }, [leagueId]);

  // 1) Preferisci round di default calcolato (prossima partita in programma)
  // 2) Fallback: primo round disponibile
  useEffect(() => {
    if (selectedRound) return;

    const preferred = defaultRoundQ.data;
    if (typeof preferred === 'string' && preferred.trim()) {
      setSelectedRound(preferred);
      return;
    }

    if (!defaultRoundQ.isLoading && roundsQ.data && roundsQ.data.length > 0) {
      const first = roundsQ.data.find((round) => typeof round === 'string' && round.trim());
      if (typeof first === 'string') setSelectedRound((prev) => prev || first);
    }
  }, [defaultRoundQ.data, defaultRoundQ.isLoading, roundsQ.data, selectedRound]);

  if (!enabled) {
    return <AppEmptyState title={md('disabled', 'Feature temporaneamente disabilitata')} />;
  }

  const roundLabel = selectedRound
    ? formatRoundLabel(selectedRound)
    : isDomesticCup
      ? md('selectRoundCup', 'Seleziona turno')
      : md('selectRound', 'Seleziona giornata');

  return (
    <View style={styles.container}>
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

      {showDropdown && roundsQ.data && (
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
                  accessibilityState={{ selected: selectedRound === round }}
                  testID={`matchday.roundOption.${round}`}
                >
                  <Text
                    style={
                      selectedRound === round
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
      >
        <QueryState
          isLoading={fixturesQ.isLoading}
          error={fixturesQ.error ?? null}
          isEmpty={!Array.isArray(fixturesQ.data) || fixturesQ.data.length === 0}
          renderLoading={() => <LoadingState />}
          renderError={(error) => (
            <AppErrorState
              title={t('common.errorTitle', 'Errore')}
              subtitle={__DEV__ ? ((error as Error)?.message ?? '') : ''}
              onRetry={onRefresh}
              retryLabel={t('common.retry', 'Riprova')}
              debugMessage={__DEV__ ? (error as Error)?.message : undefined}
            />
          )}
          renderEmpty={() => (
            <AppEmptyState
              title={
                selectedRound
                  ? md('emptyForRound', 'Nessuna partita disponibile per la {{round}}', {
                      round: formatRoundLabel(selectedRound),
                    })
                  : md('empty', 'Nessuna partita disponibile per questa giornata')
              }
            />
          )}
        >
          <MatchdayMatches
            matches={
              fixturesQ.data as unknown as import('../components/MatchdayMatches').MatchMini[]
            }
            groupByDay={!isDomesticCup}
            showDateBeforeTime={isDomesticCup}
            onNavigate={(mid) => {
              track('Leagues.Matchday.Navigate.Match', { leagueId, matchId: mid });
              router.push(`/match/${mid}`);
            }}
          />
        </QueryState>
      </ScrollView>
    </View>
  );
}
