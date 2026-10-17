import type { useAppTheme } from '@/core/theme';

export const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    banner: {
      backgroundColor: theme.colors.warning,
      borderRadius: theme.radius.md,
      marginBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    bannerText: {
      color: theme.colors.accentContrast,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    columnLeft: { flex: 1, marginRight: theme.spacing.sm, position: 'relative' },
    columnLineWrap: { opacity: 0.95, position: 'absolute', top: 0, width: 4, zIndex: 5 },
    columnRight: { flex: 1, marginLeft: theme.spacing.sm, position: 'relative' },
    columnsRow: { flex: 1, flexDirection: 'row', marginTop: theme.spacing.lg },
    content: {
      paddingBottom: theme.spacing.xxxl,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
    },
    lineHelp: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      marginBottom: theme.spacing.sm,
      textAlign: 'center',
    },
    lineSection: { alignItems: 'center', marginBottom: theme.spacing.lg },
    leagueRef: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      marginTop: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs / 1.5,
    },
    leagueRefText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
    },
    ringColumn: { alignItems: 'center', flex: 1 },
    ringsRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.lg,
      position: 'relative',
    },
    scroll: { backgroundColor: theme.colors.transparent, flex: 1 },
    section: { marginBottom: theme.spacing.lg },
    switchBtnPressed: { opacity: 0.7 },
    switchBtnWrap: {
      alignItems: 'center',
      height: Math.round(theme.spacing['4xl']),
      justifyContent: 'center',
      left: '50%',
      position: 'absolute',
      top: '50%',
      transform: [
        { translateX: -Math.round(theme.spacing['2xl']) },
        { translateY: -Math.round(theme.spacing['2xl']) },
      ],
      width: Math.round(theme.spacing['4xl']),
      zIndex: 10,
    },
  }) as const;
