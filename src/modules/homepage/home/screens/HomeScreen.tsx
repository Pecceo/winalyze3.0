// File: src/modules/homepage/home/screens/HomeScreen.tsx
// Descrizione: Home screen con ricerca, leghe preferite e campionati per nazione.

import React, { useEffect, useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Button } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/core/theme';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';
import { track } from '@/src/core/analytics';
import { t } from '@/src/core/i18n';
import { logger } from '@/src/core/logger/logger';

import {
  CountryLeaguesAccordion,
  HomeHeader,
  LeagueCarousel,
  LoadingState,
  SearchBar,
  SectionTitle,
} from '../components';
import { useHomeLeagueFavorites, useHomeLeagues, useHomeSearch, useHomeTokens } from '../hooks';
import { hh, registerHomepageHomeI18n } from '../i18n/register';
import { recordHomePerfMetric } from '../lib/perfRecorder';
import { summarizeLeagues } from '../lib/summary';

export function HomeScreen() {
  registerHomepageHomeI18n();
  const { leagues, loading, refresh, error } = useHomeLeagues();
  const { favoriteLeagueIds, favoriteLeagues, toggleFavorite } = useHomeLeagueFavorites(leagues);
  const {
    searchQuery,
    setSearchQuery,
    searchResults,
    searchStatus,
    searchErrorMessage,
    searching,
    isSlow,
    performSearch,
    clearSearch,
  } = useHomeSearch();
  const { theme, layout } = useHomeTokens();
  const insets = useSafeAreaInsets();
  const loggedTTIRef = useRef(false);
  const ttiStartRef = useRef<number>(
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now(),
  );
  const prevLoadingRef = useRef<boolean | null>(null);
  const bottomPadding = Math.max(
    layout.sectionGap * 2,
    theme.spacing['7xl'] + theme.spacing['5xl'] + insets.bottom,
  );
  const contentContainerStyle: ViewStyle = {
    ...styles.scrollContent,
    paddingBottom: bottomPadding,
  };
  const horizontalPaddingStyle: ViewStyle = { paddingHorizontal: layout.pagePadding };
  const allLeaguesTitleWrapStyle: ViewStyle = {
    paddingHorizontal: layout.pagePadding,
    marginTop: layout.sectionGap,
  };
  const allLeaguesContentWrapStyle: ViewStyle = {
    marginTop: theme.spacing.lg,
    paddingHorizontal: layout.pagePadding,
  };
  const favoritesWrapStyle: ViewStyle = { marginTop: theme.spacing.lg };
  const favoritesEmptyTextStyle: TextStyle = {
    color: theme.colors.textSecondary,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.sm,
  };
  const leaguesSectionWrapStyle: ViewStyle = { marginTop: layout.sectionGap };

  const buttonStyles = useMemo(() => {
    const next: {
      primaryButton: ViewStyle;
      primaryButtonContent: ViewStyle;
      primaryButtonText: TextStyle;
    } = {
      primaryButton: {
        borderRadius: theme.radius.md,
        marginTop: theme.spacing.md,
      },
      primaryButtonContent: {
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.sm,
      },
      primaryButtonText: { fontWeight: '600', textTransform: 'none' },
    };

    return next;
  }, [theme]);

  const summary = useMemo(() => summarizeLeagues(leagues ?? []), [leagues]);
  const favoritesCount = favoriteLeagues.length;

  useEffect(() => {
    track('Homepage.Home.Opened');
  }, []);

  const isEmpty = (leagues?.length ?? 0) === 0;

  useEffect(() => {
    const now =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();

    // Se entriamo in loading (es. refetch/manuale), resetta il timer e permette un nuovo log TTI.
    if (loading && prevLoadingRef.current === false) {
      ttiStartRef.current = now;
      loggedTTIRef.current = false;
    }

    if (!loading && !loggedTTIRef.current) {
      loggedTTIRef.current = true;
      const ttiMs = now - (ttiStartRef.current ?? now);
      const leaguesCount = leagues?.length ?? 0;
      logger.info('homepage.home', 'perf:tti', {
        ttiMs,
        leaguesCount,
      });
      logger.info(
        'homepage.home',
        `perf:tti:summary ttiMs=${Math.round(ttiMs)} leaguesCount=${leaguesCount}`,
      );
      track('Homepage.Home.Perf.TTI', {
        ttiMs,
        leaguesCount,
      });
      recordHomePerfMetric({
        type: 'tti',
        ttiMs,
        leaguesCount,
      });
    }

    prevLoadingRef.current = loading;
  }, [loading, leagues]);

  const renderLeaguesSection = () => {
    if (loading) {
      return <LoadingState message={hh('loading', 'Caricamento campionati...')} />;
    }

    if (error) {
      const fallbackMessage = t('common.error');
      const rawMessage = (error as Error | null)?.message;
      const safeMessage =
        typeof rawMessage === 'string' && rawMessage.trim().length > 0
          ? rawMessage
          : fallbackMessage;
      return (
        <View style={horizontalPaddingStyle}>
          <AppErrorState
            title={t('common.errorTitle')}
            subtitle={safeMessage}
            onRetry={() => {
              track('Homepage.Home.Reload.Error');
              refresh();
            }}
            retryLabel={t('common.retry')}
            debugMessage={typeof rawMessage === 'string' ? rawMessage : undefined}
            testID="home-error-view"
          />
        </View>
      );
    }

    if (isEmpty) {
      return (
        <View style={horizontalPaddingStyle}>
          <AppEmptyState title={getSafeEmptyTitle()} />
          <Button
            mode="contained"
            buttonColor={theme.colors.accent}
            textColor={theme.colors.accentContrast}
            style={buttonStyles.primaryButton}
            contentStyle={buttonStyles.primaryButtonContent}
            labelStyle={buttonStyles.primaryButtonText}
            testID="home-reload-button"
            accessibilityLabel={hh('reload', 'Ricarica')}
            onPress={() => {
              logger.info('homepage.home', 'home:reload:pressed');
              track('Homepage.Home.Reload.Empty');
              refresh();
            }}
          >
            {hh('reload', 'Ricarica')}
          </Button>
        </View>
      );
    }

    return (
      <View>
        <View style={horizontalPaddingStyle}>
          <SectionTitle count={favoritesCount}>
            {hh('sections.favorites', 'Leghe preferite')}
          </SectionTitle>
        </View>
        <View style={favoritesWrapStyle}>
          {favoriteLeagues.length > 0 ? (
            <LeagueCarousel leagues={favoriteLeagues} testIDPrefix="home.favoriteLeague." />
          ) : (
            <View style={horizontalPaddingStyle}>
              <Text style={favoritesEmptyTextStyle}>
                {hh('favorites.empty', 'Non hai ancora campionati preferiti')}
              </Text>
            </View>
          )}
        </View>

        <View style={allLeaguesTitleWrapStyle}>
          <SectionTitle count={summary.leaguesCount}>
            {hh('sections.allLeagues', 'Tutti i campionati')}
          </SectionTitle>
        </View>
        <View style={allLeaguesContentWrapStyle}>
          <CountryLeaguesAccordion
            leagues={leagues || []}
            favoriteLeagueIds={favoriteLeagueIds}
            onToggleFavorite={toggleFavorite}
          />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.screen} testID="screen.home.leagues">
      <ScrollView
        contentContainerStyle={contentContainerStyle}
        showsVerticalScrollIndicator={false}
        testID="home.leagues.scroll"
      >
        <HomeHeader />

        <View style={horizontalPaddingStyle}>
          <SearchBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSearch={performSearch}
            searchResults={searchResults}
            searchStatus={searchStatus}
            searchErrorMessage={searchErrorMessage}
            searching={searching}
            isSlow={isSlow}
            onClear={clearSearch}
          />
        </View>

        <View style={leaguesSectionWrapStyle}>{renderLeaguesSection()}</View>
      </ScrollView>
    </View>
  );
}

function getSafeEmptyTitle(): string {
  const title = hh('empty.title', 'Nessun campionato disponibile');
  const fallback = 'Nessun campionato disponibile';
  return title && title.trim().length > 0 ? title : fallback;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
  },
});
