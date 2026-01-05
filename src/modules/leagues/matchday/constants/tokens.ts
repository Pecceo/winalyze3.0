// File: src/modules/leagues/matchday/constants/tokens.ts
// Descrizione: Design tokens e stili riutilizzati nel modulo leagues/matchday.
// Responsabilità: Esporre un piccolo set di colori, spaziature, tipografia e alcuni stili comuni.

import { StyleSheet } from 'react-native';

import { theme } from '@/core/theme';
import { withAlpha } from '@/modules/leagues/utils/colors';

const glassOverlay = withAlpha(theme.colors.white, 0.16);
const glassOverlaySoft = withAlpha(theme.colors.white, 0.1);
const glassBorder = withAlpha(theme.colors.white, 0.24);
const surface = glassOverlay;
const surfaceLight = glassOverlaySoft;

export const tokens = {
  colors: {
    background: theme.colors.transparent,
    surface,
    surfaceLight,
    border: glassBorder,
    textPrimary: theme.colors.textPrimary,
    textSecondary: theme.colors.textSecondary,
    muted: theme.colors.textMuted,
    info: theme.colors.info,
    danger: theme.colors.danger,
    success: theme.colors.success,
    warning: theme.colors.warning,
    shadow: theme.colors.black,
  },
  spacing: {
    xs: 8,
    sm: 12,
    md: 16,
    lg: 20,
    xl: 24,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
  },
  size: {
    icon: 18,
    logo: 20,
  },
  typography: {
    medium: { fontWeight: '600' as const },
    bold: { fontWeight: '700' as const },
  },
};
// Costanti UI specifiche (evitare magic numbers negli screen/componenti)
export const MATCHDAY_DROPDOWN_WIDTH = 192;
export const MATCHDAY_DROPDOWN_MAX_HEIGHT = 300;
export const MATCHDAY_DROPDOWN_TOP = 48; // distanza dall'inizio toolbar

export const styles = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.surface,
    borderColor: tokens.colors.border,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    marginHorizontal: tokens.spacing.md,
    marginTop: tokens.spacing.xs,
    padding: tokens.spacing.sm,
  },
  centered: { alignItems: 'center', justifyContent: 'center', minWidth: 72 },
  col: { flex: 1 },
  logo: { backgroundColor: tokens.colors.surfaceLight, borderRadius: 12, height: 24, width: 24 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  score: { color: tokens.colors.textPrimary, fontSize: 18, ...tokens.typography.bold },
  sectionHeader: {
    alignItems: 'center',
    backgroundColor: tokens.colors.surface,
    borderBottomColor: tokens.colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
  },
  sectionTitle: {
    color: tokens.colors.textPrimary,
    fontSize: 16,
    ...tokens.typography.bold,
  },
  statusLineFinished: {
    backgroundColor: tokens.colors.success,
    borderRadius: tokens.radius.sm,
    height: 4,
    marginBottom: tokens.spacing.xs,
    width: '25%',
  },
  statusLineInfo: {
    backgroundColor: tokens.colors.info,
    borderRadius: tokens.radius.sm,
    height: 4,
    marginBottom: tokens.spacing.xs,
    width: '25%',
  },
  teamName: { color: tokens.colors.textPrimary, flexShrink: 1 },
  teamRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.spacing.sm,
    paddingVertical: 6,
  },
  time: { color: tokens.colors.textSecondary, fontSize: 14 },
});
