import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/core/theme';

export const createClassicCompareStyles = (theme: AppTheme) => {
  const storySize = Math.round(theme.spacing['6xl']);

  return StyleSheet.create({
    categoryHeaderRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: theme.spacing.sm,
    },
    comboDropdownItem: {
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    comboDropdownItemActive: {
      backgroundColor: theme.colors.success,
    },
    comboDropdownItemLabel: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    comboDropdownItemLabelActive: {
      color: theme.colors.accentContrast,
      fontFamily: theme.fonts.semibold,
    },
    comboDropdownLabel: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      marginRight: theme.spacing.sm,
      textAlign: 'left',
    },
    comboDropdownMenu: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.borderStrong,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      marginTop: theme.spacing.xs,
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: theme.spacing.xs,
      width: '100%',
    },
    comboDropdownPressed: { opacity: 0.86 },
    comboDropdownTrigger: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.borderStrong,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      width: '100%',
    },
    comboDropdownWrap: {
      alignItems: 'center',
      marginBottom: theme.spacing.sm,
      marginTop: theme.spacing.lg,
      width: '100%',
    },
    comboSegnaToggleChip: {
      borderColor: theme.colors.borderStrong,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: Math.max(4, Math.round(theme.spacing.xs)),
    },
    comboSegnaToggleChipActive: {
      backgroundColor: theme.colors.success,
      borderColor: theme.colors.success,
    },
    comboSegnaToggleLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      maxWidth: 108,
      textAlign: 'center',
    },
    comboSegnaToggleLabelActive: {
      color: theme.colors.accentContrast,
    },
    comboSegnaToggleWrap: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.sm,
    },
    content: {
      paddingBottom: theme.spacing.xxxl,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
    },
    dnbLogoWrap: {
      marginBottom: theme.spacing.md,
    },
    firstHalfSection: {
      marginTop: theme.spacing.xl,
    },
    firstHalfTitle: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      marginBottom: theme.spacing.sm,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    lineChip: {
      borderColor: theme.colors.borderStrong,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    lineChipActive: {
      backgroundColor: theme.colors.success,
      borderColor: theme.colors.success,
    },
    lineChipLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    lineChipLabelActive: { color: theme.colors.accentContrast },
    lineChipPressed: { opacity: 0.82 },
    linesRow: {
      alignSelf: 'center',
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
      justifyContent: 'center',
      marginBottom: theme.spacing.sm,
      marginTop: theme.spacing.sm,
    },
    multigolLinesRow: {
      marginTop: theme.spacing.md,
    },
    periodToggleChip: {
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: Math.max(4, Math.round(theme.spacing.xs)),
    },
    periodToggleChipActive: {
      backgroundColor: theme.colors.success,
    },
    periodToggleChipLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    periodToggleChipLabelActive: {
      color: theme.colors.accentContrast,
    },
    periodToggleLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    periodToggleRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.xs,
      marginTop: theme.spacing.sm,
      width: '100%',
    },
    periodToggleWrap: {
      borderColor: theme.colors.borderStrong,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      flexDirection: 'row',
      padding: Math.max(2, Math.round(theme.spacing.xs / 2)),
    },
    ringItem: {
      alignItems: 'center',
      width: 122,
    },
    ringItemSingleRow: {
      flex: 1,
      maxWidth: 122,
      minWidth: 90,
      width: 'auto',
    },
    ringTopLabel: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      marginBottom: theme.spacing.sm,
      textAlign: 'center',
    },
    ringsGrid: {
      alignItems: 'flex-start',
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
      justifyContent: 'center',
    },
    ringsGridBtts: {
      flexWrap: 'nowrap',
      width: '100%',
    },
    ringsGridSingleRow: {
      flexWrap: 'nowrap',
      gap: theme.spacing.sm,
      justifyContent: 'space-between',
      width: '100%',
    },
    ringsSection: {
      marginTop: theme.spacing.lg,
    },
    scroll: { backgroundColor: theme.colors.transparent, flex: 1 },
    selectedLabel: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
      letterSpacing: 1.2,
      textAlign: 'center',
      textTransform: 'uppercase',
      width: 190,
    },
    selectedUnderline: {
      backgroundColor: theme.colors.accent,
      borderRadius: 999,
      height: 2,
      marginTop: theme.spacing.xs,
      width: '35%',
    },
    selectedWrap: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    storiesContent: {
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    storiesRow: { marginBottom: theme.spacing.sm },
    storyButton: {
      alignItems: 'center',
      borderColor: theme.colors.white,
      borderRadius: storySize / 2,
      borderWidth: 2,
      height: storySize,
      justifyContent: 'center',
      width: storySize,
    },
    storyButtonActive: { borderColor: theme.colors.accent },
    storyButtonPressed: { opacity: 0.8 },
    storyInner: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: (storySize - 8) / 2,
      height: storySize - 8,
      justifyContent: 'center',
      width: storySize - 8,
    },
    storyTextBottom: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
      textAlign: 'center',
      width: 50,
    },
    storyTextBottomActive: {
      color: theme.colors.textSecondary,
    },
    storyTextTop: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
      width: 60,
    },
    storyTextTopActive: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
    },
    teamLogo: {
      height: 28,
      width: 28,
    },
    teamLogoFallback: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: 14,
      height: 28,
      justifyContent: 'center',
      width: 28,
    },
    teamLogoFallbackText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
    },
    uoTeamLogoCell: {
      alignItems: 'center',
      flex: 1,
      justifyContent: 'center',
      paddingBottom: Math.max(2, Math.round(theme.spacing.xs / 2)),
      paddingTop: Math.max(2, Math.round(theme.spacing.xs / 2)),
    },
    uoTeamLogosRow: {
      marginBottom: Math.max(2, Math.round(theme.spacing.xs / 2)),
    },
    uoTeamRingCell: {
      alignItems: 'center',
      flex: 1,
      justifyContent: 'center',
      minHeight: 106,
      paddingVertical: Math.max(2, Math.round(theme.spacing.xs / 2)),
    },
    uoTeamRow: {
      flexDirection: 'row',
      gap: Math.max(4, Math.round(theme.spacing.xs)),
      justifyContent: 'space-between',
      width: '100%',
    },
    uoTeamTable: {
      gap: Math.max(4, Math.round(theme.spacing.xs / 2)),
      marginHorizontal: theme.spacing.sm,
    },
  });
};

export type ClassicCompareStyles = ReturnType<typeof createClassicCompareStyles>;
