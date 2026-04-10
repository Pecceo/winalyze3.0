import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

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
  it('renders and triggers close/navigation actions', () => {
    const onClose = jest.fn();
    const onNavigatePlayer = jest.fn();
    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsModal
          visible
          title="Gol"
          data={data}
          format={(v) => String(v)}
          onClose={onClose}
          onNavigatePlayer={onNavigatePlayer}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Gol - Top 20')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Chiudi'));
    fireEvent.press(screen.getByText('A'));
    expect(onClose).toHaveBeenCalled();
    expect(onNavigatePlayer).toHaveBeenCalledWith('1');
  });

  it('does not emit duplicate key warnings when rows share the same player id', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const duplicateData: typeof data = [
      {
        id: '129968',
        value: 89,
        name: 'A',
        display_name: 'A',
        country_id: null,
        photo: 'x',
        team_name: 'Lazio',
        team_logo: 't',
      },
      {
        id: '129968',
        value: 89,
        name: 'A',
        display_name: 'A',
        country_id: null,
        photo: 'x',
        team_name: 'Lazio',
        team_logo: 't',
      },
    ];

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsModal
          visible
          title="Minuti"
          data={duplicateData}
          format={(v) => String(v)}
          onClose={jest.fn()}
          onNavigatePlayer={jest.fn()}
        />
      </ThemeProvider>,
    );

    const hasDuplicateKeyWarning = consoleError.mock.calls.some((call) =>
      call.some((value) => String(value).includes('same key')),
    );
    expect(hasDuplicateKeyWarning).toBe(false);
    consoleError.mockRestore();
  });
});
