// File: src/modules/match/upcoming/headtohead/__tests__/ConstantsSection.test.tsx
// Descrizione: Test della sezione delle costanti.
// Responsabilità: Verificare spiegazione, apertura con lo scarto maggiore, righe compatte,
// denominatore, stato senza candidati e soppressione sotto soglia.
// Utilizzo: Regressione sul componente ConstantsSection.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { ConstantsSection } from '../components/ConstantsSection';
import type { ConstantsResult, EvaluatedCandidate } from '../types/constants';

const homeTeam = { name: 'Real', logo: null };
const awayTeam = { name: 'Villarreal', logo: null };

const first: EvaluatedCandidate = {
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
};

const second: EvaluatedCandidate = {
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
};

const empty: ConstantsResult = {
  constants: [],
  admittedCount: 0,
  checkedCount: 14,
  suppressed: false,
};

const result: ConstantsResult = {
  constants: [first, second],
  admittedCount: 2,
  checkedCount: 14,
  suppressed: false,
};

const renderSection = (overrides: Partial<ConstantsResult> = {}) =>
  render(
    <ConstantsSection
      result={{ ...result, ...overrides }}
      homeTeam={homeTeam}
      awayTeam={awayTeam}
    />,
  );

describe('<ConstantsSection />', () => {
  it('non renderizza nulla quando la sezione è soppressa', () => {
    render(
      <ConstantsSection
        result={{ ...empty, suppressed: true }}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
      />,
    );
    expect(screen.queryByTestId('headtohead.constants')).toBeNull();
  });

  it('mostra lo stato senza andamenti netti', () => {
    render(<ConstantsSection result={empty} homeTeam={homeTeam} awayTeam={awayTeam} />);
    expect(screen.getByTestId('headtohead.constants.none')).toBeTruthy();
  });

  it('mostra il denominatore dei candidati verificati', () => {
    renderSection();
    expect(screen.getByTestId('headtohead.constants.denominator')).toBeTruthy();
    expect(screen.getByTestId('headtohead.constant.btts')).toBeTruthy();
  });

  it('mostra la spiegazione del meccanismo', () => {
    // Senza questa frase la card resta illeggibile per quanto bella sia.
    renderSection();
    expect(screen.getByTestId('headtohead.constants.explainer')).toBeTruthy();
  });

  it('dà il trattamento completo alla prima costante e le righe compatte alle altre', () => {
    renderSection();
    expect(screen.getByTestId('headtohead.constant.btts')).toBeTruthy();
    expect(screen.getByTestId('headtohead.constant.row.over_2_5')).toBeTruthy();
    // La prima non compare anche come riga compatta.
    expect(screen.queryByTestId('headtohead.constant.row.btts')).toBeNull();
  });

  it('con una sola costante rende solo l apertura', () => {
    renderSection({ constants: [first], admittedCount: 1 });
    expect(screen.getByTestId('headtohead.constant.btts')).toBeTruthy();
    expect(screen.queryByTestId('headtohead.constants.rows')).toBeNull();
  });
});
