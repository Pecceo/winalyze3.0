import React from 'react';
import { View } from 'react-native';

import { Text, type AppTheme } from '@/core/theme';
import { toPercent, type ClassicMarketOutcome } from '@/modules/match/upcoming/classic';
import { ExpectedRing } from '@/modules/match/upcoming/compare/components/ExpectedRing';
import type {
  ClassicMarketKey,
  ClassicMultigolPreset,
  ClassicTeamLinePreset,
} from '@/shared/markets/types';

import { resolveOutcomeColor } from '../colors';
import { percentFormatter } from '../constants';
import type { ClassicCompareStyles } from '../styles';
import type { TeamInfo } from '../types';

type UoTeamProbabilities = {
  homeUnder: number;
  homeOver: number;
  awayUnder: number;
  awayOver: number;
};

type TwoWayProbabilities = {
  yes: number;
  no: number;
};

type Props = {
  styles: ClassicCompareStyles;
  theme: AppTheme;
  selectedMarket: ClassicMarketKey;
  ringOutcomes: ClassicMarketOutcome[];
  oneXTwoFirstHalfOutcomes: ClassicMarketOutcome[];
  doubleChanceFirstHalfOutcomes: ClassicMarketOutcome[];
  bttsProbabilities: TwoWayProbabilities | null;
  multigolMatchProbabilities: TwoWayProbabilities | null;
  uoTeamProbabilities: UoTeamProbabilities | null;
  teamLine: ClassicTeamLinePreset;
  multigolLine: ClassicMultigolPreset;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  renderTeamLogo: (logo: string, teamName: string) => React.ReactNode;
  resolveOutcomeRingColor: (outcomeId: string) => string;
  resolveComboRingColor: (label: string, index: number) => string;
};

export function ClassicRingsSection({
  styles,
  theme,
  selectedMarket,
  ringOutcomes,
  oneXTwoFirstHalfOutcomes,
  doubleChanceFirstHalfOutcomes,
  bttsProbabilities,
  multigolMatchProbabilities,
  uoTeamProbabilities,
  teamLine,
  multigolLine,
  homeTeam,
  awayTeam,
  renderTeamLogo,
  resolveOutcomeRingColor,
  resolveComboRingColor,
}: Props) {
  return (
    <View style={styles.ringsSection}>
      {selectedMarket === 'btts' && bttsProbabilities ? (
        <View style={[styles.ringsGrid, styles.ringsGridBtts]}>
          <View style={[styles.ringItem, styles.ringItemSingleRow]}>
            <Text style={styles.ringTopLabel}>SI</Text>
            <ExpectedRing
              value={bttsProbabilities.yes}
              maxValue={100}
              label="BTTS SI"
              color={theme.colors.success}
              trackColor={theme.colors.surfaceAlt}
              size={100}
              showLabel={false}
              valueFormatter={percentFormatter}
            />
          </View>
          <View style={[styles.ringItem, styles.ringItemSingleRow]}>
            <Text style={styles.ringTopLabel}>NO</Text>
            <ExpectedRing
              value={bttsProbabilities.no}
              maxValue={100}
              label="BTTS NO"
              color={theme.colors.danger}
              trackColor={theme.colors.surfaceAlt}
              size={100}
              showLabel={false}
              valueFormatter={percentFormatter}
            />
          </View>
        </View>
      ) : null}

      {selectedMarket === 'multigol_match' && multigolMatchProbabilities ? (
        <View style={[styles.ringsGrid, styles.ringsGridBtts]}>
          <View style={[styles.ringItem, styles.ringItemSingleRow]}>
            <Text style={styles.ringTopLabel}>SI</Text>
            <ExpectedRing
              value={multigolMatchProbabilities.yes}
              maxValue={100}
              label={`Multigol ${multigolLine} SI`}
              color={theme.colors.success}
              trackColor={theme.colors.surfaceAlt}
              size={100}
              showLabel={false}
              valueFormatter={percentFormatter}
            />
          </View>
          <View style={[styles.ringItem, styles.ringItemSingleRow]}>
            <Text style={styles.ringTopLabel}>NO</Text>
            <ExpectedRing
              value={multigolMatchProbabilities.no}
              maxValue={100}
              label={`Multigol ${multigolLine} NO`}
              color={theme.colors.danger}
              trackColor={theme.colors.surfaceAlt}
              size={100}
              showLabel={false}
              valueFormatter={percentFormatter}
            />
          </View>
        </View>
      ) : null}

      {selectedMarket === 'uo_team' && uoTeamProbabilities ? (
        <View style={styles.uoTeamTable}>
          <View style={[styles.uoTeamRow, styles.uoTeamLogosRow]}>
            <View style={styles.uoTeamLogoCell}>
              {renderTeamLogo(homeTeam.logo, homeTeam.name)}
            </View>
            <View style={styles.uoTeamLogoCell}>
              {renderTeamLogo(awayTeam.logo, awayTeam.name)}
            </View>
          </View>

          <View style={styles.uoTeamRow}>
            <View style={styles.uoTeamRingCell}>
              <Text style={styles.ringTopLabel}>Under {teamLine}</Text>
              <ExpectedRing
                value={uoTeamProbabilities.homeUnder}
                maxValue={100}
                label={`Under ${teamLine}`}
                color={
                  uoTeamProbabilities.homeUnder >= uoTeamProbabilities.homeOver
                    ? theme.colors.success
                    : theme.colors.danger
                }
                trackColor={theme.colors.surfaceAlt}
                size={96}
                showLabel={false}
                valueFormatter={percentFormatter}
              />
            </View>
            <View style={styles.uoTeamRingCell}>
              <Text style={styles.ringTopLabel}>Under {teamLine}</Text>
              <ExpectedRing
                value={uoTeamProbabilities.awayUnder}
                maxValue={100}
                label={`Under ${teamLine}`}
                color={
                  uoTeamProbabilities.awayUnder >= uoTeamProbabilities.awayOver
                    ? theme.colors.success
                    : theme.colors.danger
                }
                trackColor={theme.colors.surfaceAlt}
                size={96}
                showLabel={false}
                valueFormatter={percentFormatter}
              />
            </View>
          </View>

          <View style={styles.uoTeamRow}>
            <View style={styles.uoTeamRingCell}>
              <Text style={styles.ringTopLabel}>Over {teamLine}</Text>
              <ExpectedRing
                value={uoTeamProbabilities.homeOver}
                maxValue={100}
                label={`Over ${teamLine}`}
                color={
                  uoTeamProbabilities.homeOver > uoTeamProbabilities.homeUnder
                    ? theme.colors.success
                    : theme.colors.danger
                }
                trackColor={theme.colors.surfaceAlt}
                size={96}
                showLabel={false}
                valueFormatter={percentFormatter}
              />
            </View>
            <View style={styles.uoTeamRingCell}>
              <Text style={styles.ringTopLabel}>Over {teamLine}</Text>
              <ExpectedRing
                value={uoTeamProbabilities.awayOver}
                maxValue={100}
                label={`Over ${teamLine}`}
                color={
                  uoTeamProbabilities.awayOver > uoTeamProbabilities.awayUnder
                    ? theme.colors.success
                    : theme.colors.danger
                }
                trackColor={theme.colors.surfaceAlt}
                size={96}
                showLabel={false}
                valueFormatter={percentFormatter}
              />
            </View>
          </View>
        </View>
      ) : null}

      {selectedMarket !== 'btts' &&
      selectedMarket !== 'uo_team' &&
      selectedMarket !== 'multigol_match' ? (
        <View
          style={[
            styles.ringsGrid,
            (selectedMarket === 'one_x_two' || selectedMarket === 'double_chance') &&
              styles.ringsGridSingleRow,
          ]}
        >
          {ringOutcomes.map((outcome, index) => {
            const value = toPercent(outcome.probability);
            const isLogoMarket = selectedMarket === 'multigol_team';
            const isHome = outcome.id.includes('home');
            const logo = isHome ? homeTeam.logo : awayTeam.logo;
            const name = isHome ? homeTeam.name : awayTeam.name;
            const isDoubleChanceTwelve = selectedMarket === 'double_chance' && outcome.id === '12';
            const segments = isDoubleChanceTwelve
              ? [
                  { value: value / 2, color: theme.colors.success },
                  { value: value / 2, color: theme.colors.danger },
                ]
              : undefined;

            const ringColor = isDoubleChanceTwelve
              ? theme.colors.success
              : selectedMarket === 'combo_base' || selectedMarket === 'combo_chance'
                ? resolveComboRingColor(outcome.label, index)
                : resolveOutcomeRingColor(outcome.id);

            return (
              <View
                key={outcome.id}
                style={[
                  styles.ringItem,
                  (selectedMarket === 'one_x_two' || selectedMarket === 'double_chance') &&
                    styles.ringItemSingleRow,
                ]}
              >
                {isLogoMarket ? (
                  <View style={styles.dnbLogoWrap}>{renderTeamLogo(logo, name)}</View>
                ) : (
                  <Text
                    style={styles.ringTopLabel}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                  >
                    {outcome.label}
                  </Text>
                )}
                <ExpectedRing
                  value={value}
                  maxValue={100}
                  label={outcome.label}
                  color={ringColor}
                  trackColor={theme.colors.surfaceAlt}
                  size={100}
                  showLabel={false}
                  valueFormatter={percentFormatter}
                  {...(segments ? { segments } : {})}
                />
              </View>
            );
          })}
        </View>
      ) : null}

      {selectedMarket === 'one_x_two' && oneXTwoFirstHalfOutcomes.length > 0 ? (
        <View style={styles.firstHalfSection}>
          <Text style={styles.firstHalfTitle}>1X2 1T</Text>
          <View style={[styles.ringsGrid, styles.ringsGridSingleRow]}>
            {oneXTwoFirstHalfOutcomes.map((outcome) => {
              const value = toPercent(outcome.probability);
              return (
                <View key={outcome.id} style={[styles.ringItem, styles.ringItemSingleRow]}>
                  <Text style={styles.ringTopLabel}>{outcome.label}</Text>
                  <ExpectedRing
                    value={value}
                    maxValue={100}
                    label={`${outcome.label} 1T`}
                    color={resolveOutcomeColor(outcome.label.toLowerCase(), theme)}
                    trackColor={theme.colors.surfaceAlt}
                    size={94}
                    showLabel={false}
                    valueFormatter={percentFormatter}
                  />
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      {selectedMarket === 'double_chance' && doubleChanceFirstHalfOutcomes.length > 0 ? (
        <View style={styles.firstHalfSection}>
          <Text style={styles.firstHalfTitle}>DC 1T</Text>
          <View style={[styles.ringsGrid, styles.ringsGridSingleRow]}>
            {doubleChanceFirstHalfOutcomes.map((outcome) => {
              const value = toPercent(outcome.probability);
              const isTwelve = outcome.id.startsWith('12');
              const segments = isTwelve
                ? [
                    { value: value / 2, color: theme.colors.success },
                    { value: value / 2, color: theme.colors.danger },
                  ]
                : undefined;

              return (
                <View key={outcome.id} style={[styles.ringItem, styles.ringItemSingleRow]}>
                  <Text style={styles.ringTopLabel}>{outcome.label}</Text>
                  <ExpectedRing
                    value={value}
                    maxValue={100}
                    label={`${outcome.label} 1T`}
                    color={resolveOutcomeRingColor(outcome.id)}
                    trackColor={theme.colors.surfaceAlt}
                    size={94}
                    showLabel={false}
                    valueFormatter={percentFormatter}
                    {...(segments ? { segments } : {})}
                  />
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}
