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

function getSelectionHint(enabled: boolean, completed: boolean, summary: string | null) {
  if (completed) return summary ?? lq('card.tapToChoose', 'Tocca per scegliere');
  if (enabled) return lq('card.tapToChoose', 'Tocca per scegliere');
  return lq('card.locked', 'Completa prima la scheda precedente');
}

function SelectionStatus({
  active,
  completed,
  enabled,
}: Pick<SelectionCardProps, 'active' | 'completed' | 'enabled'>) {
  let icon = <View style={styles.statusDot} />;
  if (!enabled) icon = <Lock size={13} color={tokens.colors.textMuted} />;
  if (completed) icon = <Check size={16} color={tokens.colors.accentContrast} />;

  return (
    <View
      style={[styles.status, active && styles.statusActive, completed && styles.statusCompleted]}
    >
      {icon}
    </View>
  );
}

function SelectionHeaderText({
  active,
  collapsedContent,
  completed,
  hint,
  summary,
  title,
}: Pick<SelectionCardProps, 'active' | 'collapsedContent' | 'completed' | 'summary' | 'title'> & {
  hint: string;
}) {
  if (completed && !active) {
    return (
      collapsedContent ?? (
        <Text numberOfLines={2} style={styles.summaryOnly}>
          {summary ?? title}
        </Text>
      )
    );
  }

  return (
    <>
      <Text style={styles.title}>{title}</Text>
      <Text numberOfLines={2} style={[styles.summary, !completed && styles.summaryMuted]}>
        {hint}
      </Text>
    </>
  );
}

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
  const hint = getSelectionHint(enabled, completed, summary);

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
          <SelectionStatus active={active} completed={completed} enabled={enabled} />

          <View style={styles.headerTextWrap}>
            <SelectionHeaderText
              active={active}
              collapsedContent={collapsedContent}
              completed={completed}
              hint={hint}
              summary={summary}
              title={title}
            />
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
