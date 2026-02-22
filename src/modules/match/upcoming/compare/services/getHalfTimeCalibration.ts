import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import { mc } from '@/modules/match/upcoming/compare/i18n/register';

import {
  buildHalfTimeCalibrationFromRows,
  type CompareHalfTimeCalibration,
  type HalfTimeCalibrationRow,
} from './halfTimeCalibration';

type SupabaseList<T> = {
  data: T[] | null;
  error: { code?: string; message?: string } | null;
};

type FixturesQueryChain = {
  eq: (col: string, value: string | number) => FixturesQueryChain;
  order: (field: string, options: { ascending: boolean }) => FixturesQueryChain;
  limit: (count: number) => FixturesQueryChain;
  abortSignal: (signal: AbortSignal) => Promise<SupabaseList<HalfTimeCalibrationRow>>;
};

type FixturesTable = {
  select: (columns: string) => {
    or: (filter: string) => FixturesQueryChain;
    eq: (col: string, value: string | number) => FixturesQueryChain;
  };
};

export type GetHalfTimeCalibrationParams = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

const SELECT_COLUMNS = 'home_team_id,away_team_id,score_home,score_away,ht_home,ht_away,date';

const asFiniteId = (value: string) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  return Math.trunc(numeric);
};

const getFixturesTable = (client: SupabaseClientType) =>
  (client as unknown as { from: (name: string) => FixturesTable }).from('fixtures');

const ensureNoError = (result: SupabaseList<HalfTimeCalibrationRow>) => {
  if (!result.error) return;
  const mapped = mapSupabaseError(result.error);
  const message =
    result.error.message || mapped.code || mc('error.generic', 'Errore calibrazione 1T');
  throw new Error(message);
};

export async function getHalfTimeCalibration(
  params: GetHalfTimeCalibrationParams,
): Promise<CompareHalfTimeCalibration> {
  const client = params.client ?? getSupabaseClient();
  if (!client) {
    throw new Error(mc('error.unavailable', 'Servizio non disponibile'));
  }

  const homeTeamIdNum = asFiniteId(params.homeTeamId);
  const awayTeamIdNum = asFiniteId(params.awayTeamId);
  const leagueIdNum = asFiniteId(params.leagueId);
  if (homeTeamIdNum === null || awayTeamIdNum === null || leagueIdNum === null) {
    throw new Error(mc('error.generic', 'Parametri non validi per la calibrazione 1T'));
  }

  const signal = params.signal ?? new AbortController().signal;
  const fixturesTable = getFixturesTable(client);

  const [homeRes, awayRes, leagueRes] = await Promise.all([
    fixturesTable
      .select(SELECT_COLUMNS)
      .or(`home_team_id.eq.${homeTeamIdNum},away_team_id.eq.${homeTeamIdNum}`)
      .eq('status', 'FT')
      .order('date', { ascending: false })
      .limit(80)
      .abortSignal(signal),
    fixturesTable
      .select(SELECT_COLUMNS)
      .or(`home_team_id.eq.${awayTeamIdNum},away_team_id.eq.${awayTeamIdNum}`)
      .eq('status', 'FT')
      .order('date', { ascending: false })
      .limit(80)
      .abortSignal(signal),
    fixturesTable
      .select(SELECT_COLUMNS)
      .eq('league_id', leagueIdNum)
      .eq('status', 'FT')
      .order('date', { ascending: false })
      .limit(240)
      .abortSignal(signal),
  ]);

  ensureNoError(homeRes);
  ensureNoError(awayRes);
  ensureNoError(leagueRes);

  return buildHalfTimeCalibrationFromRows({
    homeRows: homeRes.data ?? [],
    awayRows: awayRes.data ?? [],
    leagueRows: leagueRes.data ?? [],
    homeTeamId: String(homeTeamIdNum),
    awayTeamId: String(awayTeamIdNum),
  });
}
