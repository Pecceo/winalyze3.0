import { ChevronDown, ChevronUp } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import type { ProsCons as ProsConsData } from '../hooks/useProsCons';
import { psy } from '../i18n/register';

type Props = {
  data: ProsConsData;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
};

type SectionTone = 'pro' | 'con';
type Styles = ReturnType<typeof createStyles>;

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
        <Text style={[styles.sectionTitle, { color: accentColor }]}>{title}</Text>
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
                    <Text style={styles.evidence}>{item.evidence}</Text>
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
    evidence: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.sm,
      lineHeight: 18,
    },
    headerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.md,
    },
    item: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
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
      flex: 1,
      gap: theme.spacing.xs,
    },
    retry: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.sm,
      textDecorationLine: 'underline',
    },
    sectionCard: {
      backgroundColor: theme.colors.transparent,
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
    },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.body.fontFamily,
      fontSize: theme.fontSizes.md,
    },
    wrapper: {
      backgroundColor: theme.colors.transparent,
      gap: theme.spacing.md,
    },
  } as const;
}
