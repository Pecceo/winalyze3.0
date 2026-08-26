import { ChevronDown, ChevronUp } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { getLocale } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';
import { Image } from '@/shared/components/SafeImage';
import type { ClassicMarketKey } from '@/shared/markets/types';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { ColumnSummary } from '../components/ColumnSummary';
import { LoadingState } from '../components/LoadingState';
import { LocationToggle } from '../components/LocationToggle';
import type { ClassicAnalyzedMatch } from '../hooks/usePreMatchClassicAnalysis';
import { usePreMatchClassicAnalysis } from '../hooks/usePreMatchClassicAnalysis';
import { ta } from '../i18n/register';
import type { Team } from '../types';

const MARKET_OPTIONS: Array<{
  key: ClassicMarketKey;
  label: string;
  storyTop: string;
  storyBottom?: string;
}> = [
  { key: 'one_x_two', label: '1X2', storyTop: '1X2' },
  { key: 'double_chance', label: 'Doppia Chance', storyTop: 'DC' },
  { key: 'dnb', label: 'DNB', storyTop: 'DNB' },
  { key: 'btts', label: 'BTTS', storyTop: 'BTTS' },
  { key: 'uo_match', label: 'U/O Partita', storyTop: 'U/O', storyBottom: 'Partita' },
  { key: 'uo_team', label: 'U/O Squadra', storyTop: 'U/O', storyBottom: 'Squadra' },
  { key: 'multigol_match', label: 'Multigol Partita', storyTop: 'MG', storyBottom: 'Partita' },
  { key: 'multigol_team', label: 'Multigol Squadra', storyTop: 'MG', storyBottom: 'Squadra' },
  { key: 'combo_base', label: 'Combo', storyTop: 'Combo' },
  { key: 'combo_chance', label: 'COMBO CHANCE', storyTop: 'C', storyBottom: 'Chance' },
];

// Sotto questa numerosità di partite l'hit-rate storico è poco affidabile.
const LOW_SAMPLE_THRESHOLD = 5;

export type ClassicAnalysisViewProps = {
  homeTeam: Team;
  awayTeam: Team;
  leagueId: string;
  seasonId?: string | number | null;
  homeLeagueId?: string;
  awayLeagueId?: string;
};

export function ClassicAnalysisView(props: ClassicAnalysisViewProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [isComboMenuOpen, setIsComboMenuOpen] = useState(false);
  const [isOutcomeMenuOpen, setIsOutcomeMenuOpen] = useState(false);
  const {
    loading,
    errorMessage,
    refetch,

    market,
    locationFilter,
    marketLabel,
    uoDirection,
    matchLine,
    teamLine,
    multigolLine,
    comboMarketKey,
    comboChanceMarketKey,
    comboOutcomeId,
    comboSegnaSide,
    comboMarketOptions,
    comboChanceMarketOptions,
    comboOutcomeOptions,
    defaultComboOutcomeId,
    selectedComboOption,
    selectedComboChanceOption,

    homeMatches,
    awayMatches,
    homeSummary,
    awaySummary,
    isEmpty,

    onChangeMarket,
    onChangeLocation,
    onChangeDirection,
    onChangeBtts,
    onChangeMatchLine,
    onChangeTeamLine,
    onChangeMultigolLine,
    onChangeComboMarketKey,
    onChangeComboChanceMarketKey,
    onChangeComboOutcomeId,
    onChangeComboSegnaSide,
    lineOptions,
  } = usePreMatchClassicAnalysis(props);
  const perfMetrics = useMemo(
    () => ({
      awayMatchesCount: awayMatches.length,
      comboOptionsCount: comboMarketOptions.length + comboChanceMarketOptions.length,
      homeMatchesCount: homeMatches.length,
      marketFamily: 'classic',
      marketsCount: MARKET_OPTIONS.length,
      selectedMarket: market,
    }),
    [
      awayMatches.length,
      comboChanceMarketOptions.length,
      comboMarketOptions.length,
      homeMatches.length,
      market,
    ],
  );
  const perfStatus: MatchPerfStatus = errorMessage ? 'error' : isEmpty ? 'empty' : 'success';
  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.Analysis.Perf.Open',
    loading,
    metrics: perfMetrics,
    resetKey: `${props.homeTeam.id}:${props.awayTeam.id}:${props.homeLeagueId ?? props.leagueId}:${props.awayLeagueId ?? props.leagueId}:${props.seasonId ?? 'season:unknown'}:classic`,
    scope: 'match.upcoming.analysis',
    status: perfStatus,
  });

  const chipButton = (
    id: string,
    label: string,
    selected: boolean,
    onPress: () => void,
    testID?: string,
  ) => (
    <Pressable
      key={id}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      testID={testID}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipActive,
        pressed && styles.chipPressed,
      ]}
    >
      <Text style={[styles.chipLabel, selected && styles.chipLabelActive]}>{label}</Text>
    </Pressable>
  );

  const selectedMarket = MARKET_OPTIONS.find((option) => option.key === market);
  const selectedComboMenuLabel =
    market === 'combo_chance'
      ? (selectedComboChanceOption?.label ?? 'Combo Chance')
      : (selectedComboOption?.label ?? 'Combo');
  const selectedOutcomeLabel =
    comboOutcomeOptions.find((option) => option.id === comboOutcomeId)?.label ??
    comboOutcomeOptions[0]?.label ??
    '-';

  return (
    <QueryState
      isLoading={loading}
      error={errorMessage ?? null}
      isEmpty={false}
      renderLoading={() => <LoadingState />}
      renderError={() => (
        <AppErrorState
          title={errorMessage ?? ta('error.generic', 'Si è verificato un errore')}
          onRetry={refetch}
          retryLabel={ta('retry', 'Riprova')}
          debugMessage={errorMessage ?? undefined}
        />
      )}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.storiesContent}
          style={styles.storiesRow}
        >
          {MARKET_OPTIONS.map((option) => {
            const selected = market === option.key;
            return (
              <Pressable
                key={option.key}
                onPress={() => {
                  onChangeMarket(option.key);
                  setIsComboMenuOpen(false);
                  setIsOutcomeMenuOpen(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={option.label}
                accessibilityState={{ selected }}
                testID={`classic-market-${option.key}`}
                style={({ pressed }) => [
                  styles.marketPill,
                  selected && styles.marketPillActive,
                  pressed && styles.storyButtonPressed,
                ]}
              >
                <Text
                  style={[styles.marketPillLabel, selected && styles.marketPillLabelActive]}
                  numberOfLines={1}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.selectedWrap}>
          <Text style={styles.selectedLabel} numberOfLines={1} adjustsFontSizeToFit>
            {selectedMarket?.label ?? marketLabel}
          </Text>
          <View style={styles.selectedUnderline} />
        </View>

        <View style={styles.section}>
          <LocationToggle value={locationFilter} onChange={onChangeLocation} />
        </View>

        {market === 'uo_match' || market === 'uo_team' ? (
          <View style={styles.section}>
            <View style={styles.wrapCentered}>
              {chipButton('dir-over', 'Over', uoDirection === 'over', () =>
                onChangeDirection('over'),
              )}
              {chipButton('dir-under', 'Under', uoDirection === 'under', () =>
                onChangeDirection('under'),
              )}
            </View>
          </View>
        ) : null}

        {market === 'uo_match' ? (
          <View style={styles.section}>
            <View style={styles.linesRow}>
              {lineOptions.match.map((line) => {
                const selected = line === matchLine;
                return (
                  <Pressable
                    key={`match-line-${line}`}
                    onPress={() => onChangeMatchLine(line)}
                    accessibilityRole="button"
                    accessibilityLabel={`Linea ${line}`}
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.lineChip,
                      selected && styles.lineChipActive,
                      pressed && styles.chipPressed,
                    ]}
                  >
                    <Text style={[styles.lineChipLabel, selected && styles.lineChipLabelActive]}>
                      {line}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {market === 'uo_team' ? (
          <View style={styles.section}>
            <View style={styles.linesRow}>
              {lineOptions.team.map((line) => {
                const selected = line === teamLine;
                return (
                  <Pressable
                    key={`team-line-${line}`}
                    onPress={() => onChangeTeamLine(line)}
                    accessibilityRole="button"
                    accessibilityLabel={`Linea ${line}`}
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.lineChip,
                      selected && styles.lineChipActive,
                      pressed && styles.chipPressed,
                    ]}
                  >
                    <Text style={[styles.lineChipLabel, selected && styles.lineChipLabelActive]}>
                      {line}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {market === 'multigol_match' || market === 'multigol_team' ? (
          <View style={styles.section}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.singleRowFilters}
            >
              {lineOptions.multigol.map((line) =>
                chipButton(`multigol-line-${line}`, line, line === multigolLine, () =>
                  onChangeMultigolLine(line),
                ),
              )}
            </ScrollView>
          </View>
        ) : null}

        {market === 'combo_base' || market === 'combo_chance' ? (
          <View style={styles.section}>
            <View style={styles.comboDropdownWrap}>
              <Pressable
                onPress={() => setIsComboMenuOpen((prev) => !prev)}
                accessibilityRole="button"
                accessibilityLabel={
                  market === 'combo_chance'
                    ? ta('classic.comboChance.selector', 'Seleziona combo chance')
                    : ta('classic.combo.selector', 'Seleziona combo')
                }
                style={({ pressed }) => [
                  styles.comboDropdownTrigger,
                  pressed && styles.comboDropdownPressed,
                ]}
              >
                <Text style={styles.comboDropdownLabel} numberOfLines={1} adjustsFontSizeToFit>
                  {selectedComboMenuLabel}
                </Text>
                {isComboMenuOpen ? (
                  <ChevronUp size={16} color={theme.colors.textSecondary} />
                ) : (
                  <ChevronDown size={16} color={theme.colors.textSecondary} />
                )}
              </Pressable>
              {isComboMenuOpen ? (
                <View style={styles.comboDropdownMenu}>
                  {(market === 'combo_chance' ? comboChanceMarketOptions : comboMarketOptions).map(
                    (option) => {
                      const selected =
                        market === 'combo_chance'
                          ? option.key === comboChanceMarketKey
                          : option.key === comboMarketKey;
                      return (
                        <Pressable
                          key={option.key}
                          onPress={() => {
                            if (market === 'combo_chance') {
                              onChangeComboChanceMarketKey(
                                option.key as typeof comboChanceMarketKey,
                              );
                            } else {
                              onChangeComboMarketKey(option.key as typeof comboMarketKey);
                            }
                            setIsComboMenuOpen(false);
                            setIsOutcomeMenuOpen(false);
                          }}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          style={({ pressed }) => [
                            styles.comboDropdownItem,
                            selected && styles.comboDropdownItemActive,
                            pressed && styles.comboDropdownPressed,
                          ]}
                        >
                          <Text
                            style={[
                              styles.comboDropdownItemLabel,
                              selected && styles.comboDropdownItemLabelActive,
                            ]}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                          >
                            {option.label}
                          </Text>
                        </Pressable>
                      );
                    },
                  )}
                </View>
              ) : null}
            </View>

            <View style={[styles.comboDropdownWrap, styles.comboOutcomeWrap]}>
              <Pressable
                onPress={() => setIsOutcomeMenuOpen((prev) => !prev)}
                accessibilityRole="button"
                accessibilityLabel={ta('classic.combo.outcome', 'Seleziona esito')}
                style={({ pressed }) => [
                  styles.comboDropdownTrigger,
                  pressed && styles.comboDropdownPressed,
                ]}
              >
                <Text style={styles.comboDropdownLabel} numberOfLines={1} adjustsFontSizeToFit>
                  {selectedOutcomeLabel}
                </Text>
                {isOutcomeMenuOpen ? (
                  <ChevronUp size={16} color={theme.colors.textSecondary} />
                ) : (
                  <ChevronDown size={16} color={theme.colors.textSecondary} />
                )}
              </Pressable>
              {isOutcomeMenuOpen ? (
                <View style={styles.comboDropdownMenu}>
                  {comboOutcomeOptions.map((option) => {
                    const selected = option.id === comboOutcomeId;
                    return (
                      <Pressable
                        key={option.id}
                        onPress={() => {
                          onChangeComboOutcomeId(option.id);
                          setIsOutcomeMenuOpen(false);
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        style={({ pressed }) => [
                          styles.comboDropdownItem,
                          selected && styles.comboDropdownItemActive,
                          pressed && styles.comboDropdownPressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.comboDropdownItemLabel,
                            selected && styles.comboDropdownItemLabelActive,
                          ]}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>

            {market === 'combo_base' && selectedComboOption?.requiresSegnaSide ? (
              <View style={styles.section}>
                <View style={styles.wrapCentered}>
                  {chipButton(
                    'combo-segna-home',
                    props.homeTeam.name,
                    comboSegnaSide === 'home',
                    () => onChangeComboSegnaSide('home'),
                  )}
                  {chipButton(
                    'combo-segna-away',
                    props.awayTeam.name,
                    comboSegnaSide === 'away',
                    () => onChangeComboSegnaSide('away'),
                  )}
                </View>
              </View>
            ) : null}

            {((market === 'combo_base' &&
              selectedComboOption?.requiresUoLine &&
              selectedComboOption.requiresUoLine !== 'team') ||
              (market === 'combo_chance' && selectedComboChanceOption?.requiresUoLine)) &&
            lineOptions.comboUo.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.linesRow}>
                  {lineOptions.comboUo.map((line) => {
                    const selected = line === matchLine;
                    return (
                      <Pressable
                        key={`combo-line-${line}`}
                        onPress={() => onChangeMatchLine(line)}
                        accessibilityRole="button"
                        accessibilityLabel={`Linea ${line}`}
                        accessibilityState={{ selected }}
                        style={({ pressed }) => [
                          styles.lineChip,
                          selected && styles.lineChipActive,
                          pressed && styles.chipPressed,
                        ]}
                      >
                        <Text
                          style={[styles.lineChipLabel, selected && styles.lineChipLabelActive]}
                        >
                          {line}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {market === 'combo_base' && selectedComboOption?.requiresUoLine === 'team' ? (
              <View style={styles.section}>
                <View style={styles.linesRow}>
                  {lineOptions.team.map((line) => {
                    const selected = line === teamLine;
                    return (
                      <Pressable
                        key={`combo-team-line-${line}`}
                        onPress={() => onChangeTeamLine(line)}
                        accessibilityRole="button"
                        accessibilityLabel={`Linea squadra ${line}`}
                        accessibilityState={{ selected }}
                        style={({ pressed }) => [
                          styles.lineChip,
                          selected && styles.lineChipActive,
                          pressed && styles.chipPressed,
                        ]}
                      >
                        <Text
                          style={[styles.lineChipLabel, selected && styles.lineChipLabelActive]}
                        >
                          {line}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {market === 'combo_base' && selectedComboOption?.requiresMultigolLine ? (
              <View style={styles.section}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.singleRowFilters}
                >
                  {lineOptions.multigol.map((line) =>
                    chipButton(`combo-multigol-${line}`, line, line === multigolLine, () =>
                      onChangeMultigolLine(line),
                    ),
                  )}
                </ScrollView>
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={styles.ringsRow}>
          <View style={styles.ringCol}>
            <ColumnSummary
              fraction={`${homeSummary.wins}/${homeSummary.settled}`}
              percentage={homeSummary.percentage}
              label={props.homeTeam.name}
              color={theme.colors.success}
              caption={
                homeSummary.settled > 0 && homeSummary.settled < LOW_SAMPLE_THRESHOLD
                  ? ta('summary.lowSample', 'pochi dati')
                  : undefined
              }
            />
          </View>
          <View style={styles.ringCol}>
            <ColumnSummary
              fraction={`${awaySummary.wins}/${awaySummary.settled}`}
              percentage={awaySummary.percentage}
              label={props.awayTeam.name}
              color={theme.colors.success}
              caption={
                awaySummary.settled > 0 && awaySummary.settled < LOW_SAMPLE_THRESHOLD
                  ? ta('summary.lowSample', 'pochi dati')
                  : undefined
              }
            />
          </View>
        </View>

        {isEmpty ? (
          <AppEmptyState
            title={ta('empty.message', 'Nessuna partita trovata con questi filtri.')}
            actionLabel={ta('empty.reset', 'Reset filtri')}
            onAction={() => {
              onChangeLocation('Tutte');
              onChangeMarket('one_x_two');
              onChangeDirection('over');
              onChangeBtts('yes');
              onChangeMatchLine(2.5);
              onChangeTeamLine(1.5);
              onChangeMultigolLine('1-3');
              onChangeComboMarketKey(comboMarketOptions[0]?.key ?? 'c01_1x2_uo');
              onChangeComboChanceMarketKey(comboChanceMarketOptions[0]?.key ?? 'cc_goal_or_over');
              onChangeComboOutcomeId(defaultComboOutcomeId);
            }}
          />
        ) : null}

        <View style={styles.columns}>
          <View style={styles.column}>
            {homeMatches.map((item) => (
              <SettlementCard
                key={`home-${item.match.id}`}
                teamId={props.homeTeam.id}
                item={item}
              />
            ))}
          </View>
          <View style={styles.column}>
            {awayMatches.map((item) => (
              <SettlementCard
                key={`away-${item.match.id}`}
                teamId={props.awayTeam.id}
                item={item}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </QueryState>
  );
}

type SettlementCardProps = {
  teamId: string;
  item: ClassicAnalyzedMatch;
};

function SettlementCard({ teamId, item }: SettlementCardProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const isHomeTeam = String(item.match.home_team_id ?? '') === String(teamId);
  const opponent = isHomeTeam ? item.match.away_team : item.match.home_team;
  const isItalian = getLocale() === 'it';

  const toneColor =
    item.teamResult === 'win'
      ? theme.colors.success
      : item.teamResult === 'loss'
        ? theme.colors.danger
        : theme.colors.warning;

  const toneLabel =
    item.teamResult === 'win'
      ? isItalian
        ? 'V'
        : 'W'
      : item.teamResult === 'loss'
        ? isItalian
          ? 'S'
          : 'L'
        : isItalian
          ? 'P'
          : 'D';
  const badgeTextColor =
    item.teamResult === 'draw' ? theme.colors.black : theme.colors.accentContrast;

  return (
    <View style={styles.card}>
      <View style={[styles.cardAccent, { backgroundColor: toneColor }]} />
      <View style={styles.cardBody}>
        {opponent?.logo ? (
          <Image source={{ uri: opponent.logo }} style={styles.logo} contentFit="contain" />
        ) : (
          <View style={styles.logoFallback}>
            <Text style={styles.logoFallbackText}>
              {String(opponent?.name ?? '?')
                .slice(0, 1)
                .toUpperCase()}
            </Text>
          </View>
        )}

        <View style={styles.cardTextWrap}>
          <Text style={styles.opponentName} numberOfLines={1}>
            {opponent?.name ?? ta('labels.na', 'N/A')}
          </Text>
          <Text style={styles.score}>{item.scoreLabel}</Text>
        </View>

        <View style={[styles.badge, { backgroundColor: toneColor }]}>
          <Text style={[styles.badgeText, { color: badgeTextColor }]}>{toneLabel}</Text>
        </View>
      </View>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) => {
  const storySize = Math.round(theme.spacing['6xl']);
  return {
    badge: {
      alignItems: 'center',
      borderRadius: theme.radius.pill,
      justifyContent: 'center',
      minHeight: 24,
      minWidth: 28,
      paddingHorizontal: theme.spacing.xs,
    },
    badgeText: {
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
    },
    card: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.md,
      flexDirection: 'row',
      marginBottom: theme.spacing.sm,
      overflow: 'hidden',
    },
    cardAccent: { width: 3 },
    cardBody: {
      alignItems: 'center',
      flex: 1,
      flexDirection: 'row',
      padding: theme.spacing.sm,
    },
    cardTextWrap: { flex: 1, marginHorizontal: theme.spacing.xs },
    chip: {
      alignItems: 'center',
      borderColor: theme.colors.white,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      justifyContent: 'center',
      minWidth: 84,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: Math.max(6, Math.round(theme.spacing.xs)),
    },
    chipActive: {
      borderColor: theme.colors.accent,
    },
    chipLabel: {
      color: theme.colors.white,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    chipLabelActive: { color: theme.colors.white },
    chipPressed: { opacity: 0.85 },
    column: { flex: 1 },
    columns: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
    },
    comboDropdownItem: {
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    comboDropdownItemActive: {
      backgroundColor: theme.colors.success,
    },
    comboDropdownItemLabel: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    comboDropdownItemLabelActive: {
      color: theme.colors.accentContrast,
      fontFamily: theme.fonts.semibold,
    },
    comboDropdownLabel: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      marginRight: theme.spacing.sm,
      textAlign: 'left',
    },
    comboDropdownMenu: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.borderStrong,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      marginTop: theme.spacing.xs,
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: theme.spacing.xs,
      width: '100%',
    },
    comboDropdownPressed: { opacity: 0.86 },
    comboDropdownTrigger: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.borderStrong,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      width: '100%',
    },
    comboDropdownWrap: {
      alignItems: 'center',
      width: '100%',
    },
    comboOutcomeWrap: {
      marginTop: theme.spacing.sm,
    },
    content: {
      paddingBottom: theme.spacing.xxxl,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
    },
    lineChip: {
      borderColor: theme.colors.borderStrong,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    lineChipActive: {
      backgroundColor: theme.colors.success,
      borderColor: theme.colors.success,
    },
    lineChipLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    lineChipLabelActive: {
      color: theme.colors.accentContrast,
    },
    linesRow: {
      alignItems: 'center',
      alignSelf: 'center',
      flexDirection: 'row',
      flexWrap: 'nowrap',
      gap: theme.spacing.sm,
      justifyContent: 'center',
    },
    logo: { height: 24, width: 24 },
    logoFallback: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: 12,
      height: 24,
      justifyContent: 'center',
      width: 24,
    },
    logoFallbackText: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    marketPill: {
      alignItems: 'center',
      borderColor: theme.colors.borderStrong,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: Math.max(6, Math.round(theme.spacing.xs)),
    },
    marketPillActive: {
      backgroundColor: theme.colors.accent,
      borderColor: theme.colors.accent,
    },
    marketPillLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    marketPillLabelActive: {
      color: theme.colors.accentContrast,
    },
    opponentName: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
    },
    ringCol: { alignItems: 'center', flex: 1 },
    ringsRow: {
      flexDirection: 'row',
      gap: theme.spacing.md,
      marginBottom: theme.spacing.md,
      marginTop: theme.spacing.lg,
    },
    score: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
    },
    scroll: { backgroundColor: theme.colors.transparent, flex: 1 },
    section: { marginBottom: theme.spacing.md },
    selectedLabel: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      letterSpacing: 1.2,
      textAlign: 'center',
      textTransform: 'uppercase',
      width: 190,
    },
    selectedUnderline: {
      backgroundColor: theme.colors.accent,
      borderRadius: 999,
      height: 2,
      marginTop: theme.spacing.xs,
      width: '35%',
    },
    selectedWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: theme.spacing.md,
      marginTop: theme.spacing.sm,
    },
    singleRowFilters: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'nowrap',
      gap: theme.spacing.sm,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.sm,
    },
    storiesContent: {
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    storiesRow: { marginBottom: theme.spacing.sm },
    storyButton: {
      alignItems: 'center',
      borderColor: theme.colors.white,
      borderRadius: storySize / 2,
      borderWidth: 2,
      height: storySize,
      justifyContent: 'center',
      width: storySize,
    },
    storyButtonActive: { borderColor: theme.colors.accent },
    storyButtonPressed: { opacity: 0.8 },
    storyInner: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: (storySize - 8) / 2,
      height: storySize - 8,
      justifyContent: 'center',
      width: storySize - 8,
    },
    storyTextBottom: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
      textAlign: 'center',
      width: 50,
    },
    storyTextBottomActive: {
      color: theme.colors.textSecondary,
    },
    storyTextTop: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
      width: 60,
    },
    storyTextTopActive: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
    },
    wrapCentered: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'nowrap',
      gap: theme.spacing.sm,
      justifyContent: 'center',
    },
  } as const;
};
