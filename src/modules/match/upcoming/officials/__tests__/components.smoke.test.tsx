// File: src/modules/match/upcoming/officials/__tests__/components.smoke.test.tsx
// Descrizione: Smoke test per i componenti presentazionali principali del modulo officials.
// Responsabilità: Verificare rendering base e interazioni minime.
// Utilizzo: eseguiti tramite script test:match-upcoming-officials.

import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { OfficialFormationsCard } from '../components/OfficialFormationsCard';
import { UnavailablePlayersCard } from '../components/UnavailablePlayersCard';

// Mock i18n e EventIcon per evitare dipendenze esterne pesanti
jest.mock('@/core/i18n', () => ({ t: (_k: string, d: string) => d }));
jest.mock('@/shared/components/EventIcon', () => ({ EventIcon: () => null }));

describe('OfficialFormationsCard (smoke)', () => {
  it('renderizza titolo e formazioni e gestisce onPlayerPress', () => {
    const onPlayerPress = jest.fn();
    const player = { id: 'p1', name: 'P1', jersey: '9', image: null, row: 1, col: 1 };
    const { getByText } = render(
      <OfficialFormationsCard
        isOfficialLineup
        homePlayers={[player]}
        awayPlayers={[{ ...player, id: 'p2', jersey: '8' }]}
        homeFormation="4-3-3"
        awayFormation="3-5-2"
        onPlayerPress={onPlayerPress}
      />,
    );

    // titolo
    expect(getByText('Formazioni ufficiali')).toBeTruthy();
    // sottotitolo
    expect(getByText('4-3-3 vs 3-5-2')).toBeTruthy();

    // tap sul pill (usa numero maglia)
    fireEvent.press(getByText('9'));
    expect(onPlayerPress).toHaveBeenCalledWith('p1');
  });
});

describe('UnavailablePlayersCard (smoke)', () => {
  it('non renderizza nulla quando non ci sono assenti', () => {
    const { toJSON } = render(
      <UnavailablePlayersCard homeTeamLogo={null} awayTeamLogo={null} home={[]} away={[]} />,
    );
    expect(toJSON()).toBeNull();
  });

  it('renderizza titolo, conteggio e giocatori', () => {
    const home = [
      { player: { id: 'p1', display_name: 'Mario Rossi' }, type_id: 1, type_name: 'Infortunio' },
    ];
    const away = [
      { player: { id: 'p2', display_name: 'Luca Bianchi' }, type_id: 2, type_name: 'Squalifica' },
    ];

    const { getByText } = render(
      <UnavailablePlayersCard homeTeamLogo={null} awayTeamLogo={null} home={home} away={away} />,
    );

    expect(getByText('Assenti (2)')).toBeTruthy();
    expect(getByText('Mario Rossi')).toBeTruthy();
    expect(getByText('Luca Bianchi')).toBeTruthy();
  });
});
