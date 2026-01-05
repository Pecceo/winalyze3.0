// File: src/modules/leagues/quotes/components/steps/Step3.tsx
// Descrizione: Step 3 - Selezione squadra.
// Responsabilità: Presentare lista squadre (derivate dalla partita scelta).
// Utilizzo: <Step3 match={state.match} onSelect={handlers.handleTeamSelect} />

// Core
import React, { memo, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { AppEmptyState } from '@/shared/ui/states';

// Components
import { TeamList } from '../../components/TeamList';
// Constants
import { tokens } from '../../constants/tokens';
import { lq } from '../../i18n/register';
// Types
import type { Team, Fixture } from '../../services/schemas';

type TeamSummary = Pick<Team, 'id' | 'name'>;

const styles = StyleSheet.create({
  sectionPad: { padding: tokens.spacing.lg },
  title: {
    color: tokens.colors.text,
    fontSize: 18,
    fontWeight: '500',
    marginBottom: tokens.spacing.lg,
  },
});

export type Step3Props = {
  match: Pick<Fixture, 'home_team' | 'away_team'> | null;
  onSelect: (t: TeamSummary) => void;
};

const toTeamSummary = (team?: Team | null): TeamSummary | null => {
  if (!team?.id || !team.name) return null;
  return { id: team.id, name: team.name };
};

function Step3Base({ match, onSelect }: Step3Props) {
  const teams = useMemo(() => {
    if (!match) return [] as TeamSummary[];
    return [toTeamSummary(match.home_team), toTeamSummary(match.away_team)].filter(
      (team): team is TeamSummary => Boolean(team),
    );
  }, [match]);
  return (
    <View style={styles.sectionPad}>
      <Text accessibilityRole="header" style={styles.title}>
        {lq('selectTeam', 'Seleziona Squadra')}
      </Text>
      {teams.length === 0 ? (
        <AppEmptyState
          title={lq('emptyTeams', 'Nessuna squadra disponibile')}
          subtitle={lq('emptyTeamsSubtitle', "Seleziona un'altra partita per continuare")}
        />
      ) : (
        <TeamList teams={teams} onSelect={onSelect} />
      )}
    </View>
  );
}
export const Step3 = memo(Step3Base);
