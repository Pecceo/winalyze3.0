import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { ClassicCompareView } from '../views/ClassicCompareView';

const mockUseCompareStatsQuery = jest.fn();
const mockUseCompareHalfTimeCalibrationQuery = jest.fn();
const mockUseCompareClassicModelQuery = jest.fn();

jest.mock('../services/queries', () => ({
  useCompareStatsQuery: (...args: unknown[]) => mockUseCompareStatsQuery(...args),
  useCompareHalfTimeCalibrationQuery: (...args: unknown[]) =>
    mockUseCompareHalfTimeCalibrationQuery(...args),
  useCompareClassicModelQuery: (...args: unknown[]) => mockUseCompareClassicModelQuery(...args),
}));

jest.mock('../i18n/register', () => ({
  mc: (_key: string, fallback?: string) => fallback ?? _key,
}));

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

const baseProps = {
  homeTeamId: '10',
  awayTeamId: '20',
  leagueId: '30',
  homeTeam: { name: 'Home', logo: 'http://home' },
  awayTeam: { name: 'Away', logo: 'http://away' },
};

const makeStats = (over: Record<string, number> = {}) => ({
  avg_shots_for: 10,
  avg_shots_against: 8,
  avg_shots_on_target_for: 5,
  avg_shots_on_target_against: 4,
  avg_fouls_for: 12,
  avg_fouls_against: 14,
  avg_goals_for: 1.4,
  avg_goals_against: 1.1,
  avg_tackles_for: 16,
  avg_tackles_against: 10,
  avg_offsides_for: 2,
  avg_offsides_against: 3,
  avg_corners_for: 6,
  avg_corners_against: 5,
  avg_yellow_cards_for: 2,
  avg_yellow_cards_against: 3,
  avg_red_cards_for: 0.2,
  avg_red_cards_against: 0.3,
  avg_saves_for: 3,
  avg_saves_against: 2.5,
  avg_possession: 55,
  matches_played: 30,
  ...over,
});

describe('ClassicCompareView', () => {
  beforeEach(() => {
    mockUseCompareStatsQuery.mockReset();
    mockUseCompareHalfTimeCalibrationQuery.mockReset();
    mockUseCompareClassicModelQuery.mockReset();
    mockUseCompareClassicModelQuery.mockReturnValue({
      data: { homeVenue: null, awayVenue: null, serverLambdas: null },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
    mockUseCompareStatsQuery.mockReturnValue({
      data: {
        homeStats: makeStats(),
        awayStats: makeStats({ avg_goals_for: 1.2, avg_goals_against: 1.3 }),
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
    mockUseCompareHalfTimeCalibrationQuery.mockReturnValue({
      data: {
        homeShare: 0.45,
        awayShare: 0.45,
        leagueShare: 0.45,
        homeTeamShare: 0.45,
        awayTeamShare: 0.45,
        homeValidMatches: 0,
        awayValidMatches: 0,
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
  });

  it('renders base market with rings', () => {
    const { getAllByText } = renderWithTheme(<ClassicCompareView {...baseProps} />);

    expect(getAllByText('1X2').length).toBeGreaterThan(0);
    expect(getAllByText('1').length).toBeGreaterThan(0);
    expect(getAllByText('X').length).toBeGreaterThan(0);
    expect(getAllByText('2').length).toBeGreaterThan(0);
  });

  it('changes market by pressing stories', () => {
    const { getByLabelText, getByText } = renderWithTheme(<ClassicCompareView {...baseProps} />);

    fireEvent.press(getByLabelText('BTTS'));
    expect(getByText('SI')).toBeTruthy();
    expect(getByText('NO')).toBeTruthy();
  });

  it('opens and closes combo dropdown', () => {
    const { getByLabelText, getByText, queryByText } = renderWithTheme(
      <ClassicCompareView {...baseProps} />,
    );

    fireEvent.press(getByLabelText('Combo'));

    const trigger = getByLabelText('Seleziona combo');
    fireEvent.press(trigger);
    expect(getByText('DC IN Tempo X + U/O Tempo Y')).toBeTruthy();

    fireEvent.press(trigger);
    expect(queryByText('DC IN Tempo X + U/O Tempo Y')).toBeNull();
  });

  it('does not build a client fallback model when both team stat rows are absent', () => {
    mockUseCompareStatsQuery.mockReturnValue({
      data: { homeStats: null, awayStats: null },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getByText, queryByText } = renderWithTheme(<ClassicCompareView {...baseProps} />);

    expect(getByText('Mercati classici non disponibili')).toBeTruthy();
    expect(queryByText('1X2')).toBeNull();
  });

  it('does not build a client fallback model from structural rows with zero samples', () => {
    mockUseCompareStatsQuery.mockReturnValue({
      data: {
        homeStats: makeStats({ matches_played: 0 }),
        awayStats: makeStats({ matches_played: 0 }),
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getByText } = renderWithTheme(<ClassicCompareView {...baseProps} />);

    expect(getByText('Mercati classici non disponibili')).toBeTruthy();
  });

  it('keeps observed zero goal averages distinct from absent client data', () => {
    mockUseCompareStatsQuery.mockReturnValue({
      data: {
        homeStats: makeStats({
          avg_goals_for: 0,
          avg_goals_against: 0,
          matches_played: 1,
        }),
        awayStats: makeStats({
          avg_goals_for: 0,
          avg_goals_against: 0,
          matches_played: 1,
        }),
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getAllByText, queryByText } = renderWithTheme(<ClassicCompareView {...baseProps} />);

    expect(getAllByText('1X2').length).toBeGreaterThan(0);
    expect(queryByText('Mercati classici non disponibili')).toBeNull();
  });

  it('preserves the server-first contract when client stats are absent', () => {
    mockUseCompareStatsQuery.mockReturnValue({
      data: { homeStats: null, awayStats: null },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
    mockUseCompareClassicModelQuery.mockReturnValue({
      data: {
        homeVenue: null,
        awayVenue: null,
        serverLambdas: { lambdaHome: 1.7, lambdaAway: 0.8 },
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getAllByText, queryByText } = renderWithTheme(<ClassicCompareView {...baseProps} />);

    expect(getAllByText('1X2').length).toBeGreaterThan(0);
    expect(queryByText('Mercati classici non disponibili')).toBeNull();
  });
});
