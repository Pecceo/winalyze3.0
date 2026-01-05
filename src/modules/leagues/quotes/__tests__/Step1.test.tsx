// File: src/modules/leagues/quotes/__tests__/Step1.test.tsx
// Descrizione: Copertura UI per Step1 (match selection) con focus sugli stati errore/vuoto.

import { render } from '@testing-library/react-native';
import React from 'react';

import { Step1 } from '../components/steps/Step1';
import type { Fixture } from '../services/schemas';

describe('Step1', () => {
  const match: Pick<Fixture, 'id' | 'home_team' | 'away_team'> = {
    id: 'match-1',
    home_team: { id: 'home-1', name: 'Home FC', logo: null },
    away_team: { id: 'away-1', name: 'Away FC', logo: null },
  };

  it('mostra il loading quando isLoading è true', () => {
    const { getByTestId } = render(
      <Step1 matches={[]} isLoading isError={false} onRetry={jest.fn()} onSelect={jest.fn()} />,
    );

    expect(getByTestId('loading-state')).toBeTruthy();
  });

  it("prioritizza l'errore rispetto allo stato vuoto", () => {
    const { getByTestId, queryByTestId } = render(
      <Step1 matches={[]} isLoading={false} isError onRetry={jest.fn()} onSelect={jest.fn()} />,
    );

    expect(getByTestId('error-view')).toBeTruthy();
    expect(queryByTestId('empty-state')).toBeNull();
  });

  it('mostra lo stato vuoto quando non ci sono partite', () => {
    const { getByTestId } = render(
      <Step1
        matches={[]}
        isLoading={false}
        isError={false}
        onRetry={jest.fn()}
        onSelect={jest.fn()}
      />,
    );

    expect(getByTestId('empty-state')).toBeTruthy();
  });

  it('renderizza la lista partite quando disponibili', () => {
    const { getByTestId } = render(
      <Step1
        matches={[match]}
        isLoading={false}
        isError={false}
        onRetry={jest.fn()}
        onSelect={jest.fn()}
      />,
    );

    expect(getByTestId(`match-${match.id}`)).toBeTruthy();
  });
});
