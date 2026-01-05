import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';
import type { ReactTestRendererJSON } from 'react-test-renderer';

import { baseTheme } from '@/core/theme/theme';

import { LoadingState } from '../components/LoadingState';

describe('LoadingState', () => {
  it('shows a progressbar with four skeleton rows', () => {
    const { toJSON } = render(
      <ThemeProvider theme={baseTheme}>
        <LoadingState />
      </ThemeProvider>,
    );

    const tree = toJSON();
    const root = Array.isArray(tree) ? tree[0] : tree;

    expect(root?.props?.accessibilityRole).toBe('progressbar');

    const rows = Array.isArray(root?.children) ? root?.children : [];
    expect(rows).toHaveLength(4);

    rows
      .filter((row): row is ReactTestRendererJSON => !!row && typeof row !== 'string')
      .forEach((row) => {
        const cells = Array.isArray(row.children) ? row.children : [];
        expect(cells.length).toBeGreaterThanOrEqual(8);
      });
  });
});
