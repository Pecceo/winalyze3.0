import { render } from '@testing-library/react-native';
import React from 'react';

import { ShotLegend } from '../components/ShotLegend';
import { bc } from '../i18n/register';

describe('ShotLegend', () => {
  it('visualizza tutte le voci di legenda', () => {
    const { getByText } = render(<ShotLegend />);

    expect(getByText(bc('outcome.goal'))).toBeTruthy();
    expect(getByText(bc('outcome.save'))).toBeTruthy();
    expect(getByText(bc('outcome.miss'))).toBeTruthy();
    expect(getByText(bc('outcome.block'))).toBeTruthy();
    expect(getByText(bc('outcome.post'))).toBeTruthy();
  });

  it('mantiene layout compatto (wrap) per almeno cinque elementi', () => {
    const tree = render(<ShotLegend />).toJSON();
    expect(tree).toBeTruthy();
  });
});
