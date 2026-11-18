import { useMemo } from 'react';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function useMatchdayMatchesStyles() {
  const theme = useAppTheme();
  const logoSize = Math.round(theme.spacing['3xl']);
  const liveLogoSize = Math.round(theme.spacing['4xl']);
  const scoreFontSize = Math.round(theme.fontSizes.lg + 2);
  const teamNameSize = Math.round((theme.fontSizes.xs + theme.fontSizes.sm) / 2);

  return useMemo(() => {
    const styles: {
      card: ViewStyle;
      cardLive: ViewStyle;
      centerCol: ViewStyle;
      centerColLive: ViewStyle;
      container: ViewStyle;
      dayHeader: TextStyle;
      finalPill: ViewStyle;
      finalPillText: TextStyle;
      groupWrap: ViewStyle;
      liveDot: ViewStyle;
      livePill: ViewStyle;
      livePillText: TextStyle;
      navigationChevron: ViewStyle;
      postponedPill: ViewStyle;
      postponedPillText: TextStyle;
      recoverySection: ViewStyle;
      recoveryToggle: ViewStyle;
      recoveryContent: ViewStyle;
      recoveryTitle: TextStyle;
      recoveryCount: TextStyle;
      logo: ImageStyle;
      logoLive: ImageStyle;
      score: TextStyle;
      scoreLive: TextStyle;
      scoreLoser: TextStyle;
      scoreRow: ViewStyle;
      scoreSep: TextStyle;
      scoreSepLive: TextStyle;
      scoreWinner: TextStyle;
      shootoutScore: TextStyle;
      teamCol: ViewStyle;
      teamName: TextStyle;
      teamNameLive: TextStyle;
      teamNameLoser: TextStyle;
      teamsRow: ViewStyle;
      time: TextStyle;
      timeLive: TextStyle;
      touch: ViewStyle;
      touchContent: ViewStyle;
      touchLive: ViewStyle;
      touchContentLive: ViewStyle;
      winnerBanner: ViewStyle;
      winnerLabel: TextStyle;
      winnerLogo: ImageStyle;
      winnerTextWrap: ViewStyle;
      winnerTitle: TextStyle;
    } = {
      card: {
        backgroundColor: '#111E2D',
        borderColor: '#2C4057',
        borderRadius: theme.radius.md,
        borderWidth: 1,
        marginBottom: theme.spacing.sm,
        marginHorizontal: 0,
        overflow: 'hidden',
        shadowColor: '#5284B5',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 7,
        elevation: 2,
      },
      cardLive: {
        backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        marginBottom: theme.spacing.sm,
        marginHorizontal: 0,
        overflow: 'hidden',
        shadowColor: 'transparent',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0,
        shadowRadius: 0,
        elevation: 0,
      },
      centerCol: { alignItems: 'center', minWidth: 82, paddingHorizontal: theme.spacing.xs },
      centerColLive: { alignItems: 'center', width: 82 },
      container: { backgroundColor: theme.colors.transparent, width: '100%' },
      finalPill: {
        alignItems: 'center',
        backgroundColor: 'rgba(50, 70, 93, 0.35)',
        borderColor: 'rgba(132, 160, 190, 0.24)',
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        justifyContent: 'center',
        marginBottom: 2,
        minWidth: 38,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 1,
      },
      finalPillText: {
        color: '#CBD8E7',
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(9, theme.fontSizes.xs - 2),
        letterSpacing: 0.25,
      },
      recoverySection: {
        marginTop: theme.spacing.sm,
        width: '100%',
      },
      recoveryToggle: {
        alignItems: 'center',
        backgroundColor: '#101B29',
        borderColor: '#2C4057',
        borderRadius: theme.radius.md,
        borderWidth: 1,
        flexDirection: 'row',
        gap: theme.spacing.sm,
        minHeight: 58,
        paddingHorizontal: theme.spacing.md,
      },
      recoveryContent: {
        paddingBottom: theme.spacing.xs,
        paddingTop: theme.spacing.sm,
      },
      recoveryTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.md,
      },
      recoveryCount: {
        color: theme.colors.textSecondary,
        flex: 1,
        fontSize: theme.fontSizes.sm,
      },
      dayHeader: {
        color: '#C4D1E1',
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
      navigationChevron: { marginLeft: theme.spacing.xs },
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
      logo: {
        backgroundColor: theme.colors.transparent,
        height: logoSize,
        marginBottom: theme.spacing.xs,
        width: logoSize,
      },
      logoLive: {
        backgroundColor: theme.colors.transparent,
        height: liveLogoSize,
        marginBottom: theme.spacing.xs,
        width: liveLogoSize,
      },
      score: {
        color: '#D4DFEC',
        fontFamily: theme.fonts.bold,
        fontSize: scoreFontSize,
      },
      scoreLive: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: scoreFontSize,
      },
      scoreLoser: { color: theme.colors.textSecondary },
      scoreRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
      scoreSep: {
        color: '#8292A7',
        fontFamily: theme.fonts.medium,
        fontSize: Math.round(theme.fontSizes.md),
      },
      scoreSepLive: {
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
        color: '#E7EEF7',
        fontFamily: theme.fonts.medium,
        fontSize: teamNameSize,
        textAlign: 'center',
      },
      teamNameLive: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: teamNameSize,
        textAlign: 'center',
      },
      teamNameLoser: { color: theme.colors.textSecondary },
      teamsRow: { alignItems: 'center', flexDirection: 'row' },
      time: {
        color: '#E7EEF7',
        fontFamily: theme.fonts.bold,
        fontSize: Math.round(theme.fontSizes.lg),
      },
      timeLive: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: Math.round(theme.fontSizes.lg),
      },
      touch: { borderRadius: theme.radius.md },
      touchLive: { borderRadius: theme.radius.lg },
      touchContent: {
        minHeight: 64,
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.xs,
        paddingVertical: theme.spacing.xs,
        width: '100%',
      },
      touchContentLive: {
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
  }, [liveLogoSize, logoSize, scoreFontSize, teamNameSize, theme]);
}
