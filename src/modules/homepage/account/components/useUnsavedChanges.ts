import { useNavigation } from 'expo-router';
import type { BottomTabNavigationProp } from 'expo-router/js-tabs';
import { usePreventRemove } from 'expo-router/react-navigation';
import type { ParamListBase } from 'expo-router/react-navigation';
import { useEffect } from 'react';
import { Alert } from 'react-native';

import { SECURITY_COPY } from '../constants/hardeningCopy';

export function useUnsavedChanges(dirty: boolean, onDiscard?: () => void) {
  const navigation = useNavigation();
  const requestLeave = (action: () => void) => {
    if (!dirty) {
      action();
      return;
    }
    Alert.alert(SECURITY_COPY.dirtyTitle, SECURITY_COPY.dirtyMessage, [
      { text: SECURITY_COPY.keepEditing, style: 'cancel' },
      {
        text: SECURITY_COPY.discard,
        style: 'destructive',
        onPress: () => {
          onDiscard?.();
          action();
        },
      },
    ]);
  };
  useEffect(() => {
    if (!dirty) return;
    const tabs = navigation.getParent<BottomTabNavigationProp<ParamListBase>>();
    if (tabs?.getState().type !== 'tab') return;
    return tabs.addListener('tabPress', (event) => {
      const target = tabs.getState().routes.find((route) => route.key === event.target);
      if (!target || target.key === tabs.getState().routes[tabs.getState().index]?.key) return;
      event.preventDefault();
      Alert.alert(SECURITY_COPY.dirtyTitle, SECURITY_COPY.dirtyMessage, [
        { text: SECURITY_COPY.keepEditing, style: 'cancel' },
        {
          text: SECURITY_COPY.discard,
          style: 'destructive',
          onPress: () => {
            onDiscard?.();
            tabs.navigate(target.name, target.params);
          },
        },
      ]);
    });
  }, [dirty, navigation, onDiscard]);
  usePreventRemove(dirty, ({ data }) => {
    Alert.alert(SECURITY_COPY.dirtyTitle, SECURITY_COPY.dirtyMessage, [
      { text: SECURITY_COPY.keepEditing, style: 'cancel' },
      {
        text: SECURITY_COPY.discard,
        style: 'destructive',
        onPress: () => {
          onDiscard?.();
          navigation.dispatch(data.action);
        },
      },
    ]);
  });
  return requestLeave;
}
