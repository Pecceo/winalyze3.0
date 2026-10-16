// File: src/modules/homepage/account/screens/AccountScreen.tsx
// Descrizione: Schermata principale della tab "Account" (thin orchestrator).

import { useRouter } from 'expo-router';
import { ArrowLeft, Home } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Button, TouchableRipple } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { track } from '@/core/analytics';
import { useAuth } from '@/core/auth/useAuth';
import { setLocale, useLocale, type Locale } from '@/core/i18n';
import { Text, useAppTheme, useThemeMode, type ThemeMode } from '@/core/theme';
import { COPY as AUTH_COPY } from '@/modules/auth/constants/copy';
import {
  AccountMenu,
  useAccountMenuItems,
} from '@/modules/homepage/account/components/AccountMenu';
import { BackupCodesModal } from '@/modules/homepage/account/components/BackupCodesModal';
import { BiometricAccessCard } from '@/modules/homepage/account/components/BiometricAccessCard';
import { BirthDateModal } from '@/modules/homepage/account/components/BirthDateModal';
import { ChangeEmailModal } from '@/modules/homepage/account/components/ChangeEmailModal';
import { ChangePasswordModal } from '@/modules/homepage/account/components/ChangePasswordModal';
import { DeleteAccountModal } from '@/modules/homepage/account/components/DeleteAccountModal';
import {
  LanguageCard,
  type LanguageOption,
} from '@/modules/homepage/account/components/LanguageCard';
import { LegalLinksCard } from '@/modules/homepage/account/components/LegalLinksCard';
import { LoadingState } from '@/modules/homepage/account/components/LoadingState';
import { ProfileHeaderCard } from '@/modules/homepage/account/components/ProfileHeaderCard';
import { ThemeToggleCard } from '@/modules/homepage/account/components/ThemeToggleCard';
import { COPY } from '@/modules/homepage/account/constants';
import { registerHomepageAccountI18n } from '@/modules/homepage/account/i18n/register';
import { useCountryFlagsQuery } from '@/modules/homepage/account/services/countries';
import { useUpdateProfile } from '@/modules/homepage/account/services/mutations';
import { useLogout, useProfileQuery } from '@/modules/homepage/account/services/queries';
import { mapErrorToUserMessage } from '@/modules/homepage/account/utils/mapErrorToUserMessage';
import { showToast } from '@/modules/homepage/account/utils/toast';
import { useHomepagePerfOpen } from '@/modules/homepage/shared/hooks/useHomepagePerfOpen';
import { QueryState } from '@/shared/ui/states';

const SafeAreaViewWithStyle = SafeAreaView as unknown as React.ComponentType<
  React.ComponentProps<typeof SafeAreaView> & { style?: object }
>;

function getLanguageOptions(): LanguageOption[] {
  return [
    { id: 251, locale: 'it', label: COPY.languageItalian, shortLabel: 'IT' },
    { id: 462, locale: 'en', label: COPY.languageEnglish, shortLabel: 'EN' },
    { id: 11, locale: 'de', label: COPY.languageGerman, shortLabel: 'DE' },
    { id: 17, locale: 'fr', label: COPY.languageFrench, shortLabel: 'FR' },
    { id: 32, locale: 'es', label: COPY.languageSpanish, shortLabel: 'ES' },
    { id: 20, locale: 'pt', label: COPY.languagePortuguese, shortLabel: 'PT' },
  ];
}

function mapBiometricErrorToMessage(err: unknown): string | null {
  const message = err instanceof Error ? err.message : '';
  switch (message) {
    case 'biometric:cancelled':
      return null;
    case 'biometric:not_available':
    case 'biometric:not_enabled':
      return AUTH_COPY.biometricErrorUnavailable;
    case 'biometric:no_session':
      return AUTH_COPY.biometricErrorNoSession;
    case 'biometric:locked':
      return AUTH_COPY.biometricErrorLocked;
    case 'biometric:failed':
      return AUTH_COPY.biometricErrorFailed;
    default:
      return AUTH_COPY.biometricErrorUnknown;
  }
}

function getAccountPerf({
  biometricAvailable,
  biometricEnabled,
  flagsCount,
  menuItemsCount,
  profileData,
  profileIsError,
}: {
  biometricAvailable: boolean | undefined;
  biometricEnabled: boolean | undefined;
  flagsCount: number;
  menuItemsCount: number;
  profileData: unknown;
  profileIsError: boolean;
}) {
  return {
    metrics: { biometricAvailable, biometricEnabled, flagsCount, menuItemsCount },
    status: profileIsError ? 'error' : profileData ? 'success' : 'empty',
  } as const;
}

function AccountTopControls({
  onBack,
  onHome,
  styles,
  textColor,
}: {
  onBack: () => void;
  onHome: () => void;
  styles: { topButton: ViewStyle; topControls: ViewStyle };
  textColor: string;
}): React.JSX.Element {
  return (
    <View style={styles.topControls} testID="account.topControls">
      <TouchableRipple
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel={COPY.back}
        style={styles.topButton}
        testID="account.back"
      >
        <ArrowLeft size={28} color={textColor} />
      </TouchableRipple>
      <TouchableRipple
        onPress={onHome}
        accessibilityRole="button"
        accessibilityLabel={COPY.home}
        style={styles.topButton}
        testID="account.home"
      >
        <Home size={28} color={textColor} />
      </TouchableRipple>
    </View>
  );
}

export function AccountScreen(): React.JSX.Element {
  registerHomepageAccountI18n();
  const router = useRouter();
  const theme = useAppTheme();
  const { mode, setMode } = useThemeMode();
  const auth = useAuth();
  const locale = useLocale();
  const profile = useProfileQuery();
  const logout = useLogout();
  const flagsQuery = useCountryFlagsQuery();
  const updateProfile = useUpdateProfile();
  const [showEmail, setShowEmail] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [showBirthDate, setShowBirthDate] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [savingBiometric, setSavingBiometric] = useState(false);

  const menuItems = useAccountMenuItems({
    onEmail: () => setShowEmail(true),
    onPassword: () => setShowPassword(true),
    onBackup: () => setShowBackup(true),
    onDelete: () => setShowDeleteAccount(true),
  });
  const accountPerf = useMemo(() => {
    return getAccountPerf({
      biometricAvailable: auth.biometricAvailable,
      biometricEnabled: auth.biometricEnabled,
      flagsCount: flagsQuery.data?.length ?? 0,
      menuItemsCount: menuItems.length,
      profileData: profile.data,
      profileIsError: profile.isError,
    });
  }, [
    auth.biometricAvailable,
    auth.biometricEnabled,
    flagsQuery.data,
    menuItems.length,
    profile.data,
    profile.isError,
  ]);

  useHomepagePerfOpen({
    analyticsEvent: 'Homepage.Account.Perf.Open',
    loading: profile.isLoading,
    metrics: accountPerf.metrics,
    scope: 'homepage.account',
    status: accountPerf.status,
  });

  useEffect(() => {
    track('Account.Opened');
  }, []);

  const handleBack = useCallback(() => {
    if (router.canGoBack?.()) {
      router.back();
      return;
    }
    router.replace('/homepage/home');
  }, [router]);

  const handleHome = useCallback(() => {
    router.replace('/homepage/home');
  }, [router]);

  const onLogout = useCallback(() => {
    track('Account.Logout.Clicked');
    Alert.alert(COPY.logoutConfirmTitle, COPY.logoutConfirmMessage, [
      { text: COPY.logoutCancel, style: 'cancel' },
      {
        text: COPY.logoutOk,
        style: 'destructive',
        onPress: async () => {
          try {
            await logout.mutateAsync();
            track('Account.Logout.Success');
            router.replace('/auth/login');
          } catch (e) {
            track('Account.Logout.Error', { message: (e as Error).message });
          }
        },
      },
    ]);
  }, [logout, router]);

  const flagsById = useMemo(() => {
    const items = flagsQuery.data ?? [];
    return items.reduce<Record<number, string | null>>((acc, row) => {
      acc[row.id] = row.flagImage ?? null;
      return acc;
    }, {});
  }, [flagsQuery.data]);

  const [draftLocale, setDraftLocale] = useState<Locale>(locale);
  const [draftTheme, setDraftTheme] = useState<ThemeMode>(mode);
  const isDirty = draftLocale !== locale || draftTheme !== mode;
  const contentBottomPadding = theme.spacing['4xl'] + theme.spacing.xl * 4 + theme.spacing.lg;

  useEffect(() => {
    setDraftLocale(locale);
  }, [locale]);

  useEffect(() => {
    setDraftTheme(mode);
  }, [mode]);

  const languageOptions = getLanguageOptions();

  const onSavePreferences = useCallback(async () => {
    if (!isDirty || savingPreferences) return;
    const previousLocale = locale;
    const previousTheme = mode;
    setSavingPreferences(true);
    try {
      // Tema: persistito localmente da useThemeMode (il profilo server non ha un campo tema).
      if (draftTheme !== mode) {
        setMode(draftTheme);
      }
      if (draftLocale !== locale) {
        setLocale(draftLocale);
        await updateProfile.mutateAsync({ locale: draftLocale });
      }
      showToast(COPY.preferencesSaved);
    } catch (err) {
      // Revert coerente: ripristina sia lingua sia tema se il salvataggio fallisce.
      if (draftLocale !== previousLocale) {
        setLocale(previousLocale);
      }
      if (draftTheme !== previousTheme) {
        setMode(previousTheme);
      }
      const message = mapErrorToUserMessage((err as Error | null)?.message);
      showToast(message);
    } finally {
      setSavingPreferences(false);
    }
  }, [draftLocale, draftTheme, isDirty, locale, mode, savingPreferences, setMode, updateProfile]);

  const handleBiometricChange = useCallback(
    async (nextEnabled: boolean) => {
      if (savingBiometric) return;
      setSavingBiometric(true);

      try {
        if (nextEnabled) {
          await auth.enableBiometric({
            promptMessage: AUTH_COPY.biometricAuthPrompt,
            cancelLabel: AUTH_COPY.biometricAuthCancel,
            fallbackLabel: AUTH_COPY.biometricAuthFallback,
          });
          showToast(COPY.biometricSavedEnabled);
        } else {
          await auth.disableBiometric();
          showToast(COPY.biometricSavedDisabled);
        }
      } catch (err) {
        const message = mapBiometricErrorToMessage(err);
        if (message) {
          showToast(message);
        }
      } finally {
        setSavingBiometric(false);
      }
    },
    [auth, savingBiometric],
  );

  const styles = useMemo(
    () => buildAccountScreenStyles(theme, contentBottomPadding),
    [contentBottomPadding, theme],
  );

  return (
    <QueryState
      isLoading={profile.isLoading}
      error={profile.isError ? profile.error : null}
      isEmpty={!profile.data}
      renderLoading={() => (
        <View testID="screen.account.loading">
          <LoadingState />
        </View>
      )}
      getErrorConfig={(error) => ({
        title: COPY.errorTitle,
        subtitle: mapErrorToUserMessage((error as Error | null)?.message),
        onRetry: () => profile.refetch(),
        debugMessage: (error as Error | null)?.message,
        retryTestID: 'account.error.retry',
        testID: 'screen.account.error',
      })}
      empty={{
        title: COPY.emptyTitle,
        subtitle: COPY.emptySubtitle,
        actionLabel: COPY.emptyCta,
        onAction: () => profile.refetch(),
        testID: 'screen.account.empty',
      }}
    >
      <SafeAreaViewWithStyle edges={['top']} style={styles.safeArea} testID="screen.account">
        <AccountTopControls
          onBack={handleBack}
          onHome={handleHome}
          styles={styles}
          textColor={theme.colors.textPrimary}
        />

        <ScrollView contentContainerStyle={styles.content} testID="account.scroll">
          <ProfileHeaderCard
            email={profile.data?.email}
            username={profile.data?.username}
            birthDate={profile.data?.birthDate}
            onEditBirthDate={() => setShowBirthDate(true)}
          />

          <Text variant="caption" style={styles.sectionLabel}>
            {COPY.sectionPreferences}
          </Text>
          <ThemeToggleCard value={draftTheme} onChange={setDraftTheme} />
          <LanguageCard
            value={draftLocale}
            options={languageOptions}
            flags={flagsById}
            onChange={setDraftLocale}
          />
          <Button
            mode="contained"
            buttonColor={theme.colors.accent}
            textColor={theme.colors.accentContrast}
            style={styles.saveButton}
            disabled={!isDirty || savingPreferences}
            loading={savingPreferences}
            onPress={onSavePreferences}
            accessibilityLabel={COPY.preferencesSave}
            testID="account.preferences.save"
          >
            {COPY.preferencesSave}
          </Button>

          <Text variant="caption" style={styles.sectionLabel}>
            {COPY.sectionSecurity}
          </Text>
          <BiometricAccessCard
            available={auth.biometricAvailable}
            enabled={auth.biometricEnabled}
            loading={savingBiometric || auth.loading}
            onChange={handleBiometricChange}
          />
          <AccountMenu items={menuItems} />

          <Text variant="caption" style={styles.sectionLabel}>
            {COPY.sectionLegal}
          </Text>
          <LegalLinksCard />

          <Button
            mode="contained"
            buttonColor={theme.colors.danger}
            textColor={theme.colors.white}
            style={styles.logoutBtn}
            contentStyle={styles.logoutContent}
            labelStyle={styles.logoutText}
            onPress={onLogout}
            accessibilityLabel={COPY.logout}
            testID="account.logout"
          >
            {COPY.logout}
          </Button>
        </ScrollView>

        <ChangeEmailModal visible={showEmail} onClose={() => setShowEmail(false)} />
        <ChangePasswordModal visible={showPassword} onClose={() => setShowPassword(false)} />
        <BackupCodesModal visible={showBackup} onClose={() => setShowBackup(false)} />
        <DeleteAccountModal
          visible={showDeleteAccount}
          onClose={() => setShowDeleteAccount(false)}
        />
        <BirthDateModal
          visible={showBirthDate}
          onClose={() => setShowBirthDate(false)}
          initialValue={profile.data?.birthDate}
        />
      </SafeAreaViewWithStyle>
    </QueryState>
  );
}

function buildAccountScreenStyles(
  theme: ReturnType<typeof useAppTheme>,
  contentBottomPadding: number,
): {
  content: ViewStyle;
  logoutBtn: ViewStyle;
  logoutContent: ViewStyle;
  logoutText: TextStyle;
  safeArea: ViewStyle;
  saveButton: ViewStyle;
  sectionLabel: TextStyle;
  topButton: ViewStyle;
  topControls: ViewStyle;
} {
  return {
    content: {
      paddingBottom: contentBottomPadding,
      paddingTop: theme.spacing.lg,
    },
    logoutBtn: {
      alignItems: 'center',
      backgroundColor: theme.colors.danger,
      borderRadius: theme.radius.lg,
      marginHorizontal: theme.spacing.xl,
      marginTop: theme.spacing.xl,
    },
    logoutContent: { padding: theme.spacing.xl },
    logoutText: {
      color: theme.colors.white,
      fontSize: theme.fontSizes.md,
      fontWeight: '600',
      textTransform: 'none',
    },
    safeArea: {
      backgroundColor: theme.colors.background,
      flex: 1,
    },
    saveButton: {
      alignSelf: 'flex-end',
      marginHorizontal: theme.spacing.xl,
      marginTop: theme.spacing.lg,
    },
    sectionLabel: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.sm,
      fontWeight: '600',
      marginHorizontal: theme.spacing.xl,
      marginTop: theme.spacing.xl,
      textTransform: 'uppercase',
    },
    topButton: {
      alignItems: 'center',
      borderRadius: theme.radius.md,
      height: 44,
      justifyContent: 'center',
      width: 44,
    },
    topControls: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.sm,
    },
  };
}

export { AccountScreen as Screen };
