// Reanimated 4 delegates its native runtime to react-native-worklets.
// Jest must install the Worklets mock before Reanimated is imported.
jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));

require('react-native-reanimated').setUpTests();
