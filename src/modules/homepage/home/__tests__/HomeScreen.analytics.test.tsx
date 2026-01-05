import { render } from '@testing-library/react-native';
import React from 'react';

import * as analytics from '@/src/core/analytics';

import { HomeScreen } from '../screens/HomeScreen';

jest.mock('../hooks', () => ({
  __esModule: true,
  useHomeLeagues: () => ({
    leagues: [{ id: '1', name: 'L1', country: 'It' }],
    loading: false,
    error: null,
    refresh: jest.fn(),
  }),
  useHomeSearch: () => ({
    searchQuery: '',
    setSearchQuery: jest.fn(),
    searchResults: [],
    searching: false,
    isSlow: false,
    performSearch: jest.fn(),
    clearSearch: jest.fn(),
  }),
}));

describe('HomeScreen analytics', () => {
  it("tracks 'Homepage.Home.Opened' on mount", () => {
    const spy = jest.spyOn(analytics, 'track').mockImplementation(jest.fn());

    render(<HomeScreen />);

    expect(spy).toHaveBeenCalledWith('Homepage.Home.Opened');
  });
});
