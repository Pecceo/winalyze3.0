import {
  chooseOfficialFixture,
  rankTeams,
  readPages,
  verifySeason,
  type OfficialFixture,
  type TeamContext,
} from '../services/preparation';

export const team = (teamId = 1, leagueId = 8): TeamContext => ({
  teamId,
  name: `Team ${teamId}`,
  logo: null,
  leagueId,
  leagueName: `League ${leagueId}`,
  country: 'England',
  flag: null,
  seasonId: leagueId * 10,
  seasonName: '2026/2027',
  verifiedAt: '2026-10-26T00:00:00Z',
});
const now = new Date('2026-10-26T12:00:00Z');
const season = {
  id: 80,
  league_id: 8,
  name: '2026/2027',
  current: true,
  starting_at: '2026-08-01',
  ending_at: '2027-05-31',
};

describe('APP-04 eligibility and complete search', () => {
  it('requires one current season matching the league reference and dates', () => {
    expect(verifySeason(80, [season], now)).toEqual({ status: 'valid' });
    expect(verifySeason(81, [season], now).status).toBe('unverifiable');
    expect(verifySeason(80, [season, { ...season, id: 81 }], now).status).toBe('unverifiable');
    expect(verifySeason(80, [{ ...season, ending_at: '2026-05-31' }], now)).toEqual({
      status: 'invalid',
      reason: 'seasonExpired',
    });
    expect(verifySeason(80, [{ ...season, starting_at: null }], now).status).toBe('unverifiable');
    expect(verifySeason(80, [{ ...season, current: false }], now).status).toBe('unverifiable');
  });
  it('paginates past the API cap, preserves ordering and rejects errors', async () => {
    const rows = Array.from({ length: 545 }, (_, id) => ({ id }));
    const page = jest.fn(async (from: number, to: number) => ({
      data: rows.slice(from, to + 1),
      error: null,
    }));
    expect(await readPages(page)).toEqual(rows);
    expect(page.mock.calls).toEqual([
      [0, 199],
      [200, 399],
      [400, 599],
    ]);
    await expect(
      readPages(async () => ({ data: null, error: new Error('offline') })),
    ).rejects.toThrow('offline');
    await expect(readPages(async () => ({ data: null, error: null }))).rejects.toThrow(
      'Missing query response',
    );
  });
  it('ranks exact then prefix then substring with stable identity tie breaks', () => {
    const rows = [
      { ...team(8), name: 'North Arsenal' },
      { ...team(4), name: 'Arsenal U21' },
      { ...team(2), name: 'Arsenal' },
      { ...team(1), name: 'Arsenal' },
      { ...team(5), name: 'Other' },
    ];
    expect(rankTeams(rows, 'ARSENAL').map((t) => t.teamId)).toEqual([1, 2, 4, 8]);
  });
});

describe('APP-04 official fixture evidence', () => {
  const h = team(1),
    a = team(2);
  const fixture = (
    id: number,
    status: string,
    date: string,
    overrides: Partial<OfficialFixture> = {},
  ): OfficialFixture => ({
    id,
    status,
    date,
    home_team_id: 1,
    away_team_id: 2,
    league_id: 8,
    season_id: 80,
    ...overrides,
  });
  it('prefers real live status 1st over upcoming and retains reverse orientation', () => {
    const future = fixture(1, 'NS', '2026-10-28T12:00:00Z');
    const live = fixture(2, '1st', '2026-10-26T11:30:00Z', { home_team_id: 2, away_team_id: 1 });
    expect(chooseOfficialFixture([future, live], h, a, +now)).toEqual(live);
  });
  it.each(['FT', 'POST', 'CANCL', 'UNKNOWN', 'SUSPENDED'])(
    'excludes %s even when date is future',
    (status) => {
      expect(
        chooseOfficialFixture([fixture(1, status, '2026-10-28T12:00:00Z')], h, a, +now),
      ).toBeNull();
    },
  );
  it('excludes wrong season/league/teams, past pre-match, invalid dates and interleague', () => {
    const rows = [
      fixture(1, 'NS', '2026-10-25T12:00:00Z'),
      fixture(2, 'NS', 'bad'),
      fixture(3, 'LIVE', now.toISOString(), { league_id: 9 }),
      fixture(4, 'LIVE', now.toISOString(), { season_id: 1 }),
      fixture(5, 'LIVE', now.toISOString(), { away_team_id: 3 }),
    ];
    expect(chooseOfficialFixture(rows, h, a, +now)).toBeNull();
    expect(
      chooseOfficialFixture([fixture(6, 'LIVE', now.toISOString())], h, team(2, 9), +now),
    ).toBeNull();
  });
});
