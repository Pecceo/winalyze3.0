// File: src/core/flags/index.ts
// Descrizione: Feature flags e kill-switch leggeri con fallback locale via env EXPO_PUBLIC_FEATURE_FLAGS_DEFAULT_JSON.
// Responsabilità: Esporre API per leggere flag runtime e un kill-switch per duels.
// Nota: Integrazione con PostHog Flags potrà sostituire l'update runtime; per ora supporto a override locale.

export type FlagValue = boolean | number | string | null;
export type FlagMap = Record<string, FlagValue>;

// Chiave di fallback: JSON string con mappa di flag, es.
// {
//   "feature:compare_teams:enabled": true,
//   "feature:compare_teams:kill_switch": false
// }
const ENV_JSON = (process.env.EXPO_PUBLIC_FEATURE_FLAGS_DEFAULT_JSON ?? '').trim();

let flags: FlagMap = {};
let remoteFlagGetter: ((key: string) => FlagValue | undefined) | null = null;

try {
  if (ENV_JSON) {
    const parsed = JSON.parse(ENV_JSON);
    if (parsed && typeof parsed === 'object') flags = parsed as FlagMap;
  }
  // eslint-disable-next-line no-empty
} catch {}

export function getFlag<T extends FlagValue = FlagValue>(key: string, fallback?: T): T {
  const local = flags[key] as T | undefined;
  if (local !== undefined && local !== null) return local as T;
  if (remoteFlagGetter) {
    const remote = remoteFlagGetter(key) as T | undefined;
    if (remote !== undefined && remote !== null) return remote as T;
  }
  return fallback as T;
}

export function setFlags(next: FlagMap) {
  flags = { ...flags, ...next };
}

// Binding opzionale con provider remoto (es. PostHog Flags)
export function bindRemoteFlagGetter(getter: (key: string) => FlagValue | undefined) {
  remoteFlagGetter = getter;
}

// Convenience helpers per il modulo Compare Teams
export function isCompareEnabled(): boolean {
  const globalKill = Boolean(getFlag<boolean>('feature:kill_switch:global', false as boolean));
  if (globalKill) return false;
  const perFeatureKill = Boolean(
    getFlag<boolean>('feature:compare_teams:kill_switch', false as boolean),
  );
  if (perFeatureKill) return false;
  const enabled = Boolean(getFlag<boolean>('feature:compare_teams:enabled', true as boolean));
  return enabled;
}

// Helpers generici per altri moduli (default: abilitati, salvo kill switch)
function isFeatureEnabled(key: string, defaultEnabled = true): boolean {
  const globalKill = Boolean(getFlag<boolean>('feature:kill_switch:global', false as boolean));
  if (globalKill) return false;
  const kill = Boolean(getFlag<boolean>(`feature:${key}:kill_switch`, false as boolean));
  if (kill) return false;
  return Boolean(getFlag<boolean>(`feature:${key}:enabled`, defaultEnabled as boolean));
}

// Homepage / Price
export function isPriceEnabled(): boolean {
  return isFeatureEnabled('price');
}

// Leagues: sotto-moduli
export function isLeaguesMatchdayEnabled(): boolean {
  return isFeatureEnabled('leagues_matchday');
}
export function isLeaguesPredictionsEnabled(): boolean {
  return isFeatureEnabled('leagues_predictions');
}
export function isLeaguesStandingsEnabled(): boolean {
  return isFeatureEnabled('leagues_standings');
}
export function isLeaguesTeamsEnabled(): boolean {
  return isFeatureEnabled('leagues_teams');
}

export function isLeaguesPerformanceEnabled(): boolean {
  return isFeatureEnabled('leagues_performance');
}

export function isLeaguesQuotesEnabled(): boolean {
  return isFeatureEnabled('leagues_quotes');
}

export function isLeaguesStatisticsEnabled(): boolean {
  return isFeatureEnabled('leagues_statistics');
}

export function isLeaguesOfficialsEnabled(): boolean {
  return isFeatureEnabled('leagues_officials');
}

// Leagues: ricerca
export function isLeaguesSearchEnabled(): boolean {
  return isFeatureEnabled('leagues_search');
}

// Home: ricerca (alias temporaneo di leagues_search per garantire parità durante la migrazione)
export function isHomeSearchEnabled(): boolean {
  return isLeaguesSearchEnabled();
}

// Match Completed
export function isMatchCompletedBallCoordinatesEnabled(): boolean {
  return isFeatureEnabled('match_completed_ball_coordinates');
}
export function isMatchCompletedEventsEnabled(): boolean {
  return isFeatureEnabled('match_completed_events');
}
export function isMatchCompletedFormationsEnabled(): boolean {
  return isFeatureEnabled('match_completed_formations');
}
export function isMatchCompletedStatisticsEnabled(): boolean {
  return isFeatureEnabled('match_completed_statistics');
}

// Match PreMatch / Upcoming
export function isMatchPreMatchCombinedFormationsEnabled(): boolean {
  return isFeatureEnabled('match_prematch_combined_formations');
}
export function isMatchPreMatchOfficialsEnabled(): boolean {
  return isFeatureEnabled('match_prematch_officials');
}
export function isMatchPreMatchCompareEnabled(): boolean {
  // Convenzione: feature key per la schermata confronto pre-match
  return isFeatureEnabled('match_prematch_compare');
}
export function isMatchPreMatchMarketPickerEnabled(): boolean {
  return isFeatureEnabled('match_prematch_market_picker');
}
export function isMatchPreMatchClassicMarketsEnabled(): boolean {
  return isFeatureEnabled('match_prematch_classic_markets');
}

// Player
export function isPlayerFormEnabled(): boolean {
  return isFeatureEnabled('player_form');
}
export function isPlayerSynopsisEnabled(): boolean {
  return isFeatureEnabled('player_synopsis');
}

// Team
export function isTeamFormationsEnabled(): boolean {
  return isFeatureEnabled('team_formations');
}
export function isTeamRosterEnabled(): boolean {
  return isFeatureEnabled('team_roster');
}

// Homepage / Matches
export function isMatchesEnabled(): boolean {
  // Convenzione: feature key 'homepage_matches'
  return isFeatureEnabled('homepage_matches');
}

// Homepage / Duels (ex Compare Teams)
export function isDuelsEnabled(): boolean {
  // Convenzione: feature key 'homepage_duels'
  return isFeatureEnabled('homepage_duels');
}
