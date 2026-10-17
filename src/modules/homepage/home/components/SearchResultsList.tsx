// File: src/modules/homepage/home/components/SearchResultsList.tsx
// Lista riusabile per i risultati della ricerca Home.

import React, { memo, useCallback, useMemo } from 'react';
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

type SearchResultStyles = {
  playerImage: ImageStyle;
  playerImageShell: ViewStyle;
  resultImage: ImageStyle;
  resultImageWrap: ViewStyle;
  resultItem: ViewStyle;
  resultItemBorder: ViewStyle;
  resultSubtitle: TextStyle;
  resultTitle: TextStyle;
};

type SearchResultRowProps = {
  item: SearchResult;
  onPressItem: (item: SearchResult) => void;
  styles: SearchResultStyles;
};

const searchResultKeyExtractor = (item: SearchResult) => `${item.type}-${item.id}`;

const SearchResultRow = memo(function SearchResultRow({
  item,
  onPressItem,
  styles,
}: SearchResultRowProps) {
  const handlePress = useCallback(() => onPressItem(item), [item, onPressItem]);
  const imageSource = useMemo(
    () => ({
      uri: isHttpUrl(item.image)
        ? (item.image as string)
        : `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.name}`,
    }),
    [item.image, item.name],
  );
  const renderLeft = useCallback(
    () => (
      <View style={styles.resultImageWrap}>
        {item.type === 'player' ? (
          <View style={styles.playerImageShell}>
            <Image
              source={imageSource}
              style={styles.playerImage}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          </View>
        ) : (
          <Image
            source={imageSource}
            style={styles.resultImage}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        )}
      </View>
    ),
    [imageSource, item.type, styles],
  );

  return (
    <List.Item
      title={item.name}
      description={getResultDescription(item)}
      titleStyle={styles.resultTitle}
      descriptionStyle={styles.resultSubtitle}
      titleNumberOfLines={2}
      descriptionNumberOfLines={2}
      onPress={handlePress}
      style={styles.resultItem}
      testID={`home.searchResult.${item.type}.${item.id}`}
      left={renderLeft}
    />
  );
});

export const SearchResultsList = memo(function SearchResultsList({
  items,
  onPressItem,
  emptyLabel,
}: Props) {
  const theme = useAppTheme();
  const { layout } = useHomeTokens();
  const styles = useMemo(() => {
    const next: SearchResultStyles = {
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

  const renderItem = useCallback(
    ({ item }: { item: SearchResult }) => (
      <SearchResultRow item={item} onPressItem={onPressItem} styles={styles} />
    ),
    [onPressItem, styles],
  );
  const renderSeparator = useCallback(
    () => <View style={styles.resultItemBorder} />,
    [styles.resultItemBorder],
  );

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
      keyExtractor={searchResultKeyExtractor}
      estimatedItemSize={64}
      keyboardShouldPersistTaps="handled"
      renderItem={renderItem}
      ItemSeparatorComponent={renderSeparator}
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
