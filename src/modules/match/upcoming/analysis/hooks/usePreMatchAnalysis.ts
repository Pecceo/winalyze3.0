// File: src/modules/match/upcoming/analysis/hooks/usePreMatchAnalysis.ts
// Hook orchestratore per il PreMatch Analysis (parità funzionale con legacy)

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';

import { track, type EventName } from '@/core/analytics';

import { useAnalysisMatchesQuery } from '../services/queries';
import type { MatchData } from '../services/schemas';
import type { AnalysisMode, LocationFilter, StatType, Team } from '../types';
import {
  calculateLineStats,
  calculateWinStats,
  getCardTone as getCardToneCompute,
  getCardBorderColor,
  getNumericStatValue,
  getStatValue,
} from '../utils/compute';
import { adjustLineValue, normalizeLineInput } from '../utils/input';

export type UsePreMatchAnalysisParams = {
  homeTeam: Team;
  awayTeam: Team;
  leagueId: string;
  seasonId?: string | number | null;
  homeLeagueId?: string;
  awayLeagueId?: string;
};

export function usePreMatchAnalysis(params: UsePreMatchAnalysisParams) {
  const { homeTeam, awayTeam, leagueId } = params;
  const homeLeagueId = params.homeLeagueId ?? leagueId;
  const awayLeagueId = params.awayLeagueId ?? leagueId;

  // Filtri
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('U/O Squadra');
  const [locationFilter, setLocationFilter] = useState<LocationFilter>('Casa/Trasferta');
  const [selectedStat, setSelectedStat] = useState<StatType>('Tiri Totali');
  const [isAwayStats, setIsAwayStats] = useState<boolean>(false);
  const [lineaValue, setLineaValue] = useState<string>('');

  // Debounce leggero per filtri rapidi (200ms)
  const [debouncedSelectedStat, setDebouncedSelectedStat] = useState<StatType>(selectedStat);
  const [debouncedLocationFilter, setDebouncedLocationFilter] =
    useState<LocationFilter>(locationFilter);
  const [debouncedLineaValue, setDebouncedLineaValue] = useState<string>(lineaValue);
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSelectedStat(selectedStat), 200);
    return () => clearTimeout(id);
  }, [selectedStat]);
  useEffect(() => {
    const id = setTimeout(() => setDebouncedLocationFilter(locationFilter), 200);
    return () => clearTimeout(id);
  }, [locationFilter]);
  useEffect(() => {
    const id = setTimeout(() => setDebouncedLineaValue(lineaValue), 200);
    return () => clearTimeout(id);
  }, [lineaValue]);

  const toggleAwayStats = useCallback(() => setIsAwayStats((v) => !v), []);
  const onAdjustLinea = useCallback(
    (inc: boolean) => setLineaValue((v) => adjustLineValue(v, inc)),
    [],
  );

  // First open analytics
  const openedTrackedRef = useRef(false);
  useEffect(() => {
    if (openedTrackedRef.current) return;
    openedTrackedRef.current = true;
    track('Match.PreMatch.Analysis.Opened' as EventName, {
      awayLeagueId,
      leagueId,
      seasonId: params.seasonId ?? null,
      homeLeagueId,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
    });
  }, [awayLeagueId, awayTeam.id, homeLeagueId, homeTeam.id, leagueId, params.seasonId]);

  // Fetch
  const [page, setPage] = useState<number>(1);
  const { data, isLoading, isFetching, error, refetch } = useAnalysisMatchesQuery({
    homeTeamId: homeTeam.id,
    awayTeamId: awayTeam.id,
    leagueId,
    seasonId: params.seasonId ?? null,
    homeLeagueId,
    awayLeagueId,
    page,
  });

  const homeMatches: MatchData[] = data?.homeMatches ?? [];
  const awayMatches: MatchData[] = data?.awayMatches ?? [];

  // Derivati: filtri location
  const filterMatchesByLocation = (matches: MatchData[], teamId: string) => {
    if (locationFilter === 'Casa/Trasferta') {
      if (teamId === homeTeam.id) {
        return matches.filter((m) => String(m.home_team_id) === String(teamId));
      }
      if (teamId === awayTeam.id) {
        return matches.filter((m) => String(m.away_team_id) === String(teamId));
      }
    }
    return matches;
  };

  const filteredHomeMatches = useMemo(
    () => filterMatchesByLocation(homeMatches, homeTeam.id),
    [homeMatches, homeTeam.id, debouncedLocationFilter],
  );
  const filteredAwayMatches = useMemo(
    () => filterMatchesByLocation(awayMatches, awayTeam.id),
    [awayMatches, awayTeam.id, debouncedLocationFilter],
  );

  // Helpers compute context
  const computeCtxBase = useMemo(
    () => ({
      statType: debouncedSelectedStat,
      mode: analysisMode,
      locationFilter: debouncedLocationFilter,
      isAwayStats,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
    }),
    [
      debouncedSelectedStat,
      analysisMode,
      debouncedLocationFilter,
      isAwayStats,
      homeTeam.id,
      awayTeam.id,
    ],
  );

  // available stat buttons
  const statButtons: StatType[] = useMemo(
    () => [
      'Tiri Totali',
      'Tiri In Porta',
      'Falli',
      'Contrasti',
      'Fuorigioco',
      "Calci d'Angolo",
      'Cartellini Gialli',
      'Cartellini Rossi',
      'Parate',
      'Possesso Palla',
    ],
    [],
  );

  const availableStatButtons: StatType[] = useMemo(() => {
    return analysisMode === 'U/O Partita' || analysisMode === '1X2'
      ? statButtons.filter((s) => s !== 'Possesso Palla')
      : statButtons;
  }, [analysisMode, statButtons]);

  // Summary derivati
  const homeSummary = useMemo(() => {
    const toStrict = (m: MatchData): MatchData => ({
      ...m,
      id: Number(m.id),
      home_team_id: Number(m.home_team_id),
      away_team_id: Number(m.away_team_id),
    });

    if (analysisMode === '1X2') {
      return calculateWinStats(
        filteredHomeMatches.map(toStrict) as MatchData[],
        homeTeam.id,
        selectedStat,
      );
    }
    const maybeThreshold = parseFloat(debouncedLineaValue);
    const threshold = Number.isFinite(maybeThreshold) ? maybeThreshold : 0;
    return calculateLineStats(filteredHomeMatches.map(toStrict) as MatchData[], {
      ...computeCtxBase,
      teamId: homeTeam.id,
      lineThreshold: threshold,
    });
  }, [
    analysisMode,
    filteredHomeMatches,
    homeTeam.id,
    debouncedSelectedStat,
    debouncedLineaValue,
    computeCtxBase,
  ]);

  const awaySummary = useMemo(() => {
    const toStrict = (m: MatchData): MatchData => ({
      ...m,
      id: Number(m.id),
      home_team_id: Number(m.home_team_id),
      away_team_id: Number(m.away_team_id),
    });
    if (analysisMode === '1X2') {
      return calculateWinStats(
        filteredAwayMatches.map(toStrict) as MatchData[],
        awayTeam.id,
        selectedStat,
      );
    }
    const maybeThreshold = parseFloat(debouncedLineaValue);
    const threshold = Number.isFinite(maybeThreshold) ? maybeThreshold : 0;
    return calculateLineStats(filteredAwayMatches.map(toStrict) as MatchData[], {
      ...computeCtxBase,
      teamId: awayTeam.id,
      lineThreshold: threshold,
    });
  }, [
    analysisMode,
    filteredAwayMatches,
    awayTeam.id,
    debouncedSelectedStat,
    debouncedLineaValue,
    computeCtxBase,
  ]);

  // Funzioni per i componenti
  const toStrict = (m: MatchData): MatchData => ({
    ...m,
    id: Number(m.id),
    date: m.date ?? '',
    home_team_id: Number(m.home_team_id),
    away_team_id: Number(m.away_team_id),
  });
  const getStatForMatch = (match: MatchData, teamId: string | number) =>
    getStatValue({ ...computeCtxBase, match: toStrict(match), teamId: String(teamId) });
  const getNumericForMatch = (match: MatchData, teamId: string | number) =>
    getNumericStatValue({ ...computeCtxBase, match: toStrict(match), teamId: String(teamId) });
  const getCardColor = (match: MatchData, teamId: string | number) =>
    getCardBorderColor(toStrict(match), {
      ...computeCtxBase,
      teamId: String(teamId),
      lineValue: debouncedLineaValue,
    });
  const getCardTone = (match: MatchData, teamId: string | number) =>
    getCardToneCompute(toStrict(match), {
      ...computeCtxBase,
      teamId: String(teamId),
      lineValue: debouncedLineaValue,
    });

  // Analytics su cambi
  const onChangeMode = useCallback((m: AnalysisMode) => {
    track('Match.PreMatch.Analysis.Mode.Changed' as EventName, { mode: m });
    setAnalysisMode(m);
    if (m !== 'U/O Squadra') setIsAwayStats(false);
  }, []);
  const onChangeLocation = useCallback((loc: LocationFilter) => {
    track('Match.PreMatch.Analysis.Location.Changed' as EventName, { location: loc });
    setLocationFilter(loc);
  }, []);
  const onChangeStat = useCallback((s: StatType) => {
    track('Match.PreMatch.Analysis.Stat.Changed' as EventName, { stat: s });
    setSelectedStat(s);
  }, []);
  const onToggleAwayStats = useCallback(() => {
    track('Match.PreMatch.Analysis.ToggleAwayStats' as EventName, { value: !isAwayStats });
    toggleAwayStats();
  }, [isAwayStats, toggleAwayStats]);
  const onChangeLine = useCallback((text: string) => {
    const next = normalizeLineInput(text);
    track('Match.PreMatch.Analysis.Line.Changed' as EventName, { value: next });
    setLineaValue(next);
  }, []);

  // Paginazione: carica pagina successiva
  const loadNextPage = useCallback(() => setPage((p) => p + 1), []);
  const loadPrevPage = useCallback(() => setPage((p) => Math.max(1, p - 1)), []);

  return {
    loading: isLoading || isFetching,
    error,
    errorMessage: error?.message ?? null,
    refetch,

    analysisMode,
    locationFilter,
    selectedStat,
    isAwayStats,
    lineaValue,
    // valori debounced (interni)
    debouncedSelectedStat,
    debouncedLocationFilter,
    debouncedLineaValue,

    availableStatButtons,

    filteredHomeMatches,
    filteredAwayMatches,

    homeSummary,
    awaySummary,
    hasData: filteredHomeMatches.length + filteredAwayMatches.length > 0,
    isEmpty: filteredHomeMatches.length + filteredAwayMatches.length === 0,
    homeMatchesCount: filteredHomeMatches.length,
    awayMatchesCount: filteredAwayMatches.length,

    getStatForMatch,
    getNumericForMatch,
    getCardColor,
    getCardTone,

    onChangeMode,
    onChangeLocation,
    onChangeStat,
    onToggleAwayStats,
    onChangeLine,
    onAdjustLinea,
    loadNextPage,
    loadPrevPage,
    page,
  } as const;
}
