// File: src/modules/match/upcoming/compare/services/queries.ts
// Descrizione: Hook TanStack Query per il fetch/caching delle statistiche di confronto pre-partita.
// Responsabilità: Incapsulare getCompareStats con chiavi, retry/backoff e tempi di cache.
// Utilizzo: Usato dagli screen o hooks di orchestrazione per ottenere i dati.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';

// Import componenti/moduli interni
import type { GetCompareStatsParams, GetCompareStatsResult } from './getCompareStats';
import { getCompareStats } from './getCompareStats';
import { getCompareV2Fouls } from './getCompareV2Fouls';
import type { GetHalfTimeCalibrationParams } from './getHalfTimeCalibration';
import { getHalfTimeCalibration } from './getHalfTimeCalibration';
import { compareHalfTimeCalibrationKey, compareStatsKey, compareV2FoulsKey } from './queryKeys';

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

export function useCompareV2FoulsQuery(fixtureId?: string) {
  const normalized = fixtureId?.trim() ?? '';
  const enabled = Number.isInteger(Number(normalized)) && Number(normalized) > 0;
  return useQuery({
    queryKey: compareV2FoulsKey(normalized),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getCompareV2Fouls({ fixtureId: normalized, signal }),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled,
  });
}
