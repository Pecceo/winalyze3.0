import { Image as ExpoImage, type ImageProps as ExpoImageProps } from 'expo-image';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { isRemoteImageSourceAllowed } from '@/shared/media/rightsSafeRemoteMedia';

export type SafeImageProps = ExpoImageProps;

/**
 * Central image boundary for application media.
 *
 * Development keeps the existing data-rich UI. Release builds only load remote images from
 * explicitly approved, WinAlyze-controlled hosts. Sports-provider logos and photos therefore
 * become a neutral placeholder instead of being downloaded or displayed without verified rights.
 */
export const Image = memo(function SafeImage({ source, style, ...props }: SafeImageProps) {
  if (isRemoteImageSourceAllowed(source)) {
    const imageProps = source === undefined ? props : { ...props, source };
    return style === undefined ? <ExpoImage {...imageProps} /> : <ExpoImage {...imageProps} style={style} />;
  }

  return (
    <View
      accessibilityLabel={props.accessibilityLabel}
      accessibilityRole="image"
      style={[styles.placeholder, style as StyleProp<ViewStyle>]}
      testID={props.testID}
    >
      <View style={styles.placeholderMark} />
    </View>
  );
});

const COLORS = {
  placeholderBackground: '#323942',
  placeholderBorder: 'rgba(255, 255, 255, 0.22)',
  placeholderMark: 'rgba(255, 255, 255, 0.32)',
} as const;

const styles = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    backgroundColor: COLORS.placeholderBackground,
    borderColor: COLORS.placeholderBorder,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  placeholderMark: {
    backgroundColor: COLORS.placeholderMark,
    borderRadius: 999,
    height: '36%',
    minHeight: 2,
    minWidth: 2,
    width: '36%',
  },
});
