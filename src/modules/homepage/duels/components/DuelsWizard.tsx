// File: src/modules/homepage/duels/components/DuelsWizard.tsx
// Descrizione: Componenti presentazionali per i 5 step del wizard (liste e conferma).
// Responsabilita: Renderizzare UI coerente con token, senza logica di fetch/flow.
// Utilizzo: Composto dalla Screen principale.

import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { Button, TouchableRipple } from 'react-native-paper';

import { Image } from '@/shared/components/SafeImage';
import { t } from '@/src/core/i18n';
import { Text as AppText, useAppTheme } from '@/src/core/theme';

import { DICEBEAR_AVATAR_URL } from '../constants/urls';
import { hd } from '../i18n/register';
import type { League, Team } from '../services/schemas';

type GridProps<T> = {
  items: T[];
  selectedId?: string;
  onSelect: (item: T) => void;
  columns: number;
  getId: (item: T) => string;
  getLabel: (item: T) => string;
  getLogo: (item: T) => string | null | undefined;
  testIdPrefix: string;
  titleSize: number;
  logoSize: number;
  maxLines?: number;
};

function SelectableGrid<T>({
  items,
  selectedId,
  onSelect,
  columns,
  getId,
  getLabel,
  getLogo,
  testIdPrefix,
  titleSize,
  logoSize,
  maxLines = 2,
}: GridProps<T>) {
  const theme = useAppTheme();
  const itemWidth = `${100 / columns}%` as ViewStyle['width'];

  const styles = useMemo(() => {
    const next: {
      card: ViewStyle;
      cardContent: ViewStyle;
      cardSelected: ViewStyle;
      grid: ViewStyle;
      gridItem: ViewStyle;
      logo: ImageStyle;
      title: TextStyle;
    } = {
      card: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderRadius: theme.radius.md,
        overflow: 'hidden',
        padding: theme.spacing.sm,
      },
      cardContent: { alignItems: 'center' },
      cardSelected: {
        backgroundColor: theme.colors.accentSoft,
        borderColor: theme.colors.accent,
        borderWidth: 1.5,
      },
      grid: { flexDirection: 'row', flexWrap: 'wrap' },
      gridItem: { padding: theme.spacing.xs, width: itemWidth },
      logo: {
        height: logoSize,
        marginBottom: theme.spacing.xs,
        width: logoSize,
      },
      title: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: titleSize,
        textAlign: 'center',
      },
    };

    return next;
  }, [theme, itemWidth, titleSize, logoSize]);

  return (
    <View style={styles.grid}>
      {items.map((item) => {
        const id = getId(item);
        const label = getLabel(item);
        const selected = selectedId === id;
        return (
          <TouchableRipple
            key={id}
            style={styles.gridItem}
            onPress={() => onSelect(item)}
            accessibilityRole="button"
            accessibilityLabel={`${label || 'Elemento'}${selected ? ' selezionata' : ''}`}
            accessibilityState={{ selected }}
            testID={`${testIdPrefix}.${id}`}
          >
            <View style={[styles.card, selected && styles.cardSelected]}>
              <View style={styles.cardContent}>
                <Image
                  source={{ uri: getLogo(item) ?? DICEBEAR_AVATAR_URL(label) }}
                  style={styles.logo}
                  contentFit="contain"
                />
                <AppText
                  style={styles.title}
                  numberOfLines={label.includes(' ') ? maxLines : 1}
                  ellipsizeMode="tail"
                >
                  {label}
                </AppText>
              </View>
            </View>
          </TouchableRipple>
        );
      })}
    </View>
  );
}

export function LeagueGrid({
  leagues,
  onSelect,
  selectedId,
}: {
  leagues: League[];
  selectedId?: string;
  onSelect: (league: League) => void;
}) {
  const theme = useAppTheme();
  const titleSize = Math.round((theme.fontSizes.xs + theme.fontSizes.sm) / 2);
  const logoSize = Math.round(theme.spacing['6xl']);

  return (
    <SelectableGrid
      items={leagues}
      selectedId={selectedId}
      onSelect={onSelect}
      columns={3}
      getId={(l) => l.id}
      getLabel={(l) => l.name || 'Lega'}
      getLogo={(l) => l.logo}
      testIdPrefix="duelsTeams.league"
      titleSize={titleSize}
      logoSize={logoSize}
      maxLines={2}
    />
  );
}

export function TeamGrid({
  teams,
  onSelect,
  selectedId,
}: {
  teams: Team[];
  selectedId?: string;
  onSelect: (team: Team) => void;
}) {
  const theme = useAppTheme();
  const titleSize = Math.round(theme.fontSizes.xs);
  const logoSize = Math.round(theme.spacing['4xl']);

  return (
    <SelectableGrid
      items={teams}
      selectedId={selectedId}
      onSelect={onSelect}
      columns={5}
      getId={(t_) => t_.id}
      getLabel={(t_) => t_.shortCode || t_.name || 'Squadra'}
      getLogo={(t_) => t_.logo}
      testIdPrefix="duelsTeams.team"
      titleSize={titleSize}
      logoSize={logoSize}
      maxLines={1}
    />
  );
}

export function Confirmation({
  homeTeam,
  awayTeam,
  homeLeague,
  awayLeague,
  onProceed,
}: {
  homeTeam: Team;
  awayTeam: Team;
  homeLeague: League;
  awayLeague: League;
  onProceed: () => void;
}) {
  const theme = useAppTheme();
  const proceedDetailed = hd('wizard.cta.proceedDetailed', '');
  const proceedFallback = hd('wizard.cta.proceed', 'Procedi');
  const proceedText = proceedDetailed || proceedFallback;
  const styles = useMemo(() => {
    const next: {
      avatar: ImageStyle;
      cardTitle: TextStyle;
      centerAligned: ViewStyle;
      confirmBox: ViewStyle;
      primaryCta: ViewStyle;
      primaryCtaContent: ViewStyle;
      primaryCtaText: TextStyle;
      rowCenter: ViewStyle;
      smallLogo: ImageStyle;
      vs: TextStyle;
    } = {
      avatar: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        height: theme.spacing['6xl'],
        marginBottom: theme.spacing.sm,
        width: theme.spacing['6xl'],
      },
      cardTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
      },
      centerAligned: { alignItems: 'center' },
      confirmBox: {
        alignItems: 'center',
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: theme.spacing.lg,
        padding: theme.spacing.lg,
        width: '100%',
      },
      primaryCta: {
        alignItems: 'center',
        borderRadius: theme.radius.pill,
        width: 256,
      },
      primaryCtaContent: { paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.sm },
      primaryCtaText: {
        color: theme.colors.accentContrast,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
        textTransform: 'none',
      },
      rowCenter: { alignItems: 'center', flexDirection: 'row', marginTop: theme.spacing.sm },
      smallLogo: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.sm,
        height: theme.spacing.md,
        marginRight: theme.spacing.xs,
        width: theme.spacing.md,
      },
      vs: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes['2xl'],
        marginHorizontal: theme.spacing.md,
      },
    };

    return next;
  }, [theme]);

  return (
    <View style={styles.centerAligned}>
      <View style={styles.confirmBox}>
        <View style={styles.centerAligned}>
          <Image
            source={{ uri: homeTeam.logo ?? DICEBEAR_AVATAR_URL(homeTeam.name) }}
            style={styles.avatar}
            contentFit="contain"
          />
          <View style={styles.rowCenter}>
            <Image
              source={{ uri: homeLeague.logo ?? DICEBEAR_AVATAR_URL(homeLeague.name) }}
              style={styles.smallLogo}
              contentFit="contain"
            />
            <AppText style={styles.cardTitle}>{homeTeam.name}</AppText>
          </View>
        </View>
        <AppText style={styles.vs}>{t('common.vs')}</AppText>
        <View style={styles.centerAligned}>
          <Image
            source={{ uri: awayTeam.logo ?? DICEBEAR_AVATAR_URL(awayTeam.name) }}
            style={styles.avatar}
            contentFit="contain"
          />
          <View style={styles.rowCenter}>
            <Image
              source={{ uri: awayLeague.logo ?? DICEBEAR_AVATAR_URL(awayLeague.name) }}
              style={styles.smallLogo}
              contentFit="contain"
            />
            <AppText style={styles.cardTitle}>{awayTeam.name}</AppText>
          </View>
        </View>
      </View>
      <Button
        mode="contained"
        buttonColor={theme.colors.accent}
        textColor={theme.colors.accentContrast}
        style={styles.primaryCta}
        contentStyle={styles.primaryCtaContent}
        labelStyle={styles.primaryCtaText}
        onPress={onProceed}
        accessibilityRole="button"
        accessibilityLabel={proceedText}
        testID="duelsTeams.proceed"
      >
        {proceedText}
      </Button>
    </View>
  );
}
