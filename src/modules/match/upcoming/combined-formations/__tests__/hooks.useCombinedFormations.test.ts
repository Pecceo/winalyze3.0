// File: src/modules/match/upcoming/combined-formations/__tests__/hooks.useCombinedFormations.test.ts
// Descrizione: Test dell'orchestratore Duelli (XI officials condivisa + modello props).
// Responsabilità: Mappatura XI, selezione/zone, props selezionato, angles e stati.

import { act, renderHook } from '@testing-library/react-native';

import { useCombinedFormations } from '../hooks/useCombinedFormations';
import type { RecentFormRow } from '../services/schemas';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({
  logger: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
}));

const mockUseOfficialFormations = jest.fn();
jest.mock('@/modules/match/upcoming/officials', () => ({
  useOfficialFormations: (args: unknown) => mockUseOfficialFormations(args),
}));

const mockUseRecentFormQuery = jest.fn();
const mockUseRefereeQuery = jest.fn();
jest.mock('../services/queries', () => ({
  useRecentFormQuery: (ids: unknown, opts: unknown) => mockUseRecentFormQuery(ids, opts),
  useRefereeQuery: (id: unknown, opts: unknown) => mockUseRefereeQuery(id, opts),
}));

const officialPlayer = (id: number, row: number, col: number, name = `P${id}`) => ({
  id,
  name,
  jersey: String(id),
  image: null,
  row,
  col,
  isCaptain: false,
});

const formRows = (playerId: number, fouls: number, drawn = 1): RecentFormRow[] =>
  Array.from({ length: 10 }, (_, i) => ({
    player_id: playerId,
    position_id: 26,
    fixture_id: 100 + i,
    fixture_date: `2026-0${(i % 6) + 1}-01T00:00:00Z`,
    is_home: true,
    minutes_played: 90,
    fouls,
    fouls_drawn: drawn,
    tackles: 2,
    yellow_cards: i === 0 ? 1 : 0,
    red_cards: 0,
  }));

const matchData = {
  id: 555,
  league_id: 10,
  season_id: 20,
  home_team_id: 1,
  away_team_id: 2,
  status: 'NS',
  date: '2027-01-01T20:00:00Z',
};

type SetupProps = { currentMatchData: typeof matchData };

function setup({
  home = [officialPlayer(11, 1, 1), officialPlayer(12, 3, 1)],
  // l'away ha anche un difensore: nell'interleave cartesiano avvicina il MID 22 al MID 12
  away = [officialPlayer(21, 1, 1), officialPlayer(23, 2, 1), officialPlayer(22, 3, 1)],
  form = {
    '12': formRows(12, 2),
    '22': formRows(22, 1, 3),
    '23': formRows(23, 1, 1),
  } as Record<string, RecentFormRow[]>,
  referee = null as unknown,
  officialsOverrides = {} as Record<string, unknown>,
} = {}) {
  mockUseOfficialFormations.mockReturnValue({
    loading: false,
    error: null,
    status: 'probable',
    source: 'lineups',
    hasData: home.length + away.length > 0,
    isEmpty: home.length + away.length === 0,
    homePlayers: home,
    awayPlayers: away,
    homeFormation: '4-3-3',
    awayFormation: '3-5-2',
    homeUnavailableIds: new Set<string>(),
    awayUnavailableIds: new Set<string>(),
    homeReplacedIds: new Set<string>(),
    awayReplacedIds: new Set<string>(),
    refetch: jest.fn(),
    ...officialsOverrides,
  });
  mockUseRecentFormQuery.mockReturnValue({
    data: form,
    isPending: false,
    refetch: jest.fn(),
  });
  mockUseRefereeQuery.mockReturnValue({
    data: referee,
    isPending: false,
    refetch: jest.fn(),
  });
  return renderHook<ReturnType<typeof useCombinedFormations>, SetupProps>(
    ({ currentMatchData }: SetupProps) =>
      useCombinedFormations({ enabled: true, matchData: currentMatchData }),
    { initialProps: { currentMatchData: matchData } },
  );
}

describe('useCombinedFormations (Duelli)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('maps officials XI to PlayerView with team_id and exposes formations', () => {
    const { result } = setup();
    expect(result.current.homePlayers).toHaveLength(2);
    expect(String(result.current.homePlayers[0].team_id)).toBe('1');
    expect(String(result.current.awayPlayers[0].team_id)).toBe('2');
    expect(result.current.homeFormation).toBe('4-3-3');
    expect(result.current.lineupStatus).toBe('probable');
    expect(result.current.hasData).toBe(true);
    expect(result.current.statsReady).toBe(true);
  });

  it('selection exposes zone opponents, selected props and sorted duels', () => {
    const { result } = setup();
    const mid = result.current.homePlayers.find((p) => p.row === 3);
    expect(mid).toBeTruthy();

    act(() => result.current.onPlayerPress(mid!));
    expect(result.current.selectedPlayer?.id).toBe(12);
    // unico avversario di movimento: 22
    expect(result.current.nearbyPlayers.map((p) => p.id)).toEqual([22]);

    const props = result.current.selectedProps;
    expect(props).not.toBeNull();
    // 20 falli in 900' shrunk verso prior MID -> per90 tra prior e 2
    expect(props!.per90).toBeGreaterThan(1.288);
    expect(props!.per90).toBeLessThan(2);
    expect(props!.p1plus).toBeGreaterThan(props!.p2plus);
    expect(result.current.selectedDuels).toHaveLength(1);
    expect(result.current.selectedDuels[0].pressure90).toBeGreaterThan(0);

    // toggle: ripremere deseleziona
    act(() => result.current.onPlayerPress(mid!));
    expect(result.current.selectedPlayer).toBeNull();
  });

  it('selectPlayerById selects from angles taps', () => {
    const { result } = setup();
    act(() => result.current.selectPlayerById('22'));
    expect(result.current.selectedPlayer?.id).toBe(22);
  });

  it('clears the selected player synchronously when the match changes', () => {
    const { result, rerender } = setup();
    const selected = result.current.homePlayers.find((player) => player.id === 12);
    act(() => result.current.onPlayerPress(selected!));
    expect(result.current.selectedPlayer?.id).toBe(12);

    rerender({ currentMatchData: { ...matchData, id: 556 } });

    expect(result.current.selectedPlayer).toBeNull();
  });

  it('builds fouls angles for movement players', () => {
    const { result } = setup();
    // il giocatore 12 (2 falli/match su 10 match) supera la soglia over
    const over = result.current.angles.find((a) => a.kind === 'fouls_over');
    expect(over).toBeTruthy();
    expect(over!.playerId).toBe('12');
    expect(over!.probability).toBeGreaterThan(0.35);
  });

  it('maps referee profile to severity and multipliers', () => {
    const { result } = setup({
      referee: {
        refereeId: 7,
        name: 'M. Guida',
        imagePath: null,
        matchesCount: 12,
        yellowsPerMatch: 5.0,
        foulsPerMatch: 26,
        leagueYellowsPerMatch: 4.0,
        leagueFoulsPerMatch: 24,
      },
    });
    expect(result.current.referee?.severity).toBe('strict');
    expect(result.current.referee?.cardsMultiplier).toBe(1.25);
    expect(result.current.referee?.foulsMultiplier).toBeCloseTo(26 / 24, 5);
  });

  it('is empty when officials chain has no data', () => {
    const { result } = setup({
      home: [],
      away: [],
      form: {},
      officialsOverrides: { hasData: false, isEmpty: true, status: 'none', source: 'none' },
    });
    expect(result.current.isEmpty).toBe(true);
    expect(result.current.angles).toEqual([]);
    expect(result.current.selectedProps).toBeNull();
  });
});
