import { render } from '@testing-library/react-native';
import React from 'react';

import { PlayerMatchStatsModal } from '@/modules/player/form/components/PlayerMatchStatsModal';
import type { PlayerStatsMatchRow } from '@/modules/player/form/services/getPlayerMatchStats';
import type { TPlayerFormMatch } from '@/modules/player/form/services/schemas';

const match: TPlayerFormMatch = {
  id: 1,
  date: '2025-01-01T12:00:00.000Z',
  status: 'FT',
  round: '1',
  league_id: 1,
  season_id: 2025,
  home_team_id: 10,
  away_team_id: 20,
  score_home: 2,
  score_away: 1,
  home_team: { id: 10, name: 'Home', logo: null },
  away_team: { id: 20, name: 'Away', logo: null },
  rating: 7.1,
  minutes_played: 90,
  appearance: { status: 'starter' },
};

describe('PlayerMatchStatsModal', () => {
  it('renders stats when open', () => {
    const { getByText } = render(
      <PlayerMatchStatsModal
        open
        match={match}
        loading={false}
        error={null}
        data={{ rating: 7.23, goals: 1, fixture_id: 1, player_id: 9 } as PlayerStatsMatchRow}
        onClose={jest.fn()}
      />,
    );
    expect(getByText('Home')).toBeTruthy();
    expect(getByText('Away')).toBeTruthy();
    expect(getByText('Valutazione')).toBeTruthy();
    expect(getByText('7.2')).toBeTruthy();
    expect(getByText('Gol')).toBeTruthy();
  });

  it('hides expected metrics and extra stats', () => {
    const { queryByText } = render(
      <PlayerMatchStatsModal
        open
        match={match}
        loading={false}
        error={null}
        data={
          {
            rating: 7.23,
            expected_assists: 0.3,
            expected_goals: 0.5,
            expected_goals_on_target: 0.4,
            expected_goals_prevented: 0.1,
            extra_stats: { foo: 'bar' },
            fixture_id: 1,
            player_id: 9,
          } as unknown as PlayerStatsMatchRow
        }
        onClose={jest.fn()}
      />,
    );

    expect(queryByText(/Expected/i)).toBeNull();
    expect(queryByText(/Extra Stats/i)).toBeNull();
  });

  it('renders known stat labels from the module dictionary', () => {
    const { getByText } = render(
      <PlayerMatchStatsModal
        open
        match={match}
        loading={false}
        error={null}
        data={
          {
            clearances: 3,
            shots_blocked_defensive: 2,
            touches: 41,
            captain: true,
            fixture_id: 1,
            player_id: 9,
          } as PlayerStatsMatchRow
        }
        onClose={jest.fn()}
      />,
    );

    expect(getByText('Respinte')).toBeTruthy();
    expect(getByText('Tiri bloccati difensivi')).toBeTruthy();
    expect(getByText('Tocchi')).toBeTruthy();
    expect(getByText('Capitano')).toBeTruthy();
    expect(getByText('Sì')).toBeTruthy();
  });

  it('formats custom stats with humanized labels', () => {
    const { getByText } = render(
      <PlayerMatchStatsModal
        open
        match={match}
        loading={false}
        error={null}
        data={
          {
            custom_percentage: 12.34,
            foo_bar: 1.23,
            foo_baz: 2,
            fixture_id: 1,
            player_id: 9,
          } as unknown as PlayerStatsMatchRow
        }
        onClose={jest.fn()}
      />,
    );
    expect(getByText('Custom Percentage')).toBeTruthy();
    expect(getByText('12.3%')).toBeTruthy();
    expect(getByText('Foo Bar')).toBeTruthy();
    expect(getByText('1.2')).toBeTruthy();
    expect(getByText('Foo Baz')).toBeTruthy();
    expect(getByText('2')).toBeTruthy();
  });

  it('renders nothing when closed', () => {
    const { queryByText } = render(
      <PlayerMatchStatsModal
        open={false}
        match={match}
        loading={false}
        error={null}
        data={{ rating: 7.23, goals: 1 } as PlayerStatsMatchRow}
        onClose={jest.fn()}
      />,
    );
    expect(queryByText('Home')).toBeNull();
  });
});
