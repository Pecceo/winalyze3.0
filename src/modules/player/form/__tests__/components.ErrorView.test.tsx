import { render } from '@testing-library/react-native';
import React from 'react';

import { AppErrorState } from '@/shared/ui/states';

describe('AppErrorState', () => {
  it('renders title and subtitle', () => {
    const { getByText } = render(
      <AppErrorState title="Errore" subtitle="Dettagli errore" />,
    );
    expect(getByText('Errore')).toBeTruthy();
    expect(getByText('Dettagli errore')).toBeTruthy();
  });
});
