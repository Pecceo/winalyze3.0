import { BlurView } from 'expo-blur';
import React, { useMemo } from 'react';
import { Modal, Pressable, StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';

import { lr } from '../i18n/register';

type Props = {
  visible: boolean;
  onClose: () => void;
  onOpenMatch: () => void;
  onOpenStats: () => void;
};

const withAlpha = (hex: string, alpha: number) => {
  const normalized = hex.replace('#', '');
  const numeric = Number.parseInt(normalized, 16);

  if (normalized.length !== 6 || Number.isNaN(numeric)) {
    return hex;
  }

  const red = (numeric >> 16) & 255;
  const green = (numeric >> 8) & 255;
  const blue = numeric & 255;

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
};

export function LastMatchActionsModal({ visible, onClose, onOpenMatch, onOpenStats }: Props) {
  const theme = useAppTheme();
  const styles = useMemo(
    () => ({
      backdrop: {
        alignItems: 'center' as const,
        backgroundColor: withAlpha(theme.colors.black, 0.35),
        bottom: 0,
        justifyContent: 'center' as const,
        left: 0,
        position: 'absolute' as const,
        right: 0,
        top: 0,
      },
      blur: {
        bottom: 0,
        left: 0,
        position: 'absolute' as const,
        right: 0,
        top: 0,
      },
      button: {
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        marginTop: theme.spacing.sm,
      },
      buttonLabel: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      card: {
        backgroundColor: withAlpha(theme.colors.black, 0.78),
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        maxWidth: 360,
        padding: theme.spacing.md,
        width: '84%' as const,
      },
    }),
    [theme],
  );

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" visible>
      <Pressable
        accessibilityRole="button"
        onPress={onClose}
        style={styles.backdrop}
        testID="league.research.lastMatchActions.backdrop"
      >
        <BlurView intensity={25} tint="dark" style={styles.blur} />
        <Pressable
          onPress={() => undefined}
          style={styles.card}
          testID="league.research.lastMatchActions.modal"
        >
          <Button
            mode="outlined"
            onPress={onOpenMatch}
            style={styles.button}
            labelStyle={styles.buttonLabel}
            textColor={theme.colors.accent}
            testID="league.research.lastMatchActions.openMatch"
          >
            {lr('actions.openMatch', 'Vai alla partita')}
          </Button>
          <Button
            mode="outlined"
            onPress={onOpenStats}
            style={styles.button}
            labelStyle={styles.buttonLabel}
            textColor={theme.colors.accent}
            testID="league.research.lastMatchActions.openStats"
          >
            {lr('actions.openMatchStats', 'Statistiche giocatore')}
          </Button>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
