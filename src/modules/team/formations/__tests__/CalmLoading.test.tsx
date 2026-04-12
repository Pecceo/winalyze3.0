/* eslint-disable import/order */
import React from 'react';
import { render } from '@testing-library/react-native';
import { act } from 'react-test-renderer';
import { ThemeProvider } from '@shopify/restyle';

jest.useFakeTimers();

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/flags', () => ({ isTeamFormationsEnabled: jest.fn(() => true) }));
jest.mock('../hooks/useIdealFormation', () => ({ useIdealFormation: jest.fn() }));

import { baseTheme } from '@/core/theme/theme';

import { useIdealFormation } from '../hooks/useIdealFormation';
import { IdealFormationsTabScreen } from '../screens/IdealFormationsTabScreen';

// Test micro: verifica che lo skeleton non appaia prima dei 200ms (calm loading)
describe('Calm loading debounce', () => {
  beforeEach(() => {
    (useIdealFormation as unknown as jest.Mock).mockReset();
  });

  test('non mostra Skeleton prima di 200ms', () => {
    (useIdealFormation as unknown as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: jest.fn(),
    });
    const { toJSON } = render(
      <ThemeProvider theme={baseTheme}>
        <IdealFormationsTabScreen teamId={1} />
      </ThemeProvider>,
    );
    // Nessuno skeleton visibile prima del debounce: non troviamo l'etichetta dedicata
    const json = toJSON();
    expect(JSON.stringify(json)).not.toMatch(/Scheletro formazione/i);
  });

  test('mostra Skeleton dopo 200ms', () => {
    (useIdealFormation as unknown as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: jest.fn(),
    });
    const { toJSON } = render(
      <ThemeProvider theme={baseTheme}>
        <IdealFormationsTabScreen teamId={1} />
      </ThemeProvider>,
    );
    act(() => {
      jest.advanceTimersByTime(220);
    });
    const json = toJSON();
    // Dopo il debounce dovrebbe comparire lo skeleton
    expect(JSON.stringify(json)).toMatch(/Scheletro formazione/i);
  });
});
