import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function useStatisticsCompareStyles() {
  const theme = useAppTheme();
  return useMemo(() => {
    const storySize = Math.round(theme.spacing['6xl']);
    const storyImageSize = Math.round(storySize * 0.9);
    return StyleSheet.create({
      banner: {
        backgroundColor: theme.colors.warning,
        borderRadius: theme.radius.md,
        marginBottom: theme.spacing.md,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      bannerText: {
        color: theme.colors.accentContrast,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        textAlign: 'center',
      },
      categoryHeaderRow: {
        alignItems: 'center',
        flexDirection: 'row' as const,
        justifyContent: 'space-between',
        marginTop: theme.spacing.sm,
      },
      categoryTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
        letterSpacing: 1.4,
        textAlign: 'center' as const,
        textTransform: 'uppercase' as const,
        width: 190,
      },
      categoryUnderline: {
        backgroundColor: theme.colors.accent,
        borderRadius: 999,
        height: 2,
        marginTop: theme.spacing.xs,
        width: '35%' as const,
      },
      categoryWrap: { alignItems: 'center', justifyContent: 'center' },
      centered: { alignItems: 'center', padding: theme.spacing.xl },
      content: {
        paddingBottom: theme.spacing.xxxl,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.md,
      },
      expectedRow: {
        flexDirection: 'row' as const,
        gap: Math.round(theme.spacing.sm),
        justifyContent: 'space-between',
        marginBottom: theme.spacing.xl,
        marginTop: theme.spacing.sm,
      },
      expectedRowSingle: { alignItems: 'center' },
      expectedSection: { marginTop: theme.spacing.xl },
      expectedTeamLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.md,
        marginBottom: theme.spacing.sm,
        textAlign: 'center' as const,
        width: '100%' as const,
      },
      expectedTeamSlot: { alignItems: 'center', flex: 1, minWidth: 0 },
      insightLabel: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
      },
      insightRow: {
        alignItems: 'center',
        flexDirection: 'row' as const,
        gap: theme.spacing.sm,
        justifyContent: 'center',
      },
      insightValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
      },
      insights: {
        borderTopColor: theme.colors.border,
        borderTopWidth: StyleSheet.hairlineWidth,
        gap: theme.spacing.sm,
        marginTop: theme.spacing.lg,
        paddingTop: theme.spacing.md,
      },
      ouFill: { height: '100%' as const },
      ouLabelText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
      },
      ouLabels: { flexDirection: 'row' as const, justifyContent: 'space-between' },
      ouTrack: {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.pill,
        flexDirection: 'row' as const,
        height: 8,
        overflow: 'hidden' as const,
      },
      ouWrap: { gap: theme.spacing.xs, marginTop: theme.spacing.sm },
      ringTopLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.md,
        marginBottom: theme.spacing.sm,
        textAlign: 'center' as const,
      },
      screen: { backgroundColor: theme.colors.transparent, flex: 1 },
      storiesContent: {
        alignItems: 'center',
        gap: theme.spacing.sm,
        paddingHorizontal: theme.spacing.sm,
      },
      storiesRow: { marginBottom: theme.spacing.md },
      storyButton: {
        alignItems: 'center',
        borderColor: theme.colors.white,
        borderRadius: storySize / 2,
        borderWidth: 2,
        height: storySize,
        justifyContent: 'center',
        width: storySize,
      },
      storyButtonActive: { borderColor: theme.colors.accent },
      storyButtonPressed: { opacity: 0.8 },
      storyImage: { height: storyImageSize, width: storyImageSize },
      storyInner: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderRadius: (storySize - 8) / 2,
        height: storySize - 8,
        justifyContent: 'center',
        width: storySize - 8,
      },
      tag: {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.pill,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 2,
      },
      tagText: { fontFamily: theme.fonts.semibold, fontSize: theme.fontSizes.xs },
    });
  }, [theme]);
}
