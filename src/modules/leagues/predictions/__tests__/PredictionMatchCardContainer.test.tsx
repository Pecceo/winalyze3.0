import { render } from '@testing-library/react-native';
import React from 'react';

import { PredictionMatchCardContainer } from '../components/PredictionMatchCardContainer';
import { useFixturePredictions } from '../hooks/useFixturePredictions';
import { makeCard, makeFixture } from '../test-utils';

jest.mock('../hooks/useFixturePredictions', () => ({
  useFixturePredictions: jest.fn(),
}));
jest.mock('../components/PredictionMatchCard', () => ({
  PredictionMatchCard: (props: Record<string, unknown>) => {
    const ReactModule = jest.requireActual('react');
    const { Text } = jest.requireActual('react-native');
    return ReactModule.createElement(
      Text,
      { testID: 'prediction-match-card-props' },
      JSON.stringify(props),
    );
  },
}));

describe('PredictionMatchCardContainer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('autoloads when expanded and forwards hook state', () => {
    (useFixturePredictions as jest.Mock).mockReturnValue({
      data: [makeCard({ id: 'x' })],
      isLoading: false,
      isFetching: true,
      error: null,
      refetch: jest.fn(),
    });

    const fixture = makeFixture({ status: 'NS', id: 90 });
    const { getByTestId } = render(
      <PredictionMatchCardContainer fixture={fixture} expanded onToggle={() => undefined} />,
    );

    expect(useFixturePredictions).toHaveBeenCalledWith(fixture, true);
    expect(getByTestId('prediction-match-card-props')).toBeTruthy();
  });

  test('autoloads final fixtures even when collapsed', () => {
    (useFixturePredictions as jest.Mock).mockReturnValue({
      data: [],
      isLoading: true,
      isFetching: false,
      error: new Error('boom'),
      refetch: jest.fn(),
    });

    const fixture = makeFixture({ status: 'FT', id: 91 });
    render(
      <PredictionMatchCardContainer
        fixture={fixture}
        expanded={false}
        onToggle={() => undefined}
      />,
    );
    expect(useFixturePredictions).toHaveBeenCalledWith(fixture, true);
  });
});
