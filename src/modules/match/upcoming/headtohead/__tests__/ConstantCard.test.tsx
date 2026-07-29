// File: src/modules/match/upcoming/headtohead/__tests__/ConstantCard.test.tsx
// Descrizione: Test della card di una singola costante.
// Responsabilità: Verificare frazione, percentuali, barra baseline ed etichetta di affidabilità.
// Utilizzo: Regressione sul componente ConstantCard.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { ConstantCard } from '../components/ConstantCard';
import type { EvaluatedCandidate } from '../types/constants';

const candidate: EvaluatedCandidate = {
  predicateId: 'home_scores_2plus',
  labelKey: 'predicates.homeScores2Plus',
  family: 'classic',
  sample: 6,
  hits: 6,
  weightedRate: 1,
  baselineRate: 0.8,
  delta: 0.2,
  admitted: true,
  label: 'unconfirmed',
};

describe('<ConstantCard />', () => {
  it('mostra la frazione grezza e la percentuale pesata', () => {
    render(<ConstantCard candidate={candidate} label="Real segna 2+" />);
    expect(screen.getByTestId('headtohead.constant.home_scores_2plus')).toBeTruthy();
    expect(screen.getByText('6/6')).toBeTruthy();
    expect(screen.getByText('100%')).toBeTruthy();
  });

  it('mostra la baseline arrotondata', () => {
    render(<ConstantCard candidate={candidate} label="Real segna 2+" />);
    expect(screen.getByTestId('headtohead.constant.baseline.home_scores_2plus')).toBeTruthy();
  });

  it('omette la barra baseline quando manca il riferimento', () => {
    render(
      <ConstantCard
        candidate={{ ...candidate, baselineRate: null, delta: null }}
        label="Real segna 2+"
      />,
    );
    expect(screen.queryByTestId('headtohead.constant.baseline.home_scores_2plus')).toBeNull();
  });

  it('mostra il badge "segnale netto" quando la label è clearSignal', () => {
    render(
      <ConstantCard candidate={{ ...candidate, label: 'clearSignal' }} label="Real segna 2+" />,
    );
    expect(screen.getByTestId('headtohead.constant.label.home_scores_2plus')).toBeTruthy();
    expect(screen.getByText('Segnale netto')).toBeTruthy();
  });

  it('mostra il badge "da confermare" quando la label è unconfirmed', () => {
    render(
      <ConstantCard candidate={{ ...candidate, label: 'unconfirmed' }} label="Real segna 2+" />,
    );
    expect(screen.getByTestId('headtohead.constant.label.home_scores_2plus')).toBeTruthy();
    expect(screen.getByText('Da confermare')).toBeTruthy();
  });

  it('non mostra alcun badge quando la label è null', () => {
    render(<ConstantCard candidate={{ ...candidate, label: null }} label="Real segna 2+" />);
    expect(screen.queryByTestId('headtohead.constant.label.home_scores_2plus')).toBeNull();
  });
});
