// File: src/modules/homepage/home/components/SectionTitle.tsx
// Descrizione: Titolo sezione riusabile per la Home, con icona opzionale.

import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

interface SectionTitleProps {
  children: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}

export function SectionTitle({ children, icon }: SectionTitleProps) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    row: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
  });

  return (
    <View style={styles.row}>
      {icon ? (
        <MaterialCommunityIcons
          name={icon}
          size={theme.fontSizes.md}
          color={theme.colors.accent}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ) : null}
      <Text variant="sectionTitle">{children}</Text>
    </View>
  );
}
