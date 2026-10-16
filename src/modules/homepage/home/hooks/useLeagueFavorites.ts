// File: src/modules/homepage/home/hooks/useLeagueFavorites.ts
// Hook per la gestione dei campionati preferiti (persistenza locale + derive UI).

import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  loadFavoriteLeagueIds,
  pruneFavoriteLeagueIds,
  saveFavoriteLeagueIds,
  toggleFavoriteLeagueId,
} from '../lib/favorites';
import type { League } from '../types';

function byLeagueNameAsc(a: League, b: League): number {
  const aName = (a.name ?? '').trim();
  const bName = (b.name ?? '').trim();
  if (aName && bName) {
    const cmp = aName.localeCompare(bName, undefined, { sensitivity: 'base' });
    if (cmp !== 0) return cmp;
  } else if (aName) {
    return -1;
  } else if (bName) {
    return 1;
  }
  return String(a.id).localeCompare(String(b.id));
}

function sameIds(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
}

export function useLeagueFavorites(leagues: readonly League[]) {
  const [favoriteLeagueIds, setFavoriteLeagueIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;

    void (async () => {
      const ids = await loadFavoriteLeagueIds();
      if (!mounted) return;
      setFavoriteLeagueIds(ids);
      setHydrated(true);
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const validLeagueIds = useMemo(
    () => new Set(leagues.map((league) => String(league.id))),
    [leagues],
  );
  const resolvedFavoriteLeagueIds = useMemo(
    () =>
      hydrated && validLeagueIds.size > 0
        ? pruneFavoriteLeagueIds(favoriteLeagueIds, validLeagueIds)
        : favoriteLeagueIds,
    [favoriteLeagueIds, hydrated, validLeagueIds],
  );
  if (!sameIds(favoriteLeagueIds, resolvedFavoriteLeagueIds)) {
    setFavoriteLeagueIds(resolvedFavoriteLeagueIds);
  }

  useEffect(() => {
    if (!hydrated) return;
    void saveFavoriteLeagueIds(resolvedFavoriteLeagueIds);
  }, [hydrated, resolvedFavoriteLeagueIds]);

  const favoriteLeagueIdSet = useMemo(
    () => new Set(resolvedFavoriteLeagueIds),
    [resolvedFavoriteLeagueIds],
  );

  const favoriteLeagues = useMemo(
    () =>
      leagues.filter((league) => favoriteLeagueIdSet.has(String(league.id))).sort(byLeagueNameAsc),
    [leagues, favoriteLeagueIdSet],
  );

  const isFavorite = useCallback(
    (leagueId: string) => favoriteLeagueIdSet.has(String(leagueId)),
    [favoriteLeagueIdSet],
  );

  const toggleFavorite = useCallback((leagueId: string) => {
    setFavoriteLeagueIds((prev) => toggleFavoriteLeagueId(prev, leagueId));
  }, []);

  return {
    hydrated,
    favoriteLeagueIds: resolvedFavoriteLeagueIds,
    favoriteLeagues,
    isFavorite,
    toggleFavorite,
  } as const;
}
