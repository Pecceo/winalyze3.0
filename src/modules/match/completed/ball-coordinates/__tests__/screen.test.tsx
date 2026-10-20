import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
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

const emptySummary = { shots: 0, onTarget: 0, goals: 0, xg: 0, xgot: 0 };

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
    const { getByText, queryByText } = renderWithTheme(
      <MatchBallCoordinatesTabScreen {...baseProps} />,
    );
    expect(getByText(bc('disabled'))).toBeTruthy();
    expect(queryByText(bc('loading'))).toBeNull();
  });

  it('mostra Loading, Error, TableMissing ed Empty in base allo stato del hook', () => {
    mockFlags.mockReturnValue(true);
    const refetch = jest.fn();

    mockHook.mockReturnValueOnce({
      isLoading: true,
      isError: false,
      isEmpty: false,
      tableMissing: false,
      refetch,
    });
    const { getByText, rerender } = renderWithTheme(
      <MatchBallCoordinatesTabScreen {...baseProps} />,
    );
    expect(getByText(bc('loading'))).toBeTruthy();

    mockHook.mockReturnValueOnce({
      isLoading: false,
      isError: true,
      isEmpty: false,
      tableMissing: false,
      refetch,
    });
    rerender(wrap(<MatchBallCoordinatesTabScreen {...baseProps} />));
    expect(getByText(bc('error.generic'))).toBeTruthy();
    fireEvent.press(getByText(bc('error.retry', 'Riprova')));
    expect(refetch).toHaveBeenCalledTimes(1);

    mockHook.mockReturnValueOnce({
      isLoading: false,
      isError: false,
      isEmpty: false,
      tableMissing: true,
    });
    rerender(wrap(<MatchBallCoordinatesTabScreen {...baseProps} />));
    expect(getByText(bc('tableMissing.title'))).toBeTruthy();

    mockHook.mockReturnValueOnce({
      isLoading: false,
      isError: false,
      isEmpty: true,
      tableMissing: false,
    });
    rerender(wrap(<MatchBallCoordinatesTabScreen {...baseProps} />));
    expect(getByText(bc('empty'))).toBeTruthy();
  });

  it('con dati mostra sintesi xG e toggle vista', () => {
    mockFlags.mockReturnValue(true);
    mockHook.mockReturnValue({
      isLoading: false,
      isError: false,
      isEmpty: false,
      tableMissing: false,
      shots: [],
      filter: 'home',
      setFilter: jest.fn(),
      view: 'pitch',
      setView: jest.fn(),
      summaryHome: emptySummary,
      summaryAway: emptySummary,
    });

    const { getByText } = renderWithTheme(<MatchBallCoordinatesTabScreen {...baseProps} />);
    expect(getByText(bc('summary.eyebrow', 'Expected Goals'))).toBeTruthy();
    expect(getByText(bc('view.pitch', 'Campo'))).toBeTruthy();
    expect(getByText(bc('view.goal', 'Porta'))).toBeTruthy();
  });
});
