import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { LoadingState } from '../components/LoadingState';
import { PlayerStatsModal } from '../components/PlayerStatsModal';

jest.mock('../i18n/register', () => ({
  of: (_k: string, d: string) => d,
  registerOfficialsI18n: jest.fn(),
}));

describe('LoadingState', () => {
  it('renderizza il messaggio e il progressbar label', () => {
    const { getByText, getByLabelText } = render(<LoadingState message="Caricamento..." />);

    expect(getByLabelText('Caricamento...')).toBeTruthy();
    expect(getByText('Caricamento...')).toBeTruthy();
  });
});

describe('PlayerStatsModal', () => {
  it('renderizza stato loading', () => {
    const { getByText } = render(
      <PlayerStatsModal open loading data={null} error={null} onClose={jest.fn()} />,
    );

    expect(getByText('Caricamento statistiche...')).toBeTruthy();
  });

  it('renderizza stato errore', () => {
    const { getByText } = render(
      <PlayerStatsModal open={true} loading={false} data={null} error="x" onClose={jest.fn()} />,
    );

    expect(getByText('Si è verificato un errore')).toBeTruthy();
  });

  it('renderizza dati e gestisce chiusura', () => {
    const onClose = jest.fn();
    const { getByText } = render(
      <PlayerStatsModal
        open={true}
        loading={false}
        data={{ rating: 7.1, goals: 3, assist: 2, minutes_played: 84 }}
        error={null}
        onClose={onClose}
      />,
    );

    expect(getByText('Valutazione media')).toBeTruthy();
    expect(getByText('7.1')).toBeTruthy();
    fireEvent.press(getByText('Chiudi'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renderizza empty state quando non ci sono dati', () => {
    const { getByText } = render(
      <PlayerStatsModal open={true} loading={false} data={null} error={null} onClose={jest.fn()} />,
    );

    expect(getByText('Nessun dato disponibile')).toBeTruthy();
  });
});
