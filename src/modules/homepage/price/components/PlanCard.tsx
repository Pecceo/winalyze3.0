// File: src/modules/homepage/price/components/PlanCard.tsx
// Descrizione: Card presentazionale per un piano.
// Responsabilità: Mostrare info del piano e gestire selection/CTA.

import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Button, TouchableRipple } from 'react-native-paper';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hp, hpList } from '../i18n/register';
import { trackCardImpression } from '../services/queries';
import type { Plan } from '../services/schemas';
import { formatPrice, withAlpha } from '../utils';

export type PlanCardProps = {
  plan: Plan;
  selected: boolean;
  onSelect: (key: string) => void;
  onCheckout: (name: string) => void;
  cardHeight?: number;
};

const resolvePlanKey = (plan: Plan): 'bronze' | 'silver' | 'gold' | null => {
  const raw = `${plan.id ?? ''} ${plan.name ?? ''}`.toLowerCase();
  if (raw.includes('free')) return 'bronze';
  if (raw.includes('bronze')) return 'bronze';
  if (raw.includes('silver')) return 'silver';
  if (raw.includes('gold')) return 'gold';
  return null;
};

export function PlanCard({ plan, selected, onSelect, onCheckout, cardHeight }: PlanCardProps) {
  const theme = useAppTheme();
  const impressionTracked = useRef(false);
  const planKey = resolvePlanKey(plan);
  const tone =
    planKey === 'bronze'
      ? theme.colors.tierBronze
      : planKey === 'silver'
        ? theme.colors.tierSilver
        : planKey === 'gold'
          ? theme.colors.tierGold
          : (plan.color ?? theme.colors.accent);

  useEffect(() => {
    impressionTracked.current = false;
  }, [plan.name]);
  useEffect(() => {
    if (!impressionTracked.current) {
      trackCardImpression(plan.name);
      impressionTracked.current = true;
    }
  }, [plan.name]);

  const features =
    planKey !== null ? hpList(`plans.${planKey}.features`, plan.features) : plan.features;
  const displayName = planKey !== null ? hp(`plans.${planKey}.name`, plan.name) : plan.name;
  const label =
    planKey !== null
      ? hp(`plans.${planKey}.label`, displayName.toUpperCase())
      : displayName.toUpperCase();

  const { priceText, periodText } = formatPrice({
    amountCents: plan.price_cents,
    currency: plan.currency,
    interval: plan.interval,
    fallbackPrice: plan.price,
    fallbackPeriod: plan.period,
  });

  const ctaLabel = !plan.checkoutEnabled
    ? hp('cta.unavailable', 'Non disponibile')
    : planKey !== null
      ? hp('cta.subscribe', 'Abbonati')
      : plan.buttonText || hp('cta.subscribe', 'Abbonati');
  const resolvedHeight = cardHeight ?? Math.round(theme.spacing.giant * 3.5);

  const styles = useMemo(() => {
    const next: {
      badge: ViewStyle;
      badgeText: TextStyle;
      card: ViewStyle;
      cardContent: ViewStyle;
      cardWrap: ViewStyle;
      contentTop: ViewStyle;
      cta: ViewStyle;
      ctaContent: ViewStyle;
      ctaLabel: TextStyle;
      ctaLabelDisabled: TextStyle;
      ctaWrap: ViewStyle;
      featureDot: ViewStyle;
      featureRow: ViewStyle;
      featureText: TextStyle;
      features: ViewStyle;
      labelPill: ViewStyle;
      labelText: TextStyle;
      periodText: TextStyle;
      planName: TextStyle;
      priceRow: ViewStyle;
      priceText: TextStyle;
    } = {
      badge: {
        alignSelf: 'center',
        backgroundColor: withAlpha(tone, 0.25),
        borderColor: withAlpha(tone, 0.45),
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.xs,
        position: 'absolute',
        top: -theme.spacing.md,
        zIndex: 2,
      },
      badgeText: {
        color: tone,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        letterSpacing: 0.4,
      },
      card: {
        backgroundColor: theme.colors.surfaceAlt,
        borderColor: selected ? tone : theme.colors.borderStrong,
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        height: resolvedHeight,
        overflow: 'hidden',
        padding: theme.spacing.xl,
      },
      cardContent: { flex: 1, justifyContent: 'space-between' },
      cardWrap: { paddingTop: theme.spacing.md },
      contentTop: {},
      cta: { borderRadius: theme.radius.lg },
      ctaContent: { paddingVertical: theme.spacing.sm },
      ctaLabel: {
        color: theme.colors.black,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
        textTransform: 'none',
      },
      ctaLabelDisabled: {
        color: theme.colors.disabled,
      },
      ctaWrap: { paddingBottom: theme.spacing.sm },
      featureDot: {
        backgroundColor: tone,
        borderRadius: theme.radius.pill,
        height: 8,
        marginRight: theme.spacing.sm,
        marginTop: 6,
        width: 8,
      },
      featureRow: {
        alignItems: 'flex-start',
        flexDirection: 'row',
        marginBottom: theme.spacing.md,
      },
      featureText: {
        color: theme.colors.textPrimary,
        flex: 1,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.md,
        lineHeight: theme.fontSizes.lg + 6,
      },
      features: { marginBottom: theme.spacing.lg, marginTop: theme.spacing.lg },
      labelPill: {
        alignSelf: 'flex-start',
        backgroundColor: withAlpha(tone, 0.18),
        borderColor: withAlpha(tone, 0.4),
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.xs,
      },
      labelText: {
        color: tone,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        letterSpacing: 0.4,
      },
      periodText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        marginLeft: theme.spacing.xs,
      },
      planName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes['2xl'],
        marginTop: theme.spacing.lg,
      },
      priceRow: {
        alignItems: 'baseline',
        flexDirection: 'row',
        marginTop: theme.spacing.md,
      },
      priceText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes['2xl'],
      },
    };

    return next;
  }, [theme, tone, resolvedHeight, selected]);

  return (
    <TouchableRipple
      testID={`plan-card-${plan.id ?? plan.name}`}
      onPress={() => onSelect(plan.id ?? plan.name)}
      accessibilityRole="button"
      accessibilityLabel={`${displayName}. ${priceText} ${periodText}`}
      rippleColor={withAlpha(tone, 0.2)}
      style={styles.cardWrap}
    >
      <View>
        {plan.popular && (
          <View style={styles.badge}>
            <AppText style={styles.badgeText}>
              {hp('popular', 'Più Popolare').toUpperCase()}
            </AppText>
          </View>
        )}
        <View style={styles.card}>
          <LinearGradient
            colors={[withAlpha(tone, 0.3), withAlpha(tone, 0.1), 'transparent']}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.cardContent}>
            <View style={styles.contentTop}>
              <View style={styles.labelPill}>
                <AppText style={styles.labelText}>{label}</AppText>
              </View>
              <View style={styles.priceRow}>
                <AppText style={styles.priceText}>{priceText}</AppText>
                <AppText style={styles.periodText}>{periodText}</AppText>
              </View>
              <AppText style={styles.planName}>{displayName}</AppText>
              <View style={styles.features}>
                {features.map((feature, idx) => (
                  <View key={`${feature}-${idx}`} style={styles.featureRow}>
                    <View style={styles.featureDot} />
                    <AppText style={styles.featureText}>{feature}</AppText>
                  </View>
                ))}
              </View>
            </View>
            <View style={styles.ctaWrap}>
              {plan.checkoutEnabled ? (
                <Button
                  testID={`plan-cta-${plan.id ?? plan.name}`}
                  mode="contained"
                  buttonColor={tone}
                  textColor={theme.colors.black}
                  style={styles.cta}
                  contentStyle={styles.ctaContent}
                  labelStyle={styles.ctaLabel}
                  onPress={() => onCheckout(displayName)}
                >
                  {ctaLabel}
                </Button>
              ) : (
                <Button
                  testID={`plan-cta-disabled-${plan.id ?? plan.name}`}
                  mode="outlined"
                  style={styles.cta}
                  contentStyle={styles.ctaContent}
                  labelStyle={[styles.ctaLabel, styles.ctaLabelDisabled]}
                  disabled
                  accessibilityState={{ disabled: true }}
                >
                  {ctaLabel}
                </Button>
              )}
            </View>
          </View>
        </View>
      </View>
    </TouchableRipple>
  );
}
