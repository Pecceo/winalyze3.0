import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { QuotesScreen } from '../screens/QuotesScreen';
import * as queries from '../services/queries';

jest.mock('../services/queries', () => {
  const fixtures = [
    {
      id: 'm1',
      league_id: '1',
      season_id: '2026',
      date: '2026-03-10T20:00:00.000Z',
      round: '25',
      status: 'DA GIOCARE',
      home_team: { id: 't1', name: 'Milan', logo: null },
      away_team: { id: 't2', name: 'Inter', logo: null },
    },
  ];

  const markets = [
    { id: '2', name: '1X2', developer_name: 'one_x_two' },
    { id: '3', name: 'Over/Under 2.5', developer_name: 'ou_25' },
  ];

  const odds = [
    {
      id: 'o1',
      fixture_id: 'm1',
      market_id: '2',
      bookmaker_id: 'b1',
      bookmaker_name: 'Book A',
      label: '1',
      name: 'Home',
      line: null,
      value: 2.2,
    },
    {
      id: 'o2',
      fixture_id: 'm1',
      market_id: '2',
      bookmaker_id: 'b2',
      bookmaker_name: 'Book B',
      label: '1',
      name: 'Home',
      line: null,
      value: 2.05,
    },
  ];

  return {
    __esModule: true,
    getUpcomingMatchesForNextRound: jest.fn(async () => fixtures),
    getMarketsForFixtureByCategory: jest.fn(async () => markets),
    getOddsForFixtureMarket: jest.fn(async () => odds),
  };
});

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } },
  });

  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('QuotesScreen integration (3-card)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (AsyncStorage.getItem as jest.MockedFunction<typeof AsyncStorage.getItem>).mockResolvedValue(
      null,
    );
  });

  it('selects match/category/market and renders sorted odds list', async () => {
    const { getByTestId, findByText, getByText } = renderWithClient(
      <QuotesScreen leagueId="L1" seasonId={2026} />,
    );

    await waitFor(() => expect(getByTestId('match-m1')).toBeTruthy());
    expect(queries.getUpcomingMatchesForNextRound).toHaveBeenCalledWith('L1', {
      seasonId: 2026,
    });
    fireEvent.press(getByTestId('match-m1'));

    fireEvent.press(getByText('Partita'));

    const market = await findByText('Doppia Chance');
    fireEvent.press(market);

    // Nuova UI: un outcome normalizzato ("1") con la quota migliore, espandibile per i book.
    await waitFor(() => expect(getByTestId('quotes.outcome.o:1|')).toBeTruthy());
    expect(getByText('2.20')).toBeTruthy(); // best = Book A
    fireEvent.press(getByTestId('quotes.outcome.o:1|.header'));
    await findByText('Book B');
  });

  it('reveals cards progressively (match -> category -> market)', async () => {
    const { getByTestId, queryByTestId, getByText } = renderWithClient(
      <QuotesScreen leagueId="L1" seasonId={2026} />,
    );

    expect(queryByTestId('card-category')).toBeNull();
    expect(queryByTestId('card-market')).toBeNull();

    await waitFor(() => expect(getByTestId('match-m1')).toBeTruthy());
    fireEvent.press(getByTestId('match-m1'));

    await waitFor(() => expect(getByTestId('card-category')).toBeTruthy());
    expect(queryByTestId('card-market')).toBeNull();

    fireEvent.press(getByText('Partita'));
    await waitFor(() => expect(getByTestId('card-market')).toBeTruthy());

    for (const testID of ['card-match', 'card-category', 'card-market']) {
      const cardStyle = StyleSheet.flatten(getByTestId(testID).props.style);
      expect(cardStyle.backgroundColor).toBe('transparent');
      expect(cardStyle.borderWidth).toBe(0);
    }
  });

  it('shows match error state and allows retry', async () => {
    (queries.getUpcomingMatchesForNextRound as jest.Mock).mockImplementationOnce(async () => {
      throw new Error('boom');
    });

    const { findByText, getByTestId } = renderWithClient(
      <QuotesScreen leagueId="L1" seasonId={2026} />,
    );

    const retryButton = await findByText('Riprova');
    fireEvent.press(retryButton);

    await waitFor(() => expect(getByTestId('match-m1')).toBeTruthy());
  });

  it('shows a terminal empty state without retry when the season has ended', async () => {
    const { findByText, queryByTestId, queryByText } = renderWithClient(
      <QuotesScreen leagueId="L1" seasonEnded seasonId={2025} />,
    );

    expect(await findByText('Stagione conclusa')).toBeTruthy();
    expect(
      await findByText('La stagione è terminata: non possono esserci altre partite.'),
    ).toBeTruthy();
    expect(queryByText('Riprova')).toBeNull();
    expect(queryByText(/Seleziona Partita/i)).toBeNull();
    expect(queryByText('Tocca qui per azzerare tutte le selezioni')).toBeNull();
    expect(queryByTestId('card-match')).toBeNull();
    expect(queryByTestId('quotes.resetAll')).toBeNull();
    expect(queries.getUpcomingMatchesForNextRound).not.toHaveBeenCalled();
  });
});
