// File: src/modules/leagues/quotes/__tests__/Step4.test.tsx
// Descrizione: Copre stati vuoti e filtro posizione dello Step 4.

import { render } from '@testing-library/react-native';
import React from 'react';

import { Step4 } from '../components/steps/Step4';
import type { Step4Props } from '../components/steps/Step4';
import type { Player } from '../services/schemas';

const makePlayer = (
  overrides: Partial<Pick<Player, 'id' | 'display_name' | 'position' | 'position_id'>> = {},
): Pick<Player, 'id' | 'display_name' | 'position' | 'position_id'> => ({
  id: overrides.id ?? 'player-1',
  display_name: overrides.display_name ?? 'Mario Rossi',
  position_id: overrides.position_id ?? 'pos-1',
  position: overrides.position ?? { name: 'Difensore' },
});

const createProps = (overrides: Partial<Step4Props> = {}): Step4Props => ({
  players: [],
  isLoading: false,
  isError: false,
  onRetry: jest.fn(),
  onSelect: jest.fn(),
  teamName: 'AC Milan',
  positionFilter: null,
  setPositionFilter: jest.fn(),
  ...overrides,
});

describe('Step4', () => {
  it('mostra lo stato vuoto globale quando non ci sono giocatori', () => {
    const { getByText } = render(<Step4 {...createProps()} />);

    expect(getByText('Nessun giocatore disponibile')).toBeTruthy();
  });

  it('mostra lo stato vuoto filtrato quando il bucket selezionato è vuoto', () => {
    const players = [makePlayer({ position: { name: 'Difensore' } })];
    const { getByText, queryByText } = render(
      <Step4 {...createProps({ players, positionFilter: 'PORTIERI' })} />,
    );

    expect(getByText('Nessun giocatore per questo ruolo')).toBeTruthy();
    expect(queryByText('Nessun giocatore disponibile')).toBeNull();
  });

  it('mostra la lista quando il filtro ha risultati', () => {
    const players = [makePlayer({ display_name: 'Mike Maignan', position: { name: 'Portiere' } })];
    const { getByText, queryByText } = render(
      <Step4 {...createProps({ players, positionFilter: 'PORTIERI' })} />,
    );

    expect(getByText('Mike Maignan')).toBeTruthy();
    expect(queryByText('Nessun giocatore per questo ruolo')).toBeNull();
  });
});
