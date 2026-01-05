import { render } from '@testing-library/react-native';
import React from 'react';

import { AnalysisModeChips } from '../components/AnalysisModeChips';

describe('AnalysisModeChips', () => {
  it('renders modes and highlights selected', () => {
    const { toJSON, getByTestId } = render(
      <AnalysisModeChips value={'U/O Squadra'} onChange={() => {}} />,
    );
    expect(getByTestId('analysis-mode-U/O Squadra')).toBeTruthy();
    expect(getByTestId('analysis-mode-U/O Partita')).toBeTruthy();
    expect(getByTestId('analysis-mode-1X2')).toBeTruthy();
    expect(toJSON()).toMatchSnapshot();
  });
});
