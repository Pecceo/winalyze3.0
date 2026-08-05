// File: src/modules/match/upcoming/headtohead/__tests__/ConstantIcon.test.tsx
// Descrizione: Test della mappa icona-predicato/metrica.
// Responsabilità: Pinnare che un predicato o una metrica mappati rendano l'asset giusto e che
// uno non mappato non renda nulla — nessun ripiego generico.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { GOAL_ICON } from '@/shared/assets/images';

import { ConstantIcon, MetricIcon } from '../components/ConstantIcon';

describe('<ConstantIcon />', () => {
  it('rende l asset per un predicato mappato', () => {
    render(<ConstantIcon predicateId="btts" size={20} testID="icon" />);
    expect(screen.getByTestId('icon').props.source).toBe(GOAL_ICON);
  });

  // home_win non ha un asset che lo rappresenti davvero: deve restare senza icona.
  it('non rende nulla per un predicato non mappato', () => {
    render(<ConstantIcon predicateId="home_win" size={20} testID="icon" />);
    expect(screen.queryByTestId('icon')).toBeNull();
  });
});

describe('<MetricIcon />', () => {
  it('rende l asset per una metrica mappata', () => {
    render(<MetricIcon metricId="goals_total" size={20} testID="icon" />);
    expect(screen.getByTestId('icon').props.source).toBe(GOAL_ICON);
  });

  // big_chances_for non ha un asset che lo rappresenti: deve restare senza icona.
  it('non rende nulla per una metrica non mappata', () => {
    render(<MetricIcon metricId="big_chances_for" size={20} testID="icon" />);
    expect(screen.queryByTestId('icon')).toBeNull();
  });
});
