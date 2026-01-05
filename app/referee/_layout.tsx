import { Stack } from 'expo-router';

export default function RefereeLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#272C32' },
        animation: 'slide_from_right',
      }}
    />
  );
}
