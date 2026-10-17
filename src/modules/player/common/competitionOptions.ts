import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';

import type { PlayerCompetitionOption } from './competitionScope';

type LeagueRow = {
  id: number;
  name: string;
  current_season_id?: number | null;
  current_season_name?: string | null;
  sub_type?: string | null;
};

type SeasonRow = {
  id?: number | null;
  name?: string | null;
  current?: boolean | null;
  starting_at?: string | null;
  ending_at?: string | null;
};

export type PlayerLeagueTeamRow = {
  league_id?: number | null;
  season_id?: number | null;
  league?: LeagueRow | LeagueRow[] | null;
  season?: SeasonRow | SeasonRow[] | null;
};

export function normalizeLeagueJoin(league: PlayerLeagueTeamRow['league']): LeagueRow | null {
  if (!league) return null;
  if (Array.isArray(league)) return league[0] ?? null;
  return league;
}

export function normalizeSeasonJoin(season: PlayerLeagueTeamRow['season']): SeasonRow | null {
  if (!season) return null;
  if (Array.isArray(season)) return season[0] ?? null;
  return season;
}

export function buildPlayerCompetitionOptions(
  rows: PlayerLeagueTeamRow[],
): PlayerCompetitionOption[] {
  const seen = new Set<string>();
  const options: PlayerCompetitionOption[] = [];

  for (const rawRow of rows) {
    const leagueId = Number(rawRow.league_id);
    if (!Number.isFinite(leagueId) || leagueId <= 0) continue;
    if (isHiddenLeagueId(leagueId)) continue;
    const league = normalizeLeagueJoin(rawRow.league);
    const season = normalizeSeasonJoin(rawRow.season);
    const seasonIdRaw = Number(rawRow.season_id);
    const seasonId = Number.isFinite(seasonIdRaw) && seasonIdRaw > 0 ? seasonIdRaw : undefined;
    const currentSeasonRaw = Number(league?.current_season_id);
    const currentSeasonId =
      Number.isFinite(currentSeasonRaw) && currentSeasonRaw > 0 ? currentSeasonRaw : undefined;
    const isCurrentSeason = Boolean(
      season?.current || (currentSeasonId && seasonId && seasonId === currentSeasonId),
    );
    const key = `${leagueId}:${seasonId ?? 'any'}`;
    if (seen.has(key)) continue;
    seen.add(key);

    options.push({
      leagueId,
      leagueName: league?.name?.trim() || `League ${leagueId}`,
      seasonId,
      seasonName: season?.name?.trim() || league?.current_season_name || null,
      subType: league?.sub_type ?? null,
      isCurrentSeason,
      startingAt: season?.starting_at ?? null,
      endingAt: season?.ending_at ?? null,
    });
  }

  return sortPlayerCompetitionOptions(options);
}

export function sortPlayerCompetitionOptions(
  options: PlayerCompetitionOption[],
): PlayerCompetitionOption[] {
  const getPriority = (subType?: string | null): number => {
    const normalized = (subType ?? '').toLowerCase();
    if (normalized === 'domestic') return 0;
    if (normalized === 'domestic_cup') return 1;
    return 2;
  };

  const toSortableDate = (value?: string | null): number => {
    if (!value) return Number.NEGATIVE_INFINITY;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
  };

  return [...options].sort((a, b) => {
    const pa = getPriority(a.subType);
    const pb = getPriority(b.subType);
    if (pa !== pb) return pa - pb;
    const leagueCompare = a.leagueName.localeCompare(b.leagueName);
    if (leagueCompare !== 0) return leagueCompare;
    if (Boolean(a.isCurrentSeason) !== Boolean(b.isCurrentSeason)) {
      return a.isCurrentSeason ? -1 : 1;
    }
    const aDate = Math.max(toSortableDate(a.startingAt), toSortableDate(a.endingAt));
    const bDate = Math.max(toSortableDate(b.startingAt), toSortableDate(b.endingAt));
    if (aDate !== bDate) return bDate - aDate;
    const aSeason = a.seasonId ?? Number.NEGATIVE_INFINITY;
    const bSeason = b.seasonId ?? Number.NEGATIVE_INFINITY;
    return bSeason - aSeason;
  });
}
