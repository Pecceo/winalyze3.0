// File: src/modules/match/upcoming/compare/__tests__/PreMatchCompareScreen.test.tsx
// Descrizione: Test UI per PreMatchCompareScreen.
// Responsabilità: Verificare rendering base in modalità attiva/disattiva.

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { PreMatchCompareScreen } from '../screens/PreMatchCompareScreen';

const mockUseCompareStatsQuery = jest.fn();
const mockUseCompareStatMarketsQuery = jest.fn();
const mockUsePreMatchCompare = jest.fn();
const mockIsEnabled = jest.fn();

jest.mock('@/core/flags', () => ({
  isMatchPreMatchCompareEnabled: () => mockIsEnabled(),
  isMatchPreMatchClassicMarketsEnabled: () => true,
}));

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

jest.mock('@/modules/match/shared/useFixtureRoundQuery', () => ({
  useFixtureRoundQuery: () => ({ data: null, isLoading: false }),
}));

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
  useCompareStatMarketsQuery: (...args: unknown[]) => mockUseCompareStatMarketsQuery(...args),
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
    mockUseCompareStatMarketsQuery.mockReset();
    mockUsePreMatchCompare.mockReset();
    mockIsEnabled.mockReset();
    mockUseCompareStatMarketsQuery.mockReturnValue({
      data: null,
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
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

  it('keeps team labels centered with their expected rings', () => {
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
      possessionCard: { title: 'Possesso Palla', homeValue: 83.8, awayValue: 16.2 },
      onChangeFilter: jest.fn(),
      isEmpty: false,
    });

    const { getByTestId, getByText } = renderWithTheme(
      <PreMatchCompareScreen
        {...baseProps}
        homeTeam={{ name: 'FC Barcelona', logo: 'http://home' }}
        awayTeam={{ name: 'Paris Saint Germain', logo: 'http://away' }}
      />,
    );

    const homeSlotStyle = StyleSheet.flatten(
      getByTestId('match.compare.expected.homeSlot').props.style,
    );
    const awaySlotStyle = StyleSheet.flatten(
      getByTestId('match.compare.expected.awaySlot').props.style,
    );

    expect(getByText('Paris Saint Germain')).toBeTruthy();
    expect(homeSlotStyle.alignItems).toBe('center');
    expect(awaySlotStyle.alignItems).toBe('center');
    expect(homeSlotStyle.flex).toBe(1);
    expect(awaySlotStyle.flex).toBe(1);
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
});
