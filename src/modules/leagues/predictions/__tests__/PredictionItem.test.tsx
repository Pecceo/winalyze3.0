import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { PredictionItem } from '../components/PredictionItem';
import { makeCard } from '../test-utils';

describe('PredictionItem', () => {
  test('toggles expanded details, hides subtitle copy and limits reasons to first four', () => {
    const prediction = makeCard({
      id: 'item-1',
      title: 'Team Over 9.5',
      subtitle: 'Subtitle text',
      reasons: ['r1', 'r2', 'r3', 'r4', 'r5'],
    });

    const { getByTestId, queryByText, getByText } = render(
      <PredictionItem prediction={prediction} />,
    );

    expect(queryByText('Subtitle text')).toBeNull();
    fireEvent.press(getByTestId('prediction-item-toggle-item-1'));

    expect(queryByText('Subtitle text')).toBeNull();
    expect(getByText('r1')).toBeTruthy();
    expect(getByText('r4')).toBeTruthy();
    expect(queryByText('r5')).toBeNull();
  });

  test('shows outcome badge in title when settled and supports media props', () => {
    const prediction = makeCard({
      id: 'item-2',
      title: 'Player Shots',
      settledOutcome: 'win',
      reasons: ['reason'],
    });
    const { getByText, getByTestId } = render(
      <PredictionItem
        prediction={prediction}
        teamLogoUri="https://logo.png"
        playerImageUri="https://p.png"
      />,
    );

    fireEvent.press(getByTestId('prediction-item-toggle-item-2'));
    expect(getByText(/Player Shots/)).toBeTruthy();
  });
});
