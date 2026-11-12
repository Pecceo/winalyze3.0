// File: src/modules/homepage/account/screens/AccountRoute.tsx
// Descrizione: Guard per la tab Account (feature flag + fallback UI).
// Responsabilità: Verificare lo stato della feature e delegare alla Screen del modulo.

import { useRouter } from 'expo-router';
import React, { useCallback, useMemo } from 'react';
import { TouchableOpacity, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text } from '@/core/theme';
import { useAccountTheme as useAppTheme } from '@/modules/homepage/account/components/accountTheme';

import { COPY } from '../constants';
import { isAccountEnabled } from '../services/flags';

import { AccountScreen } from './AccountScreen';

export function AccountRoute({ children }: { children?: React.ReactNode }): React.JSX.Element {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      backText: TextStyle;
      disabledContainer: ViewStyle;
      disabledText: TextStyle;
    } = {
      backText: { color: theme.colors.accent, fontWeight: '600' },
      disabledContainer: {
        alignItems: 'center',
        backgroundColor: theme.colors.background,
        flex: 1,
        justifyContent: 'center',
        padding: theme.spacing.md,
      },
      disabledText: {
        color: theme.colors.textPrimary,
        marginBottom: theme.spacing.sm,
        textAlign: 'center',
      },
    };

    return next;
  }, [theme]);

  const handleBack = useCallback(() => {
    if (router.canGoBack?.()) {
      router.back();
      return;
    }
    router.replace('/homepage/home');
  }, [router]);

  if (!isAccountEnabled()) {
    return (
      <View style={styles.disabledContainer} testID="screen.account.disabled">
        <Text style={styles.disabledText}>{COPY.disabled}</Text>
        <TouchableOpacity
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel={COPY.back}
          accessibilityHint="Torna alla schermata precedente"
          testID="account.disabled.back"
        >
          <Text style={styles.backText}>{COPY.back}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return <>{children ?? <AccountScreen />}</>;
}
