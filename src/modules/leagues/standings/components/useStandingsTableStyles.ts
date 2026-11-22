import { useMemo } from 'react';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function useStandingsTableStyles() {
  const theme = useAppTheme();

  return useMemo(() => {
    const styles: {
      cellSmall: TextStyle;
      dataRow: ViewStyle;
      fixedColumn: ViewStyle;
      fixedHeader: ViewStyle;
      fixedTeam: ViewStyle;
      formResults: ViewStyle;
      formResultChip: ViewStyle;
      formResultText: TextStyle;
      headerLabel: TextStyle;
      leaderLabel: TextStyle;
      logo: ImageStyle;
      metricsHeader: ViewStyle;
      metricsRow: ViewStyle;
      metricsScroll: ViewStyle;
      points: TextStyle;
      rank: TextStyle;
      rankTop: TextStyle;
      table: ViewStyle;
      tableColumns: ViewStyle;
      teamCell: ViewStyle;
      teamInfo: ViewStyle;
      teamName: TextStyle;
      zoneBar: ViewStyle;
    } = {
      cellSmall: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
        fontVariant: ['tabular-nums'],
        textAlign: 'center',
      },
      dataRow: {
        alignItems: 'center',
        borderBottomColor: theme.colors.border,
        borderBottomWidth: 1,
        flexDirection: 'row',
        minHeight: 38,
      },
      fixedColumn: { flexGrow: 0, flexShrink: 0 },
      fixedHeader: {
        alignItems: 'center',
        borderBottomColor: theme.colors.border,
        borderBottomWidth: 1,
        flexDirection: 'row',
        height: 38,
        paddingLeft: 8,
        paddingRight: 2,
      },
      fixedTeam: {
        minWidth: 0,
        paddingLeft: 8,
        paddingRight: 2,
        position: 'relative',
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
      headerLabel: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(9, theme.fontSizes.xs - 2),
        letterSpacing: 0.2,
        textAlign: 'center',
        textTransform: 'uppercase',
      },
      logo: { height: 18, marginRight: 3, width: 18 },
      metricsHeader: {
        alignItems: 'center',
        borderBottomColor: theme.colors.border,
        borderBottomWidth: 1,
        flexDirection: 'row',
        height: 38,
      },
      metricsRow: { alignItems: 'center', flexDirection: 'row' },
      metricsScroll: { flexGrow: 0, flexShrink: 0, minWidth: 0 },
      points: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: Math.max(10, theme.fontSizes.sm - 1),
        fontVariant: ['tabular-nums'],
        textAlign: 'center',
      },
      rank: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
        fontVariant: ['tabular-nums'],
        textAlign: 'center',
      },
      rankTop: { color: theme.colors.textPrimary, fontFamily: theme.fonts.bold },
      leaderLabel: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
        fontSize: Math.max(8, theme.fontSizes.xs - 3),
        letterSpacing: 0.4,
        marginTop: 2,
        textTransform: 'uppercase',
      },
      table: {
        borderColor: theme.colors.border,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        overflow: 'hidden',
      },
      tableColumns: { alignItems: 'stretch', flexDirection: 'row' },
      teamCell: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
        minWidth: 0,
      },
      teamInfo: {
        flex: 1,
        justifyContent: 'center',
        minWidth: 0,
      },
      teamName: {
        color: theme.colors.textPrimary,
        flexShrink: 1,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(10, theme.fontSizes.sm - 1),
      },
      zoneBar: {
        borderRadius: 3,
        bottom: 4,
        elevation: 1,
        left: 0,
        position: 'absolute',
        top: 4,
        width: 5,
        zIndex: 2,
      },
    };

    return styles;
  }, [theme]);
}
