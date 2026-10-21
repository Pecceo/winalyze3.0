import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Button } from 'react-native-paper';

import { track } from '@/core/analytics';
import { useAuth } from '@/core/auth/useAuth';
import { Text, useAppTheme } from '@/core/theme';
import { COPY as AUTH_COPY } from '@/modules/auth/constants/copy';
import { useHomepagePerfOpen } from '@/modules/homepage/shared/hooks/useHomepagePerfOpen';
import { QueryState } from '@/shared/ui/states';

import { AccountMenu, useAccountMenuItems } from '../components/AccountMenu';
import { AccountPageScaffold } from '../components/AccountPageScaffold';
import { BiometricAccessCard } from '../components/BiometricAccessCard';
import { DeleteAccountModal } from '../components/DeleteAccountModal';
import { LegalLinksCard } from '../components/LegalLinksCard';
import { LoadingState } from '../components/LoadingState';
import { ProfileHeaderCard } from '../components/ProfileHeaderCard';
import { COPY } from '../constants';
import { registerHomepageAccountI18n } from '../i18n/register';
import { useLogout, useProfileQuery } from '../services/queries';
import type { AccountMenuItem } from '../types';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';
import { showToast } from '../utils/toast';

function mapBiometricErrorToMessage(err: unknown): string | null {
  const message = err instanceof Error ? err.message : '';
  if (message === 'biometric:cancelled') return null;
  if (message === 'biometric:not_available' || message === 'biometric:not_enabled') {
    return AUTH_COPY.biometricErrorUnavailable;
  }
  if (message === 'biometric:no_session') return AUTH_COPY.biometricErrorNoSession;
  if (message === 'biometric:locked') return AUTH_COPY.biometricErrorLocked;
  if (message === 'biometric:failed') return AUTH_COPY.biometricErrorFailed;
  return AUTH_COPY.biometricErrorUnknown;
}

export function AccountScreen(): React.JSX.Element {
  registerHomepageAccountI18n();
  const router = useRouter();
  const theme = useAppTheme();
  const auth = useAuth();
  const profile = useProfileQuery();
  const logout = useLogout();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [savingBiometric, setSavingBiometric] = useState(false);
  const styles = useMemo(() => createStyles(theme), [theme]);
  const perfStatus = profile.isError ? 'error' : profile.data ? 'ready' : 'empty';

  useHomepagePerfOpen({
    analyticsEvent: 'Homepage.Account.Perf.Open',
    loading: profile.isLoading,
    metrics: { hasProfile: Boolean(profile.data) },
    scope: 'homepage.account',
    status: perfStatus,
  });

  useEffect(() => track('Account.Opened'), []);

  const menuItems = useAccountMenuItems({
    onDelete: () => setDeleteOpen(true),
    onEmail: () => router.push('/homepage/account/change-email'),
    onPassword: () => router.push('/homepage/account/change-password'),
  });
  const securityItems = menuItems.filter((item) => item.id !== 'delete-account');
  const dangerItems = menuItems.filter((item) => item.id === 'delete-account');
  const preferencesItems: AccountMenuItem[] = [
    {
      id: 'app-settings',
      onPress: () => router.push('/homepage/account/preferences'),
      subtitle: COPY.preferencesScopeNote,
      title: COPY.preferencesTitle,
    },
  ];

  const handleBiometricChange = useCallback(
    async (enabled: boolean) => {
      if (savingBiometric) return;
      setSavingBiometric(true);
      try {
        if (enabled) {
          await auth.enableBiometric({
            cancelLabel: AUTH_COPY.biometricAuthCancel,
            fallbackLabel: AUTH_COPY.biometricAuthFallback,
            promptMessage: AUTH_COPY.biometricAuthPrompt,
          });
          showToast(COPY.biometricSavedEnabled);
        } else {
          await auth.disableBiometric();
          showToast(COPY.biometricSavedDisabled);
        }
      } catch (err) {
        const message = mapBiometricErrorToMessage(err);
        if (message) showToast(message);
      } finally {
        setSavingBiometric(false);
      }
    },
    [auth, savingBiometric],
  );

  const requestLogout = () => {
    Alert.alert(COPY.logoutConfirmTitle, COPY.logoutConfirmMessage, [
      { text: COPY.logoutCancel, style: 'cancel' },
      {
        text: COPY.logoutOk,
        onPress: async () => {
          try {
            await logout.mutateAsync();
            router.replace('/auth/login');
          } catch (err) {
            showToast(mapErrorToUserMessage(err));
          }
        },
      },
    ]);
  };

  return (
    <QueryState
      isLoading={profile.isLoading}
      error={profile.isError ? profile.error : null}
      isEmpty={!profile.data}
      renderLoading={() => <LoadingState />}
      getErrorConfig={(error) => ({
        title: COPY.errorTitle,
        subtitle: mapErrorToUserMessage(error),
        onRetry: () => profile.refetch(),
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
      <AccountPageScaffold title={COPY.accountTitle} testID="screen.account">
        <View style={styles.fullBleed}>
          <ProfileHeaderCard
            birthDate={profile.data?.birthDate}
            email={profile.data?.email}
            onEditBirthDate={() => router.push('/homepage/account/profile')}
            onEditProfile={() => router.push('/homepage/account/profile')}
            username={profile.data?.username}
          />
        </View>

        <SectionLabel>{COPY.sectionPreferences}</SectionLabel>
        <View style={styles.fullBleed}>
          <AccountMenu items={preferencesItems} />
        </View>

        <SectionLabel>{COPY.sectionSecurity}</SectionLabel>
        <View style={styles.fullBleed}>
          <BiometricAccessCard
            available={auth.biometricAvailable}
            enabled={auth.biometricEnabled}
            loading={savingBiometric || auth.loading}
            onChange={handleBiometricChange}
          />
          <AccountMenu items={securityItems} />
        </View>

        <SectionLabel>{COPY.sectionLegal}</SectionLabel>
        <View style={styles.fullBleed}>
          <LegalLinksCard />
        </View>

        <SectionLabel danger>{COPY.sectionDanger}</SectionLabel>
        <View style={styles.fullBleed}>
          <AccountMenu items={dangerItems} />
        </View>
        <Button
          mode="text"
          onPress={requestLogout}
          style={styles.logout}
          textColor={theme.colors.textSecondary}
          testID="account.logout"
        >
          {COPY.logout}
        </Button>

        <DeleteAccountModal visible={deleteOpen} onClose={() => setDeleteOpen(false)} />
      </AccountPageScaffold>
    </QueryState>
  );
}

function SectionLabel({ children, danger = false }: { children: string; danger?: boolean }) {
  const theme = useAppTheme();
  const style = useMemo<TextStyle>(
    () => ({
      color: danger ? theme.colors.danger : theme.colors.textSecondary,
      fontWeight: '700',
      marginTop: theme.spacing.xl,
      textTransform: 'uppercase',
    }),
    [danger, theme],
  );
  return (
    <Text variant="caption" style={style}>
      {children}
    </Text>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>): {
  fullBleed: ViewStyle;
  logout: ViewStyle;
} {
  return {
    fullBleed: { marginHorizontal: -theme.spacing.xl },
    logout: { alignSelf: 'center', marginTop: theme.spacing.lg },
  };
}

export { AccountScreen as Screen };
