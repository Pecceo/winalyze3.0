import { Info, Mail } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/core/theme';

import { AUTH_COLORS } from '../constants/visual';

type AuthInfoCardProps = {
  title: string;
  body: string;
  icon?: 'info' | 'mail';
};

export function AuthInfoCard({ title, body, icon = 'info' }: AuthInfoCardProps): React.JSX.Element {
  const Icon = icon === 'mail' ? Mail : Info;
  return (
    <View style={styles.card}>
      <View style={styles.iconWrap}>
        <Icon color={AUTH_COLORS.text} size={20} strokeWidth={1.8} />
      </View>
      <View style={styles.copy}>
        <Text variant="label" style={styles.title}>
          {title}
        </Text>
        <Text variant="caption" style={styles.body}>
          {body}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { color: AUTH_COLORS.textSecondary, lineHeight: 19 },
  card: {
    alignItems: 'flex-start',
    backgroundColor: AUTH_COLORS.surface,
    borderColor: AUTH_COLORS.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  copy: { flex: 1, gap: 4 },
  iconWrap: {
    alignItems: 'center',
    backgroundColor: 'rgba(67, 104, 96, 0.22)',
    borderRadius: 10,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  title: { color: AUTH_COLORS.text },
});
