// File: src/modules/match/upcoming/officials/__tests__/components.smoke.test.tsx
// Descrizione: Smoke test per i componenti presentazionali principali del modulo officials.
// Responsabilità: Verificare rendering base e interazioni minime.
// Utilizzo: eseguiti tramite script test:match-upcoming-officials.

import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { OfficialFormationsCard } from '../components/OfficialFormationsCard';
import { UnavailablePlayersCard } from '../components/UnavailablePlayersCard';

// Mock i18n e EventIcon per evitare dipendenze esterne pesanti
jest.mock('@/core/i18n', () => ({ getLocale: () => 'it', t: (_k: string, d: string) => d }));
jest.mock('@/shared/components/EventIcon', () => ({ EventIcon: () => null }));

describe('OfficialFormationsCard (smoke)', () => {
  it('renderizza formazioni e gestisce onPlayerPress', () => {
    const onPlayerPress = jest.fn();
    const player = { id: 'p1', name: 'P1', jersey: '9', image: null, row: 1, col: 1 };
    const { getByTestId, getByText } = render(
      <OfficialFormationsCard
        isOfficialLineup
        homePlayers={[player]}
        awayPlayers={[{ ...player, id: 'p2', jersey: '8' }]}
        homeFormation="4-3-3"
        awayFormation="3-5-2"
        homeTeamLogo="http://home.logo"
        awayTeamLogo="http://away.logo"
        onPlayerPress={onPlayerPress}
      />,
    );

    // modulo sotto al logo
    expect(getByText('(4-3-3)')).toBeTruthy();
    expect(getByText('(3-5-2)')).toBeTruthy();
    // Senza foto il dot mostra il numero centrato (coerente con completed/formations PlayerDot)
    expect(getByText('9')).toBeTruthy();

    fireEvent.press(getByTestId('official-player-p1'));
    expect(onPlayerPress).toHaveBeenCalledWith('p1');
  });

  it('renderizza tutti i dot quando una riga ha cinque giocatori', () => {
    const onPlayerPress = jest.fn();
    const midfielders = Array.from({ length: 5 }, (_, index) => ({
      id: `m${index + 1}`,
      name: `Midfielder ${index + 1}`,
      jersey: String(index + 2),
      image: null,
      row: 3,
      col: index + 1,
    }));

    const { getByTestId } = render(
      <OfficialFormationsCard
        isOfficialLineup
        homePlayers={[
          { id: 'gk', name: 'Goalkeeper', jersey: '1', image: null, row: 1, col: 1 },
          ...midfielders,
        ]}
        awayPlayers={[]}
        homeFormation="3-5-2"
        awayFormation=""
        onPlayerPress={onPlayerPress}
      />,
    );

    for (const player of midfielders) {
      expect(getByTestId(`official-player-${player.id}`)).toBeTruthy();
    }
  });
});

describe('UnavailablePlayersCard (smoke)', () => {
  it('mostra sezione vuota quando non ci sono assenti', () => {
    const { getAllByText } = render(
      <UnavailablePlayersCard homeTeamLogo={null} awayTeamLogo={null} home={[]} away={[]} />,
    );
    expect(getAllByText('Nessun giocatore indisponibile').length).toBeGreaterThan(0);
  });

  it('renderizza titolo, conteggio e giocatori con filtro squadra', () => {
    const home = [
      { player: { id: 'p1', display_name: 'Mario Rossi' }, type_id: 1, type_name: 'Infortunio' },
    ];
    const away = [
      { player: { id: 'p2', display_name: 'Luca Bianchi' }, type_id: 2, type_name: 'Squalifica' },
    ];

    const { getByText, queryByText, getByLabelText } = render(
      <UnavailablePlayersCard homeTeamLogo={null} awayTeamLogo={null} home={home} away={away} />,
    );

    expect(getByText('INDISPONIBILI')).toBeTruthy();
    expect(queryByText('Indisponibili (2)')).toBeNull();
    expect(getByText('M. Rossi')).toBeTruthy();
    expect(queryByText('L. Bianchi')).toBeNull();

    fireEvent.press(getByLabelText('Trasferta'));
    expect(getByText('L. Bianchi')).toBeTruthy();
  });
});
