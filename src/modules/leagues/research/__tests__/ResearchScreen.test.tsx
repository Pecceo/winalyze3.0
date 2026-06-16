import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { useResearchPlayers } from '../hooks/useResearchPlayers';
import { getResearchResultsTableLayout, ResearchScreen } from '../screens/ResearchScreen';
import type { ResearchResult } from '../types';

const mockRouterPush = jest.fn();
const mockUsePlayerStatistics = jest.fn();
const mockUsePlayerStatHighlights = jest.fn();

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/supabase', () => ({ getSupabaseClient: jest.fn() }));
jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockRouterPush(...args),
  },
}));
jest.mock('@/modules/player/statistics', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');

  return {
    FiltersToggle: () => createElement(MockText, null, 'Filters toggle'),
    Per90Toggle: () => createElement(MockText, null, 'Per90 toggle'),
    StatsTable: () => createElement(MockText, null, 'Season stats loaded'),
    LoadingState: () => createElement(MockText, null, 'Loading stats'),
    usePlayerStatistics: (...args: unknown[]) => mockUsePlayerStatistics(...args),
    usePlayerStatHighlights: (...args: unknown[]) => mockUsePlayerStatHighlights(...args),
  };
});
jest.mock('@/modules/player/statistics/i18n/register', () => ({
  registerPlayerStatisticsI18n: jest.fn(),
  ps: (_key: string, fallback?: string) => fallback ?? _key,
}));
jest.mock('../hooks/useResearchPlayers');

const mockUseResearchPlayers = useResearchPlayers as jest.MockedFunction<typeof useResearchPlayers>;

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

const baseHookState = {
  data: [],
  isLoading: false,
  isFetching: false,
  error: null,
  refetch: jest.fn(),
} as unknown as ReturnType<typeof useResearchPlayers>;

const sampleResults: ResearchResult[] = [
  {
    id: '1',
    player: {
      id: 1,
      name: 'Player A',
      photoUrl: 'photo-a',
      team: { id: 10, name: 'Team A', logoUrl: 'logo-a' },
    },
    categoryAverage: 2.4,
    delayMatches: 2,
    delayMinutes: 180,
    lastMatch: {
      id: 99,
      date: '01-01-2025 - 20:45',
      home: { id: 10, name: 'Team A', logoUrl: 'logo-a' },
      away: { id: 11, name: 'Team B', logoUrl: 'logo-b' },
    },
    nextMatch: {
      id: 100,
      date: '05-01-2025 - 18:30',
      home: { id: 10, name: 'Team A', logoUrl: 'logo-a' },
      away: { id: 12, name: 'Team C', logoUrl: 'logo-c' },
    },
  },
  {
    id: '2',
    player: {
      id: 2,
      name: 'Player B',
      photoUrl: 'photo-b',
      team: null,
    },
    categoryAverage: null,
    delayMatches: 1,
    delayMinutes: 90,
    lastMatch: null,
    nextMatch: {
      id: 0,
      date: null,
      home: null,
      away: null,
    },
  },
];

describe('ResearchScreen', () => {
  beforeEach(() => {
    mockRouterPush.mockReset();
    mockUsePlayerStatistics.mockReset();
    mockUsePlayerStatHighlights.mockReset();
    mockUsePlayerStatistics.mockReturnValue({
      filter: 'all',
      per90: false,
      suffix: '_avg',
      row: { player_id: 1 },
      query: {
        isPending: false,
        isError: false,
        error: null,
        refetch: jest.fn(),
      },
      actions: {
        setFilter: jest.fn(),
        togglePer90: jest.fn(),
      },
    });
    mockUsePlayerStatHighlights.mockReturnValue({ highlightedKeys: null });
    mockUseResearchPlayers.mockReturnValue(baseHookState);
  });

  it('calcola la tabella risultati per mostrare sempre una mezza colonna', () => {
    const phoneLayout = getResearchResultsTableLayout(baseTheme, 390);
    const phoneVisibleWidth =
      phoneLayout.columnWidths.player +
      phoneLayout.columnWidths.delay +
      phoneLayout.columnWidths.last / 2;

    expect(phoneLayout.contentWidth).toBeGreaterThan(phoneLayout.viewportWidth);
    expect(Math.abs(phoneVisibleWidth - phoneLayout.viewportWidth)).toBeLessThanOrEqual(1);
    expect(phoneLayout.columnWidths.last).toBeGreaterThan(phoneLayout.columnWidths.delay);
    expect(phoneLayout.columnWidths.seasonStats).toBeGreaterThan(0);
    expect(phoneLayout.contentWidth).toBe(
      phoneLayout.columnWidths.player +
        phoneLayout.columnWidths.delay +
        phoneLayout.columnWidths.last +
        phoneLayout.columnWidths.next +
        phoneLayout.columnWidths.seasonStats,
    );

    const wideLayout = getResearchResultsTableLayout(baseTheme, 900);
    const wideVisibleWidth =
      wideLayout.columnWidths.player +
      wideLayout.columnWidths.delay +
      wideLayout.columnWidths.last / 2;

    expect(wideLayout.contentWidth).toBeGreaterThan(wideLayout.viewportWidth);
    expect(Math.abs(wideVisibleWidth - wideLayout.viewportWidth)).toBeLessThanOrEqual(1);
    expect(wideLayout.columnWidths.last).toBeGreaterThan(wideLayout.columnWidths.delay);
    expect(wideLayout.columnWidths.seasonStats).toBeGreaterThan(0);
  });

  it('renders results only after search', async () => {
    mockUseResearchPlayers.mockImplementation(
      (filters) =>
        ({
          ...baseHookState,
          data: filters ? sampleResults : [],
        }) as unknown as ReturnType<typeof useResearchPlayers>,
    );

    const { getByText, queryByText, getAllByText, getByTestId } = renderWithTheme(
      <ResearchScreen leagueId="99" seasonId={null} />,
    );

    expect(mockUseResearchPlayers).toHaveBeenCalledWith(null);
    expect(queryByText('Risultati')).toBeNull();

    fireEvent.press(getByText('D'));
    fireEvent.press(getByText('Ricerca'));

    await waitFor(() => {
      expect(getByText('Risultati')).toBeTruthy();
    });

    expect(mockUseResearchPlayers).toHaveBeenLastCalledWith(
      expect.objectContaining({
        category: 'inceppato',
        positionTypeId: 25,
        minMatches: 1,
      }),
    );

    expect(getByText('Player A')).toBeTruthy();
    expect(getByText('Player B')).toBeTruthy();
    expect(getAllByText('Team A')).toHaveLength(1);
    expect(getByText('Media 2.4')).toBeTruthy();
    expect(getAllByText('vs')).toHaveLength(2);
    expect(getByText('Team B')).toBeTruthy();
    expect(getByText('Team C')).toBeTruthy();
    expect(getByText('Stagionali')).toBeTruthy();
    expect(getAllByText('Stats')).toHaveLength(2);
    expect(getByText('01-01-2025 - 20:45')).toBeTruthy();
    expect(getByText('05-01-2025 - 18:30')).toBeTruthy();
    expect(getAllByText('-').length).toBeGreaterThan(0);
    expect(getByTestId('league.research.results.viewport').props.horizontal).toBe(true);
    expect(
      StyleSheet.flatten(getByTestId('league.research.results.content').props.style).width,
    ).toBeGreaterThan(0);
  });

  it('opens actions from the last match cell and can navigate to that match', async () => {
    mockUseResearchPlayers.mockImplementation(
      (filters) =>
        ({
          ...baseHookState,
          data: filters ? sampleResults : [],
        }) as unknown as ReturnType<typeof useResearchPlayers>,
    );

    const { getByText, getByTestId } = renderWithTheme(
      <ResearchScreen leagueId="99" seasonId={2025} />,
    );

    fireEvent.press(getByText('D'));
    fireEvent.press(getByText('Ricerca'));

    await waitFor(() => {
      expect(getByTestId('league.research.match.last.1')).toBeTruthy();
    });

    fireEvent.press(getByTestId('league.research.match.last.1'));
    expect(getByTestId('league.research.lastMatchActions.modal')).toBeTruthy();

    fireEvent.press(getByTestId('league.research.lastMatchActions.openMatch'));
    expect(mockRouterPush).toHaveBeenCalledWith('/match/99');
  });

  it('navigates directly from the next match cell', async () => {
    mockUseResearchPlayers.mockImplementation(
      (filters) =>
        ({
          ...baseHookState,
          data: filters ? sampleResults : [],
        }) as unknown as ReturnType<typeof useResearchPlayers>,
    );

    const { getByText, getByTestId } = renderWithTheme(<ResearchScreen leagueId="99" />);

    fireEvent.press(getByText('D'));
    fireEvent.press(getByText('Ricerca'));

    await waitFor(() => {
      expect(getByTestId('league.research.match.next.1')).toBeTruthy();
    });

    fireEvent.press(getByTestId('league.research.match.next.1'));
    expect(mockRouterPush).toHaveBeenCalledWith('/match/100');
  });

  it('opens the seasonal statistics modal from the new table column', async () => {
    mockUseResearchPlayers.mockImplementation(
      (filters) =>
        ({
          ...baseHookState,
          data: filters ? sampleResults : [],
        }) as unknown as ReturnType<typeof useResearchPlayers>,
    );

    const { getByText, getByTestId } = renderWithTheme(
      <ResearchScreen leagueId="99" seasonId={2025} />,
    );

    fireEvent.press(getByText('D'));
    fireEvent.press(getByText('Ricerca'));

    await waitFor(() => {
      expect(getByTestId('league.research.seasonStats.1')).toBeTruthy();
    });

    fireEvent.press(getByTestId('league.research.seasonStats.1'));

    expect(getByTestId('league.research.seasonStats.modal')).toBeTruthy();
    expect(getByText('Statistiche stagionali - Player A')).toBeTruthy();
    expect(getByText('Season stats loaded')).toBeTruthy();
    expect(mockUsePlayerStatistics).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        cacheKey: 'single:99:2025',
        mode: 'single',
      }),
    );
  });

  it('renders repeated player ids without duplicate row key warnings', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const firstResult = sampleResults[0];
    const secondResult = sampleResults[1];
    if (!firstResult || !secondResult) {
      throw new Error('Test fixture missing research results');
    }
    const duplicateResults: ResearchResult[] = [
      {
        ...firstResult,
        id: '132249',
        player: {
          ...firstResult.player,
          id: 132249,
          name: 'Repeated Player A',
        },
      },
      {
        ...secondResult,
        id: '132249',
        player: {
          ...secondResult.player,
          id: 132249,
          name: 'Repeated Player B',
        },
      },
    ];

    try {
      mockUseResearchPlayers.mockImplementation(
        (filters) =>
          ({
            ...baseHookState,
            data: filters ? duplicateResults : [],
          }) as unknown as ReturnType<typeof useResearchPlayers>,
      );

      const { getByText } = renderWithTheme(<ResearchScreen leagueId="99" seasonId={null} />);

      fireEvent.press(getByText('D'));
      fireEvent.press(getByText('Ricerca'));

      await waitFor(() => {
        expect(getByText('Repeated Player B')).toBeTruthy();
      });

      const duplicateKeyWarnings = consoleError.mock.calls.filter(([message]) =>
        String(message).includes('Encountered two children with the same key'),
      );
      expect(duplicateKeyWarnings).toHaveLength(0);
    } finally {
      consoleError.mockRestore();
    }
  });

  it('shows empty state when no results', async () => {
    mockUseResearchPlayers.mockImplementation(
      (filters) =>
        ({
          ...baseHookState,
          data: filters ? [] : [],
        }) as unknown as ReturnType<typeof useResearchPlayers>,
    );

    const { getByText } = renderWithTheme(<ResearchScreen leagueId="99" />);

    fireEvent.press(getByText('D'));
    fireEvent.press(getByText('Ricerca'));

    await waitFor(() => {
      expect(getByText('Nessun risultato')).toBeTruthy();
    });
  });

  it('shows error state when query fails', async () => {
    mockUseResearchPlayers.mockImplementation(
      (filters) =>
        ({
          ...baseHookState,
          data: [],
          error: filters ? new Error('Boom') : null,
        }) as unknown as ReturnType<typeof useResearchPlayers>,
    );

    const { getByText } = renderWithTheme(<ResearchScreen leagueId="99" />);

    fireEvent.press(getByText('D'));
    fireEvent.press(getByText('Ricerca'));

    await waitFor(() => {
      expect(getByText('Boom')).toBeTruthy();
    });
  });

  it('renders the new research tabs, descriptions and filter labels', () => {
    const { getByText } = renderWithTheme(<ResearchScreen leagueId="99" />);

    expect(getByText('Spento')).toBeTruthy();
    expect(getByText('Impreciso')).toBeTruthy();
    expect(getByText('Morbido')).toBeTruthy();

    fireEvent.press(getByText('Spento'));
    expect(
      getByText('Seleziona i filtri per trovare i giocatori che non tirano da molto tempo.'),
    ).toBeTruthy();
    expect(getByText('Partite senza Tiro')).toBeTruthy();
    expect(getByText('Media tiri')).toBeTruthy();

    fireEvent.press(getByText('Impreciso'));
    expect(
      getByText(
        'Seleziona i filtri per trovare i giocatori che non tirano in porta da molto tempo.',
      ),
    ).toBeTruthy();
    expect(getByText('Partite senza Tiro in porta')).toBeTruthy();

    fireEvent.press(getByText('Morbido'));
    expect(
      getByText('Seleziona i filtri per trovare i giocatori che non fanno tackle da molto tempo.'),
    ).toBeTruthy();
    expect(getByText('Partite senza Tackle')).toBeTruthy();
    expect(getByText('Media tackle')).toBeTruthy();
  });
});
