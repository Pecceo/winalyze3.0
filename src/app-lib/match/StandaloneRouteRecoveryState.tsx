import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { theme } from '@/core/theme';
import { matchDetailHref } from '@/shared/navigation/detailRoutes';
import { AppEmptyState } from '@/shared/ui/states';

type MatchStandaloneRouteRecoveryStateProps = {
  matchId?: string | null;
  sectionLabel: string;
  title: string;
};

const normalizeMatchId = (matchId?: string | null) => {
  if (typeof matchId !== 'string') return null;
  const trimmed = matchId.trim();
  return trimmed.length ? trimmed : null;
};

export function MatchStandaloneRouteRecoveryState({
  matchId,
  sectionLabel,
  title,
}: MatchStandaloneRouteRecoveryStateProps) {
  const normalizedMatchId = normalizeMatchId(matchId);
  const subtitle = normalizedMatchId
    ? `Apri la scheda completa della partita per caricare ${sectionLabel} con il contesto corretto.`
    : `Questo link non contiene i dati necessari per caricare ${sectionLabel}.`;

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <AppEmptyState
          title={title}
          subtitle={subtitle}
          actionLabel={normalizedMatchId ? 'Apri partita' : 'Apri home'}
          onAction={() => {
            if (normalizedMatchId) {
              router.replace(matchDetailHref(normalizedMatchId));
              return;
            }

            router.replace('/');
          }}
          secondaryActionLabel={normalizedMatchId ? 'Apri home' : undefined}
          onSecondaryAction={normalizedMatchId ? () => router.replace('/') : undefined}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  root: {
    backgroundColor: theme.colors.background,
    flex: 1,
  },
});
