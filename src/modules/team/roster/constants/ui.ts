// File: src/modules/team/roster/constants/ui.ts
// Descrizione: Token UI locali del modulo roster per spacing, colori e dimensioni card.
// Responsabilità: Raccogliere valori costanti usati dallo StyleSheet dei componenti.
// Utilizzo: import { rosterTokens } from '../constants/ui'

// Import stili/tema (design system core)
// TODO: quando disponibile, mappare su '@/core/theme/tokens'. Per ora manteniamo token locali del modulo.

export const rosterTokens = {
  colors: {
    bg: '#272C32',
    cardBg: '#272C32',
    primary: '#00FF88',
    accent: '#3b82f6',
    avatarBg: '#3b82f6',
    white: '#ffffff',
    textPrimary: '#E0E0E0',
    textMuted: 'rgba(224,224,224,0.7)',
    badgeBg: '#fbbf24',
    badgeText: '#ffffff',
    border: '#374151',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
  },
  sizes: {
    avatar: 60,
    flag: 16,
    radius: 8,
    chipRadius: 20,
  },
  font: {
    h1: 24,
    h2: 18,
    body: 14,
    small: 12,
  },
};
