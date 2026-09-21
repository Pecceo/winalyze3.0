// File: src/modules/player/synopsis/__tests__/components.test.tsx
// Descrizione: Smoke tests per i componenti presentazionali del modulo.

import { fireEvent, render } from '@testing-library/react-native';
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
    const { getByText } = render(
      <SuperpowersList
        items={[
          {
            metricKey: 'total_goals',
            statLabel: 'Gol',
            leagueRank: 2,
            leagueName: 'Serie A',
            euroRank: 8,
          },
        ]}
      />,
    );
    expect(getByText('Gol')).toBeTruthy();
    expect(getByText('2°')).toBeTruthy();
  });

  it('ProsCons renders stacked sections and expands details', () => {
    const { getByText, getByTestId, queryByText } = render(
      <ProsCons
        data={{
          pros: [
            {
              id: 'p1',
              title: 'Pro',
              description: 'Desc',
              evidence: 'Evidence',
              confidence: 'high',
              group: 'finishing',
            },
          ],
          cons: [
            {
              id: 'c1',
              title: 'Con',
              description: 'Desc con',
              evidence: 'Evidence con',
              confidence: 'medium',
              group: 'security',
            },
          ],
          meta: { matches: 10, minutesAvg: 71 },
        }}
      />,
    );
    expect(getByText('Pro')).toBeTruthy();
    expect(getByText('Con')).toBeTruthy();
    expect(queryByText('Evidence')).toBeNull();
    expect(queryByText(/Confidenza/i)).toBeNull();
    expect(queryByText(/insight ad alto segnale/i)).toBeNull();
    fireEvent.press(getByTestId('proscons-item-pro-p1'));
    expect(getByText('Desc')).toBeTruthy();
    expect(getByText('Evidence')).toBeTruthy();
  });

  it('ProsCons shows explicit empty reasons', () => {
    const { getAllByText } = render(
      <ProsCons
        data={{
          pros: [],
          cons: [],
          meta: { matches: 4, minutesAvg: 24, emptyReason: 'insufficient_sample' },
        }}
      />,
    );
    expect(getAllByText(/Campione ancora leggero/i).length).toBeGreaterThan(0);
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
