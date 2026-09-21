import { isFinalStatus } from '@/shared/utils/matchStatus';

type RouteId = number | string;

function routeId(id: RouteId): string {
  return String(id).trim();
}

export function leagueDetailHref(id: RouteId) {
  return {
    pathname: '/league/[id]/matchday' as const,
    params: { id: routeId(id) },
  };
}

export function leagueEntryHref(id: RouteId) {
  return {
    pathname: '/league' as const,
    params: { id: routeId(id) },
  };
}

type MatchDetailHrefOptions = {
  returnTo?: string;
  status?: unknown;
};

export function matchDetailHref(id: RouteId, options: MatchDetailHrefOptions = {}) {
  const pathname = isFinalStatus(options.status)
    ? ('/match/[id]/events' as const)
    : ('/match/[id]/compare' as const);
  const params = options.returnTo
    ? { id: routeId(id), returnTo: options.returnTo }
    : { id: routeId(id) };

  return { pathname, params };
}

export function matchEntryHref(id: RouteId, options: MatchDetailHrefOptions = {}) {
  const target = isFinalStatus(options.status) ? ('events' as const) : ('compare' as const);
  const params = options.returnTo
    ? { id: routeId(id), returnTo: options.returnTo, target }
    : { id: routeId(id), target };

  return { pathname: '/match' as const, params };
}

type MatchComparisonEntryParams = {
  awayLeagueId: RouteId;
  awaySeasonId?: RouteId;
  awayTeamId: RouteId;
  homeLeagueId: RouteId;
  homeSeasonId?: RouteId;
  homeTeamId: RouteId;
};

export function matchComparisonEntryHref(params: MatchComparisonEntryParams) {
  return {
    pathname: '/match' as const,
    params: {
      awayLeagueId: routeId(params.awayLeagueId),
      awaySeasonId: params.awaySeasonId === undefined ? undefined : routeId(params.awaySeasonId),
      awayTeamId: routeId(params.awayTeamId),
      homeLeagueId: routeId(params.homeLeagueId),
      homeSeasonId: params.homeSeasonId === undefined ? undefined : routeId(params.homeSeasonId),
      homeTeamId: routeId(params.homeTeamId),
      target: 'comparison' as const,
    },
  };
}
