import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';

import type { PlayerCompetitionOption } from './competitionScope';

type LeagueRow = {
  id: number;
  name: string;
  current_season_id?: number | null;
  current_season_name?: string | null;
  sub_type?: string | null;
};

export type PlayerLeagueTeamRow = {
  league_id?: number | null;
  season_id?: number | null;
  league?: LeagueRow | LeagueRow[] | null;
};

export function normalizeLeagueJoin(league: PlayerLeagueTeamRow['league']): LeagueRow | null {
  if (!league) return null;
  if (Array.isArray(league)) return league[0] ?? null;
  return league;
}

export function buildPlayerCompetitionOptions(
  rows: PlayerLeagueTeamRow[],
): PlayerCompetitionOption[] {
  const grouped = new Map<number, Array<PlayerCompetitionOption & { isCurrentSeason: boolean }>>();

  for (const rawRow of rows) {
    const leagueId = Number(rawRow.league_id);
    if (!Number.isFinite(leagueId) || leagueId <= 0) continue;
    if (isHiddenLeagueId(leagueId)) continue;
    const league = normalizeLeagueJoin(rawRow.league);
    const seasonIdRaw = Number(rawRow.season_id);
    const seasonId = Number.isFinite(seasonIdRaw) && seasonIdRaw > 0 ? seasonIdRaw : undefined;
    const currentSeasonRaw = Number(league?.current_season_id);
    const currentSeasonId =
      Number.isFinite(currentSeasonRaw) && currentSeasonRaw > 0 ? currentSeasonRaw : undefined;
    const isCurrentSeason = Boolean(currentSeasonId && seasonId && seasonId === currentSeasonId);

    const option: PlayerCompetitionOption & { isCurrentSeason: boolean } = {
      leagueId,
      leagueName: league?.name?.trim() || `League ${leagueId}`,
      seasonId,
      seasonName: league?.current_season_name ?? null,
      subType: league?.sub_type ?? null,
      isCurrentSeason,
    };

    const bucket = grouped.get(leagueId) ?? [];
    bucket.push(option);
    grouped.set(leagueId, bucket);
  }

  const out: PlayerCompetitionOption[] = [];
  for (const [, bucket] of grouped) {
    const sorted = [...bucket].sort((a, b) => {
      if (a.isCurrentSeason !== b.isCurrentSeason) return a.isCurrentSeason ? -1 : 1;
      const aSeason = a.seasonId ?? Number.NEGATIVE_INFINITY;
      const bSeason = b.seasonId ?? Number.NEGATIVE_INFINITY;
      return bSeason - aSeason;
    });

    const winner = sorted[0];
    if (!winner) continue;

    out.push({
      leagueId: winner.leagueId,
      leagueName: winner.leagueName,
      seasonId: winner.seasonId,
      seasonName: winner.seasonName,
      subType: winner.subType,
    });
  }

  return sortPlayerCompetitionOptions(out);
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

  return [...options].sort((a, b) => {
    const pa = getPriority(a.subType);
    const pb = getPriority(b.subType);
    if (pa !== pb) return pa - pb;
    return a.leagueName.localeCompare(b.leagueName);
  });
}
