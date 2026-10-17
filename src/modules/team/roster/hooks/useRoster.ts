// File: src/modules/team/roster/hooks/useRoster.ts
// Descrizione: Hook per orchestrare fetching, filtro ruolo e (opzionale) ricerca.
// Responsabilità: Incapsulare TanStack Query e logica di filtro client.
// Utilizzo: const { data, isLoading, roleFilter, setRole } = useRoster(teamId)

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';

import { getRoster } from '../services/getRoster';
// Import servizi
import { rosterKeys } from '../services/queryKeys';
import type { Player, Role, RosterData } from '../types';

export type RoleFilter = 'ALL' | 'GK' | 'DEF' | 'MID' | 'ATT';

const ROLE_MAP: Record<RoleFilter, Role | null> = {
  ALL: null,
  GK: 'Goalkeeper',
  DEF: 'Defender',
  MID: 'Midfielder',
  ATT: 'Attacker',
};

/**
 * useRoster
 *
 * Cosa restituisce:
 * - `data`: lista di giocatori già filtrata (per ruolo e ricerca)
 * - `rawData`: lista originale non filtrata (utile per conteggi totali o messaggi “nessun risultato”)
 * - `coach`: allenatore della squadra (se presente)
 * - stato TanStack Query (`isLoading`, `isError`, `isSuccess`, ecc.)
 * - controlli: `roleFilter`, `setRole`, `search`, `setSearch`
 *
 * Esempio d’uso: mostrare “nessun risultato” quando `rawData` ha elementi ma `data` è vuota.
 */
export function useRoster(teamId: string, competitionScope?: TeamCompetitionScope) {
  // Stato e variabili locali
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [search, setSearch] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');

  // Effetti
  useEffect(() => {
    track('Team.Roster.Opened', { teamId });
  }, [teamId]);

  // Debounce della search per roster lunghi
  useEffect(() => {
    const h = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(h);
  }, [search]);

  const scopeKey = competitionScope?.cacheKey ?? 'all:none';

  // Fetching
  const {
    data: rosterData,
    isError,
    isLoading,
    isSuccess,
    refetch,
  } = useQuery({
    queryKey: rosterKeys.list(teamId, scopeKey),
    // TanStack Query v5 passa AbortSignal al queryFn
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getRoster(teamId, signal, undefined, competitionScope),
    // Proietta solo i campi necessari alla UI per evitare re-render superflui
    select: (payload: RosterData) => ({
      players: payload.players.map(
        (p) =>
          ({
            id: p.id,
            display_name: p.display_name,
            image_path: p.image_path ?? null,
            jersey: p.jersey ?? null,
            captain: p.captain ?? null,
            role: p.role ?? null,
            detailed_position: p.detailed_position ?? null,
            country: p.country ?? null,
          }) as Player,
      ),
      coach: payload.coach
        ? {
            id: payload.coach.id,
            display_name: payload.coach.display_name,
            image_path: payload.coach.image_path ?? null,
            country: payload.coach.country ?? null,
          }
        : null,
    }),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    enabled: !!teamId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  // Derivazioni
  const filtered = useMemo(() => {
    const base = (rosterData?.players ?? []) as Player[];
    const byRole = ROLE_MAP[roleFilter]
      ? base.filter((p: Player) => p.role === ROLE_MAP[roleFilter]!)
      : base;
    const bySearch = debouncedSearch
      ? byRole.filter((p: Player) =>
          (p.display_name ?? '').toLowerCase().includes(debouncedSearch.toLowerCase()),
        )
      : byRole;
    return bySearch;
  }, [debouncedSearch, roleFilter, rosterData?.players]);

  // Analytics on filter change
  // Handlers
  const setRole = useCallback((next: RoleFilter) => {
    setRoleFilter(next);
    track('Team.Roster.Filter.Changed', { role: ROLE_MAP[next] ?? 'All' });
  }, []);

  const setSearchStable = useCallback((value: string) => {
    setSearch(value);
  }, []);

  // Export (shape dell'hook)
  return {
    data: filtered as Player[],
    rawData: (rosterData?.players ?? []) as Player[],
    coach: rosterData?.coach ?? null,
    isError,
    isLoading,
    isSuccess,
    refetch,
    roleFilter,
    setRole,
    search,
    setSearch: setSearchStable,
  } as const;
}
