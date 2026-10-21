import { useRouter } from 'expo-router';
import { BadgeAlert, ChevronRight, FileText, ShieldCheck } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Surface } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants';
import { withAlpha } from '../utils/color';

export function LegalLinksCard() {
  const theme = useAppTheme();
  const router = useRouter();
  const iconSize = Math.round(theme.fontSizes.md);

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      divider: ViewStyle;
      iconChip: ViewStyle;
      infoCol: ViewStyle;
      inner: ViewStyle;
      left: ViewStyle;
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
      iconChip: {
        alignItems: 'center',
        backgroundColor: withAlpha(theme.colors.textSecondary, 0.14),
        borderRadius: theme.radius.md,
        height: theme.spacing['3xl'],
        justifyContent: 'center',
        width: theme.spacing['3xl'],
      },
      infoCol: { flex: 1, minWidth: 0 },
      inner: { borderRadius: theme.radius.lg, overflow: 'hidden' },
      left: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
        gap: theme.spacing.md,
        minWidth: 0,
      },
      row: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: theme.spacing.xl,
        paddingVertical: theme.spacing.lg,
      },
      subtitle: { color: theme.colors.textMuted, marginTop: theme.spacing.xs },
      title: { color: theme.colors.textPrimary },
    };

    return next;
  }, [theme]);

  const items = [
    {
      icon: FileText,
      label: COPY.legalTerms,
      route: '/homepage/account/legal/terms',
      subtitle: COPY.legalTermsSubtitle,
      testID: 'account.legal.terms',
    },
    {
      icon: ShieldCheck,
      label: COPY.legalPrivacy,
      route: '/homepage/account/legal/privacy',
      subtitle: COPY.legalPrivacySubtitle,
      testID: 'account.legal.privacy',
    },
    {
      icon: BadgeAlert,
      label: COPY.legalResponsible,
      route: '/homepage/account/legal/gioco-responsabile',
      subtitle: COPY.legalResponsibleSubtitle,
      testID: 'account.legal.responsible',
    },
  ] as const;

  return (
    <Surface style={styles.container} elevation={1}>
      <View style={styles.inner}>
        {items.map((item, index) => {
          const Icon = item.icon;
          return (
            <View key={item.testID}>
              <Pressable
                onPress={() => router.push(item.route)}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                style={styles.row}
                testID={item.testID}
              >
                <View style={styles.left}>
                  <View style={styles.iconChip}>
                    <Icon size={iconSize} color={theme.colors.textSecondary} />
                  </View>
                  <View style={styles.infoCol}>
                    <Text variant="label" style={styles.title} numberOfLines={1}>
                      {item.label}
                    </Text>
                    <Text variant="caption" style={styles.subtitle} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  </View>
                </View>
                <ChevronRight size={iconSize} color={theme.colors.textSecondary} />
              </Pressable>
              {index < items.length - 1 ? <View style={styles.divider} /> : null}
            </View>
          );
        })}
      </View>
    </Surface>
  );
}
