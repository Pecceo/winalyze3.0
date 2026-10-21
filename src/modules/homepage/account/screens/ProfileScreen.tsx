import { CalendarDays, ChevronRight, Flag, Info } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Button, TextInput } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';
import { formatBirthDate } from '@/core/utils/birthDate';
import { CountryPickerModal } from '@/modules/auth/components/CountryPickerModal';
import { useCountriesQuery, type Country } from '@/modules/auth/services/countries';

import { AccountPageScaffold } from '../components/AccountPageScaffold';
import { COPY } from '../constants';
import { useUpdateProfile } from '../services/mutations';
import { useProfileQuery } from '../services/queries';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';
import { showToast } from '../utils/toast';

const USERNAME_PATTERN = /^[A-Za-z0-9]{3,20}$/;

export function ProfileScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const profile = useProfileQuery();
  const countries = useCountriesQuery();
  const updateProfile = useUpdateProfile();
  const [username, setUsername] = useState('');
  const [countryId, setCountryId] = useState<number | null>(null);
  const [countryOpen, setCountryOpen] = useState(false);
  const [error, setError] = useState('');
  const styles = useMemo(() => createStyles(theme), [theme]);
  const profileId = profile.data?.id ?? null;
  const profileUsername = profile.data?.username ?? '';
  const profileCountryId = profile.data?.countryId ?? null;
  const profileBirthDate = profile.data?.birthDate ?? null;

  useEffect(() => {
    if (!profile.data) return;
    setUsername(profileUsername);
    setCountryId(profileCountryId);
  }, [profileCountryId, profileId, profileUsername]);

  const selectedCountry = useMemo(
    () => (countries.data ?? []).find((country) => country.id === countryId) ?? null,
    [countries.data, countryId],
  );
  const dirty = Boolean(
    profile.data && (username !== profileUsername || countryId !== profileCountryId),
  );
  const valid = USERNAME_PATTERN.test(username);

  const save = async () => {
    if (!profile.data || !dirty || !valid || updateProfile.isPending) return;
    setError('');

    const payload: { username?: string; country_id?: number } = {};
    if (username !== profileUsername) payload.username = username;
    if (countryId !== profileCountryId && countryId !== null) {
      payload.country_id = countryId;
    }
    try {
      await updateProfile.mutateAsync(payload);
      showToast(COPY.profileSaved);
    } catch (err) {
      setError(mapErrorToUserMessage(err));
    }
  };

  if (profile.isLoading) {
    return (
      <AccountPageScaffold title={COPY.profileTitle} testID="screen.account.profile">
        <Text variant="bodyMuted">{COPY.loading}</Text>
      </AccountPageScaffold>
    );
  }

  if (profile.isError || !profile.data) {
    return (
      <AccountPageScaffold title={COPY.profileTitle} testID="screen.account.profile">
        <Text variant="bodyMuted" style={styles.error}>
          {mapErrorToUserMessage(profile.error)}
        </Text>
        <Button mode="outlined" onPress={() => profile.refetch()}>
          {COPY.retry}
        </Button>
      </AccountPageScaffold>
    );
  }

  return (
    <AccountPageScaffold keyboardAware title={COPY.profileTitle} testID="screen.account.profile">
      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        label={COPY.profileUsername}
        mode="outlined"
        onChangeText={(value) => {
          setUsername(value);
          setError('');
        }}
        outlineColor={theme.colors.border}
        activeOutlineColor={theme.colors.accent}
        style={styles.input}
        testID="account.profile.username"
        textColor={theme.colors.textPrimary}
        value={username}
      />
      <Text variant="caption" style={styles.hint}>
        {COPY.profileUsernameHint}
      </Text>
      <TextInput
        disabled
        label={COPY.profileEmail}
        mode="outlined"
        style={styles.input}
        testID="account.profile.email"
        value={profile.data.email ?? ''}
      />
      <View
        accessibilityRole="text"
        accessibilityState={{ disabled: true }}
        style={styles.selector}
        testID="account.profile.birthDate.readonly"
      >
        <CalendarDays size={20} color={theme.colors.textSecondary} />
        <View style={styles.selectorText}>
          <Text variant="caption" style={styles.selectorLabel}>
            {COPY.birthDateTitle}
          </Text>
          <Text variant="body">{formatBirthDate(profileBirthDate) ?? COPY.birthDateMissing}</Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => setCountryOpen(true)}
        style={styles.selector}
        testID="account.profile.country.open"
      >
        <Flag size={20} color={theme.colors.textSecondary} />
        <View style={styles.selectorText}>
          <Text variant="caption" style={styles.selectorLabel}>
            {COPY.profileCountry}
          </Text>
          <Text variant="body">{selectedCountry?.name ?? COPY.profileCountryPlaceholder}</Text>
        </View>
        <ChevronRight size={20} color={theme.colors.textMuted} />
      </Pressable>
      <View style={styles.notice}>
        <Info size={18} color={theme.colors.info} />
        <Text variant="caption" style={styles.noticeText}>
          {COPY.birthDateCorrectionUnavailable}
        </Text>
      </View>
      {error ? (
        <Text variant="caption" style={styles.error}>
          {error}
        </Text>
      ) : null}
      <Button
        buttonColor={theme.colors.accent}
        disabled={!dirty || !valid || updateProfile.isPending}
        loading={updateProfile.isPending}
        mode="contained"
        onPress={() => void save()}
        style={styles.save}
        testID="account.profile.save"
        textColor={theme.colors.accentContrast}
      >
        {COPY.profileSave}
      </Button>
      <CountryPickerModal
        countries={countries.data ?? []}
        hasError={countries.isError}
        loading={countries.isLoading}
        onClose={() => setCountryOpen(false)}
        onRetry={() => void countries.refetch()}
        onSelect={(country: Country) => {
          setCountryId(country.id);
          setCountryOpen(false);
        }}
        selectedId={countryId}
        visible={countryOpen}
      />
    </AccountPageScaffold>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>): {
  error: TextStyle;
  hint: TextStyle;
  input: ViewStyle;
  notice: ViewStyle;
  noticeText: TextStyle;
  save: ViewStyle;
  selector: ViewStyle;
  selectorLabel: TextStyle;
  selectorText: ViewStyle;
} {
  return {
    error: { color: theme.colors.danger, marginTop: theme.spacing.md },
    hint: {
      color: theme.colors.textMuted,
      marginBottom: theme.spacing.md,
      marginTop: theme.spacing.xs,
    },
    input: { backgroundColor: theme.colors.surface, marginBottom: theme.spacing.md },
    notice: {
      alignItems: 'flex-start',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.md,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.lg,
      padding: theme.spacing.md,
    },
    noticeText: {
      color: theme.colors.textSecondary,
      flex: 1,
      lineHeight: theme.fontSizes.sm * 1.5,
    },
    save: { borderRadius: theme.radius.lg, marginTop: theme.spacing.xl },
    selector: {
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.md,
      marginBottom: theme.spacing.md,
      minHeight: 60,
      padding: theme.spacing.md,
    },
    selectorLabel: { color: theme.colors.textMuted },
    selectorText: { flex: 1, gap: 2 },
  };
}
