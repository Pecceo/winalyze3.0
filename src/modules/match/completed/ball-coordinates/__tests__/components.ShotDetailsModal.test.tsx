import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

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

    const { getAllByTestId, getByText, getByTestId } = renderWithTheme(
      <ShotDetailsModal visible={true} shot={shot} onClose={onClose} />,
    );

    expect(getByText(new RegExp(bc('outcome.goal')))).toBeTruthy();
    expect(getByText('Mario Rossi')).toBeTruthy();
    expect(getByText(/Home/)).toBeTruthy();
    expect(getByText(/12′/)).toBeTruthy();
    expect(getByText('0.44')).toBeTruthy();
    expect(getByTestId('shot-details-header')).toBeTruthy();
    expect(getByTestId('shot-details-player')).toHaveTextContent('Mario Rossi');
    expect(getByTestId('shot-details-outcome-badge')).toBeTruthy();
    expect(StyleSheet.flatten(getByTestId('shot-details-outcome-badge').props.style)).toMatchObject(
      {
        backgroundColor: 'rgba(5,11,21,0.48)',
        borderColor: 'rgba(169,190,220,0.16)',
        borderWidth: 1,
      },
    );
    expect(getByTestId('shot-details-goal-preview')).toBeTruthy();
    expect(getByTestId('shot-details-goal')).toBeTruthy();
    expect(getByTestId('goal-background')).toBeTruthy();
    expect(getByTestId('shot-details-border').props.colors).toEqual([
      'rgba(184,204,232,0.62)',
      'rgba(125,158,203,0.34)',
      'rgba(74,119,184,0.55)',
      'rgba(122,151,190,0.16)',
    ]);
    expect(getByTestId('shot-details-surface').props.colors).toEqual([
      'rgba(18,26,42,0.985)',
      'rgba(16,24,39,0.990)',
      'rgba(13,21,35,0.992)',
      'rgba(9,17,30,0.994)',
    ]);
    expect(getByTestId('shot-details-glint').props.colors).toEqual([
      'rgba(238,245,255,0.045)',
      'rgba(155,184,222,0.012)',
      'rgba(13,21,35,0)',
    ]);
    expect(getByTestId('shot-details-satin')).toBeTruthy();
    expect(StyleSheet.flatten(getByTestId('backdrop').props.style)).toMatchObject({
      backgroundColor: 'rgba(0,0,12,0.65)',
    });
    getAllByTestId('shot-details-stat-cell').forEach((cell) => {
      expect(StyleSheet.flatten(cell.props.style)).toMatchObject({
        backgroundColor: '#0B1220',
        borderColor: 'rgba(135,165,205,0.14)',
        borderRadius: 14,
        borderWidth: 1,
      });
    });
    const goalStyle = StyleSheet.flatten(getByTestId('shot-details-goal').props.style);
    expect(goalStyle.width / goalStyle.height).toBeCloseTo(4 / 3, 2);

    fireEvent.press(getByTestId('backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('mostra i valori null come non disponibili, senza convertirli in zero', () => {
    const shot = {
      id: '2',
      fixture_id: '10',
      team_id: '100',
      playercoordinates_x: null,
      playercoordinates_y: null,
      goalmouthcoordinates_x: null,
      goalmouthcoordinates_y: null,
      goalmouthcoordinates_z: null,
      xg: null,
      xgot: null,
      time: null,
    } as BallCoordinateShot;
    const { getAllByText } = renderWithTheme(
      <ShotDetailsModal visible shot={shot} onClose={jest.fn()} />,
    );
    expect(getAllByText('—')).toHaveLength(2);
    expect(getAllByText(bc('unknown', 'Dato non disponibile')).length).toBeGreaterThan(0);
  });
});
