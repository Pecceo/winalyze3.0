// File: src/modules/leagues/matchday/__tests__/MatchdayMatches.test.tsx
// Smoke UI test for MatchdayMatches component (lista sempre espansa, senza quote).

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { MatchdayMatches } from '../index';
import { formatKickoffTime, formatMatchdayHeader, getLocalCalendarDateKey } from '../utils/format';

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

  it.each(['POST', 'POSTPONED'])(
    'shows %s as postponed without presenting the stored date as confirmed',
    (status) => {
      const postponedDate = '2026-10-19T19:00:00+00:00';
      const { getByTestId, getByText, queryByText } = render(
        <ThemeProvider theme={baseTheme}>
          <MatchdayMatches
            matches={[{ ...baseMatch, status, date: postponedDate }]}
          />
        </ThemeProvider>,
      );

      expect(getByTestId('matchday.postponed.1')).toBeTruthy();
      expect(queryByText('Recuperi')).toBeNull();
      expect(queryByText('Home')).toBeTruthy();
      expect(getByText('Rinviata')).toBeTruthy();
      expect(getByText('Data da confermare')).toBeTruthy();
      expect(queryByText(formatMatchdayHeader(postponedDate))).toBeNull();
      expect(queryByText(formatKickoffTime(postponedDate))).toBeNull();
      const card = getByTestId('matchday.card.1');
      expect(card.props.accessibilityLabel).toContain('Home vs Away - Data da confermare - Rinviata');
      expect(card.props.accessibilityLabel).not.toContain(formatKickoffTime(postponedDate));
    },
  );

  it('shows a recovered fixture in its own section under its played date', () => {
    const scheduledDate = '2026-10-19T19:00:00+00:00';
    const { getByTestId, getByText, getAllByTestId, getAllByText, queryByText, queryByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[{ ...baseMatch, status: 'FT', score_home: 2, score_away: 0, date: scheduledDate }]}
          recoveryModel={{
            completeness: 'partial',
            provenance: 'temporal-candidate-partial',
            events: [
              {
                eventId: 'temporal-1',
                kind: 'TEMPORAL_OUTLIER',
                fixtureIds: ['1'],
                fixtures: [{ ...baseMatch, status: 'NS', score_home: null, score_away: null, date: scheduledDate }],
                originRound: 'Giornata 2',
                originRoundVerified: true,
              },
            ],
          }}
        />
      </ThemeProvider>,
    );

    expect(getByTestId(`matchday.recoveries.header.${getLocalCalendarDateKey(scheduledDate)}`)).toBeTruthy();
    expect(getByTestId('matchday.card.1')).toBeTruthy();
    expect(getAllByTestId('matchday.card.1')).toHaveLength(1);
    expect(queryByTestId('matchday.finalStatus.1')).toBeNull();
    expect(queryByText('FT')).toBeNull();
    expect(getByTestId('matchday.card.1').props.accessibilityLabel).toContain('Home vs Away');
    expect(getAllByText('2')).toHaveLength(1);
    expect(getByText('Home')).toBeTruthy();
    expect(getByTestId('matchday.recoveries.title').props.children).toBe('Recuperi');
    expect(getByTestId('matchday.recoveries.count').props.children).toBe('1 partita');
    const recoveryContentStyle = StyleSheet.flatten(getByTestId('matchday.recoveries.content').props.style);
    expect(recoveryContentStyle.paddingTop).toBe(baseTheme.spacing.sm);
    expect(queryByText('Recupero di giornata')).toBeNull();
    expect(queryByText('Copertura parziale')).toBeNull();
  });

  it('omits the recovery section for a complete read model with no events', () => {
    const { queryByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[{ ...baseMatch }]}
          recoveryModel={{ completeness: 'complete', events: [] }}
        />
      </ThemeProvider>,
    );

    expect(queryByTestId('matchday.recoveries')).toBeNull();
  });

  it('hides recovery copy when coverage is partial but no recovery is identified', () => {
    const { getByTestId, queryByText, queryByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[{ ...baseMatch }]}
          recoveryModel={{ completeness: 'partial', events: [] }}
        />
      </ThemeProvider>,
    );

    expect(getByTestId('matchday.card.1')).toBeTruthy();
    expect(queryByTestId('matchday.recoveries')).toBeNull();
    expect(queryByText('Dati parziali')).toBeNull();
    expect(queryByText('Copertura parziale')).toBeNull();
  });

  it('does not display incomplete-verification text when no recovery is identified', () => {
    const { getByTestId, queryByText, queryByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[{ ...baseMatch }]}
          recoveryModel={{
            completeness: 'partial',
            provenance: 'identity-mismatch-excluded=1',
            events: [],
          }}
        />
      </ThemeProvider>,
    );

    expect(getByTestId('matchday.card.1')).toBeTruthy();
    expect(queryByTestId('matchday.recoveries')).toBeNull();
    expect(queryByText('Verifica incompleta')).toBeNull();
  });

  it('supports multiple event signals without duplicating fixture cards', () => {
    const recovered = { ...baseMatch, status: 'FT' };
    const { getAllByText, getByTestId, queryByText } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[recovered]}
          recoveryModel={{
            completeness: 'complete',
            events: [
              { eventId: 'signal-a', kind: 'TEMPORAL_OUTLIER', fixtureIds: ['1'], fixtures: [recovered] },
              { eventId: 'signal-b', kind: 'ROUND_OUT_OF_SEQUENCE', fixtureIds: ['1'], fixtures: [recovered] },
            ],
          }}
        />
      </ThemeProvider>,
    );

    expect(getByTestId('matchday.card.1')).toBeTruthy();
    expect(getAllByText('Home')).toHaveLength(1);
    expect(getByTestId('matchday.recoveries.count').props.children).toBe('1 partita');
    expect(queryByText('Recupero di giornata')).toBeNull();
    expect(queryByText('Giornata fuori sequenza')).toBeNull();
  });

  it('counts distinct recovered fixtures and groups them by their actual played date', () => {
    const firstDate = '2026-10-19T19:00:00+00:00';
    const secondDate = '2026-10-21T19:00:00+00:00';
    const secondMatch = { ...baseMatch, id: '2', date: secondDate, home_team: { id: 'h2', name: 'Second Home', logo: null } };
    const { getByTestId, getAllByText } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[]}
          recoveryModel={{
            completeness: 'complete',
            events: [{
              eventId: 'two-recoveries',
              kind: 'TEMPORAL_OUTLIER',
              fixtureIds: ['1', '2'],
              fixtures: [
                { ...baseMatch, status: 'FT', date: firstDate },
                { ...secondMatch, status: 'FT' },
              ],
            }],
          }}
        />
      </ThemeProvider>,
    );

    expect(getByTestId('matchday.recoveries.count').props.children).toBe('2 partite');
    expect(getByTestId(`matchday.recoveries.header.${getLocalCalendarDateKey(firstDate)}`)).toBeTruthy();
    expect(getByTestId(`matchday.recoveries.header.${getLocalCalendarDateKey(secondDate)}`)).toBeTruthy();
    expect(getAllByText('Home')).toHaveLength(1);
  });

  it('allows the recovery section to collapse without losing its title or count', () => {
    const { getByTestId, queryByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[]}
          recoveryModel={{
            completeness: 'complete',
            events: [{ eventId: 'recovery', kind: 'TEMPORAL_OUTLIER', fixtureIds: ['1'], fixtures: [baseMatch] }],
          }}
        />
      </ThemeProvider>,
    );

    fireEvent.press(getByTestId('matchday.recoveries.toggle'));
    expect(getByTestId('matchday.recoveries.title')).toBeTruthy();
    expect(getByTestId('matchday.recoveries.count')).toBeTruthy();
    expect(queryByTestId('matchday.recoveries.content')).toBeNull();
  });

  it('keeps the scheduled kickoff visible for ordinary upcoming matches', () => {
    const scheduledDate = '2026-10-19T19:00:00+00:00';
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches matches={[{ ...baseMatch, status: 'NS', date: scheduledDate }]} />
      </ThemeProvider>,
    );

    expect(getByText(formatKickoffTime(scheduledDate))).toBeTruthy();
  });

  it('keeps the existing LIVE card layout and status presentation isolated', () => {
    const { getByTestId, getByText, queryByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches matches={[{ ...baseMatch, id: 'live-fixture', status: 'LIVE', score_home: 1, score_away: 0 }]} />
      </ThemeProvider>,
    );

    expect(getByTestId('matchday.live.live-fixture')).toBeTruthy();
    expect(getByText('1')).toBeTruthy();
    expect(getByText('0')).toBeTruthy();
    const cardStyle = StyleSheet.flatten(getByTestId('matchday.cardSurface.live-fixture').props.style);
    expect(cardStyle.backgroundColor).toBe(baseTheme.colors.transparent);
    expect(cardStyle.borderWidth).toBe(0);
    const contentStyle = StyleSheet.flatten(
      getByTestId('matchday.liveCardContent.live-fixture').props.style,
    );
    expect(contentStyle.paddingHorizontal).toBe(baseTheme.spacing.md);
    expect(contentStyle.paddingVertical).toBe(baseTheme.spacing.md);
    expect(queryByTestId('matchday.finalStatus.live-fixture')).toBeNull();
  });

  it.each([
    [null, 'Stato non disponibile'],
    ['UNRECOGNIZED', 'Stato non riconosciuto'],
    ['UNKNOWN', 'Stato non riconosciuto'],
  ])('shows %s as unknown without presenting its date or kickoff', (status, label) => {
    const storedDate = '2026-10-19T19:00:00+00:00';
    const { getByTestId, getByText, queryByText } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches matches={[{ ...baseMatch, status, date: storedDate }]} />
      </ThemeProvider>,
    );

    expect(getByTestId('matchday.unknownStatus.1')).toBeTruthy();
    expect(getByText(label)).toBeTruthy();
    expect(getByText('Data non verificata')).toBeTruthy();
    expect(queryByText(formatMatchdayHeader(storedDate))).toBeNull();
    expect(queryByText(formatKickoffTime(storedDate))).toBeNull();
    expect(getByTestId('matchday.card.1').props.accessibilityLabel).toContain(label);
  });

  it('renders match cards without odds', () => {
    const legacyOddsProps = {
      matches: [{ ...baseMatch }],
      groupByDay: false,
      oddsMap: { '1': { home: 2.76, draw: 3.34, away: 2.4 } },
    } as unknown as React.ComponentProps<typeof MatchdayMatches>;
    const { getByTestId, getByText, queryByText } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches {...legacyOddsProps} />
      </ThemeProvider>,
    );
    expect(getByText('Home')).toBeTruthy();
    expect(getByText('Away')).toBeTruthy();
    expect(queryByText(/^(1|X|2)$/)).toBeNull();
    expect(queryByText('2.76')).toBeNull();
    expect(queryByText('3.34')).toBeNull();
    expect(queryByText('2.40')).toBeNull();

    const cardStyle = StyleSheet.flatten(getByTestId('matchday.cardSurface.1').props.style);
    expect(cardStyle.backgroundColor).toBe('#111E2D');
    expect(cardStyle.borderWidth).toBe(1);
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
    const { getByText, getByTestId } = render(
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
    expect(getByTestId('matchday.finalStatus.1').props.children).toBeTruthy();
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
