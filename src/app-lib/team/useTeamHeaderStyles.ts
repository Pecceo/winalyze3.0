import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';

const withAlpha = (hex: string, alpha: number): string => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return hex;
  const [, red, green, blue] = match;
  return `rgba(${parseInt(red, 16)}, ${parseInt(green, 16)}, ${parseInt(blue, 16)}, ${alpha})`;
};

const TEAM_HEADER_BACKDROP = 'rgba(0, 0, 0, 0.64)';

export function useTeamHeaderStyles({
  bottomInset,
  textPrimary,
}: {
  bottomInset: number;
  textPrimary: string;
}) {
  const theme = useAppTheme();
  return useMemo(() => {
    const logoSize = Math.round(theme.spacing['8xl']);
    const flagIconSize = Math.round(theme.spacing.xl);
    const skeletonColor = withAlpha(textPrimary, theme.mode === 'dark' ? 0.18 : 0.12);
    return StyleSheet.create({
      chip: {
        alignItems: 'center',
        backgroundColor: withAlpha(textPrimary, 0.12),
        borderColor: withAlpha(textPrimary, 0.22),
        borderRadius: theme.radius.pill,
        borderWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 5,
      },
      chipText: { color: textPrimary, flexShrink: 1, fontSize: theme.fontSizes.xs },
      chipsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.sm,
        marginTop: theme.spacing.md,
        paddingHorizontal: theme.spacing.sm,
      },
      competitionBackdrop: {
        alignItems: 'stretch',
        backgroundColor: TEAM_HEADER_BACKDROP,
        flex: 1,
        justifyContent: 'flex-end',
      },
      competitionList: {
        paddingBottom: bottomInset + theme.spacing.md,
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
      competitionPillWrap: { alignItems: 'center', flex: 1, gap: 2, minWidth: 0 },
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
      heroName: { color: textPrimary, fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.xl },
      heroRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.md,
        paddingHorizontal: theme.spacing.sm,
      },
      heroText: { flex: 1, minWidth: 0 },
      iconButton: { margin: 0 },
      logo: { borderRadius: theme.radius.md, height: logoSize, width: logoSize },
      logoPlaceholder: {
        backgroundColor: skeletonColor,
        borderRadius: theme.radius.md,
        height: logoSize,
        width: logoSize,
      },
      nameRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
      rankChip: {
        alignItems: 'center',
        alignSelf: 'flex-start',
        backgroundColor: withAlpha(textPrimary, 0.12),
        borderColor: withAlpha(textPrimary, 0.22),
        borderRadius: theme.radius.pill,
        borderWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        marginTop: theme.spacing.sm,
        maxWidth: '100%',
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 4,
      },
      rankLeague: { color: textPrimary, flexShrink: 1, fontSize: theme.fontSizes.xs },
      rankPosition: {
        color: textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.xs,
      },
    });
  }, [bottomInset, textPrimary, theme]);
}
