import { useRouter, type Href } from 'expo-router';
import { ArrowLeft, ExternalLink } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, TouchableOpacity, View } from 'react-native';
import { Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isOfficialWebsiteUrl } from '@/core/auth/links';
import { Text, useAppTheme } from '@/core/theme';
import { SECURITY_COPY } from '@/modules/homepage/account/constants/hardeningCopy';
import { ha } from '@/modules/homepage/account/i18n/register';

import { COPY } from '../constants/copy';
import { AUTH_LEGAL_DOCUMENTS, type AuthLegalDocumentKey } from '../constants/legal';
import { AUTH_LEGAL_CONTENT } from '../constants/legalContent';
import {
  readPublishedLegalDocument,
  synchronizePublishedLegalDocument,
  type PublishedLegalDocument,
} from '../services/publishedLegalDocument';

import { OfficialLegalFrame } from './OfficialLegalFrame';

type AuthLegalDocumentScreenProps = {
  documentKey: AuthLegalDocumentKey;
  fallbackHref: Href;
};

export function AuthLegalDocumentScreen({
  documentKey,
  fallbackHref,
}: AuthLegalDocumentScreenProps): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const [cached, setCached] = useState<{
    key: AuthLegalDocumentKey;
    document: PublishedLegalDocument;
  } | null>(null);
  const publishedCopy = cached?.key === documentKey ? cached.document : null;
  const document = publishedCopy ?? AUTH_LEGAL_CONTENT[documentKey];
  const officialUrl = AUTH_LEGAL_DOCUMENTS[documentKey].url;
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const local = await readPublishedLegalDocument(documentKey);
      if (local && !controller.signal.aborted) setCached({ key: documentKey, document: local });
      if (controller.signal.aborted) return;
      const published = await synchronizePublishedLegalDocument(documentKey, controller.signal);
      if (published && !controller.signal.aborted)
        setCached({ key: documentKey, document: published });
    };
    void load();
    return () => controller.abort();
  }, [documentKey]);

  const styles = useMemo(
    () =>
      ({
        frame: { minHeight: 640, backgroundColor: theme.colors.background },
        backButton: {
          alignItems: 'center',
          flexDirection: 'row',
          marginBottom: theme.spacing.lg,
        },
        backText: { color: theme.colors.textSecondary, marginLeft: theme.spacing.sm },
        badge: {
          alignSelf: 'flex-start',
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          borderWidth: 1,
          marginTop: theme.spacing.md,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
        },
        badgeText: {
          color: theme.colors.textSecondary,
        },
        container: { backgroundColor: theme.colors.background, flex: 1 },
        content: {
          gap: theme.spacing.xl,
        },
        description: {
          color: theme.colors.textSecondary,
          marginTop: theme.spacing.sm,
        },
        externalLink: {
          alignItems: 'center',
          alignSelf: 'flex-start',
          flexDirection: 'row',
          gap: theme.spacing.xs,
          marginTop: theme.spacing.md,
        },
        externalLinkText: {
          color: theme.colors.accent,
        },
        eyebrow: {
          color: theme.colors.textMuted,
          letterSpacing: 1.2,
          textTransform: 'uppercase',
        },
        linkInline: {
          color: theme.colors.accent,
        },
        list: {
          gap: theme.spacing.sm,
          marginTop: theme.spacing.sm,
        },
        listBullet: {
          color: theme.colors.accent,
          marginTop: 1,
        },
        listItem: {
          flexDirection: 'row',
          gap: theme.spacing.sm,
        },
        listItemText: {
          color: theme.colors.textSecondary,
          flex: 1,
          lineHeight: theme.fontSizes.md * 1.6,
        },
        paragraph: {
          color: theme.colors.textSecondary,
          lineHeight: theme.fontSizes.md * 1.6,
          marginTop: theme.spacing.sm,
        },
        scroll: {
          flexGrow: 1,
          padding: theme.spacing.xl,
          paddingBottom: theme.spacing['4xl'] + theme.spacing.xl * 4,
        },
        section: {
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          paddingTop: theme.spacing.lg,
        },
        sectionTitle: {
          color: theme.colors.textPrimary,
          fontSize: theme.fontSizes.lg,
          fontWeight: '700',
        },
        sourceRow: {
          gap: theme.spacing.sm,
        },
        title: {
          color: theme.colors.textPrimary,
          fontSize: theme.fontSizes['2xl'],
          fontWeight: '700',
          marginTop: theme.spacing.sm,
        },
      }) as const,
    [theme],
  );

  const openSource = () => {
    if (!isOfficialWebsiteUrl(officialUrl)) {
      setOffline(true);
      return;
    }
    void Linking.openURL(officialUrl).catch(() => setOffline(true));
  };

  const renderParts = (parts: { text: string; href?: string }[], textStyle: object) =>
    parts.map((part, index) => (
      <Text
        key={`${part.text}-${index}`}
        variant="caption"
        style={part.href ? [textStyle, styles.linkInline] : textStyle}
        onPress={
          part.href && isOfficialWebsiteUrl(part.href)
            ? () => Linking.openURL(part.href!)
            : undefined
        }
      >
        {part.text}
      </Text>
    ));

  return (
    <SafeAreaView
      edges={['top']}
      style={styles.container}
      testID={`screen.auth.legal.${documentKey}`}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity
          onPress={() => (router.canGoBack?.() ? router.back() : router.replace(fallbackHref))}
          accessibilityRole="button"
          accessibilityLabel={COPY.legalBack}
          testID="auth.legal.back"
          style={styles.backButton}
        >
          <ArrowLeft size={18} color={theme.colors.textSecondary} />
          <Text variant="caption" style={styles.backText}>
            {COPY.legalBack}
          </Text>
        </TouchableOpacity>

        <Text variant="caption" style={styles.eyebrow}>
          {document.eyebrow}
        </Text>
        <Text variant="label" style={styles.title}>
          {document.title}
        </Text>
        <Text variant="bodyMuted" style={styles.description}>
          {document.description}
        </Text>
        <View style={styles.sourceRow}>
          <View style={styles.badge}>
            <Text variant="caption" style={styles.badgeText}>
              {COPY.legalPublishedSourcePrefix} {officialUrl}
            </Text>
          </View>
          <Pressable
            onPress={openSource}
            accessibilityRole="link"
            accessibilityLabel={COPY.legalOpenSource}
            testID="auth.legal.openSource"
            style={styles.externalLink}
          >
            <ExternalLink size={15} color={theme.colors.accent} />
            <Text variant="caption" style={styles.externalLinkText}>
              {COPY.legalOpenSource}
            </Text>
          </Pressable>
        </View>
        {offline ? (
          <Text variant="caption" accessibilityRole="alert">
            {publishedCopy
              ? ha('hardening.legalSavedVersion', 'Copia offline · versione {{version}}', {
                  version: publishedCopy.version,
                })
              : SECURITY_COPY.legalUnverified}
          </Text>
        ) : null}
        {!offline ? (
          <View style={styles.frame}>
            <OfficialLegalFrame url={officialUrl} onFailure={() => setOffline(true)} />
            <Button onPress={() => setOffline(true)}>{SECURITY_COPY.legalShowCopy}</Button>
          </View>
        ) : (
          <>
            <Text variant="bodyMuted" accessibilityRole="alert">
              {SECURITY_COPY.legalOffline}
            </Text>
            <Button onPress={() => setOffline(false)}>{COPY.legalOpenSource}</Button>
            <View style={styles.content}>
              {document.sections.map((section) => (
                <View key={section.heading} style={styles.section}>
                  <Text variant="body" style={styles.sectionTitle}>
                    {section.heading}
                  </Text>
                  {section.blocks.map((block, index) => {
                    if (block.type === 'paragraph') {
                      return (
                        <Text
                          key={`${section.heading}-paragraph-${index}`}
                          variant="caption"
                          style={styles.paragraph}
                        >
                          {renderParts(block.parts, styles.paragraph)}
                        </Text>
                      );
                    }

                    return (
                      <View key={`${section.heading}-list-${index}`} style={styles.list}>
                        {block.items.map((item, itemIndex) => (
                          <View
                            key={`${section.heading}-item-${itemIndex}`}
                            style={styles.listItem}
                          >
                            <Text variant="caption" style={styles.listBullet}>
                              •
                            </Text>
                            <Text variant="caption" style={styles.listItemText}>
                              {renderParts(item, styles.listItemText)}
                            </Text>
                          </View>
                        ))}
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
