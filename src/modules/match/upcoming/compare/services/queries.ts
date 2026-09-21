// File: src/modules/match/upcoming/compare/services/queries.ts
// Descrizione: Hook TanStack Query per il fetch/caching delle statistiche di confronto pre-partita.
// Responsabilità: Incapsulare getCompareStats con chiavi, retry/backoff e tempi di cache.
// Utilizzo: Usato dagli screen o hooks di orchestrazione per ottenere i dati.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';

// Import componenti/moduli interni
import { getCompareV2Payload, type CompareV2Payload } from './compareV2';
import type {
  ClassicGoalModelInputs,
  GetClassicGoalModelInputsParams,
} from './getClassicGoalModelInputs';
import { getClassicGoalModelInputs } from './getClassicGoalModelInputs';
import type { GetCompareStatsParams, GetCompareStatsResult } from './getCompareStats';
import { getCompareStats } from './getCompareStats';
import type { GetHalfTimeCalibrationParams } from './getHalfTimeCalibration';
import { getHalfTimeCalibration } from './getHalfTimeCalibration';
import type { GetStatMarketsDataParams, StatMarketsData } from './getStatMarketsData';
import { getStatMarketsData } from './getStatMarketsData';
import {
  compareClassicModelKey,
  compareHalfTimeCalibrationKey,
  compareStatMarketsKey,
  compareStatsKey,
  compareV2Key,
} from './queryKeys';

export function useCompareV2Query(params: {
  fixtureId?: string | number | null;
  enabled?: boolean;
}) {
  const { fixtureId = null, enabled = true } = params;
  const numericFixtureId = Number(fixtureId);
  const shouldRun = enabled && Number.isInteger(numericFixtureId) && numericFixtureId > 0;

  return useQuery<CompareV2Payload | null, Error>({
    queryKey: compareV2Key(fixtureId),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getCompareV2Payload({ fixtureId: fixtureId!, signal }),
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: shouldRun,
  });
}

// Nome e ruolo: useCompareStatsQuery — wrapper TanStack Query per stats confronto pre-match.
// Quando viene usato: dagli screen/hook del modulo per ottenere i dati con caching.
// Note tecniche: usa chiave dedicata e tempi di cache conservativi per mobile.
type UseCompareStatsQueryParams = GetCompareStatsParams & { enabled?: boolean };

export function useCompareStatsQuery(params: UseCompareStatsQueryParams) {
  const { enabled = true, ...queryParams } = params;
  const key = compareStatsKey(queryParams);
  const shouldRun =
    enabled && Boolean(queryParams.homeTeamId && queryParams.awayTeamId && queryParams.leagueId);

  return useQuery<GetCompareStatsResult, Error>({
    queryKey: key,
    queryFn: ({ signal }: { signal: AbortSignal }) => getCompareStats({ ...queryParams, signal }),
    // Mantiene i dati precedenti durante il refetch per evitare flash vuoti
    placeholderData: (previousData: GetCompareStatsResult | undefined) => previousData,
    // Impostazioni conservative per mobile, ottimizzabili in seguito
    staleTime: 60_000, // 1 minuto
    gcTime: 5 * 60_000, // 5 minuti
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: shouldRun,
  });
}

type UseCompareHalfTimeCalibrationParams = Omit<GetHalfTimeCalibrationParams, 'signal'> & {
  enabled?: boolean;
};

export function useCompareHalfTimeCalibrationQuery(params: UseCompareHalfTimeCalibrationParams) {
  const { enabled = true, ...queryParams } = params;
  const key = compareHalfTimeCalibrationKey(queryParams);
  const shouldRun =
    enabled && Boolean(queryParams.homeTeamId && queryParams.awayTeamId && queryParams.leagueId);

  return useQuery({
    queryKey: key,
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getHalfTimeCalibration({ ...queryParams, signal }),
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: shouldRun,
  });
}

type UseCompareClassicModelParams = Omit<GetClassicGoalModelInputsParams, 'signal'> & {
  enabled?: boolean;
};

// Input extra (venue split + lambda server) per il modello gol classico.
// Non-bloccante: il service torna null-parts e la view ripiega sul modello base.
export function useCompareClassicModelQuery(params: UseCompareClassicModelParams) {
  const { enabled = true, ...queryParams } = params;
  const key = compareClassicModelKey(queryParams);
  const shouldRun =
    enabled && Boolean(queryParams.homeTeamId && queryParams.awayTeamId && queryParams.leagueId);

  return useQuery<ClassicGoalModelInputs, Error>({
    queryKey: key,
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getClassicGoalModelInputs({ ...queryParams, signal }),
    placeholderData: (previousData: ClassicGoalModelInputs | undefined) => previousData,
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: shouldRun,
  });
}

type UseCompareStatMarketsParams = Omit<GetStatMarketsDataParams, 'signal'> & {
  enabled?: boolean;
};

// Dati venue-split + medie lega per i mercati statistici. Non-bloccante.
export function useCompareStatMarketsQuery(params: UseCompareStatMarketsParams) {
  const { enabled = true, ...queryParams } = params;
  const key = compareStatMarketsKey(queryParams);
  const shouldRun =
    enabled && Boolean(queryParams.homeTeamId && queryParams.awayTeamId && queryParams.leagueId);

  return useQuery<StatMarketsData, Error>({
    queryKey: key,
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getStatMarketsData({ ...queryParams, signal }),
    placeholderData: (previousData: StatMarketsData | undefined) => previousData,
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: shouldRun,
  });
}
