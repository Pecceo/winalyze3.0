import React from 'react';
import TestRenderer, { act, create } from 'react-test-renderer';

jest.mock('react', () => {
  const actual = jest.requireActual('react');
  return {
    ...actual,
    lazy: () => {
      const Mock = () => null;
      Mock.displayName = 'MockLazyComponent';
      return Mock;
    },
  };
});

// Minimal mock of expo-router useLocalSearchParams
jest.mock('expo-router', () => {
  const useFocusEffect = (effect: () => void | (() => void)) => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    ReactModule.useEffect(() => effect(), [effect]);
  };

  return {
    router: { back: jest.fn(), push: jest.fn() },
    useFocusEffect,
    useLocalSearchParams: () => ({ homeTeamId: '10', awayTeamId: '20' }),
  };
});

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

// Nota: `LazyImage` è stato rimosso; `expo-image` è già mockato globalmente in jest.setup.ts.

jest.mock('@/src/core/flags', () => ({
  isMatchPreMatchMarketPickerEnabled: () => false,
}));

jest.mock('@/modules/match/upcoming/compare', () => {
  const Mock = () => null;
  Mock.displayName = 'MockPreMatchCompareScreen';
  return { PreMatchCompareScreen: Mock };
});

jest.mock('@/modules/match/upcoming/analysis', () => {
  const Mock = () => null;
  Mock.displayName = 'MockPreMatchAnalysisScreen';
  return { PreMatchAnalysisScreen: Mock };
});

jest.mock('@/modules/match/upcoming/officials', () => {
  const Mock = () => null;
  Mock.displayName = 'MockOfficialsTabScreen';
  return { OfficialsTabScreen: Mock };
});

jest.mock('@/modules/match/upcoming/combined-formations', () => {
  const Mock = () => null;
  Mock.displayName = 'MockCombinedFormationsScreen';
  return { CombinedFormationsScreen: Mock };
});

// Mock i18n t
jest.mock('@/src/core/i18n', () => ({ t: (k: string) => k }));
jest.mock('../i18n/register', () => ({
  hd: (k: string, d?: string) => d ?? k,
  registerHomepageDuelsI18n: jest.fn(),
}));
// Silenzia logger
jest.mock(
  '@/src/core/logger/logger',
  () => ({ logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() } }),
  {
    virtual: true,
  },
);

// Mock services/hooks used inside the screen
jest.mock('../hooks/useResolveFixture', () => ({
  useResolveFixture: () => ({ loading: false, data: null, error: null, refetch: jest.fn() }),
}));

// Mock fetchTeamById per evitare async state non wrappato
jest.mock('../services/teams', () => ({
  fetchTeamById: jest.fn(async (id: string) => ({ id, name: `Team ${id}`, logo: null })),
}));

// Try to import the screen
import { DuelsAdhocScreen } from '../screens/DuelsAdhocScreen';

describe('DuelsAdhocScreen', () => {
  test('renderizza almeno il contenitore base', async () => {
    let tree: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = create(<DuelsAdhocScreen />);
    });
    // `toJSON()` può essere null se il componente (o i mock) rendono null.
    // Qui ci interessa che il render non lanci e che esista un root.
    expect(tree!.root).toBeTruthy();
  });
});
