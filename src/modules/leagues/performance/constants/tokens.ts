// File: src/modules/leagues/performance/constants/tokens.ts
// Descrizione: Design tokens locali specifici per il modulo Performance (Rendimenti squadre).
// Responsabilità: Esporre palette colori, spaziatura, dimensioni e radius usati dai componenti del modulo.
// Utilizzo: Importare come `import { tokens } from '@/modules/leagues/performance/constants/tokens';`.

import { theme } from '@/core/theme';
import { withAlpha } from '@/modules/leagues/utils/colors';

const glassOverlay = withAlpha(theme.colors.white, 0.16);
const glassBorder = withAlpha(theme.colors.white, 0.24);
const panel = glassOverlay;

export const tokens = {
  colors: {
    background: panel,
    text: theme.colors.textPrimary,
    textDim: theme.colors.textSecondary,
    textMuted: theme.colors.textMuted,
    border: glassBorder,
    divider: glassBorder,
    highlight: theme.colors.accent,
    activeColumnBg: theme.colors.accentSoft,
    error: theme.colors.danger,
    info: theme.colors.info,
  },
  // Spaziatura semplificata: rimosso smPlus, usare sm (8) o md (12) secondo contesto.
  spacing: { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24 },
  radii: { sm: 8, md: 10, lg: 20 },
  size: { logo: 24, firstColWidth: 180, headerHeight: 60, rowHeight: 44 },
} as const;

// Esportazione alias (eventuale futuro rename quando centralizzati in core/theme)
export { tokens as performanceTokens };
