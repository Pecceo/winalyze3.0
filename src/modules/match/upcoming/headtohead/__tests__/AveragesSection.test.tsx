// File: src/modules/match/upcoming/headtohead/__tests__/AveragesSection.test.tsx
// Descrizione: Test della sezione delle medie a confronto.
// Responsabilità: Verificare intestazione delle colonne, righe con e senza baseline, scarto
// con segno e barra divergente in scala relativa, etichetta di accessibilità e nota sul campione.
// Utilizzo: Regressione sul componente AveragesSection.

import { render, screen, within } from '@testing-library/react-native';
import React from 'react';

import { AveragesSection, type AverageRow } from '../components/AveragesSection';

import { styleOf } from './styleTestUtils';

const rows: AverageRow[] = [
  {
    id: 'goals_total',
    label: 'Gol totali',
    value: '3.20',
    baseline: '2.40',
    delta: '+0.80',
    deltaValue: 0.8,
  },
  {
    id: 'corners_total',
    label: "Calci d'angolo",
    value: '9.1',
    baseline: '10.4',
    delta: '-1.3',
    deltaValue: -1.3,
  },
  {
    id: 'big_chances_for',
    label: 'Grandi occasioni',
    value: '2.1',
    baseline: null,
    delta: null,
    deltaValue: null,
  },
];

describe('<AveragesSection />', () => {
  it('non renderizza nulla senza righe', () => {
    render(<AveragesSection rows={[]} />);
    expect(screen.queryByTestId('headtohead.averages')).toBeNull();
  });

  it('mostra le righe, con baseline quando presente e senza quando assente', () => {
    render(<AveragesSection rows={rows} />);
    expect(screen.getByTestId('headtohead.average.goals_total')).toBeTruthy();
    expect(screen.getByText('2.40')).toBeTruthy();
    expect(screen.getByTestId('headtohead.average.big_chances_for')).toBeTruthy();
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

  it('nomina le colonne, che e il punto di tutta la card', () => {
    render(<AveragesSection rows={rows} />);
    expect(screen.getByText('in questa sfida')).toBeTruthy();
    expect(screen.getByText('di solito')).toBeTruthy();
    expect(screen.getByText('differenza')).toBeTruthy();
  });

  it('mostra lo scarto di ogni riga col segno', () => {
    render(<AveragesSection rows={rows} />);
    expect(screen.getByText('+0.80')).toBeTruthy();
    expect(screen.getByText('-1.3')).toBeTruthy();
  });

  it('rende la barra divergente per le righe con scarto', () => {
    render(<AveragesSection rows={rows} />);
    expect(screen.getByTestId('headtohead.average.delta.goals_total.fill')).toBeTruthy();
  });

  // Il fondo scala e' relativo alle righe visibili: le metriche hanno unita' diverse
  // e non esiste un fondo scala assoluto sensato. Lo scarto piu' grande riempie tutto.
  it('scala le barre sullo scarto piu grande fra le righe', () => {
    render(<AveragesSection rows={rows} />);
    const widthOf = (id: string) => styleOf(`headtohead.average.delta.${id}.fill`).width;
    // |−1.3| e' il massimo: riempie tutto. |+0.80| e' circa il 62%.
    expect(widthOf('corners_total')).toBe('100%');
    expect(widthOf('goals_total')).toBe('62%');
  });

  it('senza baseline mostra solo il valore e un tratto nella colonna differenza', () => {
    render(<AveragesSection rows={rows} />);
    const row = screen.getByTestId('headtohead.average.big_chances_for');
    expect(within(row).getByText('2.1')).toBeTruthy();
    expect(within(row).getByText('—')).toBeTruthy();
    expect(screen.queryByTestId('headtohead.average.delta.big_chances_for')).toBeNull();
  });

  it('legge la riga per intero all accessibilita', () => {
    render(<AveragesSection rows={rows} />);
    const row = screen.getByTestId('headtohead.average.goals_total');
    const label = String(row.props.accessibilityLabel);
    expect(label).toContain('Gol totali');
    expect(label).toContain('3.20');
    expect(label).toContain('2.40');
    expect(label).toContain('+0.80');
  });

  it('non riempie il contenitore', () => {
    render(<AveragesSection rows={rows} />);
    const fill = styleOf('headtohead.averages.table').backgroundColor;
    expect(fill === undefined || fill === 'rgba(0,0,0,0)').toBe(true);
  });
});
