// File: src/modules/leagues/teams/constants/tokens.ts
// Descrizione: Design tokens locali del modulo (colori/spaziatura/typography) per evitare inline styles.
// Responsabilità: Esporre costanti usate dai componenti UI del modulo.
// Utilizzo: Importare da components e screens.

import { theme } from '@/core/theme';
import { withAlpha } from '@/modules/leagues/utils/colors';

const glassOverlay = withAlpha(theme.colors.white, 0.16);
const glassBorder = withAlpha(theme.colors.white, 0.24);
const card = glassOverlay;

export const tokens = {
  colors: {
    background: theme.colors.transparent,
    text: theme.colors.textPrimary,
    textMuted: theme.colors.textSecondary,
    card,
    border: glassBorder,
    error: theme.colors.danger,
    info: theme.colors.info,
    highlight: theme.colors.accent,
    shadow: theme.colors.black,
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16 },
  radii: { sm: 8, md: 10, lg: 28 },
  size: { logo: 56, flag: 20 },
} as const;
