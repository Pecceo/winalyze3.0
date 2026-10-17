# Route map

WinAlyze uses Expo Router file-based routing. The root stack is declared in `src/app-lib/root-layout/AppShell.tsx` and auth transitions use `slide_from_right` with hidden headers.

| Route                   | Entry                             | Layout                              |
| ----------------------- | --------------------------------- | ----------------------------------- |
| `/`                     | `app/index.tsx`                   | root `app/_layout.tsx`              |
| `/auth/login`           | `app/auth/login.tsx`              | `app/auth/_layout.tsx` + root shell |
| `/auth/register`        | `app/auth/register.tsx`           | `app/auth/_layout.tsx` + root shell |
| `/auth/forgot-password` | `app/auth/forgot-password.tsx`    | auth stack                          |
| `/auth/check-email`     | `app/auth/check-email.tsx`        | auth stack                          |
| `/auth/confirm`         | `app/auth/confirm.tsx`            | auth stack                          |
| `/auth/reset-password`  | `app/auth/reset-password.tsx`     | auth stack                          |
| `/homepage/(tabs)`      | `app/homepage/(tabs)/_layout.tsx` | homepage shell                      |
| `/league/[id]`          | `app/league/[id]/_layout.tsx`     | league shell                        |
| `/team/[id]`            | `app/team/[id]/_layout.tsx`       | team shell                          |
| `/player/[id]`          | `app/player/[id]/_layout.tsx`     | player shell                        |
| `/match/[id]`           | `app/match/[id]/_layout.tsx`      | match shell                         |

## `app/index.tsx`

```tsx
import { Redirect } from 'expo-router';

export default function Index() {
  return <Redirect href="/homepage" />;
}
```

## `app/auth/login.tsx`

```tsx
import React from 'react';

import { LoginScreen } from '@/modules/auth';

export default function LoginRoute(): React.ReactElement {
  return <LoginScreen />;
}
```

## `app/auth/register.tsx`

```tsx
import React from 'react';

import { RegisterScreen } from '@/modules/auth';

export default function RegisterRoute(): React.ReactElement {
  return <RegisterScreen />;
}
```

## `app/homepage/_layout.tsx`

```tsx
import { Stack } from 'expo-router';
import React from 'react';

export default function HomepageLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: 'transparent' },
        animation: 'slide_from_right',
      }}
    />
  );
}
```

## `app/homepage/(tabs)/_layout.tsx`

```tsx
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Tabs } from 'expo-router';
import React from 'react';

import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';
import { HomeTabBar } from '@/modules/homepage/shared';
import {
  HOMEPAGE_I18N_NAMESPACE,
  registerHomepageI18n,
} from '@/modules/homepage/shared/i18n/register';

export default function HomepageTabsLayout() {
  const theme = useAppTheme();
  registerHomepageI18n();

  const tabLabel = (key: string, fallback: string) =>
    t(`tabs.${key}`, fallback, { ns: HOMEPAGE_I18N_NAMESPACE });

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.colors.transparent },
      }}
      tabBar={(props: BottomTabBarProps) => <HomeTabBar {...props} />}
    >
      <Tabs.Screen
        name="today"
        options={{ tabBarButtonTestID: 'tab.home.today', title: tabLabel('oggi', 'Oggi') }}
      />
      <Tabs.Screen
        name="duels"
        options={{ tabBarButtonTestID: 'tab.home.duels', title: tabLabel('duello', 'Duello') }}
      />
      <Tabs.Screen
        name="home"
        options={{ tabBarButtonTestID: 'tab.home.leagues', title: tabLabel('leghe', 'Leghe') }}
      />
      <Tabs.Screen
        name="winai"
        options={{ tabBarButtonTestID: 'tab.home.winai', title: tabLabel('winai', 'WinAI') }}
      />
      <Tabs.Screen name="price" options={{ href: null }} />
      <Tabs.Screen
        name="account"
        options={{ tabBarButtonTestID: 'tab.home.account', title: tabLabel('account', 'Account') }}
      />
    </Tabs>
  );
}
```
