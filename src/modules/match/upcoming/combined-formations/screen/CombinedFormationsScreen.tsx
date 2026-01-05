// File: src/modules/match/upcoming/combined-formations/screen/CombinedFormationsScreen.tsx
// Descrizione: Schermata combined-formations (pre-match) che orchestra controlli, campo e previsioni.
// Responsabilità: Delegare a hook e componenti il caricamento e mostrare stati di errore/loading.
// Utilizzo: Richiamata dalla route di match upcoming.

// Import librerie di base
import React, { useEffect } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { track } from '@/core/analytics';
import { isMatchPreMatchCombinedFormationsEnabled } from '@/core/flags';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { ControlCard, Field, LoadingState, PredictionsList } from '../components';
import { combinedTokens } from '../constants/tokens';
import { useCombinedFormations } from '../hooks/useCombinedFormations';
import { usePredictions } from '../hooks/usePredictions';
import { cf, registerMatchCombinedFormationsI18n } from '../i18n/register';

// Contratto minimo: accetta matchData via props come gli altri tab/screen del match
export type CombinedFormationsScreenProps = {
  matchData: {
    id: string | number;
    home_team_id: string | number;
    away_team_id: string | number;
  };
};

export const CombinedFormationsScreen: React.FC<CombinedFormationsScreenProps> = ({
  matchData,
}) => {
  registerMatchCombinedFormationsI18n();
  if (!isMatchPreMatchCombinedFormationsEnabled()) {
    return (
      <View>
        <Text>{cf('disabled', 'Funzionalità disabilitata')}</Text>
      </View>
    );
  }

  const {
    loading,
    error,
    isOfficialLineup,
    homePlayers,
    awayPlayers,
    homeFormation,
    awayFormation,
    statsMap,
    onPlayerPress,
    selectedPlayer,
    activeStatType,
    setActiveStatType,
    isX90Mode,
    setIsX90Mode,
    nearbyPlayers,
    getPlayerPosition,
    getStatValue,
    getOpponentStatValue,
    hasData,
    hasStatsData,
    isEmpty,
    statsReady,
  } = useCombinedFormations({ matchData });

  const { predictions, isGenerating, run } = usePredictions();

  useEffect(() => {
    track('Match.PreMatch.Combined.Opened', { matchId: matchData.id });
  }, [matchData.id]);

  return (
    <QueryState
      isLoading={loading}
      error={error ?? null}
      isEmpty={isEmpty || !hasData}
      renderLoading={() => <LoadingState />}
      renderError={() => (
        <AppErrorState
          title={
            typeof error === 'string'
              ? error
              : cf('error.generic', 'Si è verificato un errore')
          }
        />
      )}
      renderEmpty={() => (
        <AppEmptyState title={cf('empty', 'Nessun dato disponibile')} />
      )}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>
              {isOfficialLineup
                ? cf('title_official', 'Formazioni ufficiali')
                : cf('title_probable', 'Formazioni probabili')}
            </Text>
            <View
              style={[
                styles.badge,
                isOfficialLineup ? styles.badgeOfficial : styles.badgeEstimated,
              ]}
            >
              <Text style={styles.badgeText}>
                {isOfficialLineup
                  ? cf('badge_official', 'Ufficiale')
                  : cf('badge_estimated', 'Stimate')}
              </Text>
            </View>
          </View>
          <Text style={styles.hint}>
            {cf(
              'hint',
              'Suggerimento: tocca un giocatore per evidenziare gli avversari vicini e vedere le statistiche correlate.',
            )}
          </Text>
          {!statsReady || !hasStatsData ? (
            <View style={styles.infoBar}>
              <Text style={styles.infoText}>
                {cf(
                  'stats_unavailable',
                  'Statistiche limitate: alcuni valori potrebbero non essere disponibili.',
                )}
              </Text>
            </View>
          ) : null}
        </View>

        <Field
          homeFormation={homeFormation}
          awayFormation={awayFormation}
          homePlayers={homePlayers}
          awayPlayers={awayPlayers}
          selectedPlayer={selectedPlayer}
          nearbyPlayers={nearbyPlayers}
          getPlayerPosition={getPlayerPosition}
          onPlayerPress={onPlayerPress}
        />
        <ControlCard
          activeStatType={activeStatType}
          setActiveStatType={setActiveStatType}
          isX90Mode={isX90Mode}
          setIsX90Mode={setIsX90Mode}
          onGeneratePredictions={() =>
            run(
              [...homePlayers, ...awayPlayers],
              homePlayers,
              awayPlayers,
              { home_team_id: matchData.home_team_id, away_team_id: matchData.away_team_id },
              statsMap,
              activeStatType,
              isX90Mode,
            )
          }
          selectedPlayer={selectedPlayer}
          nearbyPlayers={nearbyPlayers}
          getStatValue={getStatValue}
          getOpponentStatValue={getOpponentStatValue}
          canGeneratePredictions={hasStatsData}
          statsReady={statsReady}
        />
        {/* PredictionsList sarà popolata dal relativo hook nella fase successiva */}
        <PredictionsList predictions={predictions} />
        {isGenerating ? (
          <Text style={styles.footerText}>
            {cf('predictions.generating', 'Generazione previsioni…')}
          </Text>
        ) : null}
        </ScrollView>
      </SafeAreaView>
    </QueryState>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: combinedTokens.radius.pill,
    marginLeft: combinedTokens.spacing.sm,
    paddingHorizontal: combinedTokens.spacing.md,
    paddingVertical: combinedTokens.spacing.xs,
  },
  badgeEstimated: {
    backgroundColor: combinedTokens.colors.nearbyBorder,
  },
  badgeOfficial: {
    backgroundColor: combinedTokens.colors.accent,
  },
  badgeText: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.md,
    fontWeight: '700',
  },
  footerText: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.md,
    marginBottom: combinedTokens.spacing.lg,
  },
  header: {
    marginBottom: combinedTokens.spacing.md,
    paddingHorizontal: combinedTokens.spacing.md,
  },
  hint: {
    color: combinedTokens.colors.textMuted,
    fontSize: combinedTokens.font.md,
    marginTop: combinedTokens.spacing.sm,
  },
  infoBar: {
    backgroundColor: combinedTokens.colors.cardBg,
    borderColor: combinedTokens.colors.divider,
    borderRadius: combinedTokens.radius.md,
    borderWidth: 1,
    marginTop: combinedTokens.spacing.md,
    padding: combinedTokens.spacing.md,
  },
  infoText: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.md,
  },
  safeArea: {
    backgroundColor: combinedTokens.colors.background,
    flex: 1,
  },
  scrollContent: {
    paddingVertical: combinedTokens.spacing.md,
  },
  title: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.lg,
    fontWeight: '700',
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
});
