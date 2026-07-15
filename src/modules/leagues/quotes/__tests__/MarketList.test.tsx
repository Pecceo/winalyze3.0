import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { MarketList } from '../components/MarketList';

describe('MarketList', () => {
  it('renders transparent market rows and emits the selection', () => {
    const market = { id: '2', name: 'Doppia Chance', developer_name: 'double_chance' };
    const onSelect = jest.fn();
    const { getByTestId } = render(<MarketList markets={[market]} onSelect={onSelect} />);
    const marketRow = getByTestId('market-2');

    fireEvent.press(marketRow);
    expect(onSelect).toHaveBeenCalledWith(market);

    const style = StyleSheet.flatten(marketRow.props.style);
    expect(style.backgroundColor).toBe('transparent');
    expect(style.borderWidth).toBe(0);
  });
});
