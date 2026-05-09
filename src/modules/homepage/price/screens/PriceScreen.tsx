// File: src/modules/homepage/price/screens/PriceScreen.tsx
// Descrizione: Schermata UI della tab "Prezzi" con slider orizzontale dei piani.
// Responsabilità: Caricare piani, tracciare opened, applicare guard e mostrare UI.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, View, useWindowDimensions } from 'react-native';
import type { ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { isPriceEnabled } from '@/core/flags';
import { Text as AppText, useAppTheme } from '@/core/theme';
import { useHomepagePerfOpen } from '@/modules/homepage/shared/hooks/useHomepagePerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { LoadingState } from '../components/LoadingState';
import { PlanCard } from '../components/PlanCard';
import { usePlans } from '../hooks/usePlans';
import { hp, registerHomepagePriceI18n } from '../i18n/register';
import { trackOpened, trackPlanSelected, trackTimeOnPage } from '../services/queries';
import type { Plan } from '../services/schemas';

export function PriceScreen(): React.JSX.Element {
  registerHomepagePriceI18n();
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<string | null>(null);
  const listRef = useRef<FlatList<Plan> | null>(null);
  const enabled = isPriceEnabled();
  const { data: plans, loading, error, refetch } = usePlans(enabled);
  const pricePerf = useMemo(() => {
    const status = !enabled
      ? 'disabled'
      : error
        ? 'error'
        : plans.length === 0
          ? 'empty'
          : 'success';

    return {
      metrics: {
        enabled,
        plansCount: plans.length,
      },
      status,
    };
  }, [enabled, error, plans.length]);

  useHomepagePerfOpen({
    analyticsEvent: 'Homepage.Price.Perf.Open',
    loading: enabled ? loading : false,
    metrics: pricePerf.metrics,
    scope: 'homepage.price',
    status: pricePerf.status,
  });

  useEffect(() => {
    if (enabled) trackOpened();
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const start = Date.now();
    return () => {
      const ms = Date.now() - start;
      trackTimeOnPage(ms);
    };
  }, [enabled]);

  useEffect(() => {
    if (!selected) return;
    const keys = new Set(plans.map((p: Plan) => p.id ?? p.name));
    if (!keys.has(selected)) setSelected(null);
  }, [plans, selected]);

  const layout = useMemo(() => {
    const safeWidth = Math.max(width, 320);
    const safeHeight = Math.max(height, 640);
    const cardGap = theme.spacing.md;
    const peek = Math.max(theme.spacing['2xl'], cardGap + theme.spacing.sm);
    const maxCardWidth = 420;
    const cardWidth = Math.min(safeWidth - peek * 2, maxCardWidth);
    const sidePadding = Math.max((safeWidth - cardWidth) / 2, peek);
    const cardHeight = Math.min(safeHeight * 0.68, 560);
    return { sidePadding, cardGap, cardWidth, cardHeight };
  }, [height, theme, width]);

  const styles = useMemo(() => {
    const next: {
      cardItem: ViewStyle;
      cardItemLast: ViewStyle;
      cardItemSpacing: ViewStyle;
      center: ViewStyle;
      disabledWrap: ViewStyle;
      header: ViewStyle;
      listContent: ViewStyle;
      safeArea: ViewStyle;
    } = {
      cardItem: { width: layout.cardWidth },
      cardItemLast: { marginRight: 0 },
      cardItemSpacing: { marginRight: layout.cardGap },
      center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
      disabledWrap: { alignItems: 'center', flex: 1, justifyContent: 'center' },
      header: {
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.lg,
      },
      listContent: {
        paddingBottom: theme.spacing['7xl'] + insets.bottom,
        paddingHorizontal: layout.sidePadding,
        paddingTop: theme.spacing.xl,
      },
      safeArea: { flex: 1 },
    };

    return next;
  }, [insets.bottom, layout.cardGap, layout.cardWidth, layout.sidePadding, theme]);

  const onSelect = useCallback(
    (key: string, index: number) => {
      setSelected((prev) => (prev === key ? null : key));
      trackPlanSelected(key);
      listRef.current?.scrollToIndex({ index, animated: true });
    },
    [setSelected],
  );

  const snapOffsets = useMemo(() => {
    const interval = layout.cardWidth + layout.cardGap;
    return plans.map((_, index) => index * interval);
  }, [layout.cardGap, layout.cardWidth, plans]);

  const getItemLayout = useCallback(
    (_: ArrayLike<Plan> | null | undefined, index: number) => {
      const length = layout.cardWidth + layout.cardGap;
      return { length, offset: length * index, index };
    },
    [layout.cardGap, layout.cardWidth],
  );

  if (!enabled) {
    return (
      <View style={styles.disabledWrap} testID="screen.home.price">
        <View testID="screen.home.price.disabled">
          <AppEmptyState title={hp('disabled', 'Funzione temporaneamente disabilitata')} />
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']} testID="screen.home.price">
      <View style={styles.header}>
        <AppText variant="header">{hp('title', 'Abbonamenti')}</AppText>
        <AppText variant="bodyMuted">
          {hp('subtitle.unavailable', 'Gli abbonamenti non sono disponibili in questa release.')}
        </AppText>
      </View>
      <QueryState
        isLoading={loading}
        error={error}
        isEmpty={plans.length === 0}
        renderLoading={() => (
          <LoadingState cardWidth={layout.cardWidth} cardHeight={layout.cardHeight} />
        )}
        renderError={(err) => (
          <View style={styles.center}>
            <AppErrorState
              title={hp('error.generic', 'Qualcosa è andato storto. Riprova più tardi.')}
              onRetry={() => refetch()}
              debugMessage={err instanceof Error ? err.message : undefined}
            />
          </View>
        )}
        renderEmpty={() => (
          <View style={styles.center}>
            <AppEmptyState title={hp('empty', 'Nessun piano disponibile')} />
          </View>
        )}
      >
        <FlatList
          ref={listRef}
          data={plans}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.id ?? item.name}
          decelerationRate="fast"
          snapToOffsets={snapOffsets}
          contentContainerStyle={styles.listContent}
          getItemLayout={getItemLayout}
          renderItem={({ item, index }) => (
            <View
              style={[
                styles.cardItem,
                index === plans.length - 1 ? styles.cardItemLast : styles.cardItemSpacing,
              ]}
            >
              <PlanCard
                plan={item}
                selected={selected === (item.id ?? item.name)}
                onSelect={(key) => onSelect(key, index)}
                onCheckout={() => undefined}
                cardHeight={layout.cardHeight}
              />
            </View>
          )}
        />
      </QueryState>
    </SafeAreaView>
  );
}
