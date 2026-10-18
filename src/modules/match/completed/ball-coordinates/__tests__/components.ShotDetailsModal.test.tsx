import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { ShotDetailsModal } from '../components/ShotDetailsModal';
import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('ShotDetailsModal', () => {
  it('non renderizza quando non visibile', () => {
    const tree = renderWithTheme(
      <ShotDetailsModal visible={false} shot={null} onClose={jest.fn()} />,
    ).toJSON();
    expect(tree).toBeNull();
  });

  it('non renderizza se visibile ma senza shot', () => {
    const tree = renderWithTheme(
      <ShotDetailsModal visible={true} shot={null} onClose={jest.fn()} />,
    ).toJSON();
    expect(tree).toBeNull();
  });

  it('mostra dettagli (esito, giocatore, squadra, minuto, xG) e chiude al tap del backdrop', () => {
    const onClose = jest.fn();
    const shot: BallCoordinateShot = {
      id: '1',
      fixture_id: '10',
      team_id: '100',
      player_id: null,
      playercoordinates_x: 10,
      playercoordinates_y: 20,
      goalmouthcoordinates_x: null,
      goalmouthcoordinates_y: 50,
      goalmouthcoordinates_z: 20,
      shottype: 'goal',
      situation: 'regular',
      bodypart: 'right-foot',
      time: 12,
      xg: 0.44,
      xgot: 0.6,
      is_goal: true,
      goalmouth_location: 'low-centre',
      player: { id: 'p1', display_name: 'Mario Rossi', jersey: 9 },
      team: { id: '100', name: 'Home', logo: null },
    };

    const { getByText, getByTestId } = renderWithTheme(
      <ShotDetailsModal visible={true} shot={shot} onClose={onClose} />,
    );

    expect(getByText(new RegExp(bc('outcome.goal')))).toBeTruthy();
    expect(getByText('Mario Rossi')).toBeTruthy();
    expect(getByText(/Home/)).toBeTruthy();
    expect(getByText(/12′/)).toBeTruthy();
    expect(getByText('0.44')).toBeTruthy();

    fireEvent.press(getByTestId('backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
