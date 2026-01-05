// File: src/modules/team/overview/screens/TeamOverviewTabScreen.tsx
// Descrizione: Schermo sottile che compone hook e componenti per la tab Panoramica.

import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { formatValue } from '@/modules/leagues/performance/utils/format';
import { getFormDots } from '@/modules/leagues/standings/utils/formDots';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { InsightsList } from '../components/InsightsList';
import { LoadingState } from '../components/LoadingState';
// Import stili o tema
import { COLORS, RADII, SPACING, TYPO } from '../constants';
import { useTeamOverview } from '../hooks/useTeamOverview';
import { registerTeamOverviewI18n, to } from '../i18n/register';
// Import tipi pubblici del modulo
import type { FormSummary, PerformanceHighlight, PlayerLeader, PlayerLeaders } from '../types';

type Props = {
  teamId: string;
  teamData?: { name?: string };
  leagueId?: number | null;
};

function FormCard({ form }: { form: FormSummary }) {
  const dots = getFormDots(form.results.join(''));
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{to('form.title', 'Forma (ultime 5)')}</Text>
      {dots.length ? (
        <>
          <View style={styles.formRow}>
            {dots.map((d) => {
              const dotStyle =
                d.result === 'W'
                  ? styles.formDotWin
                  : d.result === 'D'
                  ? styles.formDotDraw
                  : d.result === 'L'
                  ? styles.formDotLoss
                  : styles.formDotMuted;
              return <View key={d.key} style={[styles.formDot, dotStyle]} />;
            })}
          </View>
          <Text style={styles.subtitle}>
            {to('form.summary', '{{wins}}V {{draws}}N {{losses}}P', {
              wins: form.wins,
              draws: form.draws,
              losses: form.losses,
            })}
          </Text>
        </>
      ) : (
        <AppEmptyState title={to('form.empty', 'Dati forma non disponibili')} />
      )}
    </View>
  );
}

function PerformanceCard({
  highlights,
  hasLeague,
}: {
  highlights: PerformanceHighlight[];
  hasLeague: boolean;
}) {
  const title = to('performance.title', 'Indicatori di performance');
  if (!highlights.length) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <AppEmptyState
          title={
            hasLeague
              ? to('performance.empty', 'Nessun dato di performance disponibile')
              : to('performance.noLeague', 'Performance non disponibili: lega non specificata')
          }
        />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {highlights.map((item) => {
        const formattedValue = formatValue(item.format, item.value);
        const topLabels = [
          to('performance.ordinals.top.first', 'Prima'),
          to('performance.ordinals.top.second', 'Seconda'),
          to('performance.ordinals.top.third', 'Terza'),
          to('performance.ordinals.top.fourth', 'Quarta'),
          to('performance.ordinals.top.fifth', 'Quinta'),
        ];
        const bottomLabels = [
          to('performance.ordinals.bottom.first', 'Ultima'),
          to('performance.ordinals.bottom.second', 'Penultima'),
          to('performance.ordinals.bottom.third', 'Terzultima'),
          to('performance.ordinals.bottom.fourth', 'Quartultima'),
          to('performance.ordinals.bottom.fifth', 'Quintultima'),
        ];
        const rankFromBottom = Math.max(1, item.total - item.position + 1);
        const ordinal =
          item.direction === 'top'
            ? topLabels[item.position - 1] ?? to('performance.rank', 'In classifica')
            : bottomLabels[rankFromBottom - 1] ??
              to('performance.rank', 'In classifica');
        const sentence = to(
          'performance.sentence',
          '{{ordinal}} per {{label}}{{value}}',
          {
            ordinal,
            label: item.label,
            value: formattedValue ? ` (${formattedValue})` : '',
          },
        );
        return (
          <View key={`${item.key}-${item.direction}`} style={styles.performanceSentence}>
            <Text style={styles.performanceSentenceText}>{sentence}</Text>
          </View>
        );
      })}
    </View>
  );
}

function LeaderTile({ title, leader, suffix }: { title: string; leader: PlayerLeader | null; suffix: string }) {
  const label = leader?.displayName || leader?.name;
  const valueText =
    leader?.metric === 'rating'
      ? leader?.value.toFixed(1)
      : leader
      ? `${leader.value} ${suffix}`
      : '';

  return (
    <View style={styles.leaderTile}>
      <Text style={styles.leaderTitle}>{title}</Text>
      {leader ? (
        <>
          <Text style={styles.leaderName}>{label}</Text>
          <Text style={styles.leaderValue}>{valueText}</Text>
          <Text style={styles.leaderMeta}>
            {to('leaders.matches', 'in {{count}} partite', {
              count: leader.matchesPlayed,
            })}
          </Text>
        </>
      ) : (
        <Text style={styles.muted}>{to('leaders.empty', 'Dato non disponibile')}</Text>
      )}
    </View>
  );
}

function LeadersCard({ leaders }: { leaders: PlayerLeaders }) {
  const tiles: Array<{ key: keyof PlayerLeaders; title: string; suffix: string }> = [
    {
      key: 'goals',
      title: to('leaders.goals', 'Capocannoniere'),
      suffix: to('leaders.goalsSuffix', 'gol'),
    },
    {
      key: 'assists',
      title: to('leaders.assists', 'Assistman'),
      suffix: to('leaders.assistsSuffix', 'assist'),
    },
    {
      key: 'rating',
      title: to('leaders.rating', 'Miglior valutazione'),
      suffix: '',
    },
  ];

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{to('leaders.title', 'Giocatori chiave')}</Text>
      <View style={styles.leadersGrid}>
        {tiles.map((tile) => (
          <LeaderTile
            key={tile.key}
            title={tile.title}
            leader={leaders[tile.key]}
            suffix={tile.suffix}
          />
        ))}
      </View>
    </View>
  );
}

export function TeamOverviewTabScreen({ teamId, teamData, leagueId }: Props) {
  registerTeamOverviewI18n();
  const { loading, error, form, performanceHighlights, leaders, insights, refetchAll } =
    useTeamOverview(teamId, teamData?.name, leagueId);

  // Effetti (useEffect)
  useEffect(() => {
    if (error) {
      logger.error('TeamOverviewTabScreen: fetch error', { error });
    }
  }, [error]);

  return (
    <QueryState
      isLoading={loading}
      error={error ?? null}
      isEmpty={false}
      renderLoading={() => <LoadingState message={to('loading', 'Caricamento panoramica...')} />}
      renderError={() => (
        <AppErrorState
          title={to('error.generic', 'Errore nel caricamento dei dati')}
          onRetry={refetchAll}
          retryLabel={to('retry', 'Riprova')}
        />
      )}
    >
      <View style={styles.container}>
        <FormCard form={form} />
        <PerformanceCard highlights={performanceHighlights} hasLeague={Boolean(leagueId)} />
        <LeadersCard leaders={leaders} />
        {insights.length ? <InsightsList items={insights} /> : null}
      </View>
    </QueryState>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    borderWidth: 1,
    marginBottom: SPACING.lg,
    padding: SPACING.md,
  },
  container: { padding: SPACING.lg },
  formDot: {
    borderRadius: 8,
    height: 16,
    marginRight: SPACING.sm,
    width: 16,
  },
  formDotDraw: { backgroundColor: COLORS.warning },
  formDotLoss: { backgroundColor: COLORS.danger },
  formDotMuted: { backgroundColor: COLORS.muted },
  formDotWin: { backgroundColor: COLORS.success },
  formRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: SPACING.xs,
  },
  leaderMeta: { color: COLORS.muted, fontSize: TYPO.body },
  leaderName: { color: COLORS.text, fontSize: TYPO.lead, fontWeight: '600' },
  leaderTile: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: RADII.sm,
    borderWidth: 1,
    marginBottom: SPACING.sm,
    padding: SPACING.sm,
    width: '48%',
  },
  leaderTitle: { color: COLORS.muted, fontSize: TYPO.body, marginBottom: SPACING.xs },
  leaderValue: {
    color: COLORS.primary,
    fontSize: TYPO.display,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  leadersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  muted: { color: COLORS.muted, fontSize: TYPO.body },
  performanceSentence: {
    borderColor: COLORS.border,
    borderRadius: RADII.sm,
    borderWidth: 1,
    marginBottom: SPACING.sm,
    padding: SPACING.sm,
  },
  performanceSentenceText: { color: COLORS.text, fontSize: TYPO.lead },
  subtitle: { color: COLORS.muted, fontSize: TYPO.body },
  title: {
    color: COLORS.text,
    fontSize: TYPO.heading,
    fontWeight: '700',
    marginBottom: SPACING.sm,
  },
});
