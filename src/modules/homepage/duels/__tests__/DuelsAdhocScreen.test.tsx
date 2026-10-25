import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';

const mockFetchTeamById = jest.fn();
const mockPreMatchAnalysisScreen = jest.fn();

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
  const push = jest.fn();
  const useLocalSearchParams = jest.fn();
  const useFocusEffect = (effect: () => void | (() => void)) => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    ReactModule.useEffect(() => effect(), [effect]);
  };
  return {
    router: { back, push },
    useFocusEffect,
    useLocalSearchParams,
  };
});

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/src/core/flags', () => ({
  isMatchPreMatchMarketPickerEnabled: () => false,
}));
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

jest.mock('@/modules/match/upcoming/compare', () => {
  const ReactModule = jest.requireActual('react') as typeof import('react');
  const { ScrollView, Text, View } = jest.requireActual(
    'react-native',
  ) as typeof import('react-native');
  const { useMatchTabScroll } = jest.requireActual(
    '@/shared/hooks/useMatchTabScroll',
  ) as typeof import('@/shared/hooks/useMatchTabScroll');
  const Mock = () =>
    ReactModule.createElement(
      View,
      null,
      ReactModule.createElement(Text, null, 'Mock Compare'),
      ReactModule.createElement(ScrollView, {
        testID: 'duels.adhoc.scroll',
        ...useMatchTabScroll('compare-classic'),
      }),
    );
  Mock.displayName = 'MockPreMatchCompareScreen';
  return { PreMatchCompareScreen: Mock };
});

jest.mock('@/modules/match/upcoming/analysis', () => {
  const ReactModule = jest.requireActual('react') as typeof import('react');
  const { Text } = jest.requireActual('react-native') as typeof import('react-native');
  const Mock = (props: Record<string, unknown>) => {
    mockPreMatchAnalysisScreen(props);
    return ReactModule.createElement(Text, null, 'Mock Analysis');
  };
  Mock.displayName = 'MockPreMatchAnalysisScreen';
  return { PreMatchAnalysisScreen: Mock };
});

jest.mock('@/modules/match/upcoming/officials', () => {
  const ReactModule = jest.requireActual('react') as typeof import('react');
  const { Text } = jest.requireActual('react-native') as typeof import('react-native');
  const Mock = () => ReactModule.createElement(Text, null, 'Mock Officials');
  Mock.displayName = 'MockOfficialsTabScreen';
  return { OfficialsTabScreen: Mock };
});

jest.mock('@/modules/match/upcoming/combined-formations', () => {
  const ReactModule = jest.requireActual('react') as typeof import('react');
  const { Text } = jest.requireActual('react-native') as typeof import('react-native');
  const Mock = () => ReactModule.createElement(Text, null, 'Mock Duelli');
  Mock.displayName = 'MockCombinedFormationsScreen';
  return { CombinedFormationsScreen: Mock };
});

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
    const { getByLabelText, getByText, getByTestId, queryByText } = render(<DuelsAdhocScreen />);

    await waitFor(() => expect(mockFetchTeamById).toHaveBeenCalledTimes(2));
    await act(async () => undefined);
    await waitFor(() => expect(getByText('Team 10')).toBeTruthy());
    expect(getByText('Team 20')).toBeTruthy();
    expect(getByText('VS')).toBeTruthy();
    expect(queryByText('Ad hoc')).toBeNull();
    expect(queryByText('Confronto')).toBeNull();
    expect(queryByText('N/D')).toBeNull();
    expect(queryByText('Stadio N/D')).toBeNull();

    fireEvent.press(getByTestId('tab.match.analysis'));
    await waitFor(() => expect(getByText('Mock Analysis')).toBeTruthy());
    fireEvent.press(getByLabelText('Indietro'));
    expect(mockBack).toHaveBeenCalled();
  });

  it('leaves the shared scroll unmodified in DuelsAdhocMatchContent', async () => {
    const screen = render(<DuelsAdhocScreen />);
    await waitFor(() => expect(screen.getByTestId('duels.adhoc.scroll')).toBeTruthy());
    const props = screen.getByTestId('duels.adhoc.scroll').props;
    expect(props).not.toHaveProperty('contentOffset');
    expect(props).not.toHaveProperty('onScroll');
    expect(props).not.toHaveProperty('scrollEventThrottle');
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

  it('renders the match-style tab bar when leagues differ', async () => {
    mockUseLocalSearchParams.mockReturnValue({
      homeTeamId: '10',
      awayTeamId: '20',
      homeLeagueId: '1',
      awayLeagueId: '2',
    });
    mockFetchTeamById
      .mockResolvedValueOnce({ id: '10', name: 'Team 10', logo: null })
      .mockResolvedValueOnce({ id: '20', name: 'Team 20', logo: null });

    const { getByTestId, getByText, queryByText } = render(<DuelsAdhocScreen />);

    await waitFor(() => expect(getByText('Team 10')).toBeTruthy());
    expect(getByTestId('tab.match.compare')).toBeTruthy();
    expect(getByTestId('tab.match.analysis')).toBeTruthy();
    expect(getByTestId('tab.match.officials')).toBeTruthy();
    expect(getByTestId('tab.match.combinedFormations')).toBeTruthy();
    expect(getByText('Formazioni')).toBeTruthy();
    expect(queryByText('Ufficiali')).toBeNull();
    expect(
      queryByText(
        'Le squadre appartengono a campionati diversi. I valori sono mostrati usando le rispettive basi dati; alcune metriche potrebbero non essere comparabili 1:1.',
      ),
    ).toBeNull();

    fireEvent.press(getByTestId('tab.match.analysis'));
    await waitFor(() => expect(mockPreMatchAnalysisScreen).toHaveBeenCalled());
    const lastAnalysisCall =
      mockPreMatchAnalysisScreen.mock.calls[mockPreMatchAnalysisScreen.mock.calls.length - 1];
    expect(lastAnalysisCall?.[0]).toEqual(
      expect.objectContaining({
        awayLeagueId: '2',
        homeLeagueId: '1',
        leagueId: '1',
      }),
    );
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

  it('ignores a stale team request after route params change', async () => {
    let rejectStaleHome: ((reason?: unknown) => void) | undefined;
    const staleHome = new Promise<never>((_resolve, reject) => {
      rejectStaleHome = reject;
    });
    mockFetchTeamById.mockImplementation((id: string) => {
      if (id === '10') return staleHome;
      return Promise.resolve({ id, name: `Team ${id}`, logo: null });
    });

    const screen = render(<DuelsAdhocScreen />);
    mockUseLocalSearchParams.mockReturnValue({
      homeTeamId: '30',
      awayTeamId: '40',
      homeLeagueId: '1',
      awayLeagueId: '1',
    });
    screen.rerender(<DuelsAdhocScreen />);

    await waitFor(() => expect(screen.getByText('Team 30')).toBeTruthy());
    expect(screen.getByText('Team 40')).toBeTruthy();

    await act(async () => {
      rejectStaleHome?.(new Error('stale request'));
      await staleHome.catch(() => undefined);
    });

    expect(
      screen.queryByText('Si e verificato un errore durante il caricamento dei dati'),
    ).toBeNull();
    expect(screen.getByText('Team 30')).toBeTruthy();
    expect(screen.getByText('Team 40')).toBeTruthy();
  });
});
