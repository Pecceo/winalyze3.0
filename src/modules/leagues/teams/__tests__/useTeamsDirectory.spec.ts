// File: src/modules/leagues/teams/__tests__/useTeamsDirectory.spec.ts
// Descrizione: Test hook directory (merge standings + sort) e utility fixture riusabile.

import { act, renderHook } from '@testing-library/react-native';

import { computeFormScore, useTeamsDirectory } from '../hooks/useTeamsDirectory';
import { buildNextFixturesMap } from '../services/fetchNextFixtures';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

const mockUseTeams = jest.fn();
jest.mock('../hooks/useTeams', () => ({
  useTeams: (...args: unknown[]) => mockUseTeams(...args),
}));

const mockUseQuery = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  useQuery: (opts: { queryKey: readonly unknown[] }) => mockUseQuery(opts),
}));

jest.mock('@/modules/leagues/standings', () => ({
  getStandingsByLeague: jest.fn(),
  standingsKeys: {
    league: (leagueId: string, seasonId?: string | number | null) => [
      'leagues',
      'standings',
      leagueId,
      seasonId ?? 'all',
    ],
  },
}));

describe('computeFormScore', () => {
  it('scores W=3 D=1 L=0 over last 5, -1 without form', () => {
    expect(computeFormScore('WWDLW')).toBe(10);
    expect(computeFormScore('LLLLL')).toBe(0);
    expect(computeFormScore(null)).toBe(-1);
  });
});

describe('buildNextFixturesMap', () => {
  it('maps first upcoming fixture per team with venue', () => {
    const map = buildNextFixturesMap([
      {
        id: 2,
        date: '2026-07-12T15:00:00Z',
        home_team_id: 1,
        away_team_id: 3,
        home_team: { name: 'A' },
        away_team: { name: 'C' },
      },
      {
        id: 1,
        date: '2026-07-11T15:00:00Z',
        home_team_id: 2,
        away_team_id: 1,
        home_team: { name: 'B' },
        away_team: { name: 'A' },
      },
    ]);
    // la prima per data per il team 1 è la fixture 1 (in trasferta vs B)
    const team1 = map['1'];
    const team2 = map['2'];
    const team3 = map['3'];
    expect(team1?.fixtureId).toBe('1');
    expect(team1?.isHome).toBe(false);
    expect(team1?.opponentName).toBe('B');
    expect(team2?.isHome).toBe(true);
    expect(team3?.opponentName).toBe('A');
  });
});

describe('useTeamsDirectory', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseTeams.mockReturnValue({
      data: [
        { id: '1', name: 'Alfa', logo: null },
        { id: '2', name: 'Beta', logo: null },
      ],
      loading: false,
      errorMessage: null,
      rawError: null,
      refresh: jest.fn(),
    });
    mockUseQuery.mockImplementation(({ queryKey }: { queryKey: readonly unknown[] }) => {
      if (queryKey.includes('directoryStandings')) {
        return {
          data: [
            {
              teamId: '2',
              stageId: null,
              groupId: null,
              roundId: null,
              groupName: null,
              points: 30,
              position: 1,
              form: 'WWWWW',
            },
            {
              teamId: '1',
              stageId: null,
              groupId: null,
              roundId: null,
              groupName: null,
              points: 20,
              position: 2,
              form: 'LLLLL',
            },
          ],
          refetch: jest.fn(),
        };
      }
      return {
        data: {
          '1': {
            fixtureId: 'f9',
            date: '2026-07-12T15:00:00Z',
            isHome: true,
            opponentId: '2',
            opponentName: 'Beta',
          },
        },
        refetch: jest.fn(),
      };
    });
  });

  it('merges standings without starting the removed next-fixtures query, default sort A–Z', () => {
    const { result } = renderHook(() => useTeamsDirectory('444', 26781));
    // Default alfabetico: Alfa (id 1) prima di Beta (id 2)
    expect(result.current.rows.map((r) => r.id)).toEqual(['1', '2']);
    const first = result.current.rows[0];
    const second = result.current.rows[1];
    expect(first?.name).toBe('Alfa');
    expect(first?.points).toBe(20);
    expect(second?.points).toBe(30);
    expect(result.current.hasStandings).toBe(true);
    expect(mockUseQuery).toHaveBeenCalledTimes(1);
  });

  it('preserves missing standing points as null', () => {
    mockUseQuery.mockImplementationOnce(() => ({
      data: [
        {
          teamId: '1',
          stageId: null,
          groupId: null,
          roundId: null,
          groupName: null,
          points: null,
          position: 1,
          form: null,
        },
      ],
      refetch: jest.fn(),
    }));

    const { result } = renderHook(() => useTeamsDirectory('444', 26781));

    expect(result.current.rows.find((row) => row.id === '1')?.points).toBeNull();
  });

  it('does not invent a position when a standing has no position', () => {
    mockUseQuery.mockImplementationOnce(() => ({
      data: [
        {
          teamId: '1',
          stageId: null,
          groupId: null,
          roundId: null,
          groupName: null,
          points: 34,
          position: null,
          form: null,
        },
      ],
      refetch: jest.fn(),
    }));

    const { result } = renderHook(() => useTeamsDirectory('384', 23746));
    expect(result.current.rows.find((row) => row.id === '1')?.position).toBeNull();
  });

  it('sorts alphabetically and by form', () => {
    const { result } = renderHook(() => useTeamsDirectory('444', 26781));
    act(() => result.current.setSort('alpha'));
    expect(result.current.rows.map((r) => r.name)).toEqual(['Alfa', 'Beta']);

    act(() => result.current.setSort('form'));
    // Beta WWWWW (15) prima di Alfa LLLLL (0)
    expect(result.current.rows.map((r) => r.id)).toEqual(['2', '1']);
  });
});
