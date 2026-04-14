import { useEffect } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

type SuccessTelemetry = {
  logPayload?: Record<string, unknown>;
};

type QueryTelemetryOptions = {
  disabled?: boolean;
  error: unknown;
  errorPayload?: Record<string, unknown>;
  scope: string;
  success: SuccessTelemetry | null;
};

type UsePlayerSynopsisAnalyticsOptions = {
  generalStatsError: unknown;
  overviewError: unknown;
  playerId: string;
  prosCount: number;
  consCount: number;
  ratingsCount: number;
  ratingsError: unknown;
  seasonStatsError: unknown;
  sidelinedError: unknown;
  superpowersError: unknown;
};

export function usePlayerSynopsisQueryTelemetry({
  disabled,
  error,
  errorPayload,
  scope,
  success,
}: QueryTelemetryOptions) {
  useEffect(() => {
    if (disabled || !success) {
      return;
    }

    logger.info(`Player.Synopsis.${scope}.onSuccess`, success.logPayload ?? {});
    track(`Player.Synopsis.${scope}.Success`);
  }, [disabled, scope, success]);

  useEffect(() => {
    if (disabled || !error) {
      return;
    }

    logger.error(`Player.Synopsis.${scope}.onError`, {
      ...errorPayload,
      error,
    });
    track(`Player.Synopsis.${scope}.Error`);
  }, [disabled, error, errorPayload, scope]);
}

export function usePlayerSynopsisAnalytics({
  consCount,
  generalStatsError,
  overviewError,
  playerId,
  prosCount,
  ratingsCount,
  ratingsError,
  seasonStatsError,
  sidelinedError,
  superpowersError,
}: UsePlayerSynopsisAnalyticsOptions) {
  useEffect(() => {
    track('Player.Synopsis.Opened');
  }, []);

  useEffect(() => {
    if (prosCount > 0 || consCount > 0) {
      track('Player.Synopsis.ProsCons.Generated');
    }
  }, [consCount, prosCount]);

  useEffect(() => {
    if (ratingsCount > 0) {
      track('Player.Synopsis.PositionRatings.Rendered');
    }
  }, [ratingsCount]);

  useEffect(() => {
    const anyError =
      overviewError ||
      generalStatsError ||
      seasonStatsError ||
      sidelinedError ||
      ratingsError ||
      superpowersError;

    if (!anyError) {
      return;
    }

    logger.error('Player.Synopsis.Error', {
      generalStatsError,
      message: anyError instanceof Error ? anyError.message : undefined,
      overviewError,
      playerId,
      ratingsError,
      scope: 'usePlayerSynopsis',
      seasonStatsError,
      sidelinedError,
      superpowersError,
    });
  }, [
    generalStatsError,
    overviewError,
    playerId,
    ratingsError,
    seasonStatsError,
    sidelinedError,
    superpowersError,
  ]);
}
