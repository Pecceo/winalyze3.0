// File: src/modules/player/statistics/constants/ui.ts
// Descrizione: Token UI riusati dal modulo Statistics
// Responsabilità: Fornire costanti di stile per evitare valori hard-coded nei componenti
// Utilizzo: import { UI } from '../constants/ui';

export const colors = {
  bg: '#272C32',
  card: '#272C32',
  border: 'rgba(224, 224, 224, 0.1)',
  text: '#E0E0E0',
  muted: 'rgba(224,224,224,0.7)',
  accent: '#00FF88',
  dim: '#4a5568',
  white: '#FFFFFF',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
};

export const fontSizes = {
  sm: 12,
  md: 14,
  lg: 16,
} as const;

export const radii = {
  sm: 6,
  md: 8,
  lg: 12,
} as const;

export const sizes = {
  statsCardMaxHeight: 384,
  statsValueMinWidth: 60,
  rowEstimatedHeight: 44,
  pillRadius: 20,
  switchHeight: 30,
  switchWidth: 50,
  switchRadius: 15,
  switchPaddingX: 2,
  knobSize: 26,
  knobRadius: 13,
} as const;

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
};

export const UI = { colors, spacing, fontSizes, radii, sizes, shadow };
