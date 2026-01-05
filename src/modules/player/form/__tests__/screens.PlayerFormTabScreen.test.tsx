import { render } from '@testing-library/react-native';
import React from 'react';

import { PlayerFormTabScreen } from '@/modules/player/form/screens/PlayerFormTabScreen';

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/src/core/flags', () => ({ isPlayerFormEnabled: () => true }));

jest.mock('../../form/hooks/usePlayerForm', () => ({
  usePlayerForm: () => ({ data: [], isLoading: false, isError: false }),
}));

describe('PlayerFormTabScreen', () => {
  it('renders empty state when no data', () => {
    const { getByText } = render(<PlayerFormTabScreen playerId="1" />);
    expect(getByText('Nessuna partita recente trovata')).toBeTruthy();
  });
});
