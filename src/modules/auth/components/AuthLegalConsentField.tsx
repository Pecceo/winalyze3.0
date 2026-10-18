import { useRouter } from 'expo-router';
import { Check, Info } from 'lucide-react-native';
import React from 'react';
import { Pressable, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants/copy';
import { AUTH_LEGAL_DOCUMENTS } from '../constants/legal';
import { AUTH_COLORS } from '../constants/visual';

type AuthLegalConsentFieldProps = {
  accepted: boolean;
  error?: string | null;
  onToggle: () => void;
};

export function AuthLegalConsentField({
  accepted,
  error,
  onToggle,
}: AuthLegalConsentFieldProps): React.JSX.Element {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = createStyles(theme, accepted, Boolean(error));

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Pressable
          onPress={onToggle}
          accessibilityRole="checkbox"
          accessibilityLabel={COPY.registerConsentCheckbox}
          accessibilityState={{ checked: accepted }}
          testID="auth.register.legalConsent"
          style={({ pressed }) => [styles.checkbox, pressed && styles.checkboxPressed]}
        >
          {accepted ? <Check size={16} color={theme.colors.accentContrast} /> : null}
        </Pressable>
        <View style={styles.content}>
          <View style={styles.statementRow}>
            <Text variant="bodyMuted" style={styles.statement}>
              {COPY.registerConsentPrefix}
            </Text>
            <Pressable
              onPress={() => router.push(AUTH_LEGAL_DOCUMENTS.terms.route)}
              accessibilityRole="link"
              accessibilityLabel={COPY.legalTermsTitle}
              testID="auth.register.termsLink"
            >
              <Text variant="bodyMuted" style={[styles.statement, styles.linkInline]}>
                {COPY.legalTermsTitle}
              </Text>
            </Pressable>
            <Text variant="bodyMuted" style={styles.statement}>
              {COPY.registerConsentConnector}
            </Text>
            <Pressable
              onPress={() => router.push(AUTH_LEGAL_DOCUMENTS.privacy.route)}
              accessibilityRole="link"
              accessibilityLabel={COPY.legalPrivacyTitle}
              testID="auth.register.privacyLink"
            >
              <Text variant="bodyMuted" style={[styles.statement, styles.linkInline]}>
                {COPY.legalPrivacyTitle}
              </Text>
            </Pressable>
            <Text variant="bodyMuted" style={styles.statement}>
              .
            </Text>
          </View>
          <View style={styles.noteCard}>
            <View style={styles.noteIcon}>
              <Info size={16} color={theme.colors.accent} />
            </View>
            <View style={styles.noteContent}>
              <Text variant="caption" style={styles.noteTitle}>
                {COPY.legalResponsibleGamingTitle}
              </Text>
              <Text variant="caption" style={styles.noteBody}>
                {COPY.registerResponsibleGamingBody}
              </Text>
              <Pressable
                onPress={() => router.push(AUTH_LEGAL_DOCUMENTS.responsibleGaming.route)}
                accessibilityRole="link"
                accessibilityLabel={COPY.registerResponsibleGamingCta}
                testID="auth.register.responsibleGamingLink"
              >
                <Text variant="caption" style={styles.linkInline}>
                  {COPY.registerResponsibleGamingCta}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
      {error ? (
        <Text variant="caption" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (
  theme: ReturnType<typeof useAppTheme>,
  accepted: boolean,
  hasError: boolean,
) =>
  ({
    checkbox: {
      alignItems: 'center',
      backgroundColor: accepted ? AUTH_COLORS.accentBright : AUTH_COLORS.surface,
      borderColor: hasError ? AUTH_COLORS.error : AUTH_COLORS.border,
      borderRadius: 8,
      borderWidth: 1,
      height: 24,
      justifyContent: 'center',
      marginTop: 2,
      width: 24,
    },
    checkboxPressed: {
      opacity: 0.88,
    },
    container: {
      gap: theme.spacing.xs,
    },
    content: {
      flex: 1,
      gap: theme.spacing.sm,
    },
    error: {
      color: AUTH_COLORS.error,
    },
    linkInline: {
      color: AUTH_COLORS.accentBright,
    },
    noteBody: {
      color: AUTH_COLORS.textSecondary,
      lineHeight: theme.fontSizes.sm * 1.5,
    },
    noteCard: {
      backgroundColor: AUTH_COLORS.surface,
      borderColor: AUTH_COLORS.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    noteContent: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    noteIcon: {
      paddingTop: 2,
    },
    noteTitle: {
      color: AUTH_COLORS.text,
      fontWeight: '700',
    },
    row: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    statement: {
      color: AUTH_COLORS.textSecondary,
      lineHeight: theme.fontSizes.md * 1.5,
    },
    statementRow: {
      alignItems: 'baseline',
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.xs,
    },
  }) as const;
