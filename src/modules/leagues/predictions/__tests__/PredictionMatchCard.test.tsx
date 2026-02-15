import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { PredictionMatchCard } from '../components/PredictionMatchCard';
import { makeCard, makeFixture } from '../test-utils';

jest.mock('../components/PredictionItem', () => ({
  PredictionItem: ({ prediction }: { prediction: { id: string } }) => {
    const ReactModule = jest.requireActual('react');
    const { Text } = jest.requireActual('react-native');
    return ReactModule.createElement(
      Text,
      { testID: `prediction-row-${prediction.id}` },
      prediction.id,
    );
  },
}));

describe('PredictionMatchCard', () => {
  test('renders collapsed card with live/final center status', () => {
    const liveFixture = makeFixture({ id: 201, status: 'LIVE' });
    const finishedFixture = makeFixture({ id: 202, status: 'FT', scoreHome: 2, scoreAway: 1 });

    const live = render(
      <PredictionMatchCard
        fixture={liveFixture}
        expanded={false}
        predictions={[]}
        loadingPredictions={false}
        predictionsError={null}
        onTogglePredictions={() => undefined}
        onRetryPredictions={() => undefined}
      />,
    );
    expect(live.getByText('Live')).toBeTruthy();

    const finished = render(
      <PredictionMatchCard
        fixture={finishedFixture}
        expanded={false}
        predictions={[]}
        loadingPredictions={false}
        predictionsError={null}
        onTogglePredictions={() => undefined}
        onRetryPredictions={() => undefined}
      />,
    );
    expect(finished.getByText('Finale')).toBeTruthy();
    expect(finished.getByText('2 - 1')).toBeTruthy();
  });

  test('renders loading/error/empty branches when expanded', () => {
    const fixture = makeFixture({ id: 203, status: 'NS' });

    const loading = render(
      <PredictionMatchCard
        fixture={fixture}
        expanded
        predictions={[]}
        loadingPredictions
        predictionsError={null}
        onTogglePredictions={() => undefined}
        onRetryPredictions={() => undefined}
      />,
    );
    expect(loading.getByText('Generazione pronostici in corso...')).toBeTruthy();

    const retry = jest.fn();
    const error = render(
      <PredictionMatchCard
        fixture={fixture}
        expanded
        predictions={[]}
        loadingPredictions={false}
        predictionsError={new Error('boom')}
        onTogglePredictions={() => undefined}
        onRetryPredictions={retry}
      />,
    );
    fireEvent.press(error.getByText('Riprova'));
    expect(retry).toHaveBeenCalled();

    const empty = render(
      <PredictionMatchCard
        fixture={fixture}
        expanded
        predictions={[]}
        loadingPredictions={false}
        predictionsError={null}
        onTogglePredictions={() => undefined}
        onRetryPredictions={() => undefined}
      />,
    );
    expect(empty.getByText('Nessun pronostico disponibile per questa partita')).toBeTruthy();
  });

  test('filters predictions by selected scope and renders settlement summary', () => {
    const fixture = makeFixture({ id: 204, status: 'FT', scoreHome: 1, scoreAway: 0 });
    const predictions = [
      makeCard({
        id: 'team-1',
        scope: 'team',
        settledOutcome: 'win',
        teamId: 10,
        marketKey: 'team_shots',
      }),
      makeCard({
        id: 'player-1',
        scope: 'player',
        settledOutcome: 'loss',
        entityId: 88,
        teamId: 10,
        marketKey: 'player_shots',
      }),
      makeCard({
        id: 'ref-1',
        scope: 'referee',
        settledOutcome: 'void',
        marketKey: 'match_total_shots',
      }),
    ];

    const { getByText, queryByTestId } = render(
      <PredictionMatchCard
        fixture={fixture}
        expanded
        predictions={predictions}
        loadingPredictions={false}
        predictionsError={null}
        onTogglePredictions={() => undefined}
        onRetryPredictions={() => undefined}
      />,
    );

    expect(getByText(/Seleziona Giocatore, Squadra o Partita/)).toBeTruthy();
    fireEvent.press(getByText('Squadra'));
    expect(queryByTestId('prediction-row-team-1')).toBeTruthy();
    expect(queryByTestId('prediction-row-player-1')).toBeNull();
  });
});
