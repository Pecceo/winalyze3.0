// File: src/modules/match/upcoming/compare/__tests__/PreMatchCompareScreen.test.tsx
// Descrizione: Test UI per PreMatchCompareScreen.
// Responsabilità: Verificare rendering base in modalità attiva/disattiva.

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { PreMatchCompareScreen } from '../screens/PreMatchCompareScreen';

const mockUseCompareStatsQuery = jest.fn();
const mockUseCompareV2FoulsQuery = jest.fn();
const mockUsePreMatchCompare = jest.fn();
const mockIsEnabled = jest.fn();

jest.mock('@/core/flags', () => ({
  isMatchPreMatchCompareEnabled: () => mockIsEnabled(),
  isMatchPreMatchClassicMarketsEnabled: () => true,
}));

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

jest.mock('../i18n/register', () => ({
  mc: (_key: string, fallback?: string, values?: Record<string, string | number>) =>
    (fallback ?? _key).replace(/\{\{(\w+)\}\}/g, (_match, token) =>
      values?.[token] !== undefined ? String(values[token]) : `{{${token}}}`,
    ),
  registerMatchCompareI18n: jest.fn(),
}));

jest.mock('../services/queries', () => ({
  useCompareStatsQuery: (...args: unknown[]) => mockUseCompareStatsQuery(...args),
  useCompareV2FoulsQuery: (...args: unknown[]) => mockUseCompareV2FoulsQuery(...args),
}));

jest.mock('../hooks/usePreMatchCompare', () => ({
  usePreMatchCompare: (...args: unknown[]) => mockUsePreMatchCompare(...args),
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

describe('PreMatchCompareScreen', () => {
  beforeEach(() => {
    mockUseCompareStatsQuery.mockReset();
    mockUseCompareV2FoulsQuery.mockReset();
    mockUseCompareV2FoulsQuery.mockReturnValue({
      data: null,
      isLoading: false,
      isFetching: false,
      error: null,
    });
    mockUsePreMatchCompare.mockReset();
    mockIsEnabled.mockReset();
  });

  it('renders disabled state when feature flag is off', () => {
    mockIsEnabled.mockReturnValue(false);
    mockUseCompareStatsQuery.mockReturnValue({
      data: null,
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
    mockUsePreMatchCompare.mockReturnValue({
      loading: false,
      errorMessage: null,
      statCards: [],
      possessionCard: null,
      onChangeFilter: jest.fn(),
      isEmpty: true,
    });

    const { getByText } = renderWithTheme(<PreMatchCompareScreen {...baseProps} />);
    expect(getByText('Confronto temporaneamente disabilitato')).toBeTruthy();
  });

  it('renders categories when feature flag is on', () => {
    mockIsEnabled.mockReturnValue(true);
    mockUseCompareStatsQuery.mockReturnValue({
      data: null,
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
    mockUsePreMatchCompare.mockReturnValue({
      loading: false,
      errorMessage: null,
      statCards: [
        {
          id: 'shotsTotal',
          title: 'Tiri Totali',
          homeFor: 10,
          awayFor: 8,
          homeAgainst: 9,
          awayAgainst: 7,
          forColorLogic: 'higher',
          againstColorLogic: 'lower',
          hasExpectedValues: true,
          forLabel: 'Effettuati',
          againstLabel: 'Subiti',
        },
      ],
      possessionCard: { title: 'Possesso Palla', homeValue: 55, awayValue: 45 },
      onChangeFilter: jest.fn(),
      isEmpty: false,
    });

    const { getByLabelText, getByText } = renderWithTheme(<PreMatchCompareScreen {...baseProps} />);
    expect(getByText('Possesso Palla')).toBeTruthy();
    expect(getByText('Partita')).toBeTruthy();
    expect(getByLabelText("Possesso Palla attesi nell'incontro: 100.0%")).toBeTruthy();
  });

  it('renders loading state', () => {
    mockIsEnabled.mockReturnValue(true);
    mockUseCompareStatsQuery.mockReturnValue({
      data: null,
      isLoading: true,
      isFetching: true,
      error: null,
      refetch: jest.fn(),
    });
    mockUsePreMatchCompare.mockReturnValue({
      loading: true,
      errorMessage: null,
      statCards: [],
      possessionCard: null,
      onChangeFilter: jest.fn(),
      isEmpty: false,
    });

    const { getByText } = renderWithTheme(<PreMatchCompareScreen {...baseProps} />);
    expect(getByText('Caricamento confronto...')).toBeTruthy();
  });

  it('renders error state with custom message', () => {
    mockIsEnabled.mockReturnValue(true);
    mockUseCompareStatsQuery.mockReturnValue({
      data: null,
      isLoading: false,
      isFetching: false,
      error: new Error('boom'),
      refetch: jest.fn(),
    });
    mockUsePreMatchCompare.mockReturnValue({
      loading: false,
      errorMessage: 'Errore personalizzato',
      statCards: [],
      possessionCard: null,
      onChangeFilter: jest.fn(),
      isEmpty: false,
    });

    const { getByText } = renderWithTheme(<PreMatchCompareScreen {...baseProps} />);
    expect(getByText('Errore personalizzato')).toBeTruthy();
  });

  it('renders empty state', () => {
    mockIsEnabled.mockReturnValue(true);
    mockUseCompareStatsQuery.mockReturnValue({
      data: null,
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
    mockUsePreMatchCompare.mockReturnValue({
      loading: false,
      errorMessage: null,
      statCards: [],
      possessionCard: null,
      onChangeFilter: jest.fn(),
      isEmpty: true,
    });

    const { getByText } = renderWithTheme(<PreMatchCompareScreen {...baseProps} />);
    expect(getByText('Statistiche non disponibili')).toBeTruthy();
    expect(getByText('Riprova')).toBeTruthy();
  });

  it('navigates categories via chevrons and stories', () => {
    mockIsEnabled.mockReturnValue(true);
    mockUseCompareStatsQuery.mockReturnValue({
      data: null,
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
    mockUsePreMatchCompare.mockReturnValue({
      loading: false,
      errorMessage: null,
      statCards: [
        {
          id: 'shotsTotal',
          title: 'Tiri Totali',
          homeFor: 10,
          awayFor: 8,
          homeAgainst: 9,
          awayAgainst: 7,
          forColorLogic: 'higher',
          againstColorLogic: 'lower',
          hasExpectedValues: true,
          forLabel: 'Effettuati',
          againstLabel: 'Subiti',
        },
        {
          id: 'fouls',
          title: 'Falli',
          homeFor: 12,
          awayFor: 11,
          homeAgainst: 9,
          awayAgainst: 8,
          forColorLogic: 'higher',
          againstColorLogic: 'lower',
          hasExpectedValues: true,
          forLabel: 'Commessi',
          againstLabel: 'Subiti',
        },
      ],
      possessionCard: { title: 'Possesso Palla', homeValue: 55, awayValue: 45 },
      onChangeFilter: jest.fn(),
      isEmpty: false,
    });

    const { getByText, getByLabelText } = renderWithTheme(<PreMatchCompareScreen {...baseProps} />);

    expect(getByText('Possesso Palla')).toBeTruthy();

    fireEvent.press(getByLabelText('Categoria successiva'));
    expect(getByText('Tiri Totali')).toBeTruthy();

    fireEvent.press(getByLabelText('Categoria precedente'));
    expect(getByText('Possesso Palla')).toBeTruthy();

    fireEvent.press(getByLabelText('Falli'));
    expect(getByText('Falli')).toBeTruthy();
  });

  it('uses only the certified fouls payload in the statistics selector', () => {
    mockIsEnabled.mockReturnValue(true);
    mockUseCompareStatsQuery.mockReturnValue({
      data: null,
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
    mockUseCompareV2FoulsQuery.mockReturnValue({
      data: {
        selector_id: 'fouls',
        family: 'FOULS_FT',
        period: 'FT',
        scope: 'match',
        status: 'READY',
        provenance_hash: 'a'.repeat(64),
        package_hash: '009a6fd9d3cc7f06777e18194a637f4554ccb09b4a16c9bdfaeb5d6f7faa1845',
        expected_home: 12.1,
        expected_away: 13.1,
        expected_total: 25.2,
        line: 25.5,
        over_percent: 44.4,
        under_percent: 55.6,
      },
      isLoading: false,
      isFetching: false,
      error: null,
    });
    mockUsePreMatchCompare.mockReturnValue({
      loading: false,
      errorMessage: null,
      statCards: [
        {
          id: 'shotsTotal',
          title: 'Tiri Totali',
          homeFor: 10,
          awayFor: 8,
          homeAgainst: 9,
          awayAgainst: 7,
          forColorLogic: 'higher',
          againstColorLogic: 'lower',
          hasExpectedValues: true,
          forLabel: 'Effettuati',
          againstLabel: 'Subiti',
        },
        {
          id: 'fouls',
          title: 'Falli',
          homeFor: 1,
          awayFor: 1,
          homeAgainst: 1,
          awayAgainst: 1,
          forColorLogic: 'lower',
          againstColorLogic: 'higher',
          hasExpectedValues: true,
          forLabel: 'Commessi',
          againstLabel: 'Subiti',
        },
      ],
      possessionCard: null,
      onChangeFilter: jest.fn(),
      isEmpty: false,
    });

    const { getByLabelText, getByTestId, getByText, queryByTestId } = renderWithTheme(
      <PreMatchCompareScreen {...baseProps} fixtureId="99" />,
    );
    expect(getByText('Tiri Totali')).toBeTruthy();
    expect(queryByTestId('compare.v2a.fouls.market')).toBeNull();
    fireEvent.press(getByLabelText('Falli'));
    expect(getByTestId('compare.v2a.fouls.market')).toBeTruthy();
    expect(getByText('U/O 25.5')).toBeTruthy();
    expect(getByText('Over 44.4% · Under 55.6%')).toBeTruthy();
  });
});
