import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import type { useAppTheme } from '@/core/theme';

export type ResearchResultCardStyles = {
  avatar: ImageStyle;
  avatarWrap: ViewStyle;
  badge: ViewStyle;
  badgeText: TextStyle;
  card: ViewStyle;
  delayRow: ViewStyle;
  delayUnit: TextStyle;
  delayValue: TextStyle;
  footer: ViewStyle;
  header: ViewStyle;
  matchChip: ViewStyle;
  matchLabel: TextStyle;
  matchText: TextStyle;
  metaRow: ViewStyle;
  name: TextStyle;
  nameWrap: ViewStyle;
  statsBtn: ViewStyle;
  statsText: TextStyle;
  team: TextStyle;
  teamBlock: ViewStyle;
  teamLogo: ImageStyle;
  teamRow: ViewStyle;
  volumeChip: ViewStyle;
  volumeText: TextStyle;
};

export function createResearchResultCardStyles(
  theme: ReturnType<typeof useAppTheme>,
): ResearchResultCardStyles {
  return {
    avatar: { borderRadius: 17, height: 34, width: 34 },
    avatarWrap: {
      alignItems: 'center',
      backgroundColor: theme.colors.white,
      borderRadius: 19,
      height: 38,
      justifyContent: 'center',
      overflow: 'hidden',
      padding: 2,
      width: 38,
    },
    badge: {
      alignItems: 'center',
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      gap: 3,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
    },
    badgeText: { fontFamily: theme.fonts.semibold, fontSize: Math.max(10, theme.fontSizes.xs - 1) },
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      borderWidth: 0,
      marginBottom: theme.spacing.sm,
      padding: theme.spacing.md,
    },
    delayRow: { alignItems: 'flex-end', flexDirection: 'row', gap: theme.spacing.xs },
    delayUnit: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.regular,
      fontSize: theme.fontSizes.sm,
      paddingBottom: 3,
    },
    delayValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes['2xl'],
      lineHeight: theme.fontSizes['2xl'],
    },
    footer: { gap: theme.spacing.xs, marginTop: theme.spacing.md },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.sm,
    },
    matchChip: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: theme.spacing.xs },
    matchLabel: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
      width: 62,
    },
    matchText: {
      color: theme.colors.textPrimary,
      flexShrink: 1,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
    },
    metaRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.sm,
    },
    name: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
    },
    nameWrap: { flex: 1, minWidth: 0 },
    statsBtn: {
      alignSelf: 'flex-end',
      borderColor: theme.colors.accent,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    statsText: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    team: {
      color: theme.colors.textMuted,
      flexShrink: 1,
      fontFamily: theme.fonts.regular,
      fontSize: theme.fontSizes.xs,
    },
    teamBlock: {
      gap: 2,
      marginBottom: theme.spacing.sm,
      paddingLeft: 38 + theme.spacing.sm,
      paddingRight: theme.spacing.xs,
    },
    teamLogo: { borderRadius: 7, height: 14, width: 14 },
    teamRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.xs, minWidth: 0 },
    volumeChip: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.sm,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xs,
    },
    volumeText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
    },
  };
}
