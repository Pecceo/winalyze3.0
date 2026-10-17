// File: src/modules/player/synopsis/components/PositionRoleMatchesModal.tsx
// Descrizione: Modal che mostra l'elenco delle partite giocate in una specifica posizione tattica.
// Responsabilità: Presentare il dettaglio ruolo con UI coerente e navigazione alle partite.

import { BlurView } from 'expo-blur';
import { X } from 'lucide-react-native';
import React, { useCallback, useMemo } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import { MatchItem } from '@/modules/team/matches/components/MatchItem';

import type { PositionMatchSummary } from '../hooks/usePositionRatings';
import { psy } from '../i18n/register';

type PositionRoleDetails = {
  avg: number;
  count: number;
  matches?: PositionMatchSummary[];
};

type Props = {
  open: boolean;
  position: PositionRoleDetails | null;
  onClose: () => void;
};

export function PositionRoleMatchesModal({ open, position, onClose }: Props) {
  const theme = useAppTheme();
  const matches = position?.matches ?? [];
  const averageLabel = formatNumber(position?.avg, 1);
  const useScroll = matches.length > 2;
  const renderMatch = useCallback(
    ({ item }: { item: PositionMatchSummary }) => (
      <MatchItem
        match={item.match}
        teamId={item.teamId}
        subtitle={item.match.league?.name ?? null}
      />
    ),
    [],
  );
  const matchKeyExtractor = useCallback(
    (entry: PositionMatchSummary) => String(entry.fixtureId),
    [],
  );

  const styles = useMemo(
    () =>
      ({
        backdrop: {
          alignItems: 'center',
          flex: 1,
          justifyContent: 'center',
        },
        card: {
          backgroundColor: theme.colors.transparent,
          borderRadius: theme.radius.md,
          maxHeight: '82%',
          minHeight: 320,
          overflow: 'hidden',
          width: '100%',
        },
        cardWrapper: {
          maxWidth: 520,
          position: 'relative',
          width: '92%',
        },
        closeHit: {
          alignItems: 'center',
          height: 44,
          justifyContent: 'center',
          width: 44,
        },
        closeWrap: {
          position: 'absolute',
          right: theme.spacing.sm,
          top: theme.spacing.sm,
          zIndex: 3,
        },
        emptyText: {
          color: theme.colors.textSecondary,
          fontSize: theme.fontSizes.sm,
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.md,
        },
        header: {
          gap: theme.spacing.xs,
          paddingBottom: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.xl,
        },
        list: {
          minHeight: 170,
        },
        listContent: {
          paddingBottom: theme.spacing.md,
        },
        overlay: {
          ...StyleSheet.absoluteFill,
          backgroundColor: theme.colors.black,
          opacity: 0.45,
        },
        subtitle: {
          color: theme.colors.textSecondary,
          fontSize: theme.fontSizes.sm,
        },
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.lg,
          paddingRight: theme.spacing.xl + theme.spacing.md,
        },
      }) as const,
    [theme],
  );

  if (!open) return null;

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={styles.overlay} />
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          testID="position-matches-modal-backdrop"
        />
        <View testID="position-matches-modal" style={styles.cardWrapper}>
          <Pressable
            style={styles.closeWrap}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={psy('positions.modal.close', 'Chiudi')}
          >
            <View style={styles.closeHit}>
              <X color={theme.colors.white} size={28} />
            </View>
          </Pressable>
          <View style={styles.card}>
            <View style={styles.header}>
              <Text style={styles.title}>
                {psy('positions.modal.title', 'Partite in questo ruolo')}
              </Text>
              <Text style={styles.subtitle}>
                {position?.count === 1
                  ? psy('positions.modal.countOne', '{{count}} partita • media {{avg}}', {
                      count: position.count,
                      avg: averageLabel,
                    })
                  : psy('positions.modal.countMany', '{{count}} partite • media {{avg}}', {
                      count: position?.count ?? 0,
                      avg: averageLabel,
                    })}
              </Text>
            </View>
            {matches.length > 0 ? (
              useScroll ? (
                <FlatList
                  testID="position-matches-list-scroll"
                  style={styles.list}
                  contentContainerStyle={styles.listContent}
                  showsVerticalScrollIndicator={false}
                  data={matches}
                  renderItem={renderMatch}
                  keyExtractor={matchKeyExtractor}
                />
              ) : (
                <View
                  testID="position-matches-list-static"
                  style={[styles.list, styles.listContent]}
                >
                  {matches.map((entry) => (
                    <MatchItem
                      key={entry.fixtureId}
                      match={entry.match}
                      teamId={entry.teamId}
                      subtitle={entry.match.league?.name ?? null}
                    />
                  ))}
                </View>
              )
            ) : (
              <Text style={styles.emptyText}>
                {t('common.empty', 'Nessun elemento disponibile.')}
              </Text>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function formatNumber(num: number | null | undefined, fractionDigits = 2) {
  if (num === null || num === undefined) return t('common.nd', 'N/D');
  try {
    return new Intl.NumberFormat('it-IT', {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(num);
  } catch {
    return String(num.toFixed?.(fractionDigits) ?? num);
  }
}
