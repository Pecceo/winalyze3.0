// File: src/modules/player/synopsis/components/ProsCons.tsx
// Descrizione: Sezione Pro/Contro a due card colorate (forza/crescita) con dot di confidenza ed evidenza espandibile.
// Responsabilità: Presentare gli insight role-based con gerarchia tipografica e affordance di espansione.
// Utilizzo: Componente della screen PlayerSynopsisTabScreen.

import { ChevronDown, ChevronUp, TrendingDown, TrendingUp } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import type { ProConConfidence, ProsCons as ProsConsData } from '../hooks/useProsCons';
import { psy } from '../i18n/register';
import { withAlpha } from '../utils/color';

type Props = {
  data: ProsConsData;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
};

type SectionTone = 'pro' | 'con';
type Styles = ReturnType<typeof createStyles>;

const CONFIDENCE_FILLED: Record<ProConConfidence, number> = { high: 3, medium: 2, low: 1 };

export function ProsCons({ data, loading = false, error = false, onRetry }: Props) {
  const theme = useAppTheme();
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
  const styles = useMemo(() => createStyles(theme), [theme]);

  const toggle = (key: string) =>
    setExpandedKeys((current) => ({
      ...current,
      [key]: !current[key],
    }));

  return (
    <View style={styles.wrapper}>
      <Section
        tone="pro"
        title={psy('pros', 'PRO')}
        items={data.pros}
        data={data}
        expandedKeys={expandedKeys}
        loading={loading}
        error={error}
        styles={styles}
        toggle={toggle}
        {...(onRetry ? { onRetry } : {})}
      />
      <Section
        tone="con"
        title={psy('cons', 'CONTRO')}
        items={data.cons}
        data={data}
        expandedKeys={expandedKeys}
        loading={loading}
        error={error}
        styles={styles}
        toggle={toggle}
        {...(onRetry ? { onRetry } : {})}
      />
    </View>
  );
}

function ConfidenceDots({
  confidence,
  color,
  styles,
}: {
  confidence: ProConConfidence;
  color: string;
  styles: Styles;
}) {
  const filled = CONFIDENCE_FILLED[confidence];
  return (
    <View style={styles.dots} accessibilityLabel={psy(`prosCons.confidence.${confidence}`, '')}>
      {[0, 1, 2].map((index) => (
        <View
          key={index}
          style={[
            styles.dot,
            { backgroundColor: index < filled ? color : styles.dotEmpty.backgroundColor },
          ]}
        />
      ))}
    </View>
  );
}

function Section({
  tone,
  title,
  items,
  data,
  expandedKeys,
  loading,
  error,
  onRetry,
  styles,
  toggle,
}: {
  tone: SectionTone;
  title: string;
  items: ProsConsData['pros'];
  data: ProsConsData;
  expandedKeys: Record<string, boolean>;
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
  styles: Styles;
  toggle: (key: string) => void;
}) {
  const theme = useAppTheme();
  const accentColor = tone === 'pro' ? theme.colors.success : theme.colors.danger;
  const TrendIcon = tone === 'pro' ? TrendingUp : TrendingDown;

  const subtitle = loading
    ? psy('prosCons.loading', 'Sto analizzando il profilo statistico…')
    : error
      ? psy('prosCons.error', 'Impossibile aggiornare gli insight in questo momento.')
      : items.length === 0
        ? getEmptyMessage(data, tone)
        : null;

  return (
    <View style={styles.sectionCard}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <View style={[styles.iconChip, { backgroundColor: withAlpha(accentColor, 0.16) }]}>
            <TrendIcon color={accentColor} size={16} strokeWidth={2.6} />
          </View>
          <Text style={[styles.sectionTitle, { color: accentColor }]}>{title}</Text>
        </View>
        {error && onRetry ? (
          <Text accessibilityRole="button" onPress={onRetry} style={styles.retry}>
            {psy('prosCons.retry', 'Riprova')}
          </Text>
        ) : null}
      </View>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}

      {!loading && !error
        ? items.map((item) => {
            const key = `${tone}-${item.id}`;
            const isExpanded = Boolean(expandedKeys[key]);
            return (
              <View key={key} style={styles.item}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isExpanded }}
                  onPress={() => toggle(key)}
                  style={styles.itemHeader}
                  testID={`proscons-item-${key}`}
                >
                  <View style={styles.itemHeaderLeft}>
                    <Text style={styles.title}>{item.title}</Text>
                    <ConfidenceDots
                      confidence={item.confidence}
                      color={accentColor}
                      styles={styles}
                    />
                  </View>
                  {isExpanded ? (
                    <ChevronUp color={accentColor} size={18} />
                  ) : (
                    <ChevronDown color={accentColor} size={18} />
                  )}
                </Pressable>
                {isExpanded ? (
                  <View style={styles.itemBody}>
                    <Text style={styles.description}>{item.description}</Text>
                    <Text style={[styles.evidence, { color: accentColor }]}>{item.evidence}</Text>
                  </View>
                ) : null}
              </View>
            );
          })
        : null}
    </View>
  );
}

function getEmptyMessage(data: ProsConsData, tone: SectionTone) {
  switch (data.meta.emptyReason) {
    case 'insufficient_sample':
      return psy(
        'prosCons.empty.insufficientSample',
        `Campione ancora leggero: servono almeno ${data.meta.matches || 0} partite con minutaggio affidabile per generare insight.`,
      );
    case 'role_unmapped':
      return psy(
        'prosCons.empty.roleUnmapped',
        'Ruolo non riconosciuto: non posso ancora confrontare questo profilo con il template corretto.',
      );
    case 'no_signal':
      return tone === 'pro'
        ? psy(
            'prosCons.empty.noSignalPros',
            'Nessun pro forte emerso nella competizione selezionata.',
          )
        : psy(
            'prosCons.empty.noSignalCons',
            'Nessun contro forte emerso nella competizione selezionata.',
          );
    default:
      return tone === 'pro'
        ? psy('prosCons.emptyPros', 'Nessun pro forte identificato.')
        : psy('prosCons.emptyCons', 'Nessun contro forte identificato.');
  }
}

function createStyles(theme: ReturnType<typeof useAppTheme>) {
  return {
    description: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.sm,
      lineHeight: 19,
    },
    dot: {
      borderRadius: theme.radius.pill,
      height: 6,
      width: 6,
    },
    dotEmpty: {
      backgroundColor: theme.colors.borderStrong,
    },
    dots: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 3,
    },
    evidence: {
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      lineHeight: 18,
    },
    headerLeft: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    headerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
    },
    iconChip: {
      alignItems: 'center',
      borderRadius: theme.radius.sm,
      height: 30,
      justifyContent: 'center',
      width: 30,
    },
    item: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      marginTop: theme.spacing.sm,
      overflow: 'hidden',
    },
    itemBody: {
      gap: theme.spacing.sm,
      paddingBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
    },
    itemHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    itemHeaderLeft: {
      alignItems: 'center',
      flex: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      minWidth: 0,
    },
    retry: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.sm,
      textDecorationLine: 'underline',
    },
    sectionCard: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.lg,
    },
    sectionSubtitle: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.sm,
      lineHeight: 19,
      marginBottom: theme.spacing.sm,
    },
    sectionTitle: {
      fontFamily: theme.textVariants.sectionTitle.fontFamily,
      fontSize: theme.fontSizes.lg,
      letterSpacing: 0.5,
    },
    title: {
      color: theme.colors.textPrimary,
      flexShrink: 1,
      fontFamily: theme.textVariants.body.fontFamily,
      fontSize: theme.fontSizes.md,
    },
    wrapper: {
      backgroundColor: theme.colors.transparent,
      gap: theme.spacing.md,
      marginBottom: theme.spacing.lg,
    },
  } as const;
}
