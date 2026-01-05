// File: src/modules/match/completed/formations/components/TeamHeader.tsx
// Descrizione: Header squadra (logo, nome e modulo/formazione).
// Responsabilità: Presentazione compatta dei dati squadra per la schermata Formations.
// Utilizzo: Usato da `MatchFormationsTabScreen` per Home e Away.

// Import librerie esterne
import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import stili o tema
import { tokens } from '../constants/ui';

export function TeamHeader({
  logo,
  name,
  module,
}: {
  logo?: string;
  name?: string;
  module?: string;
}) {
  return (
    <View style={styles.container}>
      {logo ? <Image source={{ uri: logo }} style={styles.logo} contentFit="contain" /> : null}
      <Text style={styles.name} numberOfLines={1}>
        {name ?? ''}
      </Text>
      {module ? (
        <Text style={styles.module} numberOfLines={1}>
          {module}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  logo: { height: 32, width: 32 },
  module: { color: tokens.colors.textSecondary, fontSize: 12, marginTop: 2 },
  name: { color: tokens.colors.textPrimary, fontWeight: '500', marginTop: 8 },
});
