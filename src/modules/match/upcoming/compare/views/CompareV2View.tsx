import React, { useState } from 'react';
import {
  FlatList,
  type ListRenderItemInfo,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { Text, useAppTheme } from '@/core/theme';
import {
  COMPARE_BALL_POSSESSION_ICON,
  COMPARE_FOULS_ICON,
  COMPARE_TACKLES_ICON,
} from '@/shared/assets/images';
import type { MarketFamily } from '@/shared/markets/types';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { ExpectedRing } from '../components/ExpectedRing';
import { LoadingState } from '../components/LoadingState';
import { V2MarketStories, type V2MarketStory } from '../components/V2MarketStories';
import { mc } from '../i18n/register';
import type { CompareV2Markets } from '../services/compareV2';
import { useCompareV2Query } from '../services/queries';

type TeamInfo = { name: string; logo: string };

export type CompareV2ViewProps = {
  fixtureId?: string | number | null;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  marketFamily: MarketFamily;
};

type ClassicMarket =
  | 'btts'
  | 'uo_match'
  | 'uo_team'
  | 'uo_match_1h'
  | 'uo_team_1h'
  | 'multigol_match'
  | 'multigol_team'
  | 'c06_gng_uo'
  | 'c16_uo_home_away'
  | 'cc_goal_or_over'
  | 'cc_goal_or_under'
  | 'cc_nogoal_or_over'
  | 'cc_nogoal_or_under'
  | 'c22_2t_1x2_uo';
type StatisticsMarket = 'possession' | 'tackles' | 'fouls';

const CLASSIC_MARKETS: readonly V2MarketStory<ClassicMarket>[] = [
  { key: 'btts', title: 'BTTS', storyTop: 'BTTS' },
  { key: 'uo_match', title: 'U/O Partita', storyTop: 'U/O', storyBottom: 'Partita' },
  { key: 'uo_team', title: 'U/O Squadra', storyTop: 'U/O', storyBottom: 'Squadra' },
  { key: 'uo_match_1h', title: 'U/O Partita 1T', storyTop: 'U/O', storyBottom: 'Partita 1T' },
  { key: 'uo_team_1h', title: 'U/O Squadra 1T', storyTop: 'U/O', storyBottom: 'Squadra 1T' },
  {
    key: 'multigol_match',
    title: 'Multigol Partita',
    storyTop: 'MG',
    storyBottom: 'Partita',
  },
  {
    key: 'multigol_team',
    title: 'Multigol Squadra',
    storyTop: 'MG',
    storyBottom: 'Squadra',
  },
  { key: 'c22_2t_1x2_uo', title: 'Combo 2T', storyTop: 'C22', storyBottom: '2T' },
  { key: 'c06_gng_uo', title: 'Goal/NoGoal + U/O', storyTop: 'C06', storyBottom: 'Combo' },
  { key: 'c16_uo_home_away', title: 'U/O Casa + Ospite', storyTop: 'C16', storyBottom: 'Combo' },
  { key: 'cc_goal_or_over', title: 'Goal O Over', storyTop: 'Goal', storyBottom: 'O Over' },
  { key: 'cc_goal_or_under', title: 'Goal O Under', storyTop: 'Goal', storyBottom: 'O Under' },
  { key: 'cc_nogoal_or_over', title: 'NoGoal O Over', storyTop: 'NoGoal', storyBottom: 'O Over' },
  {
    key: 'cc_nogoal_or_under',
    title: 'NoGoal O Under',
    storyTop: 'NoGoal',
    storyBottom: 'O Under',
  },
];

const STATISTICS_MARKETS: readonly V2MarketStory<StatisticsMarket>[] = [
  {
    key: 'possession',
    title: 'Possesso',
    storyTop: 'Possesso',
    image: COMPARE_BALL_POSSESSION_ICON,
  },
  {
    key: 'tackles',
    title: 'Contrasti',
    storyTop: 'Contrasti',
    image: COMPARE_TACKLES_ICON,
  },
  {
    key: 'fouls',
    title: 'Falli',
    storyTop: 'Falli',
    image: COMPARE_FOULS_ICON,
  },
];

const formatPercent = (value: number) => `${value.toFixed(1)}%`;
const formatExpected = (value: number) => value.toFixed(1);
const staticStyles = StyleSheet.create({
  centerText: { textAlign: 'center' },
  choice: { borderWidth: 1 },
  ringItem: { alignItems: 'center', width: 122 },
  ringLabel: { textAlign: 'center' },
  ringRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});

function ChoiceRow<T extends string>({
  values,
  selected,
  onSelect,
  testID,
}: {
  values: { key: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
  testID: string;
}) {
  const theme = useAppTheme();
  const renderChoice = ({ item: value }: ListRenderItemInfo<{ key: T; label: string }>) => {
    const active = value.key === selected;
    return (
      <Pressable
        key={value.key}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        onPress={() => onSelect(value.key)}
        style={[
          staticStyles.choice,
          {
            backgroundColor: active ? theme.colors.success : theme.colors.transparent,
            borderColor: active ? theme.colors.success : theme.colors.borderStrong,
            borderRadius: theme.radius.pill,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: Math.max(4, Math.round(theme.spacing.xs)),
          },
        ]}
      >
        <Text
          style={{
            color: active ? theme.colors.accentContrast : theme.colors.textSecondary,
            fontFamily: theme.fonts.semibold,
            fontSize: theme.fontSizes.xs,
          }}
        >
          {value.label}
        </Text>
      </Pressable>
    );
  };
  return (
    <FlatList
      horizontal
      data={values}
      extraData={selected}
      keyExtractor={choiceKey}
      renderItem={renderChoice}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: theme.spacing.sm, paddingVertical: theme.spacing.sm }}
      testID={testID}
    />
  );
}

const choiceKey = (value: { key: string }) => value.key;

function RingRow({
  items,
}: {
  items: { label: string; value: number; maxValue: number; color: string; percent?: boolean }[];
}) {
  const theme = useAppTheme();
  return (
    <View style={[staticStyles.ringRow, { gap: theme.spacing.lg }]}>
      {items.map((item) => (
        <View key={item.label} style={staticStyles.ringItem}>
          <Text
            style={[
              staticStyles.ringLabel,
              {
                color: theme.colors.textPrimary,
                fontFamily: theme.fonts.bold,
                fontSize: theme.fontSizes.md,
                marginBottom: theme.spacing.sm,
              },
            ]}
            numberOfLines={2}
            adjustsFontSizeToFit
          >
            {item.label}
          </Text>
          <ExpectedRing
            value={item.value}
            maxValue={item.maxValue}
            label={item.label}
            color={item.color}
            trackColor={theme.colors.surfaceAlt}
            valueFormatter={item.percent ? formatPercent : formatExpected}
            size={110}
            showLabel={false}
          />
        </View>
      ))}
    </View>
  );
}

function ProbabilityPair({
  firstLabel,
  firstValue,
  secondLabel,
  secondValue,
}: {
  firstLabel: string;
  firstValue: number;
  secondLabel: string;
  secondValue: number;
}) {
  const theme = useAppTheme();
  return (
    <RingRow
      items={[
        {
          label: firstLabel,
          value: firstValue,
          maxValue: 100,
          color: theme.colors.accent,
          percent: true,
        },
        {
          label: secondLabel,
          value: secondValue,
          maxValue: 100,
          color: theme.colors.warning,
          percent: true,
        },
      ]}
    />
  );
}

function StatisticsSurface({
  markets,
  homeTeam,
  awayTeam,
}: {
  markets: CompareV2Markets;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
}) {
  const theme = useAppTheme();
  const [selected, setSelected] = useState<StatisticsMarket>('possession');
  const selectedCountMarket = selected === 'fouls' ? markets.fouls : markets.tackles;
  const expectedMax = Math.max(1, selectedCountMarket.expected_total);

  return (
    <>
      <V2MarketStories
        options={STATISTICS_MARKETS}
        selected={selected}
        onSelect={setSelected}
        testID="compare.v2.statistics.markets"
      />
      {selected === 'possession' ? (
        <RingRow
          items={[
            {
              label: homeTeam.name,
              value: markets.possession.expected_home_percent,
              maxValue: 100,
              color: theme.colors.accent,
              percent: true,
            },
            {
              label: awayTeam.name,
              value: markets.possession.expected_away_percent,
              maxValue: 100,
              color: theme.colors.warning,
              percent: true,
            },
          ]}
        />
      ) : (
        <View style={{ gap: theme.spacing.xl }}>
          <RingRow
            items={[
              {
                label: homeTeam.name,
                value: selectedCountMarket.expected_home,
                maxValue: expectedMax,
                color: theme.colors.accent,
              },
              {
                label: awayTeam.name,
                value: selectedCountMarket.expected_away,
                maxValue: expectedMax,
                color: theme.colors.warning,
              },
              {
                label: 'Totale atteso',
                value: selectedCountMarket.expected_total,
                maxValue: expectedMax,
                color: theme.colors.success,
              },
            ]}
          />
          <Text style={[staticStyles.centerText, { color: theme.colors.textSecondary }]}>
            Linea {selectedCountMarket.line.toFixed(1)}
          </Text>
          <ProbabilityPair
            firstLabel={`Over ${selectedCountMarket.line.toFixed(1)}`}
            firstValue={selectedCountMarket.over_percent}
            secondLabel={`Under ${selectedCountMarket.line.toFixed(1)}`}
            secondValue={selectedCountMarket.under_percent}
          />
        </View>
      )}
    </>
  );
}

type HalfLine = '0.5' | '1.5' | '2.5';
type MatchResult = 'H' | 'D' | 'A';

const CHANCE_TITLES = {
  cc_goal_or_over: 'Goal O Over',
  cc_goal_or_under: 'Goal O Under',
  cc_nogoal_or_over: 'NoGoal O Over',
  cc_nogoal_or_under: 'NoGoal O Under',
} as const;
type ChanceMarket = keyof typeof CHANCE_TITLES;
const isChanceMarket = (market: ClassicMarket): market is ChanceMarket => market in CHANCE_TITLES;

function ChanceSurface({
  market,
  selected,
  line,
  onLineChange,
  lineOptions,
}: {
  market: CompareV2Markets[ChanceMarket];
  selected: ChanceMarket;
  line: string;
  onLineChange: (line: string) => void;
  lineOptions: { key: string; label: string }[];
}) {
  const theme = useAppTheme();
  const selectedLine = market.lines.find((item) => item.line === Number(line));
  if (!selectedLine) return null;
  const title = CHANCE_TITLES[selected];
  return (
    <View style={{ gap: theme.spacing.lg }}>
      <ChoiceRow
        values={lineOptions}
        selected={line}
        onSelect={onLineChange}
        testID={`compare.v2.${selected}.lines`}
      />
      <ProbabilityPair
        firstLabel={`${title} ${line}: Sì`}
        firstValue={selectedLine.yes_percent}
        secondLabel={`${title} ${line}: No`}
        secondValue={selectedLine.no_percent}
      />
    </View>
  );
}

function C22Surface({
  market,
  homeTeam,
  awayTeam,
  line,
  result,
  onLineChange,
  onResultChange,
}: {
  market: CompareV2Markets['c22_2t_1x2_uo'];
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  line: HalfLine;
  result: MatchResult;
  onLineChange: (line: HalfLine) => void;
  onResultChange: (result: MatchResult) => void;
}) {
  const theme = useAppTheme();
  const lineOptions: { key: HalfLine; label: string }[] = [
    { key: '0.5', label: '0.5' },
    { key: '1.5', label: '1.5' },
    { key: '2.5', label: '2.5' },
  ];
  const resultOptions: { key: MatchResult; label: string }[] = [
    { key: 'H', label: homeTeam.name },
    { key: 'D', label: 'Pareggio' },
    { key: 'A', label: awayTeam.name },
  ];
  const resultLabel = resultOptions.find((option) => option.key === result)?.label ?? result;
  const lineValue = Number(line);
  const over = market.outcomes.find(
    (item) => item.line === lineValue && item.result === result && item.total_side === 'OVER',
  );
  const under = market.outcomes.find(
    (item) => item.line === lineValue && item.result === result && item.total_side === 'UNDER',
  );
  if (!over || !under) return null;

  return (
    <View style={{ gap: theme.spacing.lg }}>
      <ChoiceRow
        values={lineOptions}
        selected={line}
        onSelect={onLineChange}
        testID="compare.v2.c22.lines"
      />
      <ChoiceRow
        values={resultOptions}
        selected={result}
        onSelect={onResultChange}
        testID="compare.v2.c22.result"
      />
      <ProbabilityPair
        firstLabel={`${resultLabel} + Over ${line}`}
        firstValue={over.probability_percent}
        secondLabel={`${resultLabel} + Under ${line}`}
        secondValue={under.probability_percent}
      />
    </View>
  );
}

function ComboOutcomesSurface({
  markets,
  selected,
  line,
  onLineChange,
  lineOptions,
  homeTeam,
  awayTeam,
}: {
  markets: CompareV2Markets;
  selected: 'c06_gng_uo' | 'c16_uo_home_away';
  line: string;
  onLineChange: (line: string) => void;
  lineOptions: { key: string; label: string }[];
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
}) {
  const theme = useAppTheme();
  const lineValue = Number(line);
  const isGoalCombo = selected === 'c06_gng_uo';
  const items = isGoalCombo
    ? markets.c06_gng_uo.outcomes
        .filter((item) => item.line === lineValue)
        .map((item) => ({
          label: `${item.goal_side === 'goal' ? 'Goal' : 'No Goal'} + ${item.total_side === 'over' ? 'Over' : 'Under'} ${line}`,
          value: item.probability_percent,
          maxValue: 100,
          color: theme.colors.accent,
          percent: true,
        }))
    : markets.c16_uo_home_away.outcomes
        .filter((item) => item.line === lineValue)
        .map((item) => ({
          label: `${homeTeam.name} ${item.home_side === 'over' ? 'Over' : 'Under'} + ${awayTeam.name} ${item.away_side === 'over' ? 'Over' : 'Under'} ${line}`,
          value: item.probability_percent,
          maxValue: 100,
          color: theme.colors.accent,
          percent: true,
        }));
  return (
    <View style={{ gap: theme.spacing.lg }}>
      <ChoiceRow
        values={lineOptions}
        selected={line}
        onSelect={onLineChange}
        testID={isGoalCombo ? 'compare.v2.c06.lines' : 'compare.v2.c16.lines'}
      />
      <RingRow items={items} />
    </View>
  );
}

function ClassicSurface({
  markets,
  homeTeam,
  awayTeam,
}: {
  markets: CompareV2Markets;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
}) {
  const theme = useAppTheme();
  const [selected, setSelected] = useState<ClassicMarket>('btts');
  const [line, setLine] = useState('2.5');
  const [h1Line, setH1Line] = useState<'0.5' | '1.5' | '2.5'>('1.5');
  const [h1TeamLine, setH1TeamLine] = useState<'0.5' | '1.5'>('0.5');
  const [side, setSide] = useState<'home' | 'away'>('home');
  const [range, setRange] = useState('1-3');
  const [c22Line, setC22Line] = useState<'0.5' | '1.5' | '2.5'>('2.5');
  const [c22Result, setC22Result] = useState<'H' | 'D' | 'A'>('H');
  const teamName = side === 'home' ? homeTeam.name : awayTeam.name;
  const lineValue = Number(line);

  const lineOptions = ['0.5', '1.5', '2.5', '3.5', '4.5'].map((key) => ({ key, label: key }));
  const h1MatchLineOptions: { key: '0.5' | '1.5' | '2.5'; label: string }[] = [
    { key: '0.5', label: '0.5' },
    { key: '1.5', label: '1.5' },
    { key: '2.5', label: '2.5' },
  ];
  const h1TeamLineOptions: { key: '0.5' | '1.5'; label: string }[] = [
    { key: '0.5', label: '0.5' },
    { key: '1.5', label: '1.5' },
  ];
  const sideOptions = [
    { key: 'home' as const, label: homeTeam.name },
    { key: 'away' as const, label: awayTeam.name },
  ];
  const rangeOptions = markets.multigol_match.ranges.map((item) => ({
    key: item.range,
    label: item.range,
  }));

  let content: React.ReactNode;
  if (selected === 'btts') {
    content = (
      <ProbabilityPair
        firstLabel="Goal"
        firstValue={markets.btts.yes_percent}
        secondLabel="No Goal"
        secondValue={markets.btts.no_percent}
      />
    );
  } else if (selected === 'uo_match') {
    const selectedLine = markets.uo_match.lines.find((item) => item.line === lineValue)!;
    content = (
      <View style={{ gap: theme.spacing.lg }}>
        <ChoiceRow
          values={lineOptions}
          selected={line}
          onSelect={setLine}
          testID="compare.v2.uo-match.lines"
        />
        <ProbabilityPair
          firstLabel={`Over ${line}`}
          firstValue={selectedLine.over_percent}
          secondLabel={`Under ${line}`}
          secondValue={selectedLine.under_percent}
        />
      </View>
    );
  } else if (selected === 'uo_team') {
    const selectedLine = markets.uo_team.lines.find(
      (item) => item.side === side && item.line === lineValue,
    )!;
    content = (
      <View style={{ gap: theme.spacing.lg }}>
        <ChoiceRow
          values={sideOptions}
          selected={side}
          onSelect={setSide}
          testID="compare.v2.uo-team.side"
        />
        <ChoiceRow
          values={lineOptions}
          selected={line}
          onSelect={setLine}
          testID="compare.v2.uo-team.lines"
        />
        <ProbabilityPair
          firstLabel={`${teamName} Over ${line}`}
          firstValue={selectedLine.over_percent}
          secondLabel={`${teamName} Under ${line}`}
          secondValue={selectedLine.under_percent}
        />
      </View>
    );
  } else if (selected === 'uo_match_1h') {
    const selectedLine = markets.uo_match_1h.lines.find((item) => item.line === Number(h1Line));
    content = selectedLine ? (
      <View style={{ gap: theme.spacing.lg }}>
        <ChoiceRow
          values={h1MatchLineOptions}
          selected={h1Line}
          onSelect={setH1Line}
          testID="compare.v2.uo-match-1h.lines"
        />
        <ProbabilityPair
          firstLabel={`1T Over ${h1Line}`}
          firstValue={selectedLine.over_percent}
          secondLabel={`1T Under ${h1Line}`}
          secondValue={selectedLine.under_percent}
        />
      </View>
    ) : null;
  } else if (selected === 'uo_team_1h') {
    const selectedLine = markets.uo_team_1h.lines.find(
      (item) => item.side === side && item.line === Number(h1TeamLine),
    );
    content = selectedLine ? (
      <View style={{ gap: theme.spacing.lg }}>
        <ChoiceRow
          values={sideOptions}
          selected={side}
          onSelect={setSide}
          testID="compare.v2.uo-team-1h.side"
        />
        <ChoiceRow
          values={h1TeamLineOptions}
          selected={h1TeamLine}
          onSelect={setH1TeamLine}
          testID="compare.v2.uo-team-1h.lines"
        />
        <ProbabilityPair
          firstLabel={`${teamName} 1T Over ${h1TeamLine}`}
          firstValue={selectedLine.over_percent}
          secondLabel={`${teamName} 1T Under ${h1TeamLine}`}
          secondValue={selectedLine.under_percent}
        />
      </View>
    ) : null;
  } else if (selected === 'multigol_match') {
    const selectedRange = markets.multigol_match.ranges.find((item) => item.range === range)!;
    content = (
      <View style={{ gap: theme.spacing.lg }}>
        <ChoiceRow
          values={rangeOptions}
          selected={range}
          onSelect={setRange}
          testID="compare.v2.multigol-match.ranges"
        />
        <RingRow
          items={[
            {
              label: `Multigol ${range}`,
              value: selectedRange.probability_percent,
              maxValue: 100,
              color: theme.colors.accent,
              percent: true,
            },
          ]}
        />
      </View>
    );
  } else if (selected === 'multigol_team') {
    const selectedRange = markets.multigol_team.ranges.find(
      (item) => item.side === side && item.range === range,
    )!;
    content = (
      <View style={{ gap: theme.spacing.lg }}>
        <ChoiceRow
          values={sideOptions}
          selected={side}
          onSelect={setSide}
          testID="compare.v2.multigol-team.side"
        />
        <ChoiceRow
          values={rangeOptions}
          selected={range}
          onSelect={setRange}
          testID="compare.v2.multigol-team.ranges"
        />
        <RingRow
          items={[
            {
              label: `${teamName} ${range}`,
              value: selectedRange.probability_percent,
              maxValue: 100,
              color: theme.colors.accent,
              percent: true,
            },
          ]}
        />
      </View>
    );
  } else if (selected === 'c06_gng_uo' || selected === 'c16_uo_home_away') {
    content = (
      <ComboOutcomesSurface
        markets={markets}
        selected={selected}
        line={line}
        onLineChange={setLine}
        lineOptions={lineOptions}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
      />
    );
  } else if (isChanceMarket(selected)) {
    content = (
      <ChanceSurface
        market={markets[selected]}
        selected={selected}
        line={line}
        onLineChange={setLine}
        lineOptions={lineOptions}
      />
    );
  } else {
    content = (
      <C22Surface
        market={markets.c22_2t_1x2_uo}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        line={c22Line}
        result={c22Result}
        onLineChange={setC22Line}
        onResultChange={setC22Result}
      />
    );
  }

  return (
    <>
      <V2MarketStories
        options={CLASSIC_MARKETS}
        selected={selected}
        onSelect={setSelected}
        testID="compare.v2.classic.markets"
      />
      {content}
    </>
  );
}

export function CompareV2View({ fixtureId, homeTeam, awayTeam, marketFamily }: CompareV2ViewProps) {
  const theme = useAppTheme();
  const query = useCompareV2Query({ fixtureId, enabled: true });
  const contentStyle = {
    gap: theme.spacing.lg,
    paddingBottom: theme.spacing.xxxl,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
  } as const;
  const provenanceStyle = {
    borderTopColor: theme.colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    color: theme.colors.textMuted,
    fontSize: theme.fontSizes.xs,
    marginTop: theme.spacing.xl,
    paddingTop: theme.spacing.md,
    textAlign: 'center',
  } as const;
  const unavailable = !query.data || query.data.readiness !== 'READY';

  return (
    <QueryState
      isLoading={query.isLoading}
      error={query.error}
      isEmpty={!query.isLoading && !query.error && unavailable}
      renderLoading={() => <LoadingState label={mc('v2.loading', 'Caricamento Compare V2...')} />}
      renderError={() => (
        <AppErrorState
          title={mc('v2.error.title', 'Compare V2 non disponibile')}
          subtitle={mc('v2.error.subtitle', 'Impossibile caricare le probabilità certificate.')}
          onRetry={() => query.refetch()}
          retryLabel={mc('actions.retry', 'Riprova')}
          testID="compare.v2.error"
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={mc('v2.unavailable.title', 'Compare V2 non ancora disponibile')}
          subtitle={mc(
            'v2.unavailable.subtitle',
            'Non esiste ancora un’emissione V2 valida per questa partita.',
          )}
          actionLabel={mc('actions.retry', 'Riprova')}
          onAction={() => query.refetch()}
          testID="compare.v2.unavailable"
        />
      )}
    >
      {query.data ? (
        <ScrollView
          contentContainerStyle={contentStyle}
          showsVerticalScrollIndicator={false}
          testID="compare.v2.ready"
        >
          {marketFamily === 'statistics' ? (
            <StatisticsSurface
              markets={query.data.markets}
              homeTeam={homeTeam}
              awayTeam={awayTeam}
            />
          ) : (
            <ClassicSurface markets={query.data.markets} homeTeam={homeTeam} awayTeam={awayTeam} />
          )}
          <Text style={provenanceStyle} testID="compare.v2.provenance">
            {`Compare V2 ${query.data.serving_contract_version} · ${query.data.emission_id.slice(0, 8)}`}
          </Text>
        </ScrollView>
      ) : null}
    </QueryState>
  );
}
