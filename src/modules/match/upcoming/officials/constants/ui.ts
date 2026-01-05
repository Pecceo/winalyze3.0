// File: src/modules/match/upcoming/officials/constants/ui.ts
// Descrizione: Token UI (colori, spaziature, dimensioni) specifici del modulo officials.
// Responsabilità: Evitare hard-coded nei componenti, mantenendo parità visiva col legacy.
// Utilizzo: Importati da componenti presentazionali (Formations, Unavailable, Modal, States).

// Import componenti/moduli interni
import { UI_COLORS } from '@/modules/match/upcoming/compare/constants/ui';

export const OFFICIALS_COLORS = {
  accent: UI_COLORS.accent,
  background: UI_COLORS.bg,
  textPrimary: UI_COLORS.text,
  textSecondary: 'rgba(224, 224, 224, 0.7)',
  neutral: UI_COLORS.neutral,
  neutralStrong: '#9CA3AF',
  divider: 'rgba(224, 224, 224, 0.2)',
  home: '#3b82f6',
  away: '#ef4444',
  ratingStar: '#fbbf24',
  badgeText: '#ffffff',
  positive: UI_COLORS.positive,
  warning: '#f59e0b',
  info: '#3b82f6',
  negative: UI_COLORS.negative,
  shadow: UI_COLORS.shadow,
} as const;

export const OFFICIALS_SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
} as const;

export const OFFICIALS_DIMENSIONS = {
  fieldWidth: 350,
  fieldHeight: 850,
  fieldRadius: 8,
  fieldBorderWidth: 2,
  fieldPaddingH: 20,
  fieldPaddingV: 10,
  jerseySize: 36,
  jerseyRadius: 18,
  jerseyBorder: 2,
  ratingBadgeRadius: 6,
  starOffset: 15,
  dividerWidth: 1,
  modalWidth: '90%' as const,
  unavailableJerseySize: 28,
  unavailableJerseyRadius: 14,
  teamLogo: 32,
  teamLogoRadius: 16,
  playerNameWidth: 60,
  cardRadius: 12,
  buttonRadius: 8,
} as const;

export const OFFICIALS_TYPO = {
  title: 20,
  heading: 18,
  formation: 14,
  badge: 8,
  jersey: 12,
  player: 10,
  label: 14,
  value: 14,
  micro: 10,
} as const;
