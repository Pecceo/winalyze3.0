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
      logo: ImageStyle;
      oddLabel: TextStyle;
      oddPill: ViewStyle;
      oddValue: TextStyle;
      oddsRow: ViewStyle;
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
        backgroundColor: theme.colors.transparent,
        borderRadius: theme.radius.lg,
        borderWidth: 0,
        marginBottom: theme.spacing.sm,
        overflow: 'hidden',
      },
      centerCol: { alignItems: 'center', width: 96 },
      container: { backgroundColor: theme.colors.transparent, width: '100%' },
      dayHeader: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        letterSpacing: 0.5,
        marginBottom: theme.spacing.sm,
        textTransform: 'uppercase',
      },
      groupWrap: { marginBottom: theme.spacing.md },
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
      logo: {
        backgroundColor: theme.colors.transparent,
        height: logoSize,
        marginBottom: theme.spacing.xs,
        width: logoSize,
      },
      oddLabel: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
      },
      oddPill: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt ?? theme.colors.background,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        flex: 1,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        justifyContent: 'center',
        paddingVertical: 5,
      },
      oddValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
      },
      oddsRow: {
        flexDirection: 'row',
        gap: theme.spacing.sm,
        marginTop: theme.spacing.sm,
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
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.md,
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
