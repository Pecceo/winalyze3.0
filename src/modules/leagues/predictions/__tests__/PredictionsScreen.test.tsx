import { useQueryClient } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useLeaguePredictions } from '../hooks/useLeaguePredictions';
import { PredictionsScreen } from '../screens/PredictionsScreen';
import { getFixturePredictionCards } from '../services/queries';
import { makeFixture } from '../test-utils';

jest.mock('../hooks/useLeaguePredictions', () => ({
  useLeaguePredictions: jest.fn(),
}));
jest.mock('../services/queries', () => ({
  getFixturePredictionCards: jest.fn(async () => []),
}));
jest.mock('../components/PredictionMatchCardContainer', () => ({
  PredictionMatchCardContainer: ({ fixture }: { fixture: { id: number } }) => {
    const ReactModule = jest.requireActual('react');
    const { Text } = jest.requireActual('react-native');
    return ReactModule.createElement(Text, { testID: `fixture-${fixture.id}` }, String(fixture.id));
  },
}));
jest.mock('../i18n/register', () => ({
  registerPredictionsI18n: jest.fn(),
  lp: (_key: string, fallback: string, params?: Record<string, unknown>) => {
    if (params?.round) return fallback.replace('{{round}}', String(params.round));
    return fallback;
  },
}));
jest.mock('@tanstack/react-query', () => {
  const actual = jest.requireActual('@tanstack/react-query');
  return {
    ...actual,
    useQueryClient: jest.fn(),
  };
});
jest.mock('@/shared/ui/states', () => {
  const ReactModule = jest.requireActual('react');
  const { Pressable, Text, View } = jest.requireActual('react-native');
  return {
    QueryState: ({
      isLoading,
      error,
      isEmpty,
      renderLoading,
      renderError,
      renderEmpty,
      children,
    }: {
      isLoading: boolean;
      error: unknown;
      isEmpty: boolean;
      renderLoading: () => React.ReactNode;
      renderError: (error: unknown) => React.ReactNode;
      renderEmpty: () => React.ReactNode;
      children: React.ReactNode;
    }) => {
      if (isLoading) return ReactModule.createElement(ReactModule.Fragment, null, renderLoading());
      if (error) return ReactModule.createElement(ReactModule.Fragment, null, renderError(error));
      if (isEmpty) return ReactModule.createElement(ReactModule.Fragment, null, renderEmpty());
      return ReactModule.createElement(ReactModule.Fragment, null, children);
    },
    AppEmptyState: ({ title }: { title: string }) => ReactModule.createElement(Text, null, title),
    AppErrorState: ({
      subtitle,
      retryLabel,
      onRetry,
    }: {
      subtitle: string;
      retryLabel: string;
      onRetry: () => void;
    }) =>
      ReactModule.createElement(
        View,
        null,
        ReactModule.createElement(Text, null, subtitle),
        ReactModule.createElement(
          Pressable,
          { onPress: onRetry },
          ReactModule.createElement(Text, null, retryLabel),
        ),
      ),
  };
});

type HookState = ReturnType<typeof useLeaguePredictions>;

function hookState(overrides?: Partial<HookState>): HookState {
  return {
    enabled: true,
    fixtures: [],
    rounds: [],
    round: '',
    prevRound: undefined,
    nextRound: undefined,
    setRound: jest.fn(),
    isLoading: false,
    isFetching: false,
    error: null,
    refetch: jest.fn(async () => [] as never) as unknown as HookState['refetch'],
    ...overrides,
  } as HookState;
}

describe('PredictionsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useQueryClient as jest.Mock).mockReturnValue({
      getQueryData: jest.fn(() => undefined),
      prefetchQuery: jest.fn(async ({ queryFn }: { queryFn: () => Promise<unknown> }) => queryFn()),
    });
    (useLeaguePredictions as jest.Mock).mockReturnValue(hookState());
  });

  test('renders disabled state when feature is off', () => {
    (useLeaguePredictions as jest.Mock).mockReturnValue(hookState({ enabled: false }));
    const { getByText } = render(<PredictionsScreen leagueId="39" seasonId={2026} />);
    expect(getByText('Feature temporaneamente disabilitata')).toBeTruthy();
    expect(useLeaguePredictions).toHaveBeenCalledWith('39', 2026);
  });

  test('renders loading/error/empty states and retries on error', () => {
    const retry = jest.fn(async () => [] as never) as unknown as HookState['refetch'];
    (useLeaguePredictions as jest.Mock).mockReturnValue(
      hookState({
        isLoading: true,
      }),
    );
    const loading = render(<PredictionsScreen leagueId="39" />);
    expect(loading.getByLabelText('Caricamento partite in corso...')).toBeTruthy();

    (useLeaguePredictions as jest.Mock).mockReturnValue(
      hookState({
        isLoading: false,
        error: new Error('boom'),
        refetch: retry,
      }),
    );
    const error = render(<PredictionsScreen leagueId="39" />);
    fireEvent.press(error.getByText('Riprova'));
    expect(retry as jest.Mock).toHaveBeenCalled();

    (useLeaguePredictions as jest.Mock).mockReturnValue(hookState({ fixtures: [] }));
    const empty = render(<PredictionsScreen leagueId="39" />);
    expect(empty.getByText('Nessuna partita disponibile per la giornata selezionata')).toBeTruthy();
  });

  test('supports round navigation and dropdown selection', async () => {
    const setRound = jest.fn();
    (useLeaguePredictions as jest.Mock).mockReturnValue(
      hookState({
        round: '2',
        rounds: ['1', '2', '3'],
        prevRound: '1',
        nextRound: '3',
        setRound,
        fixtures: [makeFixture({ id: 300 })],
      }),
    );

    const { getByTestId } = render(<PredictionsScreen leagueId="39" />);

    fireEvent.press(getByTestId('predictions.nextRoundButton'));
    fireEvent.press(getByTestId('predictions.prevRoundButton'));
    fireEvent.press(getByTestId('predictions.roundSelector'));
    fireEvent.press(getByTestId('predictions.roundOption.1'));

    expect(setRound).toHaveBeenCalledWith('3');
    expect(setRound).toHaveBeenCalledWith('1');
  });

  test('prefetches completed fixtures through query client', async () => {
    const prefetchQuery = jest.fn(async ({ queryFn }: { queryFn: () => Promise<unknown> }) =>
      queryFn(),
    );
    (useQueryClient as jest.Mock).mockReturnValue({
      getQueryData: jest.fn(() => undefined),
      prefetchQuery,
    });
    (useLeaguePredictions as jest.Mock).mockReturnValue(
      hookState({
        fixtures: [
          makeFixture({ id: 401, status: 'FT' }),
          makeFixture({ id: 402, status: 'AET' }),
          makeFixture({ id: 403, status: 'NS' }),
        ],
      }),
    );

    render(<PredictionsScreen leagueId="39" />);

    await waitFor(() => expect(prefetchQuery).toHaveBeenCalledTimes(2));
    expect(getFixturePredictionCards).toHaveBeenCalledTimes(2);
  });
});
