// File: src/modules/player/statistics/hooks/usePlayerStatistics.ts
// Descrizione: Hook orchestratore del tab Statistiche giocatore.
// Responsabilità: Gestire stato filtro/per90, eseguire query TanStack, tracciare interazioni.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen.

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';

import { getPlayerStats } from '../services/getPlayerStats';
import { queryKeys } from '../services/queryKeys';
import { PlayerStatsRowSchema } from '../services/schemas';
import type { PlayerStatsRow } from '../types';

// SCOPE locale per analytics del modulo statistics
const SCOPE = 'Player.Statistics' as const;
type MutablePlayerStatsRow = PlayerStatsRow & Record<string, number | string | null | undefined>;

const STAT_ALIAS_PAIRS = [
  ['dribble_attempts', 'dribble_attemps'],
  ['aerials_won', 'areals_won'],
  ['aerials_lost', 'areals_lost'],
  ['aerials_won_percentage', 'areals_won_percentage'],
  ['long_balls_won_percentage', 'long_balls_percentage'],
] as const;

function copyStatAliasValues(out: MutablePlayerStatsRow) {
  STAT_ALIAS_PAIRS.forEach(([canonical, legacy]) => {
    (['_avg', '_per90'] as const).forEach((suffix) => {
      const canonicalKey = `${canonical}${suffix}`;
      const legacyKey = `${legacy}${suffix}`;
      if (out[canonicalKey] === undefined) {
        out[canonicalKey] = out[legacyKey] ?? 0;
      }
    });
  });
}

export function usePlayerStatistics(
  playerId: string | number,
  competitionScope?: PlayerCompetitionScope,
) {
  // Stato e variabili locali
  const [filter, setFilter] = useState<'all' | 'home' | 'away'>('all');
  const [per90, setPer90] = useState(false);
  const queryClient = useQueryClient();
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';

  // Normalizzazione completa: qualsiasi numero non valido diventa 0 (fail-soft)
  const normalizeNumber = (v: unknown) => (typeof v === 'number' ? v : 0);
  const normalizeAll = (r: PlayerStatsRow) => {
    const out: MutablePlayerStatsRow = { ...r };
    (Object.keys(out) as Array<keyof PlayerStatsRow>).forEach((key) => {
      if (key === 'player_id' || key === 'league_id' || key === 'season_id') return;
      const val = out[key];
      if (val === undefined) {
        out[key] = 0;
      } else if (typeof val === 'number' || val === null) {
        out[key] = normalizeNumber(val);
      }
    });
    copyStatAliasValues(out);
    return out;
  };

  // Data fetching
  const query = useQuery({
    queryKey: queryKeys.stats(playerId, filter, per90, scopeKey),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getPlayerStats({
        playerId,
        filter,
        per90,
        ...(signal ? { signal } : {}),
        ...(competitionScope ? { competitionScope } : {}),
      }),
    // Cache strategy: dati poco dinamici → aumentiamo l'intervallo
    staleTime: 6 * 60 * 60 * 1000, // 6 ore
    gcTime: 24 * 60 * 60 * 1000, // 24 ore
    // UX: evitiamo refetch su focus per prevenire flicker, manteniamo reconnect
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    // Evita fetch prematuro finché l'ID non è disponibile
    enabled: !!playerId,
    // Normalizziamo/ordiniamo i dati prima del rendering
    select: (row: PlayerStatsRow | null) => {
      if (!row) return null;
      const parsed = PlayerStatsRowSchema.safeParse(row);
      if (!parsed.success) {
        logger.warn(`${SCOPE}.Hook.Select.ParseWarn`, parsed.error);
        track(`${SCOPE}.Hook.Select.ZodWarn`, { code: 'zod', msg: 'row-invalid' });
      }
      return normalizeAll(row as PlayerStatsRow);
    },
  });

  // Prefetch di entrambe le varianti (avg e per90) all'apertura tab per toggle istantaneo
  useEffect(() => {
    if (process.env.NODE_ENV === 'test') return;
    if (!playerId) return;
    const variants: boolean[] = [false, true];
    variants.forEach((p) => {
      const key = queryKeys.stats(playerId, filter, p, scopeKey);
      queryClient.prefetchQuery({
        queryKey: key,
        queryFn: ({ signal }: { signal?: AbortSignal }) =>
          getPlayerStats({
            playerId,
            filter,
            per90: p,
            ...(signal ? { signal } : {}),
            ...(competitionScope ? { competitionScope } : {}),
          }),
        staleTime: 6 * 60 * 60 * 1000,
      });
    });
  }, [competitionScope, filter, playerId, queryClient, scopeKey]);

  // Telemetria separata via effetti (compatibile con versioni che non accettano onSuccess/onError nelle options)
  useEffect(() => {
    if (query.isSuccess) {
      if (query.data) {
        track(`${SCOPE}.Fetch.Hook.Success`, { playerId, filter, per90, count: 1 });
      } else {
        track(`${SCOPE}.Fetch.Hook.Empty`, { playerId, filter, per90 });
      }
    }
  }, [query.isSuccess, query.data, playerId, filter, per90]);

  useEffect(() => {
    if (query.isError) {
      const err = query.error as unknown;
      track(`${SCOPE}.Fetch.Hook.Error`, {
        playerId,
        filter,
        per90,
        msg: err instanceof Error ? err.message : 'unknown',
      });
    }
  }, [query.isError, query.error, playerId, filter, per90]);

  const row: PlayerStatsRow | null = query.data ?? null;
  const suffix = (per90 ? '_per90' : '_avg') as '_per90' | '_avg';

  // Handlers + analytics
  const setFilterStable = useCallback((f: 'all' | 'home' | 'away') => {
    track(`${SCOPE}.Filter.Changed`, { filter: f });
    setFilter(f);
  }, []);

  const togglePer90Stable = useCallback(() => {
    const next = !per90;
    track(`${SCOPE}.Per90.Toggled`, { isPer90: next });
    setPer90(next);
  }, [per90]);

  const actions = useMemo(
    () => ({
      setFilter: setFilterStable,
      togglePer90: togglePer90Stable,
    }),
    [setFilterStable, togglePer90Stable],
  );

  return { filter, per90, suffix, row, query, actions } as const;
}
