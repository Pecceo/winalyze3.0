// File: src/modules/match/upcoming/headtohead/__tests__/AveragesSection.test.tsx
// Descrizione: Test della sezione delle medie a confronto.
// Responsabilità: Verificare righe con e senza baseline e la nota sul campione.
// Utilizzo: Regressione sul componente AveragesSection.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { AveragesSection, type AverageRow } from '../components/AveragesSection';

const rows: AverageRow[] = [
  { id: 'goals', label: 'Gol segnati', value: '2.4', baseline: '1.8' },
  { id: 'corners', label: 'Angoli', value: '5.1', baseline: null },
];

describe('<AveragesSection />', () => {
  it('non renderizza nulla senza righe', () => {
    render(<AveragesSection rows={[]} />);
    expect(screen.queryByTestId('headtohead.averages')).toBeNull();
  });

  it('mostra le righe, con baseline quando presente e senza quando assente', () => {
    render(<AveragesSection rows={rows} />);
    expect(screen.getByTestId('headtohead.average.goals')).toBeTruthy();
    expect(screen.getByText('1.8')).toBeTruthy();
    expect(screen.getByTestId('headtohead.average.corners')).toBeTruthy();
    expect(screen.queryByText('null')).toBeNull();
  });

  it('non mostra la nota sul campione quando non è passata', () => {
    render(<AveragesSection rows={rows} />);
    expect(screen.queryByTestId('headtohead.averages.sampleNote')).toBeNull();
  });

  it('mostra la nota sul campione quando è passata', () => {
    render(<AveragesSection rows={rows} sampleNote="Solo 4 sfide disponibili" />);
    expect(screen.getByTestId('headtohead.averages.sampleNote')).toBeTruthy();
    expect(screen.getByText('Solo 4 sfide disponibili')).toBeTruthy();
  });
});
