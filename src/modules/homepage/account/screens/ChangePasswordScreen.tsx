import { Eye, EyeOff, KeyRound } from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Button, TextInput } from 'react-native-paper';

import { isValidNewPassword } from '@/core/auth/passwordPolicy';
import { Text, useAppTheme } from '@/core/theme';
import { PasswordRequirements } from '@/modules/auth/components/PasswordRequirements';

import { AccountPageScaffold } from '../components/AccountPageScaffold';
import { COPY } from '../constants';
import { useChangePassword } from '../services/mutations';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';
import { showToast } from '../utils/toast';

export function ChangePasswordScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const changePassword = useChangePassword();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const styles = useMemo(() => createStyles(theme), [theme]);
  const valid = isValidNewPassword(password) && password === confirmation;
  const isBusy = changePassword.isPending || submitting;

  const submit = async () => {
    if (!valid || isBusy || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await changePassword.mutateAsync(password);
      setPassword('');
      setConfirmation('');
      showToast(COPY.passwordChangedMessage);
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
      title={COPY.changePasswordTitle}
      testID="screen.account.changePassword"
    >
      <View style={styles.intro}>
        <View style={styles.iconWrap}>
          <KeyRound size={28} color={theme.colors.accent} />
        </View>
        <Text variant="label" style={styles.heading}>
          {COPY.changePasswordHeading}
        </Text>
        <Text variant="bodyMuted" style={styles.description}>
          {COPY.changePasswordDescription}
        </Text>
      </View>
      {error ? (
        <Text variant="caption" style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <TextInput
        autoComplete="password-new"
        disabled={isBusy}
        label={COPY.newPasswordPlaceholder}
        mode="outlined"
        onChangeText={(value) => {
          setPassword(value);
          setError('');
        }}
        outlineColor={theme.colors.border}
        activeOutlineColor={theme.colors.accent}
        right={
          <TextInput.Icon
            accessibilityLabel={visible ? COPY.passwordHide : COPY.passwordShow}
            icon={() =>
              visible ? (
                <EyeOff size={20} color={theme.colors.textSecondary} />
              ) : (
                <Eye size={20} color={theme.colors.textSecondary} />
              )
            }
            onPress={() => setVisible((value) => !value)}
          />
        }
        secureTextEntry={!visible}
        style={styles.input}
        testID="change-password-input"
        textColor={theme.colors.textPrimary}
        textContentType="newPassword"
        value={password}
      />
      <View style={styles.requirements}>
        <PasswordRequirements compact password={password} />
      </View>
      <TextInput
        autoComplete="password-new"
        disabled={isBusy}
        label={COPY.confirmPasswordPlaceholder}
        mode="outlined"
        onChangeText={(value) => {
          setConfirmation(value);
          setError('');
        }}
        outlineColor={theme.colors.border}
        activeOutlineColor={theme.colors.accent}
        secureTextEntry={!visible}
        style={styles.input}
        testID="change-password-confirm-input"
        textColor={theme.colors.textPrimary}
        textContentType="newPassword"
        value={confirmation}
      />
      <Button
        buttonColor={theme.colors.accent}
        disabled={!valid || isBusy}
        loading={isBusy}
        mode="contained"
        onPress={() => void submit()}
        style={styles.submit}
        testID="change-password-submit"
        textColor={theme.colors.accentContrast}
      >
        {COPY.changePasswordCta}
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
  requirements: ViewStyle;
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
    input: { backgroundColor: theme.colors.surface, marginTop: theme.spacing.md },
    intro: { alignItems: 'center', gap: theme.spacing.md, marginBottom: theme.spacing.md },
    requirements: { marginVertical: theme.spacing.md },
    submit: { borderRadius: theme.radius.lg, marginTop: theme.spacing.xl },
  };
}
