import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/src/core/theme';

export type DuelsTeamsStyles = {
  actionButton: ViewStyle;
  actionContent: ViewStyle;
  actionLabel: TextStyle;
  actionRow: ViewStyle;
  backButton: ViewStyle;
  content: ViewStyle;
  glassContent: ViewStyle;
  glassPanel: ViewStyle;
  header: ViewStyle;
  headerRow: ViewStyle;
  homeButton: ViewStyle;
  logo: ImageStyle;
  proceedButton: ViewStyle;
  proceedContent: ViewStyle;
  proceedLabel: TextStyle;
  safeArea: ViewStyle;
  slot: ViewStyle;
  slotContent: ViewStyle;
  slotFilled: ViewStyle;
  slotPlaceholder: TextStyle;
  stepDot: ViewStyle;
  stepDotActive: ViewStyle;
  stepDotDone: ViewStyle;
  stepDotFill: ViewStyle;
  stepDotIdle: ViewStyle;
  stepsRow: ViewStyle;
  titleCountChip: ViewStyle;
  titleCountText: TextStyle;
  titleRow: ViewStyle;
  topControls: ViewStyle;
  vs: TextStyle;
  vsBadge: ViewStyle;
};

export function useDuelsTeamsStyles({
  contentTop,
  topOffset,
  bottomInset,
}: {
  contentTop: number;
  topOffset: number;
  bottomInset: number;
}): DuelsTeamsStyles {
  const theme = useAppTheme();
  const logoSize = Math.round(theme.spacing['5xl']);

  return useMemo(
    () => ({
      actionButton: { borderRadius: theme.radius.pill, marginHorizontal: theme.spacing.xs },
      actionContent: { paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.xs },
      actionLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        textTransform: 'none',
      },
      actionRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: theme.spacing.lg },
      backButton: {
        alignItems: 'center',
        borderRadius: theme.radius.pill,
        height: theme.spacing['4xl'],
        justifyContent: 'center',
        width: theme.spacing['4xl'],
      },
      content: {
        paddingBottom: theme.spacing['9xl'] + bottomInset,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: contentTop,
      },
      glassContent: { padding: theme.spacing.sm },
      glassPanel: { borderRadius: theme.radius.lg, overflow: 'hidden' },
      header: { paddingBottom: theme.spacing.xxl, paddingTop: theme.spacing.sm },
      headerRow: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.lg,
      },
      homeButton: {
        alignItems: 'center',
        borderRadius: theme.radius.pill,
        height: theme.spacing['4xl'],
        justifyContent: 'center',
        width: theme.spacing['4xl'],
      },
      logo: { height: logoSize, width: logoSize },
      proceedButton: {
        alignSelf: 'center',
        borderRadius: theme.radius.pill,
        marginBottom: theme.spacing.lg,
        marginTop: theme.spacing.sm,
      },
      proceedContent: {
        paddingHorizontal: theme.spacing['2xl'],
        paddingVertical: theme.spacing.sm,
      },
      proceedLabel: {
        color: theme.colors.accentContrast,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
        textTransform: 'none',
      },
      safeArea: { backgroundColor: theme.colors.transparent, flex: 1 },
      slot: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        flex: 1,
        minHeight: theme.spacing['7xl'],
        overflow: 'hidden',
        padding: theme.spacing.sm,
      },
      slotContent: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: theme.spacing['5xl'],
        width: '100%',
      },
      slotFilled: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.transparent,
        borderWidth: 0,
      },
      slotPlaceholder: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        textAlign: 'center',
      },
      stepDot: {
        borderRadius: theme.radius.pill,
        height: theme.spacing.sm,
        marginHorizontal: theme.spacing.xs,
        width: theme.spacing['2xl'],
      },
      stepDotActive: { backgroundColor: theme.colors.accent },
      stepDotDone: { backgroundColor: theme.colors.accentSoft },
      stepDotFill: { borderRadius: theme.radius.pill, flex: 1 },
      stepDotIdle: { backgroundColor: theme.colors.border },
      stepsRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: theme.spacing.xl },
      titleCountChip: {
        backgroundColor: theme.colors.accentSoft,
        borderRadius: theme.radius.pill,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 1,
      },
      titleCountText: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.xs,
      },
      titleRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        marginBottom: theme.spacing.md,
        marginTop: theme.spacing.sm,
      },
      topControls: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        left: theme.spacing.lg,
        position: 'absolute',
        right: theme.spacing.lg,
        top: topOffset,
        zIndex: 5,
      },
      vs: {
        color: theme.colors.accentContrast,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
      },
      vsBadge: {
        alignItems: 'center',
        backgroundColor: theme.colors.accent,
        borderRadius: theme.radius.pill,
        height: theme.spacing['3xl'],
        justifyContent: 'center',
        marginHorizontal: theme.spacing.xs,
        width: theme.spacing['3xl'],
      },
    }),
    [bottomInset, contentTop, logoSize, theme, topOffset],
  );
}
