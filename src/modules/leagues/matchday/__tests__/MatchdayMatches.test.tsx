// File: src/modules/leagues/matchday/__tests__/MatchdayMatches.test.tsx
// Smoke UI test for MatchdayMatches component (lista sempre espansa + quote 1X2).

import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { MatchdayMatches } from '../index';
import { formatMatchdayHeader } from '../utils/format';

const baseMatch = {
  id: '1',
  date: new Date().toISOString(),
  status: 'NS',
  home_team: { id: 'h1', name: 'Home', logo: null },
  away_team: { id: 'a1', name: 'Away', logo: null },
} as const;

describe('MatchdayMatches', () => {
  it('renders empty without crashing', () => {
    const { toJSON } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches matches={[]} />
      </ThemeProvider>,
    );
    expect(toJSON()).toBeTruthy();
  });

  it('renders match items immediately with the day header (no accordion)', () => {
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches matches={[{ ...baseMatch }]} />
      </ThemeProvider>,
    );
    const dayLabel = formatMatchdayHeader(baseMatch.date);
    expect(getByText(dayLabel)).toBeTruthy();
    expect(getByText('Home')).toBeTruthy();
    expect(getByText('Away')).toBeTruthy();
  });

  it('renders all matches without day grouping when groupByDay is false', () => {
    const { getByText, queryByText } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches matches={[{ ...baseMatch }]} groupByDay={false} />
      </ThemeProvider>,
    );

    const dayLabel = formatMatchdayHeader(baseMatch.date);
    expect(queryByText(dayLabel)).toBeNull();
    expect(getByText('Home')).toBeTruthy();
    expect(getByText('Away')).toBeTruthy();
  });

  it('shows 1X2 median odds pills for upcoming matches only', () => {
    const oddsMap = { '1': { home: 2.76, draw: 3.34, away: 2.4 } };
    const { getByTestId, getByText, queryByText, rerender } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches matches={[{ ...baseMatch }]} groupByDay={false} oddsMap={oddsMap} />
      </ThemeProvider>,
    );
    expect(getByText('2.76')).toBeTruthy();
    expect(getByText('3.34')).toBeTruthy();
    expect(getByText('2.40')).toBeTruthy();

    rerender(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[{ ...baseMatch, status: 'FT', score_home: 1, score_away: 0 }]}
          groupByDay={false}
          oddsMap={oddsMap}
        />
      </ThemeProvider>,
    );
    expect(queryByText('2.76')).toBeNull();
    expect(queryByText('FT')).toBeNull();

    const cardStyle = StyleSheet.flatten(getByTestId('matchday.cardSurface.1').props.style);
    expect(cardStyle.backgroundColor).toBe(baseTheme.colors.transparent);
    expect(cardStyle.borderWidth).toBe(0);
  });

  it('shows compact date-time for domestic cup mode', () => {
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[
            {
              ...baseMatch,
              date: '2026-03-10T19:45:00+00:00',
            },
          ]}
          groupByDay={false}
          showDateBeforeTime
        />
      </ThemeProvider>,
    );

    expect(getByText(/^\d{2}-\d{2} - \d{2}:\d{2}$/)).toBeTruthy();
  });

  it('shows scores for final statuses including extra time and penalties', () => {
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[
            {
              ...baseMatch,
              status: 'FTP',
              score_home: 3,
              score_away: 4,
              date: '2026-04-18T19:00:00+00:00',
            },
          ]}
          groupByDay={false}
        />
      </ThemeProvider>,
    );

    expect(getByText('3')).toBeTruthy();
    expect(getByText('4')).toBeTruthy();
  });

  it('shows shootout score and highlights the final winner for completed domestic cup finals', () => {
    const { getAllByText, getByText, getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[
            {
              ...baseMatch,
              status: 'FTP',
              round: 'Final',
              score_home: 2,
              score_away: 2,
              penaltyShootout: { homeScore: 3, awayScore: 4 },
              home_team: { id: 'h1', name: 'Atletico Madrid', logo: null },
              away_team: { id: 'a1', name: 'Real Sociedad', logo: null },
            },
          ]}
          groupByDay={false}
          highlightCompletedFinalWinner
        />
      </ThemeProvider>,
    );

    expect(getByText('3 - 4 DCR')).toBeTruthy();
    expect(getByText('Vincitrice')).toBeTruthy();
    expect(getAllByText('Real Sociedad').length).toBeGreaterThanOrEqual(2);
    expect(getByTestId('matchday.finalWinner.1')).toBeTruthy();
  });
});
