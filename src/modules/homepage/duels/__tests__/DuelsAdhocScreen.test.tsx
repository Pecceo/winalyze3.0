import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';

const mockFetchTeamById = jest.fn();

jest.mock('react', () => {
  const actual = jest.requireActual('react');
  return {
    ...actual,
    lazy: () => {
      const Mock = () => null;
      Mock.displayName = 'MockLazyComponent';
      return Mock;
    },
  };
});

jest.mock('expo-router', () => {
  const back = jest.fn();
  const useLocalSearchParams = jest.fn();
  const useFocusEffect = (effect: () => void | (() => void)) => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    ReactModule.useEffect(() => effect(), [effect]);
  };
  return {
    router: { back },
    useFocusEffect,
    useLocalSearchParams,
  };
});

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/src/core/i18n', () => ({
  t: (key: string, fallback?: string) => fallback ?? key,
}));
jest.mock('@/src/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('../i18n/register', () => ({
  hd: (key: string, fallback?: string) => fallback ?? key,
  registerHomepageDuelsI18n: jest.fn(),
}));

jest.mock('../services/teams', () => ({
  fetchTeamById: (...args: unknown[]) => mockFetchTeamById(...args),
}));

import { DuelsAdhocScreen } from '../screens/DuelsAdhocScreen';

const mockBack = router.back as jest.MockedFunction<typeof router.back>;
const mockUseLocalSearchParams = useLocalSearchParams as jest.MockedFunction<
  typeof useLocalSearchParams
>;

describe('DuelsAdhocScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseLocalSearchParams.mockReturnValue({
      homeTeamId: '10',
      awayTeamId: '20',
      homeLeagueId: '1',
      awayLeagueId: '1',
    });
    mockFetchTeamById.mockImplementation(async (id: string) => ({
      id: String(id),
      name: `Team ${id}`,
      logo: null,
    }));
  });

  it('renders teams and switches tabs', async () => {
    const { getByText, getByTestId } = render(<DuelsAdhocScreen />);

    await waitFor(() => expect(getByText('Team 10')).toBeTruthy());
    expect(getByText('Team 20')).toBeTruthy();

    fireEvent.press(getByTestId('duelsAdhoc.tab.analysis'));
    expect(getByTestId('duelsAdhoc.tab.analysis')).toBeTruthy();
    fireEvent.press(getByTestId('duelsAdhoc.back'));
    expect(mockBack).toHaveBeenCalled();
  });

  it('shows loading state or fallback shell while fetching teams', () => {
    const pending = new Promise(() => {});
    mockFetchTeamById.mockReturnValue(pending);

    const { queryByText, unmount } = render(<DuelsAdhocScreen />);

    expect(
      queryByText('Caricamento confronto...') ??
        queryByText('Seleziona il tipo di mercati per continuare'),
    ).toBeTruthy();
    unmount();
  });

  it('shows error when params are missing and navigates back', async () => {
    mockUseLocalSearchParams.mockReturnValue({});

    const { getByText } = render(<DuelsAdhocScreen />);

    await waitFor(() => expect(getByText('ID squadre mancanti')).toBeTruthy());
    fireEvent.press(getByText('Torna Indietro'));
    expect(mockBack).toHaveBeenCalled();
  });

  it('shows cross-league notice when leagues differ', async () => {
    mockUseLocalSearchParams.mockReturnValue({
      homeTeamId: '10',
      awayTeamId: '20',
      homeLeagueId: '1',
      awayLeagueId: '2',
    });
    mockFetchTeamById
      .mockResolvedValueOnce({ id: '10', name: 'Team 10', logo: null })
      .mockResolvedValueOnce({ id: '20', name: 'Team 20', logo: null });

    const { getByText } = render(<DuelsAdhocScreen />);

    await waitFor(() => expect(getByText('Team 10')).toBeTruthy());
    expect(
      getByText(
        'Le squadre appartengono a campionati diversi. I valori sono mostrati usando le rispettive basi dati; alcune metriche potrebbero non essere comparabili 1:1.',
      ),
    ).toBeTruthy();
  });

  it('shows error when fetch fails and allows back', async () => {
    mockFetchTeamById.mockRejectedValueOnce(new Error('boom'));

    const { getByText } = render(<DuelsAdhocScreen />);

    await waitFor(() =>
      expect(getByText('Si e verificato un errore durante il caricamento dei dati')).toBeTruthy(),
    );
    fireEvent.press(getByText('Torna Indietro'));
    expect(mockBack).toHaveBeenCalled();
  });
});
