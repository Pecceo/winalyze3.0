import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';

const MODAL_BACKDROP = 'rgba(0, 0, 0, 0.58)';

const withAlpha = (hex: string, alpha: number): string => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return hex;
  const [, red, green, blue] = match;
  return `rgba(${parseInt(red, 16)}, ${parseInt(green, 16)}, ${parseInt(blue, 16)}, ${alpha})`;
};

export function useLeagueHeaderStyles({
  resolvedText,
  textPrimary,
}: {
  resolvedText: string | undefined;
  textPrimary: string;
}) {
  const theme = useAppTheme();
  return useMemo(() => {
    const textSecondary = resolvedText ? withAlpha(resolvedText, 0.72) : theme.colors.textSecondary;
    const textMuted = resolvedText ? withAlpha(resolvedText, 0.6) : theme.colors.textMuted;
    const skeletonColor = withAlpha(textPrimary, theme.mode === 'dark' ? 0.18 : 0.12);
    const logoSize = Math.round(theme.spacing['8xl']);
    const flagSize = Math.round(theme.spacing.md);
    return StyleSheet.create({
      countryFlag: {
        borderColor: withAlpha(textPrimary, 0.4),
        borderRadius: Math.round(flagSize / 2),
        borderWidth: StyleSheet.hairlineWidth,
        height: flagSize,
        width: flagSize,
      },
      countryRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.xs,
        marginTop: 3,
      },
      countryText: { color: textSecondary, fontSize: theme.fontSizes.sm },
      errorText: { color: textMuted, fontSize: theme.fontSizes.xs },
      headerBackground: { paddingBottom: theme.spacing.md, width: '100%' },
      headerBar: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingBottom: theme.spacing.sm,
        paddingHorizontal: theme.spacing.sm,
      },
      heroName: { color: textPrimary, fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.xl },
      heroRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.md,
        paddingHorizontal: theme.spacing.sm,
      },
      heroText: { flex: 1, minWidth: 0 },
      iconButton: { margin: 0 },
      logo: { height: logoSize - 12, width: logoSize - 12 },
      logoWrap: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderRadius: theme.radius.lg,
        height: logoSize,
        justifyContent: 'center',
        width: logoSize,
      },
      logoWrapSkeleton: {
        backgroundColor: skeletonColor,
        borderRadius: theme.radius.lg,
        height: logoSize,
        width: logoSize,
      },
      progressBlock: { marginTop: theme.spacing.md, paddingHorizontal: theme.spacing.sm },
      progressDetail: { color: textMuted, fontSize: theme.fontSizes.xs },
      progressFill: {
        backgroundColor: textPrimary,
        borderRadius: theme.radius.pill,
        height: '100%',
      },
      progressLabel: {
        color: textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      progressLabelRow: {
        alignItems: 'baseline',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 5,
      },
      progressTrack: {
        backgroundColor: withAlpha(textPrimary, 0.18),
        borderRadius: theme.radius.pill,
        height: 6,
        overflow: 'hidden',
        width: '100%',
      },
      seasonBackdrop: {
        backgroundColor: MODAL_BACKDROP,
        bottom: 0,
        left: 0,
        position: 'absolute',
        right: 0,
        top: 0,
      },
      seasonList: { gap: theme.spacing.xs, padding: theme.spacing.sm },
      seasonListScroll: { maxHeight: 336 },
      seasonModalHeader: {
        alignItems: 'center',
        borderBottomColor: theme.colors.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        justifyContent: 'space-between',
        minHeight: 48,
        paddingLeft: theme.spacing.md,
      },
      seasonModalPanel: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        maxWidth: 360,
        overflow: 'hidden',
        width: '84%',
      },
      seasonModalRoot: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        padding: theme.spacing.lg,
      },
      seasonModalTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
      },
      seasonOption: {
        alignItems: 'center',
        borderColor: theme.colors.transparent,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        justifyContent: 'space-between',
        minHeight: 44,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      seasonOptionPressed: { opacity: 0.7 },
      seasonOptionSelected: {
        backgroundColor: withAlpha(theme.colors.accent, 0.12),
        borderColor: withAlpha(theme.colors.accent, 0.45),
      },
      seasonOptionText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      seasonOptionTextSelected: { color: theme.colors.accent, fontFamily: theme.fonts.semibold },
      seasonPill: {
        alignItems: 'center',
        backgroundColor: withAlpha(textPrimary, 0.14),
        borderColor: withAlpha(textPrimary, 0.28),
        borderRadius: theme.radius.pill,
        borderWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: 4,
      },
      seasonPillPressed: { opacity: 0.72 },
      seasonPillText: {
        color: textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
      },
      skeletonLine: {
        backgroundColor: skeletonColor,
        borderRadius: theme.radius.pill,
        height: Math.max(9, Math.round(theme.fontSizes.xs)),
        marginTop: theme.spacing.xs,
        width: Math.round(theme.spacing['7xl'] * 2),
      },
      skeletonLineShort: {
        backgroundColor: skeletonColor,
        borderRadius: theme.radius.pill,
        height: Math.max(9, Math.round(theme.fontSizes.xs)),
        marginTop: theme.spacing.xs,
        width: Math.round(theme.spacing['6xl'] * 2),
      },
      statusRow: { marginTop: theme.spacing.sm, paddingHorizontal: theme.spacing.md },
    });
  }, [resolvedText, textPrimary, theme]);
}
