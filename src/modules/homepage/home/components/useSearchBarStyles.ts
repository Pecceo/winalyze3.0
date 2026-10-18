import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import type { useHomeTokens } from '../hooks/useHomeTokens';

type HomeTokens = ReturnType<typeof useHomeTokens>;

export function useSearchBarStyles(theme: HomeTokens['theme'], layout: HomeTokens['layout']) {
  const themedStyles = useMemo(() => {
    const styles: {
      clearButton: ViewStyle;
      input: TextStyle;
      overlayBackdrop: ViewStyle;
      overlayContainer: ViewStyle;
      overlayFill: ViewStyle;
      overlayRoot: ViewStyle;
      overlaySurface: ViewStyle;
      row: ViewStyle;
      searchbar: ViewStyle;
    } = {
      clearButton: {
        height: layout.searchHeight - Math.max(theme.spacing.sm, 8),
        justifyContent: 'center',
        margin: 0,
        width: layout.searchHeight - Math.max(theme.spacing.sm, 8),
      },
      input: {
        paddingLeft: 0,
        paddingVertical: 0,
      },
      overlayBackdrop: {
        backgroundColor: theme.colors.black,
        opacity: 0.2,
        ...StyleSheet.absoluteFill,
      },
      overlayContainer: {
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        overflow: 'hidden',
        position: 'absolute',
        zIndex: 2,
      },
      overlayFill: {
        backgroundColor: theme.colors.glassOverlay,
        borderRadius: theme.radius.lg,
        ...StyleSheet.absoluteFill,
      },
      overlayRoot: {
        ...StyleSheet.absoluteFill,
      },
      overlaySurface: { backgroundColor: theme.colors.transparent },
      row: { alignItems: 'center', flexDirection: 'row' },
      searchbar: {
        flex: 1,
      },
    };

    return styles;
  }, [layout.searchHeight, theme]);

  const searchBarStyle = useMemo(
    () => [
      themedStyles.searchbar,
      {
        backgroundColor: theme.colors.searchPill,
        borderRadius: theme.radius.pill,
        height: layout.searchHeight,
        minHeight: layout.searchHeight,
      },
    ],
    [themedStyles, theme.colors.searchPill, theme.radius.pill, layout.searchHeight],
  );

  const inputStyle = useMemo(() => {
    const textStyle: TextStyle = {
      color: theme.colors.searchPillText,
      fontFamily: theme.textVariants.search.fontFamily,
      fontSize: theme.textVariants.search.fontSize,
      height: layout.searchHeight,
      includeFontPadding: false,
      textAlignVertical: 'center',
    };
    return [themedStyles.input, textStyle];
  }, [themedStyles, theme, layout.searchHeight]);

  return { inputStyle, searchBarStyle, themedStyles };
}
