// File: src/modules/homepage/winai/components/scanner/WinAiScanStage.tsx
// Descrizione: Palco "scanner del valore" del modulo WinAI (senza card): radar + metriche live +
// checklist di scansione; al reveal la % diventa il conteggio reale al centro del radar,
// con una frase e il CTA finale.
/* eslint-disable react-native/no-raw-text -- testo letterale dentro AppText (Text del tema) */

import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { hw } from '@/modules/homepage/winai/i18n/register';
import { withAlpha } from '@/modules/homepage/winai/utils/color';

import { useScanChoreography, type WinAiScanPhase } from './useScanChoreography';
import { ValueRadar } from './ValueRadar';

type Props = {
  phase: WinAiScanPhase;
  progress: number;
  searchVersion: number;
  resultCount?: number;
  onLaunch: () => void;
  onReveal: () => void;
};

const QUOTE_TARGET = 2480;
const MATCH_TARGET = 820;
const LEAGUE_TARGET = 63;
const STEP_STARTS = [0.05, 0.24, 0.44, 0.64, 0.82];

function formatInt(value: number): string {
  try {
    return new Intl.NumberFormat().format(Math.round(value));
  } catch {
    return String(Math.round(value));
  }
}

export function WinAiScanStage({
  phase,
  progress,
  searchVersion,
  resultCount = 0,
  onLaunch,
  onReveal,
}: Props): React.ReactElement {
  const theme = useAppTheme();
  const { s } = useScanChoreography({ phase, searchVersion });

  const idleStyle = useAnimatedStyle(() => ({ opacity: s.heroCopy.value }));
  const scanStyle = useAnimatedStyle(() => ({ opacity: s.scanning.value }));
  const dossierStyle = useAnimatedStyle(() => ({
    opacity: s.dossier.value,
    transform: [{ translateY: (1 - s.dossier.value) * 16 }],
  }));
  const pctStyle = useAnimatedStyle(() => ({ opacity: 1 - s.dossier.value }));
  const countStyle = useAnimatedStyle(() => ({
    opacity: s.dossier.value,
    transform: [{ scale: 0.6 + s.dossier.value * 0.4 }],
  }));
  const ctaSearchStyle = useAnimatedStyle(() => ({
    opacity: s.ctaSearch.value,
    transform: [{ translateY: (1 - s.ctaSearch.value) * 12 }],
  }));
  const ctaRevealStyle = useAnimatedStyle(() => ({
    opacity: s.ctaReveal.value,
    transform: [{ translateY: (1 - s.ctaReveal.value) * 12 }],
  }));

  const styles = useMemo(() => makeStyles(theme), [theme]);

  const pct = `${Math.round(progress * 100)}%`;

  const metrics = [
    {
      key: 'quote',
      value: formatInt(QUOTE_TARGET * progress),
      label: hw('scan.metric.quote', 'Quote'),
    },
    {
      key: 'partite',
      value: formatInt(MATCH_TARGET * progress),
      label: hw('scan.metric.partite', 'Partite'),
    },
    {
      key: 'leghe',
      value: formatInt(LEAGUE_TARGET * progress),
      label: hw('scan.metric.leghe', 'Leghe'),
    },
  ];

  const steps = [
    { key: 'sync', label: hw('scan.log.sync', 'Connessione ai bookmaker') },
    { key: 'calib', label: hw('scan.log.calib', 'Lettura delle quote live') },
    { key: 'leagues', label: hw('scan.log.leagues', 'Analisi di tutti i campionati') },
    { key: 'edge', label: hw('scan.log.edge', 'Calcolo delle probabilità reali') },
    { key: 'filter', label: hw('scan.log.filter', 'Seleziono le quote con valore') },
  ];
  const allDone = progress >= 0.97;
  const activeIndex = allDone
    ? steps.length
    : Math.max(0, STEP_STARTS.filter((start) => progress >= start).length - 1);

  return (
    <View style={styles.stage} testID="winai-scan-stage">
      <LinearGradient
        colors={[withAlpha(theme.colors.accent, 0.12), 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.6 }}
        style={StyleSheet.absoluteFillObject}
      />

      <View style={styles.content}>
        <View style={styles.radarWrap}>
          <ValueRadar scan={s} progress={progress} revealed={phase === 'reveal'} />
          {/* idle/searching: percentuale */}
          <Animated.View style={[styles.centerOverlay, pctStyle]} pointerEvents="none">
            <AppText style={styles.pctText}>{pct}</AppText>
            <AppText variant="caption" style={styles.centerLabel}>
              {hw('scan.core', 'valore')}
            </AppText>
          </Animated.View>
          {/* reveal: conteggio reale */}
          <Animated.View style={[styles.centerOverlay, countStyle]} pointerEvents="none">
            <AppText style={styles.countText}>{resultCount}</AppText>
            <AppText variant="caption" style={styles.centerLabel}>
              {hw('scan.reveal.label', 'valuebet trovate')}
            </AppText>
          </Animated.View>
        </View>

        <View style={styles.console}>
          {/* idle: titolo + sottotitolo accattivanti */}
          <Animated.View style={[styles.layer, styles.layerCenter, idleStyle]} pointerEvents="none">
            <AppText variant="header" style={styles.idleTitle}>
              {hw('hero.title', 'Scova le quote sbagliate')}
            </AppText>
            <AppText variant="bodyMuted" style={styles.subtitle}>
              {hw(
                'hero.subtitle',
                'L’AI analizza migliaia di quote e ti porta solo le scommesse dove hai un vantaggio.',
              )}
            </AppText>
          </Animated.View>

          {/* searching: metriche + checklist */}
          <Animated.View style={[styles.layer, scanStyle]} pointerEvents="none">
            <View style={styles.metricRow}>
              {metrics.map((metric) => (
                <View key={metric.key} style={styles.metric}>
                  <AppText style={styles.metricValue}>{metric.value}</AppText>
                  <AppText variant="caption" style={styles.metricLabel}>
                    {metric.label}
                  </AppText>
                </View>
              ))}
            </View>

            <View style={styles.checklist}>
              {steps.map((step, index) => {
                const done = allDone || index < activeIndex;
                const active = !done && index === activeIndex;
                return (
                  <View key={step.key} style={styles.stepRow}>
                    <View
                      style={[
                        styles.stepDot,
                        done
                          ? styles.stepDotDone
                          : active
                            ? styles.stepDotActive
                            : styles.stepDotPending,
                      ]}
                    >
                      {done ? (
                        <AppText style={styles.stepCheck}>✓</AppText>
                      ) : active ? (
                        <View style={styles.stepInner} />
                      ) : null}
                    </View>
                    <AppText
                      variant="label"
                      style={[
                        styles.stepText,
                        done
                          ? styles.stepTextDone
                          : active
                            ? styles.stepTextActive
                            : styles.stepTextPending,
                      ]}
                    >
                      {step.label}
                    </AppText>
                  </View>
                );
              })}
            </View>
          </Animated.View>

          {/* reveal: frase */}
          <Animated.View
            style={[styles.layer, styles.layerCenter, dossierStyle]}
            pointerEvents="none"
          >
            <AppText variant="header" style={styles.revealTitle}>
              {hw('scan.reveal.title', 'Le tue occasioni sono pronte')}
            </AppText>
            <AppText variant="bodyMuted" style={styles.revealLine}>
              {hw('scan.reveal.line', 'Le quote con più valore, già selezionate per te.')}
            </AppText>
          </Animated.View>
        </View>

        <View style={styles.ctaSlot}>
          <Animated.View
            style={[styles.ctaFill, ctaSearchStyle]}
            pointerEvents={phase === 'idle' ? 'auto' : 'none'}
          >
            <Pressable
              accessibilityLabel={hw('scan.cta.start', 'Avvia scansione')}
              accessibilityRole="button"
              onPress={onLaunch}
              style={styles.ctaSearch}
              testID="winai-search-button"
            >
              <AppText variant="search" style={styles.ctaSearchText}>
                {hw('scan.cta.start', 'Avvia scansione')}
              </AppText>
            </Pressable>
          </Animated.View>

          <Animated.View
            style={[styles.ctaFill, ctaRevealStyle]}
            pointerEvents={phase === 'reveal' ? 'auto' : 'none'}
          >
            <Pressable
              accessibilityLabel={hw('reveal.cta', 'Mostra le valuebet')}
              accessibilityRole="button"
              onPress={onReveal}
              style={styles.ctaReveal}
              testID="winai-reveal-button"
            >
              <AppText variant="search" style={styles.ctaRevealText}>
                {hw('reveal.cta', 'Mostra le valuebet')}
              </AppText>
            </Pressable>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

type AppThemeShape = ReturnType<typeof useAppTheme>;

function makeStyles(theme: AppThemeShape) {
  const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });
  const styles: {
    centerLabel: TextStyle;
    centerOverlay: ViewStyle;
    checklist: ViewStyle;
    console: ViewStyle;
    content: ViewStyle;
    countText: TextStyle;
    ctaFill: ViewStyle;
    ctaReveal: ViewStyle;
    ctaRevealText: TextStyle;
    ctaSearch: ViewStyle;
    ctaSearchText: TextStyle;
    ctaSlot: ViewStyle;
    idleTitle: TextStyle;
    layer: ViewStyle;
    layerCenter: ViewStyle;
    metric: ViewStyle;
    metricLabel: TextStyle;
    metricRow: ViewStyle;
    metricValue: TextStyle;
    pctText: TextStyle;
    radarWrap: ViewStyle;
    revealLine: TextStyle;
    revealTitle: TextStyle;
    stage: ViewStyle;
    stepCheck: TextStyle;
    stepDot: ViewStyle;
    stepDotActive: ViewStyle;
    stepDotDone: ViewStyle;
    stepDotPending: ViewStyle;
    stepInner: ViewStyle;
    stepRow: ViewStyle;
    stepText: TextStyle;
    stepTextActive: TextStyle;
    stepTextDone: TextStyle;
    stepTextPending: TextStyle;
    subtitle: TextStyle;
  } = {
    stage: {
      minHeight: 476,
    },
    content: {
      flex: 1,
      paddingVertical: theme.spacing.md,
    },
    radarWrap: {
      alignItems: 'center',
      height: 212,
      justifyContent: 'center',
      marginTop: theme.spacing.md,
    },
    centerOverlay: {
      alignItems: 'center',
      bottom: 0,
      justifyContent: 'center',
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    },
    pctText: {
      color: theme.colors.accent,
      fontFamily: mono,
      fontSize: theme.fontSizes.xl,
      fontWeight: '800',
    },
    countText: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes['2xl'],
    },
    centerLabel: {
      color: theme.colors.textMuted,
      letterSpacing: 1,
      marginTop: 1,
      textTransform: 'uppercase',
    },
    console: {
      flex: 1,
      marginTop: theme.spacing.lg,
      position: 'relative',
    },
    layer: {
      bottom: 0,
      justifyContent: 'center',
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    },
    layerCenter: { alignItems: 'center' },
    idleTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      textAlign: 'center',
    },
    subtitle: { marginTop: theme.spacing.sm, textAlign: 'center' },
    revealTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      textAlign: 'center',
    },
    revealLine: { marginTop: theme.spacing.sm, textAlign: 'center' },
    metricRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
    },
    metric: { alignItems: 'center', flex: 1 },
    metricValue: {
      color: theme.colors.textPrimary,
      fontFamily: mono,
      fontSize: theme.fontSizes.xl,
      fontWeight: '800',
    },
    metricLabel: {
      color: theme.colors.textMuted,
      letterSpacing: 0.5,
      marginTop: 2,
      textTransform: 'uppercase',
    },
    checklist: {
      gap: theme.spacing.sm,
      marginTop: theme.spacing.xl,
    },
    stepRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.md },
    stepDot: {
      alignItems: 'center',
      borderRadius: 999,
      height: 20,
      justifyContent: 'center',
      width: 20,
    },
    stepDotDone: { backgroundColor: theme.colors.accent },
    stepDotActive: {
      backgroundColor: withAlpha(theme.colors.accent, 0.16),
      borderColor: theme.colors.accent,
      borderWidth: 1.5,
    },
    stepDotPending: {
      borderColor: theme.colors.border,
      borderWidth: 1.5,
    },
    stepInner: {
      backgroundColor: theme.colors.accent,
      borderRadius: 999,
      height: 8,
      width: 8,
    },
    stepCheck: {
      color: theme.colors.accentContrast,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
    },
    stepText: { flex: 1, minWidth: 0 },
    stepTextDone: { color: theme.colors.textSecondary },
    stepTextActive: { color: theme.colors.textPrimary, fontFamily: theme.fonts.semibold },
    stepTextPending: { color: theme.colors.textMuted },
    ctaSlot: {
      height: theme.spacing['6xl'],
      justifyContent: 'center',
      marginTop: theme.spacing.md,
      position: 'relative',
    },
    ctaFill: {
      bottom: 0,
      justifyContent: 'center',
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    },
    ctaSearch: {
      alignItems: 'center',
      backgroundColor: theme.colors.accent,
      borderRadius: theme.borderRadii.pill,
      justifyContent: 'center',
      paddingVertical: theme.spacing.md,
    },
    ctaSearchText: { color: theme.colors.accentContrast },
    ctaReveal: {
      alignItems: 'center',
      backgroundColor: withAlpha(theme.colors.accent, 0.12),
      borderColor: theme.colors.accent,
      borderRadius: theme.borderRadii.pill,
      borderWidth: 1.5,
      justifyContent: 'center',
      paddingVertical: theme.spacing.md,
    },
    ctaRevealText: { color: theme.colors.accent },
  };

  return StyleSheet.create(styles);
}
