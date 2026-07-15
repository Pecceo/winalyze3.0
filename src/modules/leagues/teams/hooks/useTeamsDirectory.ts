// File: src/modules/leagues/teams/hooks/useTeamsDirectory.ts
// Descrizione: Hook directory squadre: anagrafica + posizione/punti/forma (standings condivise)
//   + prossima partita, con ordinamento Classifica / A–Z / Forma.
// Responsabilità: Comporre le tre sorgenti in righe pronte per le card.
// Utilizzo: const d = useTeamsDirectory(leagueId, seasonId);

import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import { track } from '@/core/analytics';
import { getStandingsByLeague, standingsKeys, type Standing } from '@/modules/leagues/standings';

import {
  fetchNextFixtures,
  type NextFixture,
  type NextFixturesMap,
} from '../services/fetchNextFixtures';
import { leaguesTeamsQueryKeys } from '../services/queryKeys';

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
  nextFixture: NextFixture | null;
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

  const standingsQ = useQuery<Standing[], Error>({
    queryKey: standingsKeys.league(leagueId, seasonId),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getStandingsByLeague({
        leagueId,
        ...(seasonId !== undefined ? { seasonId } : {}),
        ...(signal ? { signal } : {}),
      }),
    enabled: Boolean(leagueId),
    staleTime: 20 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const nextFixturesQ = useQuery<NextFixturesMap, Error>({
    queryKey: leaguesTeamsQueryKeys.nextFixtures(leagueId, seasonId),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      fetchNextFixtures(leagueId, seasonId ?? null, signal),
    enabled: Boolean(leagueId) && seasonId !== null && seasonId !== undefined,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const setSort = useCallback((next: TeamsSort) => {
    setSortState(next);
    track('Leagues.Teams.Sort.Changed', { scope: SCOPE, sort: next });
  }, []);

  const rows = useMemo<TeamDirectoryRow[]>(() => {
    const standingsByTeam = new Map<
      string,
      { position: number; points: number; form: string | null }
    >();
    (standingsQ.data ?? []).forEach((item, index) => {
      standingsByTeam.set(String(item.team_id), {
        position: item.position ?? index + 1,
        points: item.points,
        form: item.form ?? null,
      });
    });
    const nextMap = nextFixturesQ.data ?? {};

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
        nextFixture: nextMap[String(team.id)] ?? null,
      };
    });

    list.sort((a, b) => {
      if (sort === 'alpha') return a.name.localeCompare(b.name, 'it', { sensitivity: 'base' });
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
  }, [teams.data, standingsQ.data, nextFixturesQ.data, sort]);

  const hasStandings = (standingsQ.data ?? []).length > 0;

  return {
    rows,
    sort,
    setSort,
    hasStandings,
    loading: teams.loading,
    errorMessage: teams.errorMessage,
    refresh: () => {
      void teams.refresh();
      void standingsQ.refetch();
      void nextFixturesQ.refetch();
    },
  } as const;
}
