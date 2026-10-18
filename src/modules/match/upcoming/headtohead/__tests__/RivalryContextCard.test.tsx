// File: src/modules/match/upcoming/headtohead/__tests__/RivalryContextCard.test.tsx
// Descrizione: Test del contesto visivo di rivalita.
// Responsabilita: Mostrare soltanto relazioni confermate e mantenere copy non predittivo.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { RivalryContextCard } from '../components/RivalryContextCard';

describe('<RivalryContextCard />', () => {
  it('mostra il contesto per una coppia registrata', () => {
    render(
      <RivalryContextCard rivalry={{ status: 'listed', lastUpdated: '2026-08-10T15:58:15Z' }} />,
    );

    expect(screen.getByTestId('headtohead.rivalry')).toBeTruthy();
    expect(screen.getByText('Rivalità')).toBeTruthy();
    expect(screen.getByText(/Falli e cartellini restano valutati/i)).toBeTruthy();
  });

  it.each(['not_listed', 'unknown'] as const)('non mostra nulla per lo stato %s', (status) => {
    render(<RivalryContextCard rivalry={{ status }} />);
    expect(screen.queryByTestId('headtohead.rivalry')).toBeNull();
  });
});
