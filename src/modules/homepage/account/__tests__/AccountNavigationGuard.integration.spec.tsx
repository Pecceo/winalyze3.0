import { act, fireEvent } from '@testing-library/react-native';
import { router, Stack, Tabs, useRouter } from 'expo-router';
import { renderRouter, waitFor } from 'expo-router/testing-library';
import React, { useState } from 'react';
import { Alert, Text, TextInput } from 'react-native';

import { AccountPageScaffold } from '../components/AccountPageScaffold';
import { useUnsavedChanges } from '../components/useUnsavedChanges';

function Form() {
  const [value, setValue] = useState('');
  const nav = useRouter();
  const leave = useUnsavedChanges(Boolean(value), () => setValue(''));
  return (
    <AccountPageScaffold
      title="Fixture form"
      testID="fixture.form"
      onHome={() => leave(() => nav.replace('/homepage/home'))}
    >
      <TextInput testID="fixture.input" value={value} onChangeText={setValue} />
    </AccountPageScaffold>
  );
}
const routes = {
  _layout: () => <Stack />,
  'homepage/_layout': () => <Tabs />,
  'homepage/home': () => <Text>Fixture Home</Text>,
  'homepage/account/_layout': () => <Stack />,
  'homepage/account/index': Form,
};

it('guards explicit Home on real mounted Expo tabs that retain the Account route', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const screen = renderRouter(routes, { initialUrl: '/homepage/account' });
  fireEvent.changeText(screen.getByTestId('fixture.input'), 'Unsaved');
  fireEvent.press(screen.getByTestId('fixture.form.home'));
  expect(alert).toHaveBeenCalledTimes(1);
  expect(screen.getPathname()).toBe('/homepage/account');
  act(() => {
    alert.mock.calls[0][2]?.[1].onPress?.();
  });
  await waitFor(() => expect(screen.getPathname()).toBe('/homepage/home'));
  act(() => router.navigate('/homepage/account'));
  await waitFor(() => expect(screen.getByTestId('fixture.input').props.value).toBe(''));
  alert.mockRestore();
});
