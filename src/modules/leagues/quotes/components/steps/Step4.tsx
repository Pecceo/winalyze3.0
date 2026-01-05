// File: src/modules/leagues/quotes/components/steps/Step4.tsx
// Descrizione: Step 4 - Selezione giocatore con filtri ruolo.
// Responsabilità: Mostrare lista giocatori filtrabile per ruolo e gestire stati.
// Utilizzo: <Step4 {...propsStep4} />

// Core
import React, { memo, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';

import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Components
import { LoadingState } from '../../components/LoadingState';
import { PlayerList } from '../../components/PlayerList';
// Constants & types
import type { PositionBucket } from '../../constants/domain';
import { tokens } from '../../constants/tokens';
import { lq } from '../../i18n/register';
import type { Player } from '../../services/schemas';
import { matchesBucket } from '../../utils/positions';

const styles = StyleSheet.create({
  filterChip: {
    backgroundColor: tokens.colors.background,
    borderColor: tokens.colors.divider,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.sm,
  },
  filterChipSelected: { borderColor: tokens.colors.highlight },
  filterRow: {
    columnGap: tokens.spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: tokens.spacing.lg,
    rowGap: tokens.spacing.sm,
  },
  labelText: { color: tokens.colors.text },
  sectionPad: { padding: tokens.spacing.lg },
  title: {
    color: tokens.colors.text,
    fontSize: 18,
    fontWeight: '500',
    marginBottom: tokens.spacing.lg,
  },
});

export type Step4Props = {
  players: Array<Pick<Player, 'id' | 'display_name' | 'position' | 'position_id'>>;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelect: (p: Pick<Player, 'id' | 'display_name'>) => void;
  teamName: string | undefined;
  positionFilter: PositionBucket | null;
  setPositionFilter: (bucket: PositionBucket | null) => void;
};

const BUCKETS: ReadonlyArray<PositionBucket> = [
  'PORTIERI',
  'DIFENSORI',
  'CENTROCAMPISTI',
  'ATTACCANTI',
];

const POSITION_LABELS: Record<PositionBucket, { key: string; fallback: string }> = {
  PORTIERI: { key: 'positions.goalkeepers', fallback: 'PORTIERI' },
  DIFENSORI: { key: 'positions.defenders', fallback: 'DIFENSORI' },
  CENTROCAMPISTI: { key: 'positions.midfielders', fallback: 'CENTROCAMPISTI' },
  ATTACCANTI: { key: 'positions.forwards', fallback: 'ATTACCANTI' },
};

function Step4Base({
  players,
  isLoading,
  isError,
  onRetry,
  onSelect,
  teamName,
  positionFilter,
  setPositionFilter,
}: Step4Props) {
  const filterPositionPrefix = lq('filterPositionPrefix', 'Filtra per ruolo');
  const filterAllAccessibility = lq('filterAllPositions', 'Mostra tutti i ruoli');

  const filteredPlayers = useMemo(() => {
    if (!positionFilter) {
      return players;
    }
    return players.filter((player) => matchesBucket(player, positionFilter));
  }, [players, positionFilter]);

  const hasPlayers = players.length > 0;
  const hasFilteredPlayers = filteredPlayers.length > 0;
  const hasFilterApplied = positionFilter !== null;

  return (
    <View style={styles.sectionPad}>
      <Text accessibilityRole="header" style={styles.title}>
        {lq('selectPlayer', 'Seleziona Giocatore')} {teamName ? `- ${teamName}` : ''}
      </Text>
      <QueryState
        isLoading={isLoading}
        error={isError ? lq('error.generic', 'Si è verificato un errore') : null}
        isEmpty={!hasPlayers}
        renderLoading={() => <LoadingState />}
        renderError={(error) => (
          <AppErrorState
            title={
              typeof error === 'string'
                ? error
                : lq('error.generic', 'Si è verificato un errore')
            }
            onRetry={onRetry}
            retryLabel={lq('retry', 'Riprova')}
            debugMessage={typeof error === 'string' ? error : undefined}
          />
        )}
        renderEmpty={() => (
          <AppEmptyState
            title={lq('emptyPlayers', 'Nessun giocatore disponibile')}
            subtitle={lq('emptyPlayersSubtitle', "Aggiorna la lista o scegli un'altra squadra")}
            actionLabel={lq('retry', 'Riprova')}
            onAction={onRetry}
          />
        )}
      >
        <>
          <View style={styles.filterRow}>
            {BUCKETS.map((bucket) => {
              const { key, fallback } = POSITION_LABELS[bucket];
              const label = lq(key, fallback);
              const selected = positionFilter === bucket;

              return (
                <Chip
                  key={bucket}
                  mode="outlined"
                  compact
                  accessibilityRole="button"
                  accessibilityLabel={`${filterPositionPrefix} ${label}`}
                  accessibilityState={{ selected }}
                  onPress={() => setPositionFilter(bucket)}
                  style={[styles.filterChip, selected && styles.filterChipSelected]}
                  textStyle={styles.labelText}
                >
                  {label}
                </Chip>
              );
            })}
            <Chip
              key="ALL"
              mode="outlined"
              compact
              accessibilityRole="button"
              accessibilityLabel={filterAllAccessibility}
              accessibilityState={{ selected: positionFilter === null }}
              onPress={() => setPositionFilter(null)}
              style={[styles.filterChip, positionFilter === null && styles.filterChipSelected]}
              textStyle={styles.labelText}
            >
              {lq('all', 'Tutti')}
            </Chip>
          </View>
          {hasFilterApplied && !hasFilteredPlayers ? (
            <AppEmptyState
              title={lq('emptyPlayersFiltered', 'Nessun giocatore per questo ruolo')}
              subtitle={lq(
                'emptyPlayersFilteredSubtitle',
                'Prova a selezionare un ruolo diverso',
              )}
            />
          ) : (
            <PlayerList players={filteredPlayers} onSelect={onSelect} />
          )}
        </>
      </QueryState>
    </View>
  );
}
export const Step4 = memo(Step4Base);
