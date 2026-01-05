import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Home } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { refereeTokens as tokens } from '@/src/modules/leagues/referee/constants/tokens';

export default function RefereeDetailScreen() {
  const { id } = useLocalSearchParams();
  const refereeId = Array.isArray(id) ? id[0] : id;
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <View style={[styles.headerBar, { paddingTop: 16 + insets.top }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color={tokens.colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push('/')}>
          <Home size={24} color={tokens.colors.textPrimary} />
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

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.lg,
  },
  headerBar: {
    alignItems: 'center',
    backgroundColor: tokens.colors.background,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  note: {
    color: tokens.colors.textMuted,
    fontSize: 12,
  },
  root: { backgroundColor: tokens.colors.background, flex: 1 },
  subtitle: {
    color: tokens.colors.textSecondary,
    fontSize: 14,
    marginBottom: tokens.spacing.xs,
  },
  title: {
    color: tokens.colors.textPrimary,
    fontSize: 20,
    fontWeight: '600',
    marginBottom: tokens.spacing.sm,
  },
});
