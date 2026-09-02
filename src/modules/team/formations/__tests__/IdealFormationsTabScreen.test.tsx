import { ThemeProvider } from '@shopify/restyle';
import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { isTeamFormationsEnabled } from '@/core/flags';
import { baseTheme } from '@/core/theme/theme';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/flags', () => ({ isTeamFormationsEnabled: jest.fn(() => true) }));
jest.mock('../hooks/useIdealFormation', () => ({ useIdealFormation: jest.fn() }));

import { useIdealFormation } from '../hooks/useIdealFormation';
import { IdealFormationsTabScreen } from '../screens/IdealFormationsTabScreen';

describe('IdealFormationsTabScreen', () => {
  beforeEach(() => {
    (useIdealFormation as unknown as jest.Mock).mockReset();
    (isTeamFormationsEnabled as unknown as jest.Mock).mockReset().mockReturnValue(true);
  });

  test('shows loading state (no crash)', () => {
    (useIdealFormation as unknown as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: jest.fn(),
    });
    render(
      <ThemeProvider theme={baseTheme}>
        <IdealFormationsTabScreen teamId={1} />
      </ThemeProvider>,
    );
  });

  test('shows empty state', () => {
    (useIdealFormation as unknown as jest.Mock).mockReturnValue({
      data: { players: [], formation: '' },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    render(
      <ThemeProvider theme={baseTheme}>
        <IdealFormationsTabScreen teamId={1} />
      </ThemeProvider>,
    );
    expect(screen.getByText(/Formazione non disponibile/i)).toBeTruthy();
  });

  test('shows error state', () => {
    (useIdealFormation as unknown as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: jest.fn(),
    });
    render(
      <ThemeProvider theme={baseTheme}>
        <IdealFormationsTabScreen teamId={1} />
      </ThemeProvider>,
    );
    expect(screen.getByText(/Errore nel caricamento/i)).toBeTruthy();
  });

  test('shows success state', () => {
    (useIdealFormation as unknown as jest.Mock).mockReturnValue({
      data: {
        players: [
          { id: 10, name: 'GK', number: 1, photo: null, row: 1, col: 1, team_id: 1 },
          { id: 11, name: 'DF1', number: 3, photo: null, row: 2, col: 1, team_id: 1 },
        ],
        formation: '1',
        sampleMatches: 3,
      },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    render(
      <ThemeProvider theme={baseTheme}>
        <IdealFormationsTabScreen teamId={1} />
      </ThemeProvider>,
    );
    expect(screen.getByText(/Formazione Ideale/i)).toBeTruthy();
    expect(screen.getByText(/GK/i)).toBeTruthy();
    expect(screen.getByText(/DF1/i)).toBeTruthy();
    expect(screen.queryByText('POR')).toBeNull();
    expect(screen.queryByText('DIF')).toBeNull();
  });

  test('gates an otherwise populated formation below three final fixtures', () => {
    (useIdealFormation as unknown as jest.Mock).mockReturnValue({
      data: {
        players: [{ id: 10, name: 'GK', number: 1, photo: null, row: 1, col: 1, team_id: 1 }],
        formation: '1',
        sampleMatches: 2,
      },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    render(
      <ThemeProvider theme={baseTheme}>
        <IdealFormationsTabScreen teamId={1} />
      </ThemeProvider>,
    );

    expect(screen.getByText(/almeno 3 partite giocate/i)).toBeTruthy();
    expect(screen.queryByText('GK')).toBeNull();
  });

  test('shows empty when feature flag disabled', () => {
    (isTeamFormationsEnabled as unknown as jest.Mock).mockReturnValue(false);
    (useIdealFormation as unknown as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: jest.fn(),
    });
    render(
      <ThemeProvider theme={baseTheme}>
        <IdealFormationsTabScreen teamId={1} />
      </ThemeProvider>,
    );
    expect(screen.getByText(/Formazione non disponibile/i)).toBeTruthy();
  });
});
