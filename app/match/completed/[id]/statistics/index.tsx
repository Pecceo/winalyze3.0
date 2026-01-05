// Thin route: /match/completed/[id]/statistics
// Responsabilità: leggere il parametro dinamico id, validarlo e delegare alla Screen del modulo in src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { MatchStatisticsTabScreen } from '@/src/modules/match/completed/statistics';

const Params = z.object({ id: z.string().min(1) });

export default function MatchCompletedStatisticsRoute() {
  const { id } = useLocalSearchParams();
  const parsed = Params.safeParse({ id: Array.isArray(id) ? id[0] : id ?? '' });

  if (!parsed.success) {
    return (
      <View style={styles.center}>
        <Text>Parametro partita non valido</Text>
      </View>
    );
  }

  return <MatchStatisticsTabScreen fixtureId={parsed.data.id} />;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
