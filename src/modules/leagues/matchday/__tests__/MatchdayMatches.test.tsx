// File: src/modules/leagues/matchday/__tests__/MatchdayMatches.test.tsx
// Smoke UI test for MatchdayMatches component (lista sempre espansa, senza quote).

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { MatchdayMatches } from '../index';
import { formatKickoffTime, formatMatchdayHeader } from '../utils/format';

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
    'shows %s in the visible recovery section without presenting the stored date as confirmed',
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

  it('shows a classified event expanded by default and keeps its fixture out of the ordinary list', () => {
    const scheduledDate = '2026-10-19T19:00:00+00:00';
    const { getByTestId, getByText, getAllByText } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[{ ...baseMatch, status: 'NS', date: scheduledDate }]}
          recoveryScopeKey="league-season-round-2"
          recoveryModel={{
            completeness: 'partial',
            provenance: 'temporal-candidate-partial',
            events: [
              {
                eventId: 'temporal-1',
                kind: 'TEMPORAL_OUTLIER',
                fixtureIds: ['1'],
                fixtures: [{ ...baseMatch, status: 'NS', date: scheduledDate }],
                originRound: 'Giornata 2',
                originRoundVerified: true,
              },
            ],
          }}
        />
      </ThemeProvider>,
    );

    expect(getByTestId('matchday.recoveries')).toBeTruthy();
    expect(getByTestId('matchday.recoveries.content')).toBeTruthy();
    expect(getByTestId('matchday.recoveryFixture.1')).toBeTruthy();
    expect(getByText('Recupero della Giornata 2')).toBeTruthy();
    expect(getByText('Copertura parziale')).toBeTruthy();
    expect(getAllByText('Home')).toHaveLength(1);
    expect(getByText(/\d{2}-\d{2} - \d{2}:\d{2}/)).toBeTruthy();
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

  it('keeps partial coverage visible in the compact recovery row without a footer notice', () => {
    const { getByTestId, getByText, queryByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          matches={[{ ...baseMatch }]}
          recoveryModel={{ completeness: 'partial', events: [] }}
        />
      </ThemeProvider>,
    );

    expect(getByTestId('matchday.recoveries')).toBeTruthy();
    expect(getByText('Dati parziali')).toBeTruthy();
    expect(queryByTestId('matchday.recoveries.coverage')).toBeNull();
    expect(queryByTestId('matchday.recoveries.content')).toBeTruthy();
  });

  it('shows a short incomplete-verification status when fixture identities are inconsistent', () => {
    const { getByTestId, getByText, queryByTestId } = render(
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

    expect(getByTestId('matchday.recoveries')).toBeTruthy();
    expect(getByText('Verifica incompleta')).toBeTruthy();
    expect(queryByTestId('matchday.recoveries.coverage')).toBeNull();
  });

  it('supports multiple event signals without duplicating fixture cards', () => {
    const recovered = { ...baseMatch, status: 'FT' };
    const { getAllByText, getByTestId, getByText } = render(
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

    expect(getByTestId('matchday.recoveryFixture.1')).toBeTruthy();
    expect(getByText('Recupero di giornata · Giornata fuori sequenza')).toBeTruthy();
    expect(getAllByText('Home')).toHaveLength(1);
  });

  it('lets the user collapse the panel and expands again when the round changes', () => {
    const props = {
      matches: [{ ...baseMatch }],
      recoveryScopeKey: 'league-1:season-2026:stage-apertura:round-1:fixtures-1',
      recoveryModel: {
        completeness: 'complete' as const,
        events: [
          { eventId: 'post-1', kind: 'POSTPONED_STATUS' as const, fixtureIds: ['1'], fixtures: [{ ...baseMatch }] },
        ],
      },
    };
    const { getByTestId, queryByTestId, rerender } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches {...props} />
      </ThemeProvider>,
    );
    const toggle = getByTestId('matchday.recoveries.toggle');
    expect(toggle.props.accessibilityRole).toBe('button');
    expect(toggle.props.accessibilityLabel).toBe('Recuperi');
    expect(toggle.props.style.minHeight).toBeGreaterThanOrEqual(44);
    expect(toggle.props.accessibilityState.expanded).toBe(true);
    fireEvent.press(toggle);
    expect(queryByTestId('matchday.recoveries.content')).toBeNull();
    expect(getByTestId('matchday.recoveries.toggle').props.accessibilityState.expanded).toBe(false);

    rerender(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches
          {...props}
          recoveryScopeKey="league-1:season-2026:stage-clausura:round-1:fixtures-2"
        />
      </ThemeProvider>,
    );
    expect(getByTestId('matchday.recoveries.content')).toBeTruthy();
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
    expect(cardStyle.backgroundColor).toBe(baseTheme.colors.surfaceAlt ?? baseTheme.colors.surface);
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
