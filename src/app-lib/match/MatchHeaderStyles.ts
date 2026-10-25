import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/core/theme';

const withAlpha = (hex: string, alpha: number): string => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return match
    ? `rgba(${parseInt(match[1], 16)}, ${parseInt(match[2], 16)}, ${parseInt(match[3], 16)}, ${alpha})`
    : hex;
};

export function createMatchHeaderStyles({
  centerColWidth,
  dateFontSize,
  logoImageSize,
  logoTileSize,
  penaltyDotSize,
  scoreDashWidth,
  scoreLineHeight,
  textMuted,
  textPrimary,
  textSecondary,
  theme,
}: {
  centerColWidth: number;
  dateFontSize: number;
  logoImageSize: number;
  logoTileSize: number;
  penaltyDotSize: number;
  scoreDashWidth: number;
  scoreLineHeight: number;
  textMuted: string;
  textPrimary: string;
  textSecondary: string;
  theme: AppTheme;
}) {
  return StyleSheet.create({
    awayEventRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'flex-end',
      minHeight: theme.spacing.xl,
    },
    awayScorers: { alignItems: 'flex-end', flex: 1, gap: theme.spacing.xs, minWidth: 0 },
    centerCol: {
      alignItems: 'center',
      flexShrink: 0,
      justifyContent: 'center',
      minHeight: logoTileSize,
      paddingHorizontal: theme.spacing.xs,
      width: centerColWidth,
    },
    centerLabel: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes['2xl'],
      marginTop: theme.spacing.sm,
    },
    compactHeader: {
      alignItems: 'center',
      backgroundColor: theme.colors.background,
      flexDirection: 'row',
      paddingBottom: theme.spacing.sm,
      paddingRight: theme.spacing.md,
    },
    compactIdentity: { flex: 1, gap: theme.spacing.xs, minWidth: 0 },
    compactResult: { alignItems: 'center', flexShrink: 1, maxWidth: '45%' },
    compactScore: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
    },
    compactTeam: {
      color: textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    dateBig: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: dateFontSize,
      includeFontPadding: false,
      lineHeight: Math.round(dateFontSize * 1.12),
      textAlign: 'center',
      width: '100%',
    },
    dcr: {
      color: textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      marginTop: theme.spacing.xs,
    },
    divider: {
      backgroundColor: withAlpha(textPrimary, 0.14),
      height: StyleSheet.hairlineWidth,
      marginBottom: theme.spacing.sm,
      marginTop: theme.spacing.sm,
    },
    eventIconWrap: {
      alignItems: 'center',
      height: theme.spacing.lg,
      justifyContent: 'center',
      width: theme.spacing.lg,
    },
    eventMinute: {
      color: textPrimary,
      flexShrink: 0,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
    },
    eventName: { color: textSecondary, flexShrink: 1, fontSize: theme.fontSizes.xs },
    expandButton: {
      alignItems: 'center',
      alignSelf: 'center',
      borderRadius: theme.radius.pill,
      marginTop: theme.spacing.xs,
      padding: theme.spacing.xs,
    },
    headerBackground: { paddingBottom: theme.spacing.md, width: '100%' },
    headerBar: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    headerContainer: { marginBottom: 0 },
    homeEventRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'flex-start',
      minHeight: theme.spacing.xl,
    },
    homeScorers: { alignItems: 'flex-start', flex: 1, gap: theme.spacing.xs, minWidth: 0 },
    iconButton: { margin: 0 },
    infoChip: {
      alignItems: 'center',
      backgroundColor: withAlpha(textPrimary, 0.08),
      borderRadius: theme.radius.md,
      flex: 1,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 7,
    },
    infoIcon: { height: 16, width: 16 },
    infoRow: { flexDirection: 'row', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.sm },
    infoText: { color: textPrimary, flexShrink: 1, fontSize: theme.fontSizes.xs },
    logoImage: { height: logoImageSize, width: logoImageSize },
    logoTile: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      height: logoTileSize,
      justifyContent: 'center',
      padding: theme.spacing.sm,
      width: logoTileSize,
    },
    metaSubtitle: {
      color: textMuted,
      fontSize: theme.fontSizes.xs,
      marginTop: 1,
      textAlign: 'center',
    },
    metaTitle: {
      color: textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      textAlign: 'center',
    },
    metaWrap: { alignItems: 'center', flex: 1, minWidth: 0 },
    score: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.display,
      includeFontPadding: false,
      lineHeight: scoreLineHeight,
      textAlignVertical: 'center',
    },
    scoreRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      minHeight: scoreLineHeight,
    },
    scoreSep: { backgroundColor: textMuted, borderRadius: 999, height: 2, width: scoreDashWidth },
    scorersBlock: { marginTop: theme.spacing.sm, paddingHorizontal: theme.spacing.sm },
    scorersRow: { flexDirection: 'row', gap: theme.spacing.md },
    shootoutAttempt: {
      alignItems: 'center',
      gap: 2,
      marginHorizontal: 2,
      minWidth: theme.spacing.lg,
    },
    shootoutAway: { alignItems: 'flex-end', flex: 1 },
    shootoutBlock: { marginTop: theme.spacing.sm, paddingHorizontal: theme.spacing.sm },
    shootoutDot: {
      borderColor: withAlpha(textPrimary, 0.55),
      borderRadius: penaltyDotSize / 2,
      borderWidth: 1,
      height: penaltyDotSize,
      width: penaltyDotSize,
    },
    shootoutDotMissed: { backgroundColor: theme.colors.danger },
    shootoutDotScored: { backgroundColor: theme.colors.success },
    shootoutHome: { alignItems: 'flex-start', flex: 1 },
    shootoutNumber: {
      color: textSecondary,
      fontSize: theme.fontSizes.xs,
      lineHeight: theme.fontSizes.xs + 2,
      textAlign: 'center',
    },
    shootoutRow: { flexDirection: 'row', gap: theme.spacing.md, marginTop: theme.spacing.xs },
    shootoutSeries: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', rowGap: 2 },
    shootoutTitle: {
      color: textMuted,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.4,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    statusLabel: {
      color: theme.colors.success,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.6,
      marginBottom: theme.spacing.xs,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    teamColumn: { alignItems: 'center', flex: 1, gap: theme.spacing.sm, minWidth: 0 },
    teamName: {
      color: textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      minHeight: 34,
      textAlign: 'center',
    },
    teamsRow: {
      alignItems: 'flex-start',
      flexDirection: 'row',
      marginTop: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
    },
    timeBig: {
      color: textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
      includeFontPadding: false,
      lineHeight: Math.round(theme.fontSizes.sm * 1.14),
      marginTop: 2,
      textAlign: 'center',
    },
  });
}
