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
    return <Text>{`${label}:${value}`}</Text>;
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

    const { getByText, queryByText } = renderView();
    expect(getByText('Compare V2 non ancora disponibile')).toBeTruthy();
    expect(queryByText('Possesso Palla')).toBeNull();
  });

  it('renders certified statistics values without recalculation', () => {
    mockUseCompareV2Query.mockReturnValue(readyQuery);
    const { getByText } = renderView();

    expect(getByText('Home:55')).toBeTruthy();
    expect(getByText('Away:45')).toBeTruthy();
    expect(getByText('Compare V2 1.0.0 · 123e4567')).toBeTruthy();

    fireEvent.press(getByText('Contrasti'));
    expect(getByText('Totale atteso:22')).toBeTruthy();
    expect(getByText('Over 21.5:75')).toBeTruthy();
    expect(getByText('Under 21.5:25')).toBeTruthy();
  });

  it('keeps the C22 line independent from the full-time line selector', () => {
    mockUseCompareV2Query.mockReturnValue(readyQuery);
    const { getByText } = renderView('classic');

    fireEvent.press(getByText('Over / Under'));
    fireEvent.press(getByText('4.5'));
    fireEvent.press(getByText('2T 1X2 + O/U'));

    expect(getByText('H + Over 2.5:65')).toBeTruthy();
    expect(getByText('H + Under 2.5:35')).toBeTruthy();
  });

  it('does not expose unsupported legacy-only markets', () => {
    mockUseCompareV2Query.mockReturnValue(readyQuery);
    const { queryByText } = renderView('classic');

    expect(queryByText('1X2')).toBeNull();
    expect(queryByText('Doppia Chance')).toBeNull();
    expect(queryByText('Draw No Bet')).toBeNull();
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
