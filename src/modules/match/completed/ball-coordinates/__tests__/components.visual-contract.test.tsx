import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { GoalView } from '../components/GoalView';
import { ShotSummaryBand } from '../components/ShotSummaryBand';
import { ShotViewToggle } from '../components/ShotViewToggle';

const wrap = (ui: React.ReactElement) => <ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>;
const summary = { shots: 10, onTarget: 4, goals: 1, xg: 1.2, xgot: 1.4 };

describe('ball coordinates visual contract', () => {
  it('mantiene trasparenti riepilogo xG e contenitore Campo/Porta', () => {
    const { getByTestId } = render(
      wrap(
        <>
          <ShotSummaryBand home={{ name: 'Casa', summary }} away={{ name: 'Trasferta', summary }} />
          <ShotViewToggle value="pitch" onChange={jest.fn()} />
        </>,
      ),
    );

    expect(StyleSheet.flatten(getByTestId('shot-summary-band').props.style)).toMatchObject({
      backgroundColor: baseTheme.colors.transparent,
    });
    expect(StyleSheet.flatten(getByTestId('shot-view-toggle').props.style)).toMatchObject({
      backgroundColor: baseTheme.colors.transparent,
    });
    expect(StyleSheet.flatten(getByTestId('shot-view-goal').props.style)).toMatchObject({
      backgroundColor: baseTheme.colors.transparent,
      borderWidth: 1,
    });
  });

  it('usa l asset realistico della porta come sfondo', () => {
    const { getByTestId } = render(
      wrap(
        <GoalView
          width={320}
          height={240}
          shots={[]}
          onSelect={jest.fn()}
          resetKey="home:goal"
          detailsVisible={false}
          testID="goal-view"
        />,
      ),
    );

    expect(getByTestId('goal-view')).toBeTruthy();
    expect(getByTestId('goal-background').props.source).toBeTruthy();
    expect(StyleSheet.flatten(getByTestId('goal-background').props.style)).toMatchObject({
      height: '100%',
      width: '100%',
    });
  });
});
