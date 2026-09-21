import { render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { PlayerPropPanel } from '../components/PlayerPropPanel';

const player = {
  id: 10,
  name: 'H. Heggheim',
  number: 4,
  photo: null,
  row: 2,
  col: 1,
  team_id: 'H',
};

const metricProps = {
  lambdaMatch: 1.4,
  per90: 1.2,
  expMinutes: 90,
  p1plus: 0.5,
  p2plus: 0.3,
  p3plus: 0.1,
  pCard: 0.2,
  hit2plus: { hits: 3, total: 10 },
  hitCard: { hits: 2, total: 10 },
  sparkline: [1, 2, 0],
  matchupMultiplier: 1,
  sampleMatches: 10,
};

describe('PlayerPropPanel transparency', () => {
  test('la card ha sfondo trasparente', () => {
    const { getByTestId } = render(
      <PlayerPropPanel
        player={player}
        side="home"
        metric="FALLI_FATTI"
        metricProps={metricProps}
        duels={[]}
        positionGroup="DEF"
      />,
    );
    const flat = StyleSheet.flatten(getByTestId('combined-player-panel').props.style);
    expect(flat.backgroundColor).toBe('rgba(0,0,0,0)');
  });
});
