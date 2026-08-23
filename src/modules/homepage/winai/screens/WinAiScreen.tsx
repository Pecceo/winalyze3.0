/* eslint-disable react-native/no-unused-styles */
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Circle, Line, Svg } from 'react-native-svg';

import { Text, useAppTheme } from '@/core/theme';
import { AppBackground } from '@/modules/homepage/shared/components/AppBackground';
import { AnimatedWinalyzeMark } from '@/shared/brand';

import { hw, registerHomepageWinAiI18n } from '../i18n/register';
import { withAlpha } from '../utils/color';

const SAFE_AREA_STYLE = { flex: 1 } as const;
const SIGNAL_GRID = [-84, -42, 0, 42, 84] as const;

export function WinAiScreen(): React.ReactElement {
  registerHomepageWinAiI18n();
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const reveal = useSharedValue(reduceMotion ? 1 : 0);
  const signal = useSharedValue(reduceMotion ? 0.42 : 0);
  const stageSize = Math.max(248, Math.min(width - theme.spacing['4xl'], 336));

  useEffect(() => {
    if (reduceMotion) {
      reveal.value = 1;
      signal.value = 0.42;
      return;
    }

    reveal.value = withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) });
    signal.value = withDelay(
      360,
      withRepeat(withTiming(1, { duration: 2600, easing: Easing.linear }), -1, false),
    );
    return () => {
      cancelAnimation(reveal);
      cancelAnimation(signal);
    };
  }, [reduceMotion, reveal, signal]);

  const entranceStyle = useAnimatedStyle(() => ({
    opacity: reveal.value,
    transform: [{ translateY: interpolate(reveal.value, [0, 1], [18, 0]) }],
  }));
  const orbitStyle = useAnimatedStyle(() => ({
    opacity: interpolate(signal.value, [0, 0.5, 1], [0.22, 0.62, 0.22]),
    transform: [{ rotate: `${signal.value * 360}deg` }],
  }));
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: interpolate(signal.value, [0, 0.14, 1], [0, 0.42, 0]),
    transform: [{ scale: interpolate(signal.value, [0, 1], [0.72, 1.12]) }],
  }));

  const styles = useMemo(
    () =>
      StyleSheet.create({
        brand: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.display + 10,
          letterSpacing: -2.2,
          lineHeight: theme.fontSizes.display + 14,
        },
        copy: {
          alignItems: 'center',
          alignSelf: 'center',
          maxWidth: 560,
          width: '100%',
        },
        eyebrow: {
          color: theme.colors.accent,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.xs,
          letterSpacing: 2.2,
          marginBottom: theme.spacing.sm,
          textTransform: 'uppercase',
        },
        headline: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes['2xl'],
          letterSpacing: -0.7,
          lineHeight: theme.fontSizes['2xl'] + 7,
          marginTop: theme.spacing.xl,
          textAlign: 'center',
        },
        labCode: {
          color: theme.colors.textMuted,
          fontFamily: theme.fonts.semibold,
          fontSize: 10,
          letterSpacing: 1.6,
        },
        liveDot: {
          backgroundColor: theme.colors.accent,
          borderRadius: theme.radius.pill,
          height: 7,
          shadowColor: theme.colors.accent,
          shadowOpacity: 0.8,
          shadowRadius: 8,
          width: 7,
        },
        orbitBeam: {
          backgroundColor: theme.colors.accent,
          height: 1,
          marginLeft: stageSize * 0.44,
          shadowColor: theme.colors.accent,
          shadowOpacity: 0.9,
          shadowRadius: 8,
          width: stageSize * 0.4,
        },
        release: {
          color: theme.colors.textMuted,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.xs,
          letterSpacing: 2,
          marginTop: theme.spacing.xxl,
          textTransform: 'uppercase',
        },
        rootContent: {
          flexGrow: 1,
          justifyContent: 'center',
          paddingBottom: theme.spacing['9xl'] + theme.spacing.xl,
          paddingHorizontal: theme.spacing.xxl,
          paddingTop: theme.spacing.lg,
        },
        signalCore: {
          alignItems: 'center',
          justifyContent: 'center',
        },
        signalLabel: {
          color: theme.colors.textMuted,
          fontFamily: theme.fonts.semibold,
          fontSize: 10,
          letterSpacing: 1.5,
          marginTop: theme.spacing.sm,
          textTransform: 'uppercase',
        },
        signalLayer: {
          ...StyleSheet.absoluteFill,
          alignItems: 'center',
          justifyContent: 'center',
        },
        signalPulse: {
          borderColor: withAlpha(theme.colors.accent, 0.7),
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          height: stageSize * 0.78,
          width: stageSize * 0.78,
        },
        signalStage: {
          alignItems: 'center',
          alignSelf: 'center',
          height: stageSize,
          justifyContent: 'center',
          marginTop: theme.spacing.xxxl,
          overflow: 'hidden',
          width: stageSize,
        },
        stageItem: {
          alignItems: 'center',
          flex: 1,
          gap: 5,
          minWidth: 0,
          paddingHorizontal: theme.spacing.xs,
        },
        stageItemLabel: {
          color: theme.colors.textSecondary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.xs,
          textAlign: 'center',
        },
        stageItemState: {
          color: theme.colors.accent,
          fontFamily: theme.fonts.semibold,
          fontSize: 9,
          letterSpacing: 1.2,
          textTransform: 'uppercase',
        },
        stageRail: {
          alignItems: 'stretch',
          borderBottomColor: theme.colors.divider,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.colors.divider,
          borderTopWidth: StyleSheet.hairlineWidth,
          flexDirection: 'row',
          marginTop: theme.spacing.xxxl,
          maxWidth: 560,
          paddingVertical: theme.spacing.lg,
          width: '100%',
        },
        stageSeparator: {
          backgroundColor: theme.colors.divider,
          width: StyleSheet.hairlineWidth,
        },
        status: {
          color: theme.colors.textSecondary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.xs,
        },
        statusGroup: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.sm,
        },
        subtitle: {
          color: theme.colors.textSecondary,
          fontFamily: theme.fonts.regular,
          fontSize: theme.fontSizes.sm,
          lineHeight: theme.fontSizes.sm + 7,
          marginTop: theme.spacing.md,
          maxWidth: 430,
          textAlign: 'center',
        },
        topRail: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: theme.spacing.xxl,
          width: '100%',
        },
      }),
    [stageSize, theme],
  );

  const stages = [
    hw('coming.stage.model', 'Modello'),
    hw('coming.stage.data', 'Dati'),
    hw('coming.stage.risk', 'Controllo rischio'),
  ];

  return (
    <AppBackground>
      <SafeAreaView edges={['top']} style={SAFE_AREA_STYLE} testID="screen.home.winai">
        <ScrollView contentContainerStyle={styles.rootContent} showsVerticalScrollIndicator={false}>
          <Animated.View style={[styles.copy, entranceStyle]}>
            <View style={styles.topRail}>
              <Text style={styles.labCode}>WINALYZE / LAB 01</Text>
              <View style={styles.statusGroup}>
                <View style={styles.liveDot} />
                <Text style={styles.status}>{hw('coming.status', 'Laboratorio attivo')}</Text>
              </View>
            </View>

            <Text style={styles.eyebrow}>{hw('coming.eyebrow', 'Intelligenza predittiva')}</Text>
            <Text style={styles.brand}>WinAI</Text>

            <View
              accessibilityLabel={hw('coming.signal', 'Segnale in calibrazione')}
              style={styles.signalStage}
              testID="winai-coming-soon-signal"
            >
              <LinearGradient
                colors={[
                  withAlpha(theme.colors.accent, 0.18),
                  withAlpha(theme.colors.surface, 0.04),
                  theme.colors.transparent,
                ]}
                end={{ x: 0.8, y: 1 }}
                start={{ x: 0.2, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
              <Svg height={stageSize} style={StyleSheet.absoluteFill} width={stageSize}>
                {SIGNAL_GRID.map((offset) => (
                  <React.Fragment key={offset}>
                    <Line
                      stroke={withAlpha(theme.colors.textPrimary, 0.035)}
                      strokeWidth={1}
                      x1={stageSize / 2 + offset}
                      x2={stageSize / 2 + offset}
                      y1={0}
                      y2={stageSize}
                    />
                    <Line
                      stroke={withAlpha(theme.colors.textPrimary, 0.035)}
                      strokeWidth={1}
                      x1={0}
                      x2={stageSize}
                      y1={stageSize / 2 + offset}
                      y2={stageSize / 2 + offset}
                    />
                  </React.Fragment>
                ))}
                {[0.42, 0.32, 0.22].map((ratio) => (
                  <Circle
                    key={ratio}
                    cx={stageSize / 2}
                    cy={stageSize / 2}
                    fill="none"
                    r={stageSize * ratio}
                    stroke={withAlpha(theme.colors.accent, ratio === 0.42 ? 0.2 : 0.11)}
                    strokeDasharray={ratio === 0.42 ? '3 9' : undefined}
                    strokeWidth={1}
                  />
                ))}
              </Svg>

              <View pointerEvents="none" style={styles.signalLayer}>
                <Animated.View style={[styles.signalPulse, pulseStyle]} />
              </View>
              <Animated.View pointerEvents="none" style={[styles.signalLayer, orbitStyle]}>
                <View style={styles.orbitBeam} />
              </Animated.View>

              <View style={styles.signalCore}>
                <AnimatedWinalyzeMark play reduceMotion={reduceMotion} size={92} />
                <Text style={styles.signalLabel}>
                  {hw('coming.signal', 'Segnale in calibrazione')}
                </Text>
              </View>
            </View>

            <Text style={styles.headline}>
              {hw('coming.headline', 'Il vantaggio non si improvvisa.')}
            </Text>
            <Text style={styles.subtitle}>
              {hw(
                'coming.subtitle',
                'Stiamo addestrando e verificando WinAI prima di metterlo in campo.',
              )}
            </Text>

            <View style={styles.stageRail}>
              {stages.map((stage, index) => (
                <React.Fragment key={stage}>
                  {index > 0 ? <View style={styles.stageSeparator} /> : null}
                  <View style={styles.stageItem}>
                    <Text style={styles.stageItemLabel}>{stage}</Text>
                    <Text style={styles.stageItemState}>
                      {hw('coming.stage.testing', 'In test')}
                    </Text>
                  </View>
                </React.Fragment>
              ))}
            </View>

            <Text style={styles.release}>{hw('coming.release', 'Coming soon')}</Text>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </AppBackground>
  );
}
