import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { PreMatchCompareScreen } from '../screens/PreMatchCompareScreen';

const mockIsEnabled = jest.fn();
const mockIsClassicEnabled = jest.fn();
const mockCompareV2View = jest.fn(
  ({ marketFamily }: { marketFamily: 'statistics' | 'classic' }) => (
    <Text>{`Compare V2:${marketFamily}`}</Text>
  ),
);

jest.mock('@/core/flags', () => ({
  isMatchPreMatchCompareEnabled: () => mockIsEnabled(),
  isMatchPreMatchClassicMarketsEnabled: () => mockIsClassicEnabled(),
}));
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/modules/match/shared/useFixtureRoundQuery', () => ({
  useFixtureRoundQuery: () => ({ data: null, isLoading: false }),
}));
jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));
jest.mock('../i18n/register', () => ({
  mc: (_key: string, fallback?: string) => fallback ?? _key,
  registerMatchCompareI18n: jest.fn(),
}));
jest.mock('../views/CompareV2View', () => ({
  CompareV2View: (props: { marketFamily: 'statistics' | 'classic' }) => mockCompareV2View(props),
}));

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

const baseProps = {
  fixtureId: '123',
  homeTeamId: '10',
  awayTeamId: '20',
  leagueId: '30',
  homeTeam: { name: 'Home', logo: 'http://home' },
  awayTeam: { name: 'Away', logo: 'http://away' },
};

describe('PreMatchCompareScreen', () => {
  beforeEach(() => {
    mockIsEnabled.mockReset();
    mockIsClassicEnabled.mockReset();
    mockCompareV2View.mockClear();
    mockIsClassicEnabled.mockReturnValue(true);
  });

  it('preserves the existing feature-flag disabled state', () => {
    mockIsEnabled.mockReturnValue(false);
    expect(
      renderWithTheme(<PreMatchCompareScreen {...baseProps} />).getByText(
        'Confronto temporaneamente disabilitato',
      ),
    ).toBeTruthy();
    expect(mockCompareV2View).not.toHaveBeenCalled();
  });

  it('routes the statistics family only to the Compare V2 adapter', () => {
    mockIsEnabled.mockReturnValue(true);
    expect(
      renderWithTheme(<PreMatchCompareScreen {...baseProps} marketFamily="statistics" />).getByText(
        'Compare V2:statistics',
      ),
    ).toBeTruthy();
    expect(mockCompareV2View).toHaveBeenCalledWith(
      expect.objectContaining({ fixtureId: '123', marketFamily: 'statistics' }),
    );
  });

  it('routes classic to Compare V2 when the existing classic flag is enabled', () => {
    mockIsEnabled.mockReturnValue(true);
    expect(
      renderWithTheme(<PreMatchCompareScreen {...baseProps} marketFamily="classic" />).getByText(
        'Compare V2:classic',
      ),
    ).toBeTruthy();
  });

  it('does not expose classic selectors when the existing classic flag is disabled', () => {
    mockIsEnabled.mockReturnValue(true);
    mockIsClassicEnabled.mockReturnValue(false);
    expect(
      renderWithTheme(<PreMatchCompareScreen {...baseProps} marketFamily="classic" />).getByText(
        'Compare V2:statistics',
      ),
    ).toBeTruthy();
  });
});
