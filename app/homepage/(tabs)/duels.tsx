// File: app/homepage/duels/index.tsx
// Descrizione: Route file-based per la feature Duels (ex Compare Teams).
// Responsabilita: Schermo sottile che delega al modulo src/modules/homepage/duels.
// Utilizzo: Navigazione da homepage/leagues -> duels wizard.

import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { DuelsTeamsScreen } from '@/modules/homepage/duels/screens/DuelsTeamsScreen';
import { isDuelsEnabled } from '@/src/core/flags';
import { t } from '@/src/core/i18n';
import { Text as AppText, useAppTheme } from '@/src/core/theme';

export default function Route() {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      backText: TextStyle;
      disabledContainer: ViewStyle;
      disabledText: TextStyle;
    } = {
      backText: { color: theme.colors.accent, fontFamily: theme.fonts.semibold },
      disabledContainer: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        flex: 1,
        justifyContent: 'center',
        padding: theme.spacing.lg,
      },
      disabledText: {
        color: theme.colors.textPrimary,
        marginBottom: theme.spacing.sm,
        textAlign: 'center',
      },
    };

    return next;
  }, [theme]);

  if (!isDuelsEnabled()) {
    return (
      <View style={styles.disabledContainer}>
        <AppText style={styles.disabledText}>
          {t('compare.disabled', 'Funzione temporaneamente disabilitata')}
        </AppText>
        <AppText style={styles.backText} onPress={() => router.back()}>
          {t('compare.back')}
        </AppText>
      </View>
    );
  }

  return <DuelsTeamsScreen />;
}
