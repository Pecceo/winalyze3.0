// Global Jest setup to stabilize React Native tests
/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-explicit-any */
import { registerQuotesI18n } from '@/modules/leagues/quotes/i18n/register';

// Registra subito le risorse del modulo Quotes per avere etichette tradotte nei test
registerQuotesI18n();
// Nota: Evitiamo import nominali che potrebbero variare tra versioni di React Query.
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const rq: any = require('@tanstack/react-query');
  rq?.focusManager?.setEventListener?.(() => {
    return () => {
      // no-op unsubscribe
    };
  });
  rq?.onlineManager?.setEventListener?.(() => {
    return () => {
      // no-op unsubscribe
    };
  });
} catch {
  // ignore if not available
}

// Ensure timers and mocks do not leak between tests
afterEach(() => {
  try {
    jest.clearAllTimers();
  } catch {
    // ignore
  }
  jest.clearAllMocks();
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default as {
      __reset?: () => void;
    };
    AsyncStorage.__reset?.();
  } catch {
    // ignore
  }
});

// Mock globale di expo-image: restituisce un semplice componente React per stabilizzare il renderer
// in ambiente di test senza dipendenze native.
jest.mock('expo-image', () => {
  const React = require('react');
  const RN = require('react-native');
  return {
    // Usa un semplice wrapper View per evitare problemi con host components non registrati
    Image: (props: any) => React.createElement(RN.View, props),
  };
});

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
  MediaTypeOptions: { Images: 'Images' },
}));

// Mock leggero per lucide-react-native per evitare problemi di RN SVG in alcuni ambienti CI
jest.mock('lucide-react-native', () => {
  const React = require('react');
  const RN = require('react-native');
  const Icon = (props: any) => React.createElement(RN.View, props);
  // Esporta qualsiasi icona come semplice View
  return new Proxy(
    {},
    {
      get: () => Icon,
    },
  );
});

// Mock per expo-linear-gradient per evitare dependency native nei test
jest.mock('expo-linear-gradient', () => {
  const React = require('react');
  const RN = require('react-native');
  return {
    LinearGradient: (props: any) => React.createElement(RN.View, props),
  };
});

// Mock per expo-blur per evitare dipendenze native nei test
jest.mock('expo-blur', () => {
  const React = require('react');
  const RN = require('react-native');
  return {
    BlurView: (props: any) => React.createElement(RN.View, props),
  };
});

// Mock minimale di react-native-paper per evitare dipendenze native nei test
jest.mock('react-native-paper', () => {
  const React = require('react');
  const RN = require('react-native');
  const View = RN.View ?? ((props: any) => React.createElement('View', props));
  const Text = RN.Text ?? ((props: any) => React.createElement('Text', props));
  const Pressable = RN.Pressable ?? RN.TouchableOpacity ?? View;
  const RNTextInput = RN.TextInput ?? View;

  const renderLabel = (children: any) =>
    typeof children === 'string' || typeof children === 'number'
      ? React.createElement(Text, null, children)
      : children;

  const Surface = ({ children, ...props }: any) => React.createElement(View, props, children);
  const Divider = (props: any) => React.createElement(View, props);
  const TouchableRipple = ({ children, onPress, onPressIn, ...props }: any) =>
    React.createElement(Pressable, { onPress, onPressIn, ...props }, children);
  const Portal = ({ children }: any) => React.createElement(View, null, children);
  Portal.Host = ({ children }: any) => React.createElement(View, null, children);

  const Button = ({ children, onPress, ...props }: any) =>
    React.createElement(Pressable, { onPress, ...props }, renderLabel(children));

  const IconButton = ({ icon, onPress, ...props }: any) =>
    React.createElement(
      Pressable,
      { onPress, ...props },
      typeof icon === 'function' ? icon({}) : icon,
    );

  const Chip = ({ children, onPress, avatar, icon, ...props }: any) =>
    React.createElement(
      Pressable,
      { onPress, ...props },
      avatar ?? null,
      icon ? (typeof icon === 'function' ? icon({}) : icon) : null,
      renderLabel(children),
    );

  const Card = ({ children, ...props }: any) => React.createElement(View, props, children);
  Card.Content = ({ children, ...props }: any) => React.createElement(View, props, children);

  const ListItem = ({
    title,
    description,
    left,
    right,
    onPress,
    children,
    ...props
  }: any) =>
    React.createElement(
      Pressable,
      { onPress, ...props },
      left ? left({}) : null,
      title ? React.createElement(Text, null, title) : null,
      description ? React.createElement(Text, null, description) : null,
      children ?? null,
      right ? right({}) : null,
    );

  const List = { Item: ListItem };

  const TextInput = ({ left, right, ...props }: any) =>
    React.createElement(
      View,
      props,
      left ?? null,
      React.createElement(RNTextInput, props),
      right ?? null,
    );
  TextInput.Icon = ({ icon }: any) => (typeof icon === 'function' ? icon({}) : icon);

  const Searchbar = ({ icon, clearIcon, ...props }: any) =>
    React.createElement(
      View,
      props,
      icon ? icon({}) : null,
      React.createElement(RNTextInput, props),
      clearIcon ? clearIcon({}) : null,
    );

  const Switch = ({ value, onValueChange, ...props }: any) =>
    React.createElement(Pressable, { onPress: () => onValueChange?.(!value), ...props });

  const SegmentedButtons = ({ buttons = [], onValueChange, ...props }: any) =>
    React.createElement(
      View,
      props,
      buttons.map((btn: any) =>
        React.createElement(
          Pressable,
          {
            key: btn.value,
            onPress: () => onValueChange?.(btn.value),
            testID: btn.testID,
            accessibilityLabel: btn.accessibilityLabel,
          },
          React.createElement(Text, null, btn.label),
        ),
      ),
    );

  return {
    Button,
    Card,
    Chip,
    Divider,
    IconButton,
    List,
    Portal,
    Searchbar,
    SegmentedButtons,
    Surface,
    Switch,
    TextInput,
    TouchableRipple,
  };
});

// Mock AsyncStorage globale per ambiente Jest (evita modulo nativo assente)
jest.mock('@react-native-async-storage/async-storage', () => {
  const mem = new Map<string, string>();
  const storage = {
    getItem: jest.fn(async (k: string) => mem.get(k) ?? null),
    setItem: jest.fn(async (k: string, v: string) => void mem.set(k, v)),
    removeItem: jest.fn(async (k: string) => void mem.delete(k)),
    clear: jest.fn(async () => void mem.clear()),
    __reset: () => mem.clear(),
  };
  return {
    __esModule: true,
    default: storage,
  };
});
