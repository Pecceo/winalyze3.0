import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { compareV2PayloadFixture } from '../services/compareV2.fixture';
import { CompareV2View } from '../views/CompareV2View';

const mockUseCompareV2Query = jest.fn();

jest.mock('../services/queries', () => ({
  useCompareV2Query: (...args: unknown[]) => mockUseCompareV2Query(...args),
}));

jest.mock('../components/ExpectedRing', () => ({
  ExpectedRing: ({ label, value }: { label: string; value: number }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text testID={`expected-ring.${label}`}>{`${label}:${value}`}</Text>;
  },
}));

jest.mock('../i18n/register', () => ({
  mc: (_key: string, fallback?: string) => fallback ?? _key,
}));

const renderView = (marketFamily: 'statistics' | 'classic' = 'statistics') =>
  render(
    <ThemeProvider theme={baseTheme}>
      <CompareV2View
        fixtureId={123}
        homeTeam={{ name: 'Home', logo: '' }}
        awayTeam={{ name: 'Away', logo: '' }}
        marketFamily={marketFamily}
      />
    </ThemeProvider>,
  );

const readyQuery = {
  data: compareV2PayloadFixture,
  isLoading: false,
  error: null,
  refetch: jest.fn(),
};

describe('CompareV2View', () => {
  beforeEach(() => mockUseCompareV2Query.mockReset());

  it('renders a distinct loading state', () => {
    mockUseCompareV2Query.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
      refetch: jest.fn(),
    });
    expect(renderView().getByText('Caricamento Compare V2...')).toBeTruthy();
  });

  it('renders an explicit unavailable state and no legacy fallback', () => {
    mockUseCompareV2Query.mockReturnValue({
      data: null,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getByText, queryAllByTestId, queryByTestId, queryByText } = renderView();
    expect(getByText('Compare V2 non ancora disponibile')).toBeTruthy();
    expect(queryByText('Possesso Palla')).toBeNull();
    expect(queryByTestId('compare.v2.statistics.markets')).toBeNull();
    expect(queryAllByTestId(/^expected-ring\./)).toHaveLength(0);
  });

  it('renders certified statistics values without recalculation', () => {
    mockUseCompareV2Query.mockReturnValue(readyQuery);
    const { getByTestId, getByText, queryByTestId } = renderView();

    expect(getByText('Home:55')).toBeTruthy();
    expect(getByText('Away:45')).toBeTruthy();
    expect(getByText('Compare V2 1.0.0 · 123e4567')).toBeTruthy();
    expect(getByTestId('compare.v2.market.possession')).toBeTruthy();
    expect(getByTestId('compare.v2.market.tackles')).toBeTruthy();
    expect(queryByTestId('compare.v2.market.shotsTotal')).toBeNull();

    fireEvent.press(getByTestId('compare.v2.market.tackles'));
    expect(getByText('Totale atteso:22')).toBeTruthy();
    expect(getByText('Over 21.5:75')).toBeTruthy();
    expect(getByText('Under 21.5:25')).toBeTruthy();
  });

  it('supports selector arrows and returns to the previous approved selector', () => {
    mockUseCompareV2Query.mockReturnValue(readyQuery);
    const { getByTestId, getByText } = renderView();

    fireEvent.press(getByTestId('compare.v2.market.next'));
    expect(getByText('Totale atteso:22')).toBeTruthy();
    fireEvent.press(getByTestId('compare.v2.market.previous'));
    expect(getByText('Home:55')).toBeTruthy();
  });

  it('switches full-time lines and team sides without recalculating RPC values', () => {
    const payload = structuredClone(compareV2PayloadFixture);
    payload.markets.uo_match.lines.find((item) => item.line === 4.5)!.over_percent = 73;
    payload.markets.uo_match.lines.find((item) => item.line === 4.5)!.under_percent = 27;
    payload.markets.uo_team.lines.find(
      (item) => item.side === 'away' && item.line === 4.5,
    )!.over_percent = 81;
    payload.markets.uo_team.lines.find(
      (item) => item.side === 'away' && item.line === 4.5,
    )!.under_percent = 19;
    mockUseCompareV2Query.mockReturnValue({ ...readyQuery, data: payload });
    const { getByTestId, getByText } = renderView('classic');

    fireEvent.press(getByTestId('compare.v2.market.uo_match'));
    fireEvent.press(getByText('4.5'));
    expect(getByText('Over 4.5:73')).toBeTruthy();
    expect(getByText('Under 4.5:27')).toBeTruthy();

    fireEvent.press(getByTestId('compare.v2.market.uo_team'));
    fireEvent.press(getByText('Away'));
    expect(getByText('Away Over 4.5:81')).toBeTruthy();
    expect(getByText('Away Under 4.5:19')).toBeTruthy();
  });

  it('keeps the C22 line independent from the full-time line selector', () => {
    mockUseCompareV2Query.mockReturnValue(readyQuery);
    const { getByTestId, getByText } = renderView('classic');

    fireEvent.press(getByTestId('compare.v2.market.uo_match'));
    fireEvent.press(getByText('4.5'));
    fireEvent.press(getByTestId('compare.v2.market.c22_2t_1x2_uo'));

    expect(getByText('Home + Over 2.5:65')).toBeTruthy();
    expect(getByText('Home + Under 2.5:35')).toBeTruthy();
  });

  it('does not expose unsupported legacy-only markets', () => {
    mockUseCompareV2Query.mockReturnValue(readyQuery);
    const { getByTestId, queryByTestId, queryByText } = renderView('classic');

    expect(getByTestId('compare.v2.market.btts')).toBeTruthy();
    expect(getByTestId('compare.v2.market.uo_match')).toBeTruthy();
    expect(getByTestId('compare.v2.market.uo_team')).toBeTruthy();
    expect(getByTestId('compare.v2.market.multigol_match')).toBeTruthy();
    expect(getByTestId('compare.v2.market.multigol_team')).toBeTruthy();
    expect(getByTestId('compare.v2.market.c22_2t_1x2_uo')).toBeTruthy();

    expect(queryByText('1X2')).toBeNull();
    expect(queryByText('Doppia Chance')).toBeNull();
    expect(queryByText('Draw No Bet')).toBeNull();
    expect(queryByTestId('compare.v2.market.one_x_two')).toBeNull();
    expect(queryByTestId('compare.v2.market.double_chance')).toBeNull();
    expect(queryByTestId('compare.v2.market.dnb')).toBeNull();
  });

  it('renders RPC errors explicitly', () => {
    mockUseCompareV2Query.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('boom'),
      refetch: jest.fn(),
    });
    expect(renderView().getByText('Compare V2 non disponibile')).toBeTruthy();
  });
});
