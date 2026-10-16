import { useMemo } from 'react';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function useTeamsCarouselStyles(width: number) {
  const theme = useAppTheme();
  const largeLogoSize = Math.round(clamp(width * 0.46, 140, 210));
  const smallLogoSize = Math.round(clamp(width * 0.16, 44, 64));
  const smallItemGap = theme.spacing.sm;
  const largeAreaHeight = largeLogoSize + theme.spacing['3xl'];

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      heroWrap: ViewStyle;
      largeArea: ViewStyle;
      largeItem: ViewStyle;
      largeItemActive: ViewStyle;
      largeItemInactive: ViewStyle;
      largeList: ViewStyle;
      largeLogo: ImageStyle;
      largeLogoPlaceholder: ViewStyle;
      largeLogoText: TextStyle;
      teamName: TextStyle;
      metaRow: ViewStyle;
      metaText: TextStyle;
      metaStrong: TextStyle;
      formRow: ViewStyle;
      formDot: ViewStyle;
      thumbItem: ViewStyle;
      thumbItemActive: ViewStyle;
      thumbItemInactive: ViewStyle;
      thumbList: ViewStyle;
      thumbListContent: ViewStyle;
      thumbLogo: ImageStyle;
      thumbLogoPlaceholder: ViewStyle;
      thumbLogoText: TextStyle;
      thumbSeparator: ViewStyle;
    } = {
      container: { flex: 1, paddingBottom: theme.spacing.xl },
      heroWrap: { alignItems: 'center', flex: 1, justifyContent: 'center' },
      largeArea: {
        alignItems: 'center',
        height: largeAreaHeight,
        justifyContent: 'center',
        width: '100%',
      },
      largeItem: { alignItems: 'center', justifyContent: 'center', width },
      largeItemActive: { opacity: 1, transform: [{ scale: 1 }] },
      largeItemInactive: { opacity: 0.4, transform: [{ scale: 0.82 }] },
      largeList: { flexGrow: 0, width: '100%' },
      largeLogo: { height: largeLogoSize, width: largeLogoSize },
      largeLogoPlaceholder: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
        borderColor: theme.colors.borderStrong,
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        height: largeLogoSize,
        justifyContent: 'center',
        width: largeLogoSize,
      },
      largeLogoText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes['2xl'],
      },
      teamName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.xl,
        marginTop: theme.spacing.md,
        textAlign: 'center',
      },
      metaRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        marginTop: theme.spacing.xs,
      },
      metaText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      metaStrong: { color: theme.colors.textPrimary, fontFamily: theme.fonts.semibold },
      formRow: { flexDirection: 'row', gap: 3 },
      formDot: { borderRadius: 4, height: 8, width: 8 },
      thumbItem: {
        alignItems: 'center',
        borderRadius: theme.radius.md,
        height: smallLogoSize,
        justifyContent: 'center',
        width: smallLogoSize,
      },
      thumbItemActive: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.accent,
        borderWidth: 2,
      },
      thumbItemInactive: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderWidth: 1,
      },
      thumbList: { flexGrow: 0, marginTop: theme.spacing['3xl'] },
      thumbListContent: { paddingHorizontal: theme.spacing.lg },
      thumbLogo: { height: smallLogoSize * 0.72, width: smallLogoSize * 0.72 },
      thumbLogoPlaceholder: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
        borderRadius: theme.radius.sm,
        height: smallLogoSize * 0.72,
        justifyContent: 'center',
        width: smallLogoSize * 0.72,
      },
      thumbLogoText: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
      },
      thumbSeparator: { width: smallItemGap },
    };

    return next;
  }, [largeAreaHeight, largeLogoSize, smallItemGap, smallLogoSize, theme, width]);

  return { largeInterval: width, smallItemWidth: smallLogoSize + smallItemGap, styles };
}
