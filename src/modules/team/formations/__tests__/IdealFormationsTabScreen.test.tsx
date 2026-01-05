import { render, screen } from '@testing-library/react-native';
import React from 'react';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/flags', () => ({ isTeamFormationsEnabled: jest.fn(() => true) }));
jest.mock('../hooks/useIdealFormation', () => ({ useIdealFormation: jest.fn() }));

import { isTeamFormationsEnabled } from '@/core/flags';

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
    render(<IdealFormationsTabScreen teamId={1} />);
  });

  test('shows empty state', () => {
    (useIdealFormation as unknown as jest.Mock).mockReturnValue({
      data: { players: [], formation: '' },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    render(<IdealFormationsTabScreen teamId={1} />);
    expect(screen.getByText(/Formazione non disponibile/i)).toBeTruthy();
  });

  test('shows error state', () => {
    (useIdealFormation as unknown as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: jest.fn(),
    });
    render(<IdealFormationsTabScreen teamId={1} />);
    expect(screen.getByText(/Errore nel caricamento/i)).toBeTruthy();
  });

  test('shows success state', () => {
    (useIdealFormation as unknown as jest.Mock).mockReturnValue({
      data: {
        players: [
          { id: 10, name: 'GK', number: 1, photo: null, row: 0, col: 0, team_id: 1 },
          { id: 11, name: 'DF1', number: 3, photo: null, row: 1, col: 0, team_id: 1 },
        ],
        formation: '1',
      },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    render(<IdealFormationsTabScreen teamId={1} />);
    expect(screen.getByText(/Formazione Ideale/i)).toBeTruthy();
    expect(screen.getByText(/GK/i)).toBeTruthy();
    expect(screen.getByText(/DF1/i)).toBeTruthy();
  });

  test('shows empty when feature flag disabled', () => {
    (isTeamFormationsEnabled as unknown as jest.Mock).mockReturnValue(false);
    (useIdealFormation as unknown as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: jest.fn(),
    });
    render(<IdealFormationsTabScreen teamId={1} />);
    expect(screen.getByText(/Formazione non disponibile/i)).toBeTruthy();
  });
});
