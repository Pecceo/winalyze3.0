import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import {
  FixtureTeamsResolver,
  ResolveFixtureTeamsError,
  resolveFixtureTeams,
} from '../FixtureTeamsResolver';

const mockFrom = jest.fn();
const mockMaybeSingle = jest.fn();

jest.mock('@/core/supabase', () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

jest.mock('@/core/theme', () => ({
  theme: {
    colors: {
      accent: '#0a84ff',
      background: '#ffffff',
      textPrimary: '#111111',
    },
    spacing: {
      sm: 8,
    },
  },
  useAppTheme: () => ({
    colors: {
      accent: '#0a84ff',
      background: '#ffffff',
      textPrimary: '#111111',
    },
    spacing: {
      sm: 8,
    },
  }),
}));

jest.mock('@/shared/ui/states', () => {
  const { Fragment, createElement } = jest.requireActual('react');
  const { Pressable: MockPressable, Text: MockText } = jest.requireActual('react-native');

  return {
    AppErrorState: ({
      title,
      subtitle,
      onRetry,
    }: {
      title: string;
      subtitle?: string;
      onRetry?: () => void;
    }) =>
      createElement(
        Fragment,
        null,
        createElement(MockText, null, title),
        subtitle ? createElement(MockText, null, subtitle) : null,
        onRetry
          ? createElement(
              MockPressable,
              { onPress: onRetry },
              createElement(MockText, null, 'Riprova'),
            )
          : null,
      ),
  };
});

type FixtureTeamsRow = {
  id: number;
  home_team_id: number;
  away_team_id: number;
  home_team: { id: number; name?: string | null; logo?: string | null } | null;
  away_team: { id: number; name?: string | null; logo?: string | null } | null;
};

type MockFixtureQueryBuilder = {
  select: jest.Mock<MockFixtureQueryBuilder, []>;
  eq: jest.Mock<MockFixtureQueryBuilder, []>;
  abortSignal: jest.Mock<MockFixtureQueryBuilder, []>;
  maybeSingle: jest.Mock;
};

function mockFixtureQuery(response: { data: FixtureTeamsRow | null; error: Error | null }) {
  const builder = {} as MockFixtureQueryBuilder;
  builder.select = jest.fn(() => builder);
  builder.eq = jest.fn(() => builder);
  builder.abortSignal = jest.fn(() => builder);
  builder.maybeSingle = mockMaybeSingle;

  mockMaybeSingle.mockResolvedValue(response);
  mockFrom.mockReturnValue(builder);

  return builder;
}

describe('FixtureTeamsResolver', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('derives real home and away team identity from fixture data', async () => {
    mockFixtureQuery({
      data: {
        id: 77,
        home_team_id: 100,
        away_team_id: 200,
        home_team: { id: 100, name: 'Home', logo: 'home-logo' },
        away_team: { id: 200, name: 'Away', logo: 'away-logo' },
      },
      error: null,
    });

    await expect(resolveFixtureTeams('77')).resolves.toEqual({
      fixtureId: '77',
      homeTeam: { id: '100', name: 'Home', logo: 'home-logo' },
      awayTeam: { id: '200', name: 'Away', logo: 'away-logo' },
    });

    expect(mockFrom).toHaveBeenCalledWith('fixtures');
  });

  it('fails when fixture teams cannot be resolved safely', async () => {
    mockFixtureQuery({
      data: {
        id: 77,
        home_team_id: 100,
        away_team_id: 100,
        home_team: { id: 100, name: 'Home', logo: 'home-logo' },
        away_team: { id: 100, name: 'Away', logo: 'away-logo' },
      },
      error: null,
    });

    await expect(resolveFixtureTeams('77')).rejects.toMatchObject(
      new ResolveFixtureTeamsError('INVALID_FIXTURE_TEAMS'),
    );
  });

  it('renders an explicit error state and retries resolution', async () => {
    const builder = mockFixtureQuery({
      data: {
        id: 55,
        home_team_id: 10,
        away_team_id: 20,
        home_team: null,
        away_team: { id: 20, name: 'Away', logo: 'away-logo' },
      },
      error: null,
    });

    const { getByText, queryByText } = render(
      <FixtureTeamsResolver fixtureId="55">
        {({ homeTeam, awayTeam }) => <Text>{`${homeTeam.id}-${awayTeam.id}`}</Text>}
      </FixtureTeamsResolver>,
    );

    await waitFor(() =>
      expect(getByText('Impossibile risolvere le squadre della partita')).toBeTruthy(),
    );
    expect(queryByText('10-20')).toBeNull();

    builder.maybeSingle.mockResolvedValueOnce({
      data: {
        id: 55,
        home_team_id: 10,
        away_team_id: 20,
        home_team: { id: 10, name: 'Home', logo: 'home-logo' },
        away_team: { id: 20, name: 'Away', logo: 'away-logo' },
      },
      error: null,
    });

    fireEvent.press(getByText('Riprova'));

    await waitFor(() => expect(getByText('10-20')).toBeTruthy());
    expect(mockFrom).toHaveBeenCalledTimes(2);
  });
});
