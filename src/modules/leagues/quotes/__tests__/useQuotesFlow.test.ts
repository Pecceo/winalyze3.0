// File: src/modules/leagues/quotes/__tests__/useQuotesFlow.test.ts
// Descrizione: Test della macchina a stati useQuotesFlow.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderHook, act, waitFor } from '@testing-library/react-native';

import { useQuotesFlow } from '../hooks/useQuotesFlow';

const MATCH = {
  id: 'match-1',
  home_team: { id: 'home-1', name: 'Home FC' },
  away_team: { id: 'away-1', name: 'Away FC' },
};
const TEAM_A = { id: 'team-a', name: 'Team A' };
const TEAM_B = { id: 'team-b', name: 'Team B' };
const PLAYER = { id: 'player-1', display_name: 'Player 1' };
const STAT_KEY = 'tiri' as const;

describe('useQuotesFlow', () => {
  test('initial state at step 1', () => {
    const { result } = renderHook(() => useQuotesFlow());
    expect(result.current.state.step).toBe(1);
  });

  test('selectMatch -> step 2; selectCategory Partita -> step 5', () => {
    const { result } = renderHook(() => useQuotesFlow());
    act(() => result.current.actions.selectMatch(MATCH));
    expect(result.current.state.step).toBe(2);
    act(() => result.current.actions.selectCategory('Partita'));
    expect(result.current.state.step).toBe(5);
  });

  test('Giocatore flow advances until step 7', () => {
    const { result } = renderHook(() => useQuotesFlow());
    act(() => result.current.actions.selectMatch(MATCH));
    act(() => result.current.actions.selectCategory('Giocatore'));
    act(() => result.current.actions.selectTeam(TEAM_A));
    act(() => result.current.actions.selectPlayer(PLAYER));
    act(() => result.current.actions.selectStat(STAT_KEY));
    expect(result.current.state.step).toBe(7);
  });

  test('resetToStep clears subsequent selections', () => {
    const { result } = renderHook(() => useQuotesFlow());
    act(() => {
      result.current.actions.selectMatch(MATCH);
      result.current.actions.selectCategory('Giocatore');
      result.current.actions.selectTeam(TEAM_A);
      result.current.actions.selectPlayer(PLAYER);
      result.current.actions.selectStat(STAT_KEY);
    });
    expect(result.current.state.step).toBe(7);

    act(() => result.current.resetToStep(3));
    expect(result.current.state.step).toBe(3);
    expect(result.current.state.player).toBeNull();
    expect(result.current.state.stat).toBeNull();
    expect(result.current.state.betType).toBeNull();
  });

  test('guards and helper flags surface missing dependencies', () => {
    const { result } = renderHook(() => useQuotesFlow());
    act(() => result.current.resetToStep(5));

    expect(result.current.state.step).toBe(5);
    expect(result.current.canProceed).toBe(false);
    expect(result.current.getStepError()).toBe('guards.matchMissing');

    act(() => {
      result.current.actions.selectMatch(MATCH);
      result.current.actions.selectCategory('Squadra');
      result.current.actions.selectTeam(TEAM_A);
      result.current.actions.selectStat(STAT_KEY);
    });
    expect(result.current.state.step).toBe(6);
    expect(result.current.getStepError()).toBeNull();

    act(() => result.current.resetToStep(7));
    expect(result.current.getStepError()).toBe('guards.betTypeMissing');
    expect(result.current.canProceed).toBe(false);

    act(() => result.current.actions.selectBetType('Under/Over'));
    expect(result.current.canProceed).toBe(true);
    expect(result.current.getStepError()).toBeNull();
    expect(result.current.currentStepConfig?.field).toBe('filter');
  });

  test('filters stay compatible with betType and restore previous choice per scope', () => {
    const { result } = renderHook(() => useQuotesFlow());
    act(() => {
      result.current.actions.selectMatch(MATCH);
      result.current.actions.selectCategory('Squadra');
      result.current.actions.selectTeam(TEAM_A);
      result.current.actions.selectStat(STAT_KEY);
      result.current.actions.selectBetType('1X2');
    });

    expect(result.current.availableFilters).toEqual(['1', 'X', '2']);
    act(() => result.current.actions.setFilter('1'));
    expect(result.current.state.filter).toBe('1');

    act(() => result.current.actions.selectBetType('Under/Over'));
    expect(result.current.availableFilters).toEqual(['Under', 'Over']);
    expect(result.current.state.filter).toBeNull();

    act(() => result.current.actions.setFilter('Under'));
    act(() => result.current.actions.selectBetType('1X2'));
    expect(result.current.state.filter).toBe('1');
  });

  test('position filter is remembered per team for Giocatore category', () => {
    const { result } = renderHook(() => useQuotesFlow());
    act(() => {
      result.current.actions.selectMatch(MATCH);
      result.current.actions.selectCategory('Giocatore');
      result.current.actions.selectTeam(TEAM_A);
    });

    act(() => result.current.actions.setPositionFilter('DIFENSORI'));
    expect(result.current.state.positionFilter).toBe('DIFENSORI');

    act(() => result.current.actions.selectTeam(TEAM_B));
    expect(result.current.state.positionFilter).toBeNull();

    act(() => result.current.actions.selectTeam(TEAM_A));
    expect(result.current.state.positionFilter).toBe('DIFENSORI');
  });

  test('breadcrumbs skip irrelevant steps (Partita category)', () => {
    const { result } = renderHook(() => useQuotesFlow());
    act(() => {
      result.current.actions.selectMatch(MATCH);
      result.current.actions.selectCategory('Partita');
    });

    expect(result.current.breadcrumbs.map((crumb) => crumb.key)).toEqual(['match', 'category']);
  });

  test('persists and hydrates state when persistSession is enabled', async () => {
    const leagueId = 'serie-a';
    const storageKey = `leagues.quotes.flow:${leagueId}`;
    const persisted = {
      step: 7,
      match: MATCH,
      category: 'Squadra' as const,
      team: TEAM_A,
      player: null,
      stat: STAT_KEY,
      betType: 'Under/Over' as const,
      filter: 'Under' as const,
      positionFilter: null,
      memories: {
        positionByTeam: { [TEAM_A.id]: 'DIFENSORI' },
        filterByScope: {},
      },
    };
    const getItemMock = AsyncStorage.getItem as jest.MockedFunction<typeof AsyncStorage.getItem>;
    getItemMock.mockResolvedValueOnce(JSON.stringify(persisted));
    const setItemMock = AsyncStorage.setItem as jest.MockedFunction<typeof AsyncStorage.setItem>;

    const { result } = renderHook(() => useQuotesFlow({ persistSession: true, leagueId }));

    await waitFor(() => expect(result.current.isHydrated).toBe(true));
    expect(result.current.state.match?.id).toBe(MATCH.id);
    expect(result.current.state.betType).toBe('Under/Over');
    expect(result.current.state.filter).toBe('Under');

    act(() => {
      result.current.actions.setFilter('Over');
    });

    await waitFor(() => expect(setItemMock).toHaveBeenCalled());
    const [, payload] = setItemMock.mock.calls.at(-1)!;
    const parsed = JSON.parse(payload as string);
    expect(parsed.filter).toBe('Over');
    expect(setItemMock.mock.calls.at(-1)?.[0]).toBe(storageKey);
  });

  test('resetAll clears state and will be persisted on next save', async () => {
    const leagueId = 'serie-a-reset';
    const storageKey = `leagues.quotes.flow:${leagueId}`;
    const getItemMock = AsyncStorage.getItem as jest.MockedFunction<typeof AsyncStorage.getItem>;
    getItemMock.mockResolvedValueOnce(null);
    const setItemMock = AsyncStorage.setItem as jest.MockedFunction<typeof AsyncStorage.setItem>;

    const { result } = renderHook(() => useQuotesFlow({ persistSession: true, leagueId }));

    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    act(() => {
      result.current.actions.selectMatch(MATCH);
      result.current.actions.selectCategory('Giocatore');
      result.current.actions.selectTeam(TEAM_A);
      result.current.actions.selectPlayer(PLAYER);
      result.current.actions.selectStat(STAT_KEY);
    });
    expect(result.current.state.step).toBe(7);

    act(() => {
      result.current.actions.resetAll();
    });

    expect(result.current.state.step).toBe(1);
    expect(result.current.state.match).toBeNull();
    expect(result.current.state.category).toBeNull();

    await waitFor(() => expect(setItemMock).toHaveBeenCalled());
    const [savedKey, savedPayload] = setItemMock.mock.calls.at(-1)!;
    expect(savedKey).toBe(storageKey);
    const saved = JSON.parse(savedPayload as string);
    expect(saved.step).toBe(1);
    expect(saved.match).toBeNull();
  });
});
