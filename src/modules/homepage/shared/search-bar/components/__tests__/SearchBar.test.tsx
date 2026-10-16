import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { SearchBar } from '../SearchBar';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

describe('shared SearchBar', () => {
  beforeEach(() => {
    mockPush.mockReset();
  });

  it('navigates from a memoized result row and clears the search', () => {
    const onClear = jest.fn();
    const { getByText } = render(
      <SearchBar
        searchQuery="team"
        onSearchChange={jest.fn()}
        onSearch={jest.fn()}
        searchResults={[{ id: '10', name: 'Team One', type: 'team' }]}
        searching={false}
        onClear={onClear}
      />,
    );

    fireEvent.press(getByText('Team One'));

    expect(mockPush).toHaveBeenCalledWith('/team/10');
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
