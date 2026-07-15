// File: src/modules/leagues/quotes/components/SelectionCard.tsx
// Descrizione: Card di step del wizard quote (partita/categoria/mercato) con stato
//   attivo/completato/bloccato e contenuto collassabile.
// Responsabilità: Presentazionale; segnala il tap sull'header al parent.

import { Check, ChevronDown, Lock } from 'lucide-react-native';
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
        <View style={styles.headerRow}>
          <View
            style={[
              styles.status,
              active && styles.statusActive,
              completed && styles.statusCompleted,
            ]}
          >
            {completed ? (
              <Check size={16} color={tokens.colors.accentContrast} />
            ) : !enabled ? (
              <Lock size={13} color={tokens.colors.textMuted} />
            ) : (
              <View style={styles.statusDot} />
            )}
          </View>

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

          {enabled ? (
            <ChevronDown
              size={18}
              color={tokens.colors.textMuted}
              style={active ? styles.chevronOpen : undefined}
            />
          ) : null}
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
    opacity: 0.6,
  },
  chevronOpen: {
    transform: [{ rotate: '180deg' }],
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.spacing.md,
    minHeight: 72,
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.md,
  },
  headerTextWrap: {
    flex: 1,
    gap: 3,
  },
  status: {
    alignItems: 'center',
    backgroundColor: tokens.colors.surfaceAlt,
    borderRadius: 999,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  statusActive: {
    backgroundColor: tokens.colors.accentSoft,
  },
  statusCompleted: {
    backgroundColor: tokens.colors.accent,
  },
  statusDot: {
    backgroundColor: tokens.colors.accent,
    borderRadius: 999,
    height: 8,
    width: 8,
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
