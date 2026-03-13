import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import Animated, { FadeInDown, FadeOutUp, LinearTransition } from 'react-native-reanimated';

import { tokens } from '../constants/tokens';
import { lq } from '../i18n/register';

type SelectionCardProps = {
  title: string;
  summary: string | null;
  collapsedContent?: React.ReactNode;
  active: boolean;
  completed: boolean;
  enabled: boolean;
  onPressHeader: () => void;
  children?: React.ReactNode;
  testID?: string;
};

export function SelectionCard({
  title,
  summary,
  collapsedContent,
  active,
  completed,
  enabled,
  onPressHeader,
  children,
  testID,
}: SelectionCardProps) {
  let hint = lq('card.locked', 'Completa prima la scheda precedente');
  if (enabled) hint = lq('card.tapToChoose', 'Tocca per scegliere');
  if (completed) hint = summary ?? lq('card.tapToChoose', 'Tocca per scegliere');
  const collapsedWithSelection = completed && !active;

  return (
    <Animated.View
      testID={testID}
      layout={LinearTransition.springify().damping(20).stiffness(180)}
      style={[styles.card, !enabled && styles.cardDisabled]}
    >
      <TouchableRipple
        onPress={onPressHeader}
        disabled={!enabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: !enabled, selected: active }}
      >
        <View style={[styles.headerRow, collapsedWithSelection && styles.headerRowCollapsed]}>
          <View style={styles.headerTextWrap}>
            {collapsedWithSelection ? (
              (collapsedContent ?? (
                <Text numberOfLines={2} style={styles.summaryOnly}>
                  {summary ?? title}
                </Text>
              ))
            ) : (
              <>
                <Text style={styles.title}>{title}</Text>
                <Text numberOfLines={2} style={[styles.summary, !completed && styles.summaryMuted]}>
                  {hint}
                </Text>
              </>
            )}
          </View>
        </View>
      </TouchableRipple>

      {active ? (
        <Animated.View
          entering={FadeInDown.duration(220)}
          exiting={FadeOutUp.duration(160)}
          style={styles.body}
        >
          {children}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingBottom: tokens.spacing.md,
    paddingHorizontal: tokens.spacing.lg,
  },
  card: {
    backgroundColor: tokens.colors.transparent,
    borderRadius: tokens.radius.lg,
    borderWidth: 0,
    overflow: 'hidden',
  },
  cardDisabled: {
    opacity: 0.7,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.spacing.sm,
    justifyContent: 'space-between',
    minHeight: 78,
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.md,
  },
  headerRowCollapsed: {
    minHeight: 64,
  },
  headerTextWrap: {
    flex: 1,
    gap: 4,
  },
  summary: {
    color: tokens.colors.textDim,
    fontSize: 12,
  },
  summaryMuted: {
    color: tokens.colors.textMuted,
  },
  summaryOnly: {
    color: tokens.colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  title: {
    color: tokens.colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
});
