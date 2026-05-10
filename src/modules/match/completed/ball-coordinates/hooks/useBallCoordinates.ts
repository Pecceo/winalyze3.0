// File: src/modules/match/completed/ball-coordinates/hooks/useBallCoordinates.ts
// Scopo: orchestrare fetch, filtro per squadra, ordinamento e selezione shot.
// Note: usa TanStack Query v5 e centralizza logging/analytics.

import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

import { getBallCoordinates } from '../services/getBallCoordinates';
import { queryKeys } from '../services/queryKeys';
import type { BallCoordinateShot, BallCoordinatesResult, TeamFilter } from '../types';

export type UseBallCoordinatesParams = {
  fixtureId: string | number;
  homeTeamId: string | number;
  awayTeamId: string | number;
  enabled?: boolean;
  initialFilter?: TeamFilter;
};

export function useBallCoordinates({
  enabled = true,
  fixtureId,
  homeTeamId,
  awayTeamId,
  initialFilter = 'home',
}: UseBallCoordinatesParams) {
  const [filter, setFilter] = useState<TeamFilter>(initialFilter);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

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

  const isLoading = queryEnabled ? queryLoading : false;
  const isError = queryEnabled ? queryError : false;

  const teamId = filter === 'home' ? String(homeTeamId) : String(awayTeamId);

  const shotsAll = data?.shots ?? [];
  const tableMissing = Boolean(data?.tableMissing);

  const shots = useMemo<BallCoordinateShot[]>(() => {
    if (!queryEnabled) return [];

    const validShots = shotsAll.filter(
      (
        shot: BallCoordinateShot | null | undefined,
      ): shot is BallCoordinateShot & { time: number } => {
        if (!shot) return false;
        if (String(shot.team_id ?? '') !== teamId) return false;
        return typeof shot.time === 'number' && Number.isFinite(shot.time);
      },
    );

    return [...validShots].sort((a, b) => a.time - b.time);
  }, [shotsAll, teamId, queryEnabled]);

  const count = shots.length;
  const isEmpty = queryEnabled && !isLoading && !isError && !tableMissing && count === 0;

  const selectedShot = count > 0 ? shots[((selectedIndex % count) + count) % count] : undefined;

  const onChangeFilter = useCallback(
    (next: TeamFilter) => {
      setFilter(next);
      setSelectedIndex(0);
      track('Match.Completed.BallCoordinates.Filter.Changed', {
        fixtureId: String(fixtureId),
        filter: next,
      });
    },
    [fixtureId],
  );

  const selectIndex = useCallback(
    (idx: number) => {
      if (count === 0) return;
      const bounded = ((idx % count) + count) % count;
      setSelectedIndex(bounded);
      const shot = shots[bounded];
      track('Match.Completed.BallCoordinates.Shot.Selected', {
        fixtureId: String(fixtureId),
        index: bounded,
        shotId: String(shot?.id ?? ''),
        time: shot?.time ?? null,
      });
    },
    [count, shots, fixtureId],
  );

  const next = useCallback(() => selectIndex(selectedIndex + 1), [selectIndex, selectedIndex]);
  const prev = useCallback(() => selectIndex(selectedIndex - 1), [selectIndex, selectedIndex]);

  return {
    // data
    shots,
    count,
    tableMissing,
    selectedShot,
    // state
    filter,
    setFilter: onChangeFilter,
    selectedIndex,
    selectIndex,
    // status
    isLoading,
    isError,
    isEmpty,
    // actions
    next,
    prev,
    refetch,
  } as const;
}
