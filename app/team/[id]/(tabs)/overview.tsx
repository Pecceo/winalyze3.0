import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTeamContext } from '@/app-lib/team/TeamContext';
import { TeamTabFrame } from '@/app-lib/team/TeamTabFrame';
import { TeamOverviewTabScreen } from '@/modules/team/overview';

export default function TeamOverviewTab() {
  const team = useTeamContext();

  return (
    <TeamTabFrame>
      {team ? (
        <TeamOverviewTabScreen
          teamId={team.teamId}
          teamData={{ name: team.teamName }}
          competitionScope={team.competitionScope}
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
  message: { color: '#E0E0E0' },
});
