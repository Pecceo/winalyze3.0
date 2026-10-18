import { useMemo } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

export type ResearchScreenStyles = {
  card: ViewStyle;
  categoryContent: ViewStyle;
  categoryLabel: TextStyle;
  categoryLabelActive: TextStyle;
  categoryScroll: ViewStyle;
  categoryTab: ViewStyle;
  categoryTabActive: ViewStyle;
  container: ViewStyle;
  content: ViewStyle;
  description: TextStyle;
  filterBlock: ViewStyle;
  filterHeader: ViewStyle;
  filterLabel: TextStyle;
  filterValue: TextStyle;
  positionBtn: ViewStyle;
  positionBtnActive: ViewStyle;
  positionRow: ViewStyle;
  positionText: TextStyle;
  positionTextActive: TextStyle;
  resultsCount: TextStyle;
  resultsHeader: ViewStyle;
  resultsTitle: TextStyle;
  searchBtn: ViewStyle;
  searchBtnDisabled: ViewStyle;
  searchText: TextStyle;
  searchTextDisabled: TextStyle;
  slider: ViewStyle;
};

export function useResearchScreenStyles(): ResearchScreenStyles {
  const theme = useAppTheme();

  return useMemo(
    () => ({
      card: {
        backgroundColor: theme.colors.transparent,
        borderRadius: theme.radius.lg,
        borderWidth: 0,
        marginBottom: theme.spacing.md,
        padding: theme.spacing.md,
      },
      categoryContent: { gap: theme.spacing.sm, paddingHorizontal: theme.spacing.lg },
      categoryLabel: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(10, theme.fontSizes.xs - 1),
      },
      categoryLabelActive: { color: theme.colors.accent, fontFamily: theme.fonts.bold },
      categoryScroll: { marginBottom: theme.spacing.md, marginHorizontal: -theme.spacing.lg },
      categoryTab: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      categoryTabActive: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.accent,
      },
      container: { backgroundColor: theme.colors.transparent, flex: 1 },
      content: {
        paddingBottom: theme.spacing['5xl'],
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.md,
      },
      description: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.regular,
        fontSize: theme.fontSizes.xs,
        marginBottom: theme.spacing.md,
        textAlign: 'center',
      },
      filterBlock: { marginTop: theme.spacing.md },
      filterHeader: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.xs,
      },
      filterLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      filterValue: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.regular,
        fontSize: theme.fontSizes.sm,
      },
      positionBtn: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        flex: 1,
        paddingVertical: theme.spacing.sm,
      },
      positionBtnActive: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.accent,
      },
      positionRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
      positionText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(10, theme.fontSizes.xs - 1),
      },
      positionTextActive: { color: theme.colors.accent, fontFamily: theme.fonts.bold },
      resultsCount: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.regular,
        fontSize: theme.fontSizes.xs,
      },
      resultsHeader: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.sm,
        marginTop: theme.spacing.md,
      },
      resultsTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
      },
      searchBtn: {
        alignItems: 'center',
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        flexDirection: 'row',
        gap: theme.spacing.sm,
        justifyContent: 'center',
        paddingVertical: theme.spacing.md,
      },
      searchBtnDisabled: { borderColor: theme.colors.border },
      searchText: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.md,
        letterSpacing: 0.3,
      },
      searchTextDisabled: { color: theme.colors.textMuted },
      slider: { height: theme.spacing.xl },
    }),
    [theme],
  );
}
