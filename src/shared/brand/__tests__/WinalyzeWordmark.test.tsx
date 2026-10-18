import { render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { BRAND_COLORS } from '../markGeometry';
import { WinalyzeWordmark } from '../WinalyzeWordmark';

describe('WinalyzeWordmark', () => {
  it('renders the wordmark with an emerald A', () => {
    const { getByText } = render(<WinalyzeWordmark testID="wm" />);
    const accent = getByText('A');
    const flat = StyleSheet.flatten(accent.props.style);
    expect(flat.color).toBe(BRAND_COLORS.green);
  });

  it('applies the requested base colour', () => {
    const { getByTestId } = render(<WinalyzeWordmark testID="wm" color="#FFFFFF" />);
    const flat = StyleSheet.flatten(getByTestId('wm').props.style);
    expect(flat.color).toBe('#FFFFFF');
  });
});
