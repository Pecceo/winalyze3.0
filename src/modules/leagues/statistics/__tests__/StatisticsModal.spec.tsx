import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
// Snapshot renderer non necessario

import { baseTheme } from '@/core/theme/theme';

import { StatisticsModal } from '../components/StatisticsModal';

const data = [
  {
    id: '1',
    value: 5,
    name: 'A',
    display_name: 'A',
    country_id: null,
    photo: 'x',
    team_name: 'T',
    team_logo: 't',
  },
  {
    id: '2',
    value: 4,
    name: 'B',
    display_name: 'B',
    country_id: null,
    photo: 'x',
    team_name: 'T',
    team_logo: 't',
  },
];

describe('StatisticsModal', () => {
  it('renders and triggers close', () => {
    const onClose = jest.fn();
    const onNav = jest.fn();
    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsModal
          visible
          title="Gol"
          data={data}
          format={(v) => String(v)}
          onClose={onClose}
          onNavigatePlayer={onNav}
        />
      </ThemeProvider>,
    );
    expect(screen.getByText('Gol - Top 20')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Chiudi'));
    fireEvent.press(screen.getByText('5'));
    expect(onClose).toHaveBeenCalled();
    expect(onNav).toHaveBeenCalled();
  });

  it('renders content without snapshot', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsModal
          visible
          title="Gol"
          data={data}
          format={(v) => String(v)}
          onClose={jest.fn()}
          onNavigatePlayer={jest.fn()}
        />
      </ThemeProvider>,
    );
    expect(screen.getByText('Gol - Top 20')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
  });
});
