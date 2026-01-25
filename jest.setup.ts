// Global Jest setup to stabilize React Native tests
/* eslint-disable @typescript-eslint/no-explicit-any, react/display-name, @typescript-eslint/no-require-imports */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as rq from '@tanstack/react-query';

import { registerQuotesI18n } from '@/modules/leagues/quotes/i18n/register';

registerQuotesI18n();

const mockTheme = {
  colors: {
    transparent: 'transparent',
    border: '#111111',
    surfaceElevated: '#222222',
    surfaceAlt: '#333333',
    textSecondary: '#999999',
    textPrimary: '#ffffff',
    textMuted: '#888888',
    white: '#ffffff',
    black: '#000000',
    accent: '#00ff88',
    success: '#00ff88',
    warning: '#facc15',
    info: '#3b82f6',
    tierBronze: '#f97316',
    danger: '#ef4444',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    '2xl': 32,
    '3xl': 40,
    '6xl': 64,
    '7xl': 72,
    '8xl': 80,
  },
  borderRadii: { xs: 6, sm: 8, md: 12, lg: 16, xl: 20, pill: 999 },
  radius: { sm: 4, md: 8 },
  fontSizes: { xs: 10, sm: 12, md: 14, lg: 16, '2xl': 22 },
  textVariants: {
    label: { fontFamily: 'System' },
    header: { fontFamily: 'System' },
    body: { fontFamily: 'System' },
    sectionTitle: { fontFamily: 'System' },
  },
  fonts: { regular: 'System', medium: 'System', semibold: 'System', bold: 'System' },
  font: { body: 14, label: 16 },
};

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

jest.mock('@/core/theme', () => {
  const React = require('react');
  const { Text: RNText, View: RNView } = require('react-native');
  const Text = (props: any) => React.createElement(RNText, props, props.children);
  const Box = (props: any) => React.createElement(RNView, props, props.children);
  return {
    theme: mockTheme,
    useAppTheme: () => mockTheme,
    Text,
    Box,
  };
});

// Ensure timers and mocks do not leak between tests
afterEach(() => {
  try {
    jest.clearAllTimers();
  } catch {
    // ignore
  }
  jest.clearAllMocks();
  try {
    (AsyncStorage as { __reset?: () => void }).__reset?.();
  } catch {
    // ignore
  }
});

// Mock globale di expo-image: restituisce un semplice componente React per stabilizzare il renderer
// in ambiente di test senza dipendenze native.
jest.mock('expo-image', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    // Usa un semplice wrapper View per evitare problemi con host components non registrati
    Image: (props: any) => React.createElement(View, props),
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
  const { View } = require('react-native');
  const Icon = (props: any) => React.createElement(View, props);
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
  const { View } = require('react-native');
  return {
    LinearGradient: (props: any) => React.createElement(View, props),
  };
});

// Mock per expo-blur per evitare dipendenze native nei test
jest.mock('expo-blur', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    BlurView: (props: any) => React.createElement(View, props),
  };
});

// Mock minimale di react-native-paper per evitare dipendenze native nei test
jest.mock('react-native-paper', () => {
  const React = require('react');
  const {
    View: RNView,
    Text: RNText,
    Pressable: RNPressable,
    TouchableOpacity,
    TextInput: RNTextInputBase,
  } = require('react-native');

  const View = RNView ?? ((props: any) => React.createElement('View', props));
  const Text = RNText ?? ((props: any) => React.createElement('Text', props));
  const Pressable = RNPressable ?? TouchableOpacity ?? View;
  const RNTextInput = RNTextInputBase ?? View;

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

  const ListItem = ({ title, description, left, right, onPress, children, ...props }: any) =>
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
