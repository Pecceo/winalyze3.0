// File: src/modules/homepage/duels/screens/DuelsAdhocScreen.tsx
// Descrizione: Schermata duello ad-hoc in stile match upcoming, alimentata dal wizard Duels.

import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import type { MatchEvents, PenaltyShootout } from '@/app-lib/match/MatchContext';
import { MatchProvider } from '@/app-lib/match/MatchContext';
import { MatchHeader } from '@/app-lib/match/MatchHeader';
import { useAppTheme } from '@/src/core/theme';
import { MarketFamilyPickerModal } from '@/src/shared/components/MarketFamilyPickerModal';

import { RADII, SPACING } from '../constants';
import { registerHomepageDuelsI18n } from '../i18n/register';

import { DuelsAdhocMatchContent } from './DuelsAdhocMatchContent';
import { DuelsAdhocErrorState, DuelsAdhocLoadingState } from './DuelsAdhocScreenStates';
import { DuelsAdhocTabBar } from './DuelsAdhocTabBar';
import { useDuelsAdhocScreenModel } from './useDuelsAdhocScreenModel';

export type DuelsScreenStyles = {
  centered: ViewStyle;
  content: ViewStyle;
  error: TextStyle;
  loadingText: TextStyle;
  muted: TextStyle;
  retry: ViewStyle;
  retryText: TextStyle;
  root: ViewStyle;
};

const EMPTY_MATCH_EVENTS: MatchEvents = { away: [], home: [] };
const EMPTY_PENALTY_SHOOTOUT: PenaltyShootout = { away: [], home: [] };

export function DuelsAdhocScreen() {
  registerHomepageDuelsI18n();
  const model = useDuelsAdhocScreenModel();
  const theme = useAppTheme();
  const brandBlue = theme.colors.matchBrand ?? theme.colors.info;
  const styles = useMemo(() => createStyles(theme, brandBlue), [brandBlue, theme]);

  if (model.loading) return <DuelsAdhocLoadingState styles={styles} />;
  if (model.error || !model.homeTeam || !model.awayTeam || !model.syntheticMatchData) {
    return <DuelsAdhocErrorState error={model.error} styles={styles} />;
  }

  return (
    <View style={styles.root} testID="screen.home.duelsAdhoc">
      <MatchProvider
        value={{
          isFinished: false,
          loading: false,
          matchData: model.syntheticMatchData,
          matchEvents: EMPTY_MATCH_EVENTS,
          matchId: String(model.syntheticMatchData.id),
          penaltyShootout: EMPTY_PENALTY_SHOOTOUT,
          prematchMarketFamily: model.marketFamily,
          setPrematchMarketFamily: model.setMarketFamily,
        }}
      >
        <MatchHeader />
        <DuelsAdhocTabBar activeTab={model.activeTab} onChange={model.handleTabChange} />
        <View style={styles.content} testID="duelsAdhoc.tabContent">
          <DuelsAdhocMatchContent model={model} />
        </View>
        <MarketFamilyPickerModal
          visible={model.pickerEnabled && model.marketFamily === null}
          onSelect={model.setMarketFamily}
        />
      </MatchProvider>
    </View>
  );
}

const createStyles = (
  theme: ReturnType<typeof useAppTheme>,
  brandBlue: string,
): DuelsScreenStyles => ({
  centered: {
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  content: { backgroundColor: theme.colors.transparent, flex: 1 },
  error: { color: theme.colors.danger, textAlign: 'center' },
  loadingText: { color: theme.colors.textPrimary, marginTop: theme.spacing.sm },
  muted: { color: theme.colors.textMuted, textAlign: 'center' },
  retry: {
    alignItems: 'center',
    backgroundColor: brandBlue,
    borderRadius: RADII.sm,
    marginTop: SPACING.md,
  },
  retryText: { color: theme.colors.accentContrast, textTransform: 'none' },
  root: { backgroundColor: theme.colors.background, flex: 1 },
});
