// File: src/core/theme/components.ts
// Descrizione: Componenti Restyle tipizzati per layout e testo.

import { createBox, createText, useTheme } from '@shopify/restyle';

import type { AppTheme } from './theme';

export const Box = createBox<AppTheme>();
export const Text = createText<AppTheme>();

export const useAppTheme = () => useTheme<AppTheme>();
