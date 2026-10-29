import { z } from 'zod';

import { getSupabaseClient } from '@/core/supabase';
import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';
import { getMatchPhase } from '@/shared/utils/matchStatus';

export type Side = 'home' | 'away';
export type Verification = 'valid' | 'invalid' | 'unverifiable';
export type Reason = 'seasonExpired' | 'seasonUnverified' | 'membershipMissing' | 'network';
export type TeamContext = {
  teamId: number;
  name: string;
  logo: string | null;
  leagueId: number;
  leagueName: string;
  country: string | null;
  flag: string | null;
  seasonId: number;
  seasonName: string;
  verifiedAt: string;
};
export type Candidate = TeamContext & { status: Verification; reason?: Reason };
export type LeagueContext = {
  id: number;
  name: string;
  logo: string | null;
  country: string | null;
  flag: string | null;
  seasonId: number | null;
  status: Verification;
  reason?: Reason;
};
export type Catalog = { leagues: LeagueContext[]; teams: Candidate[] };
export type Validation = { status: Verification; reason?: Reason };
export type PreparedDuel = {
  kind: 'free-duel';
  preparedAt: string;
  home: TeamContext & { side: 'home'; validation: 'verified-current-domestic-membership' };
  away: TeamContext & { side: 'away'; validation: 'verified-current-domestic-membership' };
};
export type OfficialFixture = {
  id: number;
  date: string;
  status: string;
  home_team_id: number;
  away_team_id: number;
  league_id: number;
  season_id: number;
};

const countrySchema = z
  .object({ name: z.string().nullable(), flag_image: z.string().nullable() })
  .nullable();
const leagueSchema = z.object({
  id: z.number(),
  name: z.string(),
  logo: z.string().nullable(),
  current_season_id: z.number().nullable(),
  country: countrySchema,
});
const seasonSchema = z.object({
  id: z.number(),
  league_id: z.number(),
  name: z.string(),
  current: z.boolean().nullable(),
  starting_at: z.string().nullable(),
  ending_at: z.string().nullable(),
});
const teamSchema = z.object({ id: z.number(), name: z.string(), logo: z.string().nullable() });
const membershipSchema = z.object({
  league_id: z.number(),
  season_id: z.number(),
  team: teamSchema.nullable(),
});
const fixtureSchema = z.object({
  id: z.number(),
  date: z.string(),
  status: z.string(),
  home_team_id: z.number(),
  away_team_id: z.number(),
  league_id: z.number(),
  season_id: z.number(),
});

function client() {
  const db = getSupabaseClient();
  if (!db) throw new Error('Supabase unavailable');
  return db;
}

// Every query is ordered and paginated; the API's row cap cannot truncate search coverage.
export async function readPages<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  const size = 200;
  for (let from = 0; ; from += size) {
    const result = await page(from, from + size - 1);
    if (result.error) throw result.error;
    if (!result.data) throw new Error('Missing query response');
    rows.push(...result.data);
    if (result.data.length < size) return rows;
  }
}

export function verifySeason(
  reference: number | null,
  seasons: z.infer<typeof seasonSchema>[],
  now = new Date(),
): Validation {
  const season = seasons.find((item) => item.id === reference);
  if (!season) return { status: 'unverifiable', reason: 'seasonUnverified' };
  const today = now.toISOString().slice(0, 10);
  if (season.ending_at && season.ending_at < today)
    return { status: 'invalid', reason: 'seasonExpired' };
  if (
    seasons.length !== 1 ||
    !season.current ||
    !season.starting_at ||
    !season.ending_at ||
    season.starting_at > today
  ) {
    return { status: 'unverifiable', reason: 'seasonUnverified' };
  }
  return { status: 'valid' };
}

export async function fetchPreparationCatalog(signal?: AbortSignal): Promise<Catalog> {
  const db = client();
  const [leagueRows, seasonRows] = await Promise.all([
    readPages((from, to) =>
      db
        .from('leagues')
        .select('id,name,logo,current_season_id,country:countries(name,flag_image)')
        .eq('sub_type', 'domestic')
        .eq('type', 'league')
        .order('id')
        .range(from, to)
        .abortSignal(signal ?? new AbortController().signal),
    ),
    readPages((from, to) =>
      db
        .from('seasons')
        .select('id,league_id,name,current,starting_at,ending_at')
        .eq('current', true)
        .order('id')
        .range(from, to)
        .abortSignal(signal ?? new AbortController().signal),
    ),
  ]);
  const rawLeagues = z
    .array(leagueSchema)
    .parse(leagueRows)
    .filter((l) => !isHiddenLeagueId(l.id));
  const seasons = z.array(seasonSchema).parse(seasonRows);
  const leagues = rawLeagues.map(
    (l): LeagueContext => ({
      id: l.id,
      name: l.name,
      logo: l.logo,
      country: l.country?.name ?? null,
      flag: l.country?.flag_image ?? null,
      seasonId: l.current_season_id,
      ...verifySeason(
        l.current_season_id,
        seasons.filter((s) => s.league_id === l.id),
      ),
    }),
  );
  const seasonIds = rawLeagues.flatMap((l) => (l.current_season_id ? [l.current_season_id] : []));
  if (!seasonIds.length) return { leagues, teams: [] };
  const membershipRows = await readPages((from, to) =>
    db
      .from('league_teams')
      .select('league_id,season_id,team:teams(id,name,logo)')
      .in('season_id', seasonIds)
      .order('id')
      .range(from, to)
      .abortSignal(signal ?? new AbortController().signal),
  );
  const teams: Candidate[] = [];
  const seen = new Set<string>();
  for (const row of z.array(membershipSchema).parse(membershipRows)) {
    const league = leagues.find((l) => l.id === row.league_id && l.seasonId === row.season_id);
    const season = seasons.find((s) => s.id === row.season_id && s.league_id === row.league_id);
    const key = `${row.team?.id}:${row.league_id}:${row.season_id}`;
    if (!league || !row.team || seen.has(key)) continue;
    seen.add(key);
    teams.push({
      teamId: row.team.id,
      name: row.team.name,
      logo: row.team.logo,
      leagueId: league.id,
      leagueName: league.name,
      country: league.country,
      flag: league.flag,
      seasonId: row.season_id,
      seasonName: season?.name ?? '',
      verifiedAt: new Date().toISOString(),
      status: league.status,
      reason: league.reason,
    });
  }
  return { leagues, teams };
}

export async function verifyTeamContext(team: TeamContext): Promise<Validation> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const db = client();
    const [leagueResult, seasons, memberships] = await Promise.all([
      db
        .from('leagues')
        .select('current_season_id')
        .eq('id', team.leagueId)
        .eq('sub_type', 'domestic')
        .eq('type', 'league')
        .abortSignal(controller.signal),
      db
        .from('seasons')
        .select('id,league_id,name,current,starting_at,ending_at')
        .eq('league_id', team.leagueId)
        .eq('current', true)
        .abortSignal(controller.signal),
      db
        .from('league_teams')
        .select('team_id')
        .eq('league_id', team.leagueId)
        .eq('season_id', team.seasonId)
        .eq('team_id', team.teamId)
        .abortSignal(controller.signal),
    ]);
    if (leagueResult.error || seasons.error || memberships.error)
      throw new Error('Verification failed');
    const leagues = z
      .array(z.object({ current_season_id: z.number().nullable() }))
      .parse(leagueResult.data);
    const current = z.array(seasonSchema).parse(seasons.data);
    if (isHiddenLeagueId(team.leagueId) || leagues.length === 0)
      return { status: 'invalid', reason: 'membershipMissing' };
    const season = verifySeason(leagues[0].current_season_id, current);
    if (season.status !== 'valid') return season;
    if (leagues[0].current_season_id !== team.seasonId)
      return { status: 'invalid', reason: 'seasonExpired' };
    const rows = z.array(z.object({ team_id: z.number() })).parse(memberships.data);
    return rows.length ? { status: 'valid' } : { status: 'invalid', reason: 'membershipMissing' };
  } finally {
    clearTimeout(timeout);
  }
}

// Search outside the eligible catalogue is explicit. A teams row alone never proves eligibility.
export async function searchOtherTeams(text: string, signal: AbortSignal) {
  const pattern = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
  const rows = await readPages((from, to) =>
    client()
      .from('teams')
      .select('id,name,logo')
      .ilike('name', pattern)
      .order('id')
      .range(from, to)
      .abortSignal(signal),
  );
  return z.array(teamSchema).parse(rows);
}

export function rankTeams<T extends { name: string; teamId: number; leagueId: number }>(
  teams: T[],
  text: string,
): T[] {
  const normalized = text.trim().toLocaleLowerCase();
  const rank = (name: string) => (name === normalized ? 0 : name.startsWith(normalized) ? 1 : 2);
  return teams
    .filter((t) => t.name.toLocaleLowerCase().includes(normalized))
    .sort((a, b) => {
      const an = a.name.toLocaleLowerCase(),
        bn = b.name.toLocaleLowerCase();
      return (
        rank(an) - rank(bn) ||
        (an < bn ? -1 : an > bn ? 1 : 0) ||
        a.teamId - b.teamId ||
        a.leagueId - b.leagueId
      );
    });
}

export function chooseOfficialFixture(
  rows: OfficialFixture[],
  home: TeamContext,
  away: TeamContext,
  now = Date.now(),
) {
  if (home.leagueId !== away.leagueId || home.seasonId !== away.seasonId) return null;
  const eligible = rows.filter(
    (f) =>
      f.league_id === home.leagueId &&
      f.season_id === home.seasonId &&
      ((f.home_team_id === home.teamId && f.away_team_id === away.teamId) ||
        (f.home_team_id === away.teamId && f.away_team_id === home.teamId)) &&
      Number.isFinite(Date.parse(f.date)) &&
      (getMatchPhase(f.status) === 'live' ||
        (getMatchPhase(f.status) === 'pre_match' && Date.parse(f.date) > now)),
  );
  eligible.sort(
    (a, b) =>
      Number(getMatchPhase(b.status) === 'live') - Number(getMatchPhase(a.status) === 'live') ||
      Date.parse(a.date) - Date.parse(b.date) ||
      a.id - b.id,
  );
  return eligible[0] ?? null;
}

export async function fetchOfficialFixture(
  home: TeamContext,
  away: TeamContext,
  signal: AbortSignal,
) {
  if (home.leagueId !== away.leagueId || home.seasonId !== away.seasonId) return null;
  const rows = await readPages((from, to) =>
    client()
      .from('fixtures')
      .select('id,date,status,home_team_id,away_team_id,league_id,season_id')
      .eq('league_id', home.leagueId)
      .eq('season_id', home.seasonId)
      .or(
        `and(home_team_id.eq.${home.teamId},away_team_id.eq.${away.teamId}),and(home_team_id.eq.${away.teamId},away_team_id.eq.${home.teamId})`,
      )
      .order('id')
      .range(from, to)
      .abortSignal(signal),
  );
  return chooseOfficialFixture(z.array(fixtureSchema).parse(rows), home, away);
}
