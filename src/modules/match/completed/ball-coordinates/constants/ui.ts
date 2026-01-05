// File: src/modules/match/completed/ball-coordinates/constants/ui.ts
// Descrizione: Token di stile per il modulo Ball Coordinates.
// Responsabilità: Centralizzare colori, spaziature e dimensioni coerenti con il design Winalyze.
// Utilizzo: Importati in componenti, hook e screen del modulo.
import { theme } from '@/core/theme';

// Valori di fallback e breakpoint centralizzati per il modulo Ball Coordinates
export const DEFAULT_FIELD_FALLBACK_X = 25; // percentuale longitudinale (0-50)
export const DEFAULT_FIELD_FALLBACK_Y = 50; // percentuale trasversale (0-100)
export const SMALL_DEVICE_BREAKPOINT = 360;

let windowWidth = 400;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const rn = require('react-native');
  windowWidth = rn?.Dimensions?.get?.('window')?.width ?? windowWidth;
} catch {
  windowWidth = 400;
}

const isSmallDevice = windowWidth <= SMALL_DEVICE_BREAKPOINT;

const spacingScale = isSmallDevice ? 0.85 : 1;
const radiusScale = isSmallDevice ? 0.9 : 1;
const typographyScale = isSmallDevice ? 0.95 : 1;

const scaleSpacing = (value: number) => Math.max(2, Math.round(value * spacingScale));
const scaleRadius = (value: number) => Math.max(3, Math.round(value * radiusScale));
const scaleFont = (value: number) => Math.round(value * typographyScale);

export const colors = {
  background: theme.colors.background,
  card: theme.colors.surface,
  text: theme.colors.textPrimary,
  subText: theme.colors.textMuted,
  border: theme.colors.border,
  accent: theme.colors.accent,
  brand: theme.colors.accent,
  goal: theme.colors.success,
  save: theme.colors.warning,
  miss: theme.colors.danger,
  block: '#6b7280',
  post: '#8b5cf6',
  indicator: '#F9FAFB',
  overlay: 'rgba(0, 0, 0, 0.5)',
} as const;

export const spacing = {
  xs: scaleSpacing(theme.spacing.xs),
  sm: scaleSpacing(theme.spacing.sm),
  md: scaleSpacing(theme.spacing.md),
  lg: scaleSpacing(theme.spacing.lg),
  xl: scaleSpacing(theme.spacing.xl),
  xxl: scaleSpacing(theme.spacing.xxl ?? theme.spacing.xxxl),
} as const;

export const radius = {
  xs: scaleRadius(4),
  sm: scaleRadius(theme.radius.sm),
  md: scaleRadius(theme.radius.md),
  pill: 999,
} as const;

export const typography = {
  title: scaleFont(theme.font.h2),
  subtitle: scaleFont(theme.font.label),
  body: scaleFont(theme.font.body),
  caption: scaleFont(theme.font.small),
  micro: Math.max(10, scaleFont(theme.font.small - 2)),
} as const;

export const field = {
  padding: scaleSpacing(theme.spacing.lg),
  borderWidth: 2,
  goalWidthRatio: 0.16,
  penaltyWidthRatio: 0.4,
  penaltyHeight: isSmallDevice ? 64 : 80,
  goalAreaHeight: isSmallDevice ? 32 : 40,
  goalPostThickness: isSmallDevice ? 3 : 4,
} as const;

export const layout = {
  modalWidth: isSmallDevice ? '95%' : '85%',
  screenPaddingSmall: scaleSpacing(theme.spacing.lg),
  screenPadding: scaleSpacing(theme.spacing.xl),
} as const;

export const viewport = {
  width: windowWidth,
  isSmallDevice,
} as const;
