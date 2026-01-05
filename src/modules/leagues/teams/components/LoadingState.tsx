// File: src/modules/leagues/teams/components/LoadingState.tsx
// Descrizione: Stato di caricamento generico per il modulo leagues/teams.
// Responsabilità: Mostrare skeleton e messaggio di caricamento.
// Utilizzo: Usato da TeamList e potenzialmente da altre view del modulo.

// Import librerie di base
import { useMemo } from 'react';
import { View, useWindowDimensions } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { lt } from '../i18n/register';

export type LoadingStateProps = { message?: string };

export function LoadingState({ message }: LoadingStateProps) {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const largeSize = Math.round(Math.min(width * 0.58, 240));
  const smallSize = Math.round(Math.min(width * 0.16, 54));
  const skeletonColor =
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(14, 17, 20, 0.1)';
  const styles = useMemo(() => {
    const next: {
      caption: TextStyle;
      container: ViewStyle;
      largeSkeleton: ViewStyle;
      row: ViewStyle;
      smallSkeleton: ViewStyle;
    } = {
      caption: {
        color: theme.colors.textMuted,
        fontSize: theme.fontSizes.sm,
        marginTop: theme.spacing.md,
        textAlign: 'center',
      },
      container: {
        alignItems: 'center',
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.xl,
      },
      largeSkeleton: {
        backgroundColor: skeletonColor,
        borderRadius: largeSize,
        height: largeSize,
        width: largeSize,
      },
      row: {
        flexDirection: 'row',
        marginTop: theme.spacing.xl,
      },
      smallSkeleton: {
        backgroundColor: skeletonColor,
        borderRadius: theme.radius.md,
        height: smallSize,
        marginRight: theme.spacing.sm,
        width: smallSize,
      },
    };

    return next;
  }, [largeSize, skeletonColor, smallSize, theme]);
  const label = message ?? lt('loading', 'Caricamento squadre...');
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={styles.largeSkeleton} />
      <View style={styles.row} testID="teams-skeleton-list">
        {Array.from({ length: 6 }).map((_, i) => (
          <View key={i} style={styles.smallSkeleton} />
        ))}
      </View>
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

export { LoadingState as DefaultLoadingState };

// styles gestiti dentro LoadingState per usare theme centralizzato
