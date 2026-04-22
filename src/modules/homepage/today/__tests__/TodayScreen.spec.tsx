import { ThemeProvider } from '@shopify/restyle';
import React from 'react';
import TestRenderer, { act, create } from 'react-test-renderer';

import { baseTheme } from '@/core/theme/theme';

const mockBack = jest.fn();
const mockPush = jest.fn();
const mockTrack = jest.fn();
const mockLoggerInfo = jest.fn();
const mockPrefetch = jest.fn();
const mockUseQueryClient = jest.fn();

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => mockUseQueryClient(),
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack, push: mockPush }) }));
jest.mock('@/core/i18n', () => ({ t: (k: string, d?: string) => d ?? k }));
jest.mock('@/core/analytics', () => ({ track: (...args: unknown[]) => mockTrack(...args) }));
jest.mock('@/core/logger/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: (...args: unknown[]) => mockLoggerInfo(...args),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));
jest.mock('../i18n/register', () => ({
  ht: (k: string, d?: string) => d ?? k,
  registerHomepageTodayI18n: jest.fn(),
}));

jest.mock('react-native-paper', () => {
  const ReactLocal = jest.requireActual('react');
  const mk = (name: string) => {
    const C = ({ children, ...props }: any) => ReactLocal.createElement(name, props, children);
    return C;
  };
  return {
    Button: mk('Button'),
    Surface: mk('Surface'),
    TouchableRipple: ({ children, onPress, onPressIn }: any) =>
      ReactLocal.createElement('TouchableRipple', { onPress, onPressIn }, children),
  };
});

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

// Safe mocks per RN native modules
jest.mock('react-native', () => {
  // Need local require to avoid out-of-scope refs inside jest.mock factory
  const ReactLocal = jest.requireActual('react');
  const mk = (name: string) => {
    const C = ({ children }: any) => ReactLocal.createElement(name, null, children);
    return C;
  };
  return {
    ScrollView: mk('ScrollView'),
    View: mk('View'),
    Text: mk('Text'),
    TouchableOpacity: ({ children, onPress }: any) =>
      ReactLocal.createElement('TouchableOpacity', { onPress }, children),
    useWindowDimensions: () => ({ width: 375, height: 812, scale: 2, fontScale: 2 }),
    StyleSheet: { create: (s: any) => s, flatten: (s: any) => s },
    RefreshControl: (_props: any) => null,
  };
});

// Evita side effects (timezone formatter)
jest.mock('@/shared/datetime/timezone', () => ({
  formatTimeLocal: () => '12:00',
  getUserTimeZone: () => 'Europe/Rome',
}));

jest.mock('@/modules/match/completed/statistics/services/getMatchStatistics', () => ({
  getMatchStatistics: jest.fn(async () => ({})),
}));

jest.mock('@/modules/match/completed/statistics/services/queryKeys', () => ({
  queryKeys: {
    matchCompletedStatistics: (id: string) => ['matchCompletedStatistics', id],
  },
}));

jest.mock('@/modules/match/upcoming/analysis/services/getAnalysisMatches', () => ({
  getAnalysisMatches: jest.fn(async () => ({})),
}));

jest.mock('@/modules/match/upcoming/analysis/services/queryKeys', () => ({
  analysisFixturesKey: (leagueId: string, homeId: string, awayId: string) => [
    'analysisFixtures',
    leagueId,
    homeId,
    awayId,
  ],
}));

const mockToggleSection = jest.fn();
let mockCollapsed = false;
jest.mock('../hooks/useCollapsibleSections', () => ({
  useCollapsibleSections: () => ({
    isCollapsed: () => mockCollapsed,
    toggleSection: (id: string) => mockToggleSection(id),
  }),
}));

const mockRefresh = jest.fn(async () => undefined);
let mockTodayMatchesState: {
  loading: boolean;
  data: any[];
  error: Error | null;
  refresh: () => Promise<void>;
} = {
  loading: false,
  data: [],
  error: null,
  refresh: mockRefresh,
};

jest.mock('../hooks/useTodayMatches', () => ({
  useTodayMatches: () => mockTodayMatchesState,
}));

import { SCOPE } from '../constants';
import { TodayScreen } from '../screens/TodayScreen';

function render() {
  return create(
    <ThemeProvider theme={baseTheme}>
      <TodayScreen />
    </ThemeProvider>,
  );
}

describe('TodayScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseQueryClient.mockReturnValue({ prefetchQuery: mockPrefetch });
    mockCollapsed = false;
    mockTodayMatchesState = {
      loading: false,
      data: [],
      error: null,
      refresh: mockRefresh,
    };
  });

  test('render loading state (LoadingState)', async () => {
    mockTodayMatchesState = {
      loading: true,
      data: [],
      error: null,
      refresh: mockRefresh,
    };
    let tree: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = render();
    });
    const root = tree!.root;
    expect(root.findByProps({ testID: 'matches-skeleton' })).toBeTruthy();
  });

  test('render error state and retry calls refresh', async () => {
    mockTodayMatchesState = {
      loading: false,
      data: [],
      error: new Error('boom'),
      refresh: mockRefresh,
    };
    let tree: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = render();
    });
    const root = tree!.root;
    const errorView = root.findByProps({ testID: 'matches-error' });
    expect(errorView).toBeTruthy();

    // trova il bottone “Riprova”
    const retry = root.findAll(
      (n) => n.props?.accessibilityRole === 'button' && typeof n.props?.onPress === 'function',
    )[0];

    await act(async () => {
      retry.props.onPress();
    });

    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  test('render empty state when no matches', async () => {
    mockTodayMatchesState = {
      loading: false,
      data: [],
      error: null,
      refresh: mockRefresh,
    };
    let tree: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = render();
    });
    const root = tree!.root;
    expect(root.findByProps({ testID: 'matches-empty' })).toBeTruthy();
  });

  test('render list (ok state)', async () => {
    mockTodayMatchesState = {
      loading: false,
      error: null,
      refresh: mockRefresh,
      data: [
        {
          id: 'm1',
          date: '2025-01-01T12:00:00.000Z',
          status: 'NS',
          home_team: { id: 'a', name: 'A', logo: null },
          away_team: { id: 'b', name: 'B', logo: null },
          league: { id: 'L1', name: 'League 1', logo: null },
        },
      ],
    };

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = render();
    });
    const root = tree.root as unknown as TestRenderer.ReactTestInstance;

    expect(root.findByProps({ testID: 'today-scroll' })).toBeTruthy();
    expect(root.findByProps({ testID: 'section-L1' })).toBeTruthy();
  });

  test('handles interactions and prefetches matches', async () => {
    mockTodayMatchesState = {
      loading: false,
      error: null,
      refresh: mockRefresh,
      data: [
        {
          id: 'm1',
          date: '2025-01-01T12:00:00.000Z',
          status: 'FT',
          score_home: 1,
          score_away: 2,
          home_team: { id: 'h1', name: 'Home 1', logo: null },
          away_team: { id: 'a1', name: 'Away 1', logo: null },
          league: { id: 'L1', name: 'League 1', logo: null },
        },
        {
          id: 'm2',
          date: '2025-01-01T15:00:00.000Z',
          status: 'NS',
          home_team: { id: 'h2', name: 'Home 2', logo: null },
          away_team: { id: 'a2', name: 'Away 2', logo: null },
          league: { id: 'L1', name: 'League 1', logo: null },
        },
        {
          id: 'm3',
          date: '2025-01-01T18:00:00.000Z',
          status: 'NS',
          home_team: { id: null, name: 'Home 3', logo: null },
          away_team: { id: 'a3', name: 'Away 3', logo: null },
          league: { id: 'L1', name: 'League 1', logo: null },
        },
      ],
    };

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = render();
    });
    const root = tree.root as unknown as TestRenderer.ReactTestInstance;

    const scroll = root.findByProps({ testID: 'today-scroll' });
    act(() => {
      scroll.props.onScroll();
    });
    expect(mockTrack).toHaveBeenCalledWith(`${SCOPE}.List.Scrolled`);

    const section = root.findByProps({ testID: 'section-L1' });
    act(() => {
      section.props.onLayout();
    });
    expect(mockTrack).toHaveBeenCalledWith(`${SCOPE}.League.Impression`, {
      leagueId: 'L1',
      index: 0,
    });

    const header = root.findByProps({ testID: 'league-header-L1' });
    act(() => {
      header.props.onToggle();
    });
    expect(mockToggleSection).toHaveBeenCalledWith('L1');

    const card1 = root.findByProps({ testID: 'match-card-m1' });
    act(() => {
      card1.props.onPressIn();
    });
    act(() => {
      card1.props.onPress();
    });
    expect(mockPush).toHaveBeenCalledWith('/match/m1');

    const card2 = root.findByProps({ testID: 'match-card-m2' });
    act(() => {
      card2.props.onPressIn();
    });

    const card3 = root.findByProps({ testID: 'match-card-m3' });
    act(() => {
      card3.props.onPressIn();
    });

    expect(mockPrefetch).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: ['matchCompletedStatistics', 'm1'],
        staleTime: 60_000,
      }),
    );
    expect(mockPrefetch).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: ['analysisFixtures', 'L1', 'h2', 'a2'],
        staleTime: 60_000,
      }),
    );
    expect(mockPrefetch).toHaveBeenCalledTimes(2);
  });

  test('renders collapsed league without matches', async () => {
    mockCollapsed = true;
    mockTodayMatchesState = {
      loading: false,
      error: null,
      refresh: mockRefresh,
      data: [
        {
          id: 'm1',
          date: '2025-01-01T12:00:00.000Z',
          status: 'NS',
          home_team: { id: 'a', name: 'A', logo: null },
          away_team: { id: 'b', name: 'B', logo: null },
          league: { id: 'L1', name: 'League 1', logo: null },
        },
      ],
    };

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = render();
    });
    const root = tree.root as unknown as TestRenderer.ReactTestInstance;

    const header = root.findByProps({ testID: 'league-header-L1' });
    expect(header.props.accessibilityLabel).toContain('chiusa');
    expect(root.findAllByProps({ testID: 'match-card-m1' }).length).toBe(0);
  });

  test('skips prefetch when query client is unavailable', async () => {
    mockUseQueryClient.mockImplementationOnce(() => {
      throw new Error('no client');
    });
    mockTodayMatchesState = {
      loading: false,
      error: null,
      refresh: mockRefresh,
      data: [
        {
          id: 'm1',
          date: '2025-01-01T12:00:00.000Z',
          status: 'NS',
          home_team: { id: 'a', name: 'A', logo: null },
          away_team: { id: 'b', name: 'B', logo: null },
          league: { id: 'L1', name: 'League 1', logo: null },
        },
      ],
    };

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = render();
    });
    const root = tree.root as unknown as TestRenderer.ReactTestInstance;

    const card = root.findByProps({ testID: 'match-card-m1' });
    act(() => {
      card.props.onPressIn();
    });
    expect(mockPrefetch).not.toHaveBeenCalled();
  });
});
