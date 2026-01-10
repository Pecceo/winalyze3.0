import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Home } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/src/core/theme';

export default function RefereeDetailScreen() {
  const theme = useAppTheme();
  const { id } = useLocalSearchParams();
  const refereeId = Array.isArray(id) ? id[0] : id;
  const insets = useSafeAreaInsets();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        content: {
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.lg,
        },
        headerBar: {
          alignItems: 'center',
          backgroundColor: theme.colors.background,
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingBottom: theme.spacing.lg,
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.lg + insets.top,
        },
        note: {
          color: theme.colors.textMuted,
          fontFamily: theme.fonts.medium,
          fontSize: theme.fontSizes.sm,
        },
        root: { backgroundColor: theme.colors.background, flex: 1 },
        subtitle: {
          color: theme.colors.textSecondary,
          fontFamily: theme.fonts.medium,
          fontSize: theme.fontSizes.sm,
          marginBottom: theme.spacing.xs,
        },
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.xl,
          marginBottom: theme.spacing.sm,
        },
      }),
    [insets.top, theme],
  );

  return (
    <View style={styles.root}>
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push('/')}>
          <Home size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Dettaglio arbitro</Text>
        <Text style={styles.subtitle}>ID: {refereeId ?? 'N/D'}</Text>
        <Text style={styles.note}>Schermata in lavorazione.</Text>
      </View>
    </View>
  );
}
