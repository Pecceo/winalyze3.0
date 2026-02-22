import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { track, type EventName } from '@/core/analytics';
import {
  settleSelection,
  type ClassicSelection,
  type Settlement,
} from '@/modules/match/upcoming/classic';
import type {
  ClassicComboKey,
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
  settlement: Settlement;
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
};

const MATCH_LINES: ClassicMatchLinePreset[] = [0.5, 1.5, 2.5, 3.5, 4.5];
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

const toNumber = (value: unknown): number | null => {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return null;
  return numeric;
};

function isSelectionWithSide(selection: ClassicSelection): boolean {
  if (selection.market === 'combo_base') {
    return selection.combo !== 'no_draw_over_1_5';
  }
  return selection.market === 'uo_team' || selection.market === 'multigol_team';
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

  const [market, setMarket] = useState<ClassicMarketKey>('one_x_two');
  const [locationFilter, setLocationFilter] = useState<LocationFilter>('Casa/Trasferta');
  const [uoDirection, setUoDirection] = useState<'over' | 'under'>('over');
  const [bttsPick, setBttsPick] = useState<'yes' | 'no'>('yes');
  const [matchLine, setMatchLine] = useState<ClassicMatchLinePreset>(2.5);
  const [teamLine, setTeamLine] = useState<ClassicTeamLinePreset>(1.5);
  const [multigolLine, setMultigolLine] = useState<ClassicMultigolPreset>('1-3');
  const [comboKey, setComboKey] = useState<ClassicComboKey>('team_or_draw_over_1_5');

  const openedTrackedRef = useRef(false);
  useEffect(() => {
    if (openedTrackedRef.current) return;
    openedTrackedRef.current = true;
    track('Match.PreMatch.Analysis.Classic.Opened' as EventName, {
      leagueId,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
    });
  }, [awayTeam.id, homeTeam.id, leagueId]);

  const { data, isLoading, isFetching, error, refetch } = useAnalysisMatchesQuery({
    homeTeamId: homeTeam.id,
    awayTeamId: awayTeam.id,
  });

  const homeMatches = data?.homeMatches ?? [];
  const awayMatches = data?.awayMatches ?? [];

  const buildSelection = useCallback(
    (side: 'home' | 'away'): ClassicSelection => {
      if (market === 'one_x_two') {
        return { market: 'one_x_two', pick: side };
      }
      if (market === 'double_chance') {
        return { market: 'double_chance', pick: side === 'home' ? '1x' : 'x2' };
      }
      if (market === 'dnb') {
        return { market: 'dnb', pick: side };
      }
      if (market === 'btts') {
        return { market: 'btts', pick: bttsPick };
      }
      if (market === 'uo_match') {
        return { market: 'uo_match', pick: uoDirection, line: matchLine };
      }
      if (market === 'uo_team') {
        return { market: 'uo_team', side, pick: uoDirection, line: teamLine };
      }
      if (market === 'multigol_match') {
        return { market: 'multigol_match', range: multigolLine };
      }
      if (market === 'multigol_team') {
        return { market: 'multigol_team', side, range: multigolLine };
      }
      if (market === 'combo_chance') {
        if (comboKey === 'no_draw_over_1_5') {
          return { market: 'combo_base', combo: comboKey };
        }
        return { market: 'combo_base', combo: comboKey, side };
      }
      if (comboKey === 'no_draw_over_1_5') {
        return { market: 'combo_base', combo: comboKey };
      }
      return { market: 'combo_base', combo: comboKey, side };
    },
    [bttsPick, comboKey, market, matchLine, multigolLine, teamLine, uoDirection],
  );

  const homeSelection = useMemo(() => buildSelection('home'), [buildSelection]);
  const awaySelection = useMemo(() => buildSelection('away'), [buildSelection]);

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

  const analyze = useCallback(
    (matches: MatchData[], selection: ClassicSelection): ClassicAnalyzedMatch[] => {
      return matches
        .map((match) => {
          const scoreHome = toNumber(match.score_home);
          const scoreAway = toNumber(match.score_away);
          if (scoreHome === null || scoreAway === null) return null;

          return {
            match,
            settlement: settleSelection(scoreHome, scoreAway, selection),
            scoreLabel: `${scoreHome}-${scoreAway}`,
          };
        })
        .filter((item): item is ClassicAnalyzedMatch => item !== null);
    },
    [],
  );

  const homeAnalyzedMatches = useMemo(
    () => analyze(filteredHomeMatches, homeSelection),
    [analyze, filteredHomeMatches, homeSelection],
  );
  const awayAnalyzedMatches = useMemo(
    () => analyze(filteredAwayMatches, awaySelection),
    [analyze, awaySelection, filteredAwayMatches],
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
    if (market === 'combo_chance') return `Combo Chance ${comboKey}`;
    if (comboKey === 'team_or_draw_over_1_5') return 'TeamOrDraw+Over1.5';
    if (comboKey === 'team_win_over_1_5') return 'TeamWin+Over1.5';
    if (comboKey === 'team_win_btts') return 'TeamWin+BTTS';
    return 'NoDraw+Over1.5';
  }, [comboKey, market, matchLine, multigolLine, teamLine, uoDirection]);

  const onChangeMarket = useCallback((next: ClassicMarketKey) => {
    setMarket(next);
    track('Match.PreMatch.Analysis.Classic.Market.Changed' as EventName, { market: next });
  }, []);

  const onChangeLocation = useCallback((next: LocationFilter) => {
    setLocationFilter(next);
    track('Match.PreMatch.Analysis.Classic.Location.Changed' as EventName, { location: next });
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
    comboKey,

    homeSelection,
    awaySelection,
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
    onChangeComboKey: setComboKey,

    lineOptions: {
      match: MATCH_LINES,
      team: TEAM_LINES,
      multigol: MULTIGOL_LINES,
    },
    isSelectionWithSide,
  } as const;
}
