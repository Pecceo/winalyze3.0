import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { List, Surface } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';

import { COPY } from '../constants';

export function LegalLinksCard() {
  const theme = useAppTheme();
  const router = useRouter();
  const iconSize = Math.round(theme.fontSizes.md);

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      divider: ViewStyle;
      inner: ViewStyle;
      row: ViewStyle;
      subtitle: TextStyle;
      title: TextStyle;
    } = {
      container: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        marginHorizontal: theme.spacing.xl,
        marginTop: theme.spacing.xl,
      },
      divider: { backgroundColor: theme.colors.border, height: StyleSheet.hairlineWidth },
      inner: { borderRadius: theme.radius.lg, overflow: 'hidden' },
      row: { paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.lg },
      subtitle: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.md },
      title: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.lg, fontWeight: '600' },
    };

    return next;
  }, [theme]);

  return (
    <Surface style={styles.container} elevation={1}>
      <View style={styles.inner}>
        <List.Item
          title={COPY.legalTerms}
          onPress={() => router.push('/legal/terms')}
          accessibilityRole="button"
          accessibilityLabel={COPY.legalTerms}
          titleStyle={styles.title}
          descriptionStyle={styles.subtitle}
          style={styles.row}
          testID="account.legal.terms"
          right={() => <ChevronRight size={iconSize} color={theme.colors.textSecondary} />}
        />
        <View style={styles.divider} />
        <List.Item
          title={COPY.legalPrivacy}
          onPress={() => router.push('/legal/privacy')}
          accessibilityRole="button"
          accessibilityLabel={COPY.legalPrivacy}
          titleStyle={styles.title}
          descriptionStyle={styles.subtitle}
          style={styles.row}
          testID="account.legal.privacy"
          right={() => <ChevronRight size={iconSize} color={theme.colors.textSecondary} />}
        />
        <View style={styles.divider} />
        <List.Item
          title={COPY.legalResponsible}
          onPress={() => router.push('/legal/responsible')}
          accessibilityRole="button"
          accessibilityLabel={COPY.legalResponsible}
          titleStyle={styles.title}
          descriptionStyle={styles.subtitle}
          style={styles.row}
          testID="account.legal.responsible"
          right={() => <ChevronRight size={iconSize} color={theme.colors.textSecondary} />}
        />
      </View>
    </Surface>
  );
}
