import { useCallback, useEffect, useRef, useState } from 'react';

import { supabase } from '@/core/supabase';
import {
  getLeagueHeaderReadModel,
  type LeagueHeaderReadModel,
} from '@/modules/route-headers/services';
import { ld } from '@/src/modules/leagues/detail/i18n/register';

type State = {
  leagueId: string | null;
  model: LeagueHeaderReadModel | null;
  loading: boolean;
  pendingSeason: number | null;
  error: string | null;
};

export function useLeagueDetailModel(leagueId: string | null, hidden: boolean) {
  const [state, setState] = useState<State>({
    leagueId,
    model: null,
    loading: true,
    pendingSeason: null,
    error: null,
  });
  const sequence = useRef(0);
  const request = useRef<AbortController | null>(null);
  const retrySeason = useRef<number | null>(null);
  const load = useCallback(
    async (season: number | null) => {
      const id = ++sequence.current;
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      retrySeason.current = season;
      setState((old) => ({
        leagueId,
        model: season !== null && old.leagueId === leagueId ? old.model : null,
        loading: season === null,
        pendingSeason: season,
        error: null,
      }));
      const timeout = setTimeout(() => controller.abort(), 20000);
      try {
        if (!leagueId || !/^[1-9]\d*$/.test(leagueId) || !supabase) throw new Error('unavailable');
        const aborted = new Promise<never>((_, reject) => {
          controller.signal.addEventListener('abort', () => reject(new Error('aborted')), {
            once: true,
          });
        });
        const model = await Promise.race([
          getLeagueHeaderReadModel(leagueId, controller.signal, supabase, season),
          aborted,
        ]);
        if (id !== sequence.current) return;
        if (!model?.leagueData.season) {
          if (season !== null) throw new Error('unavailable');
          setState({
            leagueId,
            model: null,
            loading: false,
            pendingSeason: null,
            error: ld('state.noSeason', 'Nessuna stagione disponibile.'),
          });
          return;
        }
        setState({ leagueId, model, loading: false, pendingSeason: null, error: null });
      } catch {
        if (id !== sequence.current) return;
        setState((old) => ({
          ...old,
          loading: false,
          pendingSeason: null,
          error: ld(
            season === null ? 'state.openError' : 'state.seasonError',
            season === null
              ? 'Impossibile caricare la lega.'
              : 'Impossibile cambiare stagione. La stagione precedente resta selezionata.',
          ),
        }));
      } finally {
        clearTimeout(timeout);
      }
    },
    [leagueId],
  );
  useEffect(() => {
    if (!hidden) void load(null);
    return () => {
      sequence.current += 1;
      request.current?.abort();
    };
  }, [hidden, load]);
  const selectSeason = useCallback(
    (season: number) => {
      if (
        !state.model?.seasonOptions.some((option) => option.id === season) ||
        season === state.model.leagueData.season
      )
        return;
      void load(season);
    },
    [load, state.model],
  );
  const retry = useCallback(() => {
    void load(retrySeason.current);
  }, [load]);
  // A route param change must hide the previous league before effects run.
  return {
    ...(state.leagueId === leagueId
      ? state
      : { leagueId, model: null, loading: true, pendingSeason: null, error: null }),
    selectSeason,
    retry,
  };
}
