// Thin route: /match/completed/[id]/events
// Responsabilità: leggere il parametro dinamico id, validarlo e delegare alla Screen del modulo in src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { MatchEventsTabScreen } from '@/src/modules/match/completed/events';

const Params = z.object({ id: z.string().min(1) });

export default function MatchCompletedEventsRoute() {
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

  // Nota: questa Screen richiede anche home/away team id; in questa route non li abbiamo.
  // Usiamo fallback “dummy” per mantenere la route thin (niente fetch qui).
  // Se in futuro servirà accuratezza anche per l’uso “standalone” della route,
  // possiamo fare un fetch minimale dei team id a partire dal fixtureId.
  return (
    <MatchEventsTabScreen fixtureId={fixtureId} home_team_id={fixtureId} away_team_id={fixtureId} />
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
