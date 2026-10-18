// File: src/modules/homepage/duels/hooks/useResolveFixture.ts
// Descrizione: Hook TanStack Query per risolvere il fixtureId tra due squadre.
// Responsabilità: Incapsulare la chiamata a resolveUpcomingFixtureId con queryKey stabile e abilitazione controllata.

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { z } from 'zod';

import { logger } from '@/src/core/logger/logger';

import { DUELS_SCOPE } from '../constants/scope';
import { resolveUpcomingFixtureId } from '../services/fixtures';
import { duelsQueryKeys } from '../services/queryKeys';

// Zod schema del risultato (EX-CT-25)
const FixtureIdResultSchema = z.union([z.number(), z.null()]);

export function useResolveFixture(
  homeTeamId?: string | number,
  awayTeamId?: string | number,
  leagueId?: string | number,
  seasonId?: string | number | null,
) {
  // Normalizzazione input (EX-CT-24)
  const home = homeTeamId ? String(homeTeamId) : undefined;
  const away = awayTeamId ? String(awayTeamId) : undefined;
  const league = leagueId ? String(leagueId) : undefined;
  const season =
    seasonId !== null && seasonId !== undefined && seasonId !== '' ? String(seasonId) : undefined;
  const enabled = Boolean(home && away);

  const abortController = useMemo(() => new AbortController(), [home, away, league, season]);
  useEffect(() => () => abortController.abort(), [abortController]);
  const t0 = useMemo(() => Date.now(), [home, away, league, season]);

  const query = useQuery<number | null, Error>({
    queryKey: duelsQueryKeys.fixture.resolve(
      home ?? 'none',
      away ?? 'none',
      league ?? 'any',
      season ?? 'any',
    ),
    enabled,
    staleTime: 10 * 60 * 1000, // 10 min (EX-CT-22)
    retry: 1,
    queryFn: async () => {
      const raw = await resolveUpcomingFixtureId({
        homeTeamId: home!,
        awayTeamId: away!,
        leagueId: league,
        seasonId: season,
        signal: abortController.signal,
      });
      const parsed = FixtureIdResultSchema.safeParse(raw);
      if (!parsed.success) {
        logger.warn(DUELS_SCOPE, 'fixture:resolve:invalid-shape', {
          issues: parsed.error.issues.length,
        });
        return null;
      }
      return parsed.data;
    },
  });

  useEffect(() => {
    if (query.data !== undefined) {
      const ms = Date.now() - t0;
      logger.info(DUELS_SCOPE, 'fixture:resolve:success', {
        homeTeamId: home,
        awayTeamId: away,
        leagueId: league ?? 'any',
        seasonId: season ?? 'any',
        fixtureId: query.data ?? null,
        ms,
      });
      if (query.data === null) {
        logger.warn(DUELS_SCOPE, 'fixture:resolve:empty', {
          homeTeamId: home,
          awayTeamId: away,
          leagueId: league ?? 'any',
          seasonId: season ?? 'any',
          ms,
        });
      }
    }
  }, [query.data, t0, home, away, league, season]);

  useEffect(() => {
    if (query.error) {
      const ms = Date.now() - t0;
      logger.error(DUELS_SCOPE, 'fixture:resolve:error', {
        homeTeamId: home,
        awayTeamId: away,
        leagueId: league ?? 'any',
        seasonId: season ?? 'any',
        message: query.error.message,
        ms,
      });
    }
  }, [query.error, t0, home, away, league, season]);

  return {
    loading: query.isLoading,
    data: query.data ?? null,
    error: query.error ?? null,
    refetch: () => query.refetch(),
  };
}
