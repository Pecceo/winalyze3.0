// File: src/modules/match/upcoming/headtohead/__tests__/ConstantsSection.test.tsx
// Descrizione: Test della sezione delle costanti.
// Responsabilità: Verificare denominatore, stato senza candidati e soppressione sotto soglia.
// Utilizzo: Regressione sul componente ConstantsSection.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { ConstantsSection } from '../components/ConstantsSection';
import type { ConstantsResult } from '../types/constants';

const empty: ConstantsResult = {
  constants: [],
  admittedCount: 0,
  checkedCount: 14,
  suppressed: false,
};

describe('<ConstantsSection />', () => {
  it('non renderizza nulla quando la sezione è soppressa', () => {
    render(
      <ConstantsSection
        result={{ ...empty, suppressed: true }}
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
      />,
    );
    expect(screen.queryByTestId('headtohead.constants')).toBeNull();
  });

  it('mostra lo stato senza andamenti netti', () => {
    render(
      <ConstantsSection
        result={empty}
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
      />,
    );
    expect(screen.getByTestId('headtohead.constants.none')).toBeTruthy();
  });

  it('mostra il denominatore dei candidati verificati', () => {
    const result: ConstantsResult = {
      ...empty,
      admittedCount: 1,
      constants: [
        {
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
        },
      ],
    };
    render(
      <ConstantsSection
        result={result}
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
      />,
    );
    expect(screen.getByTestId('headtohead.constants.denominator')).toBeTruthy();
    expect(screen.getByTestId('headtohead.constant.home_scores_2plus')).toBeTruthy();
  });
});
