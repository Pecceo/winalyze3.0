import { render } from '@testing-library/react-native';
import React from 'react';

import Route from '../quotes';

const mockUseLeagueContext = jest.fn();

jest.mock('@/app-lib/league/LeagueContext', () => ({
  useLeagueContext: () => mockUseLeagueContext(),
}));

jest.mock('@/app-lib/league/LeagueTabFrame', () => ({
  LeagueTabFrame: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('@/core/auth/SupabaseAuthProvider', () => ({
  useSupabaseAuth: () => ({
    loading: false,
    user: { birthDate: '1990-01-01' },
  }),
}));

jest.mock('@/core/flags', () => ({
  isLeaguesQuotesEnabled: () => true,
}));

jest.mock('@/core/theme', () => ({
  useAppTheme: () => ({ colors: { textPrimary: '#111827' } }),
}));

jest.mock('@/core/utils/birthDate', () => ({
  isMinorFromBirthDate: () => false,
}));

jest.mock('@/modules/leagues/quotes', () => ({
  QuotesScreen: ({ seasonEnded }: { seasonEnded?: boolean }) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Text } = require('react-native');

    return <Text testID="quotes.route.seasonEnded">{String(seasonEnded)}</Text>;
  },
}));

jest.mock('@/shared/ui/states', () => ({
  AppEmptyState: () => null,
}));

const baseContext = {
  leagueId: '384',
  leagueData: {
    endingAt: '2999-05-30',
    progress: { playedMatches: 10, totalMatches: 100 },
    season: 2025,
  },
  seasonOptions: [{ current: true, id: 2025, name: '2025/26' }],
};

describe('league quotes route season status', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('marks a historical selected season as ended', () => {
    mockUseLeagueContext.mockReturnValue({
      ...baseContext,
      seasonOptions: [{ current: false, id: 2025, name: '2025/26' }],
    });

    const { getByTestId } = render(<Route />);

    expect(getByTestId('quotes.route.seasonEnded').props.children).toBe('true');
  });

  it('marks a season with all matches played as ended', () => {
    mockUseLeagueContext.mockReturnValue({
      ...baseContext,
      leagueData: {
        ...baseContext.leagueData,
        progress: { playedMatches: 100, totalMatches: 100 },
      },
    });

    const { getByTestId } = render(<Route />);

    expect(getByTestId('quotes.route.seasonEnded').props.children).toBe('true');
  });

  it('marks a season with a past ending date as ended', () => {
    mockUseLeagueContext.mockReturnValue({
      ...baseContext,
      leagueData: {
        ...baseContext.leagueData,
        endingAt: '2000-05-30',
      },
    });

    const { getByTestId } = render(<Route />);

    expect(getByTestId('quotes.route.seasonEnded').props.children).toBe('true');
  });

  it('keeps an active season open', () => {
    mockUseLeagueContext.mockReturnValue(baseContext);

    const { getByTestId } = render(<Route />);

    expect(getByTestId('quotes.route.seasonEnded').props.children).toBe('false');
  });

  it('keeps a date-only season active until its local calendar day has ended', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 4, 30, 23, 59));
    mockUseLeagueContext.mockReturnValue({
      ...baseContext,
      leagueData: {
        ...baseContext.leagueData,
        endingAt: '2026-05-30',
      },
    });

    const { getByTestId } = render(<Route />);

    expect(getByTestId('quotes.route.seasonEnded').props.children).toBe('false');
  });

  it('marks a date-only season as ended on the next local calendar day', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 4, 31, 0, 1));
    mockUseLeagueContext.mockReturnValue({
      ...baseContext,
      leagueData: {
        ...baseContext.leagueData,
        endingAt: '2026-05-30',
      },
    });

    const { getByTestId } = render(<Route />);

    expect(getByTestId('quotes.route.seasonEnded').props.children).toBe('true');
  });
});
