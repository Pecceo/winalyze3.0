// File: src/shared/brand/WinalyzeWordmark.tsx
// Descrizione: Wordmark "WinAlyze" in Sora con la A in Win Green.

import React from 'react';
import { StyleSheet, Text, type TextStyle } from 'react-native';

import { BRAND_COLORS } from './markGeometry';

export type WinalyzeWordmarkProps = {
  fontSize?: number;
  color?: string;
  accentColor?: string;
  style?: TextStyle;
  testID?: string;
};

export function WinalyzeWordmark({
  fontSize = 30,
  color = BRAND_COLORS.chalk,
  accentColor = BRAND_COLORS.green,
  style,
  testID,
}: WinalyzeWordmarkProps) {
  return (
    <Text
      testID={testID}
      allowFontScaling={false}
      style={[styles.word, { color, fontSize }, style]}
    >
      Win<Text style={{ color: accentColor }}>A</Text>lyze
    </Text>
  );
}

const styles = StyleSheet.create({
  word: {
    fontFamily: 'Sora-Bold',
    letterSpacing: -0.5,
  },
});
