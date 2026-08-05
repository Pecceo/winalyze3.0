// File: src/modules/match/upcoming/headtohead/__tests__/ConstantHeroCard.test.tsx
// Descrizione: Test dell'apertura della sezione costanti.
// Responsabilità: Pinnare che lo scarto sia scritto, in punti e col segno, e che il badge
// di affidabilita' compaia sempre. Erano i due valori calcolati e non renderizzati.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { ConstantHeroCard } from '../components/ConstantHeroCard';
import type { EvaluatedCandidate } from '../types/constants';

import { styleOf } from './styleTestUtils';

const candidate = (overrides: Partial<EvaluatedCandidate> = {}): EvaluatedCandidate => ({
  predicateId: 'btts',
  labelKey: 'predicates.btts',
  family: 'classic',
  sample: 6,
  hits: 5,
  weightedRate: 0.83,
  baselineRate: 0.55,
  delta: 0.28,
  admitted: true,
  label: 'clearSignal',
  ...overrides,
});

describe('<ConstantHeroCard />', () => {
  it('scrive il tasso in questa sfida con la sua etichetta', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    expect(screen.getByText('83%')).toBeTruthy();
    expect(screen.getByText('in questa sfida')).toBeTruthy();
  });

  // Il numero per cui la card esiste.
  it('scrive lo scarto in punti percentuali col segno', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    expect(screen.getByText('+28')).toBeTruthy();
    expect(screen.getByText('punti sopra la norma')).toBeTruthy();
  });

  it('cambia etichetta e segno quando lo scarto e negativo', () => {
    render(
      <ConstantHeroCard
        candidate={candidate({ weightedRate: 0.25, baselineRate: 0.44, delta: -0.19 })}
        label="Meno di 3 gialli"
      />,
    );
    expect(screen.getByText('-19')).toBeTruthy();
    expect(screen.getByText('punti sotto la norma')).toBeTruthy();
    expect(screen.queryByText('punti sopra la norma')).toBeNull();
  });

  it('dice la frazione a parole invece di mostrare una frazione nuda', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    expect(screen.getByText('Si è verificato in 5 sfide su 6')).toBeTruthy();
  });

  it('scrive la normalita sotto la tacca', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    expect(screen.getByText('55% di solito')).toBeTruthy();
  });

  // Il badge era reso solo quando baselineRate era null, cioe' mai per un candidato
  // ammesso: lo step 7 della spec originale era irraggiungibile.
  it('rende il badge di affidabilita anche con la baseline presente', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    expect(screen.getByTestId('headtohead.constant.label.btts')).toHaveTextContent('Segnale netto');
  });

  it('rende il badge da confermare quando l etichetta lo dice', () => {
    render(<ConstantHeroCard candidate={candidate({ label: 'unconfirmed' })} label="X" />);
    expect(screen.getByTestId('headtohead.constant.label.btts')).toHaveTextContent('Da confermare');
  });

  it('omette il badge quando non c e etichetta', () => {
    render(<ConstantHeroCard candidate={candidate({ label: null })} label="X" />);
    expect(screen.queryByTestId('headtohead.constant.label.btts')).toBeNull();
  });

  it('rende la barra del sorpasso con la tacca sulla baseline', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    expect(styleOf('headtohead.constant.hero.bar.tick').left).toBe('55%');
  });

  it('senza baseline omette scarto e tacca e lo dichiara', () => {
    render(
      <ConstantHeroCard
        candidate={candidate({ baselineRate: null, delta: null })}
        label="Segnano entrambe"
      />,
    );
    expect(screen.queryByTestId('headtohead.constant.hero.bar.tick')).toBeNull();
    expect(screen.queryByText('punti sopra la norma')).toBeNull();
    expect(screen.getByText('Forma recente non disponibile per il confronto')).toBeTruthy();
    // Il tasso osservato resta: e' l unico dato disponibile, non va nascosto.
    expect(screen.getByText('83%')).toBeTruthy();
  });

  it('non riempie il contenitore della card', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    const fill = styleOf('headtohead.constant.btts').backgroundColor;
    expect(fill === undefined || fill === 'rgba(0,0,0,0)').toBe(true);
  });
});
