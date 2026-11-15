jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 }),
}));
import { render } from '@testing-library/react-native';
import React from 'react';

const mockParams = { id: '1371' };

jest.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text testID="redirect">{href}</Text>;
  },
  Slot: () => null,
  useLocalSearchParams: () => mockParams,
}));

jest.mock('expo-status-bar', () => ({
  StatusBar: () => null,
}));

jest.mock('@/core/supabase', () => ({ supabase: null }));

jest.mock('@/core/theme', () => ({
  useAppTheme: () => ({
    mode: 'dark',
    colors: { transparent: 'transparent' },
  }),
}));

jest.mock('@/app-lib/league/LeagueBackground', () => ({
  LeagueBackground: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('@/app-lib/league/LeagueContext', () => ({
  LeagueProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('@/app-lib/league/LeagueHeader', () => ({
  LeagueHeader: () => {
    const { Text } = jest.requireActual('react-native');
    return <Text testID="league-header">Header</Text>;
  },
}));

jest.mock('@/shared/ui/states', () => ({
  AppEmptyState: ({ title, subtitle }: { title: string; subtitle?: string }) => {
    const { Text, View } = jest.requireActual('react-native');
    return (
      <View testID="empty-state">
        <Text>{title}</Text>
        {subtitle ? <Text>{subtitle}</Text> : null}
      </View>
    );
  },
}));

describe('hidden league route guards', () => {
  it('does not redirect the hidden league index', () => {
    const IndexRoute = jest.requireActual('../index').default as React.ComponentType;
    const { queryByTestId } = render(<IndexRoute />);

    expect(queryByTestId('redirect')).toBeNull();
  });

  it('shows unavailable state in hidden league layout', () => {
    const LayoutRoute = jest.requireActual('../_layout').default as React.ComponentType;
    const { getByTestId, getByText, queryByTestId } = render(<LayoutRoute />);

    expect(getByTestId('empty-state')).toBeTruthy();
    expect(getByText('Lega non disponibile')).toBeTruthy();
    expect(queryByTestId('league-header')).toBeNull();
  });
});
