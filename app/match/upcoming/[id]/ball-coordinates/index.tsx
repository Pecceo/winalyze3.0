// File: app/match/[id]/ball-coordinates/index.tsx
// Thin route per la tab "Coordinate tiri" dei match completati.
// Responsabilità: leggere il parametro dinamico id, validarlo e delegare a MatchBallCoordinatesTabScreen dal modulo src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { MatchBallCoordinatesTabScreen } from '@/src/modules/match/completed/ball-coordinates';
import { FixtureTeamsResolver } from '@/src/modules/match/shared/FixtureTeamsResolver';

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

  return (
    <FixtureTeamsResolver fixtureId={fixtureId}>
      {({ fixtureId: resolvedFixtureId, homeTeam, awayTeam }) => (
        <MatchBallCoordinatesTabScreen
          fixtureId={resolvedFixtureId}
          homeTeam={{
            id: homeTeam.id,
            name: homeTeam.name ?? null,
            logo: homeTeam.logo ?? null,
          }}
          awayTeam={{
            id: awayTeam.id,
            name: awayTeam.name ?? null,
            logo: awayTeam.logo ?? null,
          }}
        />
      )}
    </FixtureTeamsResolver>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
