import { useEffect, useMemo, useRef } from 'react';

import { logger } from '@/core/logger/logger';
import {
  DEFAULT_MAX_GOALS_BUCKET,
  DIXON_COLES_RHO,
  buildPoissonMatrix,
  computeGoalModel,
} from '@/modules/match/upcoming/classic';
import { DEFAULT_FIRST_HALF_SHARE } from '@/modules/match/upcoming/compare/services/halfTimeCalibration';
import {
  useCompareClassicModelQuery,
  useCompareHalfTimeCalibrationQuery,
  useCompareStatsQuery,
} from '@/modules/match/upcoming/compare/services/queries';
import { sanitizeTeamStats } from '@/modules/match/upcoming/compare/types/teamStats';
import {
  hasClassicFallbackCoverage,
  hasServerLambdas,
} from '@/modules/match/upcoming/compare/utils/classicDataAvailability';

import { FILTER_MODE_FIXED } from '../constants';
import type { ClassicCompareViewProps } from '../types';

export function useClassicCompareData(props: ClassicCompareViewProps) {
  const statsQuery = useCompareStatsQuery({
    ...props,
    filterMode: FILTER_MODE_FIXED,
    enabled: true,
  });
  const calibrationQuery = useCompareHalfTimeCalibrationQuery({
    homeTeamId: props.homeTeamId,
    awayTeamId: props.awayTeamId,
    leagueId: props.leagueId,
    seasonId: props.seasonId ?? null,
    enabled: true,
  });
  const classicModelQuery = useCompareClassicModelQuery({
    homeTeamId: props.homeTeamId,
    awayTeamId: props.awayTeamId,
    leagueId: props.leagueId,
    seasonId: props.seasonId ?? null,
    fixtureId: props.fixtureId ?? null,
    enabled: true,
  });
  const classicInputs = classicModelQuery.data ?? null;
  const calibrationWarnedRef = useRef(false);
  const homeStats = useMemo(() => sanitizeTeamStats(statsQuery.data?.homeStats), [statsQuery.data]);
  const awayStats = useMemo(() => sanitizeTeamStats(statsQuery.data?.awayStats), [statsQuery.data]);
  const hasFallbackCoverage = hasClassicFallbackCoverage(homeStats, awayStats);
  const hasServerCoverage = hasServerLambdas(classicInputs?.serverLambdas);
  const hasStats = hasFallbackCoverage || hasServerCoverage;

  const model = useMemo(() => {
    if (!hasStats) return null;
    const modelOutput = computeGoalModel({
      homeGoalsFor: homeStats?.avg_goals_for ?? Number.NaN,
      homeGoalsAgainst: homeStats?.avg_goals_against ?? Number.NaN,
      awayGoalsFor: awayStats?.avg_goals_for ?? Number.NaN,
      awayGoalsAgainst: awayStats?.avg_goals_against ?? Number.NaN,
      ...(homeStats?.avg_shots_on_target_for !== undefined && homeStats.avg_shots_on_target_for !== null
        ? { homeShotsOnTargetFor: homeStats.avg_shots_on_target_for }
        : {}),
      ...(homeStats?.avg_shots_on_target_against !== undefined && homeStats.avg_shots_on_target_against !== null
        ? { homeShotsOnTargetAgainst: homeStats.avg_shots_on_target_against }
        : {}),
      ...(awayStats?.avg_shots_on_target_for !== undefined && awayStats.avg_shots_on_target_for !== null
        ? { awayShotsOnTargetFor: awayStats.avg_shots_on_target_for }
        : {}),
      ...(awayStats?.avg_shots_on_target_against !== undefined && awayStats.avg_shots_on_target_against !== null
        ? { awayShotsOnTargetAgainst: awayStats.avg_shots_on_target_against }
        : {}),
      ...(homeStats?.avg_shots_for !== undefined && homeStats.avg_shots_for !== null ? { homeShotsFor: homeStats.avg_shots_for } : {}),
      ...(homeStats?.avg_shots_against !== undefined && homeStats.avg_shots_against !== null
        ? { homeShotsAgainst: homeStats.avg_shots_against }
        : {}),
      ...(awayStats?.avg_shots_for !== undefined && awayStats.avg_shots_for !== null ? { awayShotsFor: awayStats.avg_shots_for } : {}),
      ...(awayStats?.avg_shots_against !== undefined && awayStats.avg_shots_against !== null
        ? { awayShotsAgainst: awayStats.avg_shots_against }
        : {}),
      ...(homeStats?.matches_played !== undefined && homeStats.matches_played !== null ? { matchesPlayedHome: homeStats.matches_played } : {}),
      ...(awayStats?.matches_played !== undefined && awayStats.matches_played !== null ? { matchesPlayedAway: awayStats.matches_played } : {}),
      homeVenueGoalsFor: classicInputs?.homeVenue?.goalsFor ?? null,
      homeVenueGoalsAgainst: classicInputs?.homeVenue?.goalsAgainst ?? null,
      homeVenueMatches: classicInputs?.homeVenue?.matchesPlayed ?? null,
      awayVenueGoalsFor: classicInputs?.awayVenue?.goalsFor ?? null,
      awayVenueGoalsAgainst: classicInputs?.awayVenue?.goalsAgainst ?? null,
      awayVenueMatches: classicInputs?.awayVenue?.matchesPlayed ?? null,
      serverLambdaHome: classicInputs?.serverLambdas?.lambdaHome ?? null,
      serverLambdaAway: classicInputs?.serverLambdas?.lambdaAway ?? null,
    });
    return {
      ...modelOutput,
      matrix: buildPoissonMatrix(
        modelOutput.lambdaHome,
        modelOutput.lambdaAway,
        DEFAULT_MAX_GOALS_BUCKET,
        DIXON_COLES_RHO,
      ).matrix,
    };
  }, [awayStats, classicInputs, hasStats, homeStats]);

  useEffect(() => {
    if (!calibrationQuery.error || calibrationWarnedRef.current) return;
    calibrationWarnedRef.current = true;
    logger.warn('Match.PreMatch.Compare.Classic.HalfTimeCalibration.Fallback', {
      homeTeamId: props.homeTeamId,
      awayTeamId: props.awayTeamId,
      leagueId: props.leagueId,
      seasonId: props.seasonId ?? null,
      message: calibrationQuery.error.message,
    });
  }, [calibrationQuery.error, props.awayTeamId, props.homeTeamId, props.leagueId, props.seasonId]);

  const homeFirstHalfShare = calibrationQuery.data?.homeShare ?? DEFAULT_FIRST_HALF_SHARE;
  const awayFirstHalfShare = calibrationQuery.data?.awayShare ?? DEFAULT_FIRST_HALF_SHARE;
  const firstHalfMatrix = useMemo(() => {
    if (!model) return null;
    return buildPoissonMatrix(
      model.lambdaHome * homeFirstHalfShare,
      model.lambdaAway * awayFirstHalfShare,
      DEFAULT_MAX_GOALS_BUCKET,
      DIXON_COLES_RHO,
    ).matrix;
  }, [awayFirstHalfShare, homeFirstHalfShare, model]);
  const secondHalfMatrix = useMemo(() => {
    if (!model) return null;
    return buildPoissonMatrix(
      Math.max(model.lambdaHome * (1 - homeFirstHalfShare), 0),
      Math.max(model.lambdaAway * (1 - awayFirstHalfShare), 0),
      DEFAULT_MAX_GOALS_BUCKET,
      DIXON_COLES_RHO,
    ).matrix;
  }, [awayFirstHalfShare, homeFirstHalfShare, model]);

  return { calibrationQuery, firstHalfMatrix, hasStats, model, secondHalfMatrix, statsQuery };
}
