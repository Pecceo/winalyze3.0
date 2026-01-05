// File: src/modules/leagues/matchday/screens/MatchdayScreen.tsx
// Descrizione: Orchestratore della tab "Giornata" per il dominio leagues.
// Responsabilità: Gestire stato UI (round selezionato), invocare hooks di fetch, logging e analytics.
// Utilizzo: import { MatchdayScreen } from '@/src/modules/leagues/matchday/screens/MatchdayScreen';

// Import librerie di base
import { router } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { TextInput, TouchableRipple } from 'react-native-paper';

// Import helper/utilità
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { track } from '@/src/core/analytics';
import { isLeaguesMatchdayEnabled } from '@/src/core/flags';
import { t } from '@/src/core/i18n';

// Import componenti/moduli interni
import { LoadingState } from '../components/LoadingState';
import { MatchdayMatches } from '../components/MatchdayMatches';
import {
  tokens,
  MATCHDAY_DROPDOWN_MAX_HEIGHT,
  MATCHDAY_DROPDOWN_WIDTH,
  MATCHDAY_DROPDOWN_TOP,
} from '../constants/tokens';
import { useFixtures, useRounds, useDefaultRound } from '../hooks/useMatchdayMatches';
import { md, registerMatchdayI18n } from '../i18n/register';

export interface MatchdayScreenProps {
  leagueId: string;
}

const ui = StyleSheet.create({
  container: { paddingHorizontal: tokens.spacing.md, backgroundColor: 'transparent' },
  dropdown: {
    backgroundColor: tokens.colors.surface,
    borderRadius: tokens.radius.sm,
    elevation: 3,
    left: tokens.spacing.md,
    maxHeight: MATCHDAY_DROPDOWN_MAX_HEIGHT,
    position: 'absolute',
    top: MATCHDAY_DROPDOWN_TOP,
    width: MATCHDAY_DROPDOWN_WIDTH,
    zIndex: 10,
  },
  dropdownItem: { paddingHorizontal: tokens.spacing.md, paddingVertical: tokens.spacing.sm },
  dropdownItemText: { color: tokens.colors.textPrimary },
  dropdownItemTextSelected: { color: tokens.colors.textPrimary, ...tokens.typography.bold },
  dropdownScroll: { maxHeight: MATCHDAY_DROPDOWN_MAX_HEIGHT },
  dropdownSearchInput: {
    backgroundColor: tokens.colors.surfaceLight,
    ...tokens.typography.medium,
  },
  dropdownSearchWrap: { paddingHorizontal: tokens.spacing.md, paddingTop: tokens.spacing.sm },
  flexRowCenter: { alignItems: 'center', flexDirection: 'row' },
  navButton: {
    backgroundColor: tokens.colors.surface,
    borderRadius: tokens.radius.sm,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
  navButtonContent: { alignItems: 'center', justifyContent: 'center' },
  navTouch: { borderRadius: tokens.radius.sm },
  roundButton: {
    alignItems: 'center',
    backgroundColor: tokens.colors.surface,
    borderRadius: tokens.radius.sm,
    flexDirection: 'row',
    marginHorizontal: tokens.spacing.xs,
  },
  roundText: {
    color: tokens.colors.textPrimary,
    marginRight: tokens.spacing.xs,
    ...tokens.typography.medium,
  },
  roundTouch: { borderRadius: tokens.radius.sm },
  roundTouchContent: {
    alignItems: 'center',
    flexDirection: 'row',
    marginHorizontal: tokens.spacing.xs,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs,
  },
  toolbar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  toolbarWrap: { marginBottom: tokens.spacing.xs, marginTop: tokens.spacing.xs },
});

export function MatchdayScreen({ leagueId }: MatchdayScreenProps) {
  registerMatchdayI18n();
  const [selectedRound, setSelectedRound] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [roundSearch, setRoundSearch] = useState('');
  const enabled = isLeaguesMatchdayEnabled();

  const roundsQ = useRounds(leagueId, { enabled });
  const defaultRoundQ = useDefaultRound(leagueId, { enabled });
  const fixturesQ = useFixtures(leagueId, selectedRound, {
    ...(enabled !== undefined ? { enabled } : {}),
    ...(roundsQ.data ? { roundsHint: roundsQ.data } : {}),
  });

  const { prevRound, nextRound } = useMemo(() => {
    const rounds = roundsQ.data ?? [];
    const idx = rounds.indexOf(selectedRound);
    return {
      prevRound: idx > 0 ? rounds[idx - 1] : undefined,
      nextRound: idx >= 0 && idx < rounds.length - 1 ? rounds[idx + 1] : undefined,
    };
  }, [roundsQ.data, selectedRound]);

  // Helper per etichetta coerente dei round: se numerico puro, prefissa "Giornata"
  const formatRoundLabel = (round: string) => {
    return /^\s*\d+\s*$/.test(round) ? `Giornata ${round.trim()}` : round;
  };

  // Lista round da mostrare nel dropdown: filtro per ricerca e "sticky" del selezionato
  const displayedRounds = useMemo(() => {
    const all: string[] = roundsQ.data ?? [];
    const term = roundSearch.trim().toLowerCase();
    const filtered = term ? all.filter((r: string) => r.toLowerCase().includes(term)) : all.slice();

    if (!selectedRound) return filtered;

    const hasSelected = filtered.includes(selectedRound);
    if (!hasSelected) return filtered;

    const rest = filtered.filter((r: string) => r !== selectedRound);
    return [selectedRound, ...rest];
  }, [roundsQ.data, roundSearch, selectedRound]);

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
    if (preferred) {
      setSelectedRound(preferred);
      return;
    }

    if (!defaultRoundQ.isLoading && roundsQ.data && roundsQ.data.length > 0) {
      const first = roundsQ.data[0];
      if (first) setSelectedRound((prev) => prev || first);
    }
  }, [defaultRoundQ.data, defaultRoundQ.isLoading, roundsQ.data, selectedRound]);

  if (!enabled) {
    return (
      <AppEmptyState title={md('disabled', 'Feature temporaneamente disabilitata')} />
    );
  }

  return (
    <View style={ui.container}>
      <View style={ui.toolbarWrap}>
        <View style={ui.toolbar}>
          <View style={ui.flexRowCenter}>
            <View style={ui.navButton}>
              <TouchableRipple
                accessibilityRole="button"
                accessibilityLabel={md('selectRoundPrev', 'Seleziona giornata precedente')}
                accessibilityState={{ disabled: !prevRound }}
                testID="matchday.prevRoundButton"
                style={ui.navTouch}
                disabled={!prevRound}
                onPress={() => {
                  if (prevRound) setSelectedRound(prevRound);
                }}
              >
                <View style={ui.navButtonContent}>
                  <Text style={tokens.typography.bold}>-</Text>
                </View>
              </TouchableRipple>
            </View>

            <View style={ui.roundButton}>
              <TouchableRipple
                accessibilityRole="button"
                style={ui.roundTouch}
                onPress={() => setShowDropdown((s) => !s)}
                accessibilityLabel={md('selectRound', 'Seleziona giornata')}
                accessibilityHint={md(
                  'selectRoundHint',
                  'Apri il menu a tendina per scegliere la giornata',
                )}
                accessibilityState={{ expanded: showDropdown }}
                testID="matchday.roundSelector"
              >
                <View style={ui.roundTouchContent}>
                  <Text style={ui.roundText}>
                    {selectedRound
                      ? formatRoundLabel(selectedRound)
                      : md('selectRound', 'Seleziona giornata')}
                  </Text>
                  <ChevronDown size={tokens.size.icon} color={tokens.colors.textPrimary} />
                </View>
              </TouchableRipple>
            </View>

            <View style={ui.navButton}>
              <TouchableRipple
                accessibilityRole="button"
                accessibilityLabel={md('selectRoundNext', 'Seleziona giornata successiva')}
                accessibilityState={{ disabled: !nextRound }}
                testID="matchday.nextRoundButton"
                style={ui.navTouch}
                disabled={!nextRound}
                onPress={() => {
                  if (nextRound) setSelectedRound(nextRound);
                }}
              >
                <View style={ui.navButtonContent}>
                  <Text style={tokens.typography.bold}>+</Text>
                </View>
              </TouchableRipple>
            </View>
          </View>
        </View>
      </View>

      {showDropdown && roundsQ.data && (
        <View style={ui.dropdown}>
          <View style={ui.dropdownSearchWrap}>
            <TextInput
              mode="outlined"
              value={roundSearch}
              onChangeText={setRoundSearch}
              placeholder={md('searchRoundPlaceholder', 'Cerca giornata...')}
              placeholderTextColor={tokens.colors.textSecondary}
              style={ui.dropdownSearchInput}
              testID="matchday.roundSearchInput"
              textColor={tokens.colors.textPrimary}
              outlineColor={tokens.colors.border}
              activeOutlineColor={tokens.colors.info}
            />
          </View>
          <ScrollView
            style={ui.dropdownScroll}
            testID="matchday.roundDropdown"
            accessibilityRole="menu"
            accessibilityLabel={md('roundMenu', 'Menu delle giornate')}
          >
            {displayedRounds.map((round: string) => (
              <TouchableRipple
                key={round}
                style={ui.dropdownItem}
                onPress={() => {
                  setSelectedRound(round);
                  setShowDropdown(false);
                  setRoundSearch('');
                }}
                accessibilityRole="menuitem"
                accessibilityLabel={md('selectRoundItem', 'Seleziona {{round}}', { round })}
                accessibilityState={{ selected: selectedRound === round }}
                testID={`matchday.roundOption.${round}`}
              >
                <Text
                  style={
                    selectedRound === round ? ui.dropdownItemTextSelected : ui.dropdownItemText
                  }
                >
                  {formatRoundLabel(round)}
                </Text>
              </TouchableRipple>
            ))}
          </ScrollView>
        </View>
      )}

      <ScrollView
        // Evita che il dropdown venga tagliato
        contentContainerStyle={{ paddingBottom: tokens.spacing.lg }}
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
              subtitle={__DEV__ ? (error as Error)?.message ?? '' : ''}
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
                      round: selectedRound,
                    })
                  : md('empty', 'Nessuna partita disponibile per questa giornata')
              }
            />
          )}
        >
          <MatchdayMatches
            matches={fixturesQ.data as unknown as import('../components/MatchdayMatches').MatchMini[]}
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
