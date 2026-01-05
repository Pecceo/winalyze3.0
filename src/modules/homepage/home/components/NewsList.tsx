// File: src/modules/homepage/home/components/NewsList.tsx
// Descrizione: Lista placeholder di news per la Home.

import React, { useMemo } from 'react';
import { FlatList, useWindowDimensions, View } from 'react-native';

import { useHomeTokens } from '../hooks/useHomeTokens';

import { NewsItem } from './NewsItem';

const PLACEHOLDER_NEWS = [
  {
    id: '1',
    title: 'Kane salta la prossima partita per un problema muscolare',
    source: 'Bundesliga',
    initials: 'BL',
    accentColor: '#D14343',
  },
  {
    id: '2',
    title: "Milan vicino all'acquisto di un nuovo difensore centrale",
    source: 'Mercato',
    initials: 'MC',
    accentColor: '#0E6BA8',
  },
  {
    id: '3',
    title: 'Premier League: le favorite per il titolo 2025',
    source: 'Premier',
    initials: 'PL',
    accentColor: '#5A189A',
  },
  {
    id: '4',
    title: 'Serie A: i top goal della settimana in un video',
    source: 'Serie A',
    initials: 'SA',
    accentColor: '#008751',
  },
  {
    id: '5',
    title: 'Inter, emergenza in difesa: due assenze per il prossimo turno',
    source: 'Tattica',
    initials: 'TC',
    accentColor: '#1F7A8C',
  },
  {
    id: '6',
    title: 'Bundesliga: il derby di Berlino si chiude con un pareggio',
    source: 'Bundesliga',
    initials: 'BL',
    accentColor: '#F77F00',
  },
  {
    id: '7',
    title: 'Liga: nuove regole VAR in sperimentazione dalla prossima stagione',
    source: 'Liga',
    initials: 'LG',
    accentColor: '#8E2DE2',
  },
  {
    id: '8',
    title: 'Champions: calendario degli ottavi, sorteggio alle 12:00',
    source: 'UEFA',
    initials: 'UE',
    accentColor: '#2D6A4F',
  },
  {
    id: '9',
    title: "Ligue 1: il PSG domina, ma l'infermeria preoccupa",
    source: 'Ligue 1',
    initials: 'L1',
    accentColor: '#1D3557',
  },
  {
    id: '10',
    title: "Europa League: risultati e highlights dell'ultima giornata",
    source: 'Europa',
    initials: 'EL',
    accentColor: '#6C5CE7',
  },
] as const;

const PAGE_SIZE = 5;

const chunkNews = <T,>(items: readonly T[], size: number) => {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    pages.push(items.slice(i, i + size));
  }
  return pages;
};

const NEWS_PAGES = chunkNews(PLACEHOLDER_NEWS, PAGE_SIZE);

export function NewsList() {
  const { layout } = useHomeTokens();
  const { width } = useWindowDimensions();

  const pageWidth = useMemo(() => {
    const containerWidth = Math.max(0, width - layout.pagePadding * 2);
    return Math.round(containerWidth);
  }, [width, layout.pagePadding]);

  const snapInterval = pageWidth + layout.cardSpacing;

  return (
    <FlatList
      data={NEWS_PAGES}
      keyExtractor={(_, index) => `news-page-${index}`}
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={snapInterval}
      snapToAlignment="start"
      contentContainerStyle={{ paddingRight: layout.cardSpacing }}
      ItemSeparatorComponent={() => <View style={{ width: layout.cardSpacing }} />}
      renderItem={({ item }) => (
        <View style={{ gap: layout.cardSpacing, width: pageWidth }}>
          {item.map((entry) => (
            <NewsItem
              key={entry.id}
              title={entry.title}
              source={entry.source}
              initials={entry.initials}
              accentColor={entry.accentColor}
            />
          ))}
        </View>
      )}
    />
  );
}
