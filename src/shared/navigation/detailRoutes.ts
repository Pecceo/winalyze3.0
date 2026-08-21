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
