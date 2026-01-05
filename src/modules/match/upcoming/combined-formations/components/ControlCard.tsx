// File: src/modules/match/upcoming/combined-formations/components/ControlCard.tsx
// Descrizione: Pannello di controllo per selezione metrica e toggle x90; CTA per generare previsioni.
// Responsabilità: Esporre controlli minimi per filtrare/attivare funzioni del modulo.
// Utilizzo: Usato dalla CombinedFormationsScreen.

// Import librerie di base
import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Chip, Surface, Switch } from 'react-native-paper';

// Import stili o tema
import { combinedTokens } from '../constants/tokens';
// Import helper/utilità
import { cf } from '../i18n/register';
// Import componenti/moduli interni
import type { PlayerView, StatType } from '../types';

export type ControlCardProps = {
  activeStatType: StatType;
  setActiveStatType: (s: StatType) => void;
  isX90Mode: boolean;
  setIsX90Mode: (v: boolean) => void;
  onGeneratePredictions?: () => void;
  // Parità legacy
  selectedPlayer?: PlayerView | null;
  nearbyPlayers?: PlayerView[];
  getStatValue?: (p: PlayerView, type?: StatType) => number;
  getOpponentStatValue?: (p: PlayerView, type?: StatType) => number;
  canGeneratePredictions?: boolean;
  statsReady?: boolean;
};

export const ControlCard = memo(function ControlCard({
  activeStatType,
  setActiveStatType,
  isX90Mode,
  setIsX90Mode,
  onGeneratePredictions,
  selectedPlayer,
  nearbyPlayers,
  getStatValue,
  getOpponentStatValue,
  canGeneratePredictions = true,
  statsReady = true,
}: ControlCardProps) {
  const ctaDisabled = !canGeneratePredictions || !statsReady;

  return (
    <View style={styles.wrapper}>
      {/* Selettori statistica */}
      <Surface style={styles.card} elevation={1}>
        <Text style={styles.cardTitle}>
          {cf('stats.header', 'Statistiche')}
        </Text>
        <View style={styles.segmentedRow}>
          <Chip
            accessibilityRole="button"
            accessibilityState={{ selected: activeStatType === 'FALLI_FATTI' }}
            accessibilityLabel={cf('stats.fouls', 'Falli fatti')}
            mode="outlined"
            compact
            onPress={() => setActiveStatType('FALLI_FATTI')}
            testID="combined-stat-falli-fatti"
            style={[
              styles.segment,
              activeStatType === 'FALLI_FATTI' ? styles.segmentActive : styles.segmentIdle,
            ]}
            textStyle={[
              styles.segmentText,
              activeStatType === 'FALLI_FATTI'
                ? styles.segmentTextActive
                : styles.segmentTextIdle,
            ]}
          >
            {cf('stats.fouls', 'Falli fatti')}
          </Chip>
          <Chip
            accessibilityRole="button"
            accessibilityState={{ selected: activeStatType === 'FALLI_SUBITI' }}
            accessibilityLabel={cf('stats.fouled', 'Falli subiti')}
            mode="outlined"
            compact
            onPress={() => setActiveStatType('FALLI_SUBITI')}
            testID="combined-stat-falli-subiti"
            style={[
              styles.segment,
              activeStatType === 'FALLI_SUBITI' ? styles.segmentActive : styles.segmentIdle,
            ]}
            textStyle={[
              styles.segmentText,
              activeStatType === 'FALLI_SUBITI'
                ? styles.segmentTextActive
                : styles.segmentTextIdle,
            ]}
          >
            {cf('stats.fouled', 'Falli subiti')}
          </Chip>
          <Chip
            accessibilityRole="button"
            accessibilityState={{ selected: activeStatType === 'CONTRASTI' }}
            accessibilityLabel={cf('stats.tackles', 'Contrasti')}
            mode="outlined"
            compact
            onPress={() => setActiveStatType('CONTRASTI')}
            testID="combined-stat-contrasti"
            style={[
              styles.segment,
              activeStatType === 'CONTRASTI' ? styles.segmentActive : styles.segmentIdle,
            ]}
            textStyle={[
              styles.segmentText,
              activeStatType === 'CONTRASTI'
                ? styles.segmentTextActive
                : styles.segmentTextIdle,
            ]}
          >
            {cf('stats.tackles', 'Contrasti')}
          </Chip>
        </View>
        <View style={styles.toggleRow}>
          <Text
            style={[styles.toggleText, isX90Mode ? styles.toggleTextOn : styles.toggleTextOff]}
          >
            {isX90Mode
              ? cf('stats.x90_on', 'x90: On')
              : cf('stats.x90_off', 'x90: Off')}
          </Text>
          <Switch
            value={isX90Mode}
            onValueChange={setIsX90Mode}
            color={combinedTokens.colors.accent}
            testID="combined-toggle-x90"
          />
        </View>
        {ctaDisabled ? (
          <Text style={styles.warning}>
            {cf(
              'stats_unavailable_short',
              'Statistiche parziali: alcune funzioni potrebbero non essere disponibili.',
            )}
          </Text>
        ) : null}
      </Surface>

      {/* Card giocatore selezionato + vicini */}
      <Surface style={styles.card} elevation={1}>
        {selectedPlayer ? (
          <>
            <Text style={styles.cardTitle}>
              {cf('selected.header', 'Giocatore selezionato')}
            </Text>
            <View style={styles.rowBetween}>
              <Text style={styles.playerName}>{selectedPlayer.name}</Text>
              <Text style={styles.valueStrong}>
                {(getStatValue?.(selectedPlayer) ?? 0).toFixed(2)}{' '}
                {isX90Mode ? cf('x90.suffix', '(x90)') : ''}
              </Text>
            </View>
            {nearbyPlayers && nearbyPlayers.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  {activeStatType === 'FALLI_FATTI'
                    ? cf('nearby.fouled', 'Falli subiti giocatori vicini')
                    : activeStatType === 'FALLI_SUBITI'
                      ? cf('nearby.fouls', 'Falli fatti giocatori vicini')
                      : cf('nearby.tackles', 'Contrasti giocatori vicini')}
                </Text>
                {nearbyPlayers.map((p) => (
                  <View key={String(p.id)} style={styles.rowBetween}>
                    <Text style={styles.playerSub}>{p.name}</Text>
                    <Text style={styles.value}>{(getOpponentStatValue?.(p) ?? 0).toFixed(2)}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        ) : (
          <Text style={styles.placeholder}>
            {cf(
              'select_player',
              'Seleziona un giocatore per visualizzare le statistiche',
            )}
          </Text>
        )}
      </Surface>

      {/* CTA previsioni */}
      {onGeneratePredictions ? (
        <Button
          mode="contained"
          accessibilityLabel={cf('predictions.cta', 'Genera previsioni')}
          onPress={() => {
            if (ctaDisabled) return;
            onGeneratePredictions();
          }}
          testID="combined-cta-predictions"
          disabled={ctaDisabled}
          buttonColor={ctaDisabled ? combinedTokens.colors.divider : combinedTokens.colors.primary}
          textColor={ctaDisabled ? combinedTokens.colors.textMuted : combinedTokens.colors.text}
          style={styles.ctaButton}
          contentStyle={styles.ctaContent}
          labelStyle={[styles.ctaText, ctaDisabled && styles.ctaTextDisabled]}
        >
          {cf('predictions.cta', 'Genera previsioni')}
        </Button>
      ) : null}
    </View>
  );
});

ControlCard.displayName = 'ControlCard';

const styles = StyleSheet.create({
  card: {
    backgroundColor: combinedTokens.colors.cardBg,
    borderColor: combinedTokens.colors.divider,
    borderRadius: combinedTokens.radius.md,
    borderWidth: 1,
    marginBottom: combinedTokens.spacing.lg,
    padding: combinedTokens.spacing.md,
  },
  cardTitle: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.lg,
    fontWeight: '600',
    marginBottom: combinedTokens.spacing.md,
  },
  ctaButton: {
    borderRadius: combinedTokens.radius.pill,
  },
  ctaContent: { padding: combinedTokens.spacing.md },
  ctaText: {
    fontSize: combinedTokens.font.lg,
    fontWeight: '700',
  },
  ctaTextDisabled: {
    color: combinedTokens.colors.textMuted,
  },
  placeholder: {
    color: combinedTokens.colors.textMuted,
    fontSize: combinedTokens.font.md,
  },
  playerName: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.lg,
    fontWeight: '600',
  },
  playerSub: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.md,
  },
  rowBetween: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: combinedTokens.spacing.sm,
  },
  section: {
    borderTopColor: combinedTokens.colors.divider,
    borderTopWidth: 1,
    marginTop: combinedTokens.spacing.md,
    paddingTop: combinedTokens.spacing.md,
  },
  sectionTitle: {
    color: combinedTokens.colors.textMuted,
    fontSize: combinedTokens.font.md,
    marginBottom: combinedTokens.spacing.sm,
  },
  segment: {
    borderColor: combinedTokens.colors.divider,
    borderRadius: combinedTokens.radius.pill,
    borderWidth: 1,
    marginRight: combinedTokens.spacing.sm,
  },
  segmentActive: {
    backgroundColor: combinedTokens.colors.primary,
  },
  segmentIdle: {
    backgroundColor: combinedTokens.colors.transparent,
  },
  segmentText: {
    fontSize: combinedTokens.font.md,
  },
  segmentTextActive: {
    color: combinedTokens.colors.text,
    fontWeight: '700',
  },
  segmentTextIdle: {
    color: combinedTokens.colors.textMuted,
    fontWeight: '600',
  },
  segmentedRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: combinedTokens.spacing.md,
  },
  toggleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  toggleText: {
    fontSize: combinedTokens.font.md,
  },
  toggleTextOff: {
    color: combinedTokens.colors.textMuted,
    fontWeight: '600',
  },
  toggleTextOn: {
    color: combinedTokens.colors.text,
    fontWeight: '700',
  },
  value: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.md,
    fontWeight: '500',
  },
  valueStrong: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.lg,
    fontWeight: '700',
  },
  warning: {
    color: combinedTokens.colors.textMuted,
    fontSize: combinedTokens.font.sm,
    marginTop: combinedTokens.spacing.sm,
  },
  wrapper: {
    backgroundColor: combinedTokens.colors.background,
    padding: combinedTokens.spacing.md,
  },
});
