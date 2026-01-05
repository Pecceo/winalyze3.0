// File: src/modules/team/formations/screens/IdealFormationsTabScreen.tsx
// Descrizione: Schermata thin per la tab Formazioni (header + campo + righe).
// Responsabilità: Gestire guard di feature flag, i18n header, invocare hook e comporre componenti.
// Utilizzo: <IdealFormationsTabScreen teamId={teamId} />

// Import librerie di base
import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Import componenti/moduli interni
import { track } from '@/core/analytics';
import { isTeamFormationsEnabled } from '@/core/flags';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { FormationField } from '../components/FormationField';
import { FormationRow } from '../components/FormationRow';
import { FormationSkeleton } from '../components/LoadingState';
import { UI } from '../constants/ui';
import { useDebouncedLoading } from '../hooks/useDebouncedLoading';
import { useIdealFormation } from '../hooks/useIdealFormation';
import { registerTeamFormationsI18n, tf } from '../i18n/register';
import { groupPlayersByRow } from '../utils/formation';

type Props = { teamId: string | number };

// Nome e ruolo: IdealFormationsTabScreen — schermata sottile che orchestra UI e fetch.
// Quando viene usata: nella tab Formazioni della sezione Team.
// Note tecniche: applica feature flag + branch per loading/error/empty.
export function IdealFormationsTabScreen({ teamId }: Props) {
  registerTeamFormationsI18n();
  const formationsEnabled = isTeamFormationsEnabled?.() ?? false;
  // Effetti (useEffect)
  useEffect(() => {
    track('Team.Formations.Opened', { teamId });
  }, [teamId]);
  useEffect(() => {
    if (!formationsEnabled) {
      track('Team.Formations.Disabled', { teamId });
    }
  }, [formationsEnabled, teamId]);

  // Stato e variabili locali
  const { data, isLoading, isError, error, refetch } = useIdealFormation(
    teamId,
    formationsEnabled,
  );
  const calmLoading = useDebouncedLoading(isLoading, 200);

  const { rowsMap, sortedRows } = useMemo(() => {
    const map = groupPlayersByRow(data?.players ?? []); // non creare copia per memo interna
    const rows = Object.keys(map)
      .map(Number)
      .sort((a, b) => a - b);
    return { rowsMap: map, sortedRows: rows };
  }, [data?.players]);

  if (!formationsEnabled) {
    return (
      <AppEmptyState
        title={tf('empty.title', 'Formazione non disponibile')}
        subtitle={tf(
          'empty.hint',
          'Non sono ancora disponibili dati sufficienti per calcolare la formazione ideale. Riprova più tardi.',
        )}
        accessibilityLabel={tf('a11y.empty', 'Stato vuoto formazione')}
      />
    );
  }

  // Caricamento calmo: evita flicker spinner <200ms
  if (calmLoading) return <FormationSkeleton />;
  if (isLoading && !calmLoading) return null; // nessun placeholder per caricamenti rapidissimi

  return (
    <QueryState
      isLoading={false}
      error={isError ? error : null}
      isEmpty={!data || data.players.length === 0}
      renderError={(err) => {
        const variant =
          (err as Error | undefined)?.message === 'timeout' ? 'timeout' : 'generic';
        const subtitle =
          variant === 'timeout'
            ? tf(
                'error.timeout',
                'La rete potrebbe essere lenta. Controlla la connessione e riprova.',
              )
            : tf(
                'error.hint',
                'Si è verificato un problema temporaneo. Controlla la connessione oppure riprova.',
              );
        return (
          <AppErrorState
            title={tf('error.title', 'Errore nel caricamento')}
            subtitle={subtitle}
            onRetry={() => refetch()}
            retryLabel={tf('retry', 'Riprova')}
            accessibilityLabel={tf('a11y.error', 'Errore formazione')}
          />
        );
      }}
      renderEmpty={() => (
        <AppEmptyState
          title={tf('empty.title', 'Formazione non disponibile')}
          subtitle={tf(
            'empty.hint',
            'Non sono ancora disponibili dati sufficienti per calcolare la formazione ideale. Riprova più tardi.',
          )}
          accessibilityLabel={tf('a11y.empty', 'Stato vuoto formazione')}
        />
      )}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            {tf('title', 'Formazione Ideale')}
          </Text>
          {!!data?.formation && (
            <Text style={styles.subtitle}>
              {tf('module', '({module})', { module: data.formation })}
            </Text>
          )}
        </View>

        <FormationField>
          <View style={styles.rowsWrap}>
            {sortedRows.map((row) => (
              <FormationRow key={row} players={rowsMap[row]} />
            ))}
          </View>
        </FormationField>
      </View>
    </QueryState>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: UI.spacing.lg },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: UI.spacing.lg,
  },
  rowsWrap: { flex: 1 },
  subtitle: {
    color: UI.colors.text,
    fontSize: UI.font.body,
    fontWeight: '500',
    marginLeft: UI.spacing.sm,
  },
  title: { color: UI.colors.text, fontSize: UI.font.heading, fontWeight: '500' },
});
