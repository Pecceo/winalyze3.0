import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { bc } from '../i18n/register';
import { MatchBallCoordinatesTabScreen } from '../screens/MatchBallCoordinatesTabScreen';

const wrap = (ui: React.ReactElement) => <ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>;
const renderWithTheme = (ui: React.ReactElement) => render(wrap(ui));

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

const mockFlags = jest.fn<boolean, []>();
jest.mock('@/core/flags', () => ({
  isMatchCompletedBallCoordinatesEnabled: () => mockFlags(),
}));

const mockHook = jest.fn();
jest.mock('../hooks/useBallCoordinates', () => ({
  useBallCoordinates: (...args: unknown[]) => mockHook(...(args as unknown[])),
}));

// Nota: non mockiamo useShotDetails – lo screen non necessita interazione sulla modal per lo smoke test

describe('MatchBallCoordinatesTabScreen (smoke)', () => {
  const baseProps = {
    fixtureId: 123,
    homeTeam: { id: 1, name: 'Home', logo: null },
    awayTeam: { id: 2, name: 'Away', logo: null },
  } as const;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('mostra stato Disabled quando la feature è off', () => {
    mockFlags.mockReturnValueOnce(false);
    // hook non dovrebbe essere interrogato
    const { getByText, queryByText } = renderWithTheme(
      <MatchBallCoordinatesTabScreen {...baseProps} />,
    );
    expect(getByText(bc('disabled'))).toBeTruthy();
    expect(queryByText(bc('loading'))).toBeNull();
  });

  it('mostra Loading, Error, TableMissing ed Empty in base allo stato del hook', () => {
    mockFlags.mockReturnValue(true);

    // Loading
    mockHook.mockReturnValueOnce({
      isLoading: true,
      isError: false,
      isEmpty: false,
      tableMissing: false,
    });
    const { getByText, rerender } = renderWithTheme(
      <MatchBallCoordinatesTabScreen {...baseProps} />,
    );
    expect(getByText(bc('loading'))).toBeTruthy();

    // Error
    mockHook.mockReturnValueOnce({
      isLoading: false,
      isError: true,
      isEmpty: false,
      tableMissing: false,
    });
    rerender(wrap(<MatchBallCoordinatesTabScreen {...baseProps} />));
    expect(getByText(bc('error.generic'))).toBeTruthy();

    // TableMissing
    mockHook.mockReturnValueOnce({
      isLoading: false,
      isError: false,
      isEmpty: false,
      tableMissing: true,
    });
    rerender(wrap(<MatchBallCoordinatesTabScreen {...baseProps} />));
    expect(getByText(bc('tableMissing.title'))).toBeTruthy();

    // Empty
    mockHook.mockReturnValueOnce({
      isLoading: false,
      isError: false,
      isEmpty: true,
      tableMissing: false,
    });
    rerender(wrap(<MatchBallCoordinatesTabScreen {...baseProps} />));
    expect(getByText(bc('empty'))).toBeTruthy();
  });

  it('render con dati mostra il Navigator con label generata', () => {
    mockFlags.mockReturnValue(true);
    mockHook.mockReturnValue({
      isLoading: false,
      isError: false,
      isEmpty: false,
      tableMissing: false,
      shots: [
        { id: 1, team_id: '1', time: 12, shottype: 'missed', situation: null, bodypart: null },
        { id: 2, team_id: '1', time: 34, shottype: 'goal', situation: null, bodypart: null },
      ],
      count: 2,
      selectedIndex: 0,
      setSelectedIndex: jest.fn(),
      next: jest.fn(),
      prev: jest.fn(),
      filter: 'home',
      setFilter: jest.fn(),
    });

    const { getByText } = renderWithTheme(<MatchBallCoordinatesTabScreen {...baseProps} />);
    const expected = bc('navigator.label', 'Tiro {x} di {y}')
      .replace('{x}', '1')
      .replace('{y}', '2');
    expect(getByText(expected)).toBeTruthy();
  });
});
