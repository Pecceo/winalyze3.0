import { leagueDetailHref, matchDetailHref } from '../detailRoutes';

describe('detail route builders', () => {
  it('targets the concrete league default tab', () => {
    expect(leagueDetailHref(8)).toEqual({
      pathname: '/league/[id]/matchday',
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
});
