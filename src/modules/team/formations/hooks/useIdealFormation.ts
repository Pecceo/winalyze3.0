// File: src/modules/team/formations/hooks/useIdealFormation.ts
// Descrizione: Hook orchestratore per recuperare e trasformare la formazione ideale.
// Responsabilità: Incapsulare TanStack Query, logging ed eventi analytics.
// Utilizzo: const query = useIdealFormation(teamId);

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
// (nessun useEffect: logging spostato nelle callback di Query)

// Import componenti/moduli interni
import { track } from '@/core/analytics';
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';

import { FORMATIONS_QUERY_CONFIG } from '../constants/query';
import { getIdealFormation } from '../services/getIdealFormation';
import { teamFormationsKeys } from '../services/queryKeys';
import type { IdealFormation, PlayerInField } from '../types';

// Nome e ruolo: useIdealFormation — hook che orchestral il fetch e le telemetrie.
// Quando viene usata: nelle tab/team screen per ottenere la formazione ideale di una squadra.
// Note tecniche: applica caching TanStack Query e invia log/analytics solo quando cambiano gli stati.
export function useIdealFormation(
  teamId: string | number,
  competitionScope?: TeamCompetitionScope,
  enabled = true,
) {
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';
  const query = useQuery<IdealFormation>({
    queryKey: teamFormationsKeys.ideal(teamId, scopeKey),
    // EX-006: pass AbortSignal
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getIdealFormation(teamId, competitionScope, signal),
    // EX-005: guard per evitare fetch prematuro
    enabled: !!teamId && enabled,
    // EX-007: UX refetch
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    staleTime: FORMATIONS_QUERY_CONFIG.staleTimeMs,
    gcTime: FORMATIONS_QUERY_CONFIG.gcTimeMs,
  });
  // Telemetria render in effect per compatibilità con v5 (callbacks non usate)
  useEffect(() => {
    if (!query.data) return;
    const rows = new Set<number>(query.data.players.map((player: PlayerInField) => player.row))
      .size;
    track('Team.Formations.Rendered', {
      teamId,
      rows,
      count: query.data.players.length,
    });
  }, [query.data, teamId]);
  return query;
}
