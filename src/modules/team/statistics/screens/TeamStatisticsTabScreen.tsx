// File: src/modules/team/statistics/screens/TeamStatisticsTabScreen.tsx
// Descrizione: Schermo sottile della tab Team Statistics: compone filtri, tabella e heatmap.
// Responsabilità: Orchestrare i componenti presentazionali e delegare fetching/logic agli hooks.
// Utilizzo: importato da route/schermo superiore per visualizzare le statistiche squadra.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import componenti/moduli interni
import { FiltersToggle } from '../components/FiltersToggle';
import { Heatmap } from '../components/Heatmap';
import { LoadingState } from '../components/LoadingState';
import { StatsTable } from '../components/StatsTable';
import { UI } from '../constants/ui';
import { useShotHeatmap } from '../hooks/useShotHeatmap';
import { useTeamStatistics } from '../hooks/useTeamStatistics';
// Import helper/utilità
import { registerTeamStatisticsI18n, ts } from '../i18n/register';
import { AppErrorState, QueryState } from '@/shared/ui/states';

export type TeamStatisticsScreenProps = { teamId: string };

export function TeamStatisticsTabScreen({ teamId }: TeamStatisticsScreenProps) {
  registerTeamStatisticsI18n();
  const {
    filter,
    setFilter,
    data,
    isLoading,
    error,
    refetch: refetchStats,
  } = useTeamStatistics(teamId);
  const {
    densityPoints,
    maxDensity,
    fieldWidth,
    fieldHeight,
    isLoading: heatmapLoading,
    // refetch disponibile per integrazioni future (retry heatmap)
  } = useShotHeatmap(teamId);

  return (
    <QueryState
      isLoading={isLoading}
      error={error ?? null}
      isEmpty={false}
      renderLoading={() => <LoadingState variant="table" />}
      renderError={(err) => (
        <AppErrorState
          title={ts('error.generic', 'Si è verificato un errore')}
          subtitle={(err as Error)?.message}
          onRetry={() => refetchStats()}
          retryLabel={ts('retry', 'Riprova')}
          debugMessage={(err as Error)?.message}
        />
      )}
    >
      <View style={styles.container}>
        <Text style={styles.title}>{ts('title', 'Statistiche Squadra')}</Text>
        <FiltersToggle value={filter} onChange={setFilter} />
        <StatsTable stats={data} />
        <View style={styles.sectionHeader}>
          <Text style={styles.subtitle}>{ts('heatmap.title', 'Heatmap Tiri')}</Text>
        </View>
        {heatmapLoading ? (
          <LoadingState variant="heatmap" />
        ) : (
          <Heatmap
            width={fieldWidth}
            height={fieldHeight}
            points={densityPoints}
            maxDensity={maxDensity}
          />
        )}
        {/* In caso di problemi heatmap (errore non blocca lo screen), possiamo mostrare retry inline */}
        {/* Nota: qui non abbiamo error esplicito dalla heatmap, ma refetch è disponibile per eventuale pulsante futuro */}
      </View>
    </QueryState>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: UI.colors.background, flex: 1, padding: UI.spacing.lg },
  sectionHeader: { marginBottom: UI.spacing.sm, marginTop: UI.spacing.lg },
  subtitle: { color: UI.colors.text, fontSize: UI.font.lead, fontWeight: '500' },
  title: {
    color: UI.colors.text,
    fontSize: UI.font.heading,
    fontWeight: '600',
    marginBottom: UI.spacing.md,
  },
});
