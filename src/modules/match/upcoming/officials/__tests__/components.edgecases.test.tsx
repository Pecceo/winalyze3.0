// Descrizione: Test UI edge-case per il modulo officials (lineup parziale, assenti numerosi).
import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';

import { OfficialFormationsCard } from '../components/OfficialFormationsCard';
import { UnavailablePlayersCard } from '../components/UnavailablePlayersCard';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/core/i18n', () => ({ getLocale: () => 'it', t: (_k: string, d: string) => d }));
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/shared/components/EventIcon', () => ({ EventIcon: () => null }));

describe('OfficialFormationsCard edge cases', () => {
  it('mostra messaggio empty quando una squadra non ha lineup', () => {
    const partialHome = [
      { id: 'p1', name: 'GK', jersey: '1', row: 1, col: 1 },
      { id: 'p2', name: 'D1', jersey: '2', row: 2, col: 1 },
    ];
    const { getByText } = render(
      <OfficialFormationsCard
        isOfficialLineup={false}
        homePlayers={partialHome}
        awayPlayers={[]}
        homeFormation="4-4-2"
        awayFormation=""
        onPlayerPress={jest.fn()}
      />,
    );

    expect(getByText('Formazione non disponibile')).toBeTruthy();
  });
});

describe('UnavailablePlayersCard edge cases', () => {
  it('renderizza correttamente molti assenti e traccia tap', () => {
    const trackMock = track as unknown as jest.Mock;
    const makePlayers = (count: number, teamPrefix: string) =>
      Array.from({ length: count }).map((_, idx) => ({
        player: { id: `${teamPrefix}-${idx}`, display_name: `${teamPrefix} Player ${idx}` },
        type_id: 1,
        type_name: 'Injury',
      }));
    const home = makePlayers(12, 'H');
    const away = makePlayers(13, 'A');

    const { getByText, queryByText, getByLabelText } = render(
      <UnavailablePlayersCard
        matchId="m-edge"
        homeTeamLogo={null}
        awayTeamLogo={null}
        home={home}
        away={away}
      />,
    );

    expect(getByText('INDISPONIBILI')).toBeTruthy();
    expect(getByText('H. Player 0')).toBeTruthy();
    expect(queryByText('A. Player 12')).toBeNull();

    fireEvent.press(getByText('H. Player 0'));

    fireEvent.press(getByLabelText('Trasferta'));
    fireEvent.press(getByText('A. Player 12'));

    expect(trackMock).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Unavailable.Player.Pressed',
      expect.objectContaining({ matchId: 'm-edge', playerId: 'H-0', team: 'home' }),
    );
    expect(trackMock).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Unavailable.Player.Pressed',
      expect.objectContaining({ matchId: 'm-edge', playerId: 'A-12', team: 'away' }),
    );
  });

  it('switches immediately to the team that still has unavailable players', () => {
    const home = [
      { player: { id: 'H-1', display_name: 'Home Player' }, type_id: 1, type_name: 'Injury' },
    ];
    const away = [
      { player: { id: 'A-1', display_name: 'Away Player' }, type_id: 1, type_name: 'Injury' },
    ];
    const view = render(
      <UnavailablePlayersCard homeTeamLogo={null} awayTeamLogo={null} home={home} away={away} />,
    );

    fireEvent.press(view.getByLabelText('Trasferta'));
    expect(view.getByText('A. Player')).toBeTruthy();

    view.rerender(
      <UnavailablePlayersCard homeTeamLogo={null} awayTeamLogo={null} home={home} away={[]} />,
    );

    expect(view.queryByText('A. Player')).toBeNull();
    expect(view.getByText('H. Player')).toBeTruthy();
  });
});
