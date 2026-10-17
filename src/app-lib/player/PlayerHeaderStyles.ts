import { StyleSheet } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';

import type { AppTheme } from '@/core/theme';

const withAlpha = (hex: string, alpha: number): string => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return hex;
  return `rgba(${parseInt(match[1], 16)}, ${parseInt(match[2], 16)}, ${parseInt(match[3], 16)}, ${alpha})`;
};

export function createPlayerHeaderStyles({
  avatarInnerSize,
  avatarSize,
  flagIconSize,
  insets,
  ringPadding,
  resolvedPrimary,
  seasonOptionMinWidth,
  seasonStripSidePadding,
  teamBadgeLogoSize,
  textPrimary,
  textSecondary,
  theme,
}: {
  avatarInnerSize: number;
  avatarSize: number;
  flagIconSize: number;
  insets: EdgeInsets;
  ringPadding: number;
  resolvedPrimary?: string;
  seasonOptionMinWidth: number;
  seasonStripSidePadding: number;
  teamBadgeLogoSize: number;
  textPrimary: string;
  textSecondary: string;
  theme: AppTheme;
}) {
  return StyleSheet.create({
    avatar: {
      alignItems: 'center',
      backgroundColor: theme.colors.white,
      borderRadius: avatarSize / 2,
      height: avatarSize,
      justifyContent: 'center',
      overflow: 'hidden',
      padding: ringPadding,
      width: avatarSize,
    },
    avatarButton: { borderRadius: avatarSize / 2 },
    avatarImage: {
      borderRadius: avatarInnerSize / 2,
      height: avatarInnerSize,
      width: avatarInnerSize,
    },
    avatarWrap: { position: 'relative' },
    captainBadge: {
      alignItems: 'center',
      backgroundColor: theme.colors.background,
      borderColor: theme.colors.warning,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      height: 22,
      justifyContent: 'center',
      position: 'absolute',
      right: -theme.spacing.xs,
      top: -theme.spacing.xs / 2,
      width: 22,
    },
    captainBadgeText: {
      color: theme.colors.warning,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
    },
    chip: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 5,
    },
    chipText: { color: textPrimary, fontSize: theme.fontSizes.xs },
    chipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
    },
    competitionBackdrop: {
      alignItems: 'stretch',
      backgroundColor: withAlpha(theme.colors.black, 0.64),
      flex: 1,
      justifyContent: 'flex-end',
    },
    competitionList: {
      paddingBottom: insets.bottom + theme.spacing.md,
      paddingTop: theme.spacing.xs,
    },
    competitionModalCard: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderTopLeftRadius: theme.radius.xl,
      borderTopRightRadius: theme.radius.xl,
      borderWidth: StyleSheet.hairlineWidth,
      maxHeight: '58%',
      width: '100%',
    },
    competitionModalTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.md,
    },
    competitionOption: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    competitionOptionActive: { backgroundColor: theme.colors.surfaceAlt },
    competitionOptionText: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.md },
    competitionOptionTextActive: { fontFamily: theme.fonts.semibold },
    competitionPill: {
      alignItems: 'center',
      backgroundColor: withAlpha(textPrimary, 0.16),
      borderColor: withAlpha(textPrimary, 0.36),
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      maxWidth: '100%',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 6,
    },
    competitionPillDisabled: { opacity: 0.72 },
    competitionPillLabel: {
      color: withAlpha(textPrimary, 0.72),
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    competitionPillText: {
      color: textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    competitionPillWrap: {
      alignItems: 'center',
      flex: 1,
      gap: 2,
      minWidth: 0,
    },
    countryFlag: {
      borderColor: withAlpha(textPrimary, 0.4),
      borderRadius: Math.round(flagIconSize / 2),
      borderWidth: StyleSheet.hairlineWidth,
      height: flagIconSize,
      width: flagIconSize,
    },
    headerBackground: { paddingBottom: theme.spacing.md, width: '100%' },
    headerBar: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    heroName: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xl,
    },
    heroRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
    },
    heroText: { flex: 1, minWidth: 0 },
    iconButton: { margin: 0 },
    imageViewerBackdrop: {
      backgroundColor: theme.colors.black,
      flex: 1,
    },
    imageViewerClose: {
      backgroundColor: withAlpha(theme.colors.white, 0.12),
      margin: 0,
      position: 'absolute',
      right: theme.spacing.md,
      top: insets.top + theme.spacing.md,
      zIndex: 2,
    },
    imageViewerContent: {
      alignItems: 'center',
      flexGrow: 1,
      justifyContent: 'center',
      padding: theme.spacing.lg,
    },
    imageViewerFrame: {
      aspectRatio: 1,
      maxWidth: 560,
      width: '100%',
    },
    imageViewerImage: {
      height: '100%',
      width: '100%',
    },
    imageViewerScroll: { flex: 1 },
    jerseyBadge: {
      alignItems: 'center',
      backgroundColor: theme.colors.background,
      borderColor: resolvedPrimary ?? theme.colors.borderStrong,
      borderRadius: theme.radius.sm,
      borderWidth: 2,
      bottom: -theme.spacing.xs / 2,
      height: 26,
      justifyContent: 'center',
      minWidth: 26,
      paddingHorizontal: 5,
      position: 'absolute',
      right: -theme.spacing.xs,
    },
    jerseyBadgeText: {
      color: theme.colors.white,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
    roleChip: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      flexShrink: 1,
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 4,
    },
    roleRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.sm,
    },
    roleText: {
      color: textPrimary,
      flexShrink: 1,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    seasonOption: {
      alignItems: 'center',
      backgroundColor: withAlpha(textPrimary, 0.1),
      borderColor: withAlpha(textPrimary, 0.16),
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      height: 30,
      justifyContent: 'center',
      minWidth: seasonOptionMinWidth,
      paddingHorizontal: theme.spacing.md,
    },
    seasonOptionActive: {
      backgroundColor: withAlpha(textPrimary, 0.32),
      borderColor: withAlpha(textPrimary, 0.74),
    },
    seasonOptionDisabled: { opacity: 0.56 },
    seasonOptionText: {
      color: textPrimary,
      fontSize: theme.fontSizes.xs,
    },
    seasonOptionTextActive: {
      fontFamily: theme.fonts.semibold,
    },
    seasonStrip: {
      marginBottom: theme.spacing.md,
      minHeight: 30,
    },
    seasonStripContent: {
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: seasonStripSidePadding,
    },
    teamLogo: {
      borderRadius: Math.round(teamBadgeLogoSize / 2),
      height: teamBadgeLogoSize,
      width: teamBadgeLogoSize,
    },
    teamName: { color: textSecondary, fontSize: theme.fontSizes.xs },
    teamRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      marginTop: theme.spacing.sm,
    },
  });
}
