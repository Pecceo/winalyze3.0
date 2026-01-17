import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';
import type { ReactTestRendererJSON } from 'react-test-renderer';

import { baseTheme } from '@/core/theme/theme';

import { LoadingState } from '../components/LoadingState';

describe('LoadingState', () => {
  it('renders generic skeleton rows', () => {
    const { toJSON } = render(
      <ThemeProvider theme={baseTheme}>
        <LoadingState />
      </ThemeProvider>,
    );

    const tree = toJSON();
    const root = Array.isArray(tree) ? tree[0] : tree;
    const rows = Array.isArray(root?.children) ? root?.children : [];
    expect(rows).toHaveLength(3);
  });

  it('renders table skeleton rows', () => {
    const { toJSON } = render(
      <ThemeProvider theme={baseTheme}>
        <LoadingState variant="table" />
      </ThemeProvider>,
    );

    const tree = toJSON();
    const root = Array.isArray(tree) ? tree[0] : tree;
    const rows = Array.isArray(root?.children) ? root?.children : [];
    expect(rows).toHaveLength(6);

    rows
      .filter((row): row is ReactTestRendererJSON => !!row && typeof row !== 'string')
      .forEach((row) => {
        const cells = Array.isArray(row.children) ? row.children : [];
        expect(cells.length).toBeGreaterThanOrEqual(2);
      });
  });

  it('renders heatmap skeleton', () => {
    const { toJSON } = render(
      <ThemeProvider theme={baseTheme}>
        <LoadingState variant="heatmap" />
      </ThemeProvider>,
    );

    expect(toJSON()).toBeTruthy();
  });
});
