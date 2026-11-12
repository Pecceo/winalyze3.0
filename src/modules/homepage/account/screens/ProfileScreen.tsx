import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { CalendarDays, ChevronRight, Flag, Info, User, Mail, Lock } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';
import { Pressable, View } from 'react-native';
import { Button, TextInput } from 'react-native-paper';

import { useLocale } from '@/core/i18n';
import { Text } from '@/core/theme';
import { formatBirthDate } from '@/core/utils/birthDate';
import { CountryPickerModal } from '@/modules/auth/components/CountryPickerModal';
import { useCountriesQuery, type Country } from '@/modules/auth/services/countries';
import { useAccountTheme as useAppTheme } from '@/modules/homepage/account/components/accountTheme';

import { AccountPageScaffold } from '../components/AccountPageScaffold';
import { useUnsavedChanges } from '../components/useUnsavedChanges';
import { COPY } from '../constants';
import { SECURITY_COPY } from '../constants/hardeningCopy';
import { ha } from '../i18n/register';
import { useUpdateProfile } from '../services/mutations';
import { personalCountries } from '../services/personalCountries';
import { useProfileQuery } from '../services/queries';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';
import { showToast } from '../utils/toast';

const USERNAME_PATTERN = /^[A-Za-z0-9]{3,20}$/;

export function ProfileScreen(): React.JSX.Element {
  const router = useRouter();
  const theme = useAppTheme();
  const profile = useProfileQuery();
  const countries = useCountriesQuery();
  const locale = useLocale();
  const personalChoices = useMemo(
    () => personalCountries(countries.data ?? [], locale),
    [countries.data, locale],
  );
  const [supportOpen, setSupportOpen] = useState(false);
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
  const draftOwner = useRef<string | null>(null);
  const edited = useRef(false);
  const editRevision = useRef(0);
  const [baseline, setBaseline] = useState({
    username: profileUsername,
    countryId: profileCountryId,
  });

  useEffect(() => {
    if (!profile.data) return;
    if (draftOwner.current === profileId && edited.current) return;
    draftOwner.current = profileId;
    edited.current = false;
    setBaseline({ username: profileUsername, countryId: profileCountryId });
    setUsername(profileUsername);
    setCountryId(profileCountryId);
  }, [profileCountryId, profileId, profileUsername]);

  const selectedCountry = useMemo(
    () => personalChoices.find((country) => country.id === countryId) ?? null,
    [personalChoices, countryId],
  );
  const dirty = Boolean(
    draftOwner.current && (username !== baseline.username || countryId !== baseline.countryId),
  );
  const valid =
    USERNAME_PATTERN.test(username) &&
    (countryId === baseline.countryId ||
      personalChoices.some((country) => country.id === countryId));
  const requestLeave = useUnsavedChanges(dirty, () => {
    edited.current = false;
    setBaseline({ username: profileUsername, countryId: profileCountryId });
    setUsername(profileUsername);
    setCountryId(profileCountryId);
  });

  const save = async () => {
    if (!profile.data || !dirty || !valid || updateProfile.isPending) return;
    setError('');

    const payload: { username?: string; country_id?: number } = {};
    if (username !== baseline.username) payload.username = username;
    if (countryId !== baseline.countryId && countryId !== null) {
      payload.country_id = countryId;
    }
    const revision = editRevision.current;
    try {
      await updateProfile.mutateAsync(payload);
      if (draftOwner.current !== profileId) return;
      // A successful response acknowledges this draft. A later refetch may sync it;
      // a failed response or concurrent refetch must never discard it.
      if (editRevision.current === revision) edited.current = false;
      setBaseline({ username, countryId });
      showToast(COPY.profileSaved);
    } catch (err) {
      setError(mapErrorToUserMessage(err));
    }
  };

  if (profile.isLoading) {
    return (
      <AccountPageScaffold
        title={COPY.profileTitle}
        testID="screen.account.profile"
        onHome={() => requestLeave(() => router.replace('/homepage/home'))}
      >
        <Text variant="bodyMuted">{COPY.loading}</Text>
      </AccountPageScaffold>
    );
  }

  if (profile.isError || !profile.data) {
    return (
      <AccountPageScaffold
        title={COPY.profileTitle}
        testID="screen.account.profile"
        onHome={() => requestLeave(() => router.replace('/homepage/home'))}
      >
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
    <AccountPageScaffold
      keyboardAware
      title={COPY.profileTitle}
      testID="screen.account.profile"
      onHome={() => requestLeave(() => router.replace('/homepage/home'))}
    >
      <Text variant="bodyMuted" style={styles.hint}>
        {SECURITY_COPY.profileIntro}
      </Text>
      <View style={styles.fieldCard}>
        <View style={styles.fieldHeading}>
          <User size={20} color={theme.colors.textSecondary} />
          <Text variant="label">{COPY.profileUsername}</Text>
        </View>
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={COPY.profileUsername}
          mode="outlined"
          onChangeText={(value) => {
            edited.current = value !== baseline.username || countryId !== baseline.countryId;
            editRevision.current++;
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
      </View>
      <View style={styles.fieldCard}>
        <View style={styles.fieldHeading}>
          <Mail size={20} color={theme.colors.textSecondary} />
          <Text variant="label">{COPY.profileEmail}</Text>
          <Lock size={16} color={theme.colors.textMuted} />
        </View>
        <Text selectable variant="body" testID="account.profile.email">
          {profile.data.email ?? ''}
        </Text>
        {profile.data.pendingEmail ? (
          <Text accessibilityRole="alert" variant="caption" style={styles.hint}>
            {ha('hardening.pendingEmail', undefined, { email: profile.data.pendingEmail })}
          </Text>
        ) : null}
      </View>
      <View style={styles.fieldCard}>
        <View style={styles.fieldHeading}>
          <CalendarDays size={20} color={theme.colors.textSecondary} />
          <Text variant="label">{COPY.birthDateTitle}</Text>
        </View>
        <View
          accessibilityRole="text"
          accessibilityState={{ disabled: true }}
          style={styles.selector}
          testID="account.profile.birthDate.readonly"
        >
          <Text variant="body">{formatBirthDate(profileBirthDate) ?? COPY.birthDateMissing}</Text>
          <Lock size={16} color={theme.colors.textMuted} />
        </View>
        <Button
          mode="outlined"
          onPress={() => setSupportOpen((open) => !open)}
          testID="account.profile.correction"
        >
          {SECURITY_COPY.correction}
        </Button>
        {supportOpen ? (
          <View style={styles.notice}>
            <Info size={18} color={theme.colors.info} />
            <View style={styles.selectorText}>
              <Text variant="caption" style={styles.noticeText}>
                {SECURITY_COPY.supportHint}
              </Text>
              <Text accessibilityRole="text" selectable variant="body">
                {'support@winalyze.it'}
              </Text>
              <Button
                onPress={() => {
                  void Clipboard.setStringAsync('support@winalyze.it')
                    .then(() => showToast(SECURITY_COPY.copied))
                    .catch(() => showToast(COPY.errorSubtitle));
                }}
              >
                {SECURITY_COPY.copySupport}
              </Button>
            </View>
          </View>
        ) : null}
      </View>
      <View style={styles.fieldCard}>
        <View style={styles.fieldHeading}>
          <Flag size={20} color={theme.colors.textSecondary} />
          <Text variant="label">{COPY.profileCountry}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => setCountryOpen(true)}
          style={styles.selector}
          testID="account.profile.country.open"
        >
          <Text variant="body" style={styles.selectorText}>
            {selectedCountry?.name ??
              (countryId !== null
                ? ha('hardening.countryLegacy', undefined, {
                    id:
                      countries.data?.find((country) => country.id === countryId)?.name ??
                      countryId,
                  })
                : COPY.profileCountryPlaceholder)}
          </Text>
          <ChevronRight size={20} color={theme.colors.textMuted} />
        </Pressable>
      </View>
      {error ? (
        <Text variant="caption" style={styles.error}>
          {error}
        </Text>
      ) : null}
      <View style={styles.spacer} />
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
        countries={personalChoices}
        hasError={countries.isError}
        loading={countries.isLoading}
        onClose={() => setCountryOpen(false)}
        onRetry={() => void countries.refetch()}
        onSelect={(country: Country) => {
          edited.current = username !== baseline.username || country.id !== baseline.countryId;
          editRevision.current++;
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
  fieldCard: ViewStyle;
  fieldHeading: ViewStyle;
  spacer: ViewStyle;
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
    fieldCard: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.lg,
      marginBottom: theme.spacing.md,
      gap: theme.spacing.sm,
    },
    fieldHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      marginBottom: theme.spacing.xs,
    },
    spacer: { flexGrow: 1, minHeight: theme.spacing.lg },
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
