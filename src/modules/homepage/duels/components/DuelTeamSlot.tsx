import { Home, Plus, X } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { Text } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import type { Slot } from '../hooks/useDuelPreparation';
import { hd } from '../i18n/register';
import type { PreparationDesign } from '../screens/preparationStyles';
import type { Reason, Side } from '../services/preparation';

export function reasonText(reason?: Reason) {
  const copy = {
    seasonExpired: 'La stagione selezionata non è più corrente.',
    seasonUnverified: 'Stagione corrente non verificabile.',
    membershipMissing: 'Appartenenza al campionato corrente non più valida.',
    network: 'Verifica non riuscita. Controlla la connessione e riprova.',
  };
  return hd(`preparation.${reason ?? 'seasonUnverified'}`, copy[reason ?? 'seasonUnverified']);
}

export function DuelTeamSlot({
  side,
  slot,
  design,
  disabled,
  onEdit,
  onRemove,
  onRetry,
}: {
  side: Side;
  slot: Slot;
  design: PreparationDesign;
  disabled: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onRetry: () => void;
}) {
  const { styles: s, colors: c } = design;
  const label =
    side === 'home' ? hd('preparation.home', 'Casa') : hd('preparation.away', 'Trasferta');
  const team = slot.team;
  return (
    <View style={s.slot} testID={`duel.slot.${side}`}>
      <View style={s.slotHeading}>
        <Text style={s.label}>{label.toLocaleUpperCase()}</Text>
      </View>
      <View style={s.card}>
        <Pressable
          disabled={disabled}
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${team?.name ?? hd('preparation.select', 'Seleziona una squadra')}`}
          testID={`duel.select.${side}`}
        >
          <View style={s.identity}>
            {team ? (
              <>
                {team.logo ? (
                  <Image
                    source={{ uri: team.logo }}
                    style={s.crest}
                    contentFit="contain"
                    accessibilityLabel={team.name}
                  />
                ) : (
                  <Home size={60} color={c.muted} />
                )}
                <Text style={s.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.35}>
                  {team.name}
                </Text>
              </>
            ) : (
              <>
                <View style={s.emptyCircle}>
                  <Plus size={28} color={c.muted} />
                </View>
                <Text style={s.emptyTitle}>
                  {hd('preparation.select', 'Seleziona una squadra')}
                </Text>
                <Text style={s.emptyText}>
                  {hd('preparation.explore', 'Cerca una squadra o esplora una lega')}
                </Text>
              </>
            )}
          </View>
          {team && (
            <View style={s.context}>
              <View style={s.countryRow}>
                {team.flag && (
                  <Image source={{ uri: team.flag }} contentFit="contain" style={s.flag} />
                )}
                <Text style={s.contextText}>{team.leagueName}</Text>
              </View>
            </View>
          )}
        </Pressable>
        {team && (
          <Pressable
            style={s.slotAction}
            disabled={disabled}
            onPress={onRemove}
            accessibilityRole="button"
            accessibilityLabel={`${hd('preparation.remove', 'Rimuovi')} ${label}`}
            testID={`duel.remove.${side}`}
          >
            <X size={16} color={c.muted} />
          </Pressable>
        )}
        {slot.status === 'verifying' && (
          <View accessibilityLiveRegion="polite">
            <ActivityIndicator color={c.accent} />
            <Text style={s.status}>{hd('preparation.verifying', 'In verifica…')}</Text>
          </View>
        )}
        {(slot.status === 'invalid' || slot.status === 'unverifiable') && (
          <View accessibilityLiveRegion="polite">
            <Text style={s.status}>{reasonText(slot.reason)}</Text>
            <Pressable
              onPress={onRetry}
              style={s.iconButton}
              accessibilityRole="button"
              testID={`duel.retry.${side}`}
            >
              <Text style={s.chipText}>{hd('preparation.retry', 'Riprova')}</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}
