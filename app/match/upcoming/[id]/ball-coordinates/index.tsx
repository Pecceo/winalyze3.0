// File: app/match/[id]/ball-coordinates/index.tsx
// Thin route per la tab "Coordinate tiri" dei match completati.
// Responsabilità: leggere il parametro dinamico id, validarlo e delegare a MatchBallCoordinatesTabScreen dal modulo src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { MatchBallCoordinatesTabScreen } from '@/src/modules/match/completed/ball-coordinates';

const Params = z.object({ id: z.string().min(1) });

export default function MatchBallCoordinatesRoute() {
  const { id } = useLocalSearchParams();
  const parsed = Params.safeParse({ id: Array.isArray(id) ? id[0] : (id ?? '') });

  if (!parsed.success) {
    return (
      <View style={styles.center}>
        <Text>Parametro partita non valido</Text>
      </View>
    );
  }

  const fixtureId = parsed.data.id;

  // In questa thin route non conosciamo i dettagli di team/logo: ci aspettiamo che la Screen
  // venga usata in un contesto dove home/away team sono già noti.
  // Per la route diretta /match/[id]/ball-coordinates assumiamo che MatchBallCoordinatesTabScreen
  // possa usare solo fixtureId o fallback interni; se in futuro serviranno dati extra,
  // questa route potrà essere estesa di conseguenza.

  return (
    <MatchBallCoordinatesTabScreen
      fixtureId={fixtureId}
      homeTeam={{ id: fixtureId, name: '', logo: null }}
      awayTeam={{ id: fixtureId, name: '', logo: null }}
    />
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
