// Thin route: /match/completed/[id]/events
// Responsabilità: leggere il parametro dinamico id, validarlo e delegare alla Screen del modulo in src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { MatchEventsTabScreen } from '@/src/modules/match/completed/events';
import { FixtureTeamsResolver } from '@/src/modules/match/shared/FixtureTeamsResolver';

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

  return (
    <FixtureTeamsResolver fixtureId={fixtureId}>
      {({ fixtureId: resolvedFixtureId, homeTeam, awayTeam }) => (
        <MatchEventsTabScreen
          fixtureId={resolvedFixtureId}
          home_team_id={homeTeam.id}
          away_team_id={awayTeam.id}
        />
      )}
    </FixtureTeamsResolver>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
