// File: src/modules/leagues/statistics/components/StatisticsModal.tsx
// Descrizione: Modal che mostra la Top 20 per una categoria.
// Responsabilità: Visualizzare lista completa, titolo localizzato e chiusura.
// Utilizzo: Aperto da CategorySection tramite useCategoryModal.

// Import librerie di base
import { X } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { IconButton } from 'react-native-paper';

// Import helper/utilità
import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';

// Import componenti/moduli interni (parent)
import { ls } from '../i18n/register';
import type { PlayerStat } from '../services/schemas';

// Import componenti/moduli interni (sibling)
import { PlayerRow } from './PlayerRow';

export function StatisticsModal({
  visible,
  title,
  data,
  format,
  onClose,
  onNavigatePlayer,
}: {
  visible: boolean;
  title: string;
  data: PlayerStat[];
  format: (v: number) => string;
  onClose: () => void;
  onNavigatePlayer: (id: string) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      header: ViewStyle;
      headerTitle: TextStyle;
      list: ViewStyle;
      modalRoot: ViewStyle;
    } = {
      header: {
        alignItems: 'center',
        borderBottomColor: theme.colors.divider,
        borderBottomWidth: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: theme.spacing.md,
      },
      headerTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xl,
      },
      list: { flexGrow: 1, paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.md },
      modalRoot: { backgroundColor: theme.colors.transparent, flex: 1 },
    };

    return next;
  }, [theme]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.modalRoot}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{`${title} - ${ls('top', 'Top')} 20`}</Text>
          <IconButton
            icon={() => <X size={24} color={theme.colors.textPrimary} />}
            onPress={onClose}
            accessibilityLabel={t('common.close', 'Chiudi')}
            testID="close-modal"
          />
        </View>
        <ScrollView
          contentContainerStyle={styles.list}
          accessibilityLabel={ls('topList', 'Elenco Top 20')}
        >
          {data.map((item, index) => (
            <PlayerRow
              key={`${item.id}-${item.team_name}-${item.value}-${index}`}
              player={item}
              index={index}
              valueLabel={format(item.value)}
              onPress={onNavigatePlayer}
              testID={`player-row-${index}`}
            />
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}
