import { ThemeProvider } from '@shopify/restyle';
import { QueryClientContext } from '@tanstack/react-query';
import React from 'react';
import TestRenderer, { act, create } from 'react-test-renderer';

import { baseTheme } from '@/core/theme/theme';

const mockBack = jest.fn();
const mockPush = jest.fn();
const mockTrack = jest.fn();
const mockLoggerInfo = jest.fn();
const mockPrefetch = jest.fn();
const mockAlert = jest.fn();
let mockFocusCallback: (() => void | (() => void)) | undefined;
let mockAppStateCallback: ((state: string) => void) | undefined;
let mockTimeZone = 'Europe/Rome';
let mockQueryClient: React.ContextType<typeof QueryClientContext>;

jest.mock('@tanstack/react-query', () => ({
  QueryClientContext: jest.requireActual('react').createContext(undefined),
}));
jest.mock('expo-router', () => ({ useFocusEffect: (callback: () => void | (() => void)) => { mockFocusCallback = callback; }, useRouter: () => ({ back: mockBack, push: mockPush }) }));
jest.mock('@/core/i18n', () => ({ t: (k: string, d?: string) => d ?? k, useLocale: () => 'it' }));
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

jest.mock('react-native-svg', () => {
  const ReactLocal = jest.requireActual('react');
  const SvgElement = ({ children, ...props }: any) =>
    ReactLocal.createElement('SvgElement', props, children);

  return {
    __esModule: true,
    default: SvgElement,
    Defs: SvgElement,
    RadialGradient: SvgElement,
    Rect: SvgElement,
    Stop: SvgElement,
  };
});

jest.mock('lucide-react-native', () => ({
  ArrowBigDown: () => null,
  ArrowBigUp: () => null,
  CalendarDays: () => null,
  ChevronLeft: () => null,
  ChevronRight: () => null,
  ChevronDown: () => null,
  ChevronUp: () => null,
  Radio: () => null,
  Trophy: () => null,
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
    TouchableRipple: mk('TouchableRipple'),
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
    const C = ({ children, ...props }: any) => ReactLocal.createElement(name, props, children);
    return C;
  };
  return {
    ScrollView: mk('ScrollView'),
    Image: mk('Image'),
    Modal: mk('Modal'),
    Platform: { OS: 'ios' },
    View: mk('View'),
    Text: mk('Text'),
    TouchableOpacity: ({ children, onPress }: any) =>
      ReactLocal.createElement('TouchableOpacity', { onPress }, children),
    useWindowDimensions: () => ({ width: 375, height: 812, scale: 2, fontScale: 2 }),
    StyleSheet: {
      absoluteFill: {},
      create: (s: any) => s,
      flatten: (s: any) => s,
      hairlineWidth: 1,
    },
    RefreshControl: (_props: any) => null,
    AppState: { addEventListener: (_event: string, callback: (state: string) => void) => { mockAppStateCallback = callback; return { remove: jest.fn() }; } },
    Alert: { alert: (...args: unknown[]) => mockAlert(...args) },
  };
});

// Evita side effects (timezone formatter)
jest.mock('@/shared/datetime/timezone', () => ({
  formatTimeLocal: () => '12:00',
  getUserTimeZone: () => mockTimeZone,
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
type MockTodayMatchesState = {
  loading: boolean;
  data: any[];
  error: Error | null;
  refresh: () => Promise<void>;
  hasData?: boolean;
};
type MockTodayMatchesArgs = [string, string, boolean?];

let mockTodayMatchesState: MockTodayMatchesState = {
  loading: false,
  data: [],
  error: null,
  refresh: mockRefresh,
};

const mockUseTodayMatches = jest.fn<MockTodayMatchesState, MockTodayMatchesArgs>(
  () => mockTodayMatchesState,
);

jest.mock('../hooks/useTodayMatches', () => ({
  useTodayMatches: (...args: [string, string, boolean?]) => mockUseTodayMatches(...args),
}));

import { SCOPE } from '../constants';
import { TodayScreen, useTodayScreenModel } from '../screens/TodayScreen';

function render() {
  return create(
    <QueryClientContext.Provider value={mockQueryClient}>
      <ThemeProvider theme={baseTheme}>
        <TodayScreen />
      </ThemeProvider>
    </QueryClientContext.Provider>,
  );
}

describe('TodayScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockQueryClient = { prefetchQuery: mockPrefetch } as unknown as React.ContextType<
      typeof QueryClientContext
    >;
    mockUseTodayMatches.mockClear();
    mockCollapsed = false;
    mockTimeZone = 'Europe/Rome';
    mockTodayMatchesState = {
      loading: false,
      data: [],
      error: null,
      refresh: mockRefresh,
    };
  });

  test('preserves the selected day on returning from a match after midnight', async () => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date('2026-10-29T22:58:00.000Z'));
      mockTodayMatchesState = { loading: false, error: null, refresh: mockRefresh, data: [
        { id: 'm1', date: '2026-10-29T18:00:00Z', status: 'NS', league: { id: '8', name: 'Premier League' }, home_team: { id: '1', name: 'A' }, away_team: { id: '2', name: 'B' } },
      ] };
      let tree!: TestRenderer.ReactTestRenderer;
      await act(async () => { tree = render(); });
      const originalFrom = mockUseTodayMatches.mock.calls.at(-1)?.[0];
      act(() => tree.root.findByProps({ testID: 'match-card-m1' }).props.onPress());
      jest.setSystemTime(new Date('2026-10-29T23:05:00.000Z'));
      await act(async () => { mockFocusCallback?.(); });
      expect(mockUseTodayMatches.mock.calls.at(-1)?.[0]).toBe(originalFrom);
    } finally { jest.useRealTimers(); }
  });

  test('ends a return without confirmation when loading fails without usable data', async () => {
    mockTodayMatchesState = { loading: false, hasData: true, error: null, refresh: mockRefresh, data: [
      { id: 'm1', date: '2026-10-29T18:00:00Z', status: 'NS', league: { id: '8', name: 'Premier League' }, home_team: { id: '1', name: 'A' }, away_team: { id: '2', name: 'B' } },
    ] };
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => { tree = render(); });
    act(() => tree.root.findByProps({ testID: 'match-card-m1' }).props.onPress());
    mockTodayMatchesState = { loading: false, hasData: false, error: new Error('offline'), refresh: mockRefresh, data: [] };
    await act(async () => { mockFocusCallback?.(); });
    expect(mockTrack).toHaveBeenCalledWith(`${SCOPE}.Restore.Unconfirmed`, { reason: 'unavailable' });
  });

  test.each(['focus-first', 'active-first'])('preserves detail return over focus and active after midnight (%s)', async (order) => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date('2026-10-29T22:58:00.000Z'));
      mockTodayMatchesState = { loading: false, error: null, refresh: mockRefresh, data: [
        { id: 'm1', date: '2026-10-29T18:00:00Z', status: 'NS', league: { id: '8', name: 'Premier League' }, home_team: { id: '1', name: 'A' }, away_team: { id: '2', name: 'B' } },
      ] };
      let tree!: TestRenderer.ReactTestRenderer;
      await act(async () => { tree = render(); });
      await act(async () => { mockFocusCallback?.(); });
      const from = mockUseTodayMatches.mock.calls.at(-1)?.[0];
      act(() => tree.root.findByProps({ testID: 'match-card-m1' }).props.onPress());
      jest.setSystemTime(new Date('2026-10-29T23:05:00.000Z'));
      if (order === 'active-first') await act(async () => { mockAppStateCallback?.('active'); });
      await act(async () => { mockFocusCallback?.(); });
      if (order === 'focus-first') await act(async () => { mockAppStateCallback?.('active'); });
      expect(mockUseTodayMatches.mock.calls.at(-1)?.[0]).toBe(from);
    } finally { jest.useRealTimers(); }
  });

  test('a later background and foreground follows today after a detail return', async () => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date('2026-10-29T22:58:00.000Z'));
      mockTodayMatchesState = { loading: false, hasData: true, error: null, refresh: mockRefresh, data: [
        { id: 'm1', date: '2026-10-29T18:00:00Z', status: 'NS', league: { id: '8', name: 'Premier League' }, home_team: { id: '1', name: 'A' }, away_team: { id: '2', name: 'B' } },
      ] };
      let tree!: TestRenderer.ReactTestRenderer;
      await act(async () => { tree = render(); });
      const from = mockUseTodayMatches.mock.calls.at(-1)?.[0];
      act(() => tree.root.findByProps({ testID: 'match-card-m1' }).props.onPress());
      jest.setSystemTime(new Date('2026-10-29T23:05:00.000Z'));
      await act(async () => { mockFocusCallback?.(); mockAppStateCallback?.('active'); });
      expect(mockUseTodayMatches.mock.calls.at(-1)?.[0]).toBe(from);
      await act(async () => { mockAppStateCallback?.('background'); mockAppStateCallback?.('active'); });
      expect(mockUseTodayMatches.mock.calls.at(-1)?.[0]).not.toBe(from);
    } finally { jest.useRealTimers(); }
  });

  test('screen selects the current civil date in the effective timezone', async () => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date('2026-01-14T21:00:00Z'));
      mockTimeZone = 'Asia/Kathmandu';
      await act(async () => { render(); });
      expect(mockUseTodayMatches.mock.calls.at(-1)?.[0]).toBe('2026-01-14T18:15:00.000Z');
    } finally { jest.useRealTimers(); }
  });

  test.each([
    [false, [], '—', '—'],
    [true, [], 0, 0],
    [true, [{ id: 'cached', date: '2026-01-01T12:00:00Z', status: 'NS', league: { id: '8', name: 'League' } }], 1, 1],
  ])('summary counts distinguish unavailable, empty and cached datasets', async (hasData, data, matches, leagues) => {
    mockTodayMatchesState = { loading: false, hasData, error: hasData ? null : new Error('offline'), refresh: mockRefresh, data };
    let model!: ReturnType<typeof useTodayScreenModel>;
    function Capture() { model = useTodayScreenModel(); return null; }
    await act(async () => { create(<QueryClientContext.Provider value={mockQueryClient}><ThemeProvider theme={baseTheme}><Capture /></ThemeProvider></QueryClientContext.Provider>); });
    expect(model.todaySummary.find((item) => item.key === 'matches')?.value).toBe(matches);
    expect(model.todaySummary.find((item) => item.key === 'leagues')?.value).toBe(leagues);
    expect(model.filteredCounts.matches).toBe(matches);
  });

  test('does not send ambiguous PEN to the shared final-match route', async () => {
    mockTodayMatchesState = { loading: false, error: null, refresh: mockRefresh, data: [
      { id: 'ambiguous', date: '2026-10-29T18:00:00Z', status: 'PEN', league: { id: '8', name: 'Premier League' }, home_team: { id: '1', name: 'A' }, away_team: { id: '2', name: 'B' } },
    ] };
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => { tree = render(); });
    act(() => tree.root.findByProps({ testID: 'match-card-ambiguous' }).props.onPress());
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockAlert).toHaveBeenCalled();
  });

  test('filters the league list when upcoming is selected', async () => {
    mockTodayMatchesState = { loading: false, hasData: true, error: null, refresh: mockRefresh, data: [
      { id: 'future', date: '2026-10-29T18:00:00Z', status: 'NS', league: { id: '8', name: 'League' }, home_team: { id: '1', name: 'A' }, away_team: { id: '2', name: 'B' } },
      { id: 'final', date: '2026-10-29T19:00:00Z', status: 'FT', league: { id: '8', name: 'League' }, home_team: { id: '1', name: 'A' }, away_team: { id: '2', name: 'B' } },
    ] };
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => { tree = render(); });
    expect(tree.root.findAllByProps({ testID: 'match-card-final' }).length).toBeGreaterThan(0);
    act(() => tree.root.findByProps({ testID: 'today-filter-upcoming' }).props.onPress());
    expect(tree.root.findAllByProps({ testID: 'match-card-future' }).length).toBeGreaterThan(0);
    expect(tree.root.findAllByProps({ testID: 'match-card-final' })).toHaveLength(0);
  });

  test('autonomous focus after midnight follows today without refreshing the previous range', async () => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date('2026-10-29T22:58:00.000Z'));
      await act(async () => { render(); });
      const previousFrom = mockUseTodayMatches.mock.calls.at(-1)?.[0];
      jest.setSystemTime(new Date('2026-10-29T23:05:00.000Z'));
      await act(async () => { mockFocusCallback?.(); });
      expect(mockUseTodayMatches.mock.calls.at(-1)?.[0]).not.toBe(previousFrom);
      expect(mockRefresh).not.toHaveBeenCalled();
    } finally { jest.useRealTimers(); }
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

    const retry = root.findByProps({ testID: 'error-state-retry' });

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

  test('navigates dates from header controls', async () => {
    mockTodayMatchesState = {
      loading: false,
      data: [],
      error: null,
      refresh: mockRefresh,
    };

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = render();
    });
    const root = tree.root as unknown as TestRenderer.ReactTestInstance;
    const firstRange = mockUseTodayMatches.mock.calls[0];

    act(() => {
      root.findByProps({ testID: 'today-date-next' }).props.onPress();
    });

    const nextRange = mockUseTodayMatches.mock.calls[mockUseTodayMatches.mock.calls.length - 1];
    expect(nextRange?.[0]).not.toBe(firstRange?.[0]);
    expect(mockTrack).toHaveBeenCalledWith(
      `${SCOPE}.Date.Changed`,
      expect.objectContaining({ source: 'next' }),
    );

    act(() => {
      root.findByProps({ testID: 'today-date-prev' }).props.onPress();
    });

    expect(mockTrack).toHaveBeenCalledWith(
      `${SCOPE}.Date.Changed`,
      expect.objectContaining({ source: 'previous' }),
    );
  });

  test('opens calendar and selects a specific date', async () => {
    mockTodayMatchesState = {
      loading: false,
      data: [],
      error: null,
      refresh: mockRefresh,
    };

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = render();
    });
    const root = tree.root as unknown as TestRenderer.ReactTestInstance;

    act(() => {
      root.findByProps({ testID: 'today-date-calendar' }).props.onPress();
    });

    expect(root.findByProps({ testID: 'today-calendar-panel' })).toBeTruthy();

    act(() => {
      root.findByProps({ testID: 'today-calendar-month-next' }).props.onPress();
    });
    expect(mockTrack).toHaveBeenCalledWith(
      `${SCOPE}.Date.CalendarMonthChanged`,
      expect.objectContaining({ direction: 'next' }),
    );

    const day = root.findAll(
      (node) =>
        typeof node.props?.testID === 'string' &&
        node.props.testID.startsWith('today-calendar-day-') &&
        typeof node.props.onPress === 'function',
    )[0];

    act(() => {
      day.props.onPress();
    });

    expect(mockTrack).toHaveBeenCalledWith(
      `${SCOPE}.Date.Changed`,
      expect.objectContaining({ source: 'calendar' }),
    );
    expect(root.findAllByProps({ testID: 'today-calendar-panel' })).toHaveLength(0);
  });

  test('calendar exposes a selected day and closes on the system request', async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => { tree = render(); });
    act(() => tree.root.findByProps({ testID: 'today-date-calendar' }).props.onPress());
    const selected = tree.root.findAll((node) => typeof node.props?.testID === 'string' && node.props.testID.startsWith('today-calendar-day-') && node.props.accessibilityState?.selected === true);
    expect(selected.length).toBeGreaterThan(0);
    const modal = tree.root.findByType('Modal' as never);
    act(() => modal.props.onRequestClose());
    expect(tree.root.findAllByProps({ testID: 'today-calendar-panel' })).toHaveLength(0);
  });

  test('calendar exposes a separate heading and close button', async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => { tree = render(); });
    act(() => tree.root.findByProps({ testID: 'today-date-calendar' }).props.onPress());
    const heading = tree.root.findAll((node) => node.type === ('Text' as never) && node.props.accessibilityRole === 'header' && node.props.children === 'Seleziona una data');
    expect(heading).toHaveLength(1);
    const close = tree.root.findAll((node) => node.type === ('TouchableRipple' as never) && node.props.testID === 'today-calendar-close')[0];
    expect(close.props.accessibilityRole).toBe('button');
    expect(close.props.style).toEqual(expect.objectContaining({ minHeight: 44, minWidth: 44 }));
    act(() => close.props.onPress());
    expect(tree.root.findAllByProps({ testID: 'today-calendar-panel' })).toHaveLength(0);
  });

  test.each([['NS', true], ['FT', true], ['POST', false], ['PEN', false]])('match action follows status %s', async (status, navigates) => {
    mockPush.mockClear(); mockAlert.mockClear();
    mockTodayMatchesState = { loading: false, error: null, refresh: mockRefresh, data: [
      { id: 'action', date: '2026-10-29T18:00:00Z', status, league: { id: '8', name: 'League' }, home_team: { id: '1', name: 'A' }, away_team: { id: '2', name: 'B' } },
    ] };
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => { tree = render(); });
    act(() => tree.root.findByProps({ testID: 'match-card-action' }).props.onPress());
    expect(mockPush).toHaveBeenCalledTimes(navigates ? 1 : 0);
    expect(mockAlert).toHaveBeenCalledTimes(navigates ? 0 : 1);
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
      scroll.props.onScroll({ nativeEvent: { contentOffset: { y: 100 } } });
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
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/match',
      params: { id: 'm1', target: 'events' },
    });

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
    mockQueryClient = undefined;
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
