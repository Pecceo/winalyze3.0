// File: src/modules/leagues/quotes/__tests__/Step3.test.tsx
// Descrizione: Verifica lo stato vuoto e il rendering squadre nello Step3.

import { render } from '@testing-library/react-native';
import React from 'react';

import { Step3 } from '../components/steps/Step3';
import type { Fixture } from '../services/schemas';

describe('Step3', () => {
  it('mostra lo stato vuoto quando non ci sono squadre', () => {
    const { getByText } = render(<Step3 match={null} onSelect={jest.fn()} />);

    expect(getByText('Nessuna squadra disponibile')).toBeTruthy();
    expect(getByText("Seleziona un'altra partita per continuare")).toBeTruthy();
  });

  it('renderizza le squadre quando disponibili', () => {
    const match: Pick<Fixture, 'home_team' | 'away_team'> = {
      home_team: { id: 'h1', name: 'Home FC', logo: null },
      away_team: { id: 'a1', name: 'Away FC', logo: null },
    };

    const { getByTestId } = render(<Step3 match={match} onSelect={jest.fn()} />);

    expect(getByTestId('team-h1')).toBeTruthy();
    expect(getByTestId('team-a1')).toBeTruthy();
  });

  it('ignora squadre prive di id o nome', () => {
    const match: Pick<Fixture, 'home_team' | 'away_team'> = {
      home_team: { id: null as unknown as string, name: 'Invalid', logo: null },
      away_team: { id: 'valid', name: null as unknown as string, logo: null },
    };

    const { queryByTestId, getByText } = render(<Step3 match={match} onSelect={jest.fn()} />);

    expect(queryByTestId('team-valid')).toBeNull();
    expect(getByText('Nessuna squadra disponibile')).toBeTruthy();
  });
});
