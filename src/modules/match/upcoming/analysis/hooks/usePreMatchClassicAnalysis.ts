import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { track, type EventName } from '@/core/analytics';
import {
  buildComboChanceOutcomeDefinitions,
  buildComboOutcomeDefinitions,
  CLASSIC_COMBO_CHANCE_OPTIONS,
  CLASSIC_COMBO_MARKET_OPTIONS,
  DEFAULT_COMBO_CHANCE_MARKET_KEY,
  DEFAULT_COMBO_MARKET_KEY,
  settleComboOutcome,
  settleSelection,
  type ComboOutcomeDefinition,
  type TeamSide,
} from '@/modules/match/upcoming/classic';
import type {
  ClassicComboChanceMarketKey,
  ClassicComboMarketKey,
  ClassicComboOutcomeId,
  ClassicMarketKey,
  ClassicMatchLinePreset,
  ClassicMultigolPreset,
  ClassicTeamLinePreset,
} from '@/shared/markets/types';

import { useAnalysisMatchesQuery } from '../services/queries';
import type { MatchData } from '../services/schemas';
import type { LocationFilter, Team } from '../types';

export type ClassicAnalyzedMatch = {
  match: MatchData;
  settlement: 'win' | 'loss' | 'void';
  teamResult: 'win' | 'draw' | 'loss';
  scoreLabel: string;
};

export type ClassicSummary = {
  wins: number;
  settled: number;
  void: number;
  percentage: number;
};

export type UsePreMatchClassicAnalysisParams = {
  homeTeam: Team;
  awayTeam: Team;
  leagueId: string;
  seasonId?: string | number | null;
  homeLeagueId?: string;
  awayLeagueId?: string;
};

const MATCH_LINES: ClassicMatchLinePreset[] = [0.5, 1.5, 2.5, 3.5, 4.5];
const MATCH_LINES_FIRST_HALF: ClassicMatchLinePreset[] = [0.5, 1.5, 2.5];
const TEAM_LINES: ClassicTeamLinePreset[] = [0.5, 1.5, 2.5, 3.5, 4.5];
const MULTIGOL_LINES: ClassicMultigolPreset[] = [
  '1-2',
  '1-3',
  '1-4',
  '1-5',
  '1-6',
  '2-3',
  '2-4',
  '2-5',
  '2-6',
  '3-4',
  '3-5',
  '3-6',
  '4-6',
  '5-6',
];
const EMPTY_MATCHES: MatchData[] = [];

const toInteger = (value: unknown): number | null => {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric) || numeric < 0 || !Number.isInteger(numeric)) return null;
  return numeric;
};

function resolveTeamResult(
  match: MatchData,
  teamId: string,
  scoreHome: number,
  scoreAway: number,
): ClassicAnalyzedMatch['teamResult'] {
  if (scoreHome === scoreAway) return 'draw';
  const isTeamHome = String(match.home_team_id ?? '') === String(teamId);
  const teamWon = isTeamHome ? scoreHome > scoreAway : scoreAway > scoreHome;
  return teamWon ? 'win' : 'loss';
}

function resolveHistoricalTeamSide(match: MatchData, teamId: string): TeamSide | null {
  if (String(match.home_team_id ?? '') === String(teamId)) return 'home';
  if (String(match.away_team_id ?? '') === String(teamId)) return 'away';
  return null;
}

function usesHistoricalTeamSide(market: ClassicMarketKey): boolean {
  return (
    market === 'one_x_two' ||
    market === 'double_chance' ||
    market === 'dnb' ||
    market === 'uo_team' ||
    market === 'multigol_team'
  );
}

function buildSummary(matches: ClassicAnalyzedMatch[]): ClassicSummary {
  const wins = matches.filter((item) => item.settlement === 'win').length;
  const voidCount = matches.filter((item) => item.settlement === 'void').length;
  const settled = matches.filter((item) => item.settlement !== 'void').length;
  const percentage = settled > 0 ? Math.round((wins / settled) * 100) : 0;
  return {
    wins,
    settled,
    void: voidCount,
    percentage,
  };
}

export function usePreMatchClassicAnalysis(params: UsePreMatchClassicAnalysisParams) {
  const { homeTeam, awayTeam, leagueId } = params;
  const homeLeagueId = params.homeLeagueId ?? leagueId;
  const awayLeagueId = params.awayLeagueId ?? leagueId;

  const [market, setMarket] = useState<ClassicMarketKey>('one_x_two');
  const [locationFilter, setLocationFilter] = useState<LocationFilter>('Casa/Trasferta');
  const [uoDirection, setUoDirection] = useState<'over' | 'under'>('over');
  const [bttsPick, setBttsPick] = useState<'yes' | 'no'>('yes');
  const [matchLine, setMatchLine] = useState<ClassicMatchLinePreset>(2.5);
  const [teamLine, setTeamLine] = useState<ClassicTeamLinePreset>(1.5);
  const [multigolLine, setMultigolLine] = useState<ClassicMultigolPreset>('1-3');
  const [comboMarketKey, setComboMarketKey] =
    useState<ClassicComboMarketKey>(DEFAULT_COMBO_MARKET_KEY);
  const [comboChanceMarketKey, setComboChanceMarketKey] = useState<ClassicComboChanceMarketKey>(
    DEFAULT_COMBO_CHANCE_MARKET_KEY,
  );
  const [comboOutcomeId, setComboOutcomeId] = useState<ClassicComboOutcomeId>('');
  const [comboSegnaSide, setComboSegnaSide] = useState<TeamSide>('home');

  const openedTrackedRef = useRef(false);
  useEffect(() => {
    if (openedTrackedRef.current) return;
    openedTrackedRef.current = true;
    track('Match.PreMatch.Analysis.Classic.Opened' as EventName, {
      awayLeagueId,
      leagueId,
      seasonId: params.seasonId ?? null,
      homeLeagueId,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
    });
  }, [awayLeagueId, awayTeam.id, homeLeagueId, homeTeam.id, leagueId, params.seasonId]);

  const { data, isLoading, isFetching, error, refetch } = useAnalysisMatchesQuery({
    homeTeamId: homeTeam.id,
    awayTeamId: awayTeam.id,
    leagueId,
    seasonId: params.seasonId ?? null,
    homeLeagueId,
    awayLeagueId,
  });

  const homeMatches = data?.homeMatches ?? EMPTY_MATCHES;
  const awayMatches = data?.awayMatches ?? EMPTY_MATCHES;
  const defaultComboOption = CLASSIC_COMBO_MARKET_OPTIONS[0];
  const defaultComboChanceOption = CLASSIC_COMBO_CHANCE_OPTIONS[0];

  const selectedComboOption = useMemo(
    () =>
      CLASSIC_COMBO_MARKET_OPTIONS.find((option) => option.key === comboMarketKey) ??
      defaultComboOption,
    [comboMarketKey, defaultComboOption],
  );

  const selectedComboChanceOption = useMemo(
    () =>
      CLASSIC_COMBO_CHANCE_OPTIONS.find((option) => option.key === comboChanceMarketKey) ??
      defaultComboChanceOption,
    [comboChanceMarketKey, defaultComboChanceOption],
  );

  const comboOutcomeDefinitions = useMemo<ComboOutcomeDefinition[]>(() => {
    if (market === 'combo_base') {
      return buildComboOutcomeDefinitions({
        comboKey: selectedComboOption.key,
        comboLine: matchLine,
        comboTeamLine: teamLine,
        multigolLine,
        segnaSide: comboSegnaSide,
        homeLabel: homeTeam.name,
        awayLabel: awayTeam.name,
      });
    }
    if (market === 'combo_chance') {
      return buildComboChanceOutcomeDefinitions({
        comboChanceKey: selectedComboChanceOption.key,
        comboLine: matchLine,
      });
    }
    return [];
  }, [
    awayTeam.name,
    comboSegnaSide,
    homeTeam.name,
    market,
    matchLine,
    multigolLine,
    selectedComboChanceOption.key,
    selectedComboOption.key,
    teamLine,
  ]);

  const comboOutcomeOptions = useMemo(
    () =>
      comboOutcomeDefinitions.map((item) => ({
        id: item.id,
        label: item.label,
      })),
    [comboOutcomeDefinitions],
  );

  const selectedComboOutcome = useMemo(
    () => comboOutcomeDefinitions.find((item) => item.id === comboOutcomeId) ?? null,
    [comboOutcomeDefinitions, comboOutcomeId],
  );

  useEffect(() => {
    if (market !== 'combo_base' && market !== 'combo_chance') return;
    if (!comboOutcomeDefinitions.length) return;
    if (selectedComboOutcome) return;
    const firstOutcome = comboOutcomeDefinitions[0];
    if (!firstOutcome) return;
    setComboOutcomeId(firstOutcome.id);
  }, [comboOutcomeDefinitions, market, selectedComboOutcome]);

  const defaultComboOutcomeId = useMemo(() => {
    const defs = buildComboOutcomeDefinitions({
      comboKey: defaultComboOption.key,
      comboLine: 2.5,
      comboTeamLine: 1.5,
      multigolLine: '1-3',
      segnaSide: 'home',
      homeLabel: homeTeam.name,
      awayLabel: awayTeam.name,
    });
    return defs[0]?.id ?? '';
  }, [awayTeam.name, defaultComboOption.key, homeTeam.name]);

  const comboRequiresHalfTimeData =
    market === 'combo_base'
      ? selectedComboOption.requiresHalfTimeData
      : market === 'combo_chance'
        ? selectedComboChanceOption.requiresHalfTimeData
        : false;

  const comboLineOptions = useMemo(() => {
    if (market === 'combo_base') {
      if (
        selectedComboOption.requiresUoLine === '1t' ||
        selectedComboOption.requiresUoLine === '2t'
      ) {
        return MATCH_LINES_FIRST_HALF;
      }
      if (selectedComboOption.requiresUoLine === 'ft') {
        return MATCH_LINES;
      }
      return [];
    }
    if (market === 'combo_chance' && selectedComboChanceOption.requiresUoLine) {
      return MATCH_LINES;
    }
    return [];
  }, [market, selectedComboChanceOption.requiresUoLine, selectedComboOption.requiresUoLine]);

  useEffect(() => {
    if (!comboLineOptions.length) return;
    if (comboLineOptions.includes(matchLine)) return;
    setMatchLine(comboLineOptions[0] ?? 2.5);
  }, [comboLineOptions, matchLine]);

  const filterMatchesByLocation = useCallback(
    (matches: MatchData[], teamId: string, role: 'home' | 'away') => {
      if (locationFilter !== 'Casa/Trasferta') return matches;
      return matches.filter((match) => {
        const homeId = String(match.home_team_id ?? '');
        const awayId = String(match.away_team_id ?? '');
        if (role === 'home') return homeId === String(teamId);
        return awayId === String(teamId);
      });
    },
    [locationFilter],
  );

  const filteredHomeMatches = useMemo(
    () => filterMatchesByLocation(homeMatches, homeTeam.id, 'home'),
    [filterMatchesByLocation, homeMatches, homeTeam.id],
  );
  const filteredAwayMatches = useMemo(
    () => filterMatchesByLocation(awayMatches, awayTeam.id, 'away'),
    [awayMatches, awayTeam.id, filterMatchesByLocation],
  );

  const buildSelection = useCallback(
    (side: 'home' | 'away') => {
      if (market === 'one_x_two') {
        return { market: 'one_x_two', pick: side } as const;
      }
      if (market === 'double_chance') {
        return { market: 'double_chance', pick: side === 'home' ? '1x' : 'x2' } as const;
      }
      if (market === 'dnb') {
        return { market: 'dnb', pick: side } as const;
      }
      if (market === 'btts') {
        return { market: 'btts', pick: bttsPick } as const;
      }
      if (market === 'uo_match') {
        return { market: 'uo_match', pick: uoDirection, line: matchLine } as const;
      }
      if (market === 'uo_team') {
        return { market: 'uo_team', side, pick: uoDirection, line: teamLine } as const;
      }
      if (market === 'multigol_match') {
        return { market: 'multigol_match', range: multigolLine } as const;
      }
      if (market === 'multigol_team') {
        return { market: 'multigol_team', side, range: multigolLine } as const;
      }
      return null;
    },
    [bttsPick, market, matchLine, multigolLine, teamLine, uoDirection],
  );

  const analyze = useCallback(
    (matches: MatchData[], side: 'home' | 'away', teamId: string): ClassicAnalyzedMatch[] => {
      return matches
        .map((match) => {
          const scoreHome = toInteger(match.score_home);
          const scoreAway = toInteger(match.score_away);
          if (scoreHome === null || scoreAway === null) return null;
          const teamResult = resolveTeamResult(match, teamId, scoreHome, scoreAway);

          if (market === 'combo_base' || market === 'combo_chance') {
            if (!selectedComboOutcome) return null;
            const settlement = settleComboOutcome({
              outcome: selectedComboOutcome,
              scoreHome,
              scoreAway,
              htHome: match.ht_home ?? null,
              htAway: match.ht_away ?? null,
              requiresHalfTimeData: comboRequiresHalfTimeData,
            });
            return {
              match,
              settlement,
              teamResult,
              scoreLabel: `${scoreHome}-${scoreAway}`,
            };
          }

          const historicalSide = usesHistoricalTeamSide(market)
            ? resolveHistoricalTeamSide(match, teamId)
            : side;
          if (!historicalSide) return null;

          const selection = buildSelection(historicalSide);
          if (!selection) return null;

          return {
            match,
            settlement: settleSelection(scoreHome, scoreAway, selection),
            teamResult,
            scoreLabel: `${scoreHome}-${scoreAway}`,
          };
        })
        .filter((item): item is ClassicAnalyzedMatch => item !== null);
    },
    [buildSelection, comboRequiresHalfTimeData, market, selectedComboOutcome],
  );

  const homeAnalyzedMatches = useMemo(
    () => analyze(filteredHomeMatches, 'home', homeTeam.id),
    [analyze, filteredHomeMatches, homeTeam.id],
  );
  const awayAnalyzedMatches = useMemo(
    () => analyze(filteredAwayMatches, 'away', awayTeam.id),
    [analyze, awayTeam.id, filteredAwayMatches],
  );

  const homeSummary = useMemo(() => buildSummary(homeAnalyzedMatches), [homeAnalyzedMatches]);
  const awaySummary = useMemo(() => buildSummary(awayAnalyzedMatches), [awayAnalyzedMatches]);

  const marketLabel = useMemo(() => {
    if (market === 'one_x_two') return '1X2';
    if (market === 'double_chance') return 'Doppia Chance';
    if (market === 'dnb') return 'DNB';
    if (market === 'btts') return 'BTTS';
    if (market === 'uo_match') return `${uoDirection === 'over' ? 'Over' : 'Under'} ${matchLine}`;
    if (market === 'uo_team')
      return `${uoDirection === 'over' ? 'Over' : 'Under'} Team ${teamLine}`;
    if (market === 'multigol_match') return `Multigol Partita ${multigolLine}`;
    if (market === 'multigol_team') return `Multigol Squadra ${multigolLine}`;
    if (market === 'combo_base') {
      return `${selectedComboOption.label}${selectedComboOutcome ? ` · ${selectedComboOutcome.label}` : ''}`;
    }
    return `${selectedComboChanceOption.label}${selectedComboOutcome ? ` · ${selectedComboOutcome.label}` : ''}`;
  }, [
    market,
    matchLine,
    multigolLine,
    selectedComboChanceOption.label,
    selectedComboOption.label,
    selectedComboOutcome,
    teamLine,
    uoDirection,
  ]);

  const onChangeMarket = useCallback((next: ClassicMarketKey) => {
    setMarket(next);
    track('Match.PreMatch.Analysis.Classic.Market.Changed' as EventName, { market: next });
  }, []);

  const onChangeLocation = useCallback((next: LocationFilter) => {
    setLocationFilter(next);
    track('Match.PreMatch.Analysis.Classic.Location.Changed' as EventName, { location: next });
  }, []);

  const onChangeComboMarketKey = useCallback((next: ClassicComboMarketKey) => {
    setComboMarketKey(next);
    track('Match.PreMatch.Analysis.Classic.Combo.Market.Changed' as EventName, {
      market: next,
      family: 'combo_base',
    });
  }, []);

  const onChangeComboChanceMarketKey = useCallback((next: ClassicComboChanceMarketKey) => {
    setComboChanceMarketKey(next);
    track('Match.PreMatch.Analysis.Classic.Combo.Market.Changed' as EventName, {
      market: next,
      family: 'combo_chance',
    });
  }, []);

  return {
    loading: isLoading || isFetching,
    error,
    errorMessage: error?.message ?? null,
    refetch,

    market,
    locationFilter,
    marketLabel,
    uoDirection,
    bttsPick,
    matchLine,
    teamLine,
    multigolLine,
    comboMarketKey,
    comboChanceMarketKey,
    comboOutcomeId,
    comboSegnaSide,
    comboMarketOptions: CLASSIC_COMBO_MARKET_OPTIONS,
    comboChanceMarketOptions: CLASSIC_COMBO_CHANCE_OPTIONS,
    comboOutcomeOptions,
    defaultComboOutcomeId,
    selectedComboOption,
    selectedComboChanceOption,

    homeMatches: homeAnalyzedMatches,
    awayMatches: awayAnalyzedMatches,
    homeSummary,
    awaySummary,
    isEmpty: homeAnalyzedMatches.length + awayAnalyzedMatches.length === 0,

    onChangeMarket,
    onChangeLocation,
    onChangeDirection: setUoDirection,
    onChangeBtts: setBttsPick,
    onChangeMatchLine: setMatchLine,
    onChangeTeamLine: setTeamLine,
    onChangeMultigolLine: setMultigolLine,
    onChangeComboMarketKey,
    onChangeComboChanceMarketKey,
    onChangeComboOutcomeId: setComboOutcomeId,
    onChangeComboSegnaSide: setComboSegnaSide,

    lineOptions: {
      match: MATCH_LINES,
      matchFirstHalf: MATCH_LINES_FIRST_HALF,
      team: TEAM_LINES,
      multigol: MULTIGOL_LINES,
      comboUo: comboLineOptions,
    },
  } as const;
}
