// File: src/modules/homepage/home/components/SearchResultsList.tsx
// Lista riusabile per i risultati della ricerca Home.

import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { List } from 'react-native-paper';

import { Box, Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { VirtualList } from '@/src/shared/list/VirtualList';
import { isHttpUrl } from '@/src/shared/utils/url';

import { useHomeTokens } from '../hooks/useHomeTokens';
import { hh } from '../i18n/register';
import type { SearchResult } from '../types';

interface Props {
  items: SearchResult[];
  onPressItem: (item: SearchResult) => void;
  emptyLabel?: string;
}

export const SearchResultsList = memo(function SearchResultsList({
  items,
  onPressItem,
  emptyLabel,
}: Props) {
  const theme = useAppTheme();
  const { layout } = useHomeTokens();
  const styles = useMemo(() => {
    const next: {
      playerImage: ImageStyle;
      playerImageShell: ViewStyle;
      resultImage: ImageStyle;
      resultImageWrap: ViewStyle;
      resultItem: ViewStyle;
      resultItemBorder: ViewStyle;
      resultSubtitle: TextStyle;
      resultTitle: TextStyle;
    } = {
      resultImage: {
        borderRadius: theme.radius.md,
        height: layout.searchResultImage,
        width: layout.searchResultImage,
      },
      playerImage: {
        borderRadius: layout.searchResultImage / 2,
        height: layout.searchResultImage - Math.max(4, Math.round(theme.spacing.xs)),
        width: layout.searchResultImage - Math.max(4, Math.round(theme.spacing.xs)),
      },
      playerImageShell: {
        alignItems: 'center',
        backgroundColor: theme.colors.white,
        borderRadius: layout.searchResultImage / 2,
        height: layout.searchResultImage,
        justifyContent: 'center',
        width: layout.searchResultImage,
      },
      resultImageWrap: {
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: theme.spacing.md,
      },
      resultItem: { padding: theme.spacing.md },
      resultItemBorder: {
        borderBottomColor: theme.colors.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
      },
      resultSubtitle: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        marginTop: Math.round(theme.spacing.xs / 2),
      },
      resultTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
      },
    };

    return next;
  }, [theme, layout.searchResultImage]);

  if (!items || items.length === 0) {
    return (
      <Box padding="lg">
        <Text variant="caption" textAlign="center">
          {emptyLabel ?? hh('search.searching', 'Ricerca in corso...')}
        </Text>
      </Box>
    );
  }

  return (
    <VirtualList
      data={items}
      keyExtractor={(item: SearchResult) => `${item.type}-${item.id}`}
      estimatedItemSize={64}
      keyboardShouldPersistTaps="handled"
      renderItem={({ item }: { item: SearchResult }) => (
        <List.Item
          title={item.name}
          description={getResultDescription(item)}
          titleStyle={styles.resultTitle}
          descriptionStyle={styles.resultSubtitle}
          titleNumberOfLines={2}
          descriptionNumberOfLines={2}
          onPress={() => onPressItem(item)}
          style={styles.resultItem}
          testID={`home.searchResult.${item.type}.${item.id}`}
          left={() => (
            <View style={styles.resultImageWrap}>
              {item.type === 'player' ? (
                <View style={styles.playerImageShell}>
                  <Image
                    source={{
                      uri: isHttpUrl(item.image)
                        ? (item.image as string)
                        : `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.name}`,
                    }}
                    style={styles.playerImage}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                </View>
              ) : (
                <Image
                  source={{
                    uri: isHttpUrl(item.image)
                      ? (item.image as string)
                      : `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.name}`,
                  }}
                  style={styles.resultImage}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
              )}
            </View>
          )}
        />
      )}
      ItemSeparatorComponent={() => <View style={styles.resultItemBorder} />}
      showsVerticalScrollIndicator={false}
    />
  );
});

function getResultDescription(item: SearchResult): string {
  if (item.type === 'team') {
    return hh('search.team', 'Squadra');
  }

  if (item.type === 'referee') {
    return hh('search.referee', 'Arbitro');
  }

  return item.teamName
    ? `${hh('search.player', 'Giocatore')} - ${item.teamName}`
    : hh('search.player', 'Giocatore');
}
