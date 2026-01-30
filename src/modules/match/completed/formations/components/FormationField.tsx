// File: src/modules/match/completed/formations/components/FormationField.tsx
// Descrizione: Campo intero con linee, due metà, e loghi semi-trasparenti
// Responsabilità: Renderizzare lo sfondo del campo e ospitare i due PlayersGrid come overlay.
// Utilizzo: Usato da `MatchFormationsTabScreen`.

import React, { useMemo } from 'react';
import { View } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function FormationField({ children }: { children?: React.ReactNode }) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        centerCircle: {
          borderColor: theme.colors.borderStrong,
          borderRadius: 30,
          borderWidth: 1,
          height: 60,
          left: '50%',
          position: 'absolute',
          top: '50%',
          transform: [{ translateX: -30 }, { translateY: -30 }],
          width: 60,
        },
        container: {
          alignSelf: 'center',
          aspectRatio: 1 / 2.4,
          backgroundColor: theme.colors.transparent,
          borderColor: theme.colors.borderStrong,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          overflow: 'hidden',
          position: 'relative',
          width: '100%',
        },
        content: {
          flex: 1,
          position: 'relative',
        },
        goalArea: {
          alignSelf: 'center',
          borderBottomWidth: 1,
          borderColor: theme.colors.borderStrong,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          height: '10%',
          position: 'absolute',
          top: 0,
          width: '40%',
        },
        goalAreaBottom: {
          alignSelf: 'center',
          borderColor: theme.colors.borderStrong,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderTopWidth: 1,
          bottom: 0,
          height: '10%',
          position: 'absolute',
          width: '40%',
        },
        markings: {
          alignItems: 'center',
          bottom: 0,
          justifyContent: 'center',
          left: 0,
          opacity: 0.7,
          position: 'absolute',
          right: 0,
          top: 0,
        },
        midline: {
          backgroundColor: theme.colors.borderStrong,
          height: 1,
          position: 'absolute',
          top: '50%',
          width: '100%',
        },
        penalty: {
          alignSelf: 'center',
          borderBottomWidth: 1,
          borderColor: theme.colors.borderStrong,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          height: '22%',
          position: 'absolute',
          top: 0,
          width: '70%',
        },
        penaltyBottom: {
          alignSelf: 'center',
          borderColor: theme.colors.borderStrong,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderTopWidth: 1,
          bottom: 0,
          height: '22%',
          position: 'absolute',
          width: '70%',
        },
      }) as const,
    [theme],
  );

  return (
    <View style={styles.container}>
      <View pointerEvents="none" style={styles.markings}>
        <View style={styles.penalty} />
        <View style={styles.goalArea} />
        <View style={styles.midline} />
        <View style={styles.penaltyBottom} />
        <View style={styles.goalAreaBottom} />
        <View style={styles.centerCircle} />
      </View>

      <View style={styles.content}>{children}</View>
    </View>
  );
}
