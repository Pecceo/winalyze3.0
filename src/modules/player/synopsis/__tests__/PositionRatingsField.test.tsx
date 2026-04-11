// File: src/modules/player/synopsis/__tests__/PositionRatingsField.test.tsx
// Descrizione: Test mirati per PositionRatingsField (griglia, mostPlayed, formattazione testo).
// Responsabilità: Validare render della griglia e selezione posizione più giocata.
// Utilizzo: Eseguito con Jest + RNTL.

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { MatchItem } from '@/modules/team/matches/components/MatchItem';

import { PositionRatingsField } from '../components/PositionRatingsField';

jest.mock('@/core/i18n', () => ({ t: (k: string, d?: string) => d ?? k }));
jest.mock('../i18n/register', () => ({ psy: (k: string, d?: string) => d ?? k }));
jest.mock('@/modules/team/matches/components/MatchItem', () => ({
  MatchItem: jest.fn(() => null),
}));

const mockedMatchItem = jest.mocked(MatchItem);

describe('PositionRatingsField', () => {
  beforeEach(() => {
    mockedMatchItem.mockImplementation(
      ({
        match,
        subtitle,
      }: {
        match: { home_team: { name: string }; away_team: { name: string } };
        subtitle?: string | null;
      }) => (
        <Text>{`${match.home_team.name} vs ${match.away_team.name}${subtitle ? ` • ${subtitle}` : ''}`}</Text>
      ),
    );
  });

  it('renders markers grid and formats rating text', () => {
    const { getByTestId, getByText } = render(
      <PositionRatingsField
        positions={{
          '1:1:4': { avg: 6.5, count: 3, row: 1, col: 1, colCount: 4 },
          '2:3:4': { avg: 7.25, count: 5, row: 2, col: 3, colCount: 4 },
        }}
      />,
    );

    expect(getByTestId('field-grid')).toBeTruthy();
    // Text formatting: "avg" con locale it-IT (virgola) a 1 decimale
    expect(getByText('6,5')).toBeTruthy();
    expect(getByText('7,3')).toBeTruthy();
  });

  it('renders markers for provided positions', () => {
    const { getByText } = render(
      <PositionRatingsField
        positions={{
          '3:2:3': { avg: 7.8, count: 10, row: 3, col: 2, colCount: 3 },
          '1:1:4': { avg: 6.0, count: 1, row: 1, col: 1, colCount: 4 },
        }}
      />,
    );

    expect(getByText('7,8')).toBeTruthy();
  });

  it('maps attacking rows above defensive rows on the vertical pitch', () => {
    const { getByTestId } = render(
      <PositionRatingsField
        positions={{
          '5:1:1': { avg: 7.1, count: 4, row: 5, col: 1, colCount: 1, rowCount: 5 },
          '1:1:1': { avg: 6.2, count: 4, row: 1, col: 1, colCount: 1, rowCount: 5 },
        }}
      />,
    );

    const attackMarkerStyle = StyleSheet.flatten(getByTestId('position-marker-5:1:1').props.style);
    const defenseMarkerStyle = StyleSheet.flatten(getByTestId('position-marker-1:1:1').props.style);

    expect(Number.parseFloat(String(attackMarkerStyle.top))).toBeLessThan(
      Number.parseFloat(String(defenseMarkerStyle.top)),
    );
  });

  it('pushes four-line attacking roles slightly higher than before', () => {
    const { getByTestId } = render(
      <PositionRatingsField
        positions={{
          '4:1:2': { avg: 7.4, count: 6, row: 4, col: 1, colCount: 2, rowCount: 4 },
          '4:1:3': { avg: 6.9, count: 5, row: 4, col: 1, colCount: 3, rowCount: 5 },
        }}
      />,
    );

    const forwardStyle = StyleSheet.flatten(getByTestId('position-marker-4:1:2').props.style);
    const advancedMidStyle = StyleSheet.flatten(getByTestId('position-marker-4:1:3').props.style);

    expect(Number.parseFloat(String(forwardStyle.top))).toBeLessThan(
      Number.parseFloat(String(advancedMidStyle.top)),
    );
  });

  it('keeps four-line midfield roles lower than advanced midfield roles', () => {
    const { getByTestId } = render(
      <PositionRatingsField
        positions={{
          '3:2:5': { avg: 6.8, count: 7, row: 3, col: 2, colCount: 5, rowCount: 4 },
          '4:1:2': { avg: 7.1, count: 3, row: 4, col: 1, colCount: 2, rowCount: 5 },
        }}
      />,
    );

    const midfieldStyle = StyleSheet.flatten(getByTestId('position-marker-3:2:5').props.style);
    const advancedStyle = StyleSheet.flatten(getByTestId('position-marker-4:1:2').props.style);

    expect(Number.parseFloat(String(midfieldStyle.top))).toBeGreaterThan(
      Number.parseFloat(String(advancedStyle.top)),
    );
  });

  it('opens the matches modal when a role marker is pressed', () => {
    const { getByTestId, getByText } = render(
      <PositionRatingsField
        positions={{
          '4:1:2': {
            avg: 7.4,
            count: 2,
            row: 4,
            col: 1,
            colCount: 2,
            rowCount: 4,
            matches: [
              {
                fixtureId: 'm-1',
                teamId: '10',
                rating: 7.2,
                match: {
                  id: 1,
                  date: '2025-01-01T20:00:00.000Z',
                  status: 'FT',
                  round: '18',
                  league_id: undefined,
                  season_id: undefined,
                  home_team_id: 10,
                  away_team_id: 20,
                  score_home: 2,
                  score_away: 1,
                  home_team: { id: 10, name: 'Alpha', logo: undefined },
                  away_team: { id: 20, name: 'Beta', logo: undefined },
                  league: { id: 30, name: 'Serie A', logo: undefined },
                },
              },
            ],
          },
        }}
      />,
    );

    fireEvent.press(getByTestId('position-marker-4:1:2'));

    expect(getByTestId('position-matches-modal')).toBeTruthy();
    expect(getByTestId('position-matches-list-static')).toBeTruthy();
    expect(getByText('Partite in questo ruolo')).toBeTruthy();
    expect(getByText('Alpha vs Beta • Serie A')).toBeTruthy();
  });
});
