// File: src/modules/player/synopsis/__tests__/components.test.tsx
// Descrizione: Smoke tests per i componenti presentazionali del modulo.

import { render } from '@testing-library/react-native';
import React from 'react';

import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import { LoadingState } from '../components/LoadingState';
import { PositionRatingsField } from '../components/PositionRatingsField';
import { ProsCons } from '../components/ProsCons';
import { StatsCards } from '../components/StatsCards';
import { SuperpowersList } from '../components/SuperpowersList';

jest.mock('@/core/i18n', () => ({ t: (k: string, d?: string) => d ?? k }));
jest.mock('../i18n/register', () => ({ psy: (k: string, d?: string) => d ?? k }));

describe('player/synopsis components', () => {
  it('AppEmptyState renders', () => {
    const { getByText } = render(<AppEmptyState title="Nessun elemento disponibile." />);
    expect(getByText(/Nessun elemento disponibile/i)).toBeTruthy();
  });

  it('AppErrorState renders', () => {
    const { getByText } = render(<AppErrorState title="Errore" />);
    expect(getByText(/Errore|Error/i)).toBeTruthy();
  });

  it('LoadingState renders', () => {
    const { getByTestId, getByText } = render(<LoadingState />);
    expect(getByTestId('loading-indicator')).toBeTruthy();
    expect(getByText(/Caricamento panoramica/i)).toBeTruthy();
  });

  it('StatsCards renders with items', () => {
    const { getByText } = render(
      <StatsCards cards={[{ key: 'k', label: 'Label', value: '10' }]} />,
    );
    expect(getByText('Label')).toBeTruthy();
  });

  it('SuperpowersList renders items', () => {
    const { getByText } = render(<SuperpowersList items={['Hello']} />);
    expect(getByText(/Hello/i)).toBeTruthy();
  });

  it('ProsCons renders two columns', () => {
    const { getByText } = render(
      <ProsCons
        data={{
          pros: [{ id: 'p1', title: 'Pro', description: 'Desc' }],
          cons: [{ id: 'c1', title: 'Con', description: 'Desc' }],
        }}
      />,
    );
    expect(getByText('Pro')).toBeTruthy();
    expect(getByText('Con')).toBeTruthy();
  });

  it('PositionRatingsField renders grid', () => {
    const { getByTestId } = render(
      <PositionRatingsField
        positions={{ '1:1:1': { avg: 6.5, count: 3, row: 1, col: 1, colCount: 1 } }}
      />,
    );
    expect(getByTestId('field-grid')).toBeTruthy();
  });
});
