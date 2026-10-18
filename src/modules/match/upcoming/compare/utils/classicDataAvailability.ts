import type { ServerLambdas } from '../services/getClassicGoalModelInputs';
import type { TeamStats } from '../types/teamStats';

const isFiniteStat = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export function hasServerLambdas(serverLambdas: ServerLambdas | null | undefined): boolean {
  return Boolean(
    serverLambdas &&
    isFiniteStat(serverLambdas.lambdaHome) &&
    isFiniteStat(serverLambdas.lambdaAway) &&
    serverLambdas.lambdaHome > 0 &&
    serverLambdas.lambdaAway > 0,
  );
}

/**
 * Il fallback client richiede copertura stagionale di entrambe le squadre e
 * le quattro medie goal che alimentano direttamente le lambda. Gli zeri sono
 * validi; l'assenza della row o del campo non lo è.
 */
export function hasClassicFallbackCoverage(
  homeStats: TeamStats | null | undefined,
  awayStats: TeamStats | null | undefined,
): boolean {
  if (!homeStats || !awayStats) return false;
  if (!isFiniteStat(homeStats.matches_played) || homeStats.matches_played <= 0) return false;
  if (!isFiniteStat(awayStats.matches_played) || awayStats.matches_played <= 0) return false;

  return [
    homeStats.avg_goals_for,
    homeStats.avg_goals_against,
    awayStats.avg_goals_for,
    awayStats.avg_goals_against,
  ].every(isFiniteStat);
}
