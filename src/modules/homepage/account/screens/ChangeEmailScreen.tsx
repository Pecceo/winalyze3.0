import { Mail } from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Button, TextInput } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { AccountPageScaffold } from '../components/AccountPageScaffold';
import { COPY } from '../constants';
import { useChangeEmail } from '../services/mutations';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';
import { showToast } from '../utils/toast';

export function ChangeEmailScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const changeEmail = useChangeEmail();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const styles = useMemo(() => createStyles(theme), [theme]);
  const isBusy = changeEmail.isPending || submitting;
  const canSubmit = email.trim().length > 0 && !isBusy;

  const submit = async () => {
    if (!canSubmit || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await changeEmail.mutateAsync(email);
      setEmail('');
      showToast(COPY.emailVerifyMessage);
    } catch (err) {
      setError(mapErrorToUserMessage(err));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <AccountPageScaffold
      keyboardAware
      title={COPY.changeEmailTitle}
      testID="screen.account.changeEmail"
    >
      <View style={styles.intro}>
        <View style={styles.iconWrap}>
          <Mail size={28} color={theme.colors.accent} />
        </View>
        <Text variant="label" style={styles.heading}>
          {COPY.changeEmailHeading}
        </Text>
        <Text variant="bodyMuted" style={styles.description}>
          {COPY.changeEmailDescription}
        </Text>
      </View>
      {error ? (
        <Text variant="caption" style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <TextInput
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        disabled={isBusy}
        keyboardType="email-address"
        label={COPY.newEmailPlaceholder}
        mode="outlined"
        onChangeText={(value) => {
          setEmail(value);
          setError('');
        }}
        outlineColor={theme.colors.border}
        activeOutlineColor={theme.colors.accent}
        style={styles.input}
        testID="change-email-input"
        textColor={theme.colors.textPrimary}
        textContentType="emailAddress"
        value={email}
      />
      <Button
        buttonColor={theme.colors.accent}
        disabled={!canSubmit}
        loading={isBusy}
        mode="contained"
        onPress={() => void submit()}
        style={styles.submit}
        testID="change-email-submit"
        textColor={theme.colors.accentContrast}
      >
        {COPY.changeEmailCta}
      </Button>
    </AccountPageScaffold>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>): {
  description: TextStyle;
  error: TextStyle;
  heading: TextStyle;
  iconWrap: ViewStyle;
  input: ViewStyle;
  intro: ViewStyle;
  submit: ViewStyle;
} {
  return {
    description: {
      color: theme.colors.textSecondary,
      lineHeight: theme.fontSizes.md * 1.5,
      textAlign: 'center',
    },
    error: { color: theme.colors.danger, marginBottom: theme.spacing.md },
    heading: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.xl, textAlign: 'center' },
    iconWrap: {
      alignItems: 'center',
      alignSelf: 'center',
      backgroundColor: theme.colors.accentSoft,
      borderRadius: 999,
      height: 64,
      justifyContent: 'center',
      width: 64,
    },
    input: { backgroundColor: theme.colors.surface, marginTop: theme.spacing.xl },
    intro: { alignItems: 'center', gap: theme.spacing.md, marginBottom: theme.spacing.lg },
    submit: { borderRadius: theme.radius.lg, marginTop: theme.spacing.xl },
  };
}
