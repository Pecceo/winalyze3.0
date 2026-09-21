// File: src/modules/match/upcoming/headtohead/screens/PreMatchHeadToHeadScreen.tsx
// Descrizione: Orchestratore della schermata Testa a testa pre-match.
// Responsabilita: Flag, stati di caricamento ed errore, prima sfida e scelta della vista per famiglia.
// Utilizzo: Invocata dalle route sottili tab e standalone.

import React, { useMemo } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import {
  isMatchPreMatchClassicMarketsEnabled,
  isMatchPreMatchHeadToHeadEnabled,
} from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import type { MarketFamily } from '@/shared/markets/types';
import { AppEmptyState } from '@/shared/ui/states';

import { FirstMeetingState } from '../components/FirstMeetingState';
import { useHeadToHead } from '../hooks/useHeadToHead';
import { mh, registerMatchHeadToHeadI18n } from '../i18n/register';
import type { H2HTeamIdentity } from '../types/domain';
import { ClassicHeadToHeadView } from '../views/ClassicHeadToHeadView';
import { StatisticsHeadToHeadView } from '../views/StatisticsHeadToHeadView';

export type PreMatchHeadToHeadScreenProps = {
  homeTeamId: string;
  awayTeamId: string;
  homeTeam: { name: string; logo?: string | null };
  awayTeam: { name: string; logo?: string | null };
  marketFamily?: MarketFamily;
};

export function PreMatchHeadToHeadScreen(props: PreMatchHeadToHeadScreenProps) {
  registerMatchHeadToHeadI18n();
  const theme = useAppTheme();
  const enabled = isMatchPreMatchHeadToHeadEnabled();
  const classicEnabled = isMatchPreMatchClassicMarketsEnabled();

  const styles = useMemo(
    () =>
      ({
        centered: {
          alignItems: 'center',
          flex: 1,
          justifyContent: 'center',
          padding: theme.spacing.xl,
        },
        screen: { flex: 1 },
        message: { color: theme.colors.textPrimary, marginTop: theme.spacing.sm },
      }) as const,
    [theme],
  );

  const {
    model,
    isLoading,
    isError,
    rivalry = { status: 'unknown' },
  } = useHeadToHead({
    homeTeamId: props.homeTeamId,
    awayTeamId: props.awayTeamId,
    enabled,
  });

  if (!enabled) {
    return (
      <View style={styles.centered} testID="screen.match.headtohead.disabled">
        <AppEmptyState
          title={mh('disabled', 'Testa a testa temporaneamente disabilitato')}
          testID="match.headtohead.disabled.empty"
        />
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centered} testID="screen.match.headtohead.loading">
        <ActivityIndicator size="large" color={theme.colors.accent} />
        <Text style={styles.message}>{mh('loading', 'Caricamento scontri diretti...')}</Text>
      </View>
    );
  }

  if (isError || !model) {
    return (
      <View style={styles.centered} testID="screen.match.headtohead.error">
        <AppEmptyState
          title={mh(
            'error.generic',
            'Si è verificato un errore durante il caricamento degli scontri diretti',
          )}
          testID="match.headtohead.error.empty"
        />
      </View>
    );
  }

  const homeTeam: H2HTeamIdentity = {
    name: props.homeTeam.name,
    logo: props.homeTeam.logo ?? null,
  };
  const awayTeam: H2HTeamIdentity = {
    name: props.awayTeam.name,
    logo: props.awayTeam.logo ?? null,
  };

  if (model.meetings.length === 0) {
    return (
      <FirstMeetingState model={model} homeTeam={homeTeam} awayTeam={awayTeam} rivalry={rivalry} />
    );
  }

  const viewProps = { model, homeTeam, awayTeam, rivalry };

  return (
    <View style={styles.screen} testID="screen.match.headtohead">
      {props.marketFamily === 'classic' && classicEnabled ? (
        <ClassicHeadToHeadView {...viewProps} />
      ) : (
        <StatisticsHeadToHeadView {...viewProps} />
      )}
    </View>
  );
}
