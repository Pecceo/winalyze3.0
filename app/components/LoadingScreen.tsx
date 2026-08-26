import React, { memo } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';

import { t, useLocale } from '@/core/i18n';
import { WINALYZE_LOGO } from '@/shared/assets/images';
import { Image } from '@/shared/components/SafeImage';

const LOADING_COLORS = {
  appTitle: '#ffffff',
  container: 'transparent',
  loadingText: '#94a3b8',
  logoBackground: '#1e293b',
  spinner: '#3B82F6',
} as const;

const LoadingScreen = memo(function LoadingScreen() {
  useLocale();
  const loadingLabel = t('common.loading');

  return (
    <View style={styles.container}>
      <Image
        source={WINALYZE_LOGO}
        style={styles.logo}
        contentFit="contain"
        cachePolicy="memory-disk"
      />
      <Text style={styles.appTitle}>WinAlyze</Text>
      <ActivityIndicator size="large" color={LOADING_COLORS.spinner} style={styles.spinner} />
      <Text style={styles.loadingText}>{loadingLabel}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  appTitle: {
    color: LOADING_COLORS.appTitle,
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 40,
  },
  container: {
    alignItems: 'center',
    backgroundColor: LOADING_COLORS.container,
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  loadingText: {
    color: LOADING_COLORS.loadingText,
    fontSize: 16,
  },
  logo: {
    backgroundColor: LOADING_COLORS.logoBackground,
    borderRadius: 24,
    height: 120,
    marginBottom: 24,
    width: 120,
  },
  spinner: {
    marginBottom: 16,
  },
});

export default LoadingScreen;
