import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { ShotLegend } from '../components/ShotLegend';
import { bc } from '../i18n/register';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('ShotLegend', () => {
  it('visualizza tutte le voci di legenda', () => {
    const { getByText } = renderWithTheme(<ShotLegend />);

    expect(getByText(bc('outcome.goal'))).toBeTruthy();
    expect(getByText(bc('outcome.save'))).toBeTruthy();
    expect(getByText(bc('outcome.miss'))).toBeTruthy();
    expect(getByText(bc('outcome.block'))).toBeTruthy();
    expect(getByText(bc('outcome.post'))).toBeTruthy();
  });

  it('mantiene layout compatto (wrap) per almeno cinque elementi', () => {
    const tree = renderWithTheme(<ShotLegend />).toJSON();
    const container = Array.isArray(tree) ? tree[0] : tree;

    expect(container).toBeTruthy();
    const style = Array.isArray(container?.props?.style)
      ? Object.assign({}, ...container.props.style)
      : container?.props?.style;

    expect(style?.flexWrap).toBe('wrap');
    expect(container?.children?.length ?? 0).toBeGreaterThanOrEqual(5);
  });
});
