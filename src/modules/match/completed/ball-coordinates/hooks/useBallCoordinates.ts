// File: src/modules/match/completed/ball-coordinates/hooks/useBallCoordinates.ts
// Scopo: orchestrare fetch, filtro squadra, vista (campo/porta) e sintesi tiri per squadra.
// Note: usa TanStack Query v5 e centralizza logging/analytics.

import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

import { getBallCoordinates } from '../services/getBallCoordinates';
import { queryKeys } from '../services/queryKeys';
import type { BallCoordinateShot, BallCoordinatesResult, ShotView, TeamFilter } from '../types';
import { computeTeamShotSummary, type TeamShotSummary } from '../utils/shots';

export type UseBallCoordinatesParams = {
  fixtureId: string | number;
  homeTeamId: string | number;
  awayTeamId: string | number;
  enabled?: boolean;
  initialFilter?: TeamFilter;
};

const sortByTime = (list: BallCoordinateShot[]): BallCoordinateShot[] =>
  [...list].sort((a, b) => {
    const ta = typeof a.time === 'number' ? a.time : Number.POSITIVE_INFINITY;
    const tb = typeof b.time === 'number' ? b.time : Number.POSITIVE_INFINITY;
    return ta - tb;
  });

export function useBallCoordinates({
  enabled = true,
  fixtureId,
  homeTeamId,
  awayTeamId,
  initialFilter = 'home',
}: UseBallCoordinatesParams) {
  const [filter, setFilterState] = useState<TeamFilter>(initialFilter);
  const [view, setViewState] = useState<ShotView>('pitch');

  useEffect(() => {
    setFilterState(initialFilter);
    setViewState('pitch');
  }, [fixtureId, initialFilter]);

  const hasValue = (value: string | number | null | undefined) => {
    if (value === null || value === undefined) return false;
    if (typeof value === 'string') return value.trim().length > 0;
    return true;
  };

  const queryEnabled =
    enabled && hasValue(fixtureId) && hasValue(homeTeamId) && hasValue(awayTeamId);

  const {
    data,
    isLoading: queryLoading,
    isError: queryError,
    refetch,
  } = useQuery<BallCoordinatesResult>({
    queryKey: queryKeys.matchCompletedBallCoordinates(fixtureId),
    queryFn: ({ signal }: { signal: AbortSignal }) => getBallCoordinates(fixtureId, signal),
    enabled: queryEnabled,
    staleTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  useEffect(() => {
    if (!queryEnabled) return;
    if (!queryError) return;
    logger.error('Match.Completed.BallCoordinates.Error', {
      fixtureId: String(fixtureId),
      message: 'Query error',
    });
  }, [queryError, queryEnabled, fixtureId]);

  const status = data?.status;
  const isLoading = queryEnabled ? queryLoading : false;
  const isError = queryEnabled ? queryError || status === 'error' : false;
  const tableMissing = status === 'tableMissing';
  const shotsAll = useMemo(() => (data?.status === 'success' ? data.shots : []), [data]);

  const { homeShots, awayShots, summaryHome, summaryAway } = useMemo(() => {
    const home = shotsAll.filter((shot) => String(shot.team_id ?? '') === String(homeTeamId));
    const away = shotsAll.filter((shot) => String(shot.team_id ?? '') === String(awayTeamId));
    return {
      homeShots: sortByTime(home),
      awayShots: sortByTime(away),
      summaryHome: computeTeamShotSummary(home),
      summaryAway: computeTeamShotSummary(away),
    };
  }, [shotsAll, homeTeamId, awayTeamId]);

  const shots = filter === 'home' ? homeShots : awayShots;
  const count = shots.length;
  const isEmpty = queryEnabled && !isLoading && status === 'empty';

  const setFilter = useCallback(
    (next: TeamFilter) => {
      setFilterState(next);
      track('Match.Completed.BallCoordinates.Filter.Changed', {
        fixtureId: String(fixtureId),
        filter: next,
      });
    },
    [fixtureId],
  );

  const setView = useCallback(
    (next: ShotView) => {
      setViewState(next);
      track('Match.Completed.BallCoordinates.View.Changed', {
        fixtureId: String(fixtureId),
        view: next,
      });
    },
    [fixtureId],
  );

  return {
    shots,
    count,
    tableMissing,
    filter,
    setFilter,
    view,
    setView,
    summaryHome,
    summaryAway,
    isLoading,
    isError,
    isEmpty,
    errorKind: data?.status === 'error' ? data.errorKind : null,
    refetch,
  } as const;
}

export type UseBallCoordinatesResult = ReturnType<typeof useBallCoordinates>;
export type { TeamShotSummary };
