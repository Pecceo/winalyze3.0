// File: src/modules/match/upcoming/combined-formations/__tests__/components.misc.test.tsx
// Descrizione: Smoke/interaction test per i componenti presentazionali del modulo Duelli.
// Responsabilità: LoadingState, MetricPills, RefereeCard, PlayerPropPanel, TopAngles.

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { LoadingState } from '../components/LoadingState';
import { MetricPills } from '../components/MetricPills';
import { PlayerPropPanel } from '../components/PlayerPropPanel';
import { RefereeCard } from '../components/RefereeCard';
import { TopAngles } from '../components/TopAngles';
import type { RefereeView } from '../hooks/useCombinedFormations';
import type { PlayerView } from '../types';
import type { Angle, PlayerMetricProps } from '../utils/propsModel';

describe('LoadingState', () => {
  test('renders default and custom message', () => {
    const { getByText, rerender } = render(<LoadingState />);
    expect(getByText('Caricamento duelli…')).toBeTruthy();
    rerender(<LoadingState message="Sto caricando" />);
    expect(getByText('Sto caricando')).toBeTruthy();
  });
});

describe('MetricPills', () => {
  test('renders 4 metrics and emits change', () => {
    const onChange = jest.fn();
    const { getByTestId } = render(<MetricPills active="FALLI_FATTI" onChange={onChange} />);
    for (const metric of ['falli_fatti', 'falli_subiti', 'contrasti', 'cartellino']) {
      expect(getByTestId(`combined-metric-${metric}`)).toBeTruthy();
    }
    fireEvent.press(getByTestId('combined-metric-cartellino'));
    expect(onChange).toHaveBeenCalledWith('CARTELLINO');
  });
});

describe('RefereeCard', () => {
  const referee: RefereeView = {
    name: 'M. Guida',
    imagePath: null,
    matchesCount: 14,
    yellowsPerMatch: 5.1,
    foulsPerMatch: 26.4,
    severity: 'strict',
    foulsMultiplier: 1.08,
    cardsMultiplier: 1.24,
  };

  test('renders name, means and severity tag; null-safe', () => {
    const { getByText, queryByTestId, rerender } = render(<RefereeCard referee={referee} />);
    expect(getByText('M. Guida')).toBeTruthy();
    expect(getByText('5.1')).toBeTruthy();
    expect(getByText('gialli/partita')).toBeTruthy();
    expect(getByText('26.4')).toBeTruthy();
    expect(getByText('falli/partita')).toBeTruthy();
    expect(getByText('Severo')).toBeTruthy();

    rerender(<RefereeCard referee={null} />);
    expect(queryByTestId('combined-referee-card')).toBeNull();
  });
});

const basePlayer: PlayerView = {
  id: 23,
  name: 'Nicolo Barella',
  number: '23',
  photo: null,
  row: 3,
  col: 2,
  team_id: 'H',
};

const baseProps: PlayerMetricProps = {
  lambdaMatch: 1.9,
  per90: 1.6,
  expMinutes: 84,
  p1plus: 0.85,
  p2plus: 0.56,
  p3plus: 0.29,
  pCard: 0.24,
  hit2plus: { hits: 7, total: 10 },
  hitCard: { hits: 2, total: 10 },
  sparkline: [2, 1, 3, 0, 2, 2, 1, 2, 0, 2],
  matchupMultiplier: 1.06,
  sampleMatches: 10,
};

describe('PlayerPropPanel', () => {
  test('renders headline, probability pills, hit rate and duels', () => {
    const { getByText, getByTestId } = render(
      <PlayerPropPanel
        player={basePlayer}
        side="home"
        metric="FALLI_FATTI"
        metricProps={baseProps}
        duels={[
          {
            player: { ...basePlayer, id: 10, name: 'Rafael Leao', team_id: 'A' },
            pressure90: 2.4,
          },
        ]}
        positionGroup="MID"
      />,
    );
    expect(getByTestId('combined-player-panel')).toBeTruthy();
    expect(getByText('N. Barella')).toBeTruthy();
    expect(getByText('1.9')).toBeTruthy();
    expect(getByText('85%')).toBeTruthy();
    expect(getByText('56%')).toBeTruthy();
    expect(getByText(/7\/10 con 2\+/)).toBeTruthy();
    expect(getByText('R. Leao')).toBeTruthy();
    expect(getByText(/2\.4 subiti\/90/)).toBeTruthy();
  });

  test('card metric shows single probability', () => {
    const { getByText, queryByText } = render(
      <PlayerPropPanel
        player={basePlayer}
        side="away"
        metric="CARTELLINO"
        metricProps={{ ...baseProps, sparkline: [1, 0, 0, 1, 0, 0, 0, 0, 0, 0] }}
        duels={[]}
        positionGroup="DEF"
      />,
    );
    expect(getByText('24%')).toBeTruthy();
    expect(queryByText('56%')).toBeNull();
    expect(getByText(/2\/10 con giallo/)).toBeTruthy();
  });
});

describe('TopAngles', () => {
  const angles: Angle[] = [
    {
      id: 'card-1',
      kind: 'card',
      playerId: '1',
      playerName: 'Federico Gallo',
      side: 'home',
      probability: 0.31,
      reasons: [
        { kind: 'per90', metric: 'FALLI_FATTI', value: 2.3 },
        { kind: 'referee', yellowsPerMatch: 5.1 },
      ],
    },
    {
      id: 'fouls-2',
      kind: 'fouls_over',
      playerId: '2',
      playerName: 'Nicolo Barella',
      side: 'home',
      probability: 0.56,
      reasons: [{ kind: 'hitrate', metric: 'FALLI_FATTI', hits: 7, total: 10, threshold: 2 }],
    },
  ];

  test('renders ranked angles and selects player on tap', () => {
    const onAnglePress = jest.fn();
    const { getByText, getByTestId } = render(
      <TopAngles angles={angles} statsReady onAnglePress={onAnglePress} />,
    );
    expect(getByText('I migliori spunti del match')).toBeTruthy();
    expect(getByText(/F\. Gallo — candidato al giallo/)).toBeTruthy();
    expect(getByText('31%')).toBeTruthy();
    expect(getByText(/7\/10 ultime con 2\+/)).toBeTruthy();

    fireEvent.press(getByTestId('combined-angle-fouls-2'));
    expect(onAnglePress).toHaveBeenCalledWith('2');
  });

  test('renders empty and loading states', () => {
    const { getByText, rerender } = render(<TopAngles angles={[]} statsReady />);
    expect(getByText('Nessuno spunto rilevante per questo match')).toBeTruthy();
    rerender(<TopAngles angles={[]} statsReady={false} />);
    expect(getByText('Calcolo degli spunti in corso…')).toBeTruthy();
  });
});
