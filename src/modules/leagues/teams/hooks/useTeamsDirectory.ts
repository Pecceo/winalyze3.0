// File: src/modules/leagues/teams/hooks/useTeamsDirectory.ts
// Descrizione: Hook directory squadre: anagrafica + posizione/punti/forma (standings condivise),
//   con ordinamento Classifica / A–Z / Forma.
// Responsabilità: Comporre le due sorgenti in righe pronte per le card.
// Utilizzo: const d = useTeamsDirectory(leagueId, seasonId);

import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import { track } from '@/core/analytics';

import {
  fetchDirectoryStandings,
  resolveDirectoryStandings,
  validScopeId,
  type DirectoryStanding,
} from '../services/directoryStandings';

import { useTeams } from './useTeams';

export type TeamsSort = 'position' | 'alpha' | 'form';

export type TeamDirectoryRow = {
  id: string;
  name: string;
  logo: string | null;
  position: number | null;
  points: number | null;
  form: string | null;
  formScore: number;
  groupName?: string | null;
};

const SCOPE = 'leagues.teams';

// Punteggio forma: V=3, N=1, P=0 sugli ultimi 5 risultati.
export function computeFormScore(form: string | null): number {
  if (!form) return -1;
  return form
    .split('')
    .slice(0, 5)
    .reduce((score, result) => score + (result === 'W' ? 3 : result === 'D' ? 1 : 0), 0);
}

export function useTeamsDirectory(leagueId: string, seasonId?: string | number | null) {
  const teams = useTeams(leagueId, seasonId);
  // Vetrina in stile MLS: ordine alfabetico di default (nessun controllo visibile).
  const [sort, setSortState] = useState<TeamsSort>('alpha');

  const scopeReady = validScopeId(leagueId) && validScopeId(seasonId);
  const standingsQ = useQuery<DirectoryStanding[], Error>({
    queryKey: ['leagues', 'teams', 'directoryStandings', String(leagueId), String(seasonId)],
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      fetchDirectoryStandings(leagueId, seasonId as string | number, signal),
    enabled: scopeReady,
    staleTime: 20 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const setSort = useCallback((next: TeamsSort) => {
    setSortState(next);
    track('Leagues.Teams.Sort.Changed', { scope: SCOPE, sort: next });
  }, []);

  const rows = useMemo<TeamDirectoryRow[]>(() => {
    const standingsByTeam = resolveDirectoryStandings(standingsQ.data ?? []).resolved;
    const list = teams.data.map((team) => {
      const standing = standingsByTeam.get(String(team.id)) ?? null;
      const form = standing?.form ?? null;
      return {
        id: team.id,
        name: team.name,
        logo: team.logo ?? null,
        position: standing?.position ?? null,
        points: standing?.points ?? null,
        form,
        formScore: computeFormScore(form),
        groupName: standing?.groupName ?? null,
      };
    });

    list.sort((a, b) => {
      if (sort === 'alpha')
        return (
          a.name.localeCompare(b.name, 'it', { sensitivity: 'base' }) || a.id.localeCompare(b.id)
        );
      if (sort === 'form') {
        if (b.formScore !== a.formScore) return b.formScore - a.formScore;
        return (a.position ?? 99) - (b.position ?? 99);
      }
      const ap = a.position ?? Number.MAX_SAFE_INTEGER;
      const bp = b.position ?? Number.MAX_SAFE_INTEGER;
      if (ap !== bp) return ap - bp;
      return a.name.localeCompare(b.name, 'it', { sensitivity: 'base' });
    });
    return list;
  }, [teams.data, standingsQ.data, sort]);

  const hasStandings = (standingsQ.data ?? []).length > 0;

  return {
    rows,
    sort,
    setSort,
    hasStandings,
    loading: teams.loading,
    errorMessage: teams.errorMessage,
    standingsLoading: scopeReady && standingsQ.isLoading,
    standingsError: standingsQ.error ?? null,
    ambiguousStandings:
      scopeReady &&
      !standingsQ.isLoading &&
      !standingsQ.isError &&
      (resolveDirectoryStandings(standingsQ.data ?? []).ambiguous.size > 0 ||
        rows.some((row) => row.position === null || row.points === null || !row.form)),
    refreshStandings: () => standingsQ.refetch(),
    refresh: () => {
      void teams.refresh();
      void standingsQ.refetch();
    },
  } as const;
}
