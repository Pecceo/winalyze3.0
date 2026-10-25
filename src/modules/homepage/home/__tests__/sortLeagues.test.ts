import { sortHomeLeagues } from '../lib/sortLeagues';

describe('sortHomeLeagues', () => {
  it('keeps the normative priority order and then sorts alphabetically', () => {
    const leagues = [
      { id: '99', name: 'Zulu League' },
      { id: '301', name: 'Ligue 1' },
      { id: '384', name: 'Serie A' },
      { id: '72', name: 'Eredivisie' },
      { id: '8', name: 'Premier League' },
      { id: '100', name: 'Alpha League' },
      { id: '462', name: 'Liga Portugal' },
      { id: '82', name: 'Bundesliga' },
      { id: '564', name: 'La Liga' },
    ];

    expect(sortHomeLeagues(leagues).map((league) => league.id)).toEqual([
      '8',
      '564',
      '384',
      '82',
      '301',
      '72',
      '462',
      '100',
      '99',
    ]);
  });

  it('skips missing priority ids without inventing rows and uses id as tie breaker', () => {
    const leagues = [
      { id: '20', name: 'Same' },
      { id: '3', name: 'same' },
      { id: '384', name: 'Serie A' },
    ];

    expect(sortHomeLeagues(leagues).map((league) => league.id)).toEqual(['384', '3', '20']);
  });
});
