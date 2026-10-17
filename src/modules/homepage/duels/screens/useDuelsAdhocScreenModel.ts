import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';

import type { MatchData } from '@/app-lib/match/MatchContext';
import { useHomepagePerfOpen } from '@/modules/homepage/shared/hooks/useHomepagePerfOpen';
import { track } from '@/src/core/analytics';
import { isMatchPreMatchMarketPickerEnabled } from '@/src/core/flags';
import { t } from '@/src/core/i18n';
import { logger } from '@/src/core/logger/logger';
import type { MarketFamily } from '@/src/shared/markets/types';

import { DUELS_SCOPE } from '../constants/scope';
import { hd } from '../i18n/register';
import type { Team } from '../services/schemas';
import { fetchTeamById } from '../services/teams';

const ParamsSchema = z.object({
  homeTeamId: z.string().min(1),
  awayTeamId: z.string().min(1),
  homeLeagueId: z.string().optional(),
  awayLeagueId: z.string().optional(),
  homeSeasonId: z.string().optional(),
  awaySeasonId: z.string().optional(),
});

export type DuelsTab = 'compare' | 'analysis' | 'officials' | 'duels';

const getSingleParam = (value: string | string[] | undefined): string | undefined =>
  typeof value === 'string' ? value : Array.isArray(value) ? value[0] : undefined;

const hashString = (value: string): number => {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
};

const toNumericId = (value: string | number | null | undefined, fallbackSeed: string): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : hashString(fallbackSeed) || 1;
};

const buildFallbackTeam = (id: string): Team => ({
  id: String(id),
  logo: null,
  name: `Team ${id}`,
  shortCode: null,
});

const createSyntheticMatchData = ({
  awayTeam,
  awayTeamId,
  homeTeam,
  homeTeamId,
  leagueId,
  seasonId,
}: {
  awayTeam: Team | null;
  awayTeamId: string;
  homeTeam: Team | null;
  homeTeamId: string;
  leagueId: string;
  seasonId: string;
}): MatchData | null => {
  if (!homeTeam || !awayTeam || !homeTeamId || !awayTeamId) return null;
  const syntheticId = -Math.min(hashString(`${homeTeamId}:${awayTeamId}`) || 1, 2_147_483_647);
  const homeTeamNumericId = toNumericId(homeTeam.id, `home:${homeTeamId}`);
  const awayTeamNumericId = toNumericId(awayTeam.id, `away:${awayTeamId}`);
  const leagueNumericId = toNumericId(leagueId, `duel:${homeTeamId}:${awayTeamId}`);
  const seasonNumericId = seasonId
    ? toNumericId(seasonId, `season:${homeTeamId}:${awayTeamId}`)
    : null;
  return {
    away_team: {
      id: awayTeamNumericId,
      logo: awayTeam.logo ?? null,
      name: awayTeam.name,
      venue_name: null,
    },
    away_team_id: awayTeamNumericId,
    centerLabel: t('common.vs', 'VS').toUpperCase(),
    date: new Date().toISOString(),
    home_team: {
      id: homeTeamNumericId,
      logo: homeTeam.logo ?? null,
      name: homeTeam.name,
      venue_name: null,
    },
    home_team_id: homeTeamNumericId,
    id: syntheticId,
    isSynthetic: true,
    league: {
      current_season_name: hd('compare.synthetic.season', 'Ad hoc'),
      id: leagueNumericId,
      name: hd('compare.synthetic.league', 'Duelli'),
      season: seasonNumericId,
      sub_type: null,
    },
    league_id: leagueNumericId,
    name_round: hd('compare.synthetic.round', 'Confronto'),
    referee: { common_name: 'N/D' },
    round: hd('compare.synthetic.round', 'Confronto'),
    score_away: null,
    score_home: null,
    season_id: seasonNumericId,
    status: 'NS',
  };
};

export function useDuelsAdhocScreenModel() {
  const rawParams = useLocalSearchParams();
  const params = rawParams as unknown as Record<string, string | string[] | undefined>;
  const parsed = ParamsSchema.safeParse({
    awayLeagueId: getSingleParam(params.awayLeagueId),
    awaySeasonId: getSingleParam(params.awaySeasonId),
    awayTeamId: getSingleParam(params.awayTeamId),
    homeLeagueId: getSingleParam(params.homeLeagueId),
    homeSeasonId: getSingleParam(params.homeSeasonId),
    homeTeamId: getSingleParam(params.homeTeamId),
  });
  const parsedParams = parsed.success ? parsed.data : null;
  const paramsHomeTeamId = parsedParams?.homeTeamId ?? '';
  const paramsAwayTeamId = parsedParams?.awayTeamId ?? '';
  const homeLeagueId = parsedParams?.homeLeagueId ?? '';
  const awayLeagueId = parsedParams?.awayLeagueId ?? '';
  const homeSeasonId = parsedParams?.homeSeasonId ?? '';
  const awaySeasonId = parsedParams?.awaySeasonId ?? '';
  const leagueIdToUse = homeLeagueId || awayLeagueId;
  const seasonIdToUse = homeSeasonId || awaySeasonId;
  const sameLeague = Boolean(homeLeagueId && awayLeagueId && homeLeagueId === awayLeagueId);
  const [activeTab, setActiveTab] = useState<DuelsTab>('compare');
  const [homeTeam, setHomeTeam] = useState<Team | null>(null);
  const [awayTeam, setAwayTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [marketFamily, setMarketFamily] = useState<MarketFamily | null>(null);
  const pickerEnabled = isMatchPreMatchMarketPickerEnabled();
  const duelsAdhocPerf = useMemo(() => {
    const teamsLoadedCount = Number(Boolean(homeTeam)) + Number(Boolean(awayTeam));
    return {
      metrics: { activeTab, sameLeague, screen: 'adhoc', teamsLoadedCount },
      status: error ? 'error' : teamsLoadedCount < 2 ? 'empty' : 'success',
    } as const;
  }, [activeTab, awayTeam, error, homeTeam, sameLeague]);
  useHomepagePerfOpen({
    analyticsEvent: 'Homepage.DuelsAdhoc.Perf.Open',
    loading,
    metrics: duelsAdhocPerf.metrics,
    scope: 'homepage.duels',
    status: duelsAdhocPerf.status,
  });

  useEffect(() => {
    let ignore = false;
    if (!paramsHomeTeamId || !paramsAwayTeamId) {
      setError(hd('compare.missingIds', 'ID squadre mancanti'));
      setLoading(false);
      return;
    }
    const fallbackHome = buildFallbackTeam(paramsHomeTeamId);
    const fallbackAway = buildFallbackTeam(paramsAwayTeamId);
    setLoading(true);
    setError(null);
    setHomeTeam(fallbackHome);
    setAwayTeam(fallbackAway);
    void Promise.all([fetchTeamById(paramsHomeTeamId), fetchTeamById(paramsAwayTeamId)]).then(
      ([home, away]) => {
        if (ignore) return;
        setHomeTeam(home ?? fallbackHome);
        setAwayTeam(away ?? fallbackAway);
        setLoading(false);
      },
      () => {
        if (ignore) return;
        setError(hd('compare.error', 'Si e verificato un errore durante il caricamento dei dati'));
        setLoading(false);
      },
    );
    return () => {
      ignore = true;
    };
  }, [paramsAwayTeamId, paramsHomeTeamId]);

  useEffect(() => {
    setMarketFamily(paramsHomeTeamId && paramsAwayTeamId && !pickerEnabled ? 'statistics' : null);
  }, [paramsAwayTeamId, paramsHomeTeamId, pickerEnabled]);

  useEffect(() => {
    const payload = parsed.success
      ? {
          awayLeagueId: awayLeagueId || undefined,
          awaySeasonId: awaySeasonId || undefined,
          awayTeamId: paramsAwayTeamId,
          homeLeagueId: homeLeagueId || undefined,
          homeSeasonId: homeSeasonId || undefined,
          homeTeamId: paramsHomeTeamId,
        }
      : { invalid: true };
    track('Duels.Opened', { screen: 'adhoc' });
    logger.info(DUELS_SCOPE, 'adhoc:enter', payload);
  }, [
    awayLeagueId,
    awaySeasonId,
    homeLeagueId,
    homeSeasonId,
    paramsAwayTeamId,
    paramsHomeTeamId,
    parsed.success,
  ]);

  const syntheticMatchData = useMemo(
    () =>
      createSyntheticMatchData({
        awayTeam,
        awayTeamId: paramsAwayTeamId,
        homeTeam,
        homeTeamId: paramsHomeTeamId,
        leagueId: leagueIdToUse,
        seasonId: seasonIdToUse,
      }),
    [awayTeam, homeTeam, leagueIdToUse, paramsAwayTeamId, paramsHomeTeamId, seasonIdToUse],
  );
  const handleTabChange = (next: DuelsTab) => {
    if (next === activeTab) return;
    setActiveTab(next);
    track('Duels.Adhoc.TabChanged', { tab: next });
    logger.info(DUELS_SCOPE, 'adhoc:tab', { tab: next });
  };
  return {
    activeTab,
    awayLeagueId,
    awayTeam,
    error,
    handleTabChange,
    homeLeagueId,
    homeTeam,
    leagueIdToUse,
    loading,
    marketFamily,
    pickerEnabled,
    seasonIdToUse,
    setMarketFamily,
    syntheticMatchData,
  };
}

export type DuelsAdhocScreenModel = ReturnType<typeof useDuelsAdhocScreenModel>;
