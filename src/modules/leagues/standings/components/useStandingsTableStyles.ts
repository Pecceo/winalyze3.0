import { useMemo } from 'react';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/core/theme';

export function useStandingsTableStyles() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  return useMemo(() => {
    const styles: {
      arrowWrap: ViewStyle;
      cellSmall: TextStyle;
      drNegative: TextStyle;
      drPositive: TextStyle;
      headerCell: ViewStyle;
      headerLabel: TextStyle;
      headerRow: ViewStyle;
      headerSortContent: ViewStyle;
      fixedTeam: ViewStyle;
      formResults: ViewStyle;
      formResultChip: ViewStyle;
      formResultText: TextStyle;
      legendDot: ViewStyle;
      legendItem: ViewStyle;
      legendRow: ViewStyle;
      legendText: TextStyle;
      logo: ImageStyle;
      metricsRow: ViewStyle;
      metricsScroll: ViewStyle;
      pctStrong: TextStyle;
      points: TextStyle;
      rank: TextStyle;
      rankTop: TextStyle;
      row: ViewStyle;
      rowContent: ViewStyle;
      rowsContent: ViewStyle;
      scrollHint: ViewStyle;
      scrollHintText: TextStyle;
      teamCell: ViewStyle;
      teamName: TextStyle;
      table: ViewStyle;
      zoneBar: ViewStyle;
    } = {
      arrowWrap: { marginLeft: 2 },
      cellSmall: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        textAlign: 'center',
      },
      drNegative: { color: theme.colors.danger },
      drPositive: { color: theme.colors.accent },
      headerCell: { alignItems: 'center', justifyContent: 'center' },
      headerLabel: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(9, theme.fontSizes.xs - 2),
        letterSpacing: 0.4,
        textTransform: 'uppercase',
      },
      headerRow: {
        alignItems: 'center',
        flexDirection: 'row',
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.xs,
      },
      fixedTeam: {
        alignItems: 'center',
        flexDirection: 'row',
        minWidth: 0,
        paddingHorizontal: theme.spacing.xs,
      },
      headerSortContent: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
      },
      formResults: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: 3,
        justifyContent: 'center',
      },
      formResultChip: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        height: 18,
        justifyContent: 'center',
        width: 18,
      },
      formResultText: {
        fontFamily: theme.fonts.bold,
        fontSize: Math.max(8, theme.fontSizes.xs - 3),
      },
      legendDot: { borderRadius: 2, height: 8, width: 8 },
      legendItem: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.xs },
      legendRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.md,
        paddingHorizontal: theme.spacing.xs,
        paddingTop: theme.spacing.md,
      },
      legendText: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
      },
      logo: { height: 20, marginRight: theme.spacing.xs, width: 20 },
      metricsRow: { alignItems: 'center', flexDirection: 'row', minHeight: 38 },
      metricsScroll: { flex: 1, minWidth: 0 },
      pctStrong: { fontFamily: theme.fonts.bold },
      points: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
        textAlign: 'center',
      },
      rank: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        textAlign: 'center',
      },
      rankTop: { color: theme.colors.textPrimary, fontFamily: theme.fonts.bold },
      row: {
        backgroundColor: theme.colors.transparent,
        borderRadius: theme.radius.md,
        marginBottom: 4,
        overflow: 'hidden',
      },
      rowContent: {
        alignItems: 'center',
        flexDirection: 'row',
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.sm + 1,
      },
      rowsContent: { paddingBottom: theme.spacing['8xl'] + insets.bottom },
      scrollHint: {
        alignItems: 'flex-end',
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.xs,
      },
      scrollHintText: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
      },
      teamCell: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
        minWidth: 0,
        paddingRight: theme.spacing.xs,
      },
      teamName: {
        color: theme.colors.textPrimary,
        flexShrink: 1,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      table: { flex: 1, minHeight: 0 },
      zoneBar: { borderRadius: 2, bottom: 4, left: 0, position: 'absolute', top: 4, width: 3 },
    };

    return styles;
  }, [insets.bottom, theme]);
}
