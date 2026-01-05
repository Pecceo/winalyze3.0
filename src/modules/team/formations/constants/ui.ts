// File: src/modules/team/formations/constants/ui.ts
// Descrizione: Token UI per la tab Formazioni squadra.
// Responsabilità: Centralizzare colori, spaziature e dimensioni per i componenti del modulo.
// Utilizzo: import { UI } from './constants/ui';

export const UI = {
  colors: {
    background: '#272C32',
    surface: '#272C32',
    text: '#E0E0E0',
    // Contrast migliorato: alpha aumentata (0.75) per migliore leggibilità su sfondo scuro.
    textMuted: 'rgba(224,224,224,0.75)',
    divider: 'rgba(255,255,255,0.1)',
    highlight: '#00FF88',
    error: '#ef4444',
    info: '#3b82f6',
    fieldLine: '#FFFFFF',
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20 },
  radii: { sm: 8, md: 10, lg: 20, round: 999 },
  font: { xsmall: 10, small: 12, body: 14, lead: 16, heading: 18 },
  dot: { size: 36, borderWidth: 2 },
} as const;

export type FormationsUi = typeof UI;
