import { render } from '@testing-library/react-native';
import React from 'react';

import { MetricPills } from '../components/MetricPills';
import { registerMatchCombinedFormationsI18n } from '../i18n/register';

describe('MetricPills labels', () => {
  beforeAll(() => registerMatchCombinedFormationsI18n());

  test('mostra etichette chiare in italiano', () => {
    const { getByText } = render(<MetricPills active="FALLI_FATTI" onChange={() => {}} />);
    expect(getByText('Falli fatti')).toBeTruthy();
    expect(getByText('Falli subiti')).toBeTruthy();
    expect(getByText('Contrasti')).toBeTruthy();
    expect(getByText('Ammonizione')).toBeTruthy();
  });
});
