import React from 'react';
import { View } from 'react-native';

import { Text } from '@/core/theme';
import { AnalysisModeChips } from '@/modules/match/upcoming/analysis/components/AnalysisModeChips';
import { LineInput } from '@/modules/match/upcoming/analysis/components/LineInput';
import { LocationToggle } from '@/modules/match/upcoming/analysis/components/LocationToggle';
import { StatTypeChips } from '@/modules/match/upcoming/analysis/components/StatTypeChips';
import { ta } from '@/modules/match/upcoming/analysis/i18n/register';
import { AppEmptyState } from '@/shared/ui/states';

import type { StatisticsAnalysisState } from './analysisTypes';
import type { createStyles } from './statisticsAnalysisStyles';

type Props = {
  analysis: StatisticsAnalysisState;
  isLineMode: boolean;
  leagueRef: number | null | undefined;
  styles: ReturnType<typeof createStyles>;
};

export function StatisticsAnalysisControls({ analysis, isLineMode, leagueRef, styles }: Props) {
  const resetFilters = () => {
    analysis.onChangeLocation('Tutte');
    analysis.onChangeStat('Tiri Totali');
    analysis.onChangeMode('U/O Squadra');
    analysis.onChangeLine('');
  };

  return (
    <>
      <View style={styles.section}>
        <AnalysisModeChips value={analysis.analysisMode} onChange={analysis.onChangeMode} />
      </View>
      <View style={styles.section}>
        <LocationToggle value={analysis.locationFilter} onChange={analysis.onChangeLocation} />
      </View>
      <View style={styles.section}>
        <StatTypeChips
          value={analysis.selectedStat}
          options={analysis.availableStatButtons}
          onChange={analysis.onChangeStat}
        />
      </View>
      {isLineMode ? (
        <View style={styles.lineSection}>
          <Text style={styles.lineHelp}>
            {ta('uiTitles.lineHint', 'Seleziona la linea per filtrare le partite')}
          </Text>
          <LineInput
            value={analysis.lineaValue}
            onChange={analysis.onChangeLine}
            onAdjust={analysis.onAdjustLinea}
            placeholder={
              analysis.selectedStat === 'Possesso Palla'
                ? ta('labels.lineaPlaceholderPossesso', 'es. 60.5%')
                : ta('labels.lineaPlaceholder', 'es. 6.5')
            }
          />
          {leagueRef !== null && leagueRef !== undefined ? (
            <View style={styles.leagueRef} testID="analysis-league-ref">
              <Text
                style={styles.leagueRefText}
              >{`${ta('summary.leagueAvg', 'Media lega')}: ${leagueRef.toFixed(1)}`}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      {analysis.isEmpty ? (
        <AppEmptyState
          title={ta(
            'empty.message',
            'Nessuna partita trovata con questi filtri. Prova a cambiare modalità/statistica o togliere Casa/Trasferta.',
          )}
          actionLabel={ta('empty.reset', 'Reset filtri')}
          onAction={resetFilters}
        />
      ) : null}
    </>
  );
}
