import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Thin route: delega alla Screen del modulo src
import { useTeamContext } from '@/app-lib/team/TeamContext';
import { TeamTabFrame } from '@/app-lib/team/TeamTabFrame';
import { TeamStatisticsTabScreen } from '@/modules/team/statistics';

const EMPTY_MESSAGE_COLOR = '#E0E0E0';

export default function StatisticsRoute() {
  const team = useTeamContext();
  const { id } = useLocalSearchParams();
  const paramId = Array.isArray(id) ? id?.[0] : id;
  const teamId = team?.teamId ?? paramId;
  return (
    <TeamTabFrame>
      {teamId && String(teamId).length > 0 ? (
        <TeamStatisticsTabScreen
          teamId={String(teamId)}
          competitionScope={team?.competitionScope}
        />
      ) : (
        <View style={styles.center}>
          <Text style={styles.message}>Squadra non disponibile</Text>
        </View>
      )}
    </TeamTabFrame>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  message: { color: EMPTY_MESSAGE_COLOR },
});
