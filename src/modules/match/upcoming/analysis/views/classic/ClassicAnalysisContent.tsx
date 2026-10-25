import { ChevronDown, ChevronUp } from 'lucide-react-native';
import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import type { ListRenderItemInfo } from 'react-native';

import { getLocale } from '@/core/i18n';
import { Text } from '@/core/theme';
import { ColumnSummary } from '@/modules/match/upcoming/analysis/components/ColumnSummary';
import { LoadingState } from '@/modules/match/upcoming/analysis/components/LoadingState';
import { LocationToggle } from '@/modules/match/upcoming/analysis/components/LocationToggle';
import type { ClassicAnalyzedMatch } from '@/modules/match/upcoming/analysis/hooks/usePreMatchClassicAnalysis';
import { usePreMatchClassicAnalysis } from '@/modules/match/upcoming/analysis/hooks/usePreMatchClassicAnalysis';
import { ta } from '@/modules/match/upcoming/analysis/i18n/register';
import { Image } from '@/shared/components/SafeImage';
import { useMatchTabScroll } from '@/shared/hooks/useMatchTabScroll';
import type { ClassicMarketKey, ClassicMultigolPreset } from '@/shared/markets/types';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import type { ClassicAnalysisViewProps } from '../ClassicAnalysisView';

import type { ClassicAnalysisStyles, ClassicAnalysisTheme } from './styles';

const MARKET_OPTIONS: Array<{ key: ClassicMarketKey; label: string }> = [
  { key: 'one_x_two', label: '1X2' },
  { key: 'double_chance', label: 'Doppia Chance' },
  { key: 'dnb', label: 'DNB' },
  { key: 'btts', label: 'BTTS' },
  { key: 'uo_match', label: 'U/O Partita' },
  { key: 'uo_team', label: 'U/O Squadra' },
  { key: 'multigol_match', label: 'Multigol Partita' },
  { key: 'multigol_team', label: 'Multigol Squadra' },
  { key: 'combo_base', label: 'Combo' },
  { key: 'combo_chance', label: 'COMBO CHANCE' },
];
const LOW_SAMPLE_THRESHOLD = 5;
type ClassicModel = ReturnType<typeof usePreMatchClassicAnalysis>;
type ContentProps = ClassicAnalysisViewProps & {
  model: ClassicModel;
  styles: ClassicAnalysisStyles;
  theme: ClassicAnalysisTheme;
};

export function ClassicAnalysisContent({ awayTeam, homeTeam, model, styles, theme }: ContentProps) {
  const matchScroll = useMatchTabScroll('analysis-classic');
  const [isComboMenuOpen, setIsComboMenuOpen] = useState(false);
  const [isOutcomeMenuOpen, setIsOutcomeMenuOpen] = useState(false);
  const selectedMarket = MARKET_OPTIONS.find((option) => option.key === model.market);
  const selectedComboLabel =
    model.market === 'combo_chance'
      ? (model.selectedComboChanceOption?.label ?? 'Combo Chance')
      : (model.selectedComboOption?.label ?? 'Combo');
  const selectedOutcomeLabel =
    model.comboOutcomeOptions.find((option) => option.id === model.comboOutcomeId)?.label ??
    model.comboOutcomeOptions[0]?.label ??
    '-';
  const closeMenus = useCallback(() => {
    setIsComboMenuOpen(false);
    setIsOutcomeMenuOpen(false);
  }, []);
  const resetFilters = useCallback(() => {
    model.onChangeLocation('Tutte');
    model.onChangeMarket('one_x_two');
    model.onChangeDirection('over');
    model.onChangeBtts('yes');
    model.onChangeMatchLine(2.5);
    model.onChangeTeamLine(1.5);
    model.onChangeMultigolLine('1-3');
    model.onChangeComboMarketKey(model.comboMarketOptions[0]?.key ?? 'c01_1x2_uo');
    model.onChangeComboChanceMarketKey(model.comboChanceMarketOptions[0]?.key ?? 'cc_goal_or_over');
    model.onChangeComboOutcomeId(model.defaultComboOutcomeId);
  }, [model]);

  return (
    <QueryState
      isLoading={model.loading}
      error={model.errorMessage ?? null}
      isEmpty={false}
      renderLoading={() => <LoadingState />}
      renderError={() => (
        <AppErrorState
          title={model.errorMessage ?? ta('error.generic', 'Si è verificato un errore')}
          onRetry={model.refetch}
          retryLabel={ta('retry', 'Riprova')}
          debugMessage={model.errorMessage ?? undefined}
        />
      )}
    >
      <ScrollView
        {...matchScroll}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <MarketSelector
          market={model.market}
          onChange={(market) => {
            model.onChangeMarket(market);
            closeMenus();
          }}
          styles={styles}
        />
        <View style={styles.selectedWrap}>
          <Text style={styles.selectedLabel} numberOfLines={1} adjustsFontSizeToFit>
            {selectedMarket?.label ?? model.marketLabel}
          </Text>
          <View style={styles.selectedUnderline} />
        </View>
        <View style={styles.section}>
          <LocationToggle value={model.locationFilter} onChange={model.onChangeLocation} />
        </View>
        <MarketFilters model={model} styles={styles} />
        <ComboControls
          awayTeamName={awayTeam.name}
          homeTeamName={homeTeam.name}
          isComboMenuOpen={isComboMenuOpen}
          isOutcomeMenuOpen={isOutcomeMenuOpen}
          model={model}
          onCloseMenus={closeMenus}
          onToggleCombo={() => setIsComboMenuOpen((open) => !open)}
          onToggleOutcome={() => setIsOutcomeMenuOpen((open) => !open)}
          selectedComboLabel={selectedComboLabel}
          selectedOutcomeLabel={selectedOutcomeLabel}
          styles={styles}
          theme={theme}
        />
        <SummaryRows
          awayTeamName={awayTeam.name}
          homeTeamName={homeTeam.name}
          model={model}
          styles={styles}
          theme={theme}
        />
        {model.isEmpty ? (
          <AppEmptyState
            title={ta('empty.message', 'Nessuna partita trovata con questi filtri.')}
            actionLabel={ta('empty.reset', 'Reset filtri')}
            onAction={resetFilters}
          />
        ) : null}
        <MatchColumns
          awayTeamId={awayTeam.id}
          homeTeamId={homeTeam.id}
          model={model}
          styles={styles}
          theme={theme}
        />
      </ScrollView>
    </QueryState>
  );
}

function MarketSelector({
  market,
  onChange,
  styles,
}: {
  market: ClassicMarketKey;
  onChange: (market: ClassicMarketKey) => void;
  styles: ClassicAnalysisStyles;
}) {
  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<(typeof MARKET_OPTIONS)[number]>) => (
      <Pressable
        onPress={() => onChange(item.key)}
        accessibilityRole="button"
        accessibilityLabel={item.label}
        accessibilityState={{ selected: market === item.key }}
        testID={`classic-market-${item.key}`}
        style={({ pressed }) => [
          styles.marketPill,
          market === item.key && styles.marketPillActive,
          pressed && styles.storyButtonPressed,
        ]}
      >
        <Text
          style={[styles.marketPillLabel, market === item.key && styles.marketPillLabelActive]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
      </Pressable>
    ),
    [market, onChange, styles],
  );
  return (
    <FlatList
      data={MARKET_OPTIONS}
      horizontal
      keyExtractor={(item) => item.key}
      renderItem={renderItem}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.storiesContent}
      style={styles.storiesRow}
    />
  );
}

function MarketFilters({ model, styles }: { model: ClassicModel; styles: ClassicAnalysisStyles }) {
  const isUo = model.market === 'uo_match' || model.market === 'uo_team';
  const lines = model.market === 'uo_match' ? model.lineOptions.match : model.lineOptions.team;
  const selectedLine = model.market === 'uo_match' ? model.matchLine : model.teamLine;
  const onLineSelect =
    model.market === 'uo_match' ? model.onChangeMatchLine : model.onChangeTeamLine;
  return (
    <>
      {isUo ? (
        <PillRow
          values={['over', 'under'] as const}
          selected={model.uoDirection}
          onSelect={model.onChangeDirection}
          styles={styles}
        />
      ) : null}
      {model.market === 'uo_match' || model.market === 'uo_team' ? (
        <LinePills values={lines} selected={selectedLine} onSelect={onLineSelect} styles={styles} />
      ) : null}
      {model.market === 'multigol_match' || model.market === 'multigol_team' ? (
        <MultigolPills model={model} styles={styles} />
      ) : null}
    </>
  );
}

function PillRow<T extends string>({
  labels,
  values,
  selected,
  onSelect,
  styles,
}: {
  labels?: Record<T, string>;
  values: readonly T[];
  selected: T;
  onSelect: (value: T) => void;
  styles: ClassicAnalysisStyles;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.wrapCentered}>
        {values.map((value) => (
          <Pressable
            key={value}
            onPress={() => onSelect(value)}
            accessibilityRole="button"
            accessibilityLabel={labels?.[value] ?? (value === 'over' ? 'Over' : 'Under')}
            accessibilityState={{ selected: value === selected }}
            style={({ pressed }) => [
              styles.chip,
              value === selected && styles.chipActive,
              pressed && styles.chipPressed,
            ]}
          >
            <Text style={[styles.chipLabel, value === selected && styles.chipLabelActive]}>
              {labels?.[value] ?? (value === 'over' ? 'Over' : 'Under')}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function LinePills<T extends string | number>({
  values,
  selected,
  onSelect,
  styles,
}: {
  values: readonly T[];
  selected: T;
  onSelect: (line: T) => void;
  styles: ClassicAnalysisStyles;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.linesRow}>
        {values.map((line) => (
          <Pressable
            key={line}
            onPress={() => onSelect(line)}
            accessibilityRole="button"
            accessibilityLabel={`Linea ${line}`}
            accessibilityState={{ selected: line === selected }}
            style={({ pressed }) => [
              styles.lineChip,
              line === selected && styles.lineChipActive,
              pressed && styles.chipPressed,
            ]}
          >
            <Text style={[styles.lineChipLabel, line === selected && styles.lineChipLabelActive]}>
              {line}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function MultigolPills({ model, styles }: { model: ClassicModel; styles: ClassicAnalysisStyles }) {
  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<ClassicMultigolPreset>) => (
      <Pressable
        onPress={() => model.onChangeMultigolLine(item)}
        accessibilityRole="button"
        accessibilityLabel={item}
        accessibilityState={{ selected: item === model.multigolLine }}
        style={({ pressed }) => [
          styles.chip,
          item === model.multigolLine && styles.chipActive,
          pressed && styles.chipPressed,
        ]}
      >
        <Text style={[styles.chipLabel, item === model.multigolLine && styles.chipLabelActive]}>
          {item}
        </Text>
      </Pressable>
    ),
    [model, styles],
  );
  return (
    <View style={styles.section}>
      <FlatList
        data={model.lineOptions.multigol}
        horizontal
        keyExtractor={(line) => line}
        renderItem={renderItem}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.singleRowFilters}
      />
    </View>
  );
}

function ComboControls({
  awayTeamName,
  homeTeamName,
  isComboMenuOpen,
  isOutcomeMenuOpen,
  model,
  onCloseMenus,
  onToggleCombo,
  onToggleOutcome,
  selectedComboLabel,
  selectedOutcomeLabel,
  styles,
  theme,
}: {
  awayTeamName: string;
  homeTeamName: string;
  isComboMenuOpen: boolean;
  isOutcomeMenuOpen: boolean;
  model: ClassicModel;
  onCloseMenus: () => void;
  onToggleCombo: () => void;
  onToggleOutcome: () => void;
  selectedComboLabel: string;
  selectedOutcomeLabel: string;
  styles: ClassicAnalysisStyles;
  theme: ClassicAnalysisTheme;
}) {
  const isCombo = model.market === 'combo_base' || model.market === 'combo_chance';
  const comboOptions =
    model.market === 'combo_chance' ? model.comboChanceMarketOptions : model.comboMarketOptions;
  if (!isCombo) return null;
  const selectCombo = (key: string) => {
    if (model.market === 'combo_chance')
      model.onChangeComboChanceMarketKey(key as typeof model.comboChanceMarketKey);
    else model.onChangeComboMarketKey(key as typeof model.comboMarketKey);
    onCloseMenus();
  };
  const selectedComboKey =
    model.market === 'combo_chance' ? model.comboChanceMarketKey : model.comboMarketKey;
  const needsMatchLine =
    (model.market === 'combo_base' &&
      model.selectedComboOption?.requiresUoLine &&
      model.selectedComboOption.requiresUoLine !== 'team') ||
    (model.market === 'combo_chance' && model.selectedComboChanceOption?.requiresUoLine);
  return (
    <View style={styles.section}>
      <Dropdown
        label={selectedComboLabel}
        isOpen={isComboMenuOpen}
        onToggle={onToggleCombo}
        options={comboOptions}
        selectedKey={selectedComboKey}
        onSelect={selectCombo}
        styles={styles}
        theme={theme}
        accessibilityLabel={
          model.market === 'combo_chance'
            ? ta('classic.comboChance.selector', 'Seleziona combo chance')
            : ta('classic.combo.selector', 'Seleziona combo')
        }
      />
      <View style={[styles.comboDropdownWrap, styles.comboOutcomeWrap]}>
        <Dropdown
          label={selectedOutcomeLabel}
          isOpen={isOutcomeMenuOpen}
          onToggle={onToggleOutcome}
          options={model.comboOutcomeOptions.map((option) => ({
            key: option.id,
            label: option.label,
          }))}
          selectedKey={model.comboOutcomeId}
          onSelect={(id) => {
            model.onChangeComboOutcomeId(id);
            onCloseMenus();
          }}
          styles={styles}
          theme={theme}
          accessibilityLabel={ta('classic.combo.outcome', 'Seleziona esito')}
        />
      </View>
      {model.market === 'combo_base' && model.selectedComboOption?.requiresSegnaSide ? (
        <PillRow
          labels={{ home: homeTeamName, away: awayTeamName }}
          values={['home', 'away'] as const}
          selected={model.comboSegnaSide}
          onSelect={model.onChangeComboSegnaSide}
          styles={styles}
        />
      ) : null}
      {needsMatchLine && model.lineOptions.comboUo.length > 0 ? (
        <LinePills
          values={model.lineOptions.comboUo}
          selected={model.matchLine}
          onSelect={model.onChangeMatchLine}
          styles={styles}
        />
      ) : null}
      {model.market === 'combo_base' && model.selectedComboOption?.requiresUoLine === 'team' ? (
        <LinePills
          values={model.lineOptions.team}
          selected={model.teamLine}
          onSelect={model.onChangeTeamLine}
          styles={styles}
        />
      ) : null}
      {model.market === 'combo_base' && model.selectedComboOption?.requiresMultigolLine ? (
        <MultigolPills model={model} styles={styles} />
      ) : null}
    </View>
  );
}

function Dropdown({
  accessibilityLabel,
  isOpen,
  label,
  onSelect,
  onToggle,
  options,
  selectedKey,
  styles,
  theme,
}: {
  accessibilityLabel: string;
  isOpen: boolean;
  label: string;
  onSelect: (key: string) => void;
  onToggle: () => void;
  options: readonly { key: string; label: string }[];
  selectedKey: string;
  styles: ClassicAnalysisStyles;
  theme: ClassicAnalysisTheme;
}) {
  return (
    <View style={styles.comboDropdownWrap}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [
          styles.comboDropdownTrigger,
          pressed && styles.comboDropdownPressed,
        ]}
      >
        <Text style={styles.comboDropdownLabel} numberOfLines={1} adjustsFontSizeToFit>
          {label}
        </Text>
        {isOpen ? (
          <ChevronUp size={16} color={theme.colors.textSecondary} />
        ) : (
          <ChevronDown size={16} color={theme.colors.textSecondary} />
        )}
      </Pressable>
      {isOpen ? (
        <View style={styles.comboDropdownMenu}>
          {options.map((option) => (
            <Pressable
              key={option.key}
              onPress={() => onSelect(option.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: option.key === selectedKey }}
              style={({ pressed }) => [
                styles.comboDropdownItem,
                option.key === selectedKey && styles.comboDropdownItemActive,
                pressed && styles.comboDropdownPressed,
              ]}
            >
              <Text
                style={[
                  styles.comboDropdownItemLabel,
                  option.key === selectedKey && styles.comboDropdownItemLabelActive,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function SummaryRows({
  awayTeamName,
  homeTeamName,
  model,
  styles,
  theme,
}: {
  awayTeamName: string;
  homeTeamName: string;
  model: ClassicModel;
  styles: ClassicAnalysisStyles;
  theme: ClassicAnalysisTheme;
}) {
  const caption = (settled: number) =>
    settled > 0 && settled < LOW_SAMPLE_THRESHOLD
      ? ta('summary.lowSample', 'pochi dati')
      : undefined;
  return (
    <View style={styles.ringsRow}>
      <View style={styles.ringCol}>
        <ColumnSummary
          fraction={`${model.homeSummary.wins}/${model.homeSummary.settled}`}
          percentage={model.homeSummary.percentage}
          label={homeTeamName}
          color={theme.colors.success}
          caption={caption(model.homeSummary.settled)}
        />
      </View>
      <View style={styles.ringCol}>
        <ColumnSummary
          fraction={`${model.awaySummary.wins}/${model.awaySummary.settled}`}
          percentage={model.awaySummary.percentage}
          label={awayTeamName}
          color={theme.colors.success}
          caption={caption(model.awaySummary.settled)}
        />
      </View>
    </View>
  );
}

function MatchColumns({
  awayTeamId,
  homeTeamId,
  model,
  styles,
  theme,
}: {
  awayTeamId: string;
  homeTeamId: string;
  model: ClassicModel;
  styles: ClassicAnalysisStyles;
  theme: ClassicAnalysisTheme;
}) {
  return (
    <View style={styles.columns}>
      <View style={styles.column}>
        {model.homeMatches.map((item) => (
          <SettlementCard
            key={`home-${item.match.id}`}
            teamId={homeTeamId}
            item={item}
            styles={styles}
            theme={theme}
          />
        ))}
      </View>
      <View style={styles.column}>
        {model.awayMatches.map((item) => (
          <SettlementCard
            key={`away-${item.match.id}`}
            teamId={awayTeamId}
            item={item}
            styles={styles}
            theme={theme}
          />
        ))}
      </View>
    </View>
  );
}

const SettlementCard = memo(function SettlementCard({
  item,
  styles,
  teamId,
  theme,
}: {
  item: ClassicAnalyzedMatch;
  styles: ClassicAnalysisStyles;
  teamId: string;
  theme: ClassicAnalysisTheme;
}) {
  const opponent =
    String(item.match.home_team_id ?? '') === String(teamId)
      ? item.match.away_team
      : item.match.home_team;
  const isItalian = getLocale() === 'it';
  const details = useMemo(
    () => getTeamResultDetails(item.teamResult, isItalian, theme),
    [isItalian, item.teamResult, theme],
  );
  return (
    <View style={styles.card}>
      <View style={[styles.cardAccent, { backgroundColor: details.color }]} />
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
        <View style={[styles.badge, { backgroundColor: details.color }]}>
          <Text style={[styles.badgeText, { color: details.textColor }]}>{details.label}</Text>
        </View>
      </View>
    </View>
  );
});

function getTeamResultDetails(
  result: ClassicAnalyzedMatch['teamResult'],
  isItalian: boolean,
  theme: ClassicAnalysisTheme,
) {
  if (result === 'win')
    return {
      color: theme.colors.success,
      label: isItalian ? 'V' : 'W',
      textColor: theme.colors.accentContrast,
    };
  if (result === 'loss')
    return {
      color: theme.colors.danger,
      label: isItalian ? 'S' : 'L',
      textColor: theme.colors.accentContrast,
    };
  return {
    color: theme.colors.warning,
    label: isItalian ? 'P' : 'D',
    textColor: theme.colors.black,
  };
}
