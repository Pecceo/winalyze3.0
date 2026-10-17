// File: src/modules/leagues/referee/__tests__/components.test.tsx
// Descrizione: Test dei componenti presentazionali del ranking arbitri.

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));
jest.mock('lucide-react-native', () => new Proxy({}, { get: () => () => null }));

import { LeagueAverageBand } from '../components/LeagueAverageBand';
import { LoadingState } from '../components/LoadingState';
import { MetricChips } from '../components/MetricChips';
import { RefereeRanking } from '../components/RefereeRanking';
import { ViewModeToggle } from '../components/ViewModeToggle';
import type { Referee } from '../types';
import { getRefereeMetric, getRefereeMetrics } from '../utils/refereeMetrics';

const referees: Referee[] = [
  {
    id: 'r1',
    name: 'Alice',
    matchesCount: 4,
    avgFoulsPerMatch: 12,
    avgYellowCardsPerMatch: 2.2,
    avgRedCardsPerMatch: 0.1,
    foulsHome: 5.5,
    foulsAway: 6.5,
    yellowHome: 1,
    yellowAway: 1.2,
    redHome: 0,
    redAway: 0.1,
  },
  {
    id: 'r2',
    name: 'Bob',
    matchesCount: 6,
    avgFoulsPerMatch: 8,
    avgYellowCardsPerMatch: 1.5,
    avgRedCardsPerMatch: 0.3,
    foulsHome: 4,
    foulsAway: 4,
    yellowHome: 0.8,
    yellowAway: 0.7,
    redHome: 0.1,
    redAway: 0.2,
  },
];

const disciplineAvg = { fouls: 10, yellowCards: 2, redCards: 0.2 };
const resultsAvg = { homeWinPct: 45, drawPct: 25, awayWinPct: 30 };

describe('componenti ranking arbitri', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('MetricChips: mostra i chip della vista e inoltra la selezione', () => {
    const onSelect = jest.fn();
    const { getByTestId, getByText } = renderWithTheme(
      <MetricChips
        metrics={getRefereeMetrics('discipline')}
        active="fouls"
        direction="desc"
        onSelect={onSelect}
      />,
    );

    expect(getByText('Falli')).toBeTruthy();
    expect(getByText('Gialli')).toBeTruthy();
    expect(StyleSheet.flatten(getByTestId('league.referee.chip.fouls').props.style)).toMatchObject({
      backgroundColor: baseTheme.colors.transparent,
    });
    expect(StyleSheet.flatten(getByText('Falli').props.style)).toMatchObject({
      fontFamily: baseTheme.fonts.bold,
      fontSize: Math.max(10, baseTheme.fontSizes.xs - 1),
    });
    fireEvent.press(getByTestId('league.referee.chip.yellow'));
    expect(onSelect).toHaveBeenCalledWith('yellow');
  });

  it('ViewModeToggle: usa lo stesso stile trasparente e tipografico di Standings', () => {
    const { getByTestId, getByText } = renderWithTheme(
      <ViewModeToggle mode="discipline" onChange={jest.fn()} />,
    );

    expect(
      StyleSheet.flatten(getByTestId('league.referee.viewMode.discipline').props.style)
        .backgroundColor,
    ).toBe(baseTheme.colors.transparent);
    expect(StyleSheet.flatten(getByText('Disciplina').props.style)).toMatchObject({
      fontFamily: baseTheme.fonts.bold,
      fontSize: Math.max(10, baseTheme.fontSizes.xs - 1),
    });
  });

  it('LeagueAverageBand: mostra prefisso lega e media formattata', () => {
    const { getByTestId, getByText } = renderWithTheme(
      <LeagueAverageBand
        metric={getRefereeMetric('fouls')}
        averages={disciplineAvg}
        resultsAverages={resultsAvg}
        leagueName="Serie A"
      />,
    );
    expect(getByTestId('referee-average-band')).toBeTruthy();
    expect(StyleSheet.flatten(getByTestId('referee-average-band').props.style)).toMatchObject({
      backgroundColor: baseTheme.colors.transparent,
      borderWidth: 0,
    });
    expect(getByText(/Serie A/)).toBeTruthy();
    expect(getByText('10.0')).toBeTruthy();
  });

  it('RefereeRanking: renderizza le righe con valore della metrica', () => {
    const { getByTestId, getAllByTestId, getByText } = renderWithTheme(
      <RefereeRanking
        referees={referees}
        metric={getRefereeMetric('fouls')}
        view="discipline"
        averages={disciplineAvg}
        resultsAverages={resultsAvg}
        resultsByReferee={{}}
      />,
    );
    expect(getByTestId('referee-ranking')).toBeTruthy();
    expect(getAllByTestId(/referee-row-/)).toHaveLength(2);
    expect(StyleSheet.flatten(getByTestId('referee-row-r1').props.style)).toMatchObject({
      backgroundColor: baseTheme.colors.transparent,
      borderWidth: 0,
    });
    expect(getByText('12.0')).toBeTruthy(); // Alice fouls
    expect(getByText('Alice')).toBeTruthy();
  });

  it('LoadingState: renderizza con accessibility label', () => {
    const { getByTestId, getByLabelText } = renderWithTheme(<LoadingState />);
    expect(getByTestId('referee-loading')).toBeTruthy();
    expect(getByLabelText('Caricamento arbitri...')).toBeTruthy();
  });
});
