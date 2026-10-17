import { render } from '@testing-library/react-native';
import React from 'react';

import { EventRow } from '../components/EventRow';
import type { RawEvent } from '../types';
import { EVENT_TYPE } from '../utils/events';

const base: RawEvent = {
  id: 1,
  fixture_id: 'f',
  minute: 12,
  type: { id: 14, name: 'Goal' },
  player: { id: 'p1', name: 'Mario Rossi', display_name: 'Mario Rossi', team_id: 'H' },
  related_player: null,
  player_id: 'p1',
};

const varBase: RawEvent = {
  id: 10,
  fixture_id: 'f',
  minute: 20,
  type: { id: EVENT_TYPE.VAR, name: 'VAR' },
  player: null,
  related_player: null,
  player_id: 'p1',
  participant_id: 't1',
  participant: { id: 't1', name: 'Roma' },
};

describe('components/EventRow', () => {
  test('renders home side when event belongs to home', () => {
    const { getByText } = render(<EventRow event={base} homeTeamId="H" />);
    expect(getByText('M. Rossi')).toBeTruthy();
    expect(getByText('12’')).toBeTruthy();
  });

  test('renders away side when not home', () => {
    const away: RawEvent = {
      ...base,
      player: { id: 'p1', name: 'Mario Rossi', display_name: 'Mario Rossi', team_id: 'A' },
    };
    const { getByText } = render(<EventRow event={away} homeTeamId="H" />);
    expect(getByText('M. Rossi')).toBeTruthy();
  });

  test('keeps the minute badge border while using a transparent background', () => {
    const card: RawEvent = { ...base, type: { id: 19, name: 'Yellow card' } };
    const { getByTestId, getByText } = render(<EventRow event={card} homeTeamId="H" />);

    expect(getByText('12’')).toBeTruthy();
    expect(getByTestId('match-event-minute')).toHaveStyle({
      backgroundColor: 'rgba(0,0,0,0)',
      borderWidth: 1,
    });
  });

  test('keeps stoppage-time formatting in the transparent minute badge', () => {
    const stoppage: RawEvent = {
      ...base,
      minute: '45+2',
      type: { id: 19, name: 'Yellow card' },
    };
    const { getByTestId, getByText } = render(<EventRow event={stoppage} homeTeamId="H" />);

    expect(getByText('45+2’')).toBeTruthy();
    expect(getByTestId('match-event-minute')).toHaveStyle({ borderWidth: 1 });
  });

  test('flips side for own goal', () => {
    const own: RawEvent = { ...base, type: { id: 15, name: 'Own Goal' } };
    const { getByText } = render(<EventRow event={own} homeTeamId="H" />);
    expect(getByText('M. Rossi')).toBeTruthy();
  });

  test('shows related player on substitution', () => {
    const sub: RawEvent = {
      ...base,
      type: { id: 18, name: 'Substitution' },
      related_player: { id: 'p2', name: 'Luigi', display_name: 'Luigi', team_id: 'H' },
    };
    const { getByText } = render(<EventRow event={sub} homeTeamId="H" />);
    expect(getByText('Luigi')).toBeTruthy();
  });

  test('renders penalty assigned message for VAR when next event is penalty', () => {
    const nextEvent: RawEvent = {
      ...base,
      id: 11,
      minute: 25,
      type: { id: 16, name: 'Penalty' },
    };
    const { getByText } = render(<EventRow event={varBase} homeTeamId="H" nextEvent={nextEvent} />);
    expect(getByText('Rigore assegnato per la squadra Roma')).toBeTruthy();
  });

  test('renders foul VAR info message', () => {
    const foulEvent: RawEvent = { ...varBase, info: 'Foul' };
    const { getByText } = render(<EventRow event={foulEvent} homeTeamId="H" />);
    expect(getByText('Gol annullato per la squadra Roma per un fallo commesso da p1')).toBeTruthy();
  });

  test('renders handball VAR info message', () => {
    const handballEvent: RawEvent = { ...varBase, info: 'Handball' };
    const { getByText } = render(<EventRow event={handballEvent} homeTeamId="H" />);
    expect(
      getByText('Gol annullato per la squadra Roma per un fallo di mano commesso da p1'),
    ).toBeTruthy();
  });

  test('renders offside VAR info message', () => {
    const offsideEvent: RawEvent = { ...varBase, info: 'Offside' };
    const { getByText } = render(<EventRow event={offsideEvent} homeTeamId="H" />);
    expect(getByText('Gol annullato per la squadra Roma per fuorigioco di p1')).toBeTruthy();
  });

  test('renders previous goal review message for VAR without info', () => {
    const previousGoal: RawEvent = {
      ...base,
      id: 9,
      minute: 18,
      participant_id: 'A',
      participant: { id: 'A', name: 'Manchester United' },
    };
    const { getByText } = render(
      <EventRow event={varBase} homeTeamId="H" previousEvent={previousGoal} />,
    );

    expect(getByText('Revisione VAR sul gol di M. Rossi')).toBeTruthy();
  });
});
