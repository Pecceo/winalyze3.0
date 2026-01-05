// File: src/shared/theme/compareTokens.ts
// Descrizione: Token condivisi estratti dal modulo duels (EX-CT-44).
// Responsabilità: Rendere riusabili effetti glass e testo su sfondo scuro.
// Nota: Manteniamo naming specifico per evitare collisioni finché non si unifica nel tema principale.

import { theme } from '@/src/core/theme';

export const COMPARE_GLASS = {
  overlay: theme.colors.glassOverlay,
  border: theme.colors.glassBorder,
  shadow: theme.colors.glassShadow,
} as const;

export const COMPARE_ON_DARK = {
  text: '#FFFFFF',
} as const;
