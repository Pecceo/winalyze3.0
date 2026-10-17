import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { PreMatchAnalysisScreen } from '../screen/PreMatchAnalysisScreen';
import type { MatchData, StatType } from '../types';

const mockUsePreMatchAnalysis = jest.fn();

jest.mock('../hooks/usePreMatchAnalysis', () => ({
  usePreMatchAnalysis: (...args: unknown[]) => mockUsePreMatchAnalysis(...args),
}));

jest.mock('../services/queries', () => ({
  useLeagueAveragesQuery: () => ({ data: {} }),
}));

jest.mock('@/modules/match/shared/useFixtureRoundQuery', () => ({
  useFixtureRoundQuery: () => ({ data: null, isLoading: false }),
}));

jest.mock('../i18n/register', () => ({
  registerMatchAnalysisI18n: jest.fn(),
  ta: (_key: string, fallback?: string) => fallback ?? _key,
}));

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

const baseProps = {
  homeTeam: { id: '10', name: 'Home', logo: '' },
  awayTeam: { id: '20', name: 'Away', logo: '' },
  leagueId: '99',
};

const baseMatch: MatchData = {
  id: 1,
  date: '2024-01-01T00:00:00Z',
  home_team_id: 10,
  away_team_id: 20,
  home_team: { name: 'Home', logo: '' },
  away_team: { name: 'Away', logo: '' },
  match_statistics: { shots_home: 8, shots_away: 5 },
};

const buildHookState = (overrides?: Partial<ReturnType<typeof mockUsePreMatchAnalysis>>) => ({
  loading: false,
  errorMessage: null,
  refetch: jest.fn(),
  analysisMode: 'U/O Squadra',
  locationFilter: 'Tutte',
  selectedStat: 'Tiri Totali',
  isAwayStats: false,
  lineaValue: '10.5',
  availableStatButtons: ['Tiri Totali', 'Falli'] as StatType[],
  filteredHomeMatches: [baseMatch],
  filteredAwayMatches: [{ ...baseMatch, id: 2, home_team_id: 30, away_team_id: 20 }],
  homeSummary: { exceeded: 3, total: 5, percentage: 60 },
  awaySummary: { exceeded: 2, total: 5, percentage: 40 },
  getStatForMatch: jest.fn(() => 10),
  getNumericForMatch: jest.fn(() => 10),
  getCardTone: jest.fn(() => 'success'),
  onChangeMode: jest.fn(),
  onChangeLocation: jest.fn(),
  onChangeStat: jest.fn(),
  onToggleAwayStats: jest.fn(),
  onChangeLine: jest.fn(),
  onAdjustLinea: jest.fn(),
  isEmpty: false,
  ...overrides,
});

describe('PreMatchAnalysisScreen', () => {
  beforeEach(() => {
    mockUsePreMatchAnalysis.mockReset();
  });

  it('renders line mode and toggles effettuati/subiti', () => {
    const state = buildHookState();
    mockUsePreMatchAnalysis.mockReturnValue(state);

    const { getByTestId, getByText } = renderWithTheme(<PreMatchAnalysisScreen {...baseProps} />);

    expect(getByTestId('line-input')).toBeTruthy();
    expect(getByText('Seleziona la linea per filtrare le partite')).toBeTruthy();

    fireEvent.press(getByTestId('toggle-effettuati-subiti'));
    expect(state.onToggleAwayStats).toHaveBeenCalled();
  });

  it('hides line input and toggle in 1X2 mode', () => {
    mockUsePreMatchAnalysis.mockReturnValue(
      buildHookState({ analysisMode: '1X2', lineaValue: '' }),
    );

    const { queryByTestId } = renderWithTheme(<PreMatchAnalysisScreen {...baseProps} />);

    expect(queryByTestId('line-input')).toBeNull();
    expect(queryByTestId('toggle-effettuati-subiti')).toBeNull();
  });

  it('renders empty state and resets filters', () => {
    const state = buildHookState({ isEmpty: true });
    mockUsePreMatchAnalysis.mockReturnValue(state);

    const { getByLabelText, getByTestId } = renderWithTheme(
      <PreMatchAnalysisScreen {...baseProps} />,
    );

    expect(getByTestId('empty-state')).toBeTruthy();
    fireEvent.press(getByLabelText('Reset filtri'));

    expect(state.onChangeLocation).toHaveBeenCalledWith('Tutte');
    expect(state.onChangeStat).toHaveBeenCalledWith('Tiri Totali');
    expect(state.onChangeMode).toHaveBeenCalledWith('U/O Squadra');
    expect(state.onChangeLine).toHaveBeenCalledWith('');
  });

  it('renders error state and retries', () => {
    const state = buildHookState({ errorMessage: 'Errore custom' });
    mockUsePreMatchAnalysis.mockReturnValue(state);

    const { getByLabelText, getByText } = renderWithTheme(
      <PreMatchAnalysisScreen {...baseProps} />,
    );

    expect(getByText('Errore custom')).toBeTruthy();
    fireEvent.press(getByLabelText('Riprova'));
    expect(state.refetch).toHaveBeenCalled();
  });

  it('renders loading state', () => {
    mockUsePreMatchAnalysis.mockReturnValue(buildHookState({ loading: true }));

    const { getByText } = renderWithTheme(<PreMatchAnalysisScreen {...baseProps} />);
    expect(getByText('Caricamento analisi...')).toBeTruthy();
  });
});
