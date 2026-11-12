import React from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

import { isOfficialWebsiteUrl } from '@/core/auth/links';
import { useAppTheme } from '@/core/theme';

export type OfficialLegalFrameProps = { url: string; onFailure: () => void };
export function OfficialLegalFrame({ url, onFailure }: OfficialLegalFrameProps) {
  const theme = useAppTheme();
  return (
    <WebView
      testID="auth.legal.web"
      source={isOfficialWebsiteUrl(url) ? { uri: url } : { html: '' }}
      javaScriptEnabled={false}
      domStorageEnabled={false}
      mixedContentMode="never"
      nestedScrollEnabled
      originWhitelist={['https://winalyze.it', 'https://www.winalyze.it']}
      onShouldStartLoadWithRequest={(request) => isOfficialWebsiteUrl(request.url)}
      onError={onFailure}
      onHttpError={onFailure}
      style={[styles.frame, { backgroundColor: theme.colors.background }]}
    />
  );
}
const styles = StyleSheet.create({ frame: { minHeight: 640 } });
