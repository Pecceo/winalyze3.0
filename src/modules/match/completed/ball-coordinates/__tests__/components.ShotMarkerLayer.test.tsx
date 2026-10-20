import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { ShotMarkerLayer, type ShotMarkerPlacement } from '../components/ShotMarkerLayer';
import type { BallCoordinateShot } from '../types';

const placement = (id: string, player: string): ShotMarkerPlacement => ({
  shot: {
    id,
    fixture_id: '1',
    team_id: '1',
    time: 12,
    shottype: 'save',
    player: { display_name: player },
  } as BallCoordinateShot,
  point: { x: 100, y: 100 },
});

describe('ShotMarkerLayer interaction', () => {
  beforeEach(() => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockImplementation(() => new Promise<boolean>(() => undefined));
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockReturnValue({ remove: jest.fn() } as unknown as ReturnType<
        typeof AccessibilityInfo.addEventListener
      >);
  });

  afterEach(() => jest.restoreAllMocks());

  it('espande una collisione, espone il dismiss e seleziona un singolo tiro', async () => {
    const onSelect = jest.fn();
    const screen = render(
      <ThemeProvider theme={baseTheme}>
        <View style={styles.canvas}>
          <ShotMarkerLayer
            width={200}
            height={200}
            markers={[placement('1', 'Uno'), placement('2', 'Due')]}
            onSelect={onSelect}
            resetKey="home:pitch"
            detailsVisible={false}
          />
        </View>
      </ThemeProvider>,
    );

    fireEvent.press(screen.getByLabelText(/2 tiri sovrapposti/i));
    await waitFor(() => expect(screen.getByTestId('shot-cluster-dismiss')).toBeTruthy());
    fireEvent.press(screen.getByLabelText(/Uno/));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));
    expect(screen.queryByTestId('shot-cluster-dismiss')).toBeNull();
  });

  it('usa un elenco accessibile quando il cluster e troppo denso per la raggiera', async () => {
    const onSelect = jest.fn();
    const markers = Array.from({ length: 9 }, (_, index) =>
      placement(String(index + 1), `Giocatore ${index + 1}`),
    );
    const screen = render(
      <ThemeProvider theme={baseTheme}>
        <View style={styles.canvas}>
          <ShotMarkerLayer
            width={200}
            height={200}
            markers={markers}
            onSelect={onSelect}
            resetKey="home:pitch"
            detailsVisible={false}
          />
        </View>
      </ThemeProvider>,
    );

    fireEvent.press(screen.getByLabelText(/9 tiri sovrapposti/i));
    await waitFor(() => expect(screen.getByTestId('shot-cluster-list')).toBeTruthy());
    fireEvent.press(screen.getByLabelText(/Giocatore 1/));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));
  });

  it('restituisce il focus al marker dopo la chiusura dei dettagli', async () => {
    const focusSpy = jest.fn();
    const onSelect = jest.fn();
    const renderLayer = (detailsVisible: boolean) => (
      <ThemeProvider theme={baseTheme}>
        <View style={styles.canvas}>
          <ShotMarkerLayer
            width={200}
            height={200}
            markers={[placement('1', 'Uno')]}
            onSelect={onSelect}
            resetKey="home:pitch"
            detailsVisible={detailsVisible}
          />
        </View>
      </ThemeProvider>
    );
    const screen = render(renderLayer(false));

    fireEvent.press(screen.getByLabelText(/Uno/), { currentTarget: { focus: focusSpy } });
    screen.rerender(renderLayer(true));
    screen.rerender(renderLayer(false));

    await waitFor(() => expect(focusSpy).toHaveBeenCalled());
  });
});

const styles = StyleSheet.create({ canvas: { height: 200, width: 200 } });
