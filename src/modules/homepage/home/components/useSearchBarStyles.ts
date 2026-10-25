import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import type { useHomeTokens } from '../hooks/useHomeTokens';

type HomeTokens = ReturnType<typeof useHomeTokens>;

export function useSearchBarStyles(
  theme: HomeTokens['theme'],
  layout: HomeTokens['layout'],
  focused: boolean,
) {
  const { width, fontScale } = useWindowDimensions();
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
        backgroundColor: theme.mode === 'dark' ? '#07141F' : '#FFFFFF',
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        overflow: 'hidden',
        position: 'absolute',
        zIndex: 2,
      },
      overlayFill: {
        backgroundColor: theme.mode === 'dark' ? '#07141F' : '#FFFFFF',
        borderRadius: theme.radius.lg,
        ...StyleSheet.absoluteFill,
      },
      overlayRoot: {
        ...StyleSheet.absoluteFill,
      },
      overlaySurface: { backgroundColor: theme.mode === 'dark' ? '#07141F' : '#FFFFFF' },
      row: { alignItems: 'center', flexDirection: 'row' },
      searchbar: {
        borderColor: focused ? '#00F5A0' : 'rgba(0, 220, 155, 0.55)',
        borderWidth: focused ? 1.5 : 1,
        shadowColor: '#00F5A0',
        shadowOpacity: focused ? 0.45 : 0.12,
        shadowRadius: focused ? 10 : 3,
        shadowOffset: { width: 0, height: 0 },
        flex: 1,
      },
    };

    return styles;
  }, [focused, layout.searchHeight, theme]);

  const searchBarStyle = useMemo(
    () => [
      themedStyles.searchbar,
      {
        backgroundColor:
          theme.mode === 'dark' ? 'rgba(7, 20, 31, 0.88)' : 'rgba(255, 255, 255, 0.9)',
        borderRadius: theme.radius.pill,
        height: layout.searchHeight,
        minHeight: layout.searchHeight,
      },
    ],
    [themedStyles, theme.mode, theme.radius.pill, layout.searchHeight],
  );

  const inputStyle = useMemo(() => {
    const textStyle: TextStyle = {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.search.fontFamily,
      fontSize: width < 390 ? 9 : 10,
      fontWeight: '400',
      lineHeight: Math.round((width < 390 ? 9 : 10) * fontScale * 1.35),
      minHeight: 0,
      height: layout.searchHeight,
      includeFontPadding: false,
      textAlignVertical: 'center',
    };
    return [themedStyles.input, textStyle];
  }, [themedStyles, theme, layout.searchHeight, width, fontScale]);

  return { inputStyle, searchBarStyle, themedStyles };
}
