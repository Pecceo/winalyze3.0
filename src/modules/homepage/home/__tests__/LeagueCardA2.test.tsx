import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { PixelRatio, StyleSheet } from 'react-native';

import { LeagueCardA2, getA2BorderWidth } from '../components/LeagueCardA2';
import approved from '../lib/a2ApprovedPalettes.json';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

describe('A2 card integration', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([120, 140, 180])('retains square geometry, label and navigation at %s dp', (size) => {
    const { getByTestId, getByText, getByRole, queryByText } = render(
      <LeagueCardA2
        id="384"
        name="Database league name"
        country="Database country"
        size={size}
        testID="home.favoriteLeague.384"
      />,
    );
    const card = getByTestId('home.favoriteLeague.384');
    expect(StyleSheet.flatten(card.props.style)).toMatchObject({
      width: size,
      height: size,
      overflow: 'visible',
      borderRadius: Math.max(10, size * 0.072),
    });
    expect(getByText('Database league name')).toBeTruthy();
    expect(queryByText('Database country')).toBeNull();
    const band = StyleSheet.flatten(getByTestId('home.league.384.titleBand').props.style);
    expect(band).toMatchObject({
      top: size * 0.741,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
    });
    expect(
      StyleSheet.flatten(getByText('Database league name').props.style).includeFontPadding,
    ).toBe(false);
    expect(
      getByRole('button', { name: 'Apri campionato Database league name, Database country' }),
    ).toBeTruthy();
    expect(getA2BorderWidth(size)).toBeCloseTo(Math.max(1.2, (size * 2.35) / 300));
    fireEvent.press(card);
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/league', params: { id: '384' } });
  });

  it('renders every approved ID without substituting names from the study', () => {
    for (const { id } of approved.leagues) {
      const view = render(
        <LeagueCardA2 id={id} name={`DB ${id}`} country="DB country" size={140} />,
      );
      expect(view.getByText(`DB ${id}`)).toBeTruthy();
      view.unmount();
    }
  });

  it('keeps the original CDN logo untinted, logs decoded dimensions without URL and handles failure', () => {
    const info = jest.spyOn(console, 'info').mockImplementation(() => undefined);
    const url = 'https://cdn.sportmonks.com/images/soccer/leagues/0/384.png';
    const { getByTestId, getByText, queryByTestId } = render(
      <LeagueCardA2 id="384" name="Serie A" logoUrl={url} size={140} />,
    );
    const logo = getByTestId('home.league.384.logo');
    expect(logo.props.source).toEqual({ uri: url });
    expect(logo.props.tintColor).toBeUndefined();
    expect(queryByTestId('home.league.384.logoPlate')).toBeNull();
    fireEvent(logo, 'load', { source: { width: 500, height: 600 } });
    expect(info).toHaveBeenCalledWith(
      '[APP-02][A2] league logo source',
      expect.objectContaining({
        leagueId: '384',
        loadedWidthPx: 500,
        loadedHeightPx: 600,
        pixelRatio: PixelRatio.get(),
      }),
    );
    expect(JSON.stringify(info.mock.calls)).not.toContain(url);
    fireEvent(logo, 'error', { error: 'not found' });
    expect(getByText('SE')).toBeTruthy();
    expect(getByText('Serie A')).toBeTruthy();
    info.mockRestore();
  });
});
