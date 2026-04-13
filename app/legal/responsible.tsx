import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';

export default function ResponsibleScreen() {
  const theme = useAppTheme();
  const router = useRouter();

  const styles = useMemo(
    () =>
      ({
        backButton: {
          alignItems: 'center',
          flexDirection: 'row',
          marginBottom: theme.spacing.lg,
        },
        backText: { color: theme.colors.textSecondary, marginLeft: theme.spacing.sm },
        container: { backgroundColor: theme.colors.background, flex: 1 },
        content: { padding: theme.spacing.xl },
        paragraph: {
          color: theme.colors.textSecondary,
          lineHeight: theme.fontSizes.md * 1.6,
          marginTop: theme.spacing.md,
        },
        title: {
          color: theme.colors.textPrimary,
          fontSize: theme.fontSizes.xl,
          fontWeight: '700',
        },
      }) as const,
    [theme],
  );

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Indietro"
          style={styles.backButton}
        >
          <ArrowLeft size={18} color={theme.colors.textSecondary} />
          <Text variant="caption" style={styles.backText}>
            Indietro
          </Text>
        </TouchableOpacity>

        <Text variant="label" style={styles.title}>
          Gioco Responsabile
        </Text>
        <Text variant="caption" style={styles.paragraph}>
          Contenuto in aggiornamento. Le informazioni sul gioco responsabile verranno pubblicate
          qui.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
