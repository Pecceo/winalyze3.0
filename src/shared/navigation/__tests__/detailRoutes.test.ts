import {
  leagueDetailHref,
  leagueEntryHref,
  matchComparisonEntryHref,
  matchDetailHref,
  matchEntryHref,
} from '../detailRoutes';

describe('detail route builders', () => {
  it('targets the concrete league default tab', () => {
    expect(leagueDetailHref(8)).toEqual({
      pathname: '/league/[id]/matchday',
      params: { id: '8' },
    });
  });

  it('enters the league navigator through its mounted bridge route', () => {
    expect(leagueEntryHref(8)).toEqual({
      pathname: '/league',
      params: { id: '8' },
    });
  });

  it.each(['FT', 'FTP', 'AET', 'PEN'])('targets events for final status %s', (status) => {
    expect(matchDetailHref(123, { status })).toEqual({
      pathname: '/match/[id]/events',
      params: { id: '123' },
    });
  });

  it('targets compare for a non-final match and preserves return context', () => {
    expect(matchDetailHref(' 456 ', { status: 'NS', returnTo: 'winai-valuebets' })).toEqual({
      pathname: '/match/[id]/compare',
      params: { id: '456', returnTo: 'winai-valuebets' },
    });
  });

  it('enters the match navigator through its mounted bridge route', () => {
    expect(matchEntryHref(' 456 ', { status: 'FT', returnTo: 'winai-valuebets' })).toEqual({
      pathname: '/match',
      params: { id: '456', returnTo: 'winai-valuebets', target: 'events' },
    });
  });

  it('builds an adhoc comparison bridge without inventing optional seasons', () => {
    expect(
      matchComparisonEntryHref({
        awayLeagueId: 2,
        awayTeamId: 20,
        homeLeagueId: 1,
        homeSeasonId: 2026,
        homeTeamId: 10,
      }),
    ).toEqual({
      pathname: '/match',
      params: {
        awayLeagueId: '2',
        awaySeasonId: undefined,
        awayTeamId: '20',
        homeLeagueId: '1',
        homeSeasonId: '2026',
        homeTeamId: '10',
        target: 'comparison',
      },
    });
  });
});
