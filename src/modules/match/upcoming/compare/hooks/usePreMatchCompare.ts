// File: src/modules/match/upcoming/compare/hooks/usePreMatchCompare.ts
// Descrizione: Hook orchestratore del Compare Pre-Match.
// Responsabilità: Gestire filtri, derivare i modelli UI (card, summary) e wiring analytics/flag.
// Utilizzo: Usato dallo screen del modulo per popolare i componenti presentazionali.

// Import librerie di base
import { useCallback, useEffect, useMemo, useRef } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

// Import componenti/moduli interni
import { mc } from '../i18n/register';
import type { GetCompareStatsResult } from '../services/getCompareStats';
import type { FilterMode } from '../types/filters';
import { sanitizeTeamStats, type TeamStats } from '../types/teamStats';
import { expected } from '../utils/expected';

export type StatCard = {
  id: string;
  title: string;
  homeFor: number | null;
  awayFor: number | null;
  homeAgainst: number | null;
  awayAgainst: number | null;
  forColorLogic: 'higher' | 'lower';
  againstColorLogic: 'higher' | 'lower';
  hasExpectedValues: boolean;
  forLabel: string;
  againstLabel: string;
};

export type PossessionCard = {
  title: string;
  homeValue: number | null;
  awayValue: number | null;
};

export type UsePreMatchCompareParams = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  homeTeam: { name: string; logo: string };
  awayTeam: { name: string; logo: string };
  filterMode: FilterMode;
  setFilterMode: (mode: FilterMode) => void;
  stats?: GetCompareStatsResult | null | undefined;
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  enabled?: boolean;
};

export function usePreMatchCompare(params: UsePreMatchCompareParams) {
  const {
    homeTeamId,
    awayTeamId,
    leagueId,
    filterMode,
    setFilterMode,
    stats,
    isLoading,
    isFetching,
    error,
    enabled = true,
  } = params;

  // First open (idempotente, evita duplicati in StrictMode/dev)
  const openedRef = useRef(false);
  useEffect(() => {
    if (openedRef.current || !enabled) return;
    openedRef.current = true;
    track('Match.PreMatch.Compare.Opened', {
      leagueId,
      homeTeamId,
      awayTeamId,
    });
  }, [awayTeamId, enabled, homeTeamId, leagueId]);

  // Effetti (useEffect)
  useEffect(() => {
    if (error && enabled) {
      logger.error('Match.PreMatch.Compare.Screen.Error', { message: error.message, filterMode });
    }
  }, [enabled, error, filterMode]);

  const homeStats: TeamStats | null = useMemo(() => sanitizeTeamStats(stats?.homeStats), [stats]);
  const awayStats: TeamStats | null = useMemo(() => sanitizeTeamStats(stats?.awayStats), [stats]);

  const hasStats = Boolean(homeStats && awayStats);
  const hasCoverage = useMemo(() => {
    if (!homeStats || !awayStats) return false;
    return (
      typeof homeStats.matches_played === 'number' &&
      Number.isFinite(homeStats.matches_played) &&
      homeStats.matches_played > 0 &&
      typeof awayStats.matches_played === 'number' &&
      Number.isFinite(awayStats.matches_played) &&
      awayStats.matches_played > 0
    );
  }, [awayStats, homeStats]);

  const isEmpty = !hasStats || !hasCoverage;

  const statCards: StatCard[] = useMemo(() => {
    if (!homeStats || !awayStats) return [];
    const labels = {
      forLabel: mc('labels.for', 'Effettuati'),
      againstLabel: mc('labels.against', 'Subiti'),
      committed: mc('labels.committed', 'Commessi'),
      caused: mc('labels.caused', 'Provocati'),
      received: mc('labels.received', 'Ricevuti'),
      opponent: mc('labels.opponent', 'Avversarie'),
      made: mc('labels.made', 'Effettuate'),
    };
    return [
      {
        id: 'shotsTotal',
        title: mc('cards.shotsTotal', 'Tiri Totali'),
        homeFor: homeStats.avg_shots_for,
        awayFor: awayStats.avg_shots_for,
        homeAgainst: homeStats.avg_shots_against,
        awayAgainst: awayStats.avg_shots_against,
        forColorLogic: 'higher',
        againstColorLogic: 'lower',
        hasExpectedValues: true,
        forLabel: labels.forLabel,
        againstLabel: labels.againstLabel,
      },
      {
        id: 'shotsOnTarget',
        title: mc('cards.shotsOn', 'Tiri in Porta'),
        homeFor: homeStats.avg_shots_on_target_for,
        awayFor: awayStats.avg_shots_on_target_for,
        homeAgainst: homeStats.avg_shots_on_target_against,
        awayAgainst: awayStats.avg_shots_on_target_against,
        forColorLogic: 'higher',
        againstColorLogic: 'lower',
        hasExpectedValues: true,
        forLabel: labels.forLabel,
        againstLabel: labels.againstLabel,
      },
      {
        id: 'fouls',
        title: mc('cards.fouls', 'Falli'),
        homeFor: homeStats.avg_fouls_for,
        awayFor: awayStats.avg_fouls_for,
        homeAgainst: homeStats.avg_fouls_against,
        awayAgainst: awayStats.avg_fouls_against,
        forColorLogic: 'lower',
        againstColorLogic: 'higher',
        hasExpectedValues: true,
        forLabel: labels.committed,
        againstLabel: labels.againstLabel,
      },
      {
        id: 'tackles',
        title: mc('cards.tackles', 'Contrasti'),
        homeFor: homeStats.avg_tackles_for,
        awayFor: awayStats.avg_tackles_for,
        homeAgainst: homeStats.avg_tackles_against,
        awayAgainst: awayStats.avg_tackles_against,
        forColorLogic: 'higher',
        againstColorLogic: 'lower',
        hasExpectedValues: true,
        forLabel: labels.forLabel,
        againstLabel: labels.againstLabel,
      },
      {
        id: 'offsides',
        title: mc('cards.offsides', 'Fuorigioco'),
        homeFor: homeStats.avg_offsides_for,
        awayFor: awayStats.avg_offsides_for,
        homeAgainst: homeStats.avg_offsides_against,
        awayAgainst: awayStats.avg_offsides_against,
        forColorLogic: 'lower',
        againstColorLogic: 'higher',
        hasExpectedValues: true,
        forLabel: labels.forLabel,
        againstLabel: labels.againstLabel,
      },
      {
        id: 'corners',
        title: mc('cards.corners', "Calci d'Angolo"),
        homeFor: homeStats.avg_corners_for,
        awayFor: awayStats.avg_corners_for,
        homeAgainst: homeStats.avg_corners_against,
        awayAgainst: awayStats.avg_corners_against,
        forColorLogic: 'higher',
        againstColorLogic: 'lower',
        hasExpectedValues: true,
        forLabel: labels.forLabel,
        againstLabel: labels.againstLabel,
      },
      {
        id: 'yellowCards',
        title: mc('cards.yellow', 'Cartellini Gialli'),
        homeFor: homeStats.avg_yellow_cards_for,
        awayFor: awayStats.avg_yellow_cards_for,
        homeAgainst: homeStats.avg_yellow_cards_against,
        awayAgainst: awayStats.avg_yellow_cards_against,
        forColorLogic: 'lower',
        againstColorLogic: 'higher',
        hasExpectedValues: true,
        forLabel: labels.received,
        againstLabel: labels.caused,
      },
      {
        id: 'redCards',
        title: mc('cards.red', 'Cartellini Rossi'),
        homeFor: homeStats.avg_red_cards_for,
        awayFor: awayStats.avg_red_cards_for,
        homeAgainst: homeStats.avg_red_cards_against,
        awayAgainst: awayStats.avg_red_cards_against,
        forColorLogic: 'lower',
        againstColorLogic: 'higher',
        hasExpectedValues: true,
        forLabel: labels.received,
        againstLabel: labels.caused,
      },
      {
        id: 'saves',
        title: mc('cards.saves', 'Parate'),
        homeFor: homeStats.avg_saves_for,
        awayFor: awayStats.avg_saves_for,
        homeAgainst: homeStats.avg_saves_against,
        awayAgainst: awayStats.avg_saves_against,
        forColorLogic: 'higher',
        againstColorLogic: 'lower',
        hasExpectedValues: true,
        forLabel: labels.made,
        againstLabel: labels.opponent,
      },
    ];
  }, [homeStats, awayStats]);

  const possessionCard: PossessionCard | null = useMemo(() => {
    if (!homeStats || !awayStats) return null;
    return {
      title: mc('cards.possession', 'Possesso Palla'),
      homeValue: homeStats.avg_possession,
      awayValue: awayStats.avg_possession,
    };
  }, [homeStats, awayStats]);

  const summaryRows = useMemo(() => {
    return statCards.map((card) => {
      const homeExpected = expected(card.homeFor, card.awayAgainst);
      const awayExpected = expected(card.awayFor, card.homeAgainst);
      const matchExpected =
        homeExpected === null || awayExpected === null ? null : homeExpected + awayExpected;
      return { title: card.title, homeExpected, matchExpected, awayExpected } as const;
    });
  }, [statCards]);

  // Handlers
  const onChangeFilter = useCallback(
    (mode: FilterMode) => {
      if (mode === filterMode) return;
      setFilterMode(mode);
      track('Match.PreMatch.Compare.Filter.Changed', { mode });
    },
    [filterMode, setFilterMode],
  );

  const errorMessage = error
    ? error.message ||
      mc('error.generic', 'Si è verificato un errore durante il caricamento delle statistiche')
    : null;

  return {
    loading: isLoading || (!hasStats && isFetching),
    errorMessage,
    statCards,
    possessionCard,
    summaryRows,
    filterMode,
    hasStats,
    hasCoverage,
    isEmpty,
    onChangeFilter,
  } as const;
}
