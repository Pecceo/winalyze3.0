// Thin route: /match/completed/[id]/formations
// Responsabilità: leggere il parametro dinamico id, validarlo e delegare alla Screen del modulo in src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { MatchFormationsTabScreen } from '@/src/modules/match/completed/formations';

const Params = z.object({ id: z.string().min(1) });

export default function MatchCompletedFormationsRoute() {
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

  // Nota: questa Screen richiede info home/away (id, name/logo). In una thin route non facciamo fetch.
  // Se la route viene usata “standalone”, mostrerà la UI con fallback minimi.
  return (
    <MatchFormationsTabScreen
      fixtureId={fixtureId}
      home={{ id: fixtureId }}
      away={{ id: fixtureId }}
    />
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
