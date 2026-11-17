import { useMemo } from 'react';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function useMatchdayMatchesStyles() {
  const theme = useAppTheme();
  const logoSize = Math.round(theme.spacing['4xl']);
  const scoreFontSize = Math.round(theme.fontSizes.lg + 2);
  const teamNameSize = Math.round((theme.fontSizes.xs + theme.fontSizes.sm) / 2);

  return useMemo(() => {
    const styles: {
      card: ViewStyle;
      centerCol: ViewStyle;
      container: ViewStyle;
      dayHeader: TextStyle;
      groupWrap: ViewStyle;
      liveDot: ViewStyle;
      livePill: ViewStyle;
      livePillText: TextStyle;
      postponedPill: ViewStyle;
      postponedPillText: TextStyle;
      recoverySection: ViewStyle;
      recoveryToggle: ViewStyle;
      recoveryTitle: TextStyle;
      recoveryNote: TextStyle;
      recoveryHeading: ViewStyle;
      recoveryCount: TextStyle;
      logo: ImageStyle;
      score: TextStyle;
      scoreLoser: TextStyle;
      scoreRow: ViewStyle;
      scoreSep: TextStyle;
      scoreWinner: TextStyle;
      shootoutScore: TextStyle;
      teamCol: ViewStyle;
      teamName: TextStyle;
      teamNameLoser: TextStyle;
      teamsRow: ViewStyle;
      time: TextStyle;
      touch: ViewStyle;
      touchContent: ViewStyle;
      winnerBanner: ViewStyle;
      winnerLabel: TextStyle;
      winnerLogo: ImageStyle;
      winnerTextWrap: ViewStyle;
      winnerTitle: TextStyle;
    } = {
      card: {
        backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        marginBottom: theme.spacing.sm,
        overflow: 'hidden',
      },
      centerCol: { alignItems: 'center', width: 82 },
      container: { backgroundColor: theme.colors.transparent, width: '100%' },
      dayHeader: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        letterSpacing: 0.5,
        marginBottom: theme.spacing.sm,
        textTransform: 'uppercase',
      },
      groupWrap: { marginBottom: theme.spacing.lg },
      liveDot: {
        backgroundColor: theme.colors.danger,
        borderRadius: 3,
        height: 5,
        width: 5,
      },
      livePill: {
        alignItems: 'center',
        backgroundColor: `${theme.colors.danger}29`,
        borderRadius: theme.radius.pill,
        flexDirection: 'row',
        gap: 4,
        marginTop: 3,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 1,
      },
      livePillText: {
        color: theme.colors.danger,
        fontFamily: theme.fonts.bold,
        fontSize: Math.max(8, theme.fontSizes.xs - 2),
        letterSpacing: 0.4,
      },
      postponedPill: {
        alignItems: 'center',
        backgroundColor: `${theme.colors.warning}22`,
        borderRadius: theme.radius.pill,
        justifyContent: 'center',
        marginTop: 3,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 2,
      },
      postponedPillText: {
        color: theme.colors.warning,
        fontFamily: theme.fonts.bold,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
        letterSpacing: 0.2,
      },
      recoverySection: {
        backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        marginTop: theme.spacing.md,
        paddingHorizontal: theme.spacing.md,
      },
      recoveryTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.md,
      },
      recoveryHeading: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: theme.spacing.xs },
      recoveryCount: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.sm },
      recoveryToggle: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.md,
        minHeight: 58,
      },
      recoveryNote: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        marginBottom: theme.spacing.md,
        paddingTop: theme.spacing.sm,
      },
      logo: {
        backgroundColor: theme.colors.transparent,
        height: logoSize,
        marginBottom: theme.spacing.xs,
        width: logoSize,
      },
      score: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: scoreFontSize,
      },
      scoreLoser: { color: theme.colors.textSecondary },
      scoreRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
      scoreSep: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: Math.round(theme.fontSizes.md),
      },
      scoreWinner: { color: theme.colors.accent },
      shootoutScore: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
        marginTop: 2,
      },
      teamCol: { alignItems: 'center', flex: 1, minWidth: 0 },
      teamName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: teamNameSize,
        textAlign: 'center',
      },
      teamNameLoser: { color: theme.colors.textSecondary },
      teamsRow: { alignItems: 'center', flexDirection: 'row' },
      time: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: Math.round(theme.fontSizes.lg),
      },
      touch: { borderRadius: theme.radius.lg },
      touchContent: {
        minHeight: 78,
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      winnerBanner: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        justifyContent: 'center',
        marginBottom: theme.spacing.lg,
        marginTop: theme.spacing.lg,
        paddingHorizontal: theme.spacing.md,
      },
      winnerLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
      },
      winnerLogo: {
        height: Math.round(theme.spacing['3xl']),
        width: Math.round(theme.spacing['3xl']),
      },
      winnerTextWrap: { alignItems: 'flex-start' },
      winnerTitle: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        textTransform: 'uppercase',
      },
    };

    return styles;
  }, [logoSize, scoreFontSize, teamNameSize, theme]);
}
