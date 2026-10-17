import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { useShotDetails } from '../hooks/useShotDetails';
import type { BallCoordinateShot } from '../types';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

const { track } = jest.requireMock('@/core/analytics');

function HookConsumer(props: { fixtureId: string | number; shot: BallCoordinateShot }) {
  const details = useShotDetails(props.fixtureId);
  return (
    <>
      <Text testID="visible">{details.visible ? '1' : '0'}</Text>
      <Text testID="hasShot">{details.shot ? '1' : '0'}</Text>
      <Text testID="open" onPress={() => details.open(props.shot)}>
        open
      </Text>
      <Text testID="close" onPress={() => details.close()}>
        close
      </Text>
      <Text testID="outcome">{details.enriched?.labels.outcome ?? ''}</Text>
      <Text testID="color">{details.enriched?.color ?? ''}</Text>
    </>
  );
}

const wrap = (ui: React.ReactElement) => <ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>;
function renderWithTheme(ui: React.ReactElement) {
  return render(wrap(ui));
}

const makeShot = (over: Partial<BallCoordinateShot>): BallCoordinateShot =>
  ({
    id: '999',
    fixture_id: '123',
    team_id: '100',
    playercoordinates_x: null,
    playercoordinates_y: null,
    goalmouthcoordinates_x: null,
    goalmouthcoordinates_y: null,
    goalmouthcoordinates_z: null,
    shottype: 'goal',
    situation: null,
    bodypart: null,
    time: 12,
    ...over,
  }) as BallCoordinateShot;

describe('useShotDetails (integration-light)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('open imposta stato e arricchisce i dati, close traccia e resetta', () => {
    const shot = makeShot({ id: '999', fixture_id: '123', shottype: 'GOAL' });
    const { getByTestId } = renderWithTheme(<HookConsumer fixtureId={123} shot={shot} />);

    expect(getByTestId('visible').props.children).toBe('0');

    fireEvent.press(getByTestId('open'));

    expect(getByTestId('visible').props.children).toBe('1');
    expect(getByTestId('hasShot').props.children).toBe('1');
    expect(getByTestId('outcome').props.children).not.toBe('');
    expect(getByTestId('color').props.children).not.toBe('');

    fireEvent.press(getByTestId('close'));
    expect(getByTestId('visible').props.children).toBe('0');
    expect(getByTestId('hasShot').props.children).toBe('0');

    expect(track).toHaveBeenCalledWith(
      'Match.Completed.BallCoordinates.Modal.Opened',
      expect.objectContaining({ fixtureId: '123', shotId: '999' }),
    );
    expect(track).toHaveBeenCalledWith(
      'Match.Completed.BallCoordinates.Modal.Closed',
      expect.objectContaining({ fixtureId: '123', shotId: '999' }),
    );
  });

  it('non traccia close se non c’è alcun tiro selezionato', () => {
    const shot = makeShot({ id: '1', fixture_id: '55' });
    const { getByTestId } = renderWithTheme(<HookConsumer fixtureId={55} shot={shot} />);

    fireEvent.press(getByTestId('close'));
    expect(track).not.toHaveBeenCalled();
  });

  it('resetta lo stato quando cambia fixtureId', () => {
    const shot = makeShot({ id: '2', fixture_id: '10', shottype: 'miss' });
    const { getByTestId, rerender } = renderWithTheme(<HookConsumer fixtureId={10} shot={shot} />);

    fireEvent.press(getByTestId('open'));
    expect(getByTestId('visible').props.children).toBe('1');

    rerender(wrap(<HookConsumer fixtureId={11} shot={shot} />));

    expect(getByTestId('visible').props.children).toBe('0');
    expect(getByTestId('hasShot').props.children).toBe('0');
  });
});
