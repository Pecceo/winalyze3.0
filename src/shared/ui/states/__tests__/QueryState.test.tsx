import { render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { QueryState } from '../QueryState';

describe('QueryState', () => {
  it('prioritizes loading over error and empty', () => {
    const { getByTestId, queryByTestId } = render(
      <QueryState
        isLoading
        error={new Error('boom')}
        isEmpty
        renderLoading={() => <Text testID="local-loading">Loading</Text>}
      >
        <></>
      </QueryState>,
    );

    expect(getByTestId('local-loading')).toBeTruthy();
    expect(queryByTestId('error-state')).toBeNull();
    expect(queryByTestId('empty-state')).toBeNull();
  });

  it('renders error state using getErrorConfig', () => {
    const { getByText, getByTestId } = render(
      <QueryState
        isLoading={false}
        error={new Error('boom')}
        isEmpty={false}
        getErrorConfig={() => ({
          title: 'Fetch failed',
          subtitle: 'Try again later',
        })}
      >
        <></>
      </QueryState>,
    );

    expect(getByTestId('error-state')).toBeTruthy();
    expect(getByText('Fetch failed')).toBeTruthy();
    expect(getByText('Try again later')).toBeTruthy();
  });

  it('renders empty state using config', () => {
    const { getByText, getByTestId } = render(
      <QueryState
        isLoading={false}
        error={null}
        isEmpty
        empty={{ title: 'No items', subtitle: 'Add a new one' }}
      >
        <></>
      </QueryState>,
    );

    expect(getByTestId('empty-state')).toBeTruthy();
    expect(getByText('No items')).toBeTruthy();
    expect(getByText('Add a new one')).toBeTruthy();
  });

  it('renders children when not loading/error/empty', () => {
    const { getByText, queryByTestId } = render(
      <QueryState isLoading={false} error={null} isEmpty={false}>
        <Text>Content</Text>
      </QueryState>,
    );

    expect(getByText('Content')).toBeTruthy();
    expect(queryByTestId('loading-state')).toBeNull();
    expect(queryByTestId('error-state')).toBeNull();
    expect(queryByTestId('empty-state')).toBeNull();
  });
});
