import { ChevronsLeft, ChevronsRight } from 'lucide-react-native';
import { memo, useCallback } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import type { ListRenderItemInfo } from 'react-native';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import { ExpectedRing } from '@/modules/match/upcoming/compare/components/ExpectedRing';
import { LoadingState } from '@/modules/match/upcoming/compare/components/LoadingState';
import { mc } from '@/modules/match/upcoming/compare/i18n/register';
import { toFixed1 } from '@/modules/match/upcoming/compare/utils/format';
import { Image } from '@/shared/components/SafeImage';
import { useMatchTabScroll } from '@/shared/hooks/useMatchTabScroll';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import type { CompareCategory, CompareStoryStyles, StatisticsCompareViewProps } from './types';
import { useStatisticsCompareStyles } from './useStatisticsCompareStyles';

type ContentProps = StatisticsCompareViewProps & {
  categories: CompareCategory[];
  error: unknown;
  errorMessage: string | null | undefined;
  hasAvailableExpected: boolean;
  isEmpty: boolean;
  loading: boolean;
  refetch: () => void;
  resolvedSelectedIndex: number;
  selectedCategory: CompareCategory | undefined;
  selectedIndex: number;
  setSelectedIndex: (index: number) => void;
};

const CompareCategoryChip = memo(function CompareCategoryChip({
  category,
  index,
  onSelect,
  selected,
  styles,
}: {
  category: CompareCategory;
  index: number;
  onSelect: (index: number) => void;
  selected: boolean;
  styles: CompareStoryStyles;
}) {
  const handlePress = useCallback(() => onSelect(index), [index, onSelect]);
  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={category.title}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.storyButton,
        selected && styles.storyButtonActive,
        pressed && styles.storyButtonPressed,
      ]}
    >
      <View style={styles.storyInner}>
        <Image
          source={category.image}
          style={styles.storyImage}
          contentFit="contain"
          cachePolicy="memory-disk"
          transition={0}
        />
      </View>
    </Pressable>
  );
});

function ExpectedSection({
  category,
  homeTeam,
  awayTeam,
}: Pick<ContentProps, 'homeTeam' | 'awayTeam'> & { category: CompareCategory }) {
  const theme = useAppTheme();
  const styles = useStatisticsCompareStyles();
  if (!category.expected) {
    return (
      <View style={styles.centered}>
        <Text style={styles.insightLabel}>
          {mc('stat.insufficientData', 'Dati insufficienti per questa statistica.')}
        </Text>
      </View>
    );
  }
  const { expected } = category;
  const maxValue = Math.max(expected.match, 1);
  const formatter = expected.formatValue ? { valueFormatter: expected.formatValue } : {};
  return (
    <View style={styles.expectedSection}>
      <View style={styles.expectedRow}>
        <ExpectedTeamRing
          color={theme.colors.accent}
          label={homeTeam.name}
          value={expected.home}
          maxValue={maxValue}
          styles={styles}
          formatter={formatter}
          testID="match.compare.expected.homeSlot"
        />
        <ExpectedTeamRing
          color={theme.colors.danger}
          label={awayTeam.name}
          value={expected.away}
          maxValue={maxValue}
          styles={styles}
          formatter={formatter}
          testID="match.compare.expected.awaySlot"
        />
      </View>
      <View style={styles.expectedRowSingle}>
        <Text style={styles.ringTopLabel}>{mc('labels.match', 'Partita')}</Text>
        <ExpectedRing
          color={theme.colors.accent}
          label={mc('expected.match', "{{stat}} attesi nell'incontro", { stat: category.title })}
          maxValue={maxValue}
          trackColor={theme.colors.surfaceAlt}
          value={expected.match}
          showLabel={false}
          {...formatter}
          segments={[
            { key: 'away', value: expected.away, color: theme.colors.danger },
            { key: 'home', value: expected.home, color: theme.colors.accent },
          ]}
        />
      </View>
      <CategoryInsights category={category} />
    </View>
  );
}

function ExpectedTeamRing({
  color,
  formatter,
  label,
  maxValue,
  styles,
  testID,
  value,
}: {
  color: string;
  formatter: { valueFormatter?: (value: number) => string };
  label: string;
  maxValue: number;
  styles: ReturnType<typeof useStatisticsCompareStyles>;
  testID: string;
  value: number;
}) {
  const theme = useAppTheme();
  return (
    <View style={styles.expectedTeamSlot} testID={testID}>
      <Text
        style={styles.expectedTeamLabel}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {label}
      </Text>
      <ExpectedRing
        color={color}
        label={label}
        maxValue={maxValue}
        trackColor={theme.colors.surfaceAlt}
        value={value}
        showLabel={false}
        {...formatter}
      />
    </View>
  );
}

function CategoryInsights({ category }: { category: CompareCategory }) {
  const theme = useAppTheme();
  const styles = useStatisticsCompareStyles();
  if (!category.league && !category.ou) return null;
  const leagueColor =
    category.league?.direction === 'above'
      ? theme.colors.accent
      : category.league?.direction === 'below'
        ? theme.colors.info
        : theme.colors.textMuted;
  return (
    <View style={styles.insights}>
      {category.league ? (
        <View style={styles.insightRow}>
          <Text style={styles.insightLabel}>{mc('stat.leagueAvg', 'Media lega')}</Text>
          <Text style={styles.insightValue}>{toFixed1(category.league.leagueTotal)}</Text>
          <View style={styles.tag}>
            <Text
              style={[styles.tagText, { color: leagueColor }]}
            >{`${category.league.deltaPct >= 0 ? '+' : ''}${Math.round(category.league.deltaPct)}%`}</Text>
          </View>
        </View>
      ) : null}
      {category.ou ? <OverUnderBar over={category.ou.over} line={category.ou.line} /> : null}
    </View>
  );
}

function OverUnderBar({ line, over }: { line: number; over: number }) {
  const theme = useAppTheme();
  const styles = useStatisticsCompareStyles();
  const overPercentage = Math.round(over * 100);
  return (
    <View style={styles.ouWrap}>
      <View style={styles.ouLabels}>
        <Text
          style={styles.ouLabelText}
        >{`${mc('stat.over', 'Over')} ${line} · ${overPercentage}%`}</Text>
        <Text
          style={styles.ouLabelText}
        >{`${mc('stat.under', 'Under')} ${line} · ${100 - overPercentage}%`}</Text>
      </View>
      <View style={styles.ouTrack}>
        <View
          style={[styles.ouFill, { backgroundColor: theme.colors.accent, flex: overPercentage }]}
        />
        <View
          style={[
            styles.ouFill,
            { backgroundColor: theme.colors.danger, flex: 100 - overPercentage },
          ]}
        />
      </View>
    </View>
  );
}

export function StatisticsCompareContent(props: ContentProps) {
  const matchScroll = useMatchTabScroll('compare-statistics');
  const theme = useAppTheme();
  const styles = useStatisticsCompareStyles();
  const renderCategory = useCallback(
    ({ item, index }: ListRenderItemInfo<CompareCategory>) => (
      <CompareCategoryChip
        category={item}
        index={index}
        onSelect={props.setSelectedIndex}
        selected={index === props.selectedIndex}
        styles={styles}
      />
    ),
    [props.selectedIndex, props.setSelectedIndex, styles],
  );
  const selectPrevious = () =>
    props.categories.length &&
    props.setSelectedIndex(
      (props.resolvedSelectedIndex - 1 + props.categories.length) % props.categories.length,
    );
  const selectNext = () =>
    props.categories.length &&
    props.setSelectedIndex((props.resolvedSelectedIndex + 1) % props.categories.length);
  return (
    <QueryState
      isLoading={props.loading}
      error={props.error}
      isEmpty={props.isEmpty || !props.hasAvailableExpected}
      renderLoading={() => <LoadingState label={mc('loading', 'Caricamento confronto...')} />}
      renderError={(error) => (
        <View style={styles.centered}>
          <AppErrorState
            title={
              props.errorMessage ??
              mc(
                'error.generic',
                'Si è verificato un errore durante il caricamento delle statistiche',
              )
            }
            debugMessage={error instanceof Error ? error.message : undefined}
          />
        </View>
      )}
      renderEmpty={() => (
        <View style={styles.centered}>
          <AppEmptyState
            title={mc('empty.title', 'Statistiche non disponibili')}
            subtitle={mc(
              'empty.subtitle',
              'Nessuna statistica disponibile al momento per questa partita.',
            )}
            actionLabel={t('common.retry', 'Riprova')}
            onAction={props.refetch}
          />
        </View>
      )}
    >
      <ScrollView
        {...matchScroll}
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {props.showClassicFallbackNotice ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              {t(
                'match.prematch.classic.fallback.description',
                'Mostriamo i mercati statistici per questa visualizzazione.',
              )}
            </Text>
          </View>
        ) : null}
        {props.selectedCategory ? (
          <>
            <FlatList
              data={props.categories}
              horizontal
              keyExtractor={(category) => category.id}
              renderItem={renderCategory}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.storiesContent}
              style={styles.storiesRow}
            />
            <View style={styles.categoryHeaderRow}>
              <Pressable
                onPress={selectPrevious}
                accessibilityRole="button"
                accessibilityLabel={mc('navigation.previous', 'Categoria precedente')}
                hitSlop={10}
              >
                <ChevronsLeft size={26} color={theme.colors.textSecondary} />
              </Pressable>
              <View style={styles.categoryWrap}>
                <Text style={styles.categoryTitle}>{props.selectedCategory.title}</Text>
                <View style={styles.categoryUnderline} />
              </View>
              <Pressable
                onPress={selectNext}
                accessibilityRole="button"
                accessibilityLabel={mc('navigation.next', 'Categoria successiva')}
                hitSlop={10}
              >
                <ChevronsRight size={26} color={theme.colors.textSecondary} />
              </Pressable>
            </View>
            <ExpectedSection
              category={props.selectedCategory}
              homeTeam={props.homeTeam}
              awayTeam={props.awayTeam}
            />
          </>
        ) : null}
      </ScrollView>
    </QueryState>
  );
}
