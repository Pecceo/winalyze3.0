import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { LEAGUE_HEADER_COLORS as colors } from './leagueHeaderTokens';

export function useLeagueHeaderStyles() {
  const theme = useAppTheme();
  return useMemo(
    () =>
      StyleSheet.create({
        countryFlag: { borderRadius: 2, height: 15, width: 22 },
        gradient: { ...StyleSheet.absoluteFill, opacity: 0.7 },
        headerBackground: { backgroundColor: colors.base, overflow: 'hidden' },
        headerBar: {
          alignItems: 'center',
          flexDirection: 'row',
          height: 52,
          justifyContent: 'space-between',
          paddingHorizontal: 12,
        },
        headerBarClip: { overflow: 'hidden' },
        heroName: {
          color: colors.white,
          flexShrink: 1,
          fontFamily: theme.fonts.semibold,
          fontSize: 21,
        },
        heroRow: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingHorizontal: 18 },
        heroText: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: 8, minWidth: 0 },
        hidden: { opacity: 0 },
        iconButton: { margin: 0 },
        logo: { height: '100%', width: '100%' },
        logoFallback: { color: colors.white, fontFamily: theme.fonts.bold, fontSize: 22 },
        logoWrap: {
          alignItems: 'center',
          backgroundColor: colors.transparent,
          justifyContent: 'center',
        },
        retry: { justifyContent: 'center', minHeight: 44, paddingHorizontal: 10 },
        retryText: { color: colors.retry, fontFamily: theme.fonts.semibold },
        seasonBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.backdrop },
        seasonList: { padding: 12 },
        seasonListScroll: { flexGrow: 0 },
        seasonModalHeader: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingVertical: 8,
        },
        seasonModalPanel: {
          backgroundColor: theme.colors.surface,
          borderRadius: 18,
          maxHeight: '75%',
          maxWidth: 380,
          overflow: 'hidden',
          width: '100%',
        },
        seasonModalRoot: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: 20 },
        seasonModalTitle: {
          color: theme.colors.textPrimary,
          flexShrink: 1,
          fontFamily: theme.fonts.semibold,
          fontSize: 16,
        },
        seasonOption: {
          alignItems: 'center',
          borderRadius: 10,
          flexDirection: 'row',
          justifyContent: 'space-between',
          minHeight: 48,
          padding: 12,
        },
        seasonOptionPressed: { opacity: 0.7 },
        seasonOptionSelected: { backgroundColor: theme.colors.surfaceAlt },
        seasonOptionText: { color: theme.colors.textPrimary, flexShrink: 1, fontSize: 15 },
        seasonOptionTextSelected: { color: theme.colors.accent, fontFamily: theme.fonts.semibold },
        seasonPill: {
          alignItems: 'center',
          backgroundColor: colors.controlBackground,
          borderColor: colors.controlBorder,
          borderRadius: 24,
          borderWidth: 1,
          flexDirection: 'row',
          gap: 6,
          maxWidth: '65%',
          minHeight: 44,
          paddingHorizontal: 16,
        },
        seasonPillPressed: { opacity: 0.7 },
        seasonPillText: { color: colors.white, fontFamily: theme.fonts.semibold, fontSize: 13 },
        statusRow: {
          alignItems: 'center',
          backgroundColor: colors.status,
          flexDirection: 'row',
          gap: 10,
          paddingHorizontal: 16,
          paddingVertical: 8,
        },
        statusText: { color: colors.white, flex: 1, fontSize: 13 },
        visible: { opacity: 1 },
        watermark: { bottom: -25, height: 220, position: 'absolute', right: -24, width: 220 },
      }),
    [theme],
  );
}
