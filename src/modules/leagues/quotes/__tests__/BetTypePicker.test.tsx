// File: src/modules/leagues/quotes/__tests__/BetTypePicker.test.tsx
// Descrizione: Test del componente BetTypePicker (selezione tipo scommessa).
// Note: Verifica emissione onPick per Under/Over.
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { BetTypePicker } from '../components/BetTypePicker';

describe('BetTypePicker', () => {
  it('emits onPick when a bet type is pressed', () => {
    const onPick = jest.fn();
    const { getByText } = render(<BetTypePicker onPick={onPick} />);

    fireEvent.press(getByText('Under/Over'));
    expect(onPick).toHaveBeenCalledWith('Under/Over');
  });
});
