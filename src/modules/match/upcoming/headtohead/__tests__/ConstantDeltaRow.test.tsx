// File: src/modules/match/upcoming/headtohead/__tests__/ConstantDeltaRow.test.tsx
// Descrizione: Test della riga compatta di un andamento secondario.
// Responsabilità: Pinnare scarto, frazione e assenza di riempimento.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { ConstantDeltaRow } from '../components/ConstantDeltaRow';
import type { EvaluatedCandidate } from '../types/constants';

const candidate = (overrides: Partial<EvaluatedCandidate> = {}): EvaluatedCandidate => ({
  predicateId: 'over_2_5',
  labelKey: 'predicates.over25',
  family: 'classic',
  sample: 6,
  hits: 5,
  weightedRate: 0.8,
  baselineRate: 0.58,
  delta: 0.22,
  admitted: true,
  label: null,
  ...overrides,
});

describe('<ConstantDeltaRow />', () => {
  it('mostra etichetta, frazione e scarto in punti', () => {
    render(<ConstantDeltaRow candidate={candidate()} label="Over 2.5" />);
    expect(screen.getByText('Over 2.5')).toBeTruthy();
    expect(screen.getByText('5/6')).toBeTruthy();
    expect(screen.getByText('+22')).toBeTruthy();
  });

  it('rende la barra divergente', () => {
    render(<ConstantDeltaRow candidate={candidate()} label="Over 2.5" />);
    expect(screen.getByTestId('headtohead.constant.delta.over_2_5.fill')).toBeTruthy();
  });

  it('senza scarto omette barra e numero ma tiene etichetta e frazione', () => {
    render(
      <ConstantDeltaRow
        candidate={candidate({ baselineRate: null, delta: null })}
        label="Over 2.5"
      />,
    );
    expect(screen.queryByTestId('headtohead.constant.delta.over_2_5')).toBeNull();
    expect(screen.getByText('5/6')).toBeTruthy();
    expect(screen.getByText('Over 2.5')).toBeTruthy();
  });

  it('legge la riga per intero all accessibilita', () => {
    render(<ConstantDeltaRow candidate={candidate()} label="Over 2.5" />);
    const row = screen.getByTestId('headtohead.constant.row.over_2_5');
    expect(String(row.props.accessibilityLabel)).toContain('Over 2.5');
    expect(String(row.props.accessibilityLabel)).toContain('+22');
  });
});
