// File: src/modules/match/upcoming/headtohead/components/TeamLogo.tsx
// Descrizione: Logo squadra con ripiego a iniziale.
// Responsabilità: Rendere l'immagine o il quadrato di ripiego. Nessuna logica.
// Utilizzo: Intestazione, lista sfide e stato prima sfida.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { withAlpha } from '@/shared/theme/color';

import type { H2HTeamIdentity } from '../types/domain';

export type TeamLogoProps = {
  team: H2HTeamIdentity;
  size: number;
  testID?: string;
};

export function TeamLogo({ team, size, testID }: TeamLogoProps) {
  const theme = useAppTheme();

  // StyleSheet.create resta fuori da useMemo: react-native/no-unused-styles risolve il
  // nome della stylesheet da node.parent.id, che un useMemo(() => StyleSheet.create(...))
  // non espone (l'arrow function non ha .id), e marcherebbe ogni stile come inutilizzato.
  const styles = StyleSheet.create({
    box: {
      alignItems: 'center',
      borderRadius: theme.radius.sm,
      height: size,
      justifyContent: 'center',
      width: size,
    },
    fallback: { backgroundColor: withAlpha(theme.colors.white, 0.08) },
    initial: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.bold,
      fontSize: Math.max(11, Math.round(size * 0.42)),
    },
  });

  const hasLogo = team.logo !== null && team.logo.length > 0;

  if (!hasLogo) {
    return (
      <View style={[styles.box, styles.fallback]} testID={testID} accessibilityLabel={team.name}>
        <Text style={styles.initial}>{team.name.slice(0, 1).toUpperCase()}</Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri: team.logo as string }}
      style={styles.box}
      contentFit="contain"
      cachePolicy="memory-disk"
      testID={testID}
      accessibilityLabel={team.name}
    />
  );
}
